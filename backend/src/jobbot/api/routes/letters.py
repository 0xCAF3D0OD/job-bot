"""Lettre de motivation : rédaction par l'IA, versions, relecture, export Word (docs/08 §3).

Les coordonnées de Kevin ne partent jamais vers l'IA : elles sont ajoutées par
`letters.document.assemble`, à l'affichage comme dans le Word.
"""

from collections.abc import Callable
from dataclasses import asdict
from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal, cast
from urllib.parse import quote
from zoneinfo import ZoneInfo

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.api.deps import get_runtime
from jobbot.api.routes import writing
from jobbot.db.models import Application, Draft, DraftKind, ForbiddenClaim, Offer
from jobbot.letters import fit as page_fit
from jobbot.letters.document import Identity, LetterDocument, Recipient, assemble, to_docx
from jobbot.letters.pdf import TEMPLATES, Template, letter_to_pdf
from jobbot.letters.service import load_identity
from jobbot.llm import claims as claims_check
from jobbot.llm import letter as letter_llm
from jobbot.llm import letter_review, letter_rules
from jobbot.llm.scoring import InvalidScore
from jobbot.log import get_logger
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service

router = APIRouter(prefix="/api", tags=["letters"])
log = get_logger(__name__)
LOCAL_TZ = ZoneInfo("Europe/Zurich")
# Estimation prudente d'une rédaction (docs/08 §6), pour ne pas dépasser le plafond.
LETTER_ESTIMATE_USD = Decimal("0.10")
Language = Literal["fr", "en", "de"]
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


class LetterParagraph(BaseModel):
    text: Annotated[str, Field(min_length=1, max_length=4000)]
    chunk_ids: list[int] = Field(default_factory=list)


class EmployerOut(BaseModel):
    address: str | None = None
    contact_name: str | None = None
    contact_phone: str | None = None


class LetterDocumentOut(BaseModel):
    """La lettre telle qu'elle sera envoyée, en-tête compris."""

    model_config = ConfigDict(from_attributes=True)

    language: Language
    sender: list[str]
    place_date: str
    recipient: list[str]
    subject_line: str
    salutation: str
    paragraphs: list[str]
    closing: str
    signature: str
    enclosure: str
    # Coordonnées manquantes dans les Réglages (en-tête incomplet).
    missing_identity: list[str]


class ReviewCriterionOut(BaseModel):
    key: str
    label: str
    ok: bool
    reason: str


class ReviewOut(BaseModel):
    """La relecture avant affichage : sept critères, réussis ou à revoir."""

    criteria: list[ReviewCriterionOut]
    # Une correction automatique a été faite (au plus une).
    corrected: bool


class LetterOut(BaseModel):
    id: int
    offer_id: int
    version: int
    # Le nom court de la version (« Version 3 », « Plus courte ») ; la consigne entière est à part.
    name: str
    language: Language
    subject: str
    paragraphs: list[LetterParagraph]
    employer: EmployerOut
    instruction: str | None
    model: str | None
    created_at: datetime
    edited_at: datetime | None
    document: LetterDocumentOut
    # Absente tant que la lettre n'est pas relue (ou pour une lettre d'avant la relecture).
    review: ReviewOut | None = None
    # « J'ai relu la lettre » (docs/139 étape 7b, C11) : coché par la personne, sur cette version
    # seulement ; une nouvelle rédaction part décochée.
    read_at: datetime | None = None


class LetterRequest(BaseModel):
    # None : langue de l'annonce.
    language: Language | None = None
    # Consigne pour une nouvelle version (« plus court », « insiste sur Kubernetes »).
    instruction: Annotated[str, Field(max_length=500)] | None = None
    # Version à retravailler ; par défaut la plus récente.
    base_draft_id: int | None = None
    # Le modèle choisi : la lettre doit tenir sur une page A4 dans ce modèle (letters/fit.py).
    modele: Template = "sobre"


class LetterPageOut(BaseModel):
    """La lettre tient-elle sur une page A4, dans ce modèle, une fois la mise en page resserrée ?"""

    fits: bool
    # Les lignes en trop sur la page 2 (0 quand tout tient).
    overflow_lines: int
    # La mise en page a été resserrée (espacements, interligne, marges ou taille du texte).
    adjusted: bool
    # Où la page 1 se termine, quand ça déborde : le paragraphe du corps (len(paragraphs) : après
    # le corps) et le nombre de ses mots restés en page 1.
    break_paragraph: int | None
    break_word: int | None
    font_size: float
    line_height: float
    side_margin_cm: float


class FalseClaimIn(BaseModel):
    """« Pas vrai » sur une phrase de la lettre : la retirer, ou la réécrire d'après le profil."""

    sentence: Annotated[str, Field(min_length=3, max_length=2000)]
    mode: Literal["remove", "rewrite"] = "remove"


class FalseClaimOut(BaseModel):
    # La version corrigée : la même (phrase retirée) ou une nouvelle (réécrite).
    letter: LetterOut
    # L'affirmation ajoutée aux interdits, pour « Annuler ».
    claim_id: int


class ForbiddenClaimOut(BaseModel):
    id: int
    text: str
    created_at: datetime


class LetterRead(BaseModel):
    read: bool


class LetterEdit(BaseModel):
    subject: Annotated[str, Field(min_length=1, max_length=200)]
    paragraphs: list[LetterParagraph] = Field(min_length=1, max_length=10)
    language: Language | None = None


async def _recipient(session: AsyncSession, offer: Offer, draft: Draft) -> Recipient:
    """La candidature enregistrée fait foi ; sinon l'offre et ce que l'IA a relevé."""
    application = await session.scalar(select(Application).where(Application.offer_id == offer.id))
    if application is not None:
        return Recipient(
            application.company,
            application.company_address,
            application.contact_name,
            offer.location,
        )
    employer = draft.content.get("employer") or {}
    address = offer.company_address or employer.get("address")
    return Recipient(offer.company, address, employer.get("contact_name"), offer.location)


def _assembled(
    identity: Identity,
    recipient: Recipient,
    language: str,
    content: dict[str, Any],
    when: datetime,
) -> LetterDocument:
    return assemble(
        identity,
        recipient,
        language,
        letter_llm.no_dash(content["subject"]),
        [letter_llm.no_dash(p["text"]) for p in content["paragraphs"]],
        when.astimezone(LOCAL_TZ).date(),
        salutation=content.get("salutation"),
        closing=content.get("closing"),
    )


def _document(identity: Identity, recipient: Recipient, draft: Draft) -> LetterDocument:
    return _assembled(
        identity, recipient, draft.language, draft.content, draft.edited_at or draft.created_at
    )


def _template(content: dict[str, Any]) -> Template:
    value = content.get("modele")
    return value if value in TEMPLATES else "sobre"


def version_name(version: int, instruction: str | None) -> str:
    """« Plus courte » pour une consigne de longueur, sinon « Version 3 »."""
    if page_fit.is_length_request(instruction):
        return "Plus courte"
    return f"Version {version}"


def _out(draft: Draft, document: LetterDocument) -> LetterOut:
    return LetterOut(
        id=draft.id,
        offer_id=draft.offer_id,
        version=draft.version,
        name=version_name(draft.version, draft.instruction),
        language=draft.language,
        # Le texte rendu, sans tiret cadratin, même pour une lettre d'avant le garde-fou.
        subject=letter_llm.no_dash(draft.content["subject"]),
        paragraphs=[
            LetterParagraph(**{**p, "text": letter_llm.no_dash(p["text"])})
            for p in draft.content["paragraphs"]
        ],
        employer=EmployerOut(**(draft.content.get("employer") or {})),
        instruction=draft.instruction,
        model=draft.model,
        created_at=draft.created_at,
        edited_at=draft.edited_at,
        document=LetterDocumentOut(**asdict(document)),
        review=_review_out(draft.content.get("review")),
        read_at=draft.content.get("read_at"),
    )


def _review_out(review: dict[str, Any] | None) -> ReviewOut | None:
    if not review:
        return None
    return ReviewOut(
        criteria=[ReviewCriterionOut(**c) for c in review.get("criteria", [])],
        corrected=bool(review.get("corrected")),
    )


async def _render(session: AsyncSession, draft: Draft) -> LetterOut:
    offer = await session.get(Offer, draft.offer_id)
    assert offer is not None  # suppression en cascade
    identity = await load_identity(session)
    return _out(draft, _document(identity, await _recipient(session, offer, draft), draft))


async def _get_draft(session: AsyncSession, draft_id: int) -> Draft:
    return await writing.get_draft(session, draft_id, DraftKind.LETTER)


@router.get("/offers/{offer_id}/letters", operation_id="listLetters")
async def list_letters(request: Request, offer_id: int) -> list[LetterOut]:
    """Toutes les versions, la plus récente d'abord."""
    async with get_runtime(request).sessionmaker() as session:
        if await session.get(Offer, offer_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        drafts = await session.scalars(
            select(Draft)
            .where(Draft.offer_id == offer_id, Draft.kind == DraftKind.LETTER)
            .order_by(Draft.version.desc())
        )
        return [await _render(session, d) for d in drafts]


@router.post(
    "/offers/{offer_id}/letters",
    operation_id="writeLetter",
    status_code=status.HTTP_201_CREATED,
    responses={
        409: {
            "description": "IA non configurée, profil vide, budget atteint ou compte indisponible"
        },
        422: {
            "description": "Consigne hors de portée (coordonnées, date…) ou sans effet : "
            "aucune version créée, le message le dit"
        },
        502: {"description": "Réponse de l'IA inutilisable"},
        503: {"description": "IA momentanément indisponible"},
    },
)
async def write_letter(request: Request, offer_id: int, body: LetterRequest) -> LetterOut:
    """L'IA rédige une nouvelle version (quelques dizaines de secondes)."""
    instruction = (body.instruction or "").strip() or None
    return await _write(
        get_runtime(request),
        offer_id,
        language=body.language,
        base_draft_id=body.base_draft_id,
        instruction=instruction,
        template=body.modele,
    )


async def _write(
    runtime: Runtime,
    offer_id: int,
    *,
    language: letter_llm.Language | None,
    base_draft_id: int | None,
    instruction: str | None,
    saved_instruction: str | None = None,
    template: Template = "sobre",
) -> LetterOut:
    """Une nouvelle version. `saved_instruction` : ce que la version montre comme consigne, quand
    elle diffère de celle donnée à l'IA (« Pas vrai : … »).

    La version doit tenir sur une page A4 dans le modèle choisi (demande de Kevin du 6.11.2026) :
    le PDF est construit et ses pages comptées, la mise en page se resserre sans l'IA, puis l'IA
    raccourcit avec une cible chiffrée (`_fit_page`). Une consigne de longueur (« plus court »,
    « une page ») part directement avec sa cible chiffrée."""
    settings = runtime.settings
    ctx = await writing.prepare(
        runtime,
        offer_id,
        DraftKind.LETTER,
        base_draft_id=base_draft_id,
        instruction=instruction,
        estimate_usd=LETTER_ESTIMATE_USD,
    )
    to_document = await _document_maker(runtime, offer_id)
    given = instruction
    if instruction and ctx.previous is not None and page_fit.is_length_request(instruction):
        language_before = ctx.previous_language or language or "fr"
        target = page_fit.requested_target(to_document(ctx.previous, language_before), template)
        given = f"{page_fit.shorten_instruction(target)}\nConsigne de la personne : {instruction}"
        saved_instruction = saved_instruction or instruction
    params = letter_llm.request_params(
        settings.llm_model,
        settings.llm_writing_effort,
        ctx.chunks,
        ctx.offer,
        language=language,
        assessment=ctx.assessment,
        previous=ctx.previous,
        instruction=given,
        forbidden=ctx.forbidden,
    )
    raw = await writing.call(
        runtime, params, offer_id=offer_id, kind=DraftKind.LETTER, rate=ctx.rate
    )
    try:
        output = letter_llm.parse_output(raw.text, ctx.chunks, offer_text=ctx.offer.text)
    except InvalidScore:
        raise writing.unusable() from None
    # Une demande hors de portée (coordonnées, date, destinataire) : une ligne, pas de version.
    if output.refusal:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, output.refusal)
    content = output.model_dump(exclude={"language", "refusal"})
    # Une version identique à celle d'où elle part : rien à créer.
    if (
        ctx.previous is not None
        and ctx.previous_language == output.language
        and _same_letter(ctx.previous, content)
    ):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT,
            "Cette consigne ne change rien à la lettre : pas de nouvelle version.",
        )
    # Les contraintes dures dès la rédaction : la relecture peut échouer sans que l'aveu reste.
    content = _enforced(ctx, content, output.language)
    content, shortened = await _fit_page(
        runtime, ctx, content, output.language, template, to_document, offer_id=offer_id
    )
    content["modele"] = template

    async with runtime.sessionmaker.begin() as session:
        draft = await writing.add_version(
            session,
            offer_id,
            DraftKind.LETTER,
            language=output.language,
            content=content,
            instruction=saved_instruction or instruction,
            model=raw.model,
            prompt_version=letter_llm.PROMPT_VERSION,
        )
        offer = await session.get(Offer, offer_id)
        if offer is not None and offer.company_address is None and output.employer.address:
            # Dernier recours (docs/12 §2.3) : l'adresse relevée dans l'annonce par l'IA.
            offer.company_address = output.employer.address
            offer.company_address_source = "letter"
        out = await _render(session, draft)
    # Préparée avant sa note, ou offre écartée qu'on prépare : la note part maintenant (A2).
    await scoring_service.score_if_unscored(runtime, offer_id)
    log.info(
        "letter_written",
        offer_id=offer_id,
        version=out.version,
        language=out.language,
        shortened=shortened,
    )
    return out


DocumentMaker = Callable[[dict[str, Any], str], LetterDocument]


async def _document_maker(runtime: Runtime, offer_id: int) -> DocumentMaker:
    """De quoi assembler une lettre pas encore enregistrée, telle qu'elle sera imprimée."""
    async with runtime.sessionmaker() as session:
        offer = await session.get(Offer, offer_id)
        if offer is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        identity = await load_identity(session)
        application = await session.scalar(
            select(Application).where(Application.offer_id == offer_id)
        )
        company, address, place = offer.company, offer.company_address, offer.location
    now = datetime.now(UTC)

    def make(content: dict[str, Any], language: str) -> LetterDocument:
        if application is not None:
            recipient = Recipient(
                application.company,
                application.company_address,
                application.contact_name,
                place,
            )
        else:
            employer = content.get("employer") or {}
            recipient = Recipient(
                company, address or employer.get("address"), employer.get("contact_name"), place
            )
        return _assembled(identity, recipient, language, content, now)

    return make


# Ce qu'un raccourcissement ou une correction ne remplace pas : l'employeur et la référence relevés
# à la rédaction (la référence vérifiée dans l'annonce).
_KEPT = {"language", "refusal", "employer", "reference"}

# Au plus deux raccourcissements par l'IA ; ensuite, la version la plus courte est gardée.
SHORTEN_TRIES = 2


async def _fit_page(
    runtime: Runtime,
    ctx: writing.WritingContext,
    content: dict[str, Any],
    language: str,
    template: Template,
    to_document: DocumentMaker,
    *,
    offer_id: int,
) -> tuple[dict[str, Any], int]:
    """La lettre sur une page A4 : le PDF construit et ses pages comptées. La mise en page se
    resserre d'abord sans l'IA (letters/fit.py) ; si la plus serrée déborde encore, l'IA raccourcit
    à un nombre de mots calculé d'après le débordement mesuré, vérifié à nouveau, deux fois au plus.
    Sinon, la version la plus courte est gardée (l'aperçu dit de combien elle déborde).

    Rend la lettre retenue et le nombre de raccourcissements demandés à l'IA."""
    settings = runtime.settings
    result = page_fit.fit(to_document(content, language), template)
    best, best_words = content, result.words
    tries = 0
    while not result.fits and tries < SHORTEN_TRIES:
        tries += 1
        target = max(80, result.words - page_fit.excess_words(result))
        params = letter_llm.request_params(
            settings.llm_model,
            settings.llm_writing_effort,
            ctx.chunks,
            ctx.offer,
            language=language,  # type: ignore[arg-type]
            assessment=ctx.assessment,
            previous=content,
            instruction=page_fit.shorten_instruction(target),
            forbidden=ctx.forbidden,
        )
        raw = await writing.call(
            runtime, params, offer_id=offer_id, kind=DraftKind.LETTER, rate=ctx.rate
        )
        try:
            shorter = letter_llm.parse_output(raw.text, ctx.chunks)
        except InvalidScore:
            break
        if shorter.refusal:
            break
        content = {**content, **shorter.model_dump(exclude=_KEPT)}
        result = page_fit.fit(to_document(content, language), template)
        log.info(
            "letter_shortened",
            offer_id=offer_id,
            target=target,
            words=result.words,
            fits=result.fits,
        )
        if result.fits or result.words < best_words:
            best, best_words = content, result.words
    return (content if result.fits else best), tries


def _same_letter(previous: dict[str, Any], content: dict[str, Any]) -> bool:
    """Même objet, mêmes formules, même corps (aux espaces près)."""

    def norm(letter: dict[str, Any]) -> tuple[str, ...]:
        parts = [
            letter.get("subject") or "",
            letter.get("salutation") or "",
            letter.get("closing") or "",
        ]
        parts += [p["text"] for p in letter.get("paragraphs", [])]
        return tuple(" ".join(part.split()) for part in parts)

    base = dict(previous)
    # Une ancienne version sans formules avait celles de la langue.
    base.setdefault("salutation", content.get("salutation"))
    base.setdefault("closing", content.get("closing"))
    return norm(base) == norm(content)


def _issues(
    ctx: writing.WritingContext, letter: dict[str, Any], language: str
) -> list[letter_rules.Issue]:
    """Les règles de rédaction que la lettre ne suit pas (docs/regles-lettre.md, sans l'IA)."""
    return letter_rules.check(
        letter,
        language=language,
        offer_title=ctx.offer.title,
        offer_text=ctx.offer.text or "",
        reference=letter.get("reference"),
    )


def _enforced(ctx: writing.WritingContext, letter: dict[str, Any], language: str) -> dict[str, Any]:
    """Les contraintes dures que le code règle seul (letter_rules.enforce), à la rédaction comme
    à la fin de la relecture : une lettre ne dépend jamais d'une relecture réussie pour ne pas
    avouer ses manques (lettre Auterion du 11.12.2026). La phrase 1 n'est ajoutée que pour une
    annonce, jamais pour une candidature spontanée."""
    spontaneous = (ctx.offer.text or "").lstrip().startswith("Candidature spontanée")
    opening = (
        None
        if spontaneous
        else letter_rules.opening_sentence(language, ctx.offer.title, letter.get("reference"))
    )
    letter = letter_rules.enforce(letter, _issues(ctx, letter, language), opening=opening)
    # Une métrique réécrite (« 1-3 min » devenu « 1-5 minutes ») ne passe jamais, même sans
    # relecture : la phrase part (docs/regles-lettre.md, règle 5).
    reworded = [
        flag
        for flag in _flags(ctx, letter)
        if any(
            reason.startswith("chiffre « ") or reason == "certification obtenue sans date"
            for reason in flag.reasons
        )
    ]
    letter = cast(dict[str, Any], claims_check.drop(letter, reworded))
    return letter_rules.restore_names(letter, [chunk.title for chunk in ctx.chunks])


def _flags(ctx: writing.WritingContext, letter: dict[str, Any]) -> list[claims_check.Flag]:
    """Les phrases plus fortes que leur source, ou marquées « Pas vrai » (sans l'IA)."""
    return claims_check.check(
        letter, ctx.chunks, offer_text=ctx.offer.text or "", forbidden=ctx.forbidden
    )


async def _reviewed(
    runtime: Runtime,
    ctx: writing.WritingContext,
    letter: dict[str, Any],
    *,
    offer_id: int,
    language: str,
    instruction: str | None,
    template: Template,
    to_document: "DocumentMaker",
    corrected: bool = False,
) -> letter_review.Review:
    settings = runtime.settings
    flags = _flags(ctx, letter)
    measured = page_fit.fit(to_document(letter, language), template)
    page = letter_review.page_check(measured.fits, measured.overflow_lines)
    params = letter_review.request_params(
        settings.llm_model,
        settings.llm_writing_effort,
        ctx.chunks,
        ctx.offer,
        letter,
        language=language,
        instruction=instruction,
        flags=flags,
        forbidden=ctx.forbidden,
    )
    raw = await writing.call(
        runtime, params, offer_id=offer_id, kind=DraftKind.LETTER, rate=ctx.rate
    )
    try:
        return letter_review.parse_review(
            raw.text,
            letter,
            corrected=corrected,
            flags=flags,
            page=page,
            issues=_issues(ctx, letter, language),
        )
    except InvalidScore:
        raise writing.unusable() from None


@router.post(
    "/letters/{draft_id}/review",
    operation_id="reviewLetter",
    responses={
        409: {"description": "IA non configurée, profil vide ou budget atteint"},
        502: {"description": "Réponse de l'IA inutilisable"},
        503: {"description": "IA momentanément indisponible"},
    },
)
async def review_letter(request: Request, draft_id: int) -> LetterOut:
    """Relecture avant affichage : une relecture, au plus une correction, puis une relecture.

    Chaque phrase est rapprochée de sa source (30.10.2026) : une affirmation plus forte que son
    bloc est réécrite au niveau du bloc par le relecteur, ou retirée. Ce que le contrôle sans l'IA
    signale encore à la fin est retiré : une lettre affichée ne dit jamais plus que le profil.
    """
    runtime = get_runtime(request)
    settings = runtime.settings
    async with runtime.sessionmaker() as session:
        draft = await _get_draft(session, draft_id)
        offer_id, language, instruction = draft.offer_id, draft.language, draft.instruction
        letter = {k: v for k, v in draft.content.items() if k != "review"}
    template = _template(letter)
    to_document = await _document_maker(runtime, offer_id)
    ctx = await writing.prepare(
        runtime,
        offer_id,
        DraftKind.LETTER,
        base_draft_id=draft_id,
        instruction=instruction,
        estimate_usd=LETTER_ESTIMATE_USD,
        check_plan=False,
    )
    review = await _reviewed(
        runtime,
        ctx,
        letter,
        offer_id=offer_id,
        language=language,
        instruction=instruction,
        template=template,
        to_document=to_document,
    )
    letter = letter_review.apply_claims(letter, review)
    fixed_claims = len(review.claims)
    # La longueur se règle par la mesure du PDF (`_fit_page`), pas par la correction.
    if any(not c.ok for c in review.criteria if c.key != "longueur"):
        # Une seule correction automatique, puis une nouvelle relecture : jamais de boucle.
        params = letter_llm.request_params(
            settings.llm_model,
            settings.llm_writing_effort,
            ctx.chunks,
            ctx.offer,
            language=language,  # type: ignore[arg-type]
            assessment=ctx.assessment,
            previous=letter,
            instruction=letter_review.correction_instruction(
                review, _issues(ctx, letter, language)
            ),
            forbidden=ctx.forbidden,
        )
        raw = await writing.call(
            runtime, params, offer_id=offer_id, kind=DraftKind.LETTER, rate=ctx.rate
        )
        try:
            fixed = letter_llm.parse_output(raw.text, ctx.chunks)
        except InvalidScore:
            fixed = None
        if fixed is not None and not fixed.refusal:
            letter = {**letter, **fixed.model_dump(exclude=_KEPT)}
            review = await _reviewed(
                runtime,
                ctx,
                letter,
                offer_id=offer_id,
                language=language,
                instruction=instruction,
                template=template,
                to_document=to_document,
                corrected=True,
            )
            letter = letter_review.apply_claims(letter, review)
            fixed_claims += len(review.claims)
    # Ce qui reste plus fort que le profil est retiré ; « Aucune invention » le dit.
    remaining = _flags(ctx, letter)
    if remaining:
        letter = claims_check.drop(letter, remaining)
    # Les règles de rédaction encore enfreintes : l'aveu et la logistique de trop sont retirés,
    # « junior » aussi, les paragraphes au-delà du quatrième regroupés (letter_rules.enforce).
    letter = _enforced(ctx, letter, language)
    # Une page A4 : la correction a pu rallonger la lettre.
    letter, _tries = await _fit_page(
        runtime, ctx, letter, language, template, to_document, offer_id=offer_id
    )
    measured = page_fit.fit(to_document(letter, language), template)
    left = _issues(ctx, letter, language)
    review = letter_review.Review(
        [
            letter_review.Criterion(
                c.key, c.label, *letter_review.page_check(measured.fits, measured.overflow_lines)
            )
            if c.key == "longueur"
            else letter_review.Criterion(
                c.key, c.label, *letter_review.rules_criterion(letter, left, review.consigne)
            )
            if c.key == "regles"
            else c
            for c in review.criteria
        ],
        review.claims,
        corrected=review.corrected,
        consigne=review.consigne,
    )
    if fixed_claims or remaining:
        count = fixed_claims + len(remaining)
        plural = "s" if count > 1 else ""
        reason = (
            f"{count} phrase{plural} plus forte{plural} que ton profil, "
            f"corrigée{plural} ou retirée{plural}."
        )
        review = letter_review.Review(
            [
                letter_review.Criterion(c.key, c.label, True, reason)
                if c.key == "invention" and not _flags(ctx, letter)
                else c
                for c in review.criteria
            ],
            review.claims,
            corrected=True,
        )
    async with runtime.sessionmaker.begin() as session:
        draft = await _get_draft(session, draft_id)
        draft.content = {**letter, "review": review.as_dict()}
        await session.flush()
        await session.refresh(draft)
        out = await _render(session, draft)
    log.info(
        "letter_reviewed",
        offer_id=offer_id,
        passed=review.passed,
        total=len(review.criteria),
        corrected=review.corrected,
        claims=fixed_claims,
        removed=len(remaining),
    )
    return out


def _without(letter: dict[str, Any], sentence: str) -> dict[str, Any] | None:
    """La lettre sans cette phrase (aux espaces près) ; None si elle n'y est pas."""
    wanted = " ".join(sentence.split())
    paragraphs = []
    found = False
    for paragraph in letter.get("paragraphs", []):
        text = " ".join(paragraph["text"].split())
        if not found and wanted in text:
            found = True
            text = " ".join(text.replace(wanted, " ").split())
        if text:
            paragraphs.append({**paragraph, "text": text})
    if not found:
        return None
    return {**letter, "paragraphs": paragraphs}


@router.post(
    "/letters/{draft_id}/false-claim",
    operation_id="markFalseClaim",
    responses={
        404: {"description": "Lettre introuvable"},
        409: {"description": "Réécrire : IA non configurée, profil vide ou budget atteint"},
        422: {"description": "Phrase introuvable dans cette version, ou seule phrase de la lettre"},
    },
)
async def mark_false_claim(request: Request, draft_id: int, body: FalseClaimIn) -> FalseClaimOut:
    """« Pas vrai » : la phrase rejoint les interdits du profil, puis elle est retirée de cette
    version, ou réécrite d'après le profil dans une nouvelle version."""
    runtime = get_runtime(request)
    sentence = " ".join(body.sentence.split())
    async with runtime.sessionmaker.begin() as session:
        draft = await _get_draft(session, draft_id)
        offer_id, language = draft.offer_id, draft.language
        without = _without(draft.content, sentence)
        if without is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "Phrase introuvable dans cette version."
            )
        if body.mode == "remove" and not without["paragraphs"]:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "C'est la seule phrase de la lettre : rédige plutôt une nouvelle version.",
            )
        claim = ForbiddenClaim(text=sentence, draft_id=draft_id)
        session.add(claim)
        await session.flush()
        claim_id = claim.id
        if body.mode == "remove":
            draft.content = without
            draft.edited_at = datetime.now(UTC)
            await session.flush()
            await session.refresh(draft)
            out = await _render(session, draft)
    if body.mode == "rewrite":
        out = await _write(
            runtime,
            offer_id,
            language=language,  # type: ignore[arg-type]
            base_draft_id=draft_id,
            instruction=(
                f"Cette phrase est fausse : « {sentence} ». Réécris-la au niveau exact de ce que "
                "disent les blocs du profil, ou retire-la s'ils n'en disent rien. Ne change rien "
                "d'autre."
            ),
            saved_instruction=f"Pas vrai : « {sentence} »"[:500],
        )
    log.info("letter_false_claim", draft_id=draft_id, mode=body.mode)
    return FalseClaimOut(letter=out, claim_id=claim_id)


@router.get("/forbidden-claims", operation_id="listForbiddenClaims")
async def list_forbidden_claims(request: Request) -> list[ForbiddenClaimOut]:
    """Les affirmations marquées « Pas vrai », les plus récentes d'abord."""
    async with get_runtime(request).sessionmaker() as session:
        rows = await session.scalars(select(ForbiddenClaim).order_by(ForbiddenClaim.id.desc()))
        return [ForbiddenClaimOut(id=c.id, text=c.text, created_at=c.created_at) for c in rows]


@router.delete(
    "/forbidden-claims/{claim_id}",
    operation_id="deleteForbiddenClaim",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_forbidden_claim(request: Request, claim_id: int) -> Response:
    """« Annuler », ou l'affirmation était vraie finalement : elle n'est plus interdite."""
    async with get_runtime(request).sessionmaker.begin() as session:
        claim = await session.get(ForbiddenClaim, claim_id)
        if claim is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "affirmation introuvable")
        await session.delete(claim)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/letters/{draft_id}", operation_id="editLetter")
async def edit_letter(request: Request, draft_id: int, body: LetterEdit) -> LetterOut:
    """Corrections de Kevin : la version modifiée devient celle qui compte."""
    async with get_runtime(request).sessionmaker.begin() as session:
        draft = await _get_draft(session, draft_id)
        draft.content = {
            **draft.content,
            "subject": body.subject.strip(),
            "paragraphs": [
                {"text": p.text.strip(), "chunk_ids": p.chunk_ids}
                for p in body.paragraphs
                if p.text.strip()
            ],
        }
        if body.language:
            draft.language = body.language
        draft.edited_at = datetime.now(UTC)
        await session.flush()
        await session.refresh(draft)
        return await _render(session, draft)


@router.put("/letters/{draft_id}/read", operation_id="markLetterRead")
async def mark_letter_read(request: Request, draft_id: int, body: LetterRead) -> LetterOut:
    """« J'ai relu la lettre » : coché ou décoché, gardé avec la version (pour un autre
    appareil)."""
    async with get_runtime(request).sessionmaker.begin() as session:
        draft = await _get_draft(session, draft_id)
        writing.mark_read(draft, body.read)
        await session.flush()
        await session.refresh(draft)
        return await _render(session, draft)


@router.get(
    "/letters/{draft_id}/docx",
    operation_id="downloadLetterDocx",
    response_class=Response,
    responses={200: {"content": {DOCX_TYPE: {}}}},
)
async def download_letter_docx(
    request: Request, draft_id: int, modele: Annotated[Template | None, Query()] = None
) -> Response:
    """Le Word, avec les réglages du PDF dans le modèle choisi (taille, interligne, marges)."""
    async with get_runtime(request).sessionmaker() as session:
        draft = await _get_draft(session, draft_id)
        offer = await session.get(Offer, draft.offer_id)
        assert offer is not None
        document = _document(
            await load_identity(session), await _recipient(session, offer, draft), draft
        )
        template = modele or _template(draft.content)
    company = "".join(c for c in (offer.company or "employeur") if c.isalnum() or c in " -")
    filename = f"Lettre - {company.strip()[:60]}.docx"
    return Response(
        to_docx(document, page_fit.fit(document, template).layout),
        media_type=DOCX_TYPE,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.get(
    "/letters/{draft_id}/pdf",
    operation_id="downloadLetterPdf",
    response_class=Response,
    responses={200: {"content": {"application/pdf": {}}}},
)
async def download_letter_pdf(
    request: Request, draft_id: int, modele: Annotated[Template, Query()] = "sobre"
) -> Response:
    """La même lettre en PDF (docs/25 §3.4), dans le modèle choisi (sobre par défaut)."""
    async with get_runtime(request).sessionmaker() as session:
        draft = await _get_draft(session, draft_id)
        offer = await session.get(Offer, draft.offer_id)
        assert offer is not None
        document = _document(
            await load_identity(session), await _recipient(session, offer, draft), draft
        )
    company = "".join(c for c in (offer.company or "employeur") if c.isalnum() or c in " -")
    filename = f"Lettre - {company.strip()[:60]}.pdf"
    layout = page_fit.fit(document, modele).layout
    return Response(
        letter_to_pdf(document, title=filename[:-4], template=modele, layout=layout),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.get("/letters/{draft_id}/page", operation_id="letterPage")
async def letter_page(
    request: Request, draft_id: int, modele: Annotated[Template, Query()] = "sobre"
) -> LetterPageOut:
    """Le PDF construit dans ce modèle, ses pages comptées : « Tient sur une page A4 », ou le
    débordement en lignes et l'endroit où la page 1 se termine (la marque de l'aperçu)."""
    async with get_runtime(request).sessionmaker() as session:
        draft = await _get_draft(session, draft_id)
        offer = await session.get(Offer, draft.offer_id)
        assert offer is not None
        document = _document(
            await load_identity(session), await _recipient(session, offer, draft), draft
        )
    result = page_fit.fit(document, modele)
    return LetterPageOut(
        fits=result.fits,
        overflow_lines=result.overflow_lines,
        adjusted=result.adjusted,
        break_paragraph=result.placement.break_paragraph,
        break_word=result.placement.break_word,
        font_size=result.layout.size,
        line_height=result.layout.leading,
        side_margin_cm=result.layout.side,
    )

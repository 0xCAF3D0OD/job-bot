"""CV adapté à une offre : sélection et ordre des blocs par l'IA, retouches, Word (docs/08 §4).

Comme pour la lettre, les coordonnées de Kevin sont ajoutées ici et jamais envoyées à l'IA.
"""

from dataclasses import asdict
from datetime import UTC, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal
from urllib.parse import quote

from fastapi import APIRouter, HTTPException, Query, Request, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from jobbot.api.routes import writing
from jobbot.db.models import Draft, DraftKind, Offer
from jobbot.letters.cv_document import CvDocument, assemble_cv, cv_to_docx, section_of
from jobbot.letters.document import Identity
from jobbot.letters.pdf import Template, cv_to_pdf
from jobbot.letters.service import load_identity
from jobbot.llm import cv as cv_llm
from jobbot.llm import cv_reasons, cv_translate
from jobbot.llm.scoring import InvalidScore, ProfileChunkData
from jobbot.log import get_logger
from jobbot.runtime import Runtime
from jobbot.scoring import service as scoring_service
from jobbot.scoring.service import active_profile

router = APIRouter(prefix="/api", tags=["cvs"])
log = get_logger(__name__)
# Estimation prudente (docs/08 §6) : moins de texte produit que pour la lettre.
CV_ESTIMATE_USD = Decimal("0.05")
DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
Language = Literal["fr", "en", "de"]
Section = Literal["experience", "competence", "formation", "langues"]


def _runtime(request: Request) -> Runtime:
    runtime: Runtime = request.app.state.runtime
    return runtime


class SegmentOut(BaseModel):
    text: str
    strong: bool


class CvItemOut(BaseModel):
    chunk_id: int
    title: str | None
    content: list[SegmentOut]


class CvSectionOut(BaseModel):
    key: Section
    heading: str
    items: list[CvItemOut]


class CvDocumentOut(BaseModel):
    language: Language
    name: str
    headline: str
    contacts: list[str]
    summary_heading: str
    summary: str
    sections: list[CvSectionOut]
    missing_identity: list[str]


class CvBlock(BaseModel):
    """Un bloc de profil qui peut figurer dans le CV ; cochés d'abord, dans l'ordre du CV."""

    id: int
    title: str
    section: Section
    selected: bool


class CvReasonOut(BaseModel):
    """La ligne « Pourquoi » d'un changement (§32 et §37 du 16.11). `target` : « summary » pour le
    profil, sinon l'identifiant du bloc déplacé ou retiré. `origin: "user"` : changement demandé
    par l'utilisateur (« Demandé par toi »), sans raison de l'IA. `quotes` : les mots de l'annonce
    cités par la raison, vérifiés dans l'offre."""

    target: int | Literal["summary"]
    origin: Literal["ai", "user"]
    text: str | None = None
    quotes: list[str] = []


class CvUserRequestOut(BaseModel):
    """Une demande de l'utilisateur (retouche ou consigne), gardée d'une version à l'autre.
    `applied: false` : cette version ne la reprend pas (« N de tes demandes ne sont pas reprises »,
    bouton « Les réappliquer »). `after` : le bloc qui doit précéder `target` (None : en tête) ;
    `text` : le résumé demandé."""

    target: int | Literal["summary"]
    kind: Literal["summary", "removed", "added", "moved"]
    text: str | None = None
    after: int | None = None
    applied: bool


class CvOut(BaseModel):
    id: int
    offer_id: int
    version: int
    language: Language
    headline: str
    summary: str
    chunk_ids: list[int]
    keywords: list[str]
    instruction: str | None
    model: str | None
    created_at: datetime
    edited_at: datetime | None
    blocks: list[CvBlock]
    document: CvDocumentOut
    # « J'ai relu le CV » (maquette Preparer, comme la lettre) : gardé avec la version.
    read_at: datetime | None = None
    # Les blocs du CV d'origine dans leur ordre (MODIFICATIONS du 9 novembre, §14) : le panneau
    # « Adapté pour cette offre » compare la version à cet ordre pour dire ce qui a changé et
    # pouvoir l'annuler.
    origin_ids: list[int] = []
    # Le résumé de la version dont celle-ci part (vide pour une première version ou une version
    # antérieure au 19.11) : « Avant » le cite, « Annuler ce changement » le remet (Kevin, 19.11).
    origin_summary: str = ""
    reasons: list[CvReasonOut] = []
    user_requests: list[CvUserRequestOut] = []


class CvRead(BaseModel):
    read: bool


class CvRequest(BaseModel):
    language: Language | None = None
    instruction: Annotated[str, Field(max_length=500)] | None = None
    base_draft_id: int | None = None


class CvEdit(BaseModel):
    headline: Annotated[str, Field(max_length=120)]
    summary: Annotated[str, Field(max_length=1500)]
    chunk_ids: list[int] = Field(min_length=1, max_length=40)
    keywords: list[Annotated[str, Field(max_length=60)]] | None = Field(default=None, max_length=30)


async def _latest_content(runtime: Runtime, offer_id: int) -> dict[str, Any] | None:
    async with runtime.sessionmaker() as session:
        latest = await session.scalar(
            select(Draft)
            .where(Draft.offer_id == offer_id, Draft.kind == DraftKind.CV)
            .order_by(Draft.version.desc())
            .limit(1)
        )
        return dict(latest.content) if latest else None


def _eligible(chunks: list[ProfileChunkData]) -> dict[int, ProfileChunkData]:
    return {c.id: c for c in chunks if c.kind in cv_llm.CV_KINDS}


def _translations(
    content: dict[str, Any], language: str, chunks: dict[int, ProfileChunkData]
) -> dict[int, tuple[str, str]]:
    """Les traductions de la version encore valables : même langue, bloc inchangé depuis."""
    if content.get("translations_language") != language:
        return {}
    found: dict[int, tuple[str, str]] = {}
    for key, value in (content.get("translations") or {}).items():
        chunk = chunks.get(int(key))
        if chunk is not None and cv_translate.fingerprint(chunk) == value.get("hash"):
            found[chunk.id] = (value["title"], value["content"])
    return found


def _document(draft: Draft, chunks: dict[int, ProfileChunkData], identity: Identity) -> CvDocument:
    content = draft.content
    return assemble_cv(
        identity,
        chunks,
        content["chunk_ids"],
        language=draft.language,
        headline=content.get("headline", ""),
        summary=content.get("summary", ""),
        keywords=content.get("keywords", []),
        translations=_translations(content, draft.language, chunks),
    )


def _reasons(content: dict[str, Any]) -> list[CvReasonOut]:
    user = [r["target"] for r in content.get("user_requests", []) if cv_reasons.applied(r, content)]
    ai = [
        CvReasonOut(target=r["target"], origin="ai", text=r["text"], quotes=r.get("quotes", []))
        for r in content.get("reasons", [])
        if r.get("target") not in user
    ]
    return ai + [CvReasonOut(target=t, origin="user") for t in user]


def _requests(content: dict[str, Any]) -> list[CvUserRequestOut]:
    return [
        CvUserRequestOut(
            target=r["target"],
            kind=r["kind"],
            text=r.get("text"),
            after=r.get("after"),
            applied=cv_reasons.applied(r, content),
        )
        for r in content.get("user_requests", [])
    ]


async def _render(session: AsyncSession, draft: Draft) -> CvOut:
    chunks = _eligible(await active_profile(session))
    identity = await load_identity(session)
    selected = [i for i in draft.content["chunk_ids"] if i in chunks]
    rest = [c for c in chunks.values() if c.id not in selected]
    blocks = [
        CvBlock(id=c.id, title=c.title, section=section_of(c), selected=c.id in selected)
        for c in [chunks[i] for i in selected] + rest
    ]
    return CvOut(
        id=draft.id,
        offer_id=draft.offer_id,
        version=draft.version,
        language=draft.language,
        headline=draft.content.get("headline", ""),
        summary=draft.content.get("summary", ""),
        chunk_ids=selected,
        keywords=draft.content.get("keywords", []),
        instruction=draft.instruction,
        model=draft.model,
        created_at=draft.created_at,
        edited_at=draft.edited_at,
        blocks=blocks,
        document=CvDocumentOut.model_validate(asdict(_document(draft, chunks, identity))),
        read_at=draft.content.get("read_at"),
        origin_ids=list(chunks),
        origin_summary=draft.content.get("origin_summary", ""),
        reasons=_reasons(draft.content),
        user_requests=_requests(draft.content),
    )


@router.get("/offers/{offer_id}/cvs", operation_id="listCvs")
async def list_cvs(request: Request, offer_id: int) -> list[CvOut]:
    """Toutes les versions, la plus récente d'abord."""
    async with _runtime(request).sessionmaker() as session:
        if await session.get(Offer, offer_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "offre introuvable")
        drafts = await session.scalars(
            select(Draft)
            .where(Draft.offer_id == offer_id, Draft.kind == DraftKind.CV)
            .order_by(Draft.version.desc())
        )
        return [await _render(session, d) for d in drafts]


async def _translate(
    runtime: Runtime,
    offer_id: int,
    chunks: list[ProfileChunkData],
    language: Language,
    previous: dict[str, Any] | None,
    rate: Decimal,
) -> dict[str, Any]:
    eligible = list(_eligible(chunks).values())
    known = cv_translate.reusable(previous, eligible, language)
    todo = [
        c
        for c in eligible
        if str(c.id) not in known and cv_translate.needs_translation(c, language)
    ]
    if todo:
        settings = runtime.settings
        params = cv_translate.request_params(
            settings.llm_model, settings.llm_writing_effort, todo, language
        )
        raw = await writing.call(runtime, params, offer_id=offer_id, kind=DraftKind.CV, rate=rate)
        try:
            known |= cv_translate.parse_output(raw.text, todo)
        except InvalidScore:
            raise writing.unusable() from None
        log.info("cv_translated", offer_id=offer_id, blocks=len(todo), language=language)
    return {"translations": known, "translations_language": language}


EMPTY_REQUEST = "Dis-moi ce que tu veux changer dans ton CV."


@router.post(
    "/offers/{offer_id}/cvs",
    operation_id="writeCv",
    status_code=status.HTTP_201_CREATED,
    responses={
        409: {
            "description": "IA non configurée, profil vide, budget atteint ou compte indisponible"
        },
        422: {"description": "La demande ne demande rien (« hello ») : aucune version"},
        502: {"description": "Réponse de l'IA inutilisable"},
        503: {"description": "IA momentanément indisponible"},
    },
)
async def write_cv(request: Request, offer_id: int, body: CvRequest) -> CvOut:
    """L'IA choisit et ordonne les blocs, et écrit le titre et le résumé."""
    runtime = _runtime(request)
    settings = runtime.settings
    instruction = (body.instruction or "").strip() or None
    if instruction and cv_llm.is_empty_request(instruction):
        # « hello » : aucune version, rien de décompté (Kevin, 30.11.2026).
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, EMPTY_REQUEST)
    ctx = await writing.prepare(
        runtime,
        offer_id,
        DraftKind.CV,
        base_draft_id=body.base_draft_id,
        instruction=instruction,
        estimate_usd=CV_ESTIMATE_USD,
    )
    params = cv_llm.request_params(
        settings.llm_model,
        settings.llm_writing_effort,
        ctx.chunks,
        ctx.offer,
        language=body.language,
        assessment=ctx.assessment,
        previous=ctx.previous,
        instruction=instruction,
    )
    raw = await writing.call(runtime, params, offer_id=offer_id, kind=DraftKind.CV, rate=ctx.rate)
    try:
        output = cv_llm.parse_output(raw.text, ctx.chunks)
    except InvalidScore:
        raise writing.unusable() from None

    content = output.model_dump(exclude={"language"})
    # Le CV en entier dans sa langue (Kevin, 30.11) : les blocs écrits dans une autre langue sont
    # traduits, une fois ; une version suivante reprend les traductions des blocs inchangés.
    content |= await _translate(
        runtime,
        offer_id,
        ctx.chunks,
        output.language,
        ctx.previous or await _latest_content(runtime, offer_id),
        ctx.rate,
    )
    # Le résumé d'avant l'adaptation, pour « Annuler ce changement » sur Profil (Kevin, 19.11) ;
    # une retouche le garde (edit_cv ne le retire pas).
    content["origin_summary"] = (ctx.previous or {}).get("summary", "")
    if instruction and ctx.previous is not None:
        # « Demander une modification du CV » : ce qui change est demandé par l'utilisateur.
        content |= cv_reasons.carry_over(ctx.previous, content)
    else:
        # Sans consigne, les demandes de la version précédente restent connues, reprises ou non.
        content |= cv_reasons.keep_requests(
            ctx.previous or await _latest_content(runtime, offer_id)
        )
    async with runtime.sessionmaker.begin() as session:
        draft = await writing.add_version(
            session,
            offer_id,
            DraftKind.CV,
            language=output.language,
            content=content,
            instruction=instruction,
            model=raw.model,
            prompt_version=cv_llm.PROMPT_VERSION,
        )
        out = await _render(session, draft)
    left = cv_translate.document_foreign(out.document)
    if left:
        # Le nombre seulement : le texte du CV ne va pas dans le journal (J-1).
        log.warning("cv_translation_incomplete", offer_id=offer_id, sentences=len(left))
    # Préparée avant sa note, ou offre écartée qu'on prépare : la note part maintenant (A2).
    await scoring_service.score_if_unscored(runtime, offer_id)
    log.info("cv_written", offer_id=offer_id, version=out.version, blocks=len(out.chunk_ids))
    return out


@router.put("/cvs/{draft_id}", operation_id="editCv")
async def edit_cv(request: Request, draft_id: int, body: CvEdit) -> CvOut:
    """Retouches de Kevin : blocs cochés et leur ordre, titre, résumé."""
    async with _runtime(request).sessionmaker.begin() as session:
        draft = await writing.get_draft(session, draft_id, DraftKind.CV)
        eligible = _eligible(await active_profile(session))
        ids = list(dict.fromkeys(i for i in body.chunk_ids if i in eligible))
        if not ids:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "aucun bloc de profil valide coché"
            )
        # Une retouche défait « J'ai relu le CV », comme pour la lettre ; ce qu'elle change
        # n'a plus la raison de l'IA (« Demandé par toi »).
        dropped = ("read_at", "reasons", "user_requests")
        before = draft.content
        content = {
            **{k: v for k, v in before.items() if k not in dropped},
            "headline": body.headline.strip(),
            "summary": body.summary.strip(),
            "chunk_ids": ids,
            **(
                {"keywords": [k.strip() for k in body.keywords if k.strip()]}
                if body.keywords is not None
                else {}
            ),
        }
        draft.content = content | cv_reasons.carry_over(before, content)
        draft.edited_at = datetime.now(UTC)
        await session.flush()
        await session.refresh(draft)
        return await _render(session, draft)


@router.put("/cvs/{draft_id}/read", operation_id="markCvRead")
async def mark_cv_read(request: Request, draft_id: int, body: CvRead) -> CvOut:
    """« J'ai relu le CV » : coché ou décoché, gardé avec la version (pour un autre appareil)."""
    async with _runtime(request).sessionmaker.begin() as session:
        draft = await writing.get_draft(session, draft_id, DraftKind.CV)
        content = {k: v for k, v in draft.content.items() if k != "read_at"}
        if body.read:
            content["read_at"] = datetime.now(UTC).isoformat()
        draft.content = content
        await session.flush()
        await session.refresh(draft)
        return await _render(session, draft)


@router.get(
    "/cvs/{draft_id}/docx",
    operation_id="downloadCvDocx",
    response_class=Response,
    responses={200: {"content": {DOCX_TYPE: {}}}},
)
async def download_cv_docx(request: Request, draft_id: int) -> Response:
    async with _runtime(request).sessionmaker() as session:
        draft = await writing.get_draft(session, draft_id, DraftKind.CV)
        offer = await session.get(Offer, draft.offer_id)
        assert offer is not None
        chunks = _eligible(await active_profile(session))
        document = _document(draft, chunks, await load_identity(session))
    company = "".join(c for c in (offer.company or "employeur") if c.isalnum() or c in " -")
    filename = f"CV - {company.strip()[:60]}.docx"
    return Response(
        cv_to_docx(document),
        media_type=DOCX_TYPE,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )


@router.get(
    "/cvs/{draft_id}/pdf",
    operation_id="downloadCvPdf",
    response_class=Response,
    responses={200: {"content": {"application/pdf": {}}}},
)
async def download_cv_pdf(
    request: Request, draft_id: int, modele: Annotated[Template, Query()] = "sobre"
) -> Response:
    """Le même CV en PDF, pour les formulaires en ligne (docs/25 §3.4), dans le modèle choisi."""
    async with _runtime(request).sessionmaker() as session:
        draft = await writing.get_draft(session, draft_id, DraftKind.CV)
        offer = await session.get(Offer, draft.offer_id)
        assert offer is not None
        chunks = _eligible(await active_profile(session))
        document = _document(draft, chunks, await load_identity(session))
    company = "".join(c for c in (offer.company or "employeur") if c.isalnum() or c in " -")
    filename = f"CV - {company.strip()[:60]}.pdf"
    return Response(
        cv_to_pdf(document, title=filename[:-4], template=modele),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(filename)}"},
    )

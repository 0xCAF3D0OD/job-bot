"""Le CV en entier dans sa langue (Kevin, 30.11.2026) : les blocs de profil traduits.

L'IA de cv.py écrit le titre et le résumé dans la langue du CV, mais reprend les blocs tels
quels. Quand un bloc est dans une autre langue que le CV, il est traduit ici, une fois : la
traduction est gardée dans la version (`content["translations"]`, avec l'empreinte du texte
d'origine) et reprise par les versions suivantes tant que le bloc ne change pas.

`foreign_sentences` repère ce qui reste dans une autre langue : une phrase ou un mois. Elle sert
aux tests et au journal (`cv_translation_incomplete`).
"""

import hashlib
import json
import re
from importlib import resources
from typing import Any

from pydantic import BaseModel, Field, ValidationError

from jobbot.llm import letter_rules
from jobbot.llm.letter import Language
from jobbot.llm.scoring import InvalidScore, ProfileChunkData

PROMPT_VERSION = "cv-translate-v1"
INSTRUCTIONS = (
    resources.files("jobbot.llm").joinpath(f"prompts/{PROMPT_VERSION}.md").read_text("utf-8")
)
MAX_TOKENS = 8_000

# Des mots outils propres à chaque langue (aucun n'existe tel quel dans les deux autres).
_STOPWORDS: dict[str, frozenset[str]] = {
    "fr": frozenset(
        [
            "le",
            "la",
            "les",
            "des",
            "du",
            "un",
            "une",
            "et",
            "est",
            "sont",
            "dans",
            "pour",
            "avec",
            "sur",
            "par",
            "au",
            "aux",
            "ce",
            "cette",
            "ces",
            "qui",
            "que",
            "pas",
            "ou",
            "mais",
            "son",
            "sa",
            "ses",
            "leur",
            "nous",
            "vous",
            "je",
            "mon",
            "ma",
            "mes",
            "en",
            "à",
            "été",
            "être",
            "avoir",
            "de",
            "sans",
            "chez",
        ]
    ),
    "en": frozenset(
        [
            "the",
            "and",
            "of",
            "to",
            "for",
            "with",
            "on",
            "by",
            "is",
            "are",
            "were",
            "this",
            "that",
            "these",
            "from",
            "at",
            "as",
            "or",
            "be",
            "been",
            "have",
            "has",
            "my",
            "our",
            "their",
            "it",
            "its",
            "which",
            "who",
        ]
    ),
    "de": frozenset(
        [
            "der",
            "die",
            "das",
            "und",
            "ist",
            "sind",
            "mit",
            "für",
            "auf",
            "von",
            "zu",
            "im",
            "den",
            "dem",
            "ein",
            "eine",
            "einer",
            "eines",
            "bei",
            "nicht",
            "oder",
            "auch",
            "als",
            "wie",
            "wir",
            "ich",
            "mein",
            "meine",
            "sich",
            "aus",
            "nach",
            "über",
        ]
    ),
}
# Le vocabulaire des CV qui ne se traduit jamais pareil : langues et niveaux (toute casse).
_LEXICON: dict[str, frozenset[str]] = {
    "fr": frozenset(
        [
            "anglais",
            "allemand",
            "français",
            "italien",
            "espagnol",
            "langue",
            "maternelle",
            "courant",
            "notions",
            "niveau",
            "expérience",
            "expériences",
            "compétences",
            "formation",
        ]
    ),
    "en": frozenset(
        [
            "english",
            "german",
            "french",
            "italian",
            "spanish",
            "native",
            "fluent",
            "proficient",
            "experience",
            "skills",
            "education",
        ]
    ),
    "de": frozenset(
        [
            "englisch",
            "deutsch",
            "französisch",
            "italienisch",
            "spanisch",
            "muttersprache",
            "fliessend",
            "kenntnisse",
            "berufserfahrung",
            "kompetenzen",
            "ausbildung",
        ]
    ),
}
_MONTHS: dict[str, frozenset[str]] = {
    "fr": frozenset(
        [
            "janvier",
            "février",
            "mars",
            "avril",
            "juin",
            "juillet",
            "août",
            "septembre",
            "octobre",
            "novembre",
            "décembre",
        ]
    ),
    "en": frozenset(
        [
            "january",
            "february",
            "march",
            "april",
            "june",
            "july",
            "august",
            "september",
            "october",
            "november",
            "december",
        ]
    ),
    "de": frozenset(
        [
            "januar",
            "februar",
            "märz",
            "april",
            "mai",
            "juni",
            "juli",
            "august",
            "september",
            "oktober",
            "november",
            "dezember",
        ]
    ),
}
_WORD = re.compile(r"[^\W\d_]+")
_SENTENCE = re.compile(r"(?<=[.!?])\s+|\n+")
# Des lettres propres à une langue, dans un mot en minuscules (un nom propre garde ses accents :
# « Témoin Informatique SA » reste tel quel dans un CV anglais).
_LETTERS = {"fr": re.compile(r"[éèêëàâçùûôîœ]"), "de": re.compile(r"[äöüß]")}
_ELISION = re.compile(r"\b(?:d|l|qu|j|n|s|c)['\u2019](?=\w)", re.IGNORECASE)


def _words(text: str) -> list[str]:
    return [w.lower() for w in _WORD.findall(text)]


def _scores(text: str) -> dict[str, int]:
    words = _WORD.findall(text)
    # Seulement les mots en minuscules : « SA » (société anonyme) n'est pas « sa ».
    lower = [w for w in words if w.islower()]
    scores = {lang: sum(w in stop for w in lower) for lang, stop in _STOPWORDS.items()}
    for lang, lexicon in _LEXICON.items():
        scores[lang] += sum(w.lower() in lexicon for w in words)
    scores["fr"] += len(_ELISION.findall(text))
    for lang, letters in _LETTERS.items():
        scores[lang] += sum(1 for w in words if w[:1].islower() and letters.search(w))
    return scores


def language_of(text: str) -> str | None:
    """La langue probable (fr, en, de) d'une phrase : mots outils, élisions (« d'une ») et lettres
    accentuées des mots en minuscules. None s'il n'y a aucun indice, ou autant pour deux langues."""
    scores = _scores(text)
    best = max(scores, key=lambda lang: scores[lang])
    second = max(n for lang, n in scores.items() if lang != best)
    if scores[best] == 0 or scores[best] <= second:
        return None
    return best


def foreign_sentences(texts: list[str], language: str) -> list[str]:
    """Les phrases écrites dans une autre langue que `language`, et celles qui citent un mois
    d'une autre langue (« novembre 2026 » dans un CV anglais)."""
    # Les mois d'une autre langue, sauf ceux écrits pareil (« April » en anglais et allemand).
    foreign_months = set().union(*(m for lang, m in _MONTHS.items() if lang != language))
    foreign_months -= _MONTHS.get(language, frozenset())
    found: list[str] = []
    for text in texts:
        for sentence in _SENTENCE.split(text or ""):
            sentence = sentence.strip()
            if not sentence:
                continue
            detected = language_of(sentence)
            if (detected and detected != language) or any(
                w in foreign_months for w in _words(sentence)
            ):
                found.append(sentence)
    return found


def document_foreign(document: Any) -> list[str]:
    """Ce qui reste dans une autre langue dans un CV assemblé (CvDocument) : titre, résumé et
    blocs. Les intitulés de formation n'y sont pas : un diplôme officiel garde son nom."""
    texts = [document.headline, document.summary]
    for section in document.sections:
        for item in section.items:
            if section.key != "formation" and item.title:
                texts.append(item.title)
            texts.append("".join(segment.text for segment in item.content))
    return foreign_sentences(texts, document.language)


def fingerprint(chunk: ProfileChunkData) -> str:
    return hashlib.sha256(f"{chunk.title}\n{chunk.content}".encode()).hexdigest()[:16]


def needs_translation(chunk: ProfileChunkData, language: str) -> bool:
    return bool(foreign_sentences([chunk.title, chunk.content], language))


def reusable(
    previous: dict[str, Any] | None, chunks: list[ProfileChunkData], language: str
) -> dict[str, dict[str, str]]:
    """Les traductions d'une version précédente encore valables : même langue, même texte."""
    if not previous or previous.get("translations_language") != language:
        return {}
    known = previous.get("translations") or {}
    current = {str(c.id): fingerprint(c) for c in chunks}
    return {k: v for k, v in known.items() if current.get(k) == v.get("hash")}


class _Block(BaseModel):
    id: int
    title: str = Field(max_length=400)
    content: str = Field(max_length=4000)


class _Output(BaseModel):
    blocks: list[_Block] = Field(max_length=60)


OUTPUT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "blocks": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "integer"},
                    "title": {"type": "string"},
                    "content": {"type": "string"},
                },
                "required": ["id", "title", "content"],
                "additionalProperties": False,
            },
        }
    },
    "required": ["blocks"],
    "additionalProperties": False,
}


def _escape(text: str) -> str:
    return text.replace("<", "&lt;").replace(">", "&gt;")


def request_params(
    model: str, effort: str, chunks: list[ProfileChunkData], language: Language
) -> dict[str, Any]:
    blocks = "\n".join(
        f'<bloc id="{c.id}">\n<titre>{_escape(c.title)}</titre>\n'
        f"<texte>{_escape(c.content)}</texte>\n</bloc>"
        for c in chunks
    )
    return {
        "model": model,
        "max_tokens": MAX_TOKENS,
        "system": [{"type": "text", "text": INSTRUCTIONS}],
        "messages": [{"role": "user", "content": f"<langue>{language}</langue>\n\n{blocks}"}],
        "output_config": {
            "effort": effort,
            "format": {"type": "json_schema", "schema": OUTPUT_SCHEMA},
        },
    }


def parse_output(text: str, chunks: list[ProfileChunkData]) -> dict[str, dict[str, str]]:
    """{id: {hash, title, content}} pour les blocs demandés ; un bloc oublié ou vide n'y est pas,
    ni un bloc dont la traduction change un chiffre (« 1-3 min » devenu « 1-5 minutes ») : il
    reste alors dans sa langue, jamais faux (lettre Auterion, 11.12.2026)."""
    try:
        output = _Output.model_validate(json.loads(text))
    except (json.JSONDecodeError, ValidationError) as exc:
        raise InvalidScore(f"réponse non conforme : {type(exc).__name__}") from exc
    asked = {c.id: c for c in chunks}
    return {
        str(b.id): {
            "hash": fingerprint(asked[b.id]),
            "title": b.title.strip(),
            "content": b.content.strip(),
        }
        for b in output.blocks
        if b.id in asked
        and b.title.strip()
        and b.content.strip()
        and not letter_rules.metric_problems(b.content, [asked[b.id].content])
    }

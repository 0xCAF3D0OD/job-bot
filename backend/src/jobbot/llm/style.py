"""Les signes d'écriture IA à refuser dans un texte envoyé à un employeur (décision de Kevin du
16.12.2026, docs/audit-2026-12/LISEZMOI-signes-ia.md).

Source : Wikipédia, « Signs of AI writing » (WikiProject AI Cleanup). Un recruteur qui les
reconnaît écarte la candidature. Une seule liste, en français, en anglais et en allemand :

- `findings` : les phrases qui portent un signe, une par signe et par phrase ;
- `repair` : ce que le code corrige seul, sans IA (tiret, markdown et émoji, connecteur en tête
  de phrase) ;
- `correction_lines` : une ligne par signe, à donner à l'IA pour une correction ;
- `guard` : les trois dans l'ordre, avec au plus un appel de correction.

Le texte n'est jamais journalisé : seulement le nombre de signes par identifiant (J-1).
"""

import re
from collections import Counter
from collections.abc import Awaitable, Callable, Iterable
from dataclasses import dataclass

from jobbot.llm.letter_rules import sentences

SIGNS = (
    "tiret",
    "connecteur",
    "participe",
    "emphase",
    "parallele",
    "cliche",
    "resume",
    "format",
    "crochet",
)
LANGUAGES = ("fr", "en", "de")

_I = re.IGNORECASE

# --- Les signes, par langue -----------------------------------------------------------------

_CONNECTORS = {
    "fr": r"De plus|En outre|Par ailleurs|Ainsi(?! que\b)|Néanmoins|Dès lors(?! que\b)",
    "en": r"Moreover|Furthermore|Additionally",
    "de": r"Darüber hinaus|Zudem|Ferner",
}
_SUMMARIES = {
    "fr": r"En résumé|En somme|En conclusion|Pour résumer",
    "en": r"In summary|Overall|In conclusion",
    "de": r"Zusammenfassend",
}
_COMMON = {
    "tiret": re.compile(r"\u2014|\s\u2013\s"),
    "format": re.compile(r"\*\*|^\s*#{1,6}\s|[\U0001F300-\U0001FAFF\u2600-\u27BF]", re.M),
    "crochet": re.compile(r"\[[^\]]+\]"),
}
_BY_LANGUAGE: dict[str, dict[str, re.Pattern[str]]] = {
    "fr": {
        "connecteur": re.compile(rf"^(?:{_CONNECTORS['fr']})\b", _I),
        "participe": re.compile(
            r",\s*(?:permettant|garantissant|offrant|renforçant|soulignant|illustrant|"
            r"reflétant|contribuant|favorisant|démontrant)\b",
            _I,
        ),
        "emphase": re.compile(
            r"\btémoign(?:e|ent|ant) de\b|\bjou(?:e|ent|ant|er) un rôle "
            r"(?:clé|essentiel|crucial|central)|\bpierre angulaire\b|\bvéritables?\b|"
            r"\bincontournables?\b|\bau cœur de\b",
            _I,
        ),
        "parallele": re.compile(r"\b(?:non|pas) seulement\b.*\bmais\b", _I),
        "cliche": re.compile(
            r"\ba retenu (?:toute )?mon attention\b|\bexactement ce que\b|"
            r"\bje serais ravi|\bpassionn(?:é|ée|és|ées)\b|\bdynamique et motivé",
            _I,
        ),
        "resume": re.compile(rf"^(?:{_SUMMARIES['fr']})\b", _I),
    },
    "en": {
        "connecteur": re.compile(rf"^(?:{_CONNECTORS['en']})\b", _I),
        "participe": re.compile(
            r",\s*(?:highlighting|showcasing|ensuring|reflecting|underscoring|fostering|"
            r"enabling)\b",
            _I,
        ),
        "emphase": re.compile(
            r"\btestament to\b|\bpivotal\b|\bplays? an? (?:key|vital|crucial) role\b|"
            r"\bunderscores?\b|\bcutting-edge\b|\bseamless(?:ly)?\b",
            _I,
        ),
        "parallele": re.compile(r"\bnot only\b.*\bbut\b|\bit'?s not\b.*\bit'?s\b", _I),
        "cliche": re.compile(
            r"\bcaught my attention\b|\bexactly the kind of\b|\bI am excited\b|"
            r"\bI'm excited\b|\bthrilled\b",
            _I,
        ),
        "resume": re.compile(rf"^(?:{_SUMMARIES['en']})\b", _I),
    },
    "de": {
        "connecteur": re.compile(rf"^(?:{_CONNECTORS['de']})\b", _I),
        "participe": re.compile(r",\s*wodurch\b|,\s*was\b[^.]*\bermöglicht", _I),
        "emphase": re.compile(r"\bentscheidende[nr]? Rolle\b|\bmaßgeblich|\bHerzstück", _I),
        "parallele": re.compile(r"\bnicht nur\b.*\bsondern\b", _I),
        "cliche": re.compile(r"\bhat meine Aufmerksamkeit geweckt\b|\bgenau das,? was\b", _I),
        "resume": re.compile(rf"^(?:{_SUMMARIES['de']})\b", _I),
    },
}

MESSAGES = {
    "tiret": "Ni tiret cadratin ni tiret en incise : une virgule, un deux-points ou une phrase",
    "connecteur": "Pas de connecteur de dissertation en tête de phrase (« De plus », « En "
    "outre », « Moreover », « Zudem »)",
    "participe": "Pas de participe en fin de phrase après une virgule (« , permettant… », "
    "« , ensuring… »)",
    "emphase": "Pas d'emphase (« témoigne de », « joue un rôle clé », « véritable », « pivotal »)",
    "parallele": "Pas de « non seulement… mais » (« not only… but », « nicht nur… sondern »)",
    "cliche": "Pas d'ouverture ni d'enthousiasme tout faits (« a retenu toute mon attention », "
    "« exactement ce que », « passionné »)",
    "resume": "Pas de phrase de résumé à la fin (« En résumé », « In summary »)",
    "format": "Ni markdown ni émoji",
    "crochet": "Pas de repère entre crochets à compléter",
}


@dataclass(frozen=True)
class Finding:
    """Un signe dans une phrase : son identifiant, la phrase et le passage reconnu."""

    id: str
    sentence: str
    match: str

    def text(self) -> str:
        return f"{MESSAGES[self.id]} : « {self.sentence} »"


def _normalize(text: str) -> str:
    return text.replace("\u2019", "'").replace("\u2018", "'")


def _sentences(text: str) -> list[str]:
    """Les phrases, ligne par ligne : « Madame, Monsieur, » et la phrase qui suit restent
    séparées, pour reconnaître un connecteur en tête."""
    return [s for line in text.splitlines() for s in sentences(line)]


def _patterns(language: str) -> dict[str, list[re.Pattern[str]]]:
    """Les signes de la langue ; une langue inconnue reçoit ceux des trois."""
    languages = [language] if language in _BY_LANGUAGE else list(LANGUAGES)
    patterns: dict[str, list[re.Pattern[str]]] = {key: [rx] for key, rx in _COMMON.items()}
    for lang in languages:
        for key, rx in _BY_LANGUAGE[lang].items():
            patterns.setdefault(key, []).append(rx)
    return patterns


def findings(text: str, language: str, *, allow: Iterable[str] = frozenset()) -> list[Finding]:
    """Les signes du texte, une ligne par signe et par phrase, dans l'ordre de SIGNS."""
    allowed = set(allow)
    patterns = _patterns(language)
    found: list[Finding] = []
    for sentence in _sentences(text):
        prepared = _normalize(sentence).lstrip('«"( ')
        for sign in SIGNS:
            if sign in allowed:
                continue
            for rx in patterns.get(sign, []):
                if m := rx.search(prepared):
                    found.append(Finding(sign, sentence, m.group(0)))
                    break
    return found


def counts(found: Iterable[Finding]) -> dict[str, int]:
    """Le nombre de signes par identifiant : seule trace dans le journal (J-1)."""
    return dict(Counter(f.id for f in found))


# --- Correction par le code ----------------------------------------------------------------

_DASH = re.compile(r"\s*\u2014\s*|\s+\u2013\s+")
_DOUBLED = re.compile(r",\s*([,.;:!?])")


def no_dash(text: str) -> str:
    """Le tiret cadratin (et le tiret en incise) devient une virgule. Un intervalle collé
    (« 80\u2013100 % ») reste tel quel."""
    return _DOUBLED.sub(r"\1", _DASH.sub(", ", text)).strip()


_BOLD = re.compile(r"\*\*")
_HEADING = re.compile(r"^\s*#{1,6}\s+", re.M)
_EMOJI = re.compile(r"\s?[\U0001F300-\U0001FAFF\u2600-\u27BF]\uFE0F?")
# Le connecteur en tête de phrase, retiré avec sa virgule. L'allemand n'est pas corrigé par le
# code : sans « Zudem », « Zudem habe ich … » devient une question (« Habe ich … ») ; l'IA
# corrige.
_HEAD_CONNECTOR = re.compile(
    rf"(^[ \t«\"(]*|[.!?][ \t]+)(?:{_CONNECTORS['fr']}|{_CONNECTORS['en']})\b,?[ \t]*(\w)",
    re.M | _I,
)
_SPACES = re.compile(r"[ \t]{2,}")


def _line_without_dash(line: str) -> str:
    fixed = no_dash(line) if line.strip() else ""
    return fixed.lstrip(", ") if fixed.startswith(",") else fixed


def repair(text: str) -> str:
    """Ce que le code corrige seul : tiret, markdown et émoji retirés, connecteur en tête de
    phrase retiré (la phrase reprend une majuscule). Les sauts de ligne restent."""
    text = "\n".join(_line_without_dash(line) for line in text.split("\n"))
    text = _HEADING.sub("", _BOLD.sub("", text))
    text = _EMOJI.sub("", text)
    text = _HEAD_CONNECTOR.sub(lambda m: m.group(1) + m.group(2).upper(), text)
    return "\n".join(_SPACES.sub(" ", line).rstrip() for line in text.split("\n")).strip()


def correction_lines(found: Iterable[Finding]) -> list[str]:
    """Une ligne par signe et par phrase, pour la consigne de correction."""
    return [f"- {f.text()}" for f in found]


def correction_message(text: str, found: list[Finding]) -> str:
    """Le message de la correction : le texte et ce qu'il faut changer, rien d'autre."""
    lines = "\n".join(correction_lines(found))
    return (
        f"<texte>\n{text}\n</texte>\n\n<a_corriger>\n{lines}\n</a_corriger>\n\n"
        "Réécris le texte en corrigeant seulement ces phrases, sans rien ajouter ni retirer "
        "d'autre. Rends seulement le texte, sans guillemets ni commentaire."
    )


async def guard(
    text: str,
    language: str,
    correct: Callable[[str, list[Finding]], Awaitable[str | None]],
    *,
    allow: Iterable[str] = frozenset(),
) -> tuple[str, dict[str, int]]:
    """Le garde-fou après une réponse de l'IA : `repair`, puis `findings` ; s'il reste un
    signe, un seul appel de correction (`correct`, qui rend None en cas d'échec), puis `repair`
    de nouveau. Ce qui reste est gardé tel quel : aucune phrase n'est retirée. Rend le texte et
    le nombre de signes trouvés avant la correction, par identifiant (pour le journal)."""
    text = repair(text)
    found = findings(text, language, allow=allow)
    if not found:
        return text, {}
    corrected = await correct(text, found)
    if corrected and corrected.strip():
        text = repair(corrected.strip().strip('"«» ').strip())
    return text, counts(found)

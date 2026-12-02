"""Filtre des prérequis non négociables (docs/04-profil-prerequis.md §3).

Fonctions pures, sans base. Règle d'or : une information inconnue n'exclut jamais une
offre ; seule une information présente et contraire à un prérequis l'écarte.
"""

import hashlib
import json
import re
from dataclasses import dataclass, field
from enum import StrEnum

from jobbot.core.normalize import normalize_text
from jobbot.core.places import CITY_CANTON, canton_in, criterion_place, place_key

# --- Prérequis ------------------------------------------------------------------------


class ContractType(StrEnum):
    INTERNSHIP = "stage"
    APPRENTICESHIP = "apprentissage"
    TEMPORARY = "temporaire"
    FREELANCE = "freelance"


class RemotePolicy(StrEnum):
    """Télétravail complet (docs/26 §3) : refusé hors de tes lieux, accepté s'il est ouvert
    depuis la Suisse (un poste réservé à d'autres pays est écarté), ou accepté partout."""

    REFUSE = "refuse"
    FROM_SWITZERLAND = "from_switzerland"
    ANYWHERE = "anywhere"


class Language(StrEnum):
    FRENCH = "francais"
    GERMAN = "allemand"
    ITALIAN = "italien"
    ENGLISH = "anglais"


class LanguageLevel(StrEnum):
    """Niveau d'une langue (prompt du 10 novembre, PR 17). « Non renseigné » n'écarte jamais une
    offre ; « Notions » l'écarte si elle exige la langue couramment (décision de Kevin, 10.11).
    « Intermédiaire (B1-B2) » (Kevin, 1.12) : l'écarte seulement si elle demande la langue
    courante ou en C1/C2, pas si elle demande B1-B2 ou de bonnes connaissances."""

    UNKNOWN = "unknown"
    NOTIONS = "notions"
    INTERMEDIATE = "intermediate"
    FLUENT = "fluent"
    NATIVE = "native"


@dataclass(frozen=True)
class Criteria:
    # Communes et/ou cantons acceptés (« Lausanne », « VD »). Vide : pas de règle de lieu.
    locations: tuple[str, ...] = ()
    remote_policy: RemotePolicy = RemotePolicy.REFUSE
    min_rate: int | None = None
    excluded_types: tuple[ContractType, ...] = ()
    banned_words: tuple[str, ...] = ()
    # Langue (nom libre, « allemand », « espagnol ») et niveau ; une langue absente vaut
    # « Non renseigné ».
    language_levels: tuple[tuple[str, LanguageLevel], ...] = ()

    @property
    def unspoken_languages(self) -> tuple[Language, ...]:
        """Langues que le filtre sait lire et que tu ne parles qu'avec des notions."""
        known = {lang.value: lang for lang in Language}
        return tuple(
            known[name]
            for name, level in self.language_levels
            if level is LanguageLevel.NOTIONS and name in known
        )

    @property
    def intermediate_languages(self) -> tuple[Language, ...]:
        """Langues que le filtre sait lire et que tu parles au niveau B1-B2."""
        known = {lang.value: lang for lang in Language}
        return tuple(
            known[name]
            for name, level in self.language_levels
            if level is LanguageLevel.INTERMEDIATE and name in known
        )

    def level_of(self, language: Language) -> LanguageLevel:
        return dict(self.language_levels).get(language.value, LanguageLevel.UNKNOWN)

    def digest(self) -> str:
        """Empreinte des prérequis : une évaluation faite avec d'autres prérequis est périmée."""
        fields: dict[str, object] = {
            "locations": sorted(self.locations),
            "remote_policy": self.remote_policy.value,
            "min_rate": self.min_rate,
            "excluded_types": sorted(self.excluded_types),
            "banned_words": sorted(self.banned_words),
            "unspoken_languages": sorted(self.unspoken_languages),
        }
        # Ajouté seulement s'il sert : les empreintes déjà calculées restent valables.
        if self.intermediate_languages:
            fields["intermediate_languages"] = sorted(self.intermediate_languages)
        payload = json.dumps(fields, sort_keys=True)
        return hashlib.sha256(payload.encode()).hexdigest()[:16]


# --- Mots-clés (affichés dans le formulaire) ------------------------------------------

CONTRACT_KEYWORDS: dict[ContractType, tuple[str, ...]] = {
    ContractType.INTERNSHIP: (
        "stage", "stagiaire", "internship", "intern", "praktikum", "praktikant",
        "trainee", "master thesis", "travail de master",
    ),
    ContractType.APPRENTICESHIP: (
        "apprenti", "apprentie", "apprentissage", "apprentice", "lehrstelle", "lernende",
        "lernender",
    ),
    ContractType.TEMPORARY: (
        "temporaire", "interim", "interimaire", "cdd", "duree determinee", "fixed term",
        "fixed-term", "temporary", "befristet", "temporar",
    ),
    ContractType.FREELANCE: ("freelance", "freelancer", "independant", "auto-entrepreneur"),
}  # fmt: skip

LANGUAGE_NAMES: dict[Language, tuple[str, ...]] = {
    Language.FRENCH: ("francais", "french", "franzosisch", "franzosischkenntnisse", "francese"),
    Language.GERMAN: ("allemand", "german", "deutsch", "deutschkenntnisse"),
    Language.ITALIAN: ("italien", "italian", "italienisch", "italiano"),
    Language.ENGLISH: ("anglais", "english", "englisch", "englischkenntnisse"),
}
# Mots qui, à moins de trois mots du nom de la langue, en font une exigence.
REQUIREMENT_WORDS = (
    "courant", "couramment", "indispensable", "requis", "obligatoire", "exige", "parfait",
    "maternelle", "fluent", "fluency", "native", "mandatory", "required", "fliessend",
    "fliessende", "zwingend", "verhandlungssicher", "muttersprache", "sehr gute", "c1", "c2",
)  # fmt: skip
# Ceux qui demandent plus que B1-B2 : ils écartent une langue au niveau intermédiaire. « requis »
# ou « indispensable » seuls n'en sont pas : « anglais B2 requis » lui convient (Kevin, 1.12).
FLUENT_WORDS = (
    "courant", "couramment", "parfait", "maternelle", "fluent", "fluency", "native",
    "fliessend", "fliessende", "verhandlungssicher", "muttersprache", "sehr gute", "c1", "c2",
)  # fmt: skip

_REMOTE = re.compile(r"\b(home office|teletravail|remote|full remote|homeoffice)\b")


# --- Évaluation -----------------------------------------------------------------------


@dataclass(frozen=True)
class Reason:
    rule: str  # locations | remote | remote_region | min_rate | contract | banned_word | language
    message: str


@dataclass(frozen=True)
class OfferFacts:
    title: str
    company: str | None = None
    location: str | None = None
    snippet: str | None = None
    rate_min: int | None = None
    rate_max: int | None = None
    # Télétravail relevé par l'IA à la notation (docs/26 §2), inconnu avant.
    remote: str | None = None
    remote_region: str | None = None
    remote_from_switzerland: bool | None = None


@dataclass
class Evaluation:
    passed: bool
    reasons: list[Reason] = field(default_factory=list)


def canton_of(location: str | None) -> str | None:
    """Le canton d'un lieu : nommé (« Lausanne, VD », « Sion, Valais ») ou celui d'une ville
    connue (« Berne » → BE)."""
    return canton_in(location) or CITY_CANTON.get(place_key(location)) if location else None


def contains(text: str, phrase: str) -> bool:
    """L'expression entière dans le texte (pas un morceau de mot)."""
    return re.search(rf"(?<!\w){re.escape(phrase)}(?!\w)", text) is not None


_contains = contains


def remote_location(location: str | None) -> bool:
    """Le lieu de l'offre annonce un poste à distance (« Remote », « Home office »)."""
    return bool(location and _REMOTE.search(normalize_text(location)))


def _full_remote(facts: OfferFacts) -> bool:
    if facts.remote == "full":
        return True
    return bool(facts.location and _REMOTE.search(normalize_text(facts.location)))


def _check_remote_region(facts: OfferFacts, criteria: Criteria) -> Reason | None:
    """Télétravail complet réservé à d'autres pays : écarté si tu ne l'acceptes qu'ouvert
    depuis la Suisse. Sans précision dans l'annonce, l'offre reste (règle d'or)."""
    if criteria.remote_policy is not RemotePolicy.FROM_SWITZERLAND or not _full_remote(facts):
        return None
    if facts.remote_from_switzerland is not False:
        return None
    region = facts.remote_region or "un autre pays"
    return Reason("remote_region", f"Télétravail réservé : {region}, pas ouvert depuis la Suisse")


def _check_location(
    facts: OfferFacts, criteria: Criteria, city_cantons: dict[str, str]
) -> Reason | None:
    # Sans lieux saisis, aucune règle de lieu, télétravail compris.
    if not facts.location or not criteria.locations:
        return None
    if _full_remote(facts):
        if criteria.remote_policy is not RemotePolicy.REFUSE:
            return None
        return Reason("remote", f"Lieu : télétravail complet ({facts.location}), non accepté")

    # Les deux côtés passent par la même clé (core/places.py) : variantes de langue, taux, pays et
    # codes postaux ne font plus écarter une offre (« Berne » avec « bern », « Zurich 80-100 % »).
    places = [criterion_place(loc) for loc in criteria.locations if loc.strip()]
    wanted_cantons = {value for kind, value in places if kind == "canton"}
    wanted_cities = {value for kind, value in places if kind == "city"}
    city = place_key(facts.location)
    if not city and not canton_in(facts.location):
        # Rien de lisible dans le lieu (« Suisse ») : on ne sait pas, on n'écarte pas.
        return None
    if city in wanted_cities:
        return None
    canton = canton_in(facts.location) or city_cantons.get(city) or CITY_CANTON.get(city)
    if canton in wanted_cantons:
        return None
    if canton is None and wanted_cantons:
        # Canton inconnu alors que tu acceptes des cantons : on ne sait pas, on n'écarte pas.
        return None
    return Reason("locations", f"Lieu : {facts.location} n'est pas dans tes lieux acceptés")


def _check_rate(facts: OfferFacts, criteria: Criteria) -> Reason | None:
    if criteria.min_rate is None or facts.rate_max is None:
        return None
    if facts.rate_max >= criteria.min_rate:
        return None
    rate = (
        f"{facts.rate_max} %"
        if facts.rate_min in (None, facts.rate_max)
        else f"{facts.rate_min}-{facts.rate_max} %"
    )
    return Reason("min_rate", f"Taux : {rate}, sous ton minimum de {criteria.min_rate} %")


def evaluate(
    facts: OfferFacts, criteria: Criteria, city_cantons: dict[str, str] | None = None
) -> Evaluation:
    """Applique tous les prérequis. `city_cantons` : canton connu de villes sans canton."""
    reasons: list[Reason] = []
    title = normalize_text(facts.title)
    text = normalize_text(f"{facts.title} {facts.snippet or ''}")

    if reason := _check_location(facts, criteria, city_cantons or {}):
        reasons.append(reason)
    if reason := _check_remote_region(facts, criteria):
        reasons.append(reason)
    if reason := _check_rate(facts, criteria):
        reasons.append(reason)

    for contract in criteria.excluded_types:
        hit = next(
            (k for k in CONTRACT_KEYWORDS[contract] if _contains(text, normalize_text(k))), None
        )
        if hit:
            reasons.append(Reason("contract", f"Type : {contract.value} (« {hit} »)"))

    for word in criteria.banned_words:
        normalized = normalize_text(word)
        if normalized and _contains(title, normalized):
            reasons.append(Reason("banned_word", f"Mot interdit dans le titre : « {word} »"))

    for language in criteria.unspoken_languages:
        if phrase := _language_requirement(text, language):
            reasons.append(Reason("language", f"Langue : {language.value} exigé (« {phrase} »)"))
    for language in criteria.intermediate_languages:
        if phrase := _language_requirement(text, language, FLUENT_WORDS):
            reasons.append(Reason("language", f"Langue : {language.value} exigé (« {phrase} »)"))

    return Evaluation(passed=not reasons, reasons=reasons)


def languages_to_check(text: str, criteria: Criteria) -> list[Language]:
    """Langues exigées par l'annonce, au niveau non renseigné (« Langue à vérifier »)."""
    normalized = normalize_text(text)
    return [
        language
        for language in Language
        if criteria.level_of(language) is LanguageLevel.UNKNOWN
        and _language_requirement(normalized, language)
    ]


def _language_requirement(
    text: str, language: Language, required: tuple[str, ...] = REQUIREMENT_WORDS
) -> str | None:
    """Phrase qui exige la langue, si le texte en contient une : le nom de la langue et un
    mot d'exigence à moins de trois mots l'un de l'autre."""
    words = text.split()
    names = {normalize_text(n) for n in LANGUAGE_NAMES[language]}
    requirements = [normalize_text(w).split() for w in required]
    for index, word in enumerate(words):
        if word not in names:
            continue
        window_start = max(0, index - 3)
        window = words[window_start : index + 4]
        for requirement in requirements:
            for pos in range(len(window) - len(requirement) + 1):
                if window[pos : pos + len(requirement)] == requirement:
                    return " ".join(window)
    return None

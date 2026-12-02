"""Règles du filtre (core/filter.py), dont des titres réels tirés des alertes."""

import pytest

from jobbot.core.filter import (
    ContractType,
    Criteria,
    Language,
    LanguageLevel,
    OfferFacts,
    RemotePolicy,
    canton_of,
    evaluate,
    languages_to_check,
)


def rules(
    facts: OfferFacts, criteria: Criteria, cantons: dict[str, str] | None = None
) -> list[str]:
    return [r.rule for r in evaluate(facts, criteria, cantons).reasons]


def test_no_criteria_lets_everything_pass() -> None:
    assert evaluate(OfferFacts("Stage vente Zürich", location="Zürich, ZH"), Criteria()).passed


@pytest.mark.parametrize(
    ("location", "excluded"),
    [
        ("Pully, VD", False),  # canton accepté
        ("1020 Renens VD", False),
        ("Genève", False),  # commune acceptée
        ("Geneve", False),  # sans accent
        ("Zürich, ZH", True),  # canton connu, refusé
        ("Biel/Bienne", True),  # canton connu (BE), refusé
        ("Ennetbürgen", False),  # canton inconnu : on n'écarte pas
        (None, False),  # lieu inconnu : on n'écarte pas
    ],
)
def test_locations(location: str | None, excluded: bool) -> None:
    criteria = Criteria(locations=("VD", "Genève"))
    assert ("locations" in rules(OfferFacts("Admin", location=location), criteria)) is excluded


def test_city_canton_learned_from_other_offers() -> None:
    criteria = Criteria(locations=("VD",))
    facts = OfferFacts("Admin", location="Prilly")
    assert rules(facts, criteria) == []  # canton inconnu
    assert rules(facts, criteria, {"prilly": "VD"}) == []
    assert rules(OfferFacts("Admin", location="Wil"), criteria, {"wil": "SG"}) == ["locations"]


def test_cities_only_excludes_other_known_cities() -> None:
    assert rules(OfferFacts("A", location="Zürich"), Criteria(locations=("Lausanne",))) == [
        "locations"
    ]


@pytest.mark.parametrize(
    ("policy", "excluded"),
    [
        (RemotePolicy.FROM_SWITZERLAND, False),
        (RemotePolicy.ANYWHERE, False),
        (RemotePolicy.REFUSE, True),
    ],
)
def test_full_remote(policy: RemotePolicy, excluded: bool) -> None:
    facts = OfferFacts("Cloud Consultant", location="Home Office")
    criteria = Criteria(locations=("VD",), remote_policy=policy)
    assert ("remote" in rules(facts, criteria)) is excluded
    # Sans lieux saisis, le télétravail n'est pas filtré.
    assert rules(facts, Criteria(remote_policy=policy)) == []


def test_remote_region_from_switzerland() -> None:
    """Télétravail complet réservé à d'autres pays : écarté seulement « depuis la Suisse »,
    même sans lieux saisis ; sans précision dans l'annonce, l'offre reste."""
    us_only = OfferFacts(
        "SRE", location="New York", remote="full", remote_region="US only",
        remote_from_switzerland=False,
    )  # fmt: skip
    swiss = Criteria(remote_policy=RemotePolicy.FROM_SWITZERLAND)
    assert rules(us_only, swiss) == ["remote_region"]
    assert rules(
        us_only, Criteria(locations=("VD",), remote_policy=RemotePolicy.FROM_SWITZERLAND)
    ) == ["remote_region"]
    assert rules(us_only, Criteria(remote_policy=RemotePolicy.ANYWHERE)) == []
    europe = OfferFacts("SRE", remote="full", remote_region="Europe", remote_from_switzerland=True)
    unknown = OfferFacts("SRE", location="Remote", remote_from_switzerland=None)
    hybrid = OfferFacts("SRE", location="Lausanne", remote="hybrid")
    assert rules(europe, swiss) == rules(unknown, swiss) == rules(hybrid, swiss) == []
    reason = evaluate(us_only, swiss).reasons[0].message
    assert "US only" in reason and "Suisse" in reason


@pytest.mark.parametrize(
    ("rate_min", "rate_max", "excluded"),
    [(60, 80, False), (50, 60, True), (100, 100, False), (None, None, False)],
)
def test_min_rate(rate_min: int | None, rate_max: int | None, excluded: bool) -> None:
    facts = OfferFacts("Admin", rate_min=rate_min, rate_max=rate_max)
    assert ("min_rate" in rules(facts, Criteria(min_rate=80))) is excluded


@pytest.mark.parametrize(
    ("title", "contract"),
    [
        ("Internship / Master Thesis: Quality Gate for AI-Assisted Delivery", "stage"),
        ("Wireless Software Engineer_ Intern", "stage"),
        ("Stagiaire en informatique", "stage"),
        ("Praktikum Systemtechnik", "stage"),
        ("Apprenti(e) informaticien(ne)", "apprentissage"),
        ("Ingénieur système (CDD 12 mois)", "temporaire"),
        ("Administrateur Linux \u2013 mission temporaire", "temporaire"),
    ],
)
def test_contract_types(title: str, contract: str) -> None:
    criteria = Criteria(excluded_types=tuple(ContractType))
    reasons = evaluate(OfferFacts(title), criteria).reasons
    assert [r.rule for r in reasons] == ["contract"]
    assert contract in reasons[0].message


@pytest.mark.parametrize(
    "title",
    ["Ingénieur DevOps (H/F)", "Internal Tools Engineer", "International Support Analyst"],
)
def test_contract_keywords_need_whole_words(title: str) -> None:
    assert evaluate(OfferFacts(title), Criteria(excluded_types=tuple(ContractType))).passed


def test_banned_words_ignore_case_and_accents() -> None:
    criteria = Criteria(banned_words=("Vente",))
    assert rules(OfferFacts("Conseiller de VENTE"), criteria) == ["banned_word"]
    assert rules(OfferFacts("Inventaire"), criteria) == []


@pytest.mark.parametrize(
    ("snippet", "excluded"),
    [
        ("Fliessend Deutsch und Englisch zwingend.", True),
        ("Allemand courant indispensable.", True),
        ("Fluent German (C1) required.", True),
        ("German or French is a plus.", False),
        ("Connaissances d'allemand un atout.", False),
    ],
)
def test_language_requirements(snippet: str, excluded: bool) -> None:
    facts = OfferFacts("DevOps", snippet=snippet)
    notions = Criteria(language_levels=(("allemand", LanguageLevel.NOTIONS),))
    assert ("language" in rules(facts, notions)) is excluded


@pytest.mark.parametrize(
    "level", [LanguageLevel.UNKNOWN, LanguageLevel.FLUENT, LanguageLevel.NATIVE]
)
def test_only_notions_excludes_a_language(level: LanguageLevel) -> None:
    """« Non renseigné » n'écarte jamais une offre (PR 17), ni « Courant », ni « Maternelle »."""
    facts = OfferFacts("Vendeuse", snippet="Allemand courant indispensable.")
    assert rules(facts, Criteria(language_levels=(("allemand", level),))) == []
    assert rules(facts, Criteria()) == []


@pytest.mark.parametrize(
    ("snippet", "excluded"),
    [
        ("Allemand courant indispensable.", True),
        ("Fluent German (C1) required.", True),
        ("Allemand niveau B2 requis.", False),
        ("Bonnes connaissances d'allemand indispensables.", False),
        ("Allemand B1-B2 obligatoire.", False),
    ],
)
def test_intermediate_is_enough_for_b1_b2(snippet: str, excluded: bool) -> None:
    """Kevin, 1.12 : « Intermédiaire (B1-B2) » convient à B1-B2 ou « bonnes connaissances »,
    pas à « courant » ni à C1."""
    facts = OfferFacts("Vendeuse", snippet=snippet)
    criteria = Criteria(language_levels=(("allemand", LanguageLevel.INTERMEDIATE),))
    assert ("language" in rules(facts, criteria)) is excluded


def test_intermediate_changes_the_digest_only_when_used() -> None:
    assert (
        Criteria().digest()
        == Criteria(language_levels=(("anglais", LanguageLevel.FLUENT),)).digest()
    )
    intermediate = Criteria(language_levels=(("anglais", LanguageLevel.INTERMEDIATE),))
    assert intermediate.digest() != Criteria().digest()


def test_languages_to_check() -> None:
    text = (
        "L'anglais serait un atout pour ce poste. "
        "Français courant exigé. Allemand courant indispensable."
    )
    assert languages_to_check(text, Criteria()) == [Language.FRENCH, Language.GERMAN]
    native = Criteria(language_levels=(("francais", LanguageLevel.NATIVE),))
    assert languages_to_check(text, native) == [Language.GERMAN]
    notions = Criteria(language_levels=(("allemand", LanguageLevel.NOTIONS),))
    assert languages_to_check(text, notions) == [Language.FRENCH]


def test_unspoken_languages_come_from_notions() -> None:
    criteria = Criteria(
        language_levels=(
            ("allemand", LanguageLevel.NOTIONS),
            ("espagnol", LanguageLevel.NOTIONS),
            ("anglais", LanguageLevel.FLUENT),
        )
    )
    assert criteria.unspoken_languages == (Language.GERMAN,)


def test_several_reasons_are_all_reported() -> None:
    criteria = Criteria(locations=("VD",), excluded_types=(ContractType.INTERNSHIP,))
    reasons = evaluate(OfferFacts("Internship", location="Zürich, ZH"), criteria).reasons
    assert [r.rule for r in reasons] == ["locations", "contract"]


def test_canton_of() -> None:
    assert canton_of("Lausanne, VD") == "VD"
    assert canton_of("Zürich (ZH)") == "ZH"
    assert canton_of("Genève") == "GE"  # une ville connue
    assert canton_of("Sion, Valais") == "VS"
    assert canton_of("Ennetbürgen") is None
    assert canton_of("Home Office") is None


def test_digest_changes_with_criteria() -> None:
    assert Criteria().digest() == Criteria().digest()
    assert Criteria(min_rate=80).digest() != Criteria().digest()


# --- Bug du 2026-10-29 : 277 offres sur 576 écartées « pour lieu » (Effet des critères) ---


@pytest.mark.parametrize(
    ("wanted", "location"),
    [
        ("bern", "Berne"),
        ("bern", "Bern"),
        ("Berne", "Bern, BE"),
        ("BE", "Berne"),
        ("BE", "Thun"),
        ("BE", "Biel/Bienne"),
        ("zurich", "Zürich"),
        ("zurich", "Zuerich"),
        ("Zürich", "Zurich"),
        ("ZH", "Zürich"),
        ("ZH", "Winterthur"),
        ("zurich", "Zurich 80" + chr(0x2013) + "100 %"),  # tiret demi-cadratin
        ("zurich", "Zürich 80-100%"),
        ("bern", "Berne, Suisse 80-100%"),
        ("bern", "3011 Bern, Schweiz"),
        ("Genève", "Genf"),
        ("geneve", "Genève (GE)"),
        ("Bienne", "Biel"),
        ("Valais", "Sion"),
        ("Wallis", "Sierre, VS"),
        ("VS", "Sion, Valais"),
        ("GE", "Geneva, Switzerland"),
        ("Lausanne", "Lausanne, Vaud, Suisse"),
    ],
)
def test_location_variants_are_accepted(wanted: str, location: str) -> None:
    """Chaque variante de langue, d'abréviation et de texte parasite est reconnue."""
    assert rules(OfferFacts("Admin", location=location), Criteria(locations=(wanted,))) == []


@pytest.mark.parametrize(
    ("wanted", "location"),
    [("bern", "Zurich 80-100 %"), ("ZH", "Berne, Suisse"), ("Lausanne", "Genf")],
)
def test_other_places_stay_excluded(wanted: str, location: str) -> None:
    assert rules(OfferFacts("Admin", location=location), Criteria(locations=(wanted,))) == [
        "locations"
    ]


def test_full_remote_open_from_switzerland_is_never_excluded_for_place() -> None:
    """Télétravail complet ouvert depuis la Suisse : jamais écarté pour le lieu."""
    criteria = Criteria(locations=("bern",), remote_policy=RemotePolicy.FROM_SWITZERLAND)
    facts = OfferFacts("Admin", location="Zurich", remote="full", remote_from_switzerland=True)
    assert rules(facts, criteria) == []
    unknown = OfferFacts("Admin", location="Berlin", remote="full", remote_from_switzerland=None)
    assert rules(unknown, criteria) == []


@pytest.mark.parametrize(
    ("wanted", "location"),
    [
        ("geneve", "Meyrin, GE"),
        ("zurich", "Winterthur"),
        ("Berne", "Thun"),
        ("fribourg", "Bulle, FR"),
    ],
)
def test_capital_name_means_its_whole_canton(wanted: str, location: str) -> None:
    """Un chef-lieu qui nomme son canton vaut le canton entier : un canton comprend ses communes."""
    assert rules(OfferFacts("Admin", location=location), Criteria(locations=(wanted,))) == []

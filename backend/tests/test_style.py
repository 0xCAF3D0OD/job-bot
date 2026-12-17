"""Les signes d'écriture IA (décision de Kevin du 16.12.2026, llm/style.py) : par signe et par
langue, un contre-exemple refusé et une phrase correcte acceptée. Sans l'IA."""

from typing import Any

import pytest

from jobbot.llm import letter_rules, style

# La première phrase de l'ancienne lettre de démo (demo/seed.py).
DEMO = (
    "Votre annonce pour un poste de Ingénieur DevOps chez Helvetia Cloud a retenu toute mon "
    "attention : construire et faire vivre une plateforme fiable est exactement ce que je fais "
    "depuis cinq ans."
)

# (signe, langue, contre-exemple, phrase correcte)
CASES = [
    (
        "tiret",
        "fr",
        "J'ai migré la plateforme \u2014 en six mois.",
        "J'ai migré la plateforme en six mois.",
    ),
    (
        "tiret",
        "en",
        "I moved the platform \u2013 in six months.",
        "I moved the platform in 6\u20139 months.",
    ),
    (
        "tiret",
        "de",
        "Ich habe die Plattform migriert \u2014 in sechs Monaten.",
        "Ich habe die Plattform in sechs Monaten migriert.",
    ),
    ("connecteur", "fr", "De plus, j'ai conduit la migration.", "J'ai aussi conduit la migration."),
    (
        "connecteur",
        "fr",
        "Ainsi, l'équipe déploie chaque jour.",
        "Ainsi que l'annonce le demande, je parle allemand.",
    ),
    ("connecteur", "en", "Moreover, I led the migration.", "I also led the migration."),
    (
        "connecteur",
        "de",
        "Zudem habe ich die Migration geleitet.",
        "Ich habe auch die Migration geleitet.",
    ),
    (
        "participe",
        "fr",
        "J'ai automatisé les tests, permettant des livraisons quotidiennes.",
        "J'ai automatisé les tests : l'équipe livre chaque jour.",
    ),
    (
        "participe",
        "en",
        "I automated the tests, ensuring daily releases.",
        "I automated the tests and the team now releases daily.",
    ),
    (
        "participe",
        "de",
        "Ich habe die Tests automatisiert, wodurch tägliche Releases möglich wurden.",
        "Ich habe die Tests automatisiert. Das Team liefert täglich.",
    ),
    (
        "emphase",
        "fr",
        "Ce projet témoigne de mon goût pour la fiabilité.",
        "Ce projet tourne en production depuis deux ans.",
    ),
    (
        "emphase",
        "fr",
        "La supervision joue un rôle clé dans mon travail.",
        "Je m'occupe de la supervision.",
    ),
    ("emphase", "en", "Monitoring plays a key role in my work.", "I run the monitoring."),
    (
        "emphase",
        "de",
        "Das Monitoring spielt eine entscheidende Rolle.",
        "Ich betreue das Monitoring.",
    ),
    (
        "parallele",
        "fr",
        "J'ai non seulement migré la base, mais aussi formé l'équipe.",
        "J'ai migré la base et formé l'équipe.",
    ),
    (
        "parallele",
        "en",
        "I not only migrated the database but also trained the team.",
        "I migrated the database and trained the team.",
    ),
    (
        "parallele",
        "de",
        "Ich habe nicht nur migriert, sondern auch geschult.",
        "Ich habe migriert und geschult.",
    ),
    (
        "cliche",
        "fr",
        "Votre annonce a retenu toute mon attention.",
        "Je postule au poste d'ingénieur DevOps.",
    ),
    ("cliche", "fr", DEMO, "Je postule au poste d'Ingénieur DevOps chez Helvetia Cloud."),
    (
        "cliche",
        "en",
        "Your posting caught my attention.",
        "I am applying for the DevOps Engineer position.",
    ),
    (
        "cliche",
        "de",
        "Ihre Anzeige hat meine Aufmerksamkeit geweckt.",
        "Hiermit bewerbe ich mich um die Stelle.",
    ),
    (
        "resume",
        "fr",
        "En résumé, je connais bien Kubernetes.",
        "Je vous propose d'en parler lors d'un entretien.",
    ),
    ("resume", "en", "In summary, I know Kubernetes well.", "I would welcome an interview."),
    (
        "resume",
        "de",
        "Zusammenfassend kenne ich Kubernetes gut.",
        "Ich freue mich auf ein Gespräch.",
    ),
    ("format", "fr", "**Kubernetes** en production.", "Kubernetes en production."),
    ("format", "en", "Kubernetes in production \U0001f680.", "Kubernetes in production."),
    ("format", "de", "## Erfahrung", "Erfahrung mit Kubernetes."),
    (
        "crochet",
        "fr",
        "Je suis disponible dès le [date de disponibilité].",
        "Je suis disponible dès le 1er mars.",
    ),
    ("crochet", "en", "I can start on [start date].", "I can start on 1 March."),
    ("crochet", "de", "Ich kann ab [Datum] beginnen.", "Ich kann ab März beginnen."),
]


@pytest.mark.parametrize(("sign", "language", "bad", "good"), CASES)
def test_each_sign_is_refused_and_a_plain_sentence_passes(
    sign: str, language: str, bad: str, good: str
) -> None:
    found = style.findings(bad, language)
    assert sign in {f.id for f in found}, found
    assert all(f.sentence for f in found)
    assert style.findings(good, language) == []


def test_every_sign_has_cases_in_three_languages() -> None:
    covered = {(sign, language) for sign, language, _bad, _good in CASES}
    assert covered >= {(s, lang) for s in style.SIGNS for lang in style.LANGUAGES}


def test_demo_letter_opening_counts() -> None:
    """La phrase 1 de l'ancienne lettre de démo porte deux clichés dans une phrase : un signe
    par identifiant et par phrase."""
    assert style.counts(style.findings(DEMO, "fr")) == {"cliche": 1}


def test_allow_skips_a_sign() -> None:
    text = "Je suis disponible dès le [date]."
    assert style.findings(text, "fr", allow={"crochet"}) == []
    assert [f.id for f in style.findings(text, "fr")] == ["crochet"]


def test_unknown_language_uses_all_three() -> None:
    assert {f.id for f in style.findings("Moreover, I led it. Zudem bin ich da.", "")} == {
        "connecteur"
    }


def test_repair_fixes_dash_format_and_connector() -> None:
    text = (
        "Madame, Monsieur,\n\n**De plus**, j'ai migré la plateforme \u2014 en six mois "
        "\U0001f680.\n"
        "## Moreover, I led it. Ainsi que prévu, rien ne change."
    )
    assert style.repair(text) == (
        "Madame, Monsieur,\n\nJ'ai migré la plateforme, en six mois.\n"
        "I led it. Ainsi que prévu, rien ne change."
    )


def test_repair_keeps_ranges_and_german_connectors() -> None:
    assert style.repair("Taux 80\u2013100 %.") == "Taux 80\u2013100 %."
    # Sans « Zudem », la phrase allemande deviendrait une question : l'IA corrige.
    assert style.repair("Zudem habe ich geleitet.") == "Zudem habe ich geleitet."


def test_correction_lines_quote_the_sentence() -> None:
    lines = style.correction_lines(style.findings("Moreover, I led it.", "en"))
    assert lines == [f"- {style.MESSAGES['connecteur']} : « Moreover, I led it. »"]


async def test_guard_calls_the_correction_once_and_keeps_what_remains() -> None:
    calls: list[list[str]] = []

    async def correct(text: str, found: list[style.Finding]) -> str | None:
        calls.append([f.id for f in found])
        return "J'ai migré la base, permettant un gain."  # le signe reste

    text, signs = await style.guard(
        "J'ai migré la base \u2014 et j'ai non seulement formé, mais aussi recruté.", "fr", correct
    )
    assert calls == [["parallele"]]
    assert signs == {"parallele": 1}
    assert text == "J'ai migré la base, permettant un gain."


async def test_guard_without_sign_makes_no_call() -> None:
    async def correct(_text: str, _found: list[style.Finding]) -> str | None:
        raise AssertionError("pas d'appel")

    assert await style.guard("J'ai migré la base.", "fr", correct) == ("J'ai migré la base.", {})


async def test_guard_keeps_the_text_when_the_correction_fails() -> None:
    async def correct(_text: str, _found: list[style.Finding]) -> str | None:
        return None

    text, signs = await style.guard("De plus, I led it, ensuring uptime.", "en", correct)
    assert text == "I led it, ensuring uptime."
    assert signs == {"participe": 1}


def _letter(*paragraphs: str) -> dict[str, Any]:
    return {"subject": "Candidature", "paragraphs": [{"text": p} for p in paragraphs]}


def test_letter_rules_flag_style_as_preference() -> None:
    letter = _letter(DEMO, "J'ai automatisé les tests, permettant des livraisons quotidiennes.")
    issues = letter_rules.check(letter, language="fr", offer_title="Ingénieur DevOps")
    style_issues = [i for i in issues if i.rule in letter_rules.STYLE_SIGNS]
    assert [(i.paragraph, i.rule) for i in style_issues] == [(1, "cliche"), (2, "participe")]
    assert not any(i.drop for i in style_issues)
    # Rien n'est retiré : seule la phrase 1 manquante est ajoutée par le code.
    kept = letter_rules.enforce(letter, issues)
    assert kept["paragraphs"][1]["text"] == letter["paragraphs"][1]["text"]

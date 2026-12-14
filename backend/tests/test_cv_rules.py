"""Règles du CV (réponses de Kevin du 11.12.2026, confirmées le 14.12)."""

from jobbot.letters.cv_document import assemble_cv
from jobbot.letters.document import Identity
from jobbot.llm import cv_rules
from jobbot.llm.scoring import ProfileChunkData


def test_the_headline_never_says_seniority() -> None:
    assert cv_rules.clean_headline("Junior DevOps Engineer — AWS, Azure") == (
        "DevOps Engineer — AWS, Azure"
    )
    assert cv_rules.clean_headline("Ingénieur DevOps junior") == "Ingénieur DevOps"
    assert cv_rules.clean_headline("Senior Platform Engineer") == "Platform Engineer"
    assert (
        cv_rules.clean_headline("Lead DevOps / Platform Engineer") == "DevOps / Platform Engineer"
    )
    assert cv_rules.clean_headline("DevOps / Platform Engineer") == "DevOps / Platform Engineer"


CKA = ProfileChunkData(
    4,
    "formation",
    "Certification CKA",
    "Certified Kubernetes Administrator (CKA) : en préparation, examen prévu en décembre 2026.",
)
SKILLS = ProfileChunkData(
    2,
    "competence",
    "Conteneurs et Kubernetes",
    "Docker, Kubernetes (K3s), Helm. CKA certification (Certified Kubernetes Administrator) "
    "in progress.",
)
NAGRA = ProfileChunkData(1, "experience", "NAGRA", "Infrastructure AWS serverless en Terraform.")


def test_the_cka_appears_once_in_education() -> None:
    """CV Auterion : la CKA était dans le résumé, les compétences et la formation."""
    chunks = {c.id: c for c in (NAGRA, SKILLS, CKA)}
    cv = assemble_cv(
        Identity(name="Kevin Di Nocera"),
        chunks,
        [1, 2, 4],
        language="fr",
        headline="Junior DevOps Engineer",
        summary="Ingénieur DevOps orienté cloud. Je prépare la CKA.",
        keywords=[],
    )
    text = {
        s.key: " ".join("".join(seg.text for seg in i.content) for i in s.items)
        for s in cv.sections
    }
    assert (
        "CKA" not in text["competence"] and text["competence"] == "Docker, Kubernetes (K3s), Helm."
    )
    assert "CKA" in text["formation"]
    assert cv.summary == "Ingénieur DevOps orienté cloud."
    assert cv.headline == "DevOps Engineer"


def test_a_certification_is_obtained_only_with_a_date() -> None:
    sources = [CKA.content]
    assert cv_rules.obtained_without_date("I am CKA certified.", sources)
    assert cv_rules.obtained_without_date("Je suis certifié CKA.", sources)
    assert not cv_rules.obtained_without_date("I am preparing the CKA certification.", sources)
    assert not cv_rules.obtained_without_date("I run a K3s cluster with Helm.", sources)
    dated = ["Certified Kubernetes Administrator (CKA), obtenue en mars 2026."]
    assert not cv_rules.obtained_without_date("I am CKA certified.", dated)


def test_the_letter_check_flags_an_undated_certification() -> None:
    from jobbot.llm import claims

    letter: dict[str, object] = {
        "paragraphs": [{"text": "I am CKA certified. I run K3s.", "chunk_ids": [4]}]
    }
    flags = claims.check(letter, [CKA])
    assert [f.sentence for f in flags] == ["I am CKA certified."]
    assert "certification obtenue sans date" in flags[0].reasons

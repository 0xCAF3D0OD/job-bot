"""La consigne de l'Assistant (décision de Kevin du 20.12.2026) : pas de tiret cadratin, les noms
d'entreprise selon la règle des sigles, et seulement les termes qui existent dans l'application."""

import re
from pathlib import Path

from jobbot.assistant import service

FRONT = Path(__file__).resolve().parents[2] / "frontend" / "src"
# Des termes d'anciennes versions, absents de l'application : la consigne ne les cite plus.
ABSENTS = ("Plus tard", "Ignorer", "Remettre à examiner", "Pour toi", "Candidatures \u203a Suivi")


def _section(title: str) -> str:
    return service.INSTRUCTIONS.split(f"## {title}\n", 1)[1].split("\n## ", 1)[0]


def _front_text() -> str:
    files = [
        path
        for path in FRONT.rglob("*")
        if path.suffix in (".vue", ".ts") and ".test." not in path.name
    ]
    return "".join(path.read_text("utf-8") for path in files).replace("\u2019", "'")


def test_pas_de_tiret_cadratin_hors_de_la_regle() -> None:
    lines = [
        line for line in service.INSTRUCTIONS.splitlines() if "\u2014" in line or "\u2013" in line
    ]
    assert len(lines) == 1
    assert lines[0].startswith("- Jamais de tiret cadratin")


def test_noms_d_entreprise_selon_la_regle_des_sigles() -> None:
    writing = _section("Comment tu écris")
    assert "« LIGENTEC » devient « Ligentec »" in writing
    assert "UBS" in writing and "SA, AG, Sàrl" in writing


def test_chaque_terme_cite_existe_dans_l_application() -> None:
    terms = set(re.findall(r"«\s*([^»]+?)\s*»", _section("Termes exacts de la plateforme")))
    assert len(terms) > 30
    front = _front_text()
    assert sorted(term for term in terms if term not in front) == []


def test_aucun_terme_d_une_ancienne_version() -> None:
    for term in ABSENTS:
        assert term not in service.INSTRUCTIONS, term

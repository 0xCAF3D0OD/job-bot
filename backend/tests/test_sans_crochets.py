"""Règle 19 de docs/regles-lettre.md (Kevin, 16 et 17.12.2026) : aucun texte entre crochets dans
un texte généré qu'on peut copier ou envoyer. Les modèles simples des lettres de certificat et de
la relance, avec et sans nom dans le profil. Les textes de la démo : test_demo.py ; les exemples
de l'interface : frontend/src/lib/sansCrochets.test.ts."""

import re

import pytest

from jobbot.certificates import letters
from jobbot.followups import service as followups

BRACKET = re.compile(r"\[[^\]]+\]")
NAME = "Camille Exemple"


def test_certificate_templates_signed_with_the_name() -> None:
    for kinds in letters.TEMPLATES.values():
        for template in kinds.values():
            text = letters.sign(template.format(points="- « dans l'ensemble »"), NAME)
            assert text.endswith(f"\n\n{NAME}") and not BRACKET.search(text)
    for value in [*letters.SUBJECTS["correction"].values(), *letters.SUBJECTS["interim"].values()]:
        assert not BRACKET.search(value)
    for language in letters.BETTER.values():
        assert not any(BRACKET.search(v) for v in language.values())
    assert not any(BRACKET.search(v) for v in letters.CLOSING_POINT.values())


@pytest.mark.parametrize("name", [None, "", "  "])
def test_certificate_letter_refused_without_name(name: str | None) -> None:
    with pytest.raises(letters.NameMissing):
        letters.sign("Madame, Monsieur,", name)


@pytest.mark.parametrize("name", [NAME, None])
def test_follow_up_templates(name: str | None) -> None:
    """Relance : signée du nom ; sans nom, pas de signature (Kevin, 16.12)."""
    for language, template in followups.TEMPLATES.items():
        subject = followups.SUBJECTS[language].format(title="DevOps Engineer")
        text = followups._sign(
            template.format(sent="13 septembre 2026", title="DevOps Engineer"), name
        )
        assert not BRACKET.search(subject) and not BRACKET.search(text)
        assert text.endswith(f"\n\n{NAME}") if name else text.endswith(("?", "."))

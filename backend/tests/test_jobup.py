"""Analyseur jobup, sur de vrais e-mails anonymisés (tests/fixtures/emails)."""

from datetime import UTC, datetime
from pathlib import Path

import pytest

from jobbot.mail.anonymize import anonymize_url
from jobbot.mail.message import ParsedEmail, parse_email
from jobbot.sources.jobup import JobupParser
from jobbot.sources.registry import detect_source, find_parser

FIXTURES = Path(__file__).parent / "fixtures" / "emails"


def load(name: str) -> ParsedEmail:
    return parse_email((FIXTURES / name).read_bytes(), fallback_received=datetime.now(UTC))


@pytest.mark.parametrize(("name", "count"), [("jobup-1.eml", 5), ("jobup-2.eml", 6)])
def test_counts_and_label(name: str, count: int) -> None:
    email = load(name)
    assert isinstance(find_parser(email), JobupParser)
    assert detect_source(email).value == "jobup"
    alert = JobupParser().parse(email)
    assert len(alert.offers) == count
    assert alert.alert_label == "Recommandations jobup"
    assert alert.announced is None


def test_offer_fields_and_neutral_link() -> None:
    first = JobupParser().parse(load("jobup-1.eml")).offers[0]
    assert first.title == "Comptable de caisse de pension (100%)"
    assert first.company == "Aon Schweiz AG, Zweigniederlassung Neuchâtel"
    assert first.location == "Neuchatel"
    assert first.external_id == "0425259b-0281-430e-aa5c-8e6ab78425d8"
    assert first.url == (
        "https://www.jobup.ch/fr/emplois/detail/0425259b-0281-430e-aa5c-8e6ab78425d8/"
    )


def test_html_entities_are_decoded() -> None:
    titles = [o.company for o in JobupParser().parse(load("jobup-1.eml")).offers]
    assert "GIAP - Groupement Intercommunal pour l'Animation Parascolaire" in titles


def test_location_without_company() -> None:
    offers = JobupParser().parse(load("jobup-2.eml")).offers
    phone = next(o for o in offers if o.title.startswith("Téléphoniste"))
    assert (phone.company, phone.location) == (None, "1020 Renens VD")


def test_company_containing_separator() -> None:
    offers = JobupParser().parse(load("jobup-2.eml")).offers
    core = next(o for o in offers if "Core DevOps" in o.title)
    assert (core.company, core.location) == ("infomaniak | The Ethical Cloud", "Geneve")


def test_anonymize_masks_jwt_but_keeps_offer_uuid() -> None:
    offer = "https://www.jobup.ch/fr/emplois/detail/0425259b-0281-430e-aa5c-8e6ab78425d8/?uid=abc"
    assert anonymize_url(offer) == (
        "https://www.jobup.ch/fr/emplois/detail/0425259b-0281-430e-aa5c-8e6ab78425d8/?uid=x"
    )
    jwt = "https://www.jobup.ch/fr/desabonner/eyJ0eXAiOiJKV1Qi.eyJ1c2VyX2lkIjoi.acx1N9sDc6wE0Sn"
    assert anonymize_url(jwt) == "https://www.jobup.ch/fr/desabonner/x"


def test_job_alert_offers_and_label() -> None:
    """Une vraie « Job Alerte » (décembre 2026) : le lien seul entre titre et entreprise, le poste
    de l'alerte pour libellé, et la section « A ne pas manquer ! » ignorée."""
    email = load("jobup-3.eml")
    assert isinstance(find_parser(email), JobupParser)
    alert = JobupParser().parse(email)
    assert alert.alert_label == "Enseignant"
    assert alert.recommended is False
    # « 10 nouvelles offres » annoncées, 2 dans l'e-mail (Kevin, 2.12 : « 2 sur 10 »).
    assert (alert.announced, len(alert.offers)) == (10, 2)
    assert [(o.title, o.company, o.location, o.external_id) for o in alert.offers] == [
        (
            "Enseignant ou enseignante en génie électrique",
            "Berner Fachhochschule BFH",
            "Bienne",
            "9d3c75cf-e004-4721-b4eb-be62c4a1b236",
        ),
        (
            "Maître d'hôtel - 100% - Pôle Entreprise",
            "Eldora SA",
            "Genève",
            "0e4e18ea-72ad-4523-bd40-0c34ac1ce5b5",
        ),
    ]
    assert alert.offers[0].url == (
        "https://www.jobup.ch/fr/emplois/detail/9d3c75cf-e004-4721-b4eb-be62c4a1b236/"
    )


def test_dash_lines_carry_title_company_and_place() -> None:
    """Variante à tiret (2.12) : « - Titre, Entreprise, Lieu » puis le lien seul. Ni tiret dans
    le titre, ni l'offre suivante (ou le pied de l'e-mail) prise pour l'entreprise."""
    from email.message import EmailMessage

    msg = EmailMessage()
    msg["From"] = "Job Alerte jobup.ch <noreply@jobup.ch>"
    msg["To"] = "alertes@example.com"
    msg["Subject"] = "8 nouvelles offres d'emploi trouvées"
    msg["Message-ID"] = "<tiret@example.invalid>"
    msg["Date"] = "Wed, 02 Dec 2026 12:00:00 +0000"
    msg.set_content(
        "8 opportunités d'emploi pour Infirmier\n\n"
        "- Infirmier-ère, Fondation Le Marronnier, Lutry\n"
        "https://www.jobup.ch/fr/emplois/detail/11111111-1111-1111-1111-111111111111/?uid=x\n"
        "- INFIRMIER F/D A 100%, ValJob Delémont, Bienne\n"
        "https://www.jobup.ch/fr/emplois/detail/22222222-2222-2222-2222-222222222222/?uid=x\n"
        "Vous pouvez modifier vos paramètres de notification à tout moment.\n"
    )
    email = parse_email(msg.as_bytes(), fallback_received=datetime.now(UTC))
    alert = JobupParser().parse(email)
    assert alert.alert_label == "Infirmier"
    assert [(o.title, o.company, o.location) for o in alert.offers] == [
        ("Infirmier-ère", "Fondation Le Marronnier", "Lutry"),
        ("INFIRMIER F/D A 100%", "ValJob Delémont", "Bienne"),
    ]

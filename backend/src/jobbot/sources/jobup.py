"""Analyseur des e-mails jobup (expéditeur candidat@jobup.ch ou candidat@my.jobup.ch).

Construit sur de vrais e-mails « Suggestions d'offres d'emploi » (septembre 2026), des
recommandations basées sur les offres consultées. On lit la partie texte, dont les
entités HTML (&amp;, &#039;) doivent être décodées. Chaque offre tient sur deux lignes :

    IT System Engineer - https://www.jobup.ch/fr/emplois/detail/<uuid>/?utm_source=…
    Michael Page Switzerland, Genève

Les vraies « Job Alerte » (décembre 2026, expéditeur noreply@jobup.ch) mettent le lien seul sur
sa ligne, entre le titre et l'entreprise :

    10 opportunités d'emploi pour Enseignant
    …
    Enseignant ou enseignante en génie électrique
    https://www.jobup.ch/fr/emplois/detail/<uuid>/?hash=…
    Berner Fachhochschule BFH, Bienne

Une autre variante (décembre 2026) met le titre, l'entreprise et le lieu sur une seule ligne,
précédée d'un tiret, puis le lien seul :

    - Infirmier-ère, Fondation Le Marronnier, Lutry
    https://www.jobup.ch/fr/emplois/detail/<uuid>/?…

Leur libellé est le poste de l'alerte (« Enseignant »), pour la rattacher à sa recherche. La
section « A ne pas manquer ! » qui suit liste des offres sans rapport avec la recherche : elle
est ignorée.

L'identifiant de l'offre est l'UUID du lien ; les paramètres (dont l'identifiant du compte)
sont abandonnés au profit d'un lien neutre.
"""

import html
import re

from jobbot.db.models import Source
from jobbot.mail.message import ParsedEmail
from jobbot.sources.base import ParsedAlert, RawOffer

_SENDER_DOMAINS = ("jobup.ch", "my.jobup.ch")
_OFFER_LINE = re.compile(
    r"^(?P<title>.+?)\s+-\s+(?P<url>https?://(?P<host>(?:www\.)?jobup\.ch)/(?P<lang>[a-z]{2})/"
    r"(?:emplois|jobs)/detail/(?P<id>[0-9a-f-]{36})/?\S*)$",
    re.IGNORECASE,
)
# Le lien seul sur sa ligne (Job Alerte).
_OFFER_URL = re.compile(
    r"^(?P<url>https?://(?P<host>(?:www\.)?jobup\.ch)/(?P<lang>[a-z]{2})/"
    r"(?:emplois|jobs)/detail/(?P<id>[0-9a-f-]{36})/?\S*)$",
    re.IGNORECASE,
)
_RECOMMENDATIONS = re.compile(r"suggestions d'offres|recommandons", re.IGNORECASE)
# « 10 opportunités d'emploi pour Enseignant » : le poste de l'alerte.
_ALERT_TITLE = re.compile(r"^\d+\s+opportunités? d'emploi pour\s+(?P<label>.+)$", re.IGNORECASE)
# « 10 nouvelles offres d'emploi trouvées » (objet), « 10 opportunités d'emploi pour … » (texte).
_ANNOUNCED = re.compile(
    r"^(?P<count>\d+)\s+(?:nouvelles?\s+offres?|opportunités?)\s+d'emploi", re.IGNORECASE
)
# Après ce titre, des offres mises en avant par jobup, hors de la recherche.
_PROMOTED = re.compile(r"^a ne pas manquer", re.IGNORECASE)


def _company_location(line: str) -> tuple[str | None, str | None]:
    # « Michael Page Switzerland, Genève » ; le nom d'entreprise peut contenir une virgule.
    company, sep, location = line.rpartition(", ")
    if not sep:
        # Sans virgule : un lieu seul (« 1020 Renens VD ») ou une entreprise seule.
        if re.match(r"^\d{4}\s", line):
            return None, line.strip()
        return line.strip() or None, None
    return company.strip() or None, location.strip() or None


class JobupParser:
    source = Source.JOBUP
    version = "jobup-3"

    def matches(self, email: ParsedEmail) -> bool:
        return email.sender_domain in _SENDER_DOMAINS

    def parse(self, email: ParsedEmail) -> ParsedAlert:
        if not email.text:
            raise ValueError("e-mail jobup sans partie texte")
        lines = [
            html.unescape(line).strip() for line in email.text.replace("\r\n", "\n").split("\n")
        ]
        lines = [line for line in lines if line]

        offers: list[RawOffer] = []
        for index, line in enumerate(lines):
            if _PROMOTED.match(line):
                break
            match = _OFFER_LINE.match(line)
            if match:
                title = match.group("title")
                following = lines[index + 1] if index + 1 < len(lines) else ""
            else:
                match = _OFFER_URL.match(line)
                if not match or index == 0 or not _is_title(lines[index - 1]):
                    continue
                title = lines[index - 1]
                following = lines[index + 1] if index + 1 < len(lines) else ""
            if _BULLET.match(title):
                # « - Titre, Entreprise, Lieu » : tout est sur la ligne du tiret ; la ligne qui suit
                # le lien est l'offre suivante, ou le pied de l'e-mail.
                title, company, location = _bullet(title)
            else:
                company, location = (
                    _company_location(following)
                    if not _is_link(following) and not _BULLET.match(following)
                    else (None, None)
                )
            job_id = match.group("id").lower()
            offers.append(
                RawOffer(
                    title=title.strip(),
                    company=company,
                    location=location,
                    url=f"https://www.jobup.ch/{match.group('lang')}/emplois/detail/{job_id}/",
                    external_id=job_id,
                )
            )

        text = " ".join(lines[:3])
        recommended = bool(_RECOMMENDATIONS.search(text))
        alert_title = next((m for m in map(_ALERT_TITLE.match, lines[:3]) if m), None)
        if alert_title:
            label = alert_title.group("label").strip()
        elif recommended:
            label = "Recommandations jobup"
        else:
            label = email.subject
        announced = next(
            (
                int(m.group("count"))
                for m in map(_ANNOUNCED.match, [email.subject or "", *lines[:3]])
                if m
            ),
            None,
        )
        return ParsedAlert(
            alert_label=label, offers=offers, recommended=recommended, announced=announced
        )


_BULLET = re.compile(r"^-\s+\S")


def _bullet(line: str) -> tuple[str, str | None, str | None]:
    """« - Infirmier-ère, Fondation Le Marronnier, Lutry » : le lieu après la dernière virgule,
    l'entreprise avant ; le titre peut lui-même contenir des virgules."""
    parts = line.lstrip("-").strip().rsplit(", ", 2)
    if len(parts) == 3:
        return parts[0].strip(), parts[1].strip() or None, parts[2].strip() or None
    if len(parts) == 2:
        return parts[0].strip(), parts[1].strip() or None, None
    return parts[0].strip(), None, None


def _is_title(line: str) -> bool:
    # Ni un lien, ni un filet « ------ ».
    return not _is_link(line) and bool(line.strip("-"))


def _is_link(line: str) -> bool:
    return bool(_OFFER_LINE.match(line) or _OFFER_URL.match(line) or "://" in line)

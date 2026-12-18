"""Contrat commun des analyseurs d'alertes."""

from dataclasses import dataclass
from typing import Protocol

from jobbot.core.encoding import repair
from jobbot.db.models import Source
from jobbot.mail.message import ParsedEmail


@dataclass(frozen=True)
class RawOffer:
    """Une offre telle qu'elle apparaît dans l'e-mail, avant normalisation."""

    title: str
    url: str
    company: str | None = None
    location: str | None = None
    snippet: str | None = None
    external_id: str | None = None
    # Logo de l'entreprise, quand l'alerte en montre un (docs/14 §4).
    logo_url: str | None = None

    def __post_init__(self) -> None:
        # Un site qui sert déjà le texte abîmé (« â€“ ») : réparé à l'import, une fois pour toutes.
        for name in ("title", "company", "location", "snippet"):
            object.__setattr__(self, name, repair(getattr(self, name)))


@dataclass(frozen=True)
class ParsedAlert:
    alert_label: str | None
    offers: list[RawOffer]
    # Des offres que le site recommande, pas celles de la recherche de la personne : gardées
    # seulement si elles parlent de son métier (docs/116 §3).
    recommended: bool = False
    # Le nombre d'offres que l'e-mail annonce, s'il en annonce un (Kevin, 2.12) : il peut dépasser
    # celles qu'il contient vraiment.
    announced: int | None = None


class Parser(Protocol):
    source: Source
    version: str

    def matches(self, email: ParsedEmail) -> bool: ...

    def parse(self, email: ParsedEmail) -> ParsedAlert: ...

"""Schémas de réponse des routes de collecte (sortis de routes/collect.py, lot S3 de l'audit)."""

from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from jobbot.core.filter import Language
from jobbot.db.models import (
    OfferStatus,
    ParseStatus,
)

# Identifiant d'un site suivi (jobup, indeed, jobsch, linkedin…).
SiteSlug = Annotated[str, Field(pattern=r"^[a-z0-9]{2,30}$")]


class SearchOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    # Identifiant du site (jobup, indeed, jobsch, linkedin…), voir /api/sites.
    source: str
    received_at: datetime
    subject: str | None
    alert_label: str | None
    parse_status: ParseStatus
    parser_version: str | None
    # Un code seulement (« lecture_impossible ») : le texte de l'erreur reste dans la base et
    # le journal, jamais à l'écran (règle du 20.12.2026).
    error: str | None
    results_count: int
    new_offers_count: int
    # Recommandations du site écartées, hors métier (docs/116 §3).
    off_topic_count: int = 0
    # Le nombre d'offres que l'e-mail annonce (« 2 sur 10 »), null s'il n'en dit rien (Kevin, 2.12).
    announced_count: int | None = None
    collected_at: datetime

    @field_validator("error")
    @classmethod
    def _code(cls, value: str | None) -> str | None:
        return None if value is None else "lecture_impossible"


class SearchPage(BaseModel):
    items: list[SearchOut]
    total: int


class UnreadableAlerts(BaseModel):
    """Le nombre d'alertes dont le dernier e-mail, de moins de 7 jours, n'a pas pu être lu."""

    count: int


class OfferLinkOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    # Identifiant du site (jobup, indeed, jobsch, linkedin…), voir /api/sites.
    source: str
    url: str


class HeroTintOut(BaseModel):
    """Fond teinté de la zone du haut de la fiche (« #RRGGBB »), calculé par le serveur."""

    light: str
    dark: str


class OfferOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    company: str | None
    location: str | None
    rate_min: int | None
    rate_max: int | None
    snippet: str | None
    status: OfferStatus
    first_seen_at: datetime
    last_seen_at: datetime
    seen_count: int
    links: list[OfferLinkOut]
    # Lien de candidature et texte complet, lus sur la page de l'offre (jobup seulement).
    apply_url: str | None = None
    apply_kind: Literal["external", "jobup"] | None = None
    description: str | None = None
    employment_type: str | None = None
    enrich_status: Literal["pending", "ok", "expired", "failed", "skipped"] = "pending"
    # Offre retirée : page introuvable, ou plus vue dans les alertes depuis 30 jours.
    expired_at: datetime | None = None
    # « Écartée le 12 nov. » (§30 du 16.11) : vide hors d'un état écarté, et pour une offre écartée
    # avant la colonne.
    set_aside_at: datetime | None = None
    expiry_source: Literal["page", "age", "manual"] | None = None
    # Choix de Kevin, prioritaire sur la détection automatique.
    expiry_override: Literal["expired", "alive"] | None = None
    # Adresse de l'entreprise (docs/12 §2) et sa source.
    company_address: str | None = None
    company_address_source: Literal["page", "registry", "web", "letter", "manual"] | None = None
    company_address_url: str | None = None
    # Site de l'entreprise, relevé sur la page de l'annonce (enrich) : « Site de l'entreprise » de
    # la fiche (planche OffreAdresseTrouvee du 18.11).
    company_website: str | None = None
    # Annonce chez l'employeur (docs/20 §2) : adresse vérifiée et sa source
    # (site, outil de recrutement, Internet) ; résultat de la recherche.
    employer_url: str | None = None
    employer_url_source: Literal["site", "ats", "web"] | None = None
    employer_status: Literal["found", "not_found", "agency", "gone"] | None = None
    employer_checked_at: datetime | None = None
    # Agence de placement (section 35 du 16.11, jobbot.agency) : agence connue, ou annonce « pour
    # notre client » ; vide si ce n'en est pas une, ou si tu l'as corrigé. Pour une agence, une
    # candidature envoyée ces 90 derniers jours à un poste proche.
    agency: Literal["known", "probable"] | None = None
    agency_duplicate: "AgencyDuplicateOut | None" = None
    # Doublon probable (décision de Kevin du 16.11) : une candidature au même titre chez la même
    # entreprise, envoyée depuis une autre fiche ou saisie dans Envoyées ; la plus récente. L'offre
    # reste visible avec la pastille « Déjà postulé le … ».
    applied_before: date | None = None
    # Logo de l'entreprise disponible sur /api/offers/{id}/logo (docs/14 §4).
    has_logo: bool = False
    # Fond du haut de la fiche teinté par la couleur du logo, en clair et en sombre (paquet
    # fiche-logo-teinte du 18.12) ; absent sans logo ou sans couleur vive.
    hero_tint: "HeroTintOut | None" = None
    # Raisons d'exclusion données par le filtre (vide si l'offre passe ou n'est pas filtrée).
    filter_reasons: list[str] = []
    # Note et résumé de l'IA (docs/06), absents tant que l'offre n'est pas notée.
    score: int | None = None
    summary_role: str | None = None
    summary_asks: str | None = None
    summary_offers: str | None = None
    summary_partial: bool = False
    strengths: list["ScorePoint"] = []
    gaps: list["ScorePoint"] = []
    # Pourquoi cette note, et le niveau visé (score-v5, docs/121 §C) ; vides avant.
    why: str | None = None
    level: Literal["above", "below"] | None = None
    level_detail: str | None = None
    # Comment la note est calculée (score-v7, PR 18) : vide pour une note plus ancienne.
    score_parts: list["ScorePartOut"] = []
    score_tip: "ScoreTipOut | None" = None
    # Passages de l'annonce qui correspondent au profil (score-v8) : retrouvés mot pour mot dans
    # l'annonce, surlignés dans le tri et dans le détail ; vide pour une note plus ancienne.
    passages: list[str] = []
    scored_at: datetime | None = None
    # Note faite avec un autre profil que l'actuel : à renoter.
    score_stale: bool = False
    score_error: str | None = None
    # « Note impossible », état final (A2 du 13 novembre) : rien à lire, réponse vide de l'IA ou
    # erreur après 3 essais. Absent tant que la note peut encore arriver.
    score_final: Literal["sans_texte", "reponse_vide", "erreur"] | None = None
    # Étiquettes des cartes (docs/11 §3), vides pour une note antérieure à score-v2.
    keywords_role: list[str] = []
    keywords_asks: list["AskKeywordOut"] = []
    keywords_offers: list[str] = []
    # Télétravail (docs/26 §2) : relevé par l'IA à la notation, ou annoncé par le lieu.
    remote: Literal["onsite", "hybrid", "full", "unknown"] | None = None
    remote_days: int | None = None
    remote_region: str | None = None
    remote_from_switzerland: bool | None = None
    # Signaux « à vérifier » (docs/30 §2) : annonce permanente, employeur caché, arnaque possible.
    doubts: list["DoubtOut"] = []
    # Candidature spontanée, créée par toi sans annonce (docs/39).
    spontaneous: bool = False
    # Offre ajoutée par toi, par son lien ou son texte (docs/111).
    added_by_you: bool = False
    # Lecture automatique de l'annonce complète (prompt du 10 novembre, PR 13) : « reading »
    # tant qu'elle est à faire ou en cours, « done » quand jobA1 l'a lue (ou qu'elle a été
    # collée) et la note refaite, « refused » si le site bloque la lecture ; None : l'offre avait
    # son texte complet dès le départ, ou c'est une candidature spontanée.
    text_reading: Literal["reading", "done", "refused"] | None = None
    # Langues exigées par l'annonce dont tu n'as pas renseigné le niveau (PR 17) : « Langue à
    # vérifier » dans le détail.
    languages_to_check: list[Language] = []


class DoubtOut(BaseModel):
    kind: Literal["permanent", "hidden_employer", "scam"]
    text: str
    excerpt: str | None = None


class AskKeywordOut(BaseModel):
    text: str
    covered: bool | None = None


class ScorePoint(BaseModel):
    text: str
    chunk_ids: list[int]
    # Forme courte écrite sur les cartes de Trier (score-v9) : absente d'une note plus ancienne.
    short: str | None = None


class ScorePartOut(BaseModel):
    """Une part de la note (PR 18) : `max` vient de PART_MAX, `points` de la notation."""

    key: Literal["skills", "experience", "location", "languages", "terms"]
    points: int
    max: int
    text: str
    check: bool = False


class ScoreTipOut(BaseModel):
    text: str
    action: Literal["skills", "experience", "languages", "criteria"] | None = None


class OfferCounts(BaseModel):
    to_review: int
    # « À traiter » avec les filtres de la liste, comme les autres compteurs (Kevin, 16.11) : la
    # pastille du panneau Filtres et le total de la liste disent le même nombre.
    pending: int
    # « À traiter » sans les filtres (count_pending) : « 12 sur 38 offres » au-dessus de la liste.
    pending_all: int
    filtered_out: int
    later: int
    # En préparation, candidature pas encore envoyée (expirées comprises : un bandeau le signale).
    # Les envoyées sont dans l'onglet Envoyées (section 38 du 16.11).
    in_progress: int
    # Retirées par l'employeur ; exclues des autres compteurs.
    expired: int
    all: int


class OfferPage(BaseModel):
    items: list[OfferOut]
    total: int
    counts: OfferCounts
    facets: "OfferFacets"


class SearchOffer(OfferOut):
    # Vrai si l'offre est apparue pour la première fois dans cette alerte.
    is_first: bool


class SearchDetail(SearchOut):
    offers: list[SearchOffer]


class CollectResponse(BaseModel):
    result: Literal["queued", "already_queued"]


class AgencyDuplicateOut(BaseModel):
    title: str
    company: str
    sent_at: date


class Facet(BaseModel):
    value: str
    count: int


class OfferFacets(BaseModel):
    """Valeurs disponibles pour les filtres, avec le nombre d'offres de chacune."""

    sources: list[Facet]
    cantons: list[Facet]
    # Courbe des notes (docs/27 §3) : nombre d'offres notées par tranche de 5 points
    # (0-4, 5-9… 95-100), sans le filtre de note lui-même ; et les offres pas encore notées.
    scores: list[int] = []
    unscored: int = 0
    # Filtre « Note » : offres notées sur l'annonce complète (sûres) ou sur l'extrait de l'alerte
    # seulement (provisoires), sans ce filtre lui-même.
    sure: int = 0
    provisional: int = 0
    # Filtre « Taux d'activité » (§65 du 17.11) : le nombre d'offres de chaque choix (« all »,
    # « 60 », « 80 », « 100 »), avec tous les autres filtres actifs mais sans celui du taux.
    rates: list[Facet] = []
    # Filtre « Contrat » (issue #468, Kevin, 18.11) : le nombre d'offres de chaque catégorie, « Non
    # précisé » compris et les catégories à 0 aussi, avec les autres filtres mais sans celui-ci.
    contracts: list[Facet] = []
    # Téléphone (Kevin, 18.11, choix a) : avec `hide_far`, les mêmes nombres sans les offres
    # « Loin » que la liste cache ; absent sinon.
    near: "NearFacets | None" = None
    # Filtre « Distance depuis… » (issue #468, Kevin, 18.11) : la commune des coordonnées
    # (« Renens »), et le nombre d'offres de chaque choix (« all », « 15 », « 30 », « 50 »,
    # « unknown » = lieu non précisé), avec les autres filtres mais sans celui-ci. Vides sans
    # domicile reconnu : le groupe ne s'affiche pas.
    distance_from: str | None = None
    distances: list[Facet] = []


class NearFacets(BaseModel):
    """Les nombres des choix sans les offres « Loin » (note sous FAR_BELOW), que le téléphone
    cache tant qu'on ne les montre pas : Statut (« pending », « to_review », « later »,
    « in_progress »), Type de note, Taux, Contrat et Distance. Le choix actif égale alors
    « Afficher n offres »."""

    views: list[Facet]
    sure: int
    provisional: int
    rates: list[Facet]
    contracts: list[Facet] = []
    distances: list[Facet] = []

"""Erreurs renvoyées à l'interface (règle de Kevin du 20.12.2026, CLAUDE.md §5).

Une réponse d'erreur ne porte qu'un code de ce catalogue, et parfois des nombres (une attente
en secondes, une limite) : jamais un texte du serveur, d'une exception ou d'un fournisseur. La
phrase que lit la personne est écrite dans l'interface (frontend/src/lib/erreursPhrases.ts), avec ce
qu'elle peut faire. Un code absent d'ici devient « inconnu » et son texte part dans le journal,
sans donnée personnelle.
"""

from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.types import ASGIApp, Receive, Scope, Send

from jobbot.log import get_logger
from jobbot.notify import exploitant

log = get_logger(__name__)

# Le code, et à quoi il sert (pour qui lit le code ; la phrase est dans l'interface).
CODES: dict[str, str] = {
    # Génériques
    "inconnu": "toute erreur imprévue (500, texte hors catalogue)",
    "indisponible": "service momentanément indisponible",
    "donnees_invalides": "saisie refusée par la validation (422)",
    "introuvable": "adresse de l'API inconnue",
    "requete_refusee": "requête qui ne vient pas de la plateforme",
    "connexion_requise": "session absente ou expirée",
    "jeton_invalide": "jeton de l'extension ou d'une app reliée absent ou révoqué",
    "compte_change": "un autre compte est connecté dans un autre onglet",
    "acces_exploitant": "réglage réservé à l'exploitant",
    "demo_lecture_seule": "écriture refusée dans la démo",
    "maintenance": "mise à jour en cours",
    "maintenance_lecture": "maintenance en lecture seule",
    "trop_essais": "trop d'essais ; valeur « attente » en secondes",
    "fichier_trop_lourd": "fichier ou requête trop lourds",
    "fichier_vide": "fichier vide",
    "fichier_pas_pdf": "le fichier n'est pas un PDF",
    "fichier_pas_docx": "le fichier n'est pas un document Word",
    "fichier_pas_texte": "le fichier n'est pas du texte",
    "fichier_type_refuse": "type de fichier refusé",
    # IA
    "ia_indisponible": "IA absente, clé refusée, crédit épuisé, réponse inutilisable",
    "ia_plafond": "plafond mensuel de l'IA atteint",
    "ia_refus": "l'IA a refusé de répondre",
    "limite_formule": "usage du mois épuisé ; valeurs « jour » et « mois » du retour",
    "assistant_indisponible": "l'Assistant ne répond pas",
    "assistant_hors_service": "assistant en panne durable (clé, crédit, configuration)",
    "assistant_refus": "l'Assistant refuse cette question",
    "assistant_trop_large": "question qui demande trop de lectures",
    "action_impossible": "proposition de l'Assistant impossible",
    "action_perimee": "proposition de l'Assistant qui ne vaut plus",
    # Connexion et compte
    "identifiants_incorrects": "identifiant ou mot de passe incorrect",
    "mot_de_passe_incorrect": "mot de passe incorrect",
    "mot_de_passe_court": "mot de passe trop court ; valeur « min »",
    "mot_de_passe_long": "mot de passe trop long ; valeur « max »",
    "mot_de_passe_espaces": "espace au début ou à la fin",
    "mot_de_passe_compromis": "mot de passe présent dans des fuites connues",
    "identifiant_invalide": "identifiant vide ou trop long ; valeur « max »",
    "identifiant_pris": "identifiant déjà pris",
    "compte_suspendu": "compte suspendu",
    "compte_en_attente": "compte pas encore validé",
    "compte_introuvable": "compte introuvable (Administration)",
    "compte_exploitant_protege": "le compte de l'exploitant ne se supprime pas",
    "demande_en_attente": "demande de compte à accepter ou refuser",
    "demande_introuvable": "demande de compte introuvable",
    "inscriptions_fermees": "demandes de compte fermées",
    "donnees_case_a_cocher": "case « ce que deviennent tes données » pas cochée",
    "lien_inconnu": "lien inconnu",
    "lien_utilise": "lien déjà utilisé",
    "lien_expire": "lien expiré",
    "adresse_changee": "adresse changée depuis le lien",
    "seul_moyen_connexion": "dernier moyen de connexion",
    "fournisseur_indisponible": "connexion Apple, Google ou Microsoft pas configurée",
    "suppression_indisponible": "suppression du compte impossible pour l'instant",
    "exports_limite": "exports des données épuisés ; valeur « attente » en secondes",
    # Get'emAll et apps reliées
    "getemall_indisponible": "connexion Get'emAll indisponible",
    "getemall_reserve": "Get'emAll réservé aux testeurs",
    "adresse_retour_inconnue": "adresse de retour d'une app reliée inconnue",
    "application_non_reliee": "aucune application reliée",
    "secret_invalide": "secret d'une app reliée invalide",
    "code_invalide": "code d'une app reliée invalide ou expiré",
    # Paiement
    "paiement_ferme": "le paiement n'est pas encore ouvert",
    "exploitant_sans_formule": "l'exploitant n'a pas de formule",
    "conditions_a_accepter": "conditions d'utilisation à accepter",
    "plus_offert": "Plus déjà offert",
    "plus_paye": "Plus déjà payé",
    "paiement_indisponible": "la page de paiement ne s'ouvre pas",
    "aucun_abonnement": "aucun abonnement à résilier",
    "resiliation_indisponible": "résiliation qui n'aboutit pas",
    "signature_invalide": "notification de paiement mal signée",
    # Offres, candidatures, documents
    "offre_introuvable": "offre introuvable",
    "offre_changee": "l'offre a changé depuis l'envoi",
    "offre_deja_notee": "offre déjà notée",
    "note_pas_en_echec": "la note n'est pas en échec",
    "candidature_introuvable": "candidature introuvable",
    "candidature_existante": "une candidature existe pour cette offre",
    "candidature_envoyee": "candidature envoyée : l'offre ne change plus",
    "candidature_spontanee": "candidature spontanée : pas d'annonce",
    "relance_impossible": "seule une candidature en attente se relance",
    "relance_delai": "délai de relance ; valeurs « min » et « max » en jours",
    "adresse_deja_confirmee": "aucune adresse à confirmer",
    "offre_ou_candidature_requise": "il faut une offre ou une candidature",
    "offre_candidature_incompatibles": "offre et candidature ne vont pas ensemble",
    "document_introuvable": "document introuvable",
    "document_deja_depose": "document déjà déposé",
    "document_illisible": "document sans texte lisible",
    "document_pas_certificat": "document pas marqué comme certificat",
    "cv_illisible": "CV sans texte lisible, l'ancien est gardé",
    "cv_absent": "aucun CV pour cette offre",
    "lettre_absente": "aucune lettre pour cette offre",
    "bloc_introuvable": "bloc de profil introuvable",
    "aucun_bloc_actif": "aucun bloc de profil actif",
    "aucun_bloc_coche": "aucun bloc coché",
    "demande_vide": "consigne vide pour le CV",
    "consigne_sans_effet": "la consigne ne change rien à la lettre",
    "consigne_refusee": "consigne hors de portée de la lettre",
    "phrase_introuvable": "phrase introuvable dans cette version",
    "phrase_unique": "seule phrase de la lettre",
    "affirmation_introuvable": "affirmation introuvable",
    "entreprise_manquante": "entreprise pas indiquée",
    "registre_indisponible": "registre du commerce injoignable",
    "proposition_introuvable": "proposition introuvable",
    "logo_absent": "pas de logo",
    # Ajout d'une offre (lecture d'un lien, d'un texte ou d'un fichier)
    "lien_refuse": "adresse refusée (pas publique, mal écrite)",
    "site_bloque": "le site bloque la lecture par un robot",
    "robots_refuse": "le robots.txt du site interdit la lecture",
    "page_injoignable": "la page ne répond pas",
    "page_sans_annonce": "page sans annonce lisible",
    "offre_sans_lien": "offre sans lien : coller le texte",
    "texte_ou_lien_requis": "ni lien ni texte",
    "offres_limite": "offres ajoutées en 24 h épuisées ; valeur « limite »",
    "annonces_limite": "annonces envoyées aujourd'hui épuisées ; valeur « limite »",
    "annonce_absente": "pas d'annonce dans ce texte ou sur cette page",
    "lecture_manuelle": "l'IA ne lit pas l'annonce : remplir la fiche à la main",
    # Alertes, sites, collecte
    "alerte_introuvable": "alerte introuvable",
    "alerte_deja_lue": "alerte déjà lue",
    "recherche_introuvable": "recherche introuvable",
    "message_introuvable": "e-mail introuvable",
    "site_introuvable": "site introuvable",
    "site_deja_suivi": "site déjà suivi",
    "site_integre": "site intégré : le mettre en pause",
    "nom_site_court": "nom de site trop court",
    "collecte_indisponible": "collecte pas configurée",
    "lecture_impossible": "e-mail d'alerte pas lu (le détail reste au journal)",
    # Rendez-vous, entretiens, ORP
    "entretien_introuvable": "entretien introuvable",
    "retour_introuvable": "retour d'entretien introuvable",
    "ressenti_manquant": "ressenti global manquant",
    "aucun_retour": "aucun retour d'entretien à analyser",
    "entrainement_introuvable": "entraînement introuvable",
    "entrainement_termine": "entraînement terminé",
    "question_en_attente": "attendre la question du recruteur",
    "aucune_reponse": "aucune réponse avant le retour",
    "rendez_vous_introuvable": "rendez-vous introuvable",
    "rendez_vous_futur": "le rendez-vous n'a pas encore eu lieu",
    "date_rendez_vous_manquante": "date du rendez-vous manquante",
    "date_hors_mois": "date hors du mois remis",
    "mois_manquant": "mois manquant",
    "abonnement_introuvable": "abonnement d'agenda introuvable",
    # Profils, formations, contacts, réglages
    "profil_introuvable": "profil introuvable",
    "profil_principal_protege": "le profil principal ne se supprime pas",
    "profil_principal_requis": "les blocs vont au profil principal",
    "domaine_manquant": "domaine pas indiqué",
    "formation_introuvable": "formation introuvable",
    "suggestion_introuvable": "suggestion introuvable",
    "formation_non_terminee": "formation pas encore terminée",
    "formation_deja_ajoutee": "formation déjà dans le profil",
    "formation_non_marquee": "formation pas encore marquée",
    "contact_introuvable": "contact introuvable",
    "nom_manquant": "le profil n'a pas de nom pour signer",
    "discussion_introuvable": "discussion de l'Assistant introuvable",
    "notifications_installation": "le sujet de l'exploitant est un réglage d'installation",
    "notifications_indisponibles": "notifications pas configurées",
    "notifications_envoi_echec": "l'envoi de l'essai a échoué",
}


class Erreur(HTTPException):
    """Une erreur pour l'interface : un code du catalogue et, au besoin, des nombres."""

    def __init__(self, status_code: int, code: str, **values: int) -> None:
        if code not in CODES:
            raise ValueError(f"code d'erreur hors catalogue : {code}")
        # Une attente (en secondes) part aussi dans l'en-tête Retry-After.
        headers = {"Retry-After": str(values["attente"])} if "attente" in values else None
        super().__init__(status_code, code, headers=headers)
        self.values = values


def depuis(status_code: int, exc: Exception) -> "Erreur":
    """L'erreur d'un refus du métier, dont le texte est un code du catalogue (et `values`, ses
    nombres) ; un texte hors catalogue devient « inconnu », et part dans le journal."""
    code = str(exc)
    if code not in CODES:
        # Le texte d'une exception peut porter une donnée de la personne : seulement son type.
        log.warning("erreur_hors_catalogue", error=type(exc).__name__)
        code = "inconnu"
    return Erreur(status_code, code, **getattr(exc, "values", {}))


def public(detail: Any) -> str:
    """Le code à montrer : celui reçu s'il est au catalogue, sinon « inconnu »."""
    return detail if isinstance(detail, str) and detail in CODES else "inconnu"


def install(app: FastAPI) -> None:
    """Chaque réponse d'erreur de l'API ne porte qu'un code du catalogue."""

    @app.exception_handler(StarletteHTTPException)
    async def http_error(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = public(exc.detail)
        if code == "inconnu":
            # Le texte reste dans le journal : jamais de donnée personnelle dans un détail.
            log.warning(
                "erreur_hors_catalogue",
                status=exc.status_code,
                path=request.url.path,
                detail=str(exc.detail)[:200],
            )
        values = getattr(exc, "values", {})
        return JSONResponse(
            {"detail": code, **values}, status_code=exc.status_code, headers=exc.headers
        )

    @app.exception_handler(RequestValidationError)
    async def invalid(request: Request, exc: RequestValidationError) -> JSONResponse:
        fields = [".".join(str(p) for p in e.get("loc", ())) for e in exc.errors()]
        log.info("requete_invalide", path=request.url.path, champs=fields[:10])
        return JSONResponse({"detail": "donnees_invalides"}, status_code=422)

    @app.exception_handler(Exception)
    async def unexpected(request: Request, exc: Exception) -> JSONResponse:
        log.error("erreur_inattendue", path=request.url.path, error=type(exc).__name__)
        return JSONResponse({"detail": "inconnu"}, status_code=500)


class OperatorAlerts:
    """Après chaque requête (flux compris), les alertes de l'exploitant que ses appels à l'IA
    demandent (clé refusée, IA rétablie : notify/exploitant.py)."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        try:
            await self.app(scope, receive, send)
        finally:
            if scope["type"] == "http" and exploitant.pending():
                await exploitant.flush(scope["app"].state.runtime)

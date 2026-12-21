// Le catalogue des phrases d’erreur (règle de Kevin du 20.12.2026, CLAUDE.md §8) : une phrase par code de
// backend/src/jobbot/api/erreurs.py, qui dit ce que la personne peut faire. Chargé seulement quand une erreur
// arrive (lib/erreurs.ts), pour ne pas peser sur chaque page. test_erreurs.py vérifie que chaque code a sa phrase.
// Les phrases de lib/erreursBase.ts et de l’Assistant, recopiées : sans import, ce fichier chargé à la demande ne
// traîne pas la liste des fichiers de l'ossature (erreurs.test.ts vérifie qu'elles restent les mêmes).
const GENERIC = "Une erreur est survenue. Réessaie dans un moment.";
const NETWORK = "Pas de connexion. Vérifie ton réseau, puis réessaie.";
const ASSISTANT_DOWN = "L’Assistant est indisponible pour le moment.";

type Values = Record<string, unknown>;
type Text = string | ((values: Values) => string);

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

function count(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function wait(values: Values): string {
  const seconds = count(values.attente);
  if (seconds === null) return "Trop d’essais. Réessaie dans un moment.";
  if (seconds < 60) return `Trop d’essais. Réessaie dans ${seconds} s.`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `Trop d’essais. Réessaie dans ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
  const hours = Math.ceil(minutes / 60);
  return `Trop d’essais. Réessaie dans ${hours} ${hours === 1 ? "heure" : "heures"}.`;
}

const MESSAGES: Record<string, Text> = {
  inconnu: GENERIC,
  reseau: NETWORK,
  indisponible: "Ce service est indisponible pour le moment. Réessaie plus tard.",
  donnees_invalides: "Une valeur n’est pas acceptée. Vérifie les champs, puis réessaie.",
  introuvable: GENERIC,
  requete_refusee: "Recharge la page, puis réessaie.",
  connexion_requise: "Ta session a expiré. Reconnecte-toi.",
  jeton_invalide: "Ce lien n’est plus valable. Relie l’application de nouveau.",
  compte_change: "Un autre compte est connecté dans un autre onglet. Recharge la page.",
  acces_exploitant: "Ce réglage vaut pour tous les comptes : seul l’exploitant le change.",
  demo_lecture_seule: "Dans la démo, rien n’est enregistré.",
  maintenance: "jobA1 se met à jour, ça revient dans un instant.",
  maintenance_lecture: "Maintenance en cours : tu peux consulter, pas encore enregistrer.",
  trop_essais: wait,
  fichier_trop_lourd: "Ce fichier est trop lourd : 10 Mo au plus.",
  fichier_vide: "Ce fichier est vide.",
  fichier_pas_pdf: "Ce fichier n’est pas un PDF.",
  fichier_pas_docx: "Ce fichier n’est pas un document Word (.docx).",
  fichier_pas_texte: "Ce fichier n’est pas du texte.",
  fichier_type_refuse: "Ce type de fichier n’est pas accepté : PDF, DOCX, TXT ou MD.",
  ia_indisponible: "Ce service est indisponible pour le moment. Réessaie plus tard.",
  ia_plafond: "Le plafond de l’IA de ce mois est atteint. Réessaie le mois prochain.",
  ia_refus: "Cette demande n’a pas pu être traitée. Reformule-la, puis réessaie.",
  limite_formule: (v) => {
    const day = count(v.jour);
    const month = count(v.mois);
    const when = day && month && MONTHS[month - 1] ? ` Ça revient le ${day === 1 ? "1er" : day} ${MONTHS[month - 1]}.` : "";
    return `Tu as utilisé ce que ta formule permet ce mois-ci.${when}`;
  },
  assistant_indisponible: ASSISTANT_DOWN,
  assistant_hors_service: ASSISTANT_DOWN,
  assistant_refus: "L’Assistant ne peut pas répondre à cette question. Pose-la autrement.",
  assistant_trop_large: "Ta question demande trop de recherches. Précise-la, puis réessaie.",
  action_impossible: "Impossible pour l’instant. Réessaie.",
  action_perimee: "Cette proposition ne vaut plus : rien n’a changé.",
  identifiants_incorrects: "Identifiant ou mot de passe incorrect.",
  mot_de_passe_incorrect: "Mot de passe incorrect.",
  mot_de_passe_court: (v) => `Ton mot de passe doit faire au moins ${count(v.min) ?? 15} caractères.`,
  mot_de_passe_long: (v) => `Ton mot de passe doit faire ${count(v.max) ?? 200} caractères au plus.`,
  mot_de_passe_espaces: "Pas d’espace au début ni à la fin du mot de passe.",
  mot_de_passe_compromis: "Ce mot de passe circule déjà dans des fuites connues. Choisis-en un autre.",
  identifiant_invalide: (v) => `Choisis un identifiant de ${count(v.max) ?? 40} caractères au plus.`,
  identifiant_pris: "Cet identifiant est déjà pris. Choisis-en un autre.",
  compte_suspendu: "Ton compte est suspendu. Écris à l’exploitant de la plateforme.",
  compte_en_attente: "Ton compte attend encore la validation de l’exploitant.",
  compte_introuvable: "Ce compte n’existe plus. Recharge la page.",
  compte_exploitant_protege: "Le compte de l’exploitant ne se supprime pas depuis la plateforme.",
  demande_en_attente: "Cette demande de compte attend ta réponse : accepte-la ou refuse-la.",
  demande_introuvable: "Cette demande de compte n’existe plus. Recharge la page.",
  inscriptions_fermees: "Les demandes de compte sont fermées pour le moment.",
  donnees_case_a_cocher: "Coche la case : tu as lu ce que deviennent tes données.",
  lien_inconnu: "Ce lien n’est pas valable. Demandes-en un nouveau.",
  lien_utilise: "Ce lien a déjà servi. Demandes-en un nouveau.",
  lien_expire: "Ce lien a expiré. Demandes-en un nouveau.",
  adresse_changee: "L’adresse a changé depuis ce lien. Demandes-en un nouveau.",
  seul_moyen_connexion: "C’est ton seul moyen de te connecter : lie d’abord un autre compte.",
  fournisseur_indisponible: "Cette connexion n’est pas disponible pour le moment.",
  suppression_indisponible: "La suppression est impossible pour l’instant. Réessaie plus tard.",
  exports_limite: "Tu as déjà exporté tes données 3 fois en 24 heures. Réessaie plus tard.",
  getemall_indisponible: "La connexion à Get’emAll est indisponible pour le moment.",
  getemall_reserve: "Get’emAll est réservé aux testeurs invités pour l’instant.",
  adresse_retour_inconnue: "Cette application n’est pas reconnue.",
  application_non_reliee: "Aucune application n’est reliée.",
  secret_invalide: "Cette application n’est pas reconnue.",
  code_invalide: "Ce code n’est plus valable. Recommence la liaison.",
  paiement_ferme: "Le paiement n’est pas encore ouvert.",
  exploitant_sans_formule: "Le compte de l’exploitant n’a pas de formule.",
  conditions_a_accepter: "Accepte d’abord les conditions d’utilisation.",
  plus_offert: "Plus t’est déjà offert.",
  plus_paye: "Plus est déjà payé.",
  paiement_indisponible: "La page de paiement ne s’ouvre pas. Réessaie plus tard.",
  aucun_abonnement: "Tu n’as pas d’abonnement à résilier.",
  resiliation_indisponible: "La résiliation n’a pas abouti. Réessaie plus tard.",
  signature_invalide: GENERIC,
  offre_introuvable: "Cette offre n’existe plus. Recharge la page.",
  offre_changee: "Ce n’est plus la même offre. Renvoie l’annonce.",
  offre_deja_notee: "Cette offre est déjà notée.",
  note_pas_en_echec: "Cette note n’est pas en échec.",
  candidature_introuvable: "Cette candidature n’existe plus. Recharge la page.",
  candidature_existante: "Une candidature est déjà enregistrée pour cette offre.",
  candidature_envoyee: "La candidature est envoyée : l’offre ne change plus.",
  candidature_spontanee: "Une candidature spontanée n’a pas d’annonce.",
  relance_impossible: "Seule une candidature en attente se relance.",
  relance_delai: (v) => `Choisis entre ${count(v.min) ?? 5} et ${count(v.max) ?? 30} jours après l’envoi.`,
  adresse_deja_confirmee: "Ton adresse est déjà confirmée.",
  offre_ou_candidature_requise: "Choisis une offre ou une candidature.",
  offre_candidature_incompatibles: "Cette offre et cette candidature ne vont pas ensemble.",
  document_introuvable: "Ce document n’existe plus. Recharge la page.",
  document_deja_depose: "Ce document est déjà déposé.",
  document_illisible: "Le texte de ce document n’est pas lisible. Dépose une version PDF avec du texte.",
  document_pas_certificat: "Ce document n’est pas marqué comme certificat.",
  cv_illisible: "Le texte de ce CV n’est pas lisible (PDF scanné ?). Ton CV actuel est gardé.",
  cv_absent: "Aucun CV pour cette offre.",
  lettre_absente: "Aucune lettre pour cette offre.",
  bloc_introuvable: "Ce bloc n’existe plus. Recharge la page.",
  aucun_bloc_actif: "Ton profil n’a aucun bloc actif : ajoute ton parcours d’abord.",
  aucun_bloc_coche: "Coche au moins un bloc de ton profil.",
  demande_vide: "Dis-moi ce que tu veux changer dans ton CV.",
  consigne_sans_effet: "Cette consigne ne change rien à la lettre : pas de nouvelle version.",
  consigne_refusee: "Cette consigne ne peut pas s’appliquer à la lettre. Change-la, ou rédige une nouvelle version.",
  phrase_introuvable: "Cette phrase n’est plus dans cette version.",
  phrase_unique: "C’est la seule phrase de la lettre : rédige plutôt une nouvelle version.",
  affirmation_introuvable: "Cette phrase n’existe plus. Recharge la page.",
  entreprise_manquante: "Indique d’abord l’entreprise.",
  registre_indisponible: "Le registre du commerce ne répond pas. Réessaie plus tard.",
  proposition_introuvable: "Cette proposition n’existe plus.",
  logo_absent: "Pas de logo.",
  lien_refuse: "Ce lien n’est pas accepté. Colle le texte de l’annonce.",
  site_bloque: "Ce site ne se laisse pas lire par un robot. Colle le texte de l’annonce.",
  robots_refuse: "Ce site interdit la lecture par un robot. Colle le texte de l’annonce.",
  page_injoignable: "La page ne répond pas. Colle le texte de l’annonce.",
  page_sans_annonce: "Cette page ne montre pas d’annonce lisible. Colle le texte de l’annonce.",
  offre_sans_lien: "Cette offre n’a pas de lien. Colle le texte de l’annonce.",
  texte_ou_lien_requis: "Colle le lien ou le texte de l’annonce.",
  offres_limite: (v) => `Tu as ajouté ${count(v.limite) ?? 20} offres en 24 heures : c’est le maximum. Réessaie demain.`,
  annonces_limite: (v) => `${count(v.limite) ?? 30} annonces envoyées aujourd’hui : c’est le maximum. Réessaie demain.`,
  annonce_absente: "Je ne trouve pas d’annonce ici. Ouvre l’annonce elle-même, ou remplis la fiche à la main.",
  lecture_manuelle: "L’annonce n’a pas pu être lue. Remplis la fiche à la main.",
  alerte_introuvable: "Cette alerte n’existe plus. Recharge la page.",
  alerte_deja_lue: "Cette alerte est déjà lue.",
  recherche_introuvable: "Cette recherche n’existe plus. Recharge la page.",
  message_introuvable: "Cet e-mail n’existe plus. Recharge la page.",
  site_introuvable: "Ce site n’existe plus. Recharge la page.",
  site_deja_suivi: "Ce site est déjà suivi.",
  site_integre: "Ce site est intégré : mets-le en pause plutôt.",
  nom_site_court: "Le nom du site est trop court.",
  collecte_indisponible: "La lecture des alertes n’est pas disponible pour le moment.",
  lecture_impossible: "Cet e-mail n’a pas pu être lu.",
  entretien_introuvable: "Aucun entretien n’est prévu.",
  retour_introuvable: "Ce retour n’existe plus. Recharge la page.",
  ressenti_manquant: "Indique d’abord ton ressenti global.",
  aucun_retour: "Note d’abord un retour d’entretien.",
  entrainement_introuvable: "Cet entraînement n’existe plus. Recharge la page.",
  entrainement_termine: "Cet entraînement est terminé.",
  question_en_attente: "Attends la question du recruteur.",
  aucune_reponse: "Réponds au moins à une question avant le retour.",
  rendez_vous_introuvable: "Ce rendez-vous n’existe plus. Recharge la page.",
  rendez_vous_futur: "Le rendez-vous n’a pas encore eu lieu.",
  date_rendez_vous_manquante: "Indique d’abord la date du rendez-vous.",
  date_hors_mois: "Choisis une date entre le 1er du mois remis et aujourd’hui.",
  mois_manquant: "Choisis un mois.",
  abonnement_introuvable: "Ce lien d’agenda n’est plus valable.",
  profil_introuvable: "Ce profil n’existe plus. Recharge la page.",
  profil_principal_protege: "Le profil principal ne se supprime pas.",
  profil_principal_requis: "Les blocs de profil vont dans le profil principal.",
  domaine_manquant: "Indique d’abord ton domaine dans Réglages, Actualités.",
  formation_introuvable: "Cette formation n’existe plus. Recharge la page.",
  suggestion_introuvable: "Cette suggestion n’existe plus. Recharge la page.",
  formation_non_terminee: "Cette formation n’est pas encore terminée.",
  formation_deja_ajoutee: "Cette formation est déjà dans ton profil.",
  formation_non_marquee: "Marque d’abord la formation.",
  contact_introuvable: "Ce contact n’existe plus. Recharge la page.",
  nom_manquant: "Ton nom manque : écris-le pour signer la lettre.",
  discussion_introuvable: "Cette discussion n’existe plus. Commence-en une nouvelle.",
  notifications_installation: "Tes notifications sont réglées dans l’installation de la plateforme.",
  notifications_indisponibles: "Les notifications ne sont pas configurées.",
  notifications_envoi_echec: "La notification d’essai n’est pas partie. Réessaie plus tard.",
};

/** Vrai si ce code est au catalogue (un texte reçu hors catalogue n’en est pas un). */
export function knownCode(code: unknown): code is string {
  return typeof code === "string" && Object.hasOwn(MESSAGES, code);
}

/** La phrase d’un code (avec ses nombres) ; `fallback` si le code est inconnu. */
export function phrase(code: unknown, values: Values = {}, fallback: string = GENERIC): string {
  if (!knownCode(code) || code === "inconnu") return fallback;
  const text = MESSAGES[code] ?? fallback;
  return typeof text === "function" ? text(values) : text;
}

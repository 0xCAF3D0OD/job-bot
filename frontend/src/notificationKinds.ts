import type { IconName } from "./icons";

// Le genre d'une notification décide du libellé de son lien sur ordinateur (maquette NotificationsOrdinateur) et de
// son icône sur téléphone (MODIFICATIONS du 8 novembre au soir, §10.9) : une icône de 24 px par type, en
// --primary-graphic, sauf retard ou limite en --peach-text. Offres : porte-documents ; justificatifs ou budget :
// point d'exclamation dans un cercle ; relance : avion en papier ; bilan : courbe. Les genres que la maquette ne
// montre pas prennent l'icône la plus proche : rendez-vous et entretien, le calendrier ; formation, l'icône des formations ;
// collecte, filtre Gmail ou sauvegarde en échec, le point d'exclamation en pêche ; les autres, le document.
type Kind = { action: string | null; icon: IconName; late?: boolean };

// Une panne que l'exploitant ou la personne doit voir : collecte, filtre Gmail, sauvegarde, IA refusée (20.12).
const FAILED: Kind = { action: "Voir", icon: "alert-circle", late: true };

const KINDS: Record<string, Kind> = {
  offers: { action: "Voir les offres", icon: "briefcase" },
  first_alert: { action: "Voir les offres", icon: "briefcase" },
  follow_up: { action: "Relancer", icon: "send" },
  contact_follow_up: { action: "Relancer", icon: "send" },
  orp_due: { action: "Compléter", icon: "alert-circle", late: true },
  orp_target: { action: "Compléter", icon: "alert-circle" },
  orp_meeting: { action: "Préparer", icon: "calendar" },
  interview: { action: "Préparer", icon: "calendar" },
  training_funding: { action: "Voir la formation", icon: "book" },
  // La courbe montante (planche Notifications du 16.11), la même que le Bilan de la barre du bas.
  rhythm_week: { action: null, icon: "growth" },
  budget: { action: "Voir le budget", icon: "alert-circle", late: true },
  collect_failed: FAILED,
  gmail_filter: FAILED,
  backup_failed: FAILED,
  // L'IA refusée par son fournisseur (clé, crédit, quota) : seulement chez l'exploitant (règle du 20.12).
  ia_compte: FAILED,
  cv_read: { action: "Choisir", icon: "file" },
  // L'enveloppe (planche Notifications du 18.12) ; pas de libellé d'action sur ordinateur, comme avant.
  email_unconfirmed: { action: null, icon: "mail" },
};

export function notificationKind(kind: string): Kind {
  return KINDS[kind] ?? { action: null, icon: "file" };
}

/** Le sous-titre d'une notification (décision de Kevin du 01.12.2026, partie D) : une seule ligne, la première ligne
 * du message puis « · heure » (« 09:02 » aujourd'hui, « Hier », sinon « 29 nov. »). Le texte se coupe par « … »,
 * l'heure jamais : elles sont rendues dans deux éléments. */
export function notificationLine(message: string | null | undefined): string {
  return message?.split("\n")[0]?.trim() ?? "";
}

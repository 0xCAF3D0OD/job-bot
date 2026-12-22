// Les états de la page Notifications du téléphone, un par planche du paquet docs/maquette/2026-12-22/notifications
// (LISEZMOI), avec les notifications que montrent les planches (entreprises des planches, aucune personne). Ces données
// ne vivent que dans le test.
import type { Page } from "@playwright/test";

import type { Ecart, Etat as EtatBase } from "./envoyees-telephone";
import type { Donnees } from "./servir";

export type { Ecart };
export interface Etat extends EtatBase {
  /** L'adresse de la page (« /notifications?filtre=non-lues », « /notifications/relances?jour=plus-tot »). */
  adresse: string;
  /** Ne comparer qu'un élément : sa boîte sur l'app et sur la planche (l'encart de confirmation). */
  element?: { app: string; planche: string; fichier: string };
}

// Le jour des planches : le mardi 1er décembre ; « Hier » est le 30 novembre, le reste est « Plus tôt ».
export const HEURE = "2026-12-01T10:00:00+01:00";

let suivant = 900;
function notification(kind: string, title: string, message: string, created_at: string, lue: boolean, link: string | null = null) {
  return { id: suivant++, kind, title, message, link, created_at, read_at: lue ? "2026-12-01T09:30:00+01:00" : null };
}

function liste(lues = false) {
  suivant = 900;
  return [
    notification("offers", "5 nouvelles offres", "Infomaniak en tête", "2026-12-01T09:12:00+01:00", lues, "/candidatures/offres"),
    notification("letter_ready", "Lettre à relire", "Alpstack", "2026-12-01T08:40:00+01:00", lues),
    notification("orp_due", "Justificatifs ORP", "En retard, 4 lignes à compléter", "2026-11-30T18:00:00+01:00", lues, "/bilan/orp"),
    notification("email_unconfirmed", "Confirme ton adresse e-mail", "Pour recevoir le lien si tu oublies", "2026-11-30T09:00:00+01:00", true),
    notification("follow_up", "4 candidatures sans réponse", "Sans réponse depuis 10 jours", "2026-11-29T09:00:00+01:00", true, "/candidatures/envoyees"),
    notification("follow_up", "2 candidatures sans réponse", "Sans réponse depuis 10 jours", "2026-11-26T09:00:00+01:00", true, "/candidatures/envoyees"),
    notification("budget", "Budget de l’IA presque atteint", "16 CHF sur 20 ce mois", "2026-11-25T09:00:00+01:00", true),
    notification("follow_up", "2 candidatures sans réponse", "Sans réponse depuis 10 jours", "2026-11-25T08:00:00+01:00", true, "/candidatures/envoyees"),
    notification("follow_up", "5 candidatures sans réponse", "Sans réponse depuis 10 jours", "2026-11-24T09:00:00+01:00", true, "/candidatures/envoyees"),
    notification("rhythm_week", "Semaine faite : 6 candidatures", "Novembre : 18 sur 13", "2026-11-20T09:00:00+01:00", true),
    notification("offers", "17 nouvelles offres", "Swiss Grid Tech en tête", "2026-10-30T09:00:00+01:00", true, "/candidatures/offres"),
    notification("offers", "9 nouvelles offres", "CERN en tête", "2026-10-29T09:00:00+01:00", true, "/candidatures/offres"),
    notification("offers", "4 nouvelles offres", "Alpstack en tête", "2026-10-28T09:00:00+01:00", true, "/candidatures/offres"),
  ];
}

// La page du groupe Relances (planche NotificationsRelances) : ses quatre relances, « Relance conseillée ».
function relances() {
  return liste().filter((n) => n.kind === "follow_up").map((n) => ({ ...n, message: "Relance conseillée" }));
}

function base(items: ReturnType<typeof liste>): Donnees {
  return {
    "/api/auth/me": {
      authenticated: true,
      username: null,
      setup_needed: false,
      auth_enabled: false,
      is_owner: false,
      welcome: "done",
      orp_followed: true,
      account_tag: null,
      demo: false,
      demo_url: null,
    },
    "/api/assistant/status": { available: true, model: "assistant" },
    "/api/inbox": { unread: items.filter((n) => !n.read_at).length, items },
  };
}

// La deuxième feuille glissée de 150 px vers la gauche, le doigt encore posé (planche NotificationsGlisser).
async function glisser(page: Page): Promise<void> {
  const ligne = page.locator("[data-test='notification-item']").nth(1);
  const b = (await ligne.boundingBox())!;
  const y = b.y + b.height / 2;
  await page.mouse.move(b.x + 300, y);
  await page.mouse.down();
  for (let dx = 10; dx <= 150; dx += 10) await page.mouse.move(b.x + 300 - dx, y);
  await page.waitForTimeout(100);
}

// « Lettre à relire » archivée par son « ⋯ » (planche NotificationsArchivee) : le bandeau « Notification archivée ».
async function archiver(page: Page): Promise<void> {
  await page.locator("[data-test='notification-more']").nth(1).click();
  await page.locator("[data-test='notification-action-archive']").click();
  await page.waitForTimeout(400);
}

// La planche décale de 4 px vers la droite les lignes des feuilles de « Plus tôt » après la première (marge de 2 px 4 px
// sur ces feuilles seulement, aucune autre) : l'app garde la même ligne sur toutes les feuilles. Listé dans la PR.
const DECALAGE: Ecart[] = [
  {
    raison: "lignes décalées de 4 px sur les feuilles de « Plus tôt » après la première (planche seule)",
    app: "ol.p-notifs-corps:last-of-type > li:nth-child(n+2) > *",
  },
];

export const ETATS: Etat[] = [
  { planche: "Notifications", adresse: "/notifications", donnees: base(liste()), attendre: "[data-test='notification-item']", ecarts: DECALAGE },
  { planche: "NotificationsNonLues", adresse: "/notifications?filtre=non-lues", donnees: base(liste()), attendre: "[data-test='notification-item']" },
  { planche: "NotificationsGlisser", adresse: "/notifications", donnees: base(liste()), attendre: "[data-test='notification-item']", agir: glisser, ecarts: DECALAGE },
  { planche: "NotificationsArchivee", adresse: "/notifications", donnees: base(liste()), attendre: "[data-test='notification-item']", agir: archiver, ecarts: DECALAGE },
  { planche: "NotificationsRelances", adresse: "/notifications/relances?jour=plus-tot", donnees: base(relances()), attendre: "[data-test='notification']" },
  { planche: "NotificationsVide", adresse: "/notifications?filtre=non-lues", donnees: base(liste(true)), attendre: "[data-test='notifications-empty']" },
  {
    planche: "NotificationsConfirmer",
    adresse: "/notifications",
    donnees: base(liste()),
    attendre: "[data-test='notification-item']",
    agir: async (page: Page) => {
      await page.locator("[data-test='read-all']").click();
      await page.locator("[data-test='inline-confirm']").waitFor();
    },
    // La planche du 22.12 est une ancienne version (question posée à Kevin) : l'encart se compare à celui du 21.12.
    element: {
      app: "[data-test='inline-confirm']",
      planche: "div:has(> #cf-t)",
      fichier: "../2026-12-21/notifications-suite/planches/NotificationsConfirmer",
    },
  },
];

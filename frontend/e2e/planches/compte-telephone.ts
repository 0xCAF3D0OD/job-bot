// Les états de la page Compte du téléphone, un par planche du paquet docs/maquette/2026-12-22/compte (LISEZMOI), avec
// Camille Exemple et les valeurs que montrent les planches. Ces données ne vivent que dans le test.
import type { Page } from "@playwright/test";

import type { Ecart, Etat as EtatBase } from "./envoyees-telephone";
import type { Donnees } from "./servir";

export type { Ecart };
export type Etat = EtatBase;

export const HEURE = "2026-12-22T10:00:00+01:00";

const DONNEES: Donnees = {
  "/api/auth/me": {
    authenticated: true,
    username: "camille",
    setup_needed: false,
    auth_enabled: true,
    is_owner: false,
    welcome: "done",
    orp_followed: true,
    account_tag: null,
    demo: false,
    demo_url: null,
  },
  "/api/assistant/status": { available: true, model: "assistant" },
  "/api/identity": { name: "Camille Exemple", email: "camille.exemple@exemple.ch", city: null },
  "/api/profile-image": { avatar: null },
  "/api/profiles": { current_id: 1, items: [{ id: 1, name: "Camille Exemple", is_main: true }] },
  "/api/droits": { figures: { restants: 312 } },
  "/api/trainings/in-progress": { in_progress: 2 },
  "/api/documents": [
    { id: 1, kind: "cv" },
    { id: 2, kind: "cv" },
  ],
  "/api/account/data": { letters: 8, adapted_cvs: 2 },
  "/api/privacy": { contact: "Aide : aide@exemple.ch" },
  "/api/plan": { plan: "essentiel", unlimited: false, usage: [] },
};

// « Formule » : la planche dit « Essai », l'app ne connaît que Essentiel, Plus et Sans limite (logique inchangée).
const FORMULE: Ecart = { raison: "formule « Essai » inconnue de l'app", app: "[data-test='account-plan'] .ui-ligne-fin" };

async function defiler(page: Page): Promise<void> {
  await page.locator(".p-compte-liste").evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(200);
}
// La planche montre à la fois Connexions et Se déconnecter (comptes activés) et « État du service » (réservé à
// l'exploitant ou à une installation sans comptes) : la page n'a jamais les trois. La ligne est retirée de la planche
// avant la comparaison (écart listé dans la PR).
async function defilerPlanche(page: Page): Promise<void> {
  await page.evaluate(() => {
    for (const a of document.querySelectorAll("[data-ligne]")) if (a.textContent?.includes("État du service")) a.remove();
    const m = document.querySelector("main");
    if (m) m.scrollTop = m.scrollHeight;
  });
  await page.waitForTimeout(200);
}

export const ETATS: Etat[] = [
  { planche: "Compte", donnees: DONNEES, attendre: "[data-test='account-droits']", ecarts: [FORMULE] },
  {
    planche: "CompteDefilee",
    donnees: DONNEES,
    attendre: "[data-test='account-droits']",
    agir: defiler,
    planche_prete: defilerPlanche,
    ecarts: [FORMULE],
  },
];

// Mêmes éléments, même place (décision de Kevin du 22.12, point 13, docs/decisions/archive/2026-12-22-1526-cartes-entete-telephone.md) :
// dans Candidatures au téléphone, mesuré à 390 × 844, le logo et le titre à y 20, la recherche à y 74, les onglets à
// y 138, le premier groupe à y 199, au repos, vide et en chargement ; les états vides gardent la recherche (et le + sur
// Offres), pour que les onglets ne sautent pas d'un onglet ou d'un état à l'autre.
import { expect, test, type Page } from "@playwright/test";

import { ETATS as ENVOYEES } from "./planches/envoyees-telephone";
import { ETATS as OFFRES } from "./planches/offres-telephone";
import { HEURE as HEURE_RDV, ETATS as RDV } from "./planches/rendezvous-telephone";
import { servir, type Donnees } from "./planches/servir";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

// `bloquer` : une adresse de l'API qui ne répond jamais (le chargement).
// `heure` : le jour de la planche, quand ses données en dépendent (le rendez-vous à venir de Rendez-vous).
type Cas = { nom: string; chemin: string; donnees: Donnees; attendre: string; groupe: boolean; bloquer?: string; heure?: string };
const offres = (planche: string) => OFFRES.find((e) => e.planche === planche)!;
const envoyees = (planche: string) => ENVOYEES.find((e) => e.planche === planche)!;
const rdv = (planche: string) => RDV.find((e) => e.planche === planche)!;

export const CAS: Cas[] = [
  { nom: "Offres", chemin: "/candidatures/offres", donnees: offres("Candidatures").donnees, attendre: "[data-test='offer']", groupe: true },
  { nom: "Offres, chargement", chemin: "/candidatures/offres", donnees: offres("CandidaturesChargement").donnees, attendre: "[aria-busy='true']", groupe: true },
  { nom: "Envoyées", chemin: "/candidatures/suivi", donnees: envoyees("Envoyees").donnees, attendre: "[data-test='application']", groupe: true },
  { nom: "Envoyées, chargement", chemin: "/candidatures/suivi", donnees: envoyees("Envoyees").donnees, attendre: ".ui-onglets", groupe: false, bloquer: "**/api/applications" },
  { nom: "Envoyées, vide", chemin: "/candidatures/suivi", donnees: envoyees("EnvoyeesVide").donnees, attendre: "[data-test='applications-none-yet']", groupe: false },
  { nom: "Rendez-vous", chemin: "/candidatures/rendez-vous-orp", donnees: rdv("RendezVous").donnees, attendre: "[data-test='rdv-prep-open']", groupe: true, heure: HEURE_RDV },
  { nom: "Rendez-vous, chargement", chemin: "/candidatures/rendez-vous-orp", donnees: rdv("RendezVous").donnees, attendre: ".ui-onglets", groupe: false, bloquer: "**/api/orp-meeting" },
  { nom: "Rendez-vous, vide", chemin: "/candidatures/rendez-vous-orp", donnees: rdv("RendezVousVide").donnees, attendre: "[data-test='rdv-none-yet']", groupe: false },
  { nom: "Offres, vide", chemin: "/candidatures/offres", donnees: offres("CandidaturesVideAlertes").donnees, attendre: "[data-test='offers-none-yet']", groupe: false },
];

async function boite(page: Page, selecteur: string): Promise<number> {
  const b = await page.locator(`${selecteur} >> visible=true`).first().boundingBox();
  expect(b, selecteur).not.toBeNull();
  return Math.round(b!.y);
}

for (const cas of CAS) {
  test(`placement dans Candidatures : ${cas.nom}`, async ({ page }, info) => {
    test.skip(!info.project.name.startsWith("telephone"), "la mesure est celle du téléphone");
    await page.clock.setFixedTime(new Date(cas.heure ?? HEURE));
    await page.addInitScript(() => localStorage.setItem("jobbot-offres-indice", "1"));
    await servir(page, cas.donnees);
    if (cas.bloquer) await page.route(cas.bloquer, () => undefined);
    await page.goto(cas.chemin);
    await page.locator(cas.attendre).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    expect(await boite(page, "h1")).toBe(20);
    expect(await boite(page, ".ui-recherche")).toBe(74);
    expect(await boite(page, ".ui-onglets")).toBe(138);
    // Le titre du premier groupe (le h2), sous le trait de 1 px du haut de sa carte, comme sur les planches.
    if (cas.groupe) expect(await boite(page, ".ui-groupe h2")).toBe(199);
    // Des réponses de la démo encore en route quand la page se ferme : on les laisse tomber.
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });
}

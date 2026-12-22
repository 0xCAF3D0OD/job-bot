// Les Alertes e-mail du téléphone (pages/AlertesTelephone.vue et AlertesRecherche.vue) comparées à chaque planche de leur
// paquet (docs/maquette/2026-12-22/alertes, décision de Kevin du 22.12) : même état, mêmes données, en clair et en sombre.
// La planche est capturée à chaque passage, puis l'app doit lui ressembler à 1 % près.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test, type Page } from "@playwright/test";

import { ETATS, HEURE, type Ecart, type Etat } from "./planches/alertes-telephone";
import { servir } from "./planches/servir";
import { capturePlanche } from "./planches/planche";

// 1 % des pixels (décision de Kevin du 22.12). Le réglage commun (aucun pixel) est plus strict et l'emporterait sinon.
const SEUIL = 0.01;

async function ouvrir(page: Page, etat: Etat): Promise<void> {
  // L'heure des planches, qui avance : figée, Vue écarterait le clic du « ⋯ » (le clic capturé par la ligne et le sien
  // auraient la même heure).
  await page.clock.install({ time: new Date(HEURE) });
  await page.clock.resume();
  await servir(page, etat.donnees);
  if (etat.panne) await page.route(`**${etat.panne}`, (route) => route.abort());
  await page.goto(etat.adresse);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(etat.attendre ?? "[data-test='alerts-received']").first().waitFor();
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);
  if (etat.agir) await etat.agir(page);
  await page.waitForTimeout(150);
}

type Boite = { x: number; y: number; w: number; h: number };

// Les zones des écarts de données, lues sur l'app.
async function zones(page: Page, ecarts: Ecart[]): Promise<Boite[]> {
  const boites: Boite[] = [];
  for (const e of ecarts) {
    if (e.zone) boites.push(e.zone);
    if (!e.app) continue;
    for (const el of await page.locator(e.app).all()) {
      const b = await el.boundingBox();
      if (!b) continue;
      const x = e.de ?? b.x - 2;
      boites.push({ x, y: b.y - 2, w: (e.de ? 390 : b.x + b.width + 2) - x, h: b.height + 4 });
    }
  }
  return boites;
}

// Voile les zones d'une page : des pavés gris posés par-dessus tout, identiques sur la planche et sur l'app.
async function voiler(page: Page, boites: Boite[]): Promise<void> {
  await page.evaluate((liste) => {
    for (const b of liste) {
      const d = document.createElement("div");
      d.setAttribute("data-ecart", "");
      d.style.cssText = `position:fixed;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;background:#808080;z-index:2147483647;pointer-events:none`;
      // Une feuille ouverte est au premier plan : le voile y va aussi.
      (document.querySelector("dialog[open]") ?? document.body).appendChild(d);
    }
  }, boites);
}

for (const etat of ETATS) {
  test(`alertes téléphone : ${etat.planche}`, async ({ page, browser }, info) => {
    test.skip(!info.project.name.startsWith("telephone"), "les planches du paquet sont celles du téléphone");
    const sombre = info.project.name.endsWith("sombre");
    await ouvrir(page, etat);
    const boites = await zones(page, [...(etat.ecarts ?? []), ...(sombre ? (etat.ecartsSombre ?? []) : [])]);
    await voiler(page, boites);
    const reference = await capturePlanche(
      browser,
      `alertes/planches/${etat.planche}${sombre ? "Sombre" : ""}.html`,
      async (planche) => {
        if (etat.planche_prete) await etat.planche_prete(planche);
        await voiler(planche, boites);
      },
    );
    const nom = `planches-alertes/${etat.planche}.png`;
    const chemin = info.snapshotPath(nom);
    mkdirSync(dirname(chemin), { recursive: true });
    writeFileSync(chemin, reference);
    await expect(page).toHaveScreenshot(nom, {
      maxDiffPixelRatio: SEUIL,
      maxDiffPixels: Math.floor(390 * 844 * SEUIL),
      animations: "disabled",
    });
  });
}

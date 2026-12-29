// Les premiers pas du téléphone (pages/PremiersPasTelephone.vue) comparés à chaque planche de leur paquet
// (docs/maquette/2026-12-29/premiers-pas-alerte, décisions de Kevin des 22 et 29.12) : même état, mêmes données, en clair
// et en sombre. La planche est capturée à chaque passage, puis l'app doit lui ressembler à 1 % près.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test, type Page } from "@playwright/test";

import { ETATS, HEURE, type Etat } from "./planches/premiers-pas-telephone";
import { servir } from "./planches/servir";
import { capturePlanche } from "./planches/planche";

// 1 % des pixels (décision de Kevin du 22.12).
const SEUIL = 0.01;
const PAQUET = "../2026-12-29/premiers-pas-alerte/planches";

async function ouvrir(page: Page, etat: Etat): Promise<void> {
  await page.clock.install({ time: new Date(HEURE) });
  await servir(page, { "/api/assistant/status": { available: true }, ...etat.donnees });
  // Les envois (POST, PUT) : la réponse donnée, sinon un accord vide ; rien ne part à la démo.
  await page.route("**/api/**", async (route) => {
    if (route.request().method() === "GET") return route.fallback();
    const chemin = new URL(route.request().url()).pathname;
    const reponse = etat.envois?.[chemin];
    if (reponse instanceof Promise) return void (await reponse);
    return route.fulfill({ json: reponse ?? {} });
  });
  await page.goto("/bienvenue");
  await page.evaluate(() => document.fonts.ready);
  await page.locator(etat.attendre).first().waitFor();
  if (etat.agir) await etat.agir(page);
  if (etat.ensuite) await page.locator(etat.ensuite).first().waitFor();
  if (etat.avance) await page.clock.fastForward(etat.avance);
  await page.waitForTimeout(600);
}

type Boite = { x: number; y: number; w: number; h: number };
// Voile les zones d'écart : des pavés gris posés par-dessus tout, identiques sur la planche et sur l'app.
async function voiler(page: Page, boites: Boite[]): Promise<void> {
  await page.evaluate((liste) => {
    for (const b of liste) {
      const d = document.createElement("div");
      d.style.cssText = `position:fixed;left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px;background:#808080;z-index:2147483647;pointer-events:none`;
      document.body.appendChild(d);
    }
  }, boites);
}

for (const etat of ETATS) {
  test(`premiers pas téléphone : ${etat.planche}`, async ({ page, browser }, info) => {
    test.skip(!info.project.name.startsWith("telephone"), "les planches de ce test sont celles du téléphone");
    const sombre = info.project.name.endsWith("sombre");
    await ouvrir(page, etat);
    const ecarts = etat.ecarts ?? [];
    await voiler(page, ecarts);
    const reference = await capturePlanche(browser, `${PAQUET}/${etat.planche}${sombre ? "Sombre" : ""}.dc.html`, (planche) =>
      voiler(planche, ecarts),
    );
    const nom = `planches-premiers-pas/${etat.planche}.png`;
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

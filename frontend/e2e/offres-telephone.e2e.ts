// La page Offres du téléphone contre ses planches (décision de Kevin du 22.12.2026, méthode « construire à neuf, puis
// remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md) : chaque état du LISEZMOI du paquet
// docs/maquette/2026-12-22/offres, en clair et en sombre, à 390 × 844. La planche est ouverte dans le même navigateur,
// sa capture devient la référence, puis l'app est comparée à elle (toHaveScreenshot, 1 % des pixels au plus).
// Les offres sont celles des planches, servies par le test (e2e/planches/offres-telephone.ts) : rien dans le code de l'app.
// Pour une planche qui montre un geste ou un panneau ouvert, c'est l'état final affiché qui est comparé.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

import { ETATS, type Etat } from "./planches/offres-telephone";
import { servir } from "./planches/servir";
import { capturePlanche } from "./planches/planche";

// 1 % des pixels (décision de Kevin du 22.12). Le réglage commun (aucun pixel) est plus strict et l'emporterait sinon.
const SEUIL = 0.01;
const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

async function capturer(
  browser: Browser,
  etat: Etat,
  sombre: boolean,
): Promise<Buffer> {
  const nom = sombre ? (etat.sombre ?? `${etat.planche}Sombre`) : etat.planche;
  return capturePlanche(
    browser,
    `offres/planches/${nom}.dc.html`,
    etat.planche_prete,
  );
}

async function ouvrir(page: Page, etat: Etat): Promise<void> {
  // Un état animé par minuterie (l'indice) : l'horloge de la page est arrêtée, le test l'avance lui-même.
  if (etat.horloge) {
    await page.clock.install({ time: new Date(HEURE) });
    await page.clock.pauseAt(new Date(new Date(HEURE).getTime() + 1000));
  } else await page.clock.setFixedTime(new Date(HEURE));
  if (etat.mouvement)
    await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript((indice) => {
    try {
      if (!indice) localStorage.setItem("jobbot-offres-indice", "1");
      else localStorage.removeItem("jobbot-offres-indice");
    } catch {
      // stockage refusé
    }
  }, !!etat.indice);
  await servir(page, etat.donnees);
  await page.goto(etat.chemin ?? "/candidatures/offres");
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator(etat.attendre ?? "[data-test='offres-telephone']")
    .first()
    .waitFor();
  // Le chargement garde une requête ouverte : on n'attend pas le réseau au repos au-delà de quelques secondes.
  await page
    .waitForLoadState("networkidle", { timeout: 5000 })
    .catch(() => undefined);
  if (etat.agir) await etat.agir(page);
  await page.waitForTimeout(etat.pause ?? 150);
}

for (const etat of ETATS) {
  test(`offres téléphone : ${etat.planche}`, async ({
    page,
    browser,
  }, info) => {
    test.skip(
      !info.project.name.startsWith("telephone"),
      "les planches du paquet sont celles du téléphone",
    );
    const sombre = info.project.name.endsWith("sombre");
    const reference = await capturer(browser, etat, sombre);
    const nom = `planches-offres/${etat.planche}.png`;
    const chemin = info.snapshotPath(nom);
    mkdirSync(dirname(chemin), { recursive: true });
    writeFileSync(chemin, reference);
    await ouvrir(page, etat);
    await expect(page).toHaveScreenshot(nom, {
      maxDiffPixelRatio: SEUIL,
      maxDiffPixels: Math.floor(390 * 844 * SEUIL),
      animations: etat.mouvement ? "allow" : "disabled",
    });
  });
}

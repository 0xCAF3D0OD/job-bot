// Bilan au téléphone (planche BilanAccueil) : la dernière feuille, Formations, descend jusqu'au bas de l'écran, sous
// la barre du bas, même sur un écran haut où les feuilles ne remplissent pas la page (22.12 : bande beige dessous).
import { expect, test } from "@playwright/test";

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith("telephone"), "les feuilles sont celles du téléphone"));

test("la feuille Formations touche le bas d'un écran haut", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1100 });
  await page.goto("/bilan");
  await page.waitForLoadState("networkidle");
  const feuille = page.locator(".bilan-sheet-trainings");
  await feuille.waitFor();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const { bas, ecran, hauteur } = await feuille.evaluate((el) => ({
    bas: Math.round(el.getBoundingClientRect().bottom),
    ecran: window.innerHeight,
    hauteur: document.documentElement.scrollHeight,
  }));
  expect(bas).toBe(ecran);
  expect(hauteur).toBe(ecran);
});

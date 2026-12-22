// L'écran de lancement (§53, index.html) s'efface quand la page s'affiche. La page Assistant du téléphone vit hors
// de <main id="contenu">, qui reste vide : sans règle pour elle, le logo jobA1 la couvrait (Kevin, 19.11.2026).
import { expect, test } from "@playwright/test";

test.describe("écran de lancement", () => {
  test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith("telephone"), "la page Assistant est celle du téléphone"));

  test("la page Assistant du téléphone n'est pas cachée par le logo", async ({ page }) => {
    // La démo n'a pas d'IA : on simule sa présence, comme frontend/scripts/regles.py.
    await page.route("**/api/assistant/status", (route) => route.fulfill({ json: { available: true, model: "demo" } }));
    await page.goto("/assistant");
    await expect(page.locator("[data-test=assistant-panel]")).toBeVisible();
    await expect(page.locator("#lancement")).toBeHidden();
  });

  // 22.12 : les règles du panneau de l'ordinateur, chargées après style.css, posaient la page à 1 rem du bord droit,
  // sous la barre du logo, avec coins et ombre. La page couvre tout l'écran, bord à bord.
  test("la page Assistant du téléphone prend toute la largeur", async ({ page }) => {
    await page.route("**/api/assistant/status", (route) => route.fulfill({ json: { available: true, model: "demo" } }));
    await page.goto("/assistant");
    const panneau = page.locator("[data-test=assistant-panel]");
    await expect(panneau).toBeVisible();
    const { gauche, droite, haut, largeur } = await panneau.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { gauche: r.left, droite: r.right, haut: r.top, largeur: document.documentElement.clientWidth };
    });
    expect(gauche).toBe(0);
    expect(droite).toBe(largeur);
    expect(haut).toBe(0);
  });
});

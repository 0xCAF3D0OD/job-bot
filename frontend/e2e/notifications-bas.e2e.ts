// La pile des Notifications du téléphone remplit l'écran, sans plus (22.12) : la dernière feuille, « Choisir tes
// notifications », descend jusqu'au bas de l'écran, sans bande beige dessous, et une pile courte ne défile pas.
// Même chose pour la page d'un groupe (Relances). Pages neuves du 22.12 (FinDePile).
import { expect, test } from "@playwright/test";

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith("telephone"), "la pile est celle du téléphone"));

for (const chemin of ["/notifications", "/notifications/relances"]) {
  test(`${chemin} : la dernière feuille touche le bas de l'écran`, async ({ page }) => {
    await page.goto(chemin);
    await page.waitForLoadState("networkidle");
    const fin = page.locator(".ui-fin-pile").first();
    await fin.waitFor();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const { bas, ecran, page: hauteur } = await fin.evaluate((el) => ({
      bas: Math.round(el.getBoundingClientRect().bottom),
      ecran: window.innerHeight,
      page: document.documentElement.scrollHeight,
    }));
    expect(bas).toBe(ecran);
    expect(hauteur).toBe(ecran);
  });
}

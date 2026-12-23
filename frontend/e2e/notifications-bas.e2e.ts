// Les Notifications du téléphone remplissent l'écran, sans plus (22.12) : la page ne défile pas, seule la liste défile ;
// au bout de la liste, « Choisir tes notifications » touche le bas de l'écran (cartes à entête, 22.12 soir). La page
// d'un groupe (Relances) : la dernière feuille descend jusqu'au bas de l'écran (FinDePile).
import { expect, test } from "@playwright/test";

test.beforeEach(({}, info) => test.skip(!info.project.name.startsWith("telephone"), "la pile est celle du téléphone"));

test("/notifications : la liste défile seule, « Choisir tes notifications » touche le bas", async ({ page }) => {
  await page.goto("/notifications");
  await page.waitForLoadState("networkidle");
  const fin = page.locator(".p-notifs-fin");
  await fin.waitFor();
  await page.locator(".p-notifs-liste").evaluate((el) => el.scrollTo(0, el.scrollHeight));
  const { bas, ecran, page: hauteur } = await fin.evaluate((el) => ({
    bas: Math.round(el.getBoundingClientRect().bottom),
    ecran: window.innerHeight,
    page: document.documentElement.scrollHeight,
  }));
  expect(bas).toBe(ecran);
  expect(hauteur).toBe(ecran);
});

for (const chemin of ["/notifications/relances"]) {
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

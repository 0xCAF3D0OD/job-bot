// Offres vides, état « alertes » (LISEZMOI du paquet du 2.12 mis à jour, point 2) : le titre dit l'heure de la
// prochaine collecte, « Tes offres arrivent demain à 7 h ». Il tient sur une seule ligne, à 390 comme à 1440, même avec
// l'heure la plus longue : « Tes offres arrivent demain à 23 h ».
//
// La liste est vidée par interception de /api/offers (la démo a des offres) et la prochaine collecte posée le lendemain
// à 23 h (heure suisse) dans /api/today. Les recherches suivies sont celles de la démo.
import { expect, test } from "@playwright/test";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

test("le titre « Tes offres arrivent demain à 23 h » tient sur une ligne", async ({ page }) => {
  await page.clock.setFixedTime(new Date(HEURE));
  await page.route(/\/api\/offers(\?|$)/, async (route) => {
    const reponse = await route.fetch();
    const corps = (await reponse.json()) as { items: unknown[]; total: number; counts?: Record<string, number> };
    corps.items = [];
    corps.total = 0;
    for (const cle of Object.keys(corps.counts ?? {})) corps.counts![cle] = 0;
    await route.fulfill({ response: reponse, json: corps });
  });
  await page.route(/\/api\/today(\?|$)/, async (route) => {
    const reponse = await route.fetch();
    const corps = (await reponse.json()) as Record<string, unknown>;
    const demain = new Date(HEURE);
    demain.setUTCDate(demain.getUTCDate() + 1);
    demain.setUTCHours(22, 0, 0, 0); // 23 h en Suisse (heure d'hiver)
    corps.next_collect_at = demain.toISOString();
    await route.fulfill({ response: reponse, json: corps });
  });
  await page.goto("/candidatures/offres");
  const titre = page.locator("[data-test=offers-none-yet] h2");
  await expect(titre).toHaveText("Tes offres arrivent demain à 23 h");
  await page.evaluate(() => document.fonts.ready);
  const { hauteur, ligne, deborde } = await titre.evaluate((el) => ({
    hauteur: el.getBoundingClientRect().height,
    ligne: parseFloat(getComputedStyle(el).lineHeight),
    deborde: el.scrollWidth > el.clientWidth,
  }));
  expect(hauteur).toBeLessThanOrEqual(ligne + 1);
  expect(deborde).toBe(false);
});

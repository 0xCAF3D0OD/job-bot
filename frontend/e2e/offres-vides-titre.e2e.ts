// CandidaturesVideAlertes (paquet du 2.12, version 3 ; réponse de Kevin du 2.12) : le titre dit l'heure de la prochaine
// collecte, sans pastille. Il tient sur une seule ligne, à 390 comme à 1440, pour les trois formes :
// « Tes offres arrivent bientôt » (heure inconnue), « … ce soir à 18 h » (le jour même) et « … demain à 23 h »
// (la plus longue).
//
// La liste est vidée par interception de /api/offers (la démo a des offres) et la prochaine collecte posée dans
// /api/today. Les recherches suivies sont celles de la démo.
import { expect, test } from "@playwright/test";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

function a(jours: number, heureUtc: number): string {
  const d = new Date(HEURE);
  d.setUTCDate(d.getUTCDate() + jours);
  d.setUTCHours(heureUtc, 0, 0, 0);
  return d.toISOString();
}

// Heure d'hiver : UTC + 1 en Suisse.
const CAS: { titre: string; prochaine: string | null }[] = [
  { titre: "Tes offres arrivent bientôt", prochaine: null },
  { titre: "Tes offres arrivent ce soir à 18 h", prochaine: a(0, 17) },
  { titre: "Tes offres arrivent demain à 23 h", prochaine: a(1, 22) },
];

for (const { titre, prochaine } of CAS) {
  test(`le titre « ${titre} » tient sur une ligne`, async ({ page }) => {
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
      corps.next_collect_at = prochaine;
      await route.fulfill({ response: reponse, json: corps });
    });
    await page.goto("/candidatures/offres");
    const h2 = page.locator("[data-test=offers-none-yet] h2");
    await expect(h2).toHaveText(titre);
    await expect(page.locator("[data-test=offers-none-yet] [data-test=empty-pill]")).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    const { hauteur, ligne, deborde } = await h2.evaluate((el) => ({
      hauteur: el.getBoundingClientRect().height,
      ligne: parseFloat(getComputedStyle(el).lineHeight),
      deborde: el.scrollWidth > el.clientWidth,
    }));
    expect(hauteur).toBeLessThanOrEqual(ligne + 1);
    expect(deborde).toBe(false);
  });
}

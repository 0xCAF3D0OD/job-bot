// La fiche d'une offre ne dépasse jamais la largeur de l'écran (22.12) : un titre long sur une ligne, comme ceux de
// « Autres offres chez … » (coupés par « … »), élargissait la colonne de la fiche ; tout ce qui était à droite (« ⋯ »,
// « Compatibilité », les dates, les notes) sortait de l'écran.
//
// Le test pose dans la fiche une ligne de 900 px qui ne se coupe pas, puis vérifie que la fiche et son haut gardent la
// largeur de leur colonne, en 390 et en 1440, clair et sombre.
import { expect, test } from "@playwright/test";

test("une ligne très longue n'élargit pas la fiche d'une offre", async ({ page }) => {
  const reponse = await page.request.get("/api/offers?limit=1");
  const { items } = (await reponse.json()) as { items: { id: number }[] };
  await page.goto(`/candidatures/offres?offre=${items[0].id}`);
  await page.waitForLoadState("networkidle");
  const fiche = page.locator("article.detail-panel").first();
  await fiche.waitFor();
  const largeur = await fiche.evaluate((el) => el.getBoundingClientRect().width);

  const apres = await fiche.evaluate((el) => {
    const ligne = document.createElement("div");
    ligne.style.cssText = "width: 900px; height: 1px; white-space: nowrap";
    (el.lastElementChild ?? el).append(ligne);
    const ecran = document.documentElement.clientWidth;
    const trop = [...el.querySelectorAll(":scope > *, .od-hero, .offer-subhead")]
      .filter((e) => e !== ligne && e.getBoundingClientRect().right > Math.min(ecran, el.getBoundingClientRect().right) + 1)
      .map((e) => `${e.tagName}.${[...e.classList].join(".")}`);
    return { largeur: el.getBoundingClientRect().width, trop };
  });
  expect(apres.largeur).toBe(largeur);
  expect(apres.trop).toEqual([]);
});

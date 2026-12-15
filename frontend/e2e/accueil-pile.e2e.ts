// La pile de l'Accueil du téléphone (Kevin, 14.12) : en bas de page, chaque bloc est collé à sa place, 56 px sous le
// précédent (À faire 0, ORP 56, Top du jour 112, Trier 168, selon les blocs affichés), et le dernier bloc se voit en
// entier. Cas à 2, 3 et 4 blocs, à 390 × 844 et 390 × 667, animations réduites.
//
// Les blocs sont choisis par interception : Top du jour vidé (offres à examiner et en cours vides) pour 2 blocs ;
// liste du tri du jour vide pour 2 et 3 blocs, trois offres à trier pour 4 blocs.
import { expect, test } from "@playwright/test";

const PAS = 56;

for (const blocs of [2, 3, 4]) {
  for (const hauteur of [844, 667]) {
    test(`pile complète en bas de page : ${blocs} blocs, 390 × ${hauteur}`, async ({ page }, info) => {
      test.skip(!info.project.name.startsWith("telephone"), "téléphone seulement");
      await page.setViewportSize({ width: 390, height: hauteur });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.route(/\/api\/offers\?view=(to_review|in_progress)/, async (route) => {
        const reponse = await route.fetch();
        const corps = (await reponse.json()) as { items: unknown[]; total: number };
        if (blocs === 2) {
          corps.items = [];
          corps.total = 0;
        }
        await route.fulfill({ response: reponse, json: corps });
      });
      await page.route(/\/api\/triage(\?|$)/, async (route) => {
        let liste: unknown[] = [];
        if (blocs === 4) {
          const url = new URL("/api/offers?view=to_review&sort=score&limit=3", route.request().url());
          const corps = (await (await page.request.get(url.href)).json()) as { items: object[] };
          liste = corps.items.map((o) => ({ ...o, status: "to_review" }));
        }
        await route.fulfill({ json: { day: "2026-12-14", offers: liste } });
      });
      await page.goto("/aujourdhui");
      const feuilles = page.locator(".home-sheet");
      await expect(feuilles).toHaveCount(blocs);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight));
      await page.waitForTimeout(300);
      const { entete, hauts, hautDernier, basDernier, zoneBas } = await page.evaluate(() => {
        const main = document.querySelector("main")!;
        const liste = [...document.querySelectorAll<HTMLElement>(".home-sheet")];
        const dernier = liste[liste.length - 1]!.getBoundingClientRect();
        return {
          entete: document.querySelector(".topbar")!.getBoundingClientRect().height,
          hauts: liste.map((el) => el.getBoundingClientRect().top),
          hautDernier: dernier.height,
          basDernier: dernier.bottom,
          zoneBas: innerHeight - parseFloat(getComputedStyle(main).paddingBottom),
        };
      });
      // Le dernier bloc en entier : il finit au-dessus de la zone gardée vide pour la barre d'onglets.
      expect(basDernier).toBeLessThanOrEqual(zoneBas + 1);
      // Sous 740 px de haut, un dernier bloc plus haut que la place sous la pile colle une place plus haut, sur le titre
      // du bloc précédent, et se lit en entier (Kevin, 14.12, 13 h 14). Au-dessus de 740 px, chaque titre reste visible.
      const place = zoneBas - entete - (hauts.length - 1) * PAS;
      if (hautDernier > place + 1) {
        expect(hauteur, "au-dessus de 740 px, la pile complète").toBeLessThan(740);
        // Il ne recouvre que le titre du bloc précédent : celui d'avant reste lisible (au moins la moitié de sa bande).
        const rang = hauts.length - 1;
        expect(hauts[rang]!, "dernier bloc, sur le seul titre précédent").toBeGreaterThanOrEqual(entete + (rang - 2) * PAS + PAS / 2);
        return;
      }
      hauts.forEach((haut, rang) => expect(Math.round(haut), `bloc ${rang + 1}`).toBe(Math.round(entete + rang * PAS)));
    });
  }
}

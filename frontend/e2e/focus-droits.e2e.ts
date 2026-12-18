// Focus jamais caché (WCAG 2.4.11, contrôle de conformité du 17.12.2026) : sur le téléphone, Tes droits a un en-tête
// collé en haut et une barre collée en bas (« Pose ta question », ou les actions d'un détail). Au clavier, aucun
// élément qui prend le focus ne doit finir entièrement sous l'une d'elles, en avançant comme en reculant.
import { expect, test } from "@playwright/test";

const PAGES = ["/compte/droits", "/compte/droits/chomage"];

for (const chemin of PAGES) {
  for (const touche of ["Tab", "Shift+Tab"]) {
    test(`${chemin} : focus jamais caché sous une barre (${touche})`, async ({ page }, info) => {
      test.skip(!info.project.name.startsWith("telephone"), "les barres collées sont celles du téléphone");
      await page.goto(chemin);
      await expect(page.locator(".droits-ask-bar, .droits-foot").first()).toBeVisible();
      const caches: string[] = [];
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press(touche);
        // Caché = aucun point de l'élément visible à l'écran n'est au premier plan (une barre, ou autre chose, le couvre).
        const cache = await page.evaluate(() => {
          const el = document.activeElement;
          if (!el || el === document.body) return null;
          const r = el.getBoundingClientRect();
          for (let i = 1; i < 6; i++) {
            for (let j = 1; j < 4; j++) {
              const x = r.left + (r.width * i) / 6;
              const y = r.top + (r.height * j) / 4;
              if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
              const dessus = document.elementFromPoint(x, y);
              if (dessus && (el === dessus || el.contains(dessus))) return null;
            }
          }
          return (el.textContent ?? el.tagName).trim().slice(0, 40);
        });
        if (cache) caches.push(cache);
      }
      expect(caches).toEqual([]);
    });
  }
}

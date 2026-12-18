// Rien ne saute au chargement (règle des blocs de chargement à la taille finale ; contrôle de conformité du
// 17.12.2026) : le décalage cumulé (CLS) reste sous 0,01 sur les écrans où il dépassait, avec la démo telle quelle puis
// avec un serveur lent (600 ms par appel), le temps où le chargement se voit.
import { expect, test, type Page } from "@playwright/test";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";
const ECRANS: [string, "telephone" | "ordinateur"][] = [
  ["/candidatures/rendez-vous-orp", "ordinateur"],
  ["/compte/droits", "ordinateur"],
  ["/candidatures/alertes", "telephone"],
  ["/bilan", "telephone"],
];

async function mesurer(page: Page, chemin: string): Promise<{ cls: number; sources: string[] }> {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number; __sources: string[] };
    w.__cls = 0;
    w.__sources = [];
    new PerformanceObserver((liste) => {
      for (const e of liste.getEntries() as unknown as { value: number; hadRecentInput: boolean; sources?: { node?: Node }[] }[]) {
        if (e.hadRecentInput) continue;
        w.__cls += e.value;
        for (const s of e.sources ?? []) w.__sources.push(s.node instanceof Element ? s.node.className.toString().slice(0, 40) : String(s.node?.nodeName));
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.clock.setFixedTime(new Date(HEURE));
  await page.goto(chemin);
  await page.waitForTimeout(4000);
  return page.evaluate(() => {
    const w = window as unknown as { __cls: number; __sources: string[] };
    return { cls: w.__cls, sources: w.__sources };
  });
}

for (const [chemin, format] of ECRANS) {
  for (const lent of [false, true]) {
    test(`${chemin} : CLS sous 0,01${lent ? " (serveur lent)" : ""}`, async ({ page }, info) => {
      test.skip(!info.project.name.startsWith(format), `écran mesuré sur ${format}`);
      if (lent) {
        await page.route(/:\d+\/api\//, async (route) => {
          await new Promise((fin) => setTimeout(fin, 600));
          await route.continue();
        });
      }
      const { cls, sources } = await mesurer(page, chemin);
      expect(cls, `décalages : ${sources.join(", ")}`).toBeLessThan(0.01);
    });
  }
}

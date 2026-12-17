// États chargement et erreur (audit des espacements, 17.12.2026) : pendant le chargement, les blocs gris
// prennent-ils la place et la taille du contenu final ? En erreur, le message garde-t-il les marges de la page ?
//   node etats.mjs [http://localhost:5200]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5200";
const HERE = process.env.HERE || path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(HERE, "..", "captures", "etats");
fs.mkdirSync(SHOTS, { recursive: true });
const NAV = [["accueil", /^(Accueil|Aujourd’hui)$/, "/aujourdhui"], ["candidatures", "Candidatures", "/candidatures/offres"], ["bilan", "Bilan", "/bilan"], ["compte", "Compte", "/compte"]];
const BLOCKS = `() => { const m = document.querySelector('main'); if (!m) return []; const out = [];
  const walk = (e, d) => { for (const k of e.children) { const s = getComputedStyle(k), r = k.getBoundingClientRect(); if (s.display === 'none' || r.height < 8 || r.width < 40) continue; if (d >= 2 || k.children.length === 0) out.push({ y: Math.round(r.top + scrollY), h: Math.round(r.height), x: Math.round(r.left), w: Math.round(r.width) }); else walk(k, d + 1); } };
  walk(m, 0); return out; }`;
const b = await chromium.launch({ executablePath: process.env.CHROME || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
const res = [];
for (const [dev, vp, mob] of [["390", { width: 390, height: 844 }, true], ["1440", { width: 1440, height: 900 }, false]]) {
  for (const [id, name, url] of NAV) {
    const ctx = await b.newContext({ viewport: vp, isMobile: mob, hasTouch: mob, reducedMotion: "reduce" });
    const p = await ctx.newPage();
    const start = id === "accueil" ? "/compte" : "/aujourdhui";
    await p.goto(BASE + start, { waitUntil: "networkidle" });
    await p.route((u) => u.pathname.startsWith("/api/") && !u.pathname.startsWith("/api/auth"), async (r) => { await new Promise((x) => setTimeout(x, 4000)); r.continue().catch(() => {}); });
    try { await p.getByRole("link", { name: typeof name === "string" ? new RegExp("^" + name + "$") : name }).first().click({ timeout: 3000 }); }
    catch { await ctx.close(); continue; }
    await p.waitForTimeout(800);
    const loading = await p.evaluate(`(${BLOCKS})()`);
    await p.screenshot({ path: path.join(SHOTS, `${id}-chargement-${dev}.jpg`), type: "jpeg", quality: 70 });
    await p.waitForLoadState("networkidle"); await p.waitForTimeout(4500);
    const loaded = await p.evaluate(`(${BLOCKS})()`);
    await p.screenshot({ path: path.join(SHOTS, `${id}-charge-${dev}.jpg`), type: "jpeg", quality: 70 });
    await p.unroute("**");
    res.push({ dev, id, loading: loading.slice(0, 30), loaded: loaded.slice(0, 30) });
    await ctx.close();
  }
}
fs.writeFileSync(path.join(HERE, "..", "resultats", "etats.json"), JSON.stringify(res, null, 1));
await b.close();
console.log(res.map((r) => `${r.dev} ${r.id} : ${r.loading.length} blocs en chargement, ${r.loaded.length} chargés`).join("\n"));

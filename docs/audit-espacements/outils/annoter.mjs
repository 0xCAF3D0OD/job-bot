// Captures annotées des écarts d'espacement : cadre rouge autour des éléments en cause et mesure en px.
//   node annoter.mjs [http://localhost:5200]
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
const BASE = process.argv[2] || "http://localhost:5200";
const HERE = process.env.HERE || path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, "..", "captures", "ecarts");
fs.mkdirSync(OUT, { recursive: true });
const SPACING = `*:not(svg):not(svg *) { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;
// [fichier, adresse, largeur, sélecteur A, texte A, sélecteur B, texte B, mesure (h, v, pad ou rien), feuille 1.4.12]
const ITEMS = JSON.parse(fs.readFileSync(path.join(HERE, "annotations.json"), "utf8"));
const b = await chromium.launch({ executablePath: process.env.CHROME || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
for (const it of ITEMS) {
  const w = +it.size, mob = w < 821;
  const ctx = await b.newContext({ viewport: { width: w, height: mob ? 844 : 900 }, isMobile: mob, hasTouch: mob, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto(BASE + it.route, { waitUntil: "networkidle" }).catch(() => {});
  await p.waitForTimeout(500);
  if (it.spacing) await p.addStyleTag({ content: SPACING });
  const box = await p.evaluate(({ it }) => {
    const pick = (sel, txt) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && (!txt || (e.innerText || e.getAttribute("aria-label") || "").includes(txt)); }).sort((x, y) => { const a = x.getBoundingClientRect(), b = y.getBoundingClientRect(); return a.width * a.height - b.width * b.height; })[0];
    const A = pick(it.a, it.ta); if (!A) return null;
    const B = it.b ? pick(it.b, it.tb) : null;
    A.scrollIntoView({ block: "center" });
    const ra = A.getBoundingClientRect(), rb = B ? B.getBoundingClientRect() : null;
    const draw = (r, color) => { const d = document.createElement("div"); Object.assign(d.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", outline: "2px solid " + color, zIndex: 2147483646, pointerEvents: "none" }); document.body.append(d); };
    draw(ra, "#e00000"); if (rb) draw(rb, "#e00000");
    let text = it.note || "";
    if (rb && it.m === "h") text = (Math.round((Math.max(ra.left, rb.left) - Math.min(ra.right, rb.right)) * 10) / 10) + " px " + text;
    if (rb && it.m === "v") text = (Math.round((Math.max(ra.top, rb.top) - Math.min(ra.bottom, rb.bottom)) * 10) / 10) + " px " + text;
    if (it.m === "pad") { const s = getComputedStyle(A); text = `marges ${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft} ` + text; }
    const u = { l: Math.min(ra.left, rb ? rb.left : 1e9), t: Math.min(ra.top, rb ? rb.top : 1e9), r: Math.max(ra.right, rb ? rb.right : -1), b: Math.max(ra.bottom, rb ? rb.bottom : -1) };
    const tag = document.createElement("div"); tag.textContent = text;
    Object.assign(tag.style, { position: "fixed", left: Math.max(2, Math.min(u.l, innerWidth - 230)) + "px", top: Math.max(2, u.t - 26) + "px", background: "#e00000", color: "#fff", font: "600 13px/1.6 sans-serif", padding: "0 6px", borderRadius: "4px", zIndex: 2147483647, pointerEvents: "none", whiteSpace: "nowrap" });
    document.body.append(tag);
    return { x: Math.max(0, u.l - 40), y: Math.max(0, u.t - 40), w: Math.min(innerWidth, u.r - u.l + 80), h: Math.min(innerHeight, u.b - u.t + 80), text };
  }, { it });
  if (!box) { console.log("introuvable", it.file); await ctx.close(); continue; }
  box.w = Math.min(box.w, w - box.x); box.h = Math.min(box.h, (mob ? 844 : 900) - box.y);
  await p.screenshot({ path: path.join(OUT, it.file + ".jpg"), type: "jpeg", quality: 80, clip: { x: box.x, y: box.y, width: Math.max(box.w, 120), height: Math.max(box.h, 60) } });
  console.log(it.file, "|", box.text);
  await ctx.close();
}
await b.close();

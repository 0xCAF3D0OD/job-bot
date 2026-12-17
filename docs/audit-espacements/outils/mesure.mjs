// Audit des espacements de jobA1 (17.12.2026), démo locale seulement (make demo).
// Mesure, dans la page rendue, les marges intérieures des boîtes, les écarts entre éléments frères,
// la proximité des groupes, l'espace entre cibles, les règles écrites du dépôt, les barres fixes,
// les excès et l'espacement de texte (WCAG 1.4.12). Rien n'est corrigé.
//   node mesure.mjs [http://localhost:5200]   (Playwright du frontend, NODE_PATH=frontend/node_modules)
// Sortie : ../resultats/mesures.json et ../captures/pages/<page>-<largeur>.jpg
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:5200";
const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(HERE, "..", "resultats");
const SHOTS = path.join(HERE, "..", "captures", "pages");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });

export const PAGES = [
  ["accueil", "/aujourdhui"], ["offres", "/candidatures/offres"], ["fiche-offre", "/candidatures/offres/26"],
  ["envoyees", "/candidatures/suivi"], ["detail-envoyee", "/candidatures/suivi?candidature=3"],
  ["rendez-vous", "/candidatures/rendez-vous-orp"], ["trier", "/candidatures/trier"],
  ["preparer", "/candidatures/offres/26/preparer"], ["bilan-orp", "/bilan?vue=orp"], ["bilan-accueil", "/bilan"],
  ["bilan-resultats", "/bilan/resultats"], ["bilan-formations", "/bilan/formations"], ["remettre-orp", "/bilan/remettre/2026-11"],
  ["compte", "/compte"], ["droits", "/compte/droits"], ["reglages-notifications", "/reglages?rubrique=notifications"],
  ["reglages-affichage", "/reglages?rubrique=affichage"], ["reglages-donnees", "/reglages?rubrique=donnees"],
  ["profil", "/profil"], ["profil-parcours", "/profil?onglet=parcours"], ["profil-coordonnees", "/profil?onglet=coordonnees"],
  ["notifications", "/notifications"], ["alertes", "/candidatures/alertes"], ["alertes-recues", "/candidatures/alertes/recues"],
  ["bienvenue", "/bienvenue"], ["la-plateforme", "/la-plateforme"], ["tes-donnees", "/tes-donnees"],
  ["accessibilite", "/accessibilite"], ["conditions", "/conditions"], ["a-propos", "/a-propos"],
  ["page-introuvable", "/page-qui-n-existe-pas"], ["diagnostic", "/reglages/diagnostic"], ["extension-relier", "/extension/relier"],
];
const SIZES = [
  { id: "390", width: 390, height: 844, mobile: true },
  { id: "320", width: 320, height: 844, mobile: true },
  { id: "1440", width: 1440, height: 900, mobile: false },
];

// Tout se mesure dans la page. Les positions sont celles du document (défilement ajouté).
const MEASURE = `(phone) => {
  const sx = scrollX, sy = scrollY, W = document.documentElement.clientWidth;
  const R = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height, r: r.right + sx, b: r.bottom + sy }; };
  const vis = (e) => { if (!(e instanceof Element)) return false; const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const cls = (e) => { const c = [...e.classList].filter(c => !/^(is-|has-|v-|router-|active)/.test(c)); return (e.tagName.toLowerCase() + (c.length ? '.' + c.slice(0, 2).join('.') : '')); };
  const label = (e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 50);
  const px = (v) => Math.round(parseFloat(v) * 10) / 10;
  const ON = (v) => Math.abs(v - Math.round(v / 4) * 4) < 0.6;
  const TOK = [0, 4, 8, 12, 16, 20, 24, 32, 48];
  const out = { boites: [], ecarts: [], proximite: [], cibles: [], regles: [], chevauche: [], fixe: [], exces: [], gouttiere: null };
  const root = document.querySelector('main') || document.body;
  const scope = [...document.querySelectorAll('main, [role=dialog], aside, nav, header, footer')].filter(vis);
  const all = [...new Set(scope.flatMap(s => [s, ...s.querySelectorAll('*')]))].filter(vis);
  const bgOf = (e) => { for (let p = e; p; p = p.parentElement) { const b = getComputedStyle(p).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; } return 'rgb(255,255,255)'; };
  // 1. Boîtes : carte, ligne, panneau, encadré, feuille (fond propre, bord ou ombre ; pas un bouton ni un champ)
  const isBox = (e) => {
    if (e.matches('input, select, textarea, svg, svg *, img, label, main, nav, header, footer, html, body')) return false;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (r.width < 120 || r.height < 40) return false;
    if (e.matches('button, a, [role=button]') && (r.height < 52 || r.width < 200)) return false;
    const own = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && e.parentElement && s.backgroundColor !== bgOf(e.parentElement);
    const border = ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) >= 1 && s['border' + k + 'Style'] !== 'none').length >= 3;
    const shadow = s.boxShadow && s.boxShadow !== 'none';
    return (own || border || shadow) && parseFloat(s.borderTopLeftRadius) >= 6;
  };
  const boxes0 = all.filter(isBox);
  const rows = all.filter(e => e.matches('a, button, li, [role=button], [role=listitem]') && !boxes0.includes(e) && boxes0.some(b => b.contains(e)) && (() => { const r = e.getBoundingClientRect(); return r.width >= 200 && r.height >= 44; })());
  const boxes = [...boxes0, ...rows];
  const contentRects = (e) => {
    const rs = [];
    const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) { if (!n.textContent.trim() || !vis(n.parentElement)) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 0.5) rs.push({ x: r.left + sx, y: r.top + sy, r: r.right + sx, b: r.bottom + sy }); }
    for (const g of e.querySelectorAll('svg, img, input, select, textarea, [role=progressbar], canvas')) if (vis(g) && !g.closest('svg svg')) { const r = R(g); rs.push({ x: r.x, y: r.y, r: r.r, b: r.b }); }
    return rs;
  };
  for (const e of boxes) {
    const r = R(e), s = getComputedStyle(e), cr = contentRects(e);
    if (!cr.length) continue;
    const bt = parseFloat(s.borderTopWidth), bl = parseFloat(s.borderLeftWidth), br = parseFloat(s.borderRightWidth), bb = parseFloat(s.borderBottomWidth);
    const rendu = { haut: Math.min(...cr.map(c => c.y)) - r.y - bt, bas: r.b - bb - Math.max(...cr.map(c => c.b)), gauche: Math.min(...cr.map(c => c.x)) - r.x - bl, droite: r.r - br - Math.max(...cr.map(c => c.r)) };
    for (const k in rendu) rendu[k] = Math.round(rendu[k] * 10) / 10;
    const css = { haut: px(s.paddingTop), droite: px(s.paddingRight), bas: px(s.paddingBottom), gauche: px(s.paddingLeft) };
    const used = cr.reduce((a, c) => a + 0, 0);
    const contentH = Math.max(...cr.map(c => c.b)) - Math.min(...cr.map(c => c.y));
    out.boites.push({ c: cls(e), ligne: rows.includes(e), t: label(e).slice(0, 40), rect: r, rendu, css, vide: r.h > 120 ? Math.round((1 - contentH / r.h) * 100) : 0 });
  }
  // 2. Écarts entre frères empilés (et proximité titre / contenu)
  for (const p of all) {
    const kids = [...p.children].filter(vis).filter(k => getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).position !== 'fixed');
    if (kids.length < 2) continue;
    const rs = kids.map(R);
    const stacked = rs.every((r, i) => i === 0 || r.y >= rs[i - 1].b - 1);
    const row = !stacked && rs.every((r, i) => i === 0 || r.x >= rs[i - 1].r - 1) && rs.every(r => r.y < rs[0].b && r.b > rs[0].y);
    if (!stacked && !row) continue;
    const gaps = rs.slice(1).map((r, i) => Math.round((stacked ? r.y - rs[i].b : r.x - rs[i].r) * 10) / 10);
    const inBox = boxes.some(b => b === p || b.contains(p));
    out.ecarts.push({ c: cls(p), sens: stacked ? 'v' : 'h', gaps, enfants: kids.map(cls).slice(0, 8), rect: R(p), inBox, gap: px(getComputedStyle(p).rowGap || 0), cgap: px(getComputedStyle(p).columnGap || 0) });
  }
  // Proximité : un titre ou un libellé est plus près de ce qu'il annonce que de ce qui le précède
  const prevB = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) { let q = p.previousElementSibling; while (q && (!vis(q) || ['absolute', 'fixed'].includes(getComputedStyle(q).position))) q = q.previousElementSibling; if (q) return R(q).b; } return null; };
  const nextT = (e) => { for (let p = e; p && p !== document.body; p = p.parentElement) { let q = p.nextElementSibling; while (q && (!vis(q) || ['absolute', 'fixed'].includes(getComputedStyle(q).position))) q = q.nextElementSibling; if (q) return R(q).y; } return null; };
  for (const h of all.filter(e => e.matches('h1, h2, h3, h4, legend, label, [class*=title], [class*=titre], [class*=kicker], [class*=section-label]') && !e.matches('button, a, input') && !e.closest('button, a, [role=button], nav') && (e.innerText || '').trim())) {
    const r = R(h), a = nextT(h), b = prevB(h);
    if (a === null || b === null) continue;
    const after = a - r.b, before = r.y - b;
    if (after < 0 || before < 0 || after > 80) continue;
    if (after >= before) out.proximite.push({ c: cls(h), t: label(h), avant: Math.round(before * 10) / 10, apres: Math.round(after * 10) / 10, rect: r });
  }
  // 3. Cibles : 2.5.8 et espace entre cibles voisines
  const T = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role=button], [role=tab], [role=switch], [role=checkbox], [role=radio], [role=menuitem]')].filter(vis)
    .filter(e => !(e.tagName === 'A' && e.closest('p') && e.closest('p').innerText.trim().length > e.innerText.trim().length + 3));
  const tr = T.map(e => ({ e, r: R(e) }));
  const dist = (a, b) => { const dx = Math.max(0, a.x - b.r, b.x - a.r), dy = Math.max(0, a.y - b.b, b.y - a.b); return Math.hypot(dx, dy); };
  for (let i = 0; i < tr.length; i++) for (let j = i + 1; j < tr.length; j++) {
    const a = tr[i], b = tr[j];
    if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
    const fixedIn = (x) => { for (let p = x; p; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === 'fixed' || ps === 'sticky') return true; } return false; };
    if (fixedIn(a.e) !== fixedIn(b.e)) continue;
    const d = dist(a.r, b.r);
    const listPair = a.r.w > 250 && b.r.w > 250 && Math.abs(a.r.x - b.r.x) < 2 && Math.abs(a.r.w - b.r.w) < 2;
    if (d > 24) continue;
    const small = (x) => x.r.w < 24 || x.r.h < 24;
    if (small(a) || small(b)) {
      const s = small(a) ? a : b, o = s === a ? b : a;
      const cx = s.r.x + s.r.w / 2, cy = s.r.y + s.r.h / 2;
      const dx = Math.max(0, o.r.x - cx, cx - o.r.r), dy = Math.max(0, o.r.y - cy, cy - o.r.b);
      const oc = small(o) ? Math.hypot(cx - (o.r.x + o.r.w / 2), cy - (o.r.y + o.r.h / 2)) : 99;
      if (Math.hypot(dx, dy) < 12 || oc < 24) out.cibles.push({ type: '2.5.8', a: cls(s.e) + ' « ' + label(s.e) + ' »', b: cls(o.e) + ' « ' + label(o.e) + ' »', d: Math.round(d * 10) / 10, taille: Math.round(s.r.w) + '×' + Math.round(s.r.h), rect: s.r });
    }
    if (phone && !listPair && d < 8 && d >= 0 && a.r.h >= 40 && b.r.h >= 40 && !a.e.closest('[role=tablist], [role=radiogroup], nav') ) out.cibles.push({ type: 'M3 8 dp', a: cls(a.e) + ' « ' + label(a.e) + ' »', b: cls(b.e) + ' « ' + label(b.e) + ' »', d: Math.round(d * 10) / 10, rect: a.r });
    // Règles écrites : deux pilules voisines 12 px, une pilule et un lien texte 24 px (design/regles §4 et §7)
    const sameRow = Math.abs((a.r.y + a.r.h / 2) - (b.r.y + b.r.h / 2)) < 4;
    if (!sameRow) continue;
    const pill = (x) => { const s = getComputedStyle(x.e); return x.e.matches('button, a') && parseFloat(s.borderTopLeftRadius) >= x.r.h / 2 - 1 && x.r.h >= 40 && (s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) >= 1); };
    const link = (x) => { const s = getComputedStyle(x.e); return x.e.matches('a, button') && s.backgroundColor === 'rgba(0, 0, 0, 0)' && parseFloat(s.borderTopWidth) < 1 && (x.e.innerText || '').trim().length > 2; };
    const gx = Math.round((Math.max(a.r.x, b.r.x) - Math.min(a.r.r, b.r.r)) * 10) / 10;
    if (pill(a) && pill(b) && !a.e.closest('[role=tablist], [role=radiogroup], [role=group]') && Math.abs(gx - 12) > 0.6) out.regles.push({ regle: 'deux-boutons-12', a: label(a.e), b: label(b.e), mesure: gx, attendu: 12, rect: a.r });
    if ((pill(a) && link(b)) || (pill(b) && link(a))) if (Math.abs(gx - 24) > 0.6 && gx < 60) out.regles.push({ regle: 'bouton-lien-24', a: label(a.e), b: label(b.e), mesure: gx, attendu: 24, rect: a.r });
  }
  // 4. Gouttière du téléphone : bord gauche des boîtes posées dans la page
  if (phone) { const cr = contentRects(root).filter(c => c.r - c.x < W - 2); out.gouttiere = cr.length ? { gauche: Math.round(Math.min(...cr.map(c => c.x))), droite: Math.round(W - Math.max(...cr.map(c => c.r))) } : null; }
  if (false) { const ls = boxes.filter(b => b.closest('main') && !boxes.some(o => o !== b && o.contains(b))).map(b => Math.round(R(b).x)); out.gouttiere = ls.length ? { gauche: [...new Set(ls)].sort((a, b) => a - b), droite: [...new Set(boxes.filter(b => b.closest('main') && !boxes.some(o => o !== b && o.contains(b))).map(b => Math.round(W - R(b).r)))] } : null; }
  // 5. Textes qui se chevauchent (éléments distincts)
  const texts = []; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) { if (!n.textContent.trim() || !vis(n.parentElement) || n.parentElement.closest('[aria-hidden=true], .sr-only, .visually-hidden')) continue; const rg = document.createRange(); rg.selectNodeContents(n); let r = rg.getBoundingClientRect(); let L = r.left, Rt = r.right, Tp = r.top, Bt = r.bottom;
    for (let p = n.parentElement, k = 0; p && k < 4; p = p.parentElement, k++) { const ps = getComputedStyle(p); if (/hidden|clip/.test(ps.overflow + ps.overflowX)) { const q = p.getBoundingClientRect(); L = Math.max(L, q.left); Rt = Math.min(Rt, q.right); Tp = Math.max(Tp, q.top); Bt = Math.min(Bt, q.bottom); } }
    if (Rt - L > 1 && Bt - Tp > 1) texts.push({ el: n.parentElement, t: n.textContent.trim().slice(0, 30), r: { x: L + sx, y: Tp + sy, r: Rt + sx, b: Bt + sy } }); }
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const ox = Math.min(a.r.r, b.r.r) - Math.max(a.r.x, b.r.x), oy = Math.min(a.r.b, b.r.b) - Math.max(a.r.y, b.r.y);
    if (ox > 2 && oy > 3) out.chevauche.push({ a: a.t, b: b.t, rect: { x: Math.min(a.r.x, b.r.x), y: Math.min(a.r.y, b.r.y), w: Math.max(a.r.r, b.r.r) - Math.min(a.r.x, b.r.x), h: Math.max(a.r.b, b.r.b) - Math.min(a.r.y, b.r.y) } });
    if (out.chevauche.length > 20) break;
  }
  return out;
}`;

// Barres fixes en bas : le dernier contenu reste au-dessus avec 16 px au moins (3.j)
const FIXED = `() => {
  window.scrollTo(0, document.documentElement.scrollHeight);
  const vis = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1; };
  const H = innerHeight;
  const bars = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); if (!(s.position === 'fixed' || s.position === 'sticky') || !vis(e)) return false; const r = e.getBoundingClientRect(); return r.bottom >= H - 2 && r.top > H * 0.5 && r.width > innerWidth * 0.5; });
  if (!bars.length) return null;
  const top = Math.min(...bars.map(b => b.getBoundingClientRect().top));
  const main = document.querySelector('main'); if (!main) return null;
  let last = null, lb = -1;
  for (const e of main.querySelectorAll('*')) { if (!vis(e) || bars.some(b => b.contains(e) || e.contains(b))) continue; if (getComputedStyle(e).position === 'fixed') continue; if (!(e.innerText || '').trim() && !e.matches('svg,img,button,a,input')) continue; const r = e.getBoundingClientRect(); if (r.bottom > lb && e.children.length === 0) { lb = r.bottom; last = e; } }
  if (!last) return null;
  return { barre: bars.map(b => (b.className && String(b.className).split(' ')[0]) || b.tagName).join(', '), hautBarre: Math.round(top), basContenu: Math.round(lb), marge: Math.round(top - lb), dernier: (last.innerText || last.getAttribute('aria-label') || last.tagName).trim().slice(0, 40) };
}`;

// Espacement de texte WCAG 1.4.12 : texte coupé ou chevauché une fois les 4 valeurs appliquées (3.i)
const SPACING_CSS = `*:not(svg):not(svg *) { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;
const CLIPPED = `() => {
  const out = [];
  for (const e of document.querySelectorAll('main *, [role=dialog] *, nav *')) {
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
    if (!(e.innerText || '').trim()) continue;
    const clips = /hidden|clip/.test(s.overflow + s.overflowX + s.overflowY);
    const fixedH = s.height !== 'auto' && /px/.test(s.height) && !/auto/.test(s.minHeight + '');
    const ell = s.textOverflow === 'ellipsis' || s.webkitLineClamp !== 'none';
    const over = e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2;
    if (clips && over && e.children.length < 6) out.push({ t: e.innerText.trim().replace(/\\s+/g, ' ').slice(0, 50), cls: e.tagName.toLowerCase() + '.' + String(e.className).split(' ')[0], points: ell, rect: (() => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })() });
  }
  return out.slice(0, 40);
}`;

const browser = await chromium.launch({ executablePath: process.env.CHROME || "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome" });
const results = [];
for (const size of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.mobile, hasTouch: size.mobile, reducedMotion: "reduce", colorScheme: "light", locale: "fr-CH" });
  const page = await ctx.newPage();
  for (const [id, route] of PAGES) {
    await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(500);
    const m = await page.evaluate(`(${MEASURE})(${size.mobile})`).catch((e) => ({ erreur: String(e).slice(0, 200) }));
    if (size.id !== "320") await page.screenshot({ path: path.join(SHOTS, `${id}-${size.id}.jpg`), fullPage: true, type: "jpeg", quality: 70 });
    let fixe = null, coupe = [];
    if (size.id !== "320") {
      fixe = await page.evaluate(`(${FIXED})()`).catch(() => null);
      await page.evaluate(() => window.scrollTo(0, 0));
      const tag = await page.addStyleTag({ content: SPACING_CSS });
      await page.waitForTimeout(150);
      coupe = await page.evaluate(`(${CLIPPED})()`).catch(() => []);
      await tag.evaluate((t) => t.remove());
    }
    results.push({ id, route, url: page.url().replace(BASE, ""), size: size.id, m, fixe, coupe });
    process.stdout.write(`${size.id} ${id}\n`);
  }
  await ctx.close();
}
// Sombre : mêmes espaces qu'en clair (390 et 1440, marges des boîtes seulement)
for (const size of SIZES.filter((s) => s.id !== "320")) {
  const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, isMobile: size.mobile, hasTouch: size.mobile, reducedMotion: "reduce", colorScheme: "dark", locale: "fr-CH" });
  const page = await ctx.newPage();
  for (const [id, route] of PAGES) {
    await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(400);
    const m = await page.evaluate(`(${MEASURE})(${size.mobile})`).catch(() => null);
    results.push({ id, route, size: size.id, sombre: true, boites: m ? m.boites.map((b) => [b.c, b.css, Math.round(b.rect.h)]) : [] });
  }
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(OUT, "mesures.json"), JSON.stringify(results));
console.log(results.length, "mesures");

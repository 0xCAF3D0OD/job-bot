import type { Offer } from "../../api/client";

// Les passages de l'annonce qui correspondent au profil (lot du 11 novembre au soir, PR 45 et 47) : une seule
// source pour le tri et pour le détail d'une offre. Ce sont les citations données par l'IA avec la note
// (score-v8), dont le serveur n'a gardé que celles retrouvées dans l'annonce, écrites comme dans l'annonce
// (`passages`). Une note plus ancienne n'en a pas : ni surlignage ni légende.
interface Segment {
  text: string;
  mark: boolean;
}

type Texted = Pick<Offer, "passages">;

export function offerText(offer: Pick<Offer, "description" | "snippet">): string {
  return (offer.description || offer.snippet || "").replace(/\s+/g, " ").trim();
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Le texte affiché a ses espaces réduites à une seule : un passage se retrouve quels que soient ses espaces
// (insécables, retours à la ligne), sa casse et ses apostrophes (droite ou courbe), comme sur le serveur.
function finder(passages: string[]): RegExp | null {
  const parts = passages
    .map((p) => p.trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map((p) => escape(p).replace(/\s+/g, "\\s+").replace(/['’‘ʼ]/g, "['’‘ʼ]"));
  return parts.length ? new RegExp(parts.join("|"), "giu") : null;
}

/** Les passages retrouvés dans l'annonce, tels que le serveur les a vérifiés. */
export function matchedPassages(offer: Texted): string[] {
  return offer.passages ?? [];
}

/** Le texte découpé en morceaux, les passages retrouvés marqués. */
export function markSegments(text: string, passages: string[]): Segment[] {
  const re = finder(passages);
  if (!re) return text ? [{ text, mark: false }] : [];
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), mark: false });
    out.push({ text: m[0], mark: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), mark: false });
  return out;
}

interface Excerpt {
  segments: Segment[];
  // Le texte ne tient pas en entier : « Lire toute l’annonce ».
  built: boolean;
  // Le nombre de passages surlignés dans l'extrait, pour la légende.
  count: number;
}

const GAP = " (…) ";
const AROUND = 22;
const HEAD = 400;

function wordStart(text: string, at: number): number {
  let i = Math.max(0, at);
  while (i > 0 && !/\s/.test(text[i - 1]!)) i--;
  return i;
}
function wordEnd(text: string, at: number): number {
  let i = Math.min(text.length, at);
  while (i < text.length && !/\s/.test(text[i]!)) i++;
  return i;
}

/**
 * L'extrait du tri. Un texte court passe en entier. Un texte long est construit, pas tronqué : les fragments
 * autour des passages retrouvés, reliés par « (…) ». Un fragment qui ne tient pas est retiré en entier : jamais
 * un passage surligné coupé.
 */
export function buildExcerpt(text: string, passages: string[], max = 135): Excerpt {
  const whole = markSegments(text, passages);
  if (text.length <= max) return { segments: whole, built: false, count: whole.filter((s) => s.mark).length };
  const re = finder(passages);
  const hits = re ? [...text.matchAll(re)] : [];
  // Sans passage retrouvé : le début de l'annonce, que la page coupe à 4 lignes (téléphone) ou 5 (ordinateur).
  if (!hits.length) return { segments: [{ text: text.slice(0, wordStart(text, HEAD)).trimEnd(), mark: false }], built: true, count: 0 };
  // Une fenêtre par première occurrence de chaque passage, élargie aux mots voisins ; les fenêtres qui se
  // touchent fusionnent.
  const first = new Map<string, RegExpMatchArray>();
  for (const m of hits) if (!first.has(m[0].toLowerCase())) first.set(m[0].toLowerCase(), m);
  const windows: [number, number][] = [];
  for (const m of [...first.values()].sort((a, b) => a.index! - b.index!)) {
    const start = wordStart(text, m.index! - AROUND);
    const end = wordEnd(text, m.index! + m[0].length + AROUND);
    const previous = windows.at(-1);
    if (previous && start <= previous[1] + GAP.length) previous[1] = Math.max(previous[1], end);
    else windows.push([start, end]);
  }
  const kept: [number, number][] = [];
  let length = 0;
  for (const w of windows) {
    const cost = w[1] - w[0] + GAP.length;
    if (length + cost > max && kept.length) break;
    kept.push(w);
    length += cost;
  }
  const segments: Segment[] = [];
  kept.forEach(([start, end], i) => {
    const lead = i === 0 ? (start > 0 ? "(…) " : "") : GAP;
    if (lead) segments.push({ text: lead, mark: false });
    segments.push(...markSegments(text.slice(start, end), passages));
  });
  if (kept.at(-1)![1] < text.length) segments.push({ text: " (…)", mark: false });
  return { segments, built: true, count: segments.filter((s) => s.mark).length };
}

// Les points d'une offre à trier (carte du téléphone, éventail) : au plus trois, d'abord ce qui est retrouvé dans le
// profil, puis au plus un point à vérifier. Chacun garde sa forme courte (`short`, score-v9) pour l'éventail.
export function triagePoints(
  offer: Pick<Offer, "strengths" | "gaps">,
): { text: string; short?: string | null; ok: boolean }[] {
  const check = offer.gaps?.[0];
  const found = (offer.strengths ?? []).slice(0, check ? 2 : 3).map((s) => ({ ...s, ok: true }));
  return check ? [...found, { ...check, ok: false }] : found;
}

// La citation de Trier sur téléphone (Kevin 14.12, planche TrierOffresV2) : la phrase de l'annonce qui contient le plus
// de compétences du profil (les mots clés demandés que le profil couvre), 200 caractères au plus, ces mots surlignés.
// Aucune phrase qui en contient : pas de citation (jamais le début de l'annonce).
const QUOTE_MAX = 200;

function skillFinder(skills: string[]): RegExp | null {
  const parts = [...new Set(skills.map((s) => s.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length)
    .map((s) => escape(s).replace(/\s+/g, "\\s+"));
  return parts.length ? new RegExp(`(?<![\\p{L}\\p{N}])(?:${parts.join("|")})(?![\\p{L}\\p{N}])`, "giu") : null;
}

function segmentsBy(text: string, re: RegExp): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), mark: false });
    out.push({ text: m[0], mark: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), mark: false });
  return out;
}

/** Les phrases d'une annonce : coupées après « . ! ? ; », aux retours à la ligne et aux puces. */
function sentences(raw: string): string[] {
  return raw
    .split(/(?<=[.!?;])\s+|\s*[\n\r•▪◦]+\s*/u)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 1);
}

export function skillQuote(
  offer: Pick<Offer, "description" | "snippet" | "keywords_asks">,
  max = QUOTE_MAX,
): Excerpt | null {
  const re = skillFinder((offer.keywords_asks ?? []).filter((k) => k.covered).map((k) => k.text));
  if (!re) return null;
  let best: { text: string; count: number } | null = null;
  for (const text of sentences(offer.description || offer.snippet || "")) {
    const count = new Set([...text.matchAll(re)].map((m) => m[0].toLowerCase())).size;
    if (count && (!best || count > best.count)) best = { text, count };
  }
  if (!best) return null;
  let text = best.text;
  let built = false;
  if (text.length > max) {
    // Trop longue : la fenêtre qui part un peu avant la première compétence, coupée entre deux mots.
    const first = text.search(re);
    const start = wordStart(text, Math.min(first - AROUND, text.length - max));
    let end = start + max - 8;
    while (end > start && !/\s/.test(text[end]!)) end--;
    text = `${start > 0 ? "(…) " : ""}${text.slice(start, end).trim()} (…)`;
    built = true;
  }
  const segments = segmentsBy(text, re);
  return { segments, built, count: new Set(segments.filter((s) => s.mark).map((s) => s.text.toLowerCase())).size };
}

/** Une raison sur une ligne (Kevin 14.12) : 40 caractères au plus, coupée entre deux mots avec « … » en dernier recours. */
export function oneLine(text: string, max = 40): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  let end = max - 1;
  while (end > 0 && clean[end] !== " ") end--;
  return `${clean.slice(0, end || max - 1).replace(/[\s,;:.–-]+$/u, "")}…`;
}

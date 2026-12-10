import { SIGLES } from "./sigles";

// Le nom d'une entreprise tel qu'on l'affiche (Kevin, 9.12.2026) : affichage seul, la donnée enregistrée ne change pas.
// - un nom qui a déjà des minuscules ne change pas (« kDrive », « Coop ») ;
// - un nom tout en capitales prend une majuscule au début de chaque mot (« COOP » → « Coop ») ;
// - un sigle de ./sigles.ts reste en capitales (UBS, EPFL…) ;
// - les formes juridiques gardent leur écriture (SA, AG, Sàrl, Sagl, GmbH, SNC, Ltd, Inc, & Cie) ;
// - les petits mots à l'intérieur du nom restent en minuscules (de, du, des, la, le, les, et, à, d', l') ;
// - majuscule après un trait d'union (« SAINT-GOBAIN » → « Saint-Gobain ») ;
// - élision en tête « L'ORÉAL » → « L'Oréal », à l'intérieur « CAFÉ D'ORIENT » → « Café d'Orient » ;
// - un mot avec un chiffre reste tel quel (« 3M »).
// Court à dessein : il est dans le code commun de toutes les pages (limites de poids).

const LOCALE = "fr-CH";
const lower = (text: string): string => text.toLocaleLowerCase(LOCALE);
// Les sigles et les formes juridiques, par leur écriture en minuscules.
const KEEP = new Map(`${SIGLES} SA AG Sàrl Sagl GmbH SNC Ltd Inc Cie SE LLC KG`.split(" ").map((word) => [lower(word), word]));
KEEP.set("sarl", "Sàrl");
const SMALL = /^(de|du|des|la|le|les|et|à)$/;

function part(text: string, inside: boolean): string {
  const key = lower(text);
  const kept = KEEP.get(key);
  if (kept) return kept;
  if (!/\p{L}/u.test(text) || /\p{N}/u.test(text)) return text;
  // « d' » et « l' », avec l'apostrophe droite ou typographique.
  const [, letter, mark, rest] = /^([dl])(['’])(.+)$/iu.exec(text) ?? [];
  if (letter && mark && rest) return (inside ? lower(letter) : letter.toUpperCase()) + mark + part(rest, false);
  return inside && SMALL.test(key) ? key : key.charAt(0).toLocaleUpperCase(LOCALE) + key.slice(1);
}

export function companyName(name: string): string;
export function companyName(name: string | null | undefined): string | null;
export function companyName(name: string | null | undefined): string | null {
  if (!name || name !== name.toLocaleUpperCase(LOCALE)) return name ?? null;
  let inside = false;
  return name.replace(/[^\s()/,]+/gu, (word) => {
    const out = KEEP.get(lower(word)) ?? word.split("-").map((piece, index) => piece && part(piece, inside && !index)).join("-");
    inside ||= /\p{L}/u.test(word);
    return out;
  });
}

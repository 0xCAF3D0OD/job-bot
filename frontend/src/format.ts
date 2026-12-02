import type { Offer, ParseStatus } from "./api/client";
import { dateInList, dateInSentence, dateWithTime } from "./dates";
import { dateFormat, formatLocale } from "./lang";

export const SITE_NAMES: Record<string, string> = {
  jobup: "jobup",
  indeed: "Indeed",
  jobroom: "Job-Room",
  jobsch: "jobs.ch",
  linkedin: "LinkedIn",
  // Le code de Gmail qui confirme un transfert vers l'adresse jobA1 (docs/116 §1).
  gmail: "Gmail",
  // Offre ajoutée par toi (docs/111) : son lien mène à l'annonce elle-même.
  manual: "l’annonce",
  // Trouvée par la recherche web des premières offres (docs/104) : un intitulé et un lien.
  web: "le web",
  unknown: "inconnu",
};

// Nom affiché d'un site ; un site ajouté dans les Réglages garde son identifiant.
export const sourceLabel: Record<string, string> = new Proxy(SITE_NAMES, {
  get: (names, slug: string) => names[slug] ?? slug,
});

export const parseStatusLabel: Record<ParseStatus, string> = {
  parsed: "analysé",
  empty: "sans offre",
  unrecognized: "non reconnu",
  failed: "erreur d’analyse",
};

export function rateText(min: number | null, max: number | null): string {
  if (min === null || max === null) return "";
  return min === max ? `${min} %` : `${min}–${max} %`;
}

// Jours de la liste des offres (docs/73 §3), à l'heure suisse.
const ZURICH = "Europe/Zurich";
export function dayKey(iso: string): string {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: ZURICH });
}
export function daysBefore(iso: string, now: Date = new Date()): number {
  return Math.round((Date.parse(dayKey(now.toISOString())) - Date.parse(dayKey(iso))) / 86_400_000);
}
/** Ligne d'un jour : « Aujourd'hui », « Hier », « Jeudi 15 octobre » (avec l'année si autre). */
export function dayName(iso: string, now: Date = new Date()): string {
  const before = daysBefore(iso, now);
  if (before === 0) return "Aujourd’hui";
  if (before === 1) return "Hier";
  const sameYear = dayKey(iso).slice(0, 4) === dayKey(now.toISOString()).slice(0, 4);
  const text = new Date(iso).toLocaleDateString(formatLocale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: ZURICH,
  });
  // « mercredi, 31 décembre 2025 » : sans la virgule qu'ajoute l'année.
  const clean = text.replace(/,/g, "");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}
/** Le jour en bref, dans une offre : « aujourd'hui », « hier », « 15 oct. » (dates.ts, §5). */
export function dayShort(iso: string, now: Date = new Date()): string {
  return dateInList(iso, now);
}
/** Le jour en bref après un mot, sur une ligne de liste : « le 22 oct. », « aujourd'hui », « hier »
 *  (« Reçue le 22 oct. », « envoyée hier »). */
export function onDay(value: string | Date, now: Date = new Date()): string {
  const day = dateInList(value, now);
  return /^\d/.test(day) ? `le ${day}` : day;
}
/** Le même avec l'heure, quand elle compte : « le 22 oct. à 8 h », « aujourd'hui à 14 h ». */
export function onDayAt(value: string | Date, now: Date = new Date()): string {
  const day = dateWithTime(value, now);
  return /^\d/.test(day) ? `le ${day}` : day;
}
/** Une échéance dans une phrase : « jusqu'au 12 octobre » (dates.ts, §5). */
export function untilDay(value: string | Date, now: Date = new Date()): string {
  return `jusqu’${dateInSentence(value, now).replace(/^le /, "au ")}`;
}

/** Couleur stable (0 à 3) pour la pastille d'une entreprise. */
// Les initiales d'une entreprise sur téléphone (maquette Candidatures) : deux lettres, celles des deux
// premiers mots sans la forme juridique (« Léman Data SA » → « LD »), ou les deux premières d'un seul
// mot (« Alpstack » → « AL »).
const LEGAL_FORMS = new Set(["sa", "sàrl", "sarl", "ag", "gmbh", "sas", "ltd", "inc", "&", "-", "·"]);
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter((w) => w && !LEGAL_FORMS.has(w.toLowerCase()));
  const letters = (words.length > 1 ? words.slice(0, 2).map((w) => w.charAt(0)) : [...(words[0] ?? "")].slice(0, 2)).join("");
  return letters.toUpperCase() || "?";
}

export function colorIndex(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  // Trois couleurs d'initiale : l'accent, la menthe, le ciel (jamais l'orange, docs/135).
  return hash % 3;
}

/** Ton du carré d'initiales des Candidatures sur ordinateur (planches CandidaturesOrdinateur* du 13.11.2026) : cinq
 * tons, blanc à lettres rouges, blanc à lettres bleues, encre, bleu foncé, pêche. Même nom, même ton partout. */
export function logoTone(name: string): number {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 5;
}

/** L'échelle unique de la note (décision de Kevin du 17.11, LISEZMOI §65) : 85 Très proche, 75 Proche (vert), 50 À
 *  creuser (orange), en dessous Loin (gris). Une seule constante pour le cercle, les mots, « M'avertir dès » et le
 *  filtre Note. */
export const SCORE_VERY_CLOSE = 85;
export const SCORE_CLOSE = 75;
export const SCORE_DIG = 50;

// Ton de la tuile de score (lot 5 du 02.12) : la seule règle des couleurs de tuile, partout. 75 et + « high » (vert),
// 50 à 74 « mid » (orange), moins de 50 « low » (gris). La note est arrondie et bornée avant.
export type TileTone = "high" | "mid" | "low";
export function tileTone(score: number): TileTone {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  return value >= SCORE_CLOSE ? "high" : value >= SCORE_DIG ? "mid" : "low";
}

// La note en mots (docs/121 §C.5), sur ces seuils.
export type ScoreTone = "very-close" | "close" | "dig" | "far";
export function scoreWord(score: number): { word: string; mood: "ravi" | "content" | "attentif" | "neutre"; tone: ScoreTone } {
  if (score >= SCORE_VERY_CLOSE) return { word: "Très proche", mood: "ravi", tone: "very-close" };
  if (score >= SCORE_CLOSE) return { word: "Proche", mood: "content", tone: "close" };
  if (score >= SCORE_DIG) return { word: "À creuser", mood: "attentif", tone: "dig" };
  return { word: "Loin", mood: "neutre", tone: "far" };
}

export const methodLabel: Record<"electronique" | "ecrit" | "telephone" | "personnel", string> = {
  electronique: "En ligne",
  ecrit: "Écrit (courrier)",
  telephone: "Téléphone",
  personnel: "En personne",
};

export const applicationStatusLabel: Record<
  "en_attente" | "relancee" | "reponse" | "entretien" | "refus" | "engagement" | "sans_reponse",
  string
> = {
  en_attente: "En attente",
  relancee: "Relancée",
  reponse: "Réponse reçue",
  entretien: "Entretien",
  refus: "Refus",
  engagement: "Poste obtenu",
  sans_reponse: "Sans réponse",
};

const monthFormat = () => dateFormat({ month: "long", year: "numeric", timeZone: "UTC" });

/** « 2026-10 » → « octobre 2026 ». */
// « 2026-10-15 » en date locale, à minuit (sans le décalage UTC de `new Date("2026-10-15")`).
export function localDate(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1);
}

// Le jour du mois suivant où les recherches sont à remettre à l'ORP (art. 26 al. 2 OACI, MODIFICATIONS du 9 novembre
// §11). Le serveur reporte ce jour au premier jour ouvrable du canton (`due_date`) ; sans lui, le 5 tel quel.
export const ORP_DEADLINE_DAY = 5;

const DAY_MONTH = () => dateFormat({ day: "numeric", month: "long" });
/** L'échéance d'un mois ORP en toutes lettres, « 5 décembre » : celle du serveur, sinon le 5 du mois suivant. */
export function orpDueDay(month: string, due?: string | null): string {
  if (due) return DAY_MONTH().format(localDate(due));
  const [year, m] = month.split("-").map(Number);
  return DAY_MONTH().format(new Date(year ?? 2000, m ?? 1, ORP_DEADLINE_DAY));
}
/** « Encore 9 d’ici le 5 décembre » (§10.3, §11) ; « Objectif atteint » une fois l’objectif tenu (Kevin, 01.12.2026). */
export function orpLeftLine(count: number, target: number, month: string, due?: string | null): string {
  const left = target - count;
  return left > 0 ? `Encore ${left} d’ici le ${orpDueDay(month, due)}` : "Objectif atteint";
}

/** Le moyen d'une recherche après le poste, sur les cartes de l'ordinateur : « formulaire en ligne » pour
 * « Électronique » (maquette BilanOrdinateur du 9 novembre), sinon le moyen tel quel. */
export function orpChannel(method: string): string {
  return /^[ée]lectronique$/i.test(method.trim()) ? "formulaire en ligne" : method.trim();
}

export function formatMonth(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return monthFormat().format(new Date(Date.UTC(year ?? 2000, (m ?? 1) - 1, 1)));
}

// « de septembre », « d'octobre », « d'août » : le nom du mois après « de », élidé.
export function ofMonth(month: string): string {
  const name = formatMonth(month).split(" ")[0]!.toLowerCase();
  return /^[aeiouyàâéèêî]/.test(name) ? `d’${name}` : `de ${name}`;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year ?? 2000, (m ?? 1) - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Bandeau d'une offre retirée (docs/10 §1) : certaine (page introuvable) ou probable (Indeed).
export function expiredText(offer: { expired_at?: string | null; expiry_source?: string | null }): string {
  if (!offer.expired_at) return "";
  const day = dateInSentence(offer.expired_at);
  if (offer.expiry_source === "manual") return `Signalée expirée par toi ${day}.`;
  return offer.expiry_source === "age"
    ? `Probablement expirée : plus vue dans aucune alerte depuis 30 jours (${day}).`
    : `Offre expirée ${day} : l’annonce n’est plus en ligne.`;
}

// Télétravail d'une offre (docs/26 §2) : « Télétravail 2 j », « 100 % télétravail · Europe ».
// `short` : la pastille d'une carte du téléphone (maquettes Accueil et Candidatures), « Hybride ».
export function remoteText(
  offer: {
    remote?: string | null;
    remote_days?: number | null;
    remote_region?: string | null;
  },
  short = false,
): string | null {
  if (short && offer.remote === "hybrid") return "Hybride";
  if (short && offer.remote === "full") return "Télétravail";
  if (offer.remote === "hybrid") return offer.remote_days ? `Télétravail ${offer.remote_days} j` : "Télétravail partiel";
  if (offer.remote === "full") return offer.remote_region ? `100 % télétravail · ${offer.remote_region}` : "100 % télétravail";
  return null;
}

// Les noms en français (MODIFICATIONS du 9 novembre, Textes) : les sites d'annonces écrivent parfois « Geneva »,
// « Bern » ou « ICRC ». Affichage seulement : la donnée enregistrée ne change pas.
const FRENCH_NAMES: [RegExp, string][] = [
  [/\b(Geneva|Genf|Ginevra)\b/g, "Genève"],
  [/\bBern\b/g, "Berne"],
  [/\bBasel\b/g, "Bâle"],
  [/\bBiel\b(?!\/)/g, "Bienne"],
  [/\bNeuchatel\b/g, "Neuchâtel"],
  [/\bLuzern\b/g, "Lucerne"],
  [/\b(Zürich|Zuerich)\b/g, "Zurich"],
  [/\bFreiburg\b/g, "Fribourg"],
  [/\bSitten\b/g, "Sion"],
  [/\bSwitzerland\b/g, "Suisse"],
  [/\bInternational Committee of the Red Cross\b/g, "Comité international de la Croix-Rouge"],
  [/\bICRC\b/g, "CICR"],
];
export function frenchName(text: string): string;
export function frenchName(text: string | null | undefined): string | null;
export function frenchName(text: string | null | undefined): string | null {
  if (!text) return text ?? null;
  return FRENCH_NAMES.reduce((out, [pattern, name]) => out.replace(pattern, name), text);
}

// L'entreprise et le lieu sur une ligne : « CICR · Genève ». `city` : la ville seule (cartes du téléphone).
export function companyPlace(company: string | null | undefined, location: string | null | undefined, city = false): string {
  return [frenchName(company), city ? cityOnly(location) : frenchName(location)].filter(Boolean).join(" · ");
}

// Un numéro de téléphone affiché espacé (MODIFICATIONS du 9 novembre, Textes) : « +41764304321 » donne
// « +41 76 430 43 21 », « 0764304321 » donne « 076 430 43 21 ». La copie garde le numéro tel qu'il a été saisi.
// Un numéro qui n'a pas la forme suisse reste tel quel.
export function phoneDisplay(raw: string): string {
  const digits = raw.replace(/[\s./-]/g, "").replace(/^00/, "+");
  const swiss = /^\+41(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(digits);
  if (swiss) return `+41 ${swiss.slice(1).join(" ")}`;
  const local = /^(0\d{2})(\d{3})(\d{2})(\d{2})$/.exec(digits);
  return local ? local.slice(1).join(" ") : raw;
}

// La ville seule sur une carte du téléphone (maquettes) : « Lausanne, VD » devient « Lausanne ».
export function cityOnly(location: string | null | undefined): string | null {
  return location ? frenchName(location.replace(/,\s*[A-Z]{2}$/, "")) : null;
}

// « 0 offre », « 1 offre », « 3 offres », « aucune offre » : de vrais accords plutôt que « offre(s) » (docs/43 n° 2) ;
// le singulier pour 0 et 1 (MODIFICATIONS du 9 novembre, Textes).
export function plural(count: number, one: string, many: string, none?: string): string {
  if (count === 0 && none) return none;
  return `${count} ${Math.abs(count) < 2 ? one : many}`;
}

// La compétence d'un manque de la note (docs/121 §C.3) : « Spark : pas d'expérience… »,
// « Pas d'Ansible », « Allemand courant demandé ». Une phrase longue (« Le poste demande plus
// de développement… ») n'est pas une compétence à ajouter : null, et pas de « Je l'ai ».
export function gapSkill(text: string): string | null {
  const skill = text
    .split(/ : | \(|[.;]/)[0]!
    .replace(/^(pas de |pas d'|pas d\u2019|aucune |aucun |il manque |manque de |manque d')/i, "")
    .replace(/ demandée?s?$/i, "")
    .trim();
  return skill && skill.split(/\s+/).length <= 4 ? skill : null;
}

// Le mois ORP en une humeur (docs/123 §2, Q) : atteint, dans les temps, ou en retard. Le
// rythme attendu suit les jours ouvrables (lundi à vendredi) passés avant aujourd'hui ; « En
// retard de N candidatures » (1.6.26, au lieu de « On rattrape ») seulement quand le compte est
// sous ce rythme, N l'écart avec lui. Sans objectif : rien à dire.
export type OrpPace = {
  state: "reached" | "on-track" | "behind";
  mood: "ravi" | "content" | "attentif";
  word: string;
  line: string;
};

function workdays(from: Date, to: Date): number {
  let count = 0;
  for (const day = new Date(from); day <= to; day.setDate(day.getDate() + 1)) {
    if (day.getDay() !== 0 && day.getDay() !== 6) count += 1;
  }
  return count;
}

export function orpPace(count: number, target: number | null | undefined, month: string, now = new Date(), due?: string | null): OrpPace | null {
  if (!target) return null;
  if (count >= target) return { state: "reached", mood: "ravi", word: "Objectif atteint.", line: "Le reste du mois est à toi." };
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(year!, monthNumber! - 1, 1);
  const last = new Date(year!, monthNumber!, 0);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const total = workdays(first, last);
  const passed = today > last ? total : workdays(first, yesterday);
  const left = target - count;
  const daysLeft = today > last ? 0 : workdays(today < first ? first : today, last);
  const expected = Math.floor((target * passed) / Math.max(1, total));
  if (count >= expected) {
    return { state: "on-track", mood: "content", word: "Dans les temps.", line: `${orpLeftLine(count, target, month, due)}.` };
  }
  const days = daysLeft <= 1 ? `${daysLeft} jour ouvrable` : `${daysLeft} jours ouvrables`;
  return {
    state: "behind",
    mood: "attentif",
    word: `En retard de ${expected - count} ${expected - count <= 1 ? "candidature" : "candidatures"}.`,
    line: `Il reste ${left} ${left <= 1 ? "candidature" : "candidatures"} en ${days}.`,
  };
}

/** Le rythme du jour pour tenir l'objectif ORP (maquette du 8 novembre, Aujourd'hui) : ce qui reste du mois, réparti
 * sur les jours ouvrables qui restent, aujourd'hui compris, arrondi vers le haut. 0 quand l'objectif est atteint ;
 * null sans objectif. */
export function dailyPace(count: number, target: number | null | undefined, month: string, now = new Date()): number | null {
  if (!target) return null;
  const left = target - count;
  if (left <= 0) return 0;
  const [year, monthNumber] = month.split("-").map(Number);
  const first = new Date(year!, monthNumber! - 1, 1);
  const last = new Date(year!, monthNumber!, 0);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (today > last) return left;
  return Math.ceil(left / Math.max(1, workdays(today < first ? first : today, last)));
}

// Les étiquettes d'une offre à trier (carte du téléphone, éventail) : contrat, taux, puis télétravail.
export function triageTags(offer: Offer): string[] {
  return [offer.employment_type ?? "", rateText(offer.rate_min, offer.rate_max), remoteText(offer) ?? ""].filter(Boolean);
}
/** La prochaine collecte, dans une phrase (Candidatures vide, §41 du 16.11) : « ce soir vers 19 h »,
 *  « cet après-midi vers 15 h », « demain matin vers 7 h ». L'heure vient du serveur, jamais inventée. */
export function collectWhen(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  const hour = Number(at.toLocaleString("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: ZURICH }));
  const part = hour < 12 ? "matin" : hour < 18 ? "après-midi" : "soir";
  const today = dayKey(now.toISOString()) === dayKey(iso);
  const day = today ? { matin: "ce matin", "après-midi": "cet après-midi", soir: "ce soir" }[part] : `demain ${part}`;
  return `${day} vers ${hour} h`;
}

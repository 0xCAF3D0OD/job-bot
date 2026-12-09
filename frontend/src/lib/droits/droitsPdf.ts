import { dayLabel, todayDay } from "../dates/dates";
import { endLabel, holidaysValue, meetingLine, withNumber, type Droits } from "./droits";
import { makePdf, type PdfLine } from "./pdf";

// L'export « Tes droits » (§72s) : le PDF est écrit ici, sur l'appareil, à partir de ce que la page affiche déjà. Rien
// n'est envoyé ni gardé. « Masquer les montants » : chaque chiffre du compte (jours, taux, dates, recherches) devient
// « ••• » ; les règles générales restent.

export type ExportChoice = { summary: boolean; duties: boolean; sources: boolean; hide: boolean };
const EXPORT_TITLE = "Mes droits au chômage";
export const EXPORT_FILE = "mes-droits-au-chomage.pdf";
export const LETTER_FILE = "lettre-opposition.pdf";
const HIDDEN = "•••";
const MISSING = "À compléter";

const title = (text: string): PdfLine => ({ text, size: 13, bold: true, before: 14 });
const item = (text: string): PdfLine => ({ text, size: 11, bold: true, before: 8 });
const plain = (text: string): PdfLine => ({ text, size: 11 });

/** Les lignes du PDF, dans l'ordre de la page. */
export function droitsLines(droits: Droits, choice: ExportChoice): PdfLine[] {
  const { figures, texts, duties } = droits;
  const show = (value: string | null) => (value === null ? MISSING : choice.hide ? HIDDEN : value);
  const n = (value: number | null) => show(value === null ? null : String(value));
  const lines: PdfLine[] = [{ text: EXPORT_TITLE, size: 18, bold: true }];
  if (choice.summary) {
    lines.push(title("Résumé de tes droits"));
    lines.push(plain(`${n(figures.restants)} jours ${(texts["Restants"] ?? "").replace("{n}", n(figures.total))}`));
    lines.push(plain(`${texts["Montant"]} : ${show(figures.taux === null ? null : withNumber(texts["Montant valeur"] ?? "", figures.taux))}`));
    lines.push(plain(`${texts["Fin"]} : ${show(figures.fin && endLabel(figures.fin))}`));
    if (figures.avs && texts["AVS"]) lines.push(plain(texts["AVS"]));
    lines.push(title("Ce que tu peux avoir"));
    for (const topic of droits.topics) {
      if (topic.key === "opposition") continue;
      const value = topic.key === "vacances" ? holidaysValue(figures) : null;
      lines.push(item(value ? `${topic.title} : ${choice.hide ? HIDDEN : value}` : topic.title));
      lines.push(plain(topic.phrase));
    }
    const opposition = droits.topics.find((topic) => topic.key === "opposition");
    if (opposition) {
      lines.push(title("Pas d’accord avec une décision ?"));
      lines.push(item(opposition.title));
      lines.push(plain(opposition.phrase));
    }
  }
  if (choice.duties) {
    lines.push(title("Ce que tu dois faire"));
    const count = duties.searches_target ? ` : ${n(duties.searches_count)} sur ${n(duties.searches_target)}` : "";
    lines.push(item(`${duties.searches_title}${count}`), plain(duties.searches_phrase));
    lines.push(item(duties.meeting_title));
    if (duties.meeting_at) lines.push(plain(choice.hide ? HIDDEN : meetingLine(duties.meeting_at)));
    lines.push(item(duties.holidays_title), plain(duties.holidays_phrase));
  }
  if (choice.sources) {
    lines.push(title("Sources"));
    for (const source of droits.sources) lines.push(item(source.name), plain(source.url));
  }
  return lines;
}

/** « Mes droits au chômage · selon la LACI et travail.swiss · 30 novembre 2026 » */
export function exportFooter(droits: Droits, now: Date = new Date()): string {
  const source = droits.source_label.charAt(0).toLowerCase() + droits.source_label.slice(1);
  return `${EXPORT_TITLE} · ${source} · ${dayLabel(todayDay(now))}`;
}

export function droitsPdf(droits: Droits, choice: ExportChoice, now: Date = new Date()): Uint8Array {
  return makePdf(droitsLines(droits, choice), EXPORT_TITLE, exportFooter(droits, now));
}

/** La lettre d'opposition (Kevin 19.11, point 2) : le texte de la feuille, champs à compléter compris, sans pied. */
export function letterPdf(text: string): Uint8Array {
  return makePdf(text.split("\n").map((line) => ({ text: line, size: 11 })), "Lettre d’opposition");
}

/** Le fichier remis : la feuille de partage du téléphone quand elle prend un fichier, sinon le téléchargement.
 * Rend false quand la personne ferme la feuille de partage sans rien choisir. */
export async function deliver(bytes: Uint8Array, name: string): Promise<boolean> {
  const file = new File([bytes as BlobPart], name, { type: "application/pdf" });
  if (navigator.canShare?.({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if ((error as Error).name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** Le compteur « export_droits », une fois le fichier remis : sans cookie, sans corps, sans référent ; un échec est
 * ignoré (accord de Kevin du 19.11, Q5). */
export function countExport(): void {
  fetch("/api/droits/export", { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true }).catch(
    () => undefined,
  );
}

// Le générateur PDF de jobA1 (§72s ; accord de Kevin du 19.11, 13 h 52) : du texte sur des pages A4, fait sur l'appareil,
// sans bibliothèque ni appel au serveur. Helvetica et Helvetica-Bold, les deux polices de base de tout lecteur PDF, en
// WinAnsi : é è ê à ç ô û œ « » ’ – passent ; l'espace fine et l'insécable deviennent une espace. Marges de 20 mm. Aucune
// métadonnée personnelle : seulement le titre donné (générique), ni auteur, ni date de création, ni logiciel.

export type PdfLine = { text: string; size: number; bold?: boolean; before?: number; gray?: boolean };

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 56.69; // 20 mm
const WIDTH = PAGE_W - 2 * MARGIN;
const FOOTER_SIZE = 9;

// Largeurs des caractères 32 à 126 (millièmes du corps), d'après les métriques Adobe de Helvetica et Helvetica-Bold.
const REGULAR =
  "278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584";
const BOLD =
  "278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584";
const WIDTHS = [REGULAR, BOLD].map((list) => list.split(",").map(Number));

// Hors de l'ASCII et du Latin-1 : le code WinAnsi et la largeur (normale, grasse).
const SPECIAL: Record<string, [number, number, number]> = {
  "€": [0x80, 556, 556],
  "…": [0x85, 1000, 1000],
  "‘": [0x91, 222, 278],
  "’": [0x92, 222, 278],
  "“": [0x93, 333, 500],
  "”": [0x94, 333, 500],
  "•": [0x95, 350, 350],
  "–": [0x96, 556, 556],
  "—": [0x97, 1000, 1000],
  "Œ": [0x8c, 1000, 1000],
  "œ": [0x9c, 944, 944],
  "«": [0xab, 556, 556],
  "»": [0xbb, 556, 556],
  "°": [0xb0, 400, 400],
};

/** Le texte tel que le PDF l'écrit : espaces fines et insécables ramenées à une espace. */
export function pdfText(text: string): string {
  return text.replace(/[   ]/g, " ");
}

function code(char: string): number {
  if (SPECIAL[char]) return SPECIAL[char][0];
  const c = char.charCodeAt(0);
  return c < 0x7f || (c >= 0xa0 && c <= 0xff) ? c : 0x3f;
}

function charWidth(char: string, bold: boolean): number {
  if (SPECIAL[char]) return SPECIAL[char][bold ? 2 : 1];
  const base = char.normalize("NFD").charCodeAt(0);
  return (base >= 32 && base < 127 ? WIDTHS[bold ? 1 : 0]?.[base - 32] : undefined) ?? 556;
}

function width(text: string, size: number, bold: boolean): number {
  let sum = 0;
  for (const char of text) sum += charWidth(char, bold);
  return (sum * size) / 1000;
}

/** Les lignes d'un paragraphe coupées aux espaces pour tenir dans la largeur de la page. */
export function wrap(text: string, size: number, bold = false): string[] {
  const out: string[] = [];
  for (const paragraph of pdfText(text).split("\n")) {
    let line = "";
    for (let word of paragraph.split(" ")) {
      // Un mot plus large que la page (une adresse web) est coupé où il faut.
      while (width(word, size, bold) > WIDTH) {
        if (line) out.push(line);
        line = "";
        let cut = word.length - 1;
        while (cut > 1 && width(word.slice(0, cut), size, bold) > WIDTH) cut--;
        out.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (line && width(next, size, bold) > WIDTH) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

function literal(text: string): string {
  let out = "(";
  for (const char of pdfText(text)) {
    const c = code(char);
    if (char === "(" || char === ")" || char === "\\") out += `\\${char}`;
    else out += c < 0x7f ? String.fromCharCode(c) : `\\${c.toString(8)}`;
  }
  return `${out})`;
}

const num = (n: number) => String(Math.round(n * 100) / 100);

/** Le PDF : les lignes à la suite, une nouvelle page quand la place manque, le pied de page sur chacune. */
export function makePdf(lines: PdfLine[], title: string, footer?: string): Uint8Array {
  const bottom = MARGIN + (footer ? FOOTER_SIZE * 3 : 0);
  const pages: string[] = [];
  let ops = "";
  let y = PAGE_H - MARGIN;
  const close = () => {
    if (footer) ops += `0.35 g BT /F1 ${FOOTER_SIZE} Tf ${num(MARGIN)} ${num(MARGIN)} Td ${literal(footer)} Tj ET\n`;
    pages.push(ops);
    ops = "";
    y = PAGE_H - MARGIN;
  };
  for (const line of lines) {
    const lead = line.size * 1.35;
    const font = line.bold ? "F2" : "F1";
    let first = true;
    for (const part of wrap(line.text, line.size, line.bold)) {
      // L'espace avant une ligne ne compte pas en haut d'une page.
      const space = () => (first && y < PAGE_H - MARGIN ? (line.before ?? 0) : 0);
      if (y - space() - lead < bottom) close();
      y -= space() + lead;
      first = false;
      if (part) ops += `${line.gray ? "0.35" : "0"} g BT /${font} ${line.size} Tf ${num(MARGIN)} ${num(y)} Td ${literal(part)} Tj ET\n`;
    }
  }
  close();

  // Objets : 1 catalogue, 2 pages, 3 et 4 les polices, 5 les informations, puis chaque page et son contenu.
  const objects: string[] = [];
  const kids = pages.map((_, i) => `${6 + 2 * i} 0 R`).join(" ");
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  for (const name of ["Helvetica", "Helvetica-Bold"]) {
    objects.push(`<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`);
  }
  objects.push(`<< /Title ${literal(title)} >>`);
  for (const [i, content] of pages.entries()) {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + 2 * i} 0 R >>`,
    );
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}endstream`);
  }
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((at) => `${String(at).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Tout le fichier est en ASCII (les accents sont écrits \ooo) : un caractère, un octet.
  return Uint8Array.from(out, (char) => char.charCodeAt(0));
}

// Les erreurs à l’écran (règle de Kevin du 20.12.2026, CLAUDE.md §8) : le serveur ne renvoie
// qu’un code (backend/src/jobbot/api/erreurs.py), et la phrase est écrite dans lib/erreursPhrases.ts,
// avec ce que la personne peut faire. Jamais un texte reçu du serveur ou d’une exception : un code
// inconnu donne la phrase de repli de l’écran, ou le message générique. Le catalogue n’est chargé
// qu’à la première erreur : les phrases arrivent par une promesse.
//
// Contrôle : lib/erreurs.test.ts refuse un `detail` de réponse ou un `message` d’exception
// affiché ailleurs qu’ici.

import { GENERIC, NETWORK } from "./erreursBase";

export { GENERIC, NETWORK };

type Values = Record<string, unknown>;

/** Le code porté par une erreur (« reseau » pour une coupure), ou null ; il n’est pas encore vérifié. */
export function errorCode(error: unknown): string | null {
  // Une coupure (même règle que network.ts, recopiée pour ne pas ajouter un fichier à chaque page).
  if (globalThis.navigator?.onLine === false || error instanceof TypeError) return "reseau";
  const detail = (error as { detail?: unknown } | null | undefined)?.detail;
  return typeof detail === "string" ? detail : null;
}

/** Vrai si l’erreur porte ce code. */
export function hasCode(error: unknown, code: string): boolean {
  return errorCode(error) === code;
}

/** La phrase d’un code (avec ses nombres) ; `fallback` si le code est inconnu. */
export async function codeMessage(code: unknown, values: Values = {}, fallback: string = GENERIC): Promise<string> {
  if (typeof code !== "string" || code === "inconnu") return fallback;
  if (code === "reseau") return NETWORK;
  const { phrase } = await import("./erreursPhrases");
  return phrase(code, values, fallback);
}

/** La phrase à montrer pour une erreur reçue (corps d’une réponse, ou exception). */
export function errorMessage(error: unknown, fallback: string = GENERIC): Promise<string> {
  return codeMessage(errorCode(error), (error ?? {}) as Values, fallback);
}

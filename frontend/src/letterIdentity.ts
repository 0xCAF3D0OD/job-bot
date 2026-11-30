import { api, QUIET, type Identity } from "./api/client";

// Les coordonnées de l'en-tête d'une lettre (planche PreparerOrdinateurCoordonnees, §72o ; Kevin, 30.11) :
// le profil d'abord, puis le CV pour les champs encore vides. S'il ne manque rien, aucune feuille : les coordonnées
// sont enregistrées telles quelles et la lettre s'écrit (modifiables dans Profil › Coordonnées). Sinon, la feuille
// « Tes coordonnées » ne montre que les champs vides, plus l'e-mail du compte.
export const LETTER_KEYS = ["name", "street", "postcode", "city", "phone"] as const;
export type LetterKey = (typeof LETTER_KEYS)[number];

export type LetterIdentity = { identity: Identity; missing: LetterKey[]; fromCv: boolean };

const filled = (value: string | null | undefined): boolean => Boolean(value?.trim());

// Le CV lu : le dernier document lisible qui n'est pas un certificat (comme Profil › Coordonnées).
async function cvGuess(): Promise<Partial<Record<LetterKey | "email", string | null>>> {
  try {
    const docs = await api.GET("/api/documents", QUIET);
    const id = Array.isArray(docs.data) ? docs.data.find((d) => d.kind !== "certificate" && d.text_status === "ok")?.id : undefined;
    if (id === undefined) return {};
    const { data } = await api.GET("/api/identity/from-document/{document_id}", { params: { path: { document_id: id } }, ...QUIET });
    return data ?? {};
  } catch {
    return {};
  }
}

export function missingKeys(identity: Identity): LetterKey[] {
  return LETTER_KEYS.filter((key) => !filled(identity[key]));
}

export async function letterIdentity(saved: Identity): Promise<LetterIdentity> {
  const identity: Identity = { ...saved };
  if (!missingKeys(identity).length) return { identity, missing: [], fromCv: false };
  const guess = await cvGuess();
  let fromCv = false;
  for (const key of LETTER_KEYS) {
    const value = guess[key]?.trim();
    if (!filled(identity[key]) && value) {
      identity[key] = value;
      fromCv = true;
    }
  }
  return { identity, missing: missingKeys(identity), fromCv };
}

// La demande de prise en charge d'une formation à l'ORP (docs/37 §2), sans IA. Aucun texte entre crochets n'y
// apparaît jamais (Kevin, 17.12 ; docs/regles-lettre.md, règle 19) : une valeur inconnue retire sa phrase, et la
// demande n'existe pas sans signature (l'écran demande « Ton prénom et nom » avant).

// « Mme Rochat », « Madame Rochat » → « Bonjour Madame Rochat, » ; « M. Rochat », « Monsieur Rochat » → « Bonjour
// Monsieur Rochat, ». Un nom sans civilité, ou pas de conseiller : « Bonjour, » (jamais « Bonjour Rochat, »).
export function greeting(advisor: string | null | undefined): string {
  const text = (advisor ?? "").trim().replace(/\s+/g, " ");
  const madame = /^(?:mme\.?|madame)\s+(.+)$/i.exec(text);
  if (madame) return `Bonjour Madame ${madame[1]},`;
  const monsieur = /^(?:m\.|monsieur)\s+(.+)$/i.exec(text);
  if (monsieur) return `Bonjour Monsieur ${monsieur[1]},`;
  return "Bonjour,";
}

// « Coût : 450 CHF. Durée : 3 jours. » avec les seules valeurs connues ou remplies ; aucune : pas de phrase.
export function costAndDuration(cost: string | null | undefined, duration: string | null | undefined): string {
  const clean = (value: string | null | undefined) => (value ?? "").trim().replace(/\s+/g, " ").replace(/[.\s]+$/, "");
  return [
    clean(cost) && `Coût : ${clean(cost)}.`,
    clean(duration) && `Durée : ${clean(duration)}.`,
  ]
    .filter(Boolean)
    .join(" ");
}

type FundingLetter = {
  advisor: string | null | undefined;
  title: string;
  provider: string;
  facts: string;
  url: string;
  argument: string;
  cost: string | null | undefined;
  duration: string | null | undefined;
  sender: string;
};

// La demande, signée ; null sans signature (l'écran attend le nom).
export function fundingLetter(parts: FundingLetter): string | null {
  const sender = parts.sender.trim();
  if (!sender) return null;
  return [
    greeting(parts.advisor),
    `Je souhaite suivre la formation « ${parts.title} » (${parts.provider}, ${parts.facts}) : ${parts.url}`,
    parts.argument,
    costAndDuration(parts.cost, parts.duration),
    "Pourriez-vous me dire si elle peut être prise en charge au titre des mesures relatives au marché du travail ?",
    sender,
  ]
    .filter(Boolean)
    .join("\n\n");
}

import type { components } from "./api/schema";
import { dayLabel, dayMonthShort, inDays, meetingDate } from "./dates";

// « Tes droits » (§72r, §72t, §72v) : les textes viennent du serveur (docs/droits/regles.md), jamais écrits ici. Ce
// fichier met les chiffres du compte dans ces textes, et prépare les messages des actions, sans IA ni envoi : la
// personne copie, complète ce qui est surligné et envoie elle-même.

export type Droits = components["schemas"]["DroitsOut"];
export type DroitsTopic = components["schemas"]["TopicOut"];
export type Situation = components["schemas"]["SituationIO"];

export const TOPIC_ICONS = {
  vacances: "sun",
  formation: "graduation",
  gain: "briefcase-plus",
  frais: "train",
  maladie: "heart",
  opposition: "scale",
} as const;
export type TopicKey = keyof typeof TOPIC_ICONS;
export const SUBJECTS = [...Object.keys(TOPIC_ICONS), "situation"];

/** « {n} jours » avec le chiffre ; « 1 jour » au singulier. */
export function withNumber(text: string, n: number): string {
  return text.replace("{n}", String(n)).replace(/^([01]) jours\b/, "$1 jour");
}

/** « 19 nov. 2026 » : la date de vérification dans la pastille source. */
export function verifiedLabel(day: string): string {
  return `${dayMonthShort(day)} ${day.slice(0, 4)}`;
}

/** La pastille source : « Selon la LACI et travail.swiss · vérifié le 19 nov. 2026 » ; quand elle cite un article,
 * la date courte de la planche DroitsOpposition, « Selon l’art. 52 LPGA et l’art. 10 OPGA · 19.11.2026 », pour tenir
 * sur une ligne. */
export function sourcePill(source: string, day: string): string {
  if (/\bart\./.test(source)) return `${source} · ${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`;
  return `${source} · vérifié le ${verifiedLabel(day)}`;
}

/** La date de fin estimée : « 31 mars 2028 ». */
export function endLabel(day: string): string {
  return dayLabel(day);
}

/** Le rendez-vous ORP : « Jeudi 19 novembre, 9 h », et « dans 3 j ». */
export function meetingLine(value: string): string {
  const text = meetingDate(value).replace(" à ", ", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}
export function meetingIn(value: string, now: Date = new Date()): string {
  return inDays(value, now).replace(/ jours$/, " j");
}

/** Le mot-clé d'un détail et sa phrase, avec le chiffre du compte quand il en faut un ; null = à compléter. */
export function keyword(topic: DroitsTopic, figures: Droits["figures"]): { word: string; sub: string } | null {
  if (!topic.keyword.includes("{n}")) return { word: topic.keyword, sub: topic.keyword_sub };
  if (figures.vacances_disponibles !== null) {
    return { word: withNumber(topic.keyword, figures.vacances_disponibles), sub: topic.keyword_sub };
  }
  if (figures.vacances_acquis !== null && topic.keyword_missing) {
    return { word: withNumber(topic.keyword_missing, figures.vacances_acquis), sub: topic.keyword_sub_missing ?? "" };
  }
  return null;
}

/** La valeur à droite de la ligne Vacances : le solde, ou les jours acquis. */
export function holidaysValue(figures: Droits["figures"]): string | null {
  const n = figures.vacances_disponibles ?? figures.vacances_acquis;
  return n === null ? null : withNumber("{n} jours", n);
}

// Les messages préparés (Kevin 19.11, point 1) : les champs à compléter sont entre crochets, surlignés à l'affichage.
export type Prepared = { title: string; to: string | null; text: string; letter?: boolean };
export const TO_ADVISOR = "ta conseillère ou ton conseiller";

function greeting(advisor: string | null): string {
  return advisor ? `Bonjour ${advisor},` : "Bonjour,";
}
function signature(name: string | null): string {
  return `Meilleures salutations,\n${name || "[Ton nom]"}`;
}

export function prepared(topic: TopicKey, advisor: string | null, name: string | null): Prepared | null {
  const to = advisor || TO_ADVISOR;
  if (topic === "vacances") {
    return {
      title: "Annoncer mes vacances",
      to,
      text: `${greeting(advisor)}\n\nJe vous annonce mes vacances, du [date de début] au [date de fin].\n\nMerci de me confirmer que c’est en ordre.\n\n${signature(name)}`,
    };
  }
  if (topic === "formation") {
    return {
      title: "Demander une formation",
      to,
      text: `${greeting(advisor)}\n\nJe souhaite suivre la formation [nom du cours], chez [organisme], du [date de début] au [date de fin]. Elle m’aiderait à retrouver un emploi parce que [ta raison].\n\nPouvez-vous me dire si l’ORP peut l’accepter, et quels documents vous faut-il ?\n\n${signature(name)}`,
    };
  }
  if (topic === "maladie") {
    return {
      title: "Annoncer un arrêt",
      to,
      text: `${greeting(advisor)}\n\nJe suis malade et ne peux pas travailler depuis le [date de début], jusqu’au [date de fin prévue]. Je vous envoie le certificat médical.\n\n${signature(name)}`,
    };
  }
  if (topic === "opposition") {
    return {
      title: "Préparer ma lettre",
      to: null,
      letter: true,
      text: `${name || "[Ton nom]"}\n[Ton adresse]\n\n[Autorité qui a rendu la décision]\n[Son adresse, sur la décision]\n\n[Lieu], le [date]\n\nOpposition à la décision du [date de la décision]\n\nMadame, Monsieur,\n\nJe fais opposition à votre décision du [date de la décision], reçue le [date de réception].\n\nJe ne suis pas d’accord parce que [tes raisons].\n\nJe vous demande [ce que tu demandes : annuler ou modifier la décision].\n\nVeuillez agréer, Madame, Monsieur, mes salutations distinguées.\n\n[Ta signature]\n${name || "[Ton nom]"}`,
    };
  }
  return null;
}

/** Le texte coupé en morceaux : les « [à compléter] » sont surlignés, sans HTML (E-3). */
export function parts(text: string): { text: string; fill: boolean }[] {
  return text.split(/(\[[^\]]+\])/).filter(Boolean).map((part) => ({ text: part, fill: /^\[[^\]]+\]$/.test(part) }));
}

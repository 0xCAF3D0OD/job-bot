import { computed, ref } from "vue";
import { useRoute } from "vue-router";

import { api } from "../api/client";
import { openLayerKind, pickerOpen } from "./useDismissLayer";
import { usePhone } from "./usePhone";

// Élément choisi sur la page (docs/24 §2.2), envoyé avec chaque question.
type AssistantFocus = {
  offerId?: number;
  applicationId?: number;
  day?: string;
  month?: string;
  // Affiché dans le panneau : « offre SRE chez Exemple SA ».
  label?: string;
};

const available = ref(false);
// La réponse du serveur est arrivée (ou a échoué) : la barre du bas attend ce moment pour se dessiner, sans
// passer de 5 à 4 onglets (décision de Kevin du 2026-11-05, AS8).
const known = ref(false);
const open = ref(false);
const focus = ref<AssistantFocus | null>(null);
// Demande venue d'un raccourci : le panneau repart sur une nouvelle discussion.
const fresh = ref(0);
// Une question posée d'ailleurs (« Pas de CV à jour ? » des premiers pas) : le panneau l'envoie dès qu'il s'affiche.
const pending = ref<string | null>(null);
// Une question à compléter (« Une question » de Tes droits, §72r) : écrite dans le champ, jamais envoyée seule.
const prefill = ref<string | null>(null);
let checked: Promise<void> | null = null;

export function useAssistant() {
  function check(): Promise<void> {
    checked ??= Promise.resolve()
      .then(() => api.GET("/api/assistant/status"))
      .then((result) => {
        available.value = Boolean(result?.data?.available);
      })
      .catch(() => {
        available.value = false;
      })
      .finally(() => {
        known.value = true;
      });
    return checked;
  }

  // Les pages tiennent à jour l'élément choisi ; un raccourci l'impose et ouvre le panneau.
  function setFocus(value: AssistantFocus | null): void {
    focus.value = value;
  }

  function askAbout(value: AssistantFocus): void {
    focus.value = value;
    fresh.value += 1;
    open.value = true;
  }

  function ask(question: string): void {
    focus.value = null;
    pending.value = question;
    fresh.value += 1;
    open.value = true;
  }

  function draftQuestion(question: string): void {
    focus.value = null;
    prefill.value = question;
    fresh.value += 1;
    open.value = true;
  }

  return { available, known, open, focus, fresh, pending, prefill, check, setFocus, askAbout, ask, draftQuestion };
}

export function focusBody(value: AssistantFocus | null): Record<string, unknown> | null {
  if (!value) return null;
  const body: Record<string, unknown> = {
    offer_id: value.offerId ?? null,
    application_id: value.applicationId ?? null,
    day: value.day ?? null,
    month: value.month ?? null,
  };
  return Object.values(body).some((v) => v !== null) ? body : null;
}

// Le premier message de la page Assistant (AS3) : « Bonjour Kevin. 5 offres t'attendent et 13 relances sont en
// retard. On commence par quoi ? », écrit par l'app avec les chiffres de l'Accueil. Espace insécable avant « ? » : il ne
// passe jamais seul à la ligne (22.12).
export function greetingText(name: string, offers: number, followUps: number): string {
  const hello = name ? `Bonjour ${name}.` : "Bonjour.";
  const parts: string[] = [];
  if (offers) parts.push(offers === 1 ? "1 offre t’attend" : `${offers} offres t’attendent`);
  if (followUps) parts.push(followUps === 1 ? "1 relance est en retard" : `${followUps} relances sont en retard`);
  if (!parts.length) return `${hello} Tout est à jour. Une question\u00a0?`;
  return `${hello} ${parts.join(" et ")}. On commence par quoi\u00a0?`;
}

// Trois suggestions selon la page et l'élément choisi (docs/24 §1).
const HOW_IT_WORKS = "Comment ça marche ici ?";

// Le nom d'entreprise dans une pastille de l'Assistant (MODIFICATIONS du 8 novembre au soir, lot 16.1) : la partie
// après « - » s'il y en a une (« Comité international de la Croix-Rouge - ICRC » donne « ICRC ») ; sinon coupé à 24
// caractères avec « … ». Le nom complet reste dans l'aria-label de la pastille.
export function shortCompany(name: string): string {
  const full = name.trim();
  const at = full.lastIndexOf(" - ");
  const tail = at >= 0 ? full.slice(at + 3).trim() : "";
  if (tail) return tail;
  return full.length > 24 ? `${full.slice(0, 24).trimEnd()}…` : full;
}

export function suggestionsFor(page: string, value: AssistantFocus | null): string[] {
  if (value?.offerId) {
    if (page === "preparation") {
      return ["Comment améliorer ma lettre pour cette offre ?", "Que mettre en avant pour ce poste ?", "Rédige un court e-mail d’accompagnement"];
    }
    return ["Explique-moi la note de cette offre", "Dois-je postuler à cette offre ?", "Quels points mettre en avant pour ce poste ?"];
  }
  if (value?.applicationId) {
    return ["Où en est cette candidature ?", "Rédige un e-mail de relance pour cette candidature", "Comment préparer l’entretien pour ce poste ?"];
  }
  if (value?.day) {
    return ["Qu’ai-je envoyé ce jour-là ?", "Qui relancer cette semaine ?", "Où en suis-je ce mois pour l’ORP ?"];
  }
  const byPage: Record<string, string[]> = {
    today: ["Que faire aujourd’hui ?", "Qui relancer cette semaine ?", "Où en suis-je pour l’ORP ce mois-ci ?"],
    offers: ["Lesquelles postuler en priorité ?", "Pourquoi certaines offres sont-elles mal notées ?", "Comment fonctionne la note ?"],
    applications: ["Où en suis-je ce mois pour l’ORP ?", "Qui relancer cette semaine ?", "Que retenir de mes entretiens ?"],
    insights: ["Qu’est-ce qui marche le mieux pour moi ?", "Pourquoi « trop peu pour conclure » ?", "Prépare mon résumé pour l’ORP"],
    alerts: ["Mes alertes arrivent-elles bien ?", "Comment créer une alerte sur un site ?", "Quelles recherches ajouter ?"],
    news: ["Que retenir des dernières actualités ?", "Comment ajouter une source ?", "Comment filtrer sur mon domaine ?"],
    trainings: ["Quelle formation me serait la plus utile ?", "Où en sont mes formations ?", "Comment fonctionnent les suggestions ?"],
    profile: ["Que manque-t-il à mon profil ?", "Comment écrire un bon bloc de profil ?", "Quel critère m’écarte le plus d’offres ?"],
    settings: ["À quoi servent les seuils de note ?", "Comment ajouter un site suivi ?", "Comment fonctionne le plafond de l’IA ?"],
    diagnostic: ["Que veut dire cet état ?", "La collecte fonctionne-t-elle ?", "Pourquoi l’IA ne note-t-elle pas ?"],
  };
  const list = byPage[page] ?? ["Que faire aujourd’hui ?", "Où en suis-je pour l’ORP ce mois-ci ?", "Comment créer mes alertes ?"];
  // Les « ? » ont laissé la place à l'assistant (docs/53) : il explique la page ouverte.
  return [...list, HOW_IT_WORKS];
}

// Où le bouton flottant de l'Assistant s'affiche, pour le lanceur (AssistantLauncher) et le panneau (AssistantPanel).
export function useAssistantPlace() {
  const route = useRoute();
  const { phone } = usePhone();
  // La page Assistant du téléphone (docs/139 Q4, étape 11a) : le même panneau, sur toute la page, au-dessus de la
  // barre du bas ; la discussion reste quand on change d'onglet. Un raccourci « Demander à l'assistant » y mène.
  const page = computed(() => phone.value && route.name === "assistant");
  // Les Réglages et les Notifications du téléphone (maquettes, Kevin, 6.11) : pages sans barre ni bouton flottant.
  // Préparer (maquette du 8 novembre) : la lettre se retouche dans sa propre zone de saisie, le bouton reste masqué.
  const quiet = computed(() => (phone.value && ["settings", "notifications"].includes(String(route.name))) || route.name === "preparation");
  // Le bouton flottant se cache quand un autre panneau, les filtres ou le sélecteur de date sont ouverts.
  const fabHidden = computed(() => (openLayerKind.value !== null && openLayerKind.value !== "assistant") || pickerOpen.value > 0);
  return { page, quiet, fabHidden };
}

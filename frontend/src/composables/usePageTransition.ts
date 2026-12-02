import { reactive, watch } from "vue";

import type { Transform } from "../components/FaceTransform.vue";

// Les pages qui chargent des données (docs/61 §2) : à l'arrivée sur la page, si les données ne
// sont pas là après 1 s, l'écran se grise avec le visage du 1 au centre, l'œil et la bille
// qui pulsent (docs/123 §2, T) ; dès qu'elles arrivent, le voile s'efface, après 1,2 s au moins
// (docs/63 §3). Depuis la 0.96.0, le visage prend l'objet de la page (`face`, docs/123,
// complément) ; les Actualités et les Formations gardent le visage qui pulse.
export const PAGE_TRANSITIONS: Record<string, { label: string; face?: Transform }> = {
  today: { label: "Aujourd’hui", face: "today" },
  offers: { label: "Offres", face: "offers" },
  applications: { label: "Suivi", face: "applications" },
  insights: { label: "Bilan", face: "insights" },
  "bilan-orp": { label: "Bilan", face: "insights" },
  "orp-month": { label: "Suivi ORP", face: "applications" },
  alerts: { label: "Alertes", face: "alerts" },
  "received-alerts": { label: "Alertes", face: "alerts" },
  "orp-meeting": { label: "Rendez-vous", face: "orp-meeting" },
  profile: { label: "Profil", face: "profile" },
  settings: { label: "Réglages", face: "settings" },
  trainings: { label: "Formations" },
};
// Rien avant 1 s, puis l'attente jusqu'à 10 s (MODIFICATIONS du 9 novembre, §15) ; ensuite la page montre ses
// blocs gris.
const SHOW_AFTER_MS = 1000;
// Plus lente (docs/63 §3) : le temps de voir le visage.
const SHOW_AT_LEAST_MS = 1200;
const GIVE_UP_MS = 10_000;

export const pageTransition = reactive({ page: null as string | null, shown: false });
let ready = true;
// Le voile seulement au tout premier chargement de l'application (planche « vide et chargement ») ;
// ensuite chaque page montre ses blocs gris : un seul système de chargement (ISO 9241-110).
let firstLoad = true;
let shownAt = 0;
const timers: ReturnType<typeof setTimeout>[] = [];

function clear(): void {
  timers.splice(0).forEach(clearTimeout);
}
function hide(): void {
  clear();
  pageTransition.shown = false;
  pageTransition.page = null;
}

// À l'arrivée sur une page (le routeur l'appelle quand le nom de la page change).
export function startPage(name: string | null): void {
  clear();
  const first = firstLoad;
  firstLoad = false;
  if (!first || !name || !(name in PAGE_TRANSITIONS)) {
    hide();
    ready = true;
    return;
  }
  ready = false;
  pageTransition.page = name;
  pageTransition.shown = false;
  timers.push(
    setTimeout(() => {
      if (ready) return;
      pageTransition.shown = true;
      shownAt = Date.now();
    }, SHOW_AFTER_MS),
    setTimeout(hide, GIVE_UP_MS),
  );
}

// Pour les tests : comme au lancement de l'application.
export function resetFirstLoad(): void {
  firstLoad = true;
}

// La page dit que ses données sont là.
export function pageReady(name: string): void {
  if (pageTransition.page !== name || ready) return;
  ready = true;
  if (!pageTransition.shown) return hide();
  clear();
  timers.push(setTimeout(hide, Math.max(0, SHOW_AT_LEAST_MS - (Date.now() - shownAt))));
}

// Dans une page : prévient dès que ses données sont chargées.
export function usePageReady(name: string, isReady: () => boolean): void {
  watch(isReady, (now) => now && pageReady(name), { immediate: true });
}

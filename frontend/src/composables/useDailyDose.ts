import { computed, ref } from "vue";

import { api, type Offer, type Today } from "../api/client";

// Le tri du jour (docs/regles-ecrans.md §7, décision de Kevin du 9.12) : 3 offres au plus, même quand le mois ORP est
// en retard, fixées par le serveur à la première ouverture du jour (heure de Zurich) ; le téléphone et l'ordinateur
// lisent la même liste (/api/triage). Une offre déjà triée y reste avec son statut, en tête : le tri reprend à la
// suivante. Partagé par Aujourd'hui, la page « Trier les offres » et l'assistant.

// Une offre pas encore triée : sans statut (tests) ou encore à examiner.
export function isUnsorted(offer: Offer): boolean {
  return !offer.status || offer.status === "new" || offer.status === "to_review";
}

// Les offres déjà triées d'abord, dans l'ordre du serveur, puis celles qui restent.
export function triageOrder(offers: Offer[]): Offer[] {
  return [...offers.filter((o) => !isUnsorted(o)), ...offers.filter(isUnsorted)];
}

// Le tri à faire : une offre de la liste du jour pas encore triée, pas de pause. Le jour de repos ne bloque jamais le
// tri (planche AujourdhuiOrdinateurV2, état is_repos) : il change seulement le ton d'Aujourd'hui et coupe les rappels.
export function isTriagePending(today: Today | null, dose: Offer[]): boolean {
  return !today?.rhythm?.pause_until && dose.some(isUnsorted);
}

// La liste du jour, telle que le serveur l'a fixée.
export async function loadTriageDay(): Promise<Offer[]> {
  const { data } = await api.GET("/api/triage");
  return triageOrder(data?.offers ?? []);
}

export function useDailyDose() {
  const today = ref<Today | null>(null);
  const dose = ref<Offer[]>([]);
  const loaded = ref(false);
  // Les offres du jour encore à trier : le nombre de la ligne « Trier » d'Aujourd'hui.
  const left = computed(() => dose.value.filter(isUnsorted).length);
  const triagePending = computed(() => isTriagePending(today.value, dose.value));

  async function load(): Promise<void> {
    const [day, offers] = await Promise.all([api.GET("/api/today"), loadTriageDay()]);
    today.value = day.data ?? null;
    dose.value = offers;
    loaded.value = true;
  }

  return { today, dose, left, triagePending, loaded, load };
}

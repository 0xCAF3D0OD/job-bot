import { computed, ref, watch, type Ref } from "vue";

import { api, type Offer } from "../api/client";
import { isUnsorted } from "./useDailyDose";
import { offerUndo } from "./useUndo";

// Le tri des offres du jour, une par une (lot du 11 novembre au soir, PR 45 et 49) : la page « Trier les offres » et le
// l'éventail en petit d'Aujourd'hui sur ordinateur trient de la même façon. La pile ne change pas pendant le tri ; « Garder »
// passe l'offre à l'état « Gardée » (`later`, décision de Kevin du 11 novembre), « Écarter » à `ignored` ; rien ne
// part au serveur avant la fin des 6 secondes d'« Annuler ».
// La liste du jour est fixée par le serveur (/api/triage, 9.12) : les offres déjà triées sont en tête et le tri reprend
// à la première encore à examiner, après un rechargement comme sur l'autre appareil. Le choix est noté tout de suite
// sur l'offre (son statut), pour qu'un éventail recréé (fenêtre réduite puis agrandie) reprenne au même endroit.
export type TriageChoice = "keep" | "dismiss";

export function useTriage(dose: Ref<Offer[]>, moved: () => void = () => {}) {
  const queue = ref<Offer[]>([]);
  const index = ref(0);
  const started = ref(false);
  watch(
    () => dose.value.map((o) => o.id).join(","),
    () => {
      if (started.value) return;
      queue.value = [...dose.value];
      const first = queue.value.findIndex(isUnsorted);
      index.value = first < 0 ? queue.value.length : first;
    },
    { immediate: true },
  );
  const total = computed(() => queue.value.length);
  const current = computed(() => queue.value[index.value] ?? null);
  const remaining = computed(() => Math.max(0, total.value - index.value - 1));
  const finished = computed(() => total.value > 0 && index.value >= total.value);
  // Gardées et écartées d'après le statut des offres : justes aussi après un rechargement.
  const kept = computed(() => queue.value.filter((o) => !isUnsorted(o) && o.status !== "ignored"));
  const dismissed = computed(() => queue.value.filter((o) => o.status === "ignored").length);

  function decide(choice: TriageChoice): void {
    const offer = current.value;
    if (!offer) return;
    const at = index.value;
    const before = offer.status;
    const status = choice === "keep" ? "later" : "ignored";
    started.value = true;
    offer.status = status;
    index.value = at + 1;
    moved();
    void offerUndo({
      message: choice === "keep" ? "Offre gardée dans tes candidatures" : "Offre écartée",
      commit: async (keepalive) => {
        const { response } = await api.PATCH("/api/offers/{offer_id}/status", {
          params: { path: { offer_id: offer.id } },
          body: { status },
          keepalive,
        });
        return response.ok;
      },
      restore: () => {
        offer.status = before;
        index.value = at;
        moved();
      },
    });
  }

  return { queue, index, total, current, remaining, finished, kept, dismissed, decide };
}

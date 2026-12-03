import { onUnmounted, ref, type Ref } from "vue";

import { api } from "../api/client";

// « Collecter maintenant » de Candidatures vide (réponse de Kevin du 2.12.2026, CandidaturesVideAlertes) : le même
// lancement que dans les Réglages (POST /api/alerts/refresh), suivi jusqu'à la fin de la collecte.
// - pendant la collecte : le bouton dit « Collecte en cours… », désactivé (aria-busy) ;
// - fin réussie : la liste est relue (`reload`) ; des offres arrivées la remplissent, sans message ; sinon la barre
//   noire « Aucune nouvelle offre pour l'instant » ;
// - échec (refus du serveur, collecte en échec, ou pas de fin dans COLLECT_WAIT_MS) : la barre noire « La collecte
//   n'a pas abouti » avec « Réessayer ».
// La fin se lit dans /api/status : la dernière collecte réussie ou en échec change par rapport à celle d'avant
// l'appui. Le message partagé de useCollect (la bulle d'App) n'est pas utilisé ici : une seule annonce.
export const COLLECT_POLL_MS = 5000;
export const COLLECT_WAIT_MS = 5 * 60 * 1000;
export const COLLECT_BAR_MS = 6000;

export type CollectBar = { text: string; retry: boolean } | null;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function lastRuns(): Promise<{ success: string | null; failure: string | null } | null> {
  const { data } = await api.GET("/api/status");
  return data ? { success: data.collect.last_success_at, failure: data.collect.last_failure_at } : null;
}

// Le suivi sans composant (OffersView le charge à part, au premier appui : limite de poids de la page). `stop` arrête le
// suivi et le compte de la barre ; useCollectWatch l'appelle quand le composant disparaît.
export function collectWatch(reload: () => Promise<boolean>, collecting: Ref<boolean>, bar: Ref<CollectBar>) {
  let alive = true;
  let barTimer: ReturnType<typeof setTimeout> | undefined;

  function show(text: string, retry: boolean): void {
    bar.value = { text, retry };
    holdBar(false);
  }
  // Le compte s'arrête tant que la souris ou le focus est sur la barre, comme les autres barres noires.
  function holdBar(held: boolean): void {
    clearTimeout(barTimer);
    if (!held && bar.value) barTimer = setTimeout(() => (bar.value = null), COLLECT_BAR_MS);
  }

  async function collect(): Promise<void> {
    if (collecting.value) return;
    collecting.value = true;
    bar.value = null;
    try {
      const before = await lastRuns().catch(() => null);
      const { data } = await api.POST("/api/alerts/refresh");
      if (!data) {
        show("La collecte n’a pas abouti", true);
        return;
      }
      const deadline = Date.now() + COLLECT_WAIT_MS;
      while (alive && Date.now() < deadline) {
        await wait(COLLECT_POLL_MS);
        const now = await lastRuns().catch(() => null);
        if (!now) continue;
        if (now.failure && now.failure !== before?.failure) {
          show("La collecte n’a pas abouti", true);
          return;
        }
        if (now.success && now.success !== before?.success) {
          const arrived = await reload();
          if (!arrived) show("Aucune nouvelle offre pour l’instant", false);
          return;
        }
      }
      if (alive) show("La collecte n’a pas abouti", true);
    } catch {
      show("La collecte n’a pas abouti", true);
    } finally {
      collecting.value = false;
    }
  }

  function retry(): void {
    bar.value = null;
    void collect();
  }

  function stop(): void {
    alive = false;
    clearTimeout(barTimer);
  }

  return { collect, retry, holdBar, stop };
}

export type CollectWatch = ReturnType<typeof collectWatch>;

export function useCollectWatch(reload: () => Promise<boolean>) {
  const collecting = ref(false);
  const bar = ref<CollectBar>(null);
  const watcher = collectWatch(reload, collecting, bar);
  onUnmounted(watcher.stop);
  return { collecting, bar, ...watcher };
}

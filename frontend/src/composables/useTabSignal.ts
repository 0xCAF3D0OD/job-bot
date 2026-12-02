import { ref } from "vue";

import { ACCOUNT_CHANGED_EVENT, shownAccountTag } from "../api/accountTag";
import { api } from "../api/client";

// Le signal entre onglets (bug 7 de l'audit du 1.12 ; décision de Kevin du 2.12, docs/decisions/2026-12-02-1120-
// signal-onglets.md, point B). Un onglet qui connecte ou déconnecte un compte le dit aux autres par un
// BroadcastChannel, ou à défaut par l'événement « storage ». Le message ne porte que son type, aucune donnée du
// compte : chaque onglet relit /api/auth/me et compare avec le compte qu'il affiche. S'il a changé, la barre
// « Ton compte a changé dans un autre onglet. » s'affiche, jusqu'à ce qu'on recharge ; après une déconnexion,
// « Tu t'es déconnecté dans un autre onglet. ». Rien ne se recharge tout seul : le texte tapé reste à l'écran (D).
export type TabChange = "compte" | "deconnexion";
type Signal = "connexion" | "deconnexion";

const CHANNEL = "joba1-compte";
// L'événement « storage » ne part que si la valeur change : l'heure la rend unique.
const STORAGE_KEY = "joba1-compte-signal";

const change = ref<TabChange | null>(null);
let channel: BroadcastChannel | null = null;
let started = false;
let checking: Promise<void> | null = null;

function openChannel(): BroadcastChannel | null {
  if (channel) return channel;
  if (typeof BroadcastChannel === "undefined") return null;
  try {
    channel = new BroadcastChannel(CHANNEL);
  } catch {
    channel = null;
  }
  return channel;
}

// Prévenir les autres onglets ; celui-ci ne reçoit pas son propre message.
export function announce(type: Signal): void {
  const open = openChannel();
  if (open) {
    open.postMessage({ type });
    return;
  }
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, `${type}:${Date.now()}`);
  } catch {
    // Stockage refusé : les autres onglets le verront à leur prochaine écriture (409).
  }
}

// Relire le compte connecté et le comparer à celui de l'onglet. Un onglet sans compte affiché (page de connexion)
// n'a rien à comparer.
export async function check(): Promise<void> {
  const shown = shownAccountTag();
  if (!shown || change.value) return;
  checking ??= (async () => {
    try {
      const { data } = await api.GET("/api/auth/me");
      if (!data) return;
      if (!data.authenticated) change.value = "deconnexion";
      else if (data.account_tag && data.account_tag !== shown) change.value = "compte";
    } catch {
      // Hors ligne : la prochaine écriture le dira.
    } finally {
      checking = null;
    }
  })();
  await checking;
}

function onMessage(): void {
  void check();
}
function onStorage(event: StorageEvent): void {
  if (event.key === STORAGE_KEY) void check();
}
// Une connexion faite ailleurs sans ce signal (lien d'accès, Google, Apple) : vérifiée au retour sur l'onglet.
function onVisible(): void {
  if (document.visibilityState === "visible") void check();
}
// Le serveur a refusé une écriture : le compte connecté n'est plus celui de l'onglet.
function onRefused(): void {
  if (!change.value) change.value = "compte";
  void check();
}

export function useTabSignal() {
  function start(): void {
    if (started) return;
    started = true;
    const open = openChannel();
    open?.addEventListener("message", onMessage);
    globalThis.addEventListener?.("storage", onStorage);
    globalThis.addEventListener?.(ACCOUNT_CHANGED_EVENT, onRefused);
    globalThis.document?.addEventListener("visibilitychange", onVisible);
  }
  function stop(): void {
    if (!started) return;
    started = false;
    channel?.removeEventListener("message", onMessage);
    channel?.close();
    channel = null;
    globalThis.removeEventListener?.("storage", onStorage);
    globalThis.removeEventListener?.(ACCOUNT_CHANGED_EVENT, onRefused);
    globalThis.document?.removeEventListener("visibilitychange", onVisible);
  }
  return { change, start, stop };
}

// Tests : repartir d'un état neuf.
export function resetTabSignal(): void {
  change.value = null;
  checking = null;
}

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const GET = vi.fn();
vi.mock("../api/client", async (original) => {
  const real = await original<typeof import("../api/client")>();
  return { ...real, api: { GET: (...a: unknown[]) => GET(...a) } };
});

import { ACCOUNT_CHANGED_EVENT, setAccountTag } from "../api/accountTag";
import { announce, check, resetTabSignal, useTabSignal } from "./useTabSignal";

// Le signal entre onglets (bug 7, décision du 2.12, point B) : le message ne porte que son type ; l'onglet relit
// /api/auth/me et compare avec le compte qu'il affiche.
describe("signal entre onglets", () => {
  beforeEach(() => {
    resetTabSignal();
    setAccountTag("lea");
  });
  afterEach(() => {
    useTabSignal().stop();
    setAccountTag(null);
    GET.mockReset();
  });

  it("un autre compte connecté : « compte » ; déconnecté : « deconnexion » ; le même compte : rien", async () => {
    const { change } = useTabSignal();
    GET.mockResolvedValue({ data: { authenticated: true, account_tag: "lea" } });
    await check();
    expect(change.value).toBeNull();
    GET.mockResolvedValue({ data: { authenticated: true, account_tag: "antonio" } });
    await check();
    expect(change.value).toBe("compte");
    resetTabSignal();
    GET.mockResolvedValue({ data: { authenticated: false, account_tag: null } });
    await check();
    expect(change.value).toBe("deconnexion");
  });

  it("sans compte affiché (page de connexion), rien n’est comparé", async () => {
    setAccountTag(null);
    await check();
    expect(GET).not.toHaveBeenCalled();
  });

  it("le message envoyé ne porte que son type, aucune donnée du compte", () => {
    const posted: unknown[] = [];
    class FakeChannel {
      postMessage(message: unknown) {
        posted.push(message);
      }
      addEventListener() {}
      removeEventListener() {}
      close() {}
    }
    vi.stubGlobal("BroadcastChannel", FakeChannel);
    useTabSignal().stop();
    announce("connexion");
    expect(posted).toEqual([{ type: "connexion" }]);
    vi.unstubAllGlobals();
  });

  it("sans BroadcastChannel, l’événement « storage » d’un autre onglet déclenche la vérification", async () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const { change, start } = useTabSignal();
    start();
    GET.mockResolvedValue({ data: { authenticated: true, account_tag: "antonio" } });
    window.dispatchEvent(new StorageEvent("storage", { key: "joba1-compte-signal", newValue: "connexion:1" }));
    await vi.waitFor(() => expect(change.value).toBe("compte"));
    vi.unstubAllGlobals();
  });

  it("une écriture refusée par le serveur (409) affiche la barre", async () => {
    const { change, start } = useTabSignal();
    start();
    GET.mockResolvedValue({ data: { authenticated: true, account_tag: "antonio" } });
    window.dispatchEvent(new Event(ACCOUNT_CHANGED_EVENT));
    expect(change.value).toBe("compte");
  });
});

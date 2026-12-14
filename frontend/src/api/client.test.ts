import { afterEach, describe, expect, it, vi } from "vitest";

import { ACCOUNT_CHANGED_EVENT, ACCOUNT_HEADER, api, BACKGROUND, DEMO_REFUSED_EVENT, MAINTENANCE_EVENT, MAINTENANCE_READ_EVENT, PROFILE_HEADER, PROFILE_KEY, setAccountTag, UNAUTHORIZED_EVENT } from "./client";

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("en-tête du profil d’essai", () => {
  it("envoie le profil choisi, rien pour le principal", async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response("{}", { headers: { "Content-Type": "application/json" } })));
    vi.stubGlobal("fetch", fetch);
    await api.GET("/api/profiles", { fetch });
    expect((fetch.mock.calls[0] as unknown as [Request])[0].headers.get(PROFILE_HEADER)).toBeNull();
    localStorage.setItem(PROFILE_KEY, "7");
    await api.GET("/api/profiles", { fetch });
    expect((fetch.mock.calls[1] as unknown as [Request])[0].headers.get(PROFILE_HEADER)).toBe("7");
  });
});

describe("session expirée", () => {
  it("un 401 hors /api/auth prévient l’application", async () => {
    const listener = vi.fn();
    window.addEventListener(UNAUTHORIZED_EVENT, listener);
    const answer = (status: number) => () => Promise.resolve(new Response("{}", { status, headers: { "Content-Type": "application/json" } }));
    await api.GET("/api/orp", { fetch: vi.fn(answer(401)) });
    expect(listener).toHaveBeenCalledTimes(1);
    await api.GET("/api/auth/me", { fetch: vi.fn(answer(401)) });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(UNAUTHORIZED_EVENT, listener);
  });
});

// Réponse simulée, passée à la requête (le client garde le fetch de son démarrage).
function respond(status: number, body: unknown): { fetch: typeof fetch } {
  return { fetch: async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }) };
}

describe("démo publique (docs/72)", () => {
  it("annonce une écriture refusée par la démo, avec son message", async () => {
    const heard: string[] = [];
    const listener = (event: Event) => heard.push(String((event as CustomEvent<string>).detail));
    window.addEventListener(DEMO_REFUSED_EVENT, listener);
    const { response, error } = await api.PUT("/api/applications/{application_id}/job-room", {
      params: { path: { application_id: 1 } },
      ...respond(403, { detail: "Dans la démo, rien n’est enregistré.", demo: true }),
    });
    expect(response.status).toBe(403);
    // La réponse reste lisible par la page qui a fait la demande.
    expect(error).toEqual({ detail: "Dans la démo, rien n’est enregistré.", demo: true });
    // Un autre refus (droits, connexion) n'est pas pris pour la démo.
    await api.PUT("/api/applications/{application_id}/job-room", {
      params: { path: { application_id: 1 } },
      ...respond(403, { detail: "réservé à l’exploitant" }),
    });
    window.removeEventListener(DEMO_REFUSED_EVENT, listener);
    expect(heard).toEqual(["Dans la démo, rien n’est enregistré."]);
  });
});

describe("maintenance (docs/79)", () => {
  it("la page d’attente pour une maintenance, pas pour une autre erreur", async () => {
    const heard: (string | null)[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<string | null>).detail);
    window.addEventListener(MAINTENANCE_EVENT, listener);
    // /api/maintenance : aucune maintenance en cours.
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ active: false, mode: "complete", message: null, bypass: false }), { status: 200 })));
    await api.GET("/api/orp", respond(503, { detail: "…", maintenance: true, message: "Dix minutes" }));
    // Une IA indisponible (503 de la route), une requête annulée : pas de maintenance.
    await api.GET("/api/orp", respond(503, { detail: "IA momentanément indisponible, réessayer" }));
    await expect(
      api.GET("/api/orp", { fetch: () => Promise.reject(new DOMException("annulée", "AbortError")) }),
    ).rejects.toThrow();
    window.removeEventListener(MAINTENANCE_EVENT, listener);
    expect(heard).toEqual(["Dix minutes"]);
  });

  it("serveur qui ne répond pas ou 502 : la page d’attente seulement si /api/maintenance l’annonce (audit du 14.12, n° 55)", async () => {
    const heard: (string | null)[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<string | null>).detail);
    window.addEventListener(MAINTENANCE_EVENT, listener);
    const state = { active: false, mode: "complete", message: null as string | null, bypass: false };
    const ask = vi.fn(async () => new Response(JSON.stringify(state), { status: 200 }));
    vi.stubGlobal("fetch", ask);
    // L'API ne répond plus, sans maintenance : la page garde son erreur (« Pas de connexion »).
    await expect(api.GET("/api/orp", { fetch: () => Promise.reject(new TypeError("Failed to fetch")) })).rejects.toThrow();
    await api.GET("/api/orp", { fetch: async () => new Response("", { status: 502 }) });
    await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(2));
    expect(heard).toEqual([]);
    // /api/maintenance injoignable : pas de page d'attente non plus.
    ask.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await api.GET("/api/orp", { fetch: async () => new Response("", { status: 504 }) });
    expect(heard).toEqual([]);
    // Une mise à jour en cours : la page d'attente.
    state.active = true;
    await api.GET("/api/orp", { fetch: async () => new Response("", { status: 502 }) });
    // Caddy pendant le redémarrage de l'API : sa réponse « en maintenance ».
    ask.mockResolvedValueOnce(new Response(JSON.stringify({ maintenance: true, message: null }), { status: 503 }));
    await expect(api.GET("/api/orp", { fetch: () => Promise.reject(new TypeError("Failed to fetch")) })).rejects.toThrow();
    await vi.waitFor(() => expect(heard).toEqual([null, null]));
    window.removeEventListener(MAINTENANCE_EVENT, listener);
  });

  it("hors ligne, pas de page d’attente : la page montre « Connexion perdue » (maquette ErreurConnexion)", async () => {
    const heard: (string | null)[] = [];
    const listener = (event: Event) => heard.push((event as CustomEvent<string | null>).detail);
    window.addEventListener(MAINTENANCE_EVENT, listener);
    const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await expect(api.GET("/api/orp", { fetch: () => Promise.reject(new TypeError("Failed to fetch")) })).rejects.toThrow();
    online.mockRestore();
    window.removeEventListener(MAINTENANCE_EVENT, listener);
    expect(heard).toEqual([]);
  });
});

describe("maintenance en lecture seule (docs/80)", () => {
  it("une écriture refusée prévient sans poser la page d’attente", async () => {
    const waiting = vi.fn();
    const read: (string | null)[] = [];
    const listener = (event: Event) => read.push((event as CustomEvent<string | null>).detail);
    window.addEventListener(MAINTENANCE_EVENT, waiting);
    window.addEventListener(MAINTENANCE_READ_EVENT, listener);
    await api.POST("/api/inbox/read-all", respond(503, { detail: "…", maintenance: true, mode: "lecture", message: "Sauvegarde" }));
    window.removeEventListener(MAINTENANCE_EVENT, waiting);
    window.removeEventListener(MAINTENANCE_READ_EVENT, listener);
    expect(read).toEqual(["Sauvegarde"]);
    expect(waiting).not.toHaveBeenCalled();
  });
});

describe("écriture de la page elle-même (docs/81)", () => {
  it("refusée par une maintenance en lecture seule, elle est abandonnée sans message", async () => {
    const read = vi.fn();
    window.addEventListener(MAINTENANCE_READ_EVENT, read);
    const refusal = { detail: "…", maintenance: true, mode: "lecture", message: null };
    await api.POST("/api/inbox/read-all", { ...BACKGROUND, ...respond(503, refusal) });
    expect(read).not.toHaveBeenCalled();
    await api.POST("/api/inbox/read-all", respond(503, refusal));
    expect(read).toHaveBeenCalledTimes(1);
    window.removeEventListener(MAINTENANCE_READ_EVENT, read);
  });
});

describe("compte de l’onglet (bug 7, décision du 2.12, point A)", () => {
  afterEach(() => setAccountTag(null));

  it("chaque écriture porte l’identifiant du compte affiché, jamais une lecture", async () => {
    const fetch = vi.fn(() => Promise.resolve(new Response("{}", { headers: { "Content-Type": "application/json" } })));
    setAccountTag("abc123");
    await api.GET("/api/profiles", { fetch });
    await api.PUT("/api/settings", { body: {} as never, fetch });
    const sent = fetch.mock.calls.map((call) => (call as unknown as [Request])[0].headers.get(ACCOUNT_HEADER));
    expect(sent).toEqual([null, "abc123"]);
  });

  it("un 409 « compte_change » prévient l’onglet ; un autre 409 non", async () => {
    const listener = vi.fn();
    window.addEventListener(ACCOUNT_CHANGED_EVENT, listener);
    await api.PUT("/api/settings", { body: {} as never, ...respond(409, { detail: "compte_change" }) });
    expect(listener).toHaveBeenCalledTimes(1);
    await api.PUT("/api/settings", { body: {} as never, ...respond(409, { detail: "déjà pris" }) });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(ACCOUNT_CHANGED_EVENT, listener);
  });
});

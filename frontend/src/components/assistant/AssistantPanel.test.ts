import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { useAssistant } from "../../composables/useAssistant";
import { DATA_CHANGED_EVENT } from "../../composables/useDataChanged";
import AssistantPanel from "./AssistantPanel.vue";

const GET = vi.fn();
const POST = vi.fn();
const DELETE = vi.fn();
vi.mock("../../api/client", async (original) => ({
  ...(await original<typeof import("../../api/client")>()),
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a), DELETE: (...a: unknown[]) => DELETE(...a) },
}));
// Une seule instance à la fois : le panneau d'un test précédent ne doit pas répondre au suivant.
enableAutoUnmount(afterEach);
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const proposal = {
  id: 7,
  kind: "offer_status",
  label: "Passer « Cloud Architect » (Jura Data SA) en Plus tard",
  state: "proposed",
  created_at: "2026-10-15T10:00:00Z",
};

// Réponse SSE minimale : un seul morceau, lu par getReader().
function stream(...events: [string, unknown][]) {
  const body = events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join("");
  let sent = false;
  return {
    ok: true,
    status: 200,
    body: {
      getReader: () => ({
        read: () => {
          if (sent) return Promise.resolve({ done: true, value: undefined });
          sent = true;
          return Promise.resolve({ done: false, value: new TextEncoder().encode(body) });
        },
      }),
    },
  };
}

async function mountPanel(extra: Record<string, unknown> = {}) {
  GET.mockImplementation((path: string) =>
    Promise.resolve({ data: path === "/api/assistant/status" ? { available: true, model: "x" } : (extra[path] ?? []) }),
  );
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
  await router.push("/candidatures/offres");
  const assistant = useAssistant();
  assistant.available.value = true;
  assistant.open.value = true;
  const wrapper = mount(AssistantPanel, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
}

describe("AssistantPanel, « + » (PR 19)", () => {
  it("« Joindre mon CV » met le CV sous la question ; il part avec elle (document_id), puis la zone se vide", async () => {
    const fetch = vi.fn(() => Promise.resolve(stream(["done", { conversation_id: 3 }])));
    vi.stubGlobal("fetch", fetch);
    const wrapper = await mountPanel({
      "/api/documents": [
        { id: 4, filename: "Ancien.pdf", kind: "cv", uploaded_at: "2026-01-01T00:00:00Z" },
        { id: 9, filename: "CV_fictif01.pdf", kind: "cv", uploaded_at: "2026-11-02T00:00:00Z" },
        { id: 5, filename: "Certificat.pdf", kind: "certificate", uploaded_at: "2026-11-05T00:00:00Z" },
      ],
    });
    // Le CV se lit avec les discussions récentes, à l'ouverture du panneau.
    useAssistant().open.value = false;
    await flushPromises();
    useAssistant().open.value = true;
    await flushPromises();
    await wrapper.get("[data-test=composer-plus]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[data-test=composer-item-cv]").text()).toContain("CV_fictif01.pdf");
    await wrapper.get("[data-test=composer-item-cv]").trigger("click");
    expect(wrapper.get(".composer-file").text()).toContain("CV_fictif01.pdf");
    await wrapper.get("[data-test=composer-input]").setValue("Relis mon CV");
    await wrapper.get("[data-test=composer-send]").trigger("click");
    await flushPromises();
    const body = JSON.parse((fetch.mock.calls[0] as unknown as [string, { body: string }])[1].body);
    expect(body.focus).toEqual({ document_id: 9 });
    expect(wrapper.find(".composer-file").exists()).toBe(false);
  });
});

describe("AssistantPanel, propositions (docs/52)", () => {
  it("affiche la proposition, la fait sur « Confirmer », puis propose « Annuler »", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(
          stream(
            ["conversation", { id: 3, title: "Trie" }],
            ["text", { text: "Je te propose de la mettre de côté." }],
            ["action", proposal],
            ["done", {}],
          ),
        ),
      ),
    );
    const changed = vi.fn();
    globalThis.addEventListener(DATA_CHANGED_EVENT, changed);
    const wrapper = await mountPanel();
    await wrapper.find("[data-test=composer-input]").setValue("Trie mes offres");
    await wrapper.find("[data-test=composer-send]").trigger("click");
    // Le flux se lit en plusieurs tours de boucle.
    for (let i = 0; i < 50 && !wrapper.find("[data-test=assistant-action]").exists(); i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await flushPromises();
    }

    // La mascotte (docs/97) : dans l'en-tête et devant la réponse, pas devant la question.
    expect(wrapper.find(".assistant-head [data-test=assistant-mascot]").exists()).toBe(true);
    expect(wrapper.find(".assistant-line.assistant [data-test=assistant-mascot]").exists()).toBe(true);
    expect(wrapper.find(".assistant-line.user [data-test=assistant-mascot]").exists()).toBe(false);
    expect(wrapper.find("[data-test=assistant-mascot]").attributes("aria-hidden")).toBe("true");

    const card = wrapper.find("[data-test=assistant-action]");
    expect(card.text()).toContain("Passer « Cloud Architect » (Jura Data SA) en Plus tard");
    expect(POST).not.toHaveBeenCalled();

    POST.mockResolvedValue({ data: { ...proposal, state: "done", note: null } });
    await card.find("[data-test=assistant-action-confirm]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/assistant/actions/{action_id}/confirm", { params: { path: { action_id: 7 } } });
    expect(wrapper.find("[data-test=assistant-action]").text()).toContain("Fait.");
    expect(wrapper.find("[data-test=assistant-action-undo]").exists()).toBe(true);
    expect(changed).toHaveBeenCalledOnce();
    globalThis.removeEventListener(DATA_CHANGED_EVENT, changed);
  });

  it("une discussion rouverte remet chaque proposition sous sa réponse, avec son état", async () => {
    const wrapper = await mountPanel();
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data: path.endsWith("{conversation_id}")
          ? {
              id: 3,
              title: "Trie",
              updated_at: "2026-10-15T10:01:00Z",
              messages: [
                { id: 1, role: "user", content: "Trie", created_at: "2026-10-15T09:59:00Z" },
                { id: 2, role: "assistant", content: "Voilà.", created_at: "2026-10-15T10:00:30Z" },
              ],
              actions: [{ ...proposal, state: "stale", note: null }],
            }
          : [{ id: 3, title: "Trie", updated_at: "2026-10-15T10:01:00Z" }],
      }),
    );
    // Discussions récentes rechargées, puis « Trie » rouverte.
    useAssistant().open.value = false;
    await flushPromises();
    useAssistant().open.value = true;
    await flushPromises();
    await wrapper.find("[data-test=assistant-recent]").trigger("click");
    await flushPromises();
    const lines = wrapper.findAll(".assistant-line");
    expect(lines[1]!.find("[data-test=assistant-action]").text()).toContain("rien n’a été changé");
    expect(wrapper.find("[data-test=assistant-action-confirm]").exists()).toBe(false);
  });
});

describe("AssistantPanel, effacer la discussion (règles §4, menu « ⋯ »)", () => {
  it("« Effacer la discussion » se confirme sur place ; « Garder » n’efface rien", async () => {
    const wrapper = await mountPanel();
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data: path.endsWith("{conversation_id}")
          ? {
              id: 3,
              title: "Trie",
              updated_at: "2026-10-15T10:01:00Z",
              messages: [{ id: 1, role: "user", content: "Trie", created_at: "2026-10-15T09:59:00Z" }],
              actions: [],
            }
          : [{ id: 3, title: "Trie", updated_at: "2026-10-15T10:01:00Z" }],
      }),
    );
    useAssistant().open.value = false;
    await flushPromises();
    useAssistant().open.value = true;
    await flushPromises();
    await wrapper.find("[data-test=assistant-recent]").trigger("click");
    await flushPromises();
    const more = wrapper.find("[data-test=assistant-more]");
    expect(more.attributes("aria-label")).toBe("Plus d’actions sur la discussion");

    await more.trigger("click");
    await wrapper.find("[data-test=assistant-erase]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(true);
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(DELETE).not.toHaveBeenCalled();

    await wrapper.find("[data-test=assistant-more]").trigger("click");
    await wrapper.find("[data-test=assistant-erase]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/assistant/conversations/{conversation_id}", { params: { path: { conversation_id: 3 } } });
    expect(wrapper.find(".assistant-line").exists()).toBe(false);
  });
});

describe("AssistantPanel, les visages de la mascotte (docs/99)", () => {
  // Un flux qu'on fait avancer à la main : chaque appel à `push` envoie un morceau, `end` le ferme.
  function manualStream() {
    const pending: ((chunk: { done: boolean; value?: Uint8Array }) => void)[] = [];
    const queue: { done: boolean; value?: Uint8Array }[] = [];
    const deliver = (chunk: { done: boolean; value?: Uint8Array }) => {
      const waiter = pending.shift();
      if (waiter) waiter(chunk);
      else queue.push(chunk);
    };
    return {
      response: {
        ok: true,
        status: 200,
        body: {
          getReader: () => ({
            read: () => {
              const next = queue.shift();
              return next ? Promise.resolve(next) : new Promise((resolve) => pending.push(resolve));
            },
          }),
        },
      },
      push: (event: string, data: unknown) =>
        deliver({ done: false, value: new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`) }),
      end: () => deliver({ done: true }),
    };
  }
  const mood = (wrapper: Awaited<ReturnType<typeof mountPanel>>, selector: string) =>
    wrapper.find(`${selector} [data-test=assistant-mascot]`).attributes("data-mood");

  it("réfléchit pendant la réponse, a trouvé à l’arrivée, puis revient à l’écoute", async () => {
    const first = manualStream();
    const second = manualStream();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(first.response).mockResolvedValueOnce(second.response));
    const wrapper = await mountPanel();
    expect(mood(wrapper, ".assistant-head")).toBe("listening");

    await wrapper.find("[data-test=composer-input]").setValue("Où en est ma semaine ?");
    await wrapper.find("[data-test=composer-send]").trigger("click");
    await flushPromises();
    expect(mood(wrapper, ".assistant-head")).toBe("thinking");
    expect(mood(wrapper, "[data-test=assistant-waiting]")).toBe("thinking");
    // Pas de bulle vide (lot 11.3) : trois points et « L'Assistant écrit… » pour le lecteur d'écran.
    expect(wrapper.find(".assistant-line.assistant:not(.assistant-waiting)").exists()).toBe(false);
    expect(wrapper.findAll(".assistant-bubble:not(.assistant-dots)")).toHaveLength(0);
    const waiting = wrapper.find("[data-test=assistant-waiting]");
    expect(waiting.attributes("role")).toBe("status");
    expect(waiting.findAll(".assistant-dots > span")).toHaveLength(3);
    expect(waiting.find(".visually-hidden").text()).toBe("L’Assistant écrit…");

    first.push("text", { text: "Il te reste 2 candidatures." });
    await flushPromises();
    expect(mood(wrapper, ".assistant-line.assistant")).toBe("thinking");
    expect(wrapper.find("[data-test=assistant-waiting]").exists()).toBe(false);

    vi.useFakeTimers();
    first.end();
    await flushPromises();
    expect(mood(wrapper, ".assistant-head")).toBe("found");
    expect(mood(wrapper, ".assistant-line.assistant")).toBe("found");
    vi.advanceTimersByTime(2000);
    await flushPromises();
    vi.useRealTimers();
    expect(mood(wrapper, ".assistant-head")).toBe("listening");
    expect(mood(wrapper, ".assistant-line.assistant")).toBe("found");

    // À la question suivante, la réponse précédente repasse à l'écoute.
    await wrapper.find("[data-test=composer-input]").setValue("Et la suivante ?");
    await wrapper.find("[data-test=composer-send]").trigger("click");
    await flushPromises();
    expect(mood(wrapper, ".assistant-line.assistant")).toBe("listening");
    second.end();
    await flushPromises();
  });

  it("une erreur reste à l’écoute", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 503, json: () => Promise.resolve({ detail: "assistant_indisponible" }) })));
    const wrapper = await mountPanel();
    await wrapper.find("[data-test=composer-input]").setValue("Bonjour");
    await wrapper.find("[data-test=composer-send]").trigger("click");
    await flushPromises();
    expect(wrapper.find(".assistant-line.assistant").text()).toContain("L’Assistant est indisponible pour le moment.");
    expect(mood(wrapper, ".assistant-line.assistant")).toBe("listening");
    // La phrase du code arrive avec le catalogue, chargé à la première erreur : la tête revient ensuite à l’écoute.
    await vi.waitFor(() => expect(mood(wrapper, ".assistant-head")).toBe("listening"));
  });
});

describe("Une question posée d’ailleurs (« Pas de CV à jour ? », 2026-11-06)", () => {
  it("le panneau l’envoie dès qu’il s’affiche, une seule fois", async () => {
    const fetch = vi.fn(() => Promise.resolve(stream(["delta", { text: "Commençons par ton parcours." }], ["done", { conversation_id: 3 }])));
    vi.stubGlobal("fetch", fetch);
    useAssistant().ask("Je n’ai pas de CV à jour. Aide-moi à en créer un.");
    const wrapper = await mountPanel();
    expect(fetch).toHaveBeenCalledTimes(1);
    const body = JSON.parse((fetch.mock.calls[0] as unknown as [string, { body: string }])[1].body) as { message?: string; content?: string };
    expect(JSON.stringify(body)).toContain("Aide-moi à en créer un.");
    expect(wrapper.find(".assistant-line.user").text()).toContain("Je n’ai pas de CV à jour.");
    expect(useAssistant().pending.value).toBeNull();
  });
});

describe("La page Assistant du téléphone (étape 11a, décisions de Kevin du 2026-11-05)", () => {
  const phoneMedia = (query: string) =>
    ({ matches: query.includes("820px") || query.includes("640px"), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;

  async function mountPage(today: Record<string, unknown>, preparing: Record<string, unknown>[] = []) {
    vi.stubGlobal("matchMedia", phoneMedia);
    GET.mockImplementation((path: string, options?: { params?: { query?: { view?: string } } }) => {
      if (path === "/api/assistant/status") return Promise.resolve({ data: { available: true, model: "x" } });
      if (path === "/api/today") return Promise.resolve({ data: today });
      if (path === "/api/identity") return Promise.resolve({ data: { name: "Kevin Di Nocera" } });
      // La liste du tri du jour, fixée par le serveur : 3 offres au plus (9.12).
      if (path === "/api/triage") return Promise.resolve({ data: { day: "2026-11-11", offers: [{ id: 1, score: 90 }, { id: 2, score: 80 }, { id: 3, score: 75 }] } });
      if (path === "/api/offers" && options?.params?.query?.view === "to_review") {
        return Promise.resolve({ data: { items: [{ id: 1, score: 90 }, { id: 2, score: 80 }, { id: 3, score: 75 }, { id: 4, score: 72 }] } });
      }
      if (path === "/api/offers") return Promise.resolve({ data: { items: preparing } });
      return Promise.resolve({ data: [] });
    });
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/assistant", name: "assistant", component: { template: "<div />" } },
        { path: "/:any(.*)*", component: { template: "<div />" } },
      ],
    });
    await router.push("/assistant");
    const assistant = useAssistant();
    assistant.available.value = true;
    assistant.open.value = false;
    const wrapper = mount(AssistantPanel, { global: { plugins: [router] } });
    await flushPromises();
    return { wrapper, router, assistant };
  }

  const TODAY = { month: "2026-11", month_count: 10, month_target: 10, to_follow_up: 13, orp_meeting_at: "2026-11-09T09:00:00Z", rhythm: null };

  it("la bulle écrite par l’app : le prénom, les offres du tri de l’Accueil, les relances ; les réponses selon la situation", async () => {
    localStorage.clear();
    const { wrapper } = await mountPage(TODAY, [{ id: 12, status: "preparing", company: "Alpstack" }]);
    const panel = wrapper.find("[data-test=assistant-panel]");
    expect(panel.classes()).toContain("assistant-page");
    expect(panel.attributes("role")).toBe("region");
    expect(wrapper.find("h1").text()).toBe("Assistant");
    expect(wrapper.find("[data-test=assistant-close]").exists()).toBe(false);
    expect(wrapper.find("[data-test=assistant-new]").attributes("aria-label")).toBe("Nouvelle discussion");
    // Le tri de l'Accueil : 3 offres (la dose), pas les 4 à examiner.
    expect(wrapper.find("[data-test=assistant-greeting]").text()).toBe(
      "Bonjour Kevin. 3 offres t’attendent et 13 relances sont en retard. On commence par quoi\u00a0?",
    );
    const replies = wrapper.findAll("[data-test=assistant-reply]");
    expect(replies.map((r) => r.text())).toEqual(["Préparer la lettre pour Alpstack", "Préparer les relances", "Préparer mon rendez-vous ORP", "Mes droits au chômage"]);
    expect(replies[0]!.attributes("href")).toBe("/candidatures/offres/12/preparer");
    expect(replies[1]!.element.tagName).toBe("BUTTON");
    expect(wrapper.find("[data-test=composer-input]").attributes("placeholder")).toBe("Demander à l’Assistant");
    expect(wrapper.find("[data-test=composer-send]").attributes("aria-label")).toBe("Envoyer");
    // Maquette du 8 novembre (D25) : la zone de saisie commune, et la mention sous elle.
    expect(wrapper.find("[data-test=assistant-disclaimer]").text()).toBe("L’Assistant peut se tromper. Relis toujours avant d’envoyer.");
    expect(GET).not.toHaveBeenCalledWith("/api/assistant/messages", expect.anything());
  });

  it("rien à faire : « Tout est à jour », et les questions de l’Accueil", async () => {
    localStorage.clear();
    GET.mockReset();
    const { wrapper } = await mountPage({ ...TODAY, to_follow_up: 0, orp_meeting_at: null, rhythm: { research_today: true, pause_until: "2026-12-01" } });
    expect(wrapper.find("[data-test=assistant-greeting]").text()).toBe("Bonjour Kevin. Tout est à jour. Une question\u00a0?");
    expect(wrapper.findAll("[data-test=assistant-reply]").map((r) => r.text())).toContain("Que faire aujourd’hui ?");
  });

  it("ordinateur (Q9) : le panneau s’ouvre sur la bulle et les pastilles d’action, « Nouvelle » et la croix ; rien à proposer : l’illustration", async () => {
    localStorage.clear();
    const desk = async (today: Record<string, unknown>, preparing: Record<string, unknown>[]) => {
      const { wrapper, router } = await mountPage(today, preparing);
      wrapper.unmount();
      vi.stubGlobal("matchMedia", (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia);
      await router.push("/aujourdhui");
      const assistant = useAssistant();
      assistant.open.value = true;
      const fresh = mount(AssistantPanel, { global: { plugins: [router] } });
      await flushPromises();
      return fresh;
    };
    const wrapper = await desk(TODAY, [{ id: 12, status: "preparing", company: "Alpstack" }]);
    const panel = wrapper.get("[data-test=assistant-panel]");
    expect(panel.classes()).not.toContain("assistant-page");
    expect(panel.get("[data-test=assistant-greeting]").text()).toContain("On commence par quoi\u00a0?");
    expect(panel.findAll("[data-test=assistant-reply]").map((r) => r.text())).toContain("Préparer les relances");
    expect(panel.get("[data-test=assistant-new]").text()).toBe("Nouvelle");
    expect(panel.find("[data-test=assistant-close]").exists()).toBe(true);
    expect(panel.find("[data-test=assistant-suggestion]").exists()).toBe(false);
    wrapper.unmount();
    const empty = await desk({ ...TODAY, to_follow_up: 0, orp_meeting_at: null }, []);
    const quiet = empty.get("[data-test=assistant-panel]");
    expect(quiet.find("[data-test=assistant-greeting]").exists()).toBe(false);
    expect(quiet.find("[data-test=assistant-suggestion]").exists()).toBe(true);
  });

  it("un jour de repos, les offres à trier restent comptées, comme sur Aujourd’hui (planche AujourdhuiOrdinateurV2, is_repos)", async () => {
    localStorage.clear();
    GET.mockReset();
    const { wrapper } = await mountPage({ ...TODAY, to_follow_up: 0, orp_meeting_at: null, rhythm: { research_today: false } });
    expect(wrapper.find("[data-test=assistant-greeting]").text()).toBe("Bonjour Kevin. 3 offres t’attendent. On commence par quoi\u00a0?");
  });

  it("un raccourci « Demander à l’assistant » sur téléphone mène à la page", async () => {
    const { router, assistant } = await mountPage(TODAY);
    await router.push("/candidatures/offres");
    await flushPromises();
    assistant.open.value = true;
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("assistant");
    expect(assistant.open.value).toBe(false);
  });
});

describe("AssistantPanel chargé à la demande (AssistantLauncher, allègement du 17.11)", () => {
  it("arrivé déjà ouvert : prévient le lanceur et charge les discussions récentes, comme à l'ouverture", async () => {
    const wrapper = await mountPanel();
    expect(wrapper.emitted("ready")).toHaveLength(1);
    expect(GET).toHaveBeenCalledWith("/api/assistant/conversations");
    expect(wrapper.find("[data-test=assistant-panel]").exists()).toBe(true);
  });
});

// Règle du 20.12 : aucune erreur technique à l'écran. Chaque panne de l'Assistant dit la même phrase, avec
// « Réessayer » (bouton bleu plein, Kevin 20.12), jamais le texte reçu : ni fournisseur, ni variable, ni code HTTP.
describe("L’Assistant en panne (règle du 20.12)", () => {
  const TECHNICAL = /Anthropic|JOBBOT_|API|clé|Traceback|Exception|Error|HTTP|\b[45]\d\d\b|Gateway|délai|timeout/i;

  async function ask(wrapper: Awaited<ReturnType<typeof mountPanel>>) {
    await wrapper.find("[data-test=composer-input]").setValue("Où en sont mes candidatures ?");
    await wrapper.find("[data-test=composer-send]").trigger("click");
    await flushPromises();
  }

  it.each([
    ["clé refusée, dans la conversation", () => Promise.resolve(stream(["error", { message: "clé API Anthropic refusée : vérifier JOBBOT_ANTHROPIC_API_KEY" }]))],
    ["clé refusée, en code", () => Promise.resolve(stream(["error", { code: "assistant_indisponible" }]))],
    ["délai dépassé", () => Promise.reject(new TypeError("NetworkError: timeout"))],
    ["erreur 500", () => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ detail: "Internal Server Error: KeyError 'x'" }) })],
    ["réponse illisible", () => Promise.resolve({ ok: false, status: 502, json: () => Promise.reject(new SyntaxError("Unexpected token < in JSON")) })],
  ])("%s : « L’Assistant est indisponible pour le moment. » et « Réessayer »", async (_name, answer) => {
    vi.stubGlobal("fetch", vi.fn(answer));
    const wrapper = await mountPanel();
    await ask(wrapper);
    const failed = wrapper.find("[data-test=assistant-error]");
    expect(failed.find(".assistant-plain").text()).toBe("L’Assistant est indisponible pour le moment.");
    expect(wrapper.find(".assistant-log").exists() ? wrapper.find(".assistant-log").text() : wrapper.text()).not.toMatch(TECHNICAL);
    // La panne est une bulle de réponse ordinaire, « Réessayer » dessous, bouton bleu plein actif (planche AssistantErreur).
    expect(failed.classes()).toContain("assistant-bubble");
    const retry = wrapper.find("[data-test=assistant-retry]");
    expect(retry.text()).toBe("Réessayer");
    expect(retry.classes()).toContain("primary");
    expect(retry.attributes("aria-disabled")).toBeUndefined();
  });

  it("« Réessayer » repose la même question, et la réponse prend la place de la panne", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(stream(["error", { code: "assistant_indisponible" }]))
      .mockResolvedValueOnce(stream(["text", { text: "Trois candidatures attendent une réponse." }], ["done", {}]));
    vi.stubGlobal("fetch", fetch);
    const wrapper = await mountPanel();
    await ask(wrapper);
    await wrapper.find("[data-test=assistant-retry]").trigger("click");
    await flushPromises();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(JSON.parse((fetch.mock.calls[1]?.[1] as RequestInit).body as string).text).toBe("Où en sont mes candidatures ?");
    expect(wrapper.find("[data-test=assistant-error]").exists()).toBe(false);
    expect(wrapper.findAll(".assistant-line.user")).toHaveLength(1);
    expect(wrapper.text()).toContain("Trois candidatures attendent une réponse.");
  });

  it("une durée du fournisseur : « Réessayer dans N s », inactif, puis « Réessayer » à 0 (planche AssistantErreurAttente)", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    try {
      const fetch = vi.fn().mockResolvedValueOnce(stream(["error", { code: "assistant_indisponible", attente: 3 }]));
      vi.stubGlobal("fetch", fetch);
      const wrapper = await mountPanel();
      await ask(wrapper);
      await vi.waitFor(() => expect(wrapper.find("[data-test=assistant-retry]").text()).toBe("Réessayer dans 3 s"));
      const retry = () => wrapper.find("[data-test=assistant-retry]");
      expect(retry().attributes("aria-disabled")).toBe("true");
      await retry().trigger("click");
      expect(fetch).toHaveBeenCalledTimes(1);
      vi.advanceTimersByTime(1000);
      await flushPromises();
      expect(retry().text()).toBe("Réessayer dans 2 s");
      vi.advanceTimersByTime(2000);
      await flushPromises();
      expect(retry().text()).toBe("Réessayer");
      expect(retry().attributes("aria-disabled")).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it("pendant le nouvel essai : plus de bouton, les trois points ; un second clic n’envoie rien", async () => {
    let answer!: (value: unknown) => void;
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(stream(["error", { code: "assistant_indisponible" }]))
      .mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    vi.stubGlobal("fetch", fetch);
    const wrapper = await mountPanel();
    await ask(wrapper);
    const retry = wrapper.find("[data-test=assistant-retry]");
    await retry.trigger("click");
    await retry.trigger("click");
    await flushPromises();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(wrapper.find("[data-test=assistant-retry]").exists()).toBe(false);
    expect(wrapper.find("[data-test=assistant-waiting]").exists()).toBe(true);
    answer(stream(["text", { text: "Voilà." }], ["done", {}]));
    await flushPromises();
  });

  it.each([
    ["clé refusée ou crédit épuisé", () => Promise.resolve(stream(["error", { code: "assistant_hors_service" }]))],
    ["IA non configurée", () => Promise.resolve({ ok: false, status: 409, json: () => Promise.resolve({ detail: "assistant_hors_service" }) })],
  ])("%s : la phrase dans la bulle, sans « Réessayer » (un essai ne règle rien)", async (_name, answer) => {
    vi.stubGlobal("fetch", vi.fn(answer));
    const wrapper = await mountPanel();
    await ask(wrapper);
    await vi.waitFor(() => expect(wrapper.find("[data-test=assistant-error]").text()).toBe("L’Assistant est indisponible pour le moment."));
    expect(wrapper.find("[data-test=assistant-retry]").exists()).toBe(false);
  });

  it("une question refusée le dit en mots, sans « Réessayer »", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(stream(["error", { code: "assistant_refus" }]))));
    const wrapper = await mountPanel();
    await ask(wrapper);
    // La phrase vient du catalogue, chargé à ce moment.
    await vi.waitFor(() =>
      expect(wrapper.find("[data-test=assistant-error]").text()).toBe("L’Assistant ne peut pas répondre à cette question. Pose-la autrement."),
    );
    expect(wrapper.find("[data-test=assistant-retry]").exists()).toBe(false);
  });
});

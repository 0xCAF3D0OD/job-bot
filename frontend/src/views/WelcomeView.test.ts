import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { useUndo } from "../composables/useUndo";
import WelcomeAlertSteps from "../components/WelcomeAlertSteps.vue";
import WelcomeView from "./WelcomeView.vue";

// Chaque étape des premiers pas est un fichier chargé à part (defineAsyncComponent) : chargées une fois d'avance, leur
// import() se résout dans le même tour que dans le navigateur.
await Promise.all([
  import("../components/WelcomeCriteria.vue"),
  import("../components/WelcomeQuestions.vue"),
  import("../components/WelcomeAlertSteps.vue"),
  import("../components/WelcomeProfileStep.vue"),
]);

const GET = vi.fn();
const PUT = vi.fn();
const POST = vi.fn();
const PATCH = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    POST: (...a: unknown[]) => POST(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
  },
  QUIET: { headers: { "X-Jobbot-Quiet": "1" } },
}));
afterEach(async () => {
  await useUndo().flush();
  vi.resetAllMocks();
});

const CRITERIA = {
  locations: ["VD"],
  remote_policy: "refuse",
  min_rate: 80,
  excluded_types: [],
  banned_words: [],
  language_levels: {},
};
const SETTINGS = {
  orp_monthly_target: null,
  notify_score_threshold: 75,
  llm_monthly_budget_chf: 5,
  orp_due_day: 12,
  employer_search_threshold: 70,
};
const OFFER = {
  id: 7,
  title: "DevOps Engineer",
  company: "Alpstack",
  location: "Lausanne",
  score: 88,
  why: "Kubernetes et Terraform demandés.",
  rate_min: 80,
  rate_max: 100,
  employment_type: "CDI",
  links: [],
  keywords_asks: [],
};

const ALERTS = {
  mailbox: "lea+0mwdr89t@alertes.joba1.ch",
  sites: [{ slug: "jobup", name: "jobup" }],
  searches: [
    { id: 5, active: true, terms: "DevOps", location: "Lausanne et 30 km", cells: [{ site: "jobup", url: "https://www.jobup.ch/fr/emplois/?term=DevOps" }] },
    { id: 6, active: true, terms: "SRE", location: "", cells: [{ site: "jobup", url: "https://www.jobup.ch/fr/emplois/?term=SRE" }] },
  ],
};

type State = { status: string; step: number; goal: string | null; trade: string | null; roles?: string[]; sources?: Record<string, string>; alert_step?: number | null };

async function mountWelcome(
  state: State = { status: "pending", step: 1, goal: null, trade: null },
  options: { offers?: unknown[]; realTransition?: boolean; path?: string; code?: unknown } = {},
) {
  GET.mockImplementation((path: string) =>
    Promise.resolve({
      data:
        path === "/api/welcome"
          ? state
          : path === "/api/criteria"
            ? { criteria: CRITERIA, keywords: {}, saved_at: null }
            : path === "/api/settings"
              ? SETTINGS
              : path === "/api/offers"
                ? { items: options.offers ?? [], total: (options.offers ?? []).length }
                : path === "/api/alert-searches"
                  ? ALERTS
                  : path === "/api/alert-searches/codes/last"
                    ? (options.code ?? null)
                    : {},
    }),
  );
  PUT.mockResolvedValue({ data: {}, response: { ok: true } });
  PATCH.mockResolvedValue({ response: { ok: true }, data: {} });
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/assistant", name: "assistant", component: { template: "<div />" } },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(options.path ?? "/bienvenue");
  const wrapper = mount(WelcomeView, {
    attachTo: options.realTransition ? document.body : undefined,
    global: { plugins: [router], stubs: options.realTransition ? { transition: false, teleport: true } : { teleport: true } },
  });
  await flushPromises();
  return { wrapper, router };
}

function calls(path: string): Record<string, unknown>[] {
  return PUT.mock.calls.filter((c) => c[0] === path).map((c) => (c[1] as { body: Record<string, unknown> }).body);
}

// Des critères aux premières offres : « Continuer » (sur téléphone, à chaque question, §60), puis « Plus tard » à
// l'étape de l'alerte.
async function toOffers(wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"], from = "welcome-continue"): Promise<void> {
  if (wrapper.find(".wq").exists()) await throughQuestions(wrapper);
  else await click(wrapper, from);
  await later(wrapper);
}

// « Plus tard » de l'alerte : un bouton du pied sur ordinateur. Le téléphone n'en a plus (pile du 2.12, « Passer » seul en
// haut) ; l'événement y mène à l'Accueil (plus de tri ni de « Tout est prêt », Kevin, 17.12).
async function later(wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"]): Promise<void> {
  const button = wrapper.find("[data-test=welcome-alert-later]");
  if (button.exists()) await button.trigger("click");
  else wrapper.findComponent(WelcomeAlertSteps).vm.$emit("later");
  await flushPromises();
}

// Sur téléphone, « Continuer » jusqu'au bout des questions (§60) : 6, ou 5 sans ORP. « Suivi par un ORP ? » n'a pas de
// réponse d'avance (maquette 1796122751) : « Oui » s'il n'y en a pas encore.
async function throughQuestions(wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"]): Promise<void> {
  for (let i = 0; i < 6 && wrapper.find(".wq").exists(); i++) {
    const orp = wrapper.findAll("[data-test^=orp-]");
    if (orp.length && orp.every((choice) => choice.attributes("aria-checked") !== "true")) await click(wrapper, "orp-yes");
    await click(wrapper, "welcome-continue");
  }
}

async function click(wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"], test: string): Promise<void> {
  await wrapper.find(`[data-test=${test}]`).trigger("click");
  await flushPromises();
}

// Le téléphone a sa page neuve (pages/PremiersPasTelephone.vue, planches du 29.12) et ses tests à côté d'elle ; cette page
// ne sert plus que l'ordinateur.
describe("premiers pas sur ordinateur (MODIFICATIONS_9 §5, OnboardingOrdinateur…)", () => {
  const realMatch = globalThis.matchMedia;
  beforeEach(() => {
    globalThis.matchMedia = ((q: string) => ({ matches: q.includes("min-width: 1024px"), addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia;
  });
  afterEach(() => {
    globalThis.matchMedia = realMatch;
    vi.useRealTimers();
  });

  it("étape 1 : en-tête « Étape 1 sur 4 », plus de « Passer », zone de dépôt, scène offres-profils décorative ; un seul des trois (la scène, pas le personnage)", async () => {
    const { wrapper } = await mountWelcome();
    expect(wrapper.findComponent({ name: "Illustration" }).exists()).toBe(false);
    expect(wrapper.get("[data-test=welcome-eyebrow]").text()).toBe("Étape 1 sur 4");
    expect(wrapper.find("[data-test=welcome-later]").exists()).toBe(false);
    expect(wrapper.get("[data-test=cv-upload]").text()).toContain("Glisse ton CV ici");
    expect(wrapper.get("[data-test=welcome-continue]").text()).toBe("Continuer sans CV");
    const scene = wrapper.get("[data-illustration]");
    expect(scene.attributes("data-illustration")).toBe("offres-profils");
    expect(scene.attributes("aria-hidden")).toBe("true");
    expect(scene.get("img").attributes("alt")).toBe("");
  });

  it("CV lu : « Lu : 2 postes, 1 compétence trouvés » et la scène formations-vide", async () => {
    const { wrapper } = await mountWelcome();
    POST.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/documents"
            ? { id: 3, filename: "cv.pdf" }
            : { chunks: [{ kind: "competence", title: "Kubernetes", content: "…", tags: [], duplicate_of: null }], roles: ["DevOps", "SRE"], min_rate: 80, languages: [], remote: null },
      }),
    );
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    await new Promise((done) => setTimeout(done, 420)); // la fin de la lecture se montre 0,4 s (§53)
    await flushPromises();
    expect(wrapper.get("[data-test=cv-summary]").text()).toBe("Lu : 2 postes, 1 compétence trouvés");
    expect(wrapper.get("[data-illustration]").attributes("data-illustration")).toBe("formations-vide");
    await click(wrapper, "welcome-continue");
    expect(wrapper.findAll("[data-test=criteria-roles] li").map((li) => li.text())).toEqual(["DevOps", "SRE"]);
    expect(wrapper.get("[data-test=criteria-roles]").text()).toContain("Depuis ton CV");
    expect(wrapper.get("[data-test=criteria-roles-edit]").text()).toBe("Modifier");
    expect(wrapper.get("[data-test=criteria-rate]").text()).toContain("Dès 80");
    expect(wrapper.get("[data-illustration]").attributes("data-illustration")).toBe("lieux-carte");
    // La provenance (Kevin, 16.11, #806) : enregistrée ; jamais de pastille sur Lieu.
    expect(calls("/api/welcome").some((b) => JSON.stringify(b.sources) === JSON.stringify({ roles: "cv", places: "default", rate: "cv" }))).toBe(true);
    expect(wrapper.get("[data-test=criteria-rate]").text()).toContain("Depuis ton CV");
    expect(wrapper.get("[data-test=criteria-places]").text()).not.toContain("Depuis ton CV");
    // Le taux modifié puis validé : « user », la pastille s'en va ; ouvrir sans rien changer ne touche à rien.
    await click(wrapper, "criteria-roles-edit");
    await click(wrapper, "criteria-done");
    expect(wrapper.get("[data-test=criteria-roles]").text()).toContain("Depuis ton CV");
    await click(wrapper, "criteria-rate-edit");
    await wrapper.findAll("input[name=welcome-rate]").at(-1)!.setValue();
    await click(wrapper, "criteria-done");
    expect(wrapper.get("[data-test=criteria-rate]").text()).not.toContain("Depuis ton CV");
    expect(calls("/api/welcome").at(-1)).toEqual({ sources: { roles: "cv", places: "default", rate: "user" } });
  });

  it("CV pas lu, « Complétons ton profil » : pas de sous-titre, l’encart orange du fichier, « (facultatif) » sauf le nom (Kevin, 11.12)", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null });
    POST.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/documents"
          ? { data: { id: 3, filename: "cv.pdf" } }
          : path === "/api/documents/{document_id}/understand"
            ? { error: { detail: "lecture impossible" }, response: { status: 502 } }
            : { data: {} },
      ),
    );
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    await click(wrapper, "welcome-continue");
    const step = wrapper.get("[data-test=welcome-profile]");
    expect(step.find(".wps-lead").exists()).toBe(false);
    expect(step.text()).not.toContain("Seul ton nom est obligatoire");
    const file = step.get("[data-test=welcome-profile-file]");
    expect(file.classes()).toContain("wps-file-warn");
    expect(file.get("b").text()).toBe("jobA1 n’a pas pu lire ton CV");
    expect(file.text()).toContain("cv.pdf");
    const labels = step.findAll(".form-field-label").map((label) => label.text());
    expect(labels).toContain("Prénom et nom");
    for (const label of ["Poste", "Employeur", "Adresse", "NPA", "Téléphone", "E-mail"]) expect(labels).toContain(`${label} (facultatif)`);
  });

  it("la provenance revient avec l’état des premiers pas : « user » reste sans pastille", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["DevOps"], sources: { roles: "user", places: "default", rate: "cv" } });
    expect(wrapper.get("[data-test=criteria-roles]").text()).not.toContain("Depuis ton CV");
    expect(wrapper.get("[data-test=criteria-rate]").text()).toContain("Depuis ton CV");
  });

  it("coupure pendant la lecture : « En pause », scène connexion-perdue, nouvel essai après 5 s", async () => {
    const { wrapper } = await mountWelcome();
    vi.useFakeTimers();
    let attempts = 0;
    POST.mockImplementation((path: string) => {
      if (path === "/api/documents") return Promise.resolve({ data: { id: 3, filename: "cv.pdf" } });
      attempts += 1;
      return attempts === 1 ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve({ data: { chunks: [], roles: ["DevOps"], min_rate: null, languages: [], remote: null } });
    });
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    expect(wrapper.get("[data-test=cv-reading]").text()).toBe("En pause");
    expect(wrapper.get("[data-test=cv-paused]").text()).toContain("Nouvel essai dans 5 secondes");
    expect(wrapper.get("[data-illustration]").attributes("data-illustration")).toBe("connexion-perdue");
    await vi.advanceTimersByTimeAsync(5000);
    await flushPromises();
    expect(attempts).toBe(2);
    expect(wrapper.find("[data-test=cv-paused]").exists()).toBe(false);
    await vi.advanceTimersByTimeAsync(400); // la fin de la lecture se montre 0,4 s (§53)
    await flushPromises();
    expect(wrapper.get("[data-test=cv-summary]").text()).toBe("Lu : 1 poste trouvé");
  });

  it("lecture du CV sur ordinateur : la barre seule (Q8), puis « Ça prend un peu plus de temps » après 30 s", async () => {
    const { wrapper } = await mountWelcome();
    vi.useFakeTimers();
    POST.mockImplementation((path: string) => (path === "/api/documents" ? Promise.resolve({ data: { id: 3, filename: "cv.pdf" } }) : new Promise(() => {})));
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    const card = wrapper.get("[data-test=cv-done]");
    expect(card.get("[data-test=cv-reading]").text()).toBe("Lecture…");
    expect(card.find(".wdk-bar[role=progressbar]").exists()).toBe(true);
    expect(card.find(".loading-steps-title").exists()).toBe(false);
    expect(card.get(".wdk-file-note").text()).toBe("Tu peux continuer, on termine en fond.");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(wrapper.get(".wdk-file-note").text()).toBe("Ça prend un peu plus de temps. Tu peux continuer, on termine en fond.");
  });

  it("étape 2 : objectif ORP de 1 à 99 ; étape 3 : Garder sur une carte, puis Annuler", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null }, { offers: [OFFER] });
    // Rien d'activé d'avance (Kevin, 1.12) : l'interrupteur ORP est éteint, l'objectif apparaît quand on l'allume.
    expect((wrapper.get("[data-test=orp-switch]").element as HTMLInputElement).checked).toBe(false);
    // Nom de l’interrupteur = le titre seul, pas la phrase dessous (planches du 17.12, B.4.1).
    const orpSwitch = wrapper.get("[data-test=orp-switch]");
    expect(wrapper.get(`#${orpSwitch.attributes("aria-labelledby")}`).text()).toBe("Je suis inscrit à l’ORP");
    expect(wrapper.find("[data-test=target]").exists()).toBe(false);
    await wrapper.get("[data-test=orp-switch]").setValue(true);
    expect(wrapper.get("[data-test=target]").text()).toBe("10");
    await click(wrapper, "target-plus");
    expect(wrapper.get("[data-test=target]").text()).toBe("11");
    await toOffers(wrapper, "welcome-criteria");
    expect(wrapper.get("[data-test=welcome-offers-title]").text()).toBe("1 offre pour toi");
    // Lot 5 du 02.12 (OnboardingOrdinateurEtape3) : la note passe dans la tuile de 48 px, le mot n'est plus écrit.
    expect(wrapper.get("[data-test=welcome-offer] [data-test=score]").attributes("aria-label")).toBe("Note : 88 sur 100");
    await click(wrapper, "welcome-keep");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/offers/{offer_id}/status", { params: { path: { offer_id: 7 } }, body: { status: "preparing" } });
    expect(wrapper.get("[data-test=welcome-offer]").text()).toContain("Gardée");
    await click(wrapper, "undo-status");
    await flushPromises();
    expect(wrapper.find("[data-test=welcome-keep]").exists()).toBe(true);
  });
  it("étape 3 sur 4 : « Crée ton alerte sur jobup », 4 étapes dans une carte, la scène de la boîte aux lettres à droite", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null }, { offers: [OFFER] });
    await click(wrapper, "welcome-criteria");
    expect(wrapper.get("[data-test=welcome-eyebrow]").text()).toBe("Étape 3 sur 4");
    expect(wrapper.get("h1").text()).toBe("Crée ton alerte sur jobup");
    // Section 41 du paquet du 16.11 : la phrase sous le titre, sans durée, puis une carte de 4 étapes.
    expect(wrapper.get(".wdk-lead").text()).toBe("Une alerte jobup, et tes offres arrivent toutes seules.");
    const card = wrapper.get("[data-test=welcome-alert]");
    expect(card.classes()).toContain("wp-desk");
    expect(card.get("[data-test=welcome-alert-count]").text()).toBe("1 sur 3");
    expect(card.find(".wp-handle").exists()).toBe(false);
    expect(card.find("input").exists()).toBe(false);
    expect(wrapper.get("[data-test=wizard-open]").classes()).toContain("wdk-cta");
    expect(wrapper.get("[data-test=welcome-alert-later]").text()).toBe("Plus tard");
    // Section 25 du paquet du 15.11 : la scène à la place d'Orange seul, 420 px, servie en WebP 840 px.
    const scene = wrapper.get("[data-test=welcome-mailbox]");
    expect(scene.attributes("src")).toBe("/illustrations/scene-boite-aux-lettres-840.webp");
    expect(scene.attributes("alt")).toBe("");
    expect(scene.attributes("aria-hidden")).toBe("true");
    expect([scene.attributes("width"), scene.attributes("height")]).toEqual(["420", "299"]);
    expect(wrapper.find("[data-illustration]").exists()).toBe(false);
    await click(wrapper, "welcome-back");
    expect(wrapper.get("[data-test=welcome-eyebrow]").text()).toBe("Étape 2 sur 4");
  });

  it("l’alerte se crée à la main sur tous les navigateurs, même avec l’extension : plus de choix (Kevin, 29.12.2026)", async () => {
    const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0");
    document.documentElement.dataset.joba1Extension = "0.66.0";
    try {
      const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null }, { offers: [OFFER] });
      await click(wrapper, "welcome-criteria");
      expect(wrapper.find("[data-test=welcome-alert-via]").exists()).toBe(false);
      expect(wrapper.find("[data-test=welcome-alert-extension]").exists()).toBe(false);
      expect(wrapper.get("[data-test=welcome-alert]").isVisible()).toBe(true);
      expect(wrapper.find("[data-test=wizard-open]").exists()).toBe(true);
    } finally {
      delete document.documentElement.dataset.joba1Extension;
      ua.mockRestore();
    }
  });
});

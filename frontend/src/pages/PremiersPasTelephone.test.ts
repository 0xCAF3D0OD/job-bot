import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { useAssistant } from "../composables/useAssistant";
import { useUndo } from "../composables/useUndo";
import PremiersPasTelephone from "./PremiersPasTelephone.vue";

// Chaque étape des premiers pas est un fichier chargé à part (defineAsyncComponent) : chargées une fois d'avance, leur
// import() se résout dans le même tour que dans le navigateur.
await Promise.all([
  import("../components/WelcomeQuestions.vue"),
  import("../components/WelcomeProfileStep.vue"),
  import("../components/LoadingSteps.vue"),
  import("./PremiersPasAlerte.vue"),
  import("./PremiersPasPret.vue"),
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

// Un code de jobup reçu à l'instant : « J'ai validé l'alerte » ne s'allume qu'avec lui.
const fresh = () => ({ code: "482913", received_at: new Date().toISOString(), valid_minutes: 10 });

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
  options: { offers?: unknown[]; attach?: boolean; path?: string; code?: unknown; alerts?: unknown } = {},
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
                  ? (options.alerts ?? { ...ALERTS, to_confirm: [] })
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
  const wrapper = mount(PremiersPasTelephone, {
    attachTo: options.attach ? document.body : undefined,
    global: { plugins: [router], stubs: { teleport: true } },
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
  await wrapper.get("[data-test=welcome-alert-later]").trigger("click");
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

const question = (wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"]): string => wrapper.get(".wq-count").text();

async function click(wrapper: Awaited<ReturnType<typeof mountWelcome>>["wrapper"], test: string): Promise<void> {
  await wrapper.find(`[data-test=${test}]`).trigger("click");
  await flushPromises();
}


describe("les premiers pas du téléphone (planches du 29.12)", () => {
  it("quatre étapes : « Ton CV » est l’étape 2, sous l’en-tête bleu « Moins chercher, plus vivre. » (planche OnboardingCVAFaire)", async () => {
    const { wrapper } = await mountWelcome();
    expect(wrapper.get("[data-test=compteur-etapes]").attributes("aria-label")).toBe("Étape 2 sur 4");
    expect(wrapper.get("[data-test=compteur-etapes]").findAll(".ui-compteur-point")).toHaveLength(4);
    // Le mot barré reste lu par les lecteurs d'écran ; le trait est décoratif.
    expect(wrapper.find("h1").text().replace(/\s+/g, " ")).toBe("Moins chercher,plus vivre.");
    expect(wrapper.get("[data-test=cv-state]").text()).toBe("À faire");
    // Pas d'écran avant « Ton CV » (le compte est fait) : pas de flèche de retour (question 2 du 29.12).
    expect(wrapper.find("[data-test=welcome-back]").exists()).toBe(false);
    expect(wrapper.find("[data-test=welcome-later]").exists()).toBe(true);
  });

  it("le CV : sans fichier, « Continuer sans CV » ; la phrase de confidentialité et son lien", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null });
    expect(wrapper.find("[data-test=cv-upload]").text()).toContain("PDF ou Word, 10 Mo maximum");
    expect(wrapper.find("[data-test=welcome-continue]").text()).toBe("Continuer sans CV");
    const privacy = wrapper.find("[data-test=cv-privacy]");
    expect(privacy.text()).toContain("Ton CV reste privé. L’IA ne voit jamais tes coordonnées.");
    expect(privacy.find("a").attributes("href")).toBe("/tes-donnees#ia");
    // Sans Assistant, pas de « Pas de CV à jour ? ».
    expect(wrapper.find("[data-test=cv-assistant]").exists()).toBe(false);
  });

  it("« Pas de CV à jour ? » : les premiers pas mis de côté, la demande part à l’Assistant (décision du 2026-11-06)", async () => {
    const assistant = useAssistant();
    assistant.available.value = true;
    const { wrapper, router } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null });
    const card = wrapper.find("[data-test=cv-assistant]");
    expect(card.text()).toContain("Pas de CV à jour ?");
    expect(card.text()).toContain("L’Assistant t’aide à en créer un");
    await click(wrapper, "cv-assistant");
    expect(calls("/api/welcome")).toContainEqual({ postponed: true });
    expect(assistant.pending.value).toBe("Je n’ai pas de CV à jour. Aide-moi à en créer un.");
    expect(router.currentRoute.value.path).toBe("/assistant");
    assistant.available.value = false;
    assistant.pending.value = null;
    assistant.open.value = false;
  });

  it("le CV lu par l’IA : les compétences trouvées, les blocs ajoutés au profil, les postes pré-remplis", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null });
    POST.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/documents"
            ? { id: 3, filename: "cv.pdf" }
            : path === "/api/documents/{document_id}/understand"
              ? {
                  chunks: [
                    { kind: "competence", title: "Kubernetes", content: "…", tags: [], duplicate_of: null },
                    { kind: "experience", title: "Acme SA", content: "…", tags: [], duplicate_of: 4 },
                  ],
                  roles: ["DevOps Engineer", "SRE"],
                  min_rate: null,
                  // La ligne Langues du CV de Léa (audit du 1.12, bug 5), plus le portugais d'Antonio.
                  languages: [
                    { name: "francais", level: "native" },
                    { name: "allemand", level: "notions" },
                    { name: "anglais", level: "intermediate" },
                    { name: "portugais", level: "native" },
                  ],
                  remote: null,
                }
              : {},
      }),
    );
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    await new Promise((done) => setTimeout(done, 420)); // la fin de la lecture se montre 0,4 s (§53)
    await flushPromises();
    // « Lu : 1 compétence » (planche OnboardingCVLu), l'état « Lu ».
    expect(wrapper.get("[data-test=cv-reading]").text()).toBe("Lu : 1 compétence");
    expect(wrapper.get("[data-test=cv-state]").text()).toBe("Lu");
    expect(wrapper.find("[data-test=welcome-continue]").text()).toBe("Continuer");

    await click(wrapper, "welcome-continue");
    // Le bloc déjà dans le profil n'est pas ajouté une deuxième fois.
    const added = POST.mock.calls.filter((c) => c[0] === "/api/profile-chunks");
    expect(added).toHaveLength(1);
    expect(added[0]![1]).toMatchObject({ body: { title: "Kubernetes", document_id: 3 } });
    // Question 1 sur 6 (§60) : les postes du CV en pastilles cochées, « Depuis ton CV » au-dessus ; « + Autre poste »
    // ouvre le champ.
    expect(question(wrapper)).toBe("Question 1 sur 6");
    expect(wrapper.get("h1").text()).toBe("Quels postes cherches-tu\u00A0?");
    expect(wrapper.find("[data-test=question-cv]").text()).toBe("Depuis ton CV");
    const roles = wrapper.findAll("[data-test=roles] button[aria-pressed]");
    expect(roles.map((r) => r.text())).toEqual(["DevOps Engineer", "SRE"]);
    expect(roles.every((r) => r.attributes("aria-pressed") === "true")).toBe(true);
    expect(wrapper.find("[data-test=role-input]").exists()).toBe(false);
    await click(wrapper, "role-other");
    expect(wrapper.find("[data-test=role-input]").exists()).toBe(true);

    // Question 6 : les langues du CV à leur niveau, placées d'abord, le portugais ajouté, « Depuis ton CV » (bug 5).
    for (let i = 0; i < 3; i++) await click(wrapper, "welcome-continue");
    await click(wrapper, "orp-yes");
    for (let i = 0; i < 2; i++) await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 6 sur 6");
    const languages = wrapper.get("[data-test=languages]");
    // Anglais B1 : « Intermédiaire (B1-B2) », revenu avec la planche PremiersPas6Langues (lot 4 du 2.12).
    expect(languages.findAll("b").map((b) => b.text())).toEqual(["Français", "Allemand", "Anglais", "Portugais", "Italien"]);
    expect(wrapper.text()).toContain("Depuis ton CV");
    const level = (name: string) => (languages.get(`[data-test=level-${name}]`).element as HTMLSelectElement).value;
    expect(["francais", "allemand", "anglais", "portugais", "italien"].map(level)).toEqual(["native", "notions", "intermediate", "native", "unknown"]);
    expect(languages.text()).toContain("Intermédiaire (B1-B2)");
    expect(languages.text()).toContain("Notions (A1-A2)");
    await toOffers(wrapper);
    expect(calls("/api/criteria").at(-1)).toMatchObject({
      language_levels: { francais: "native", allemand: "notions", italien: "unknown", anglais: "intermediate", portugais: "native" },
    });
  });

  it("téléphone : pendant la lecture du CV, l’écran plein de ChargementCV (§53), puis retour à l’étape", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null });
    let answer: (value: unknown) => void = () => {};
    POST.mockImplementation((path: string) =>
      path === "/api/documents/{document_id}/understand"
        ? new Promise((resolve) => (answer = resolve))
        : Promise.resolve({ data: path === "/api/documents" ? { id: 3, filename: "cv.pdf" } : {} }),
    );
    const input = wrapper.find("[data-test=cv-upload] input");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "cv.pdf")] });
    await input.trigger("change");
    await flushPromises();
    await vi.dynamicImportSettled();
    await flushPromises();
    const screen = wrapper.find("[data-test=cv-reading-screen]");
    expect(screen.exists()).toBe(true);
    expect(screen.find(".loading-steps-title").text()).toBe("Je lis ton CV,environ 20 secondes");
    expect(screen.findAll("li").map((li) => li.text().replace(/ : .*/, ""))).toEqual(["Coordonnées", "Expériences", "Compétences", "Langues"]);
    expect(screen.find("[role=progressbar]").attributes("aria-label")).toBe("Lecture du CV");
    expect(wrapper.find("[data-test=welcome-continue]").exists()).toBe(false);
    answer({ data: { chunks: [{ kind: "competence", title: "Kubernetes", content: "…", tags: [], duplicate_of: null }], roles: [], min_rate: null, languages: [], remote: null }, response: { status: 200 } });
    await flushPromises();
    await new Promise((done) => setTimeout(done, 420)); // la fin de la lecture se montre 0,4 s (§53)
    await flushPromises();
    expect(wrapper.find("[data-test=cv-reading-screen]").exists()).toBe(false);
    expect(wrapper.get("[data-test=cv-reading]").text()).toBe("Lu : 1 compétence");
  });

  it("le CV enregistré mais pas lu (502) : ni « Importé et analysé » ni « Pré-rempli depuis ton CV »", async () => {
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
    expect(wrapper.get("[data-test=cv-reading]").text()).toBe("Pas pu être lu");
    expect(wrapper.get("[data-test=cv-state]").text()).toBe("Erreur");
    expect(wrapper.text()).toContain("Ton CV n’a pas pu être lu. Tu complètes à l’étape suivante.");
    // « Complétons ton profil » (PR 17) : le fichier et la raison en clair ; « Plus tard » passe aux critères.
    await click(wrapper, "welcome-continue");
    const step = wrapper.get("[data-test=welcome-profile]");
    expect(step.get("h1").text()).toBe("Complétons ton profil");
    expect(step.get("[data-test=welcome-profile-file]").text()).toContain("cv.pdf");
    expect(step.get("[data-test=welcome-profile-file]").text()).toContain("La lecture a échoué.");
    await click(wrapper, "welcome-profile-later");
    // Les questions (§60), sans « Depuis ton CV ».
    expect(question(wrapper)).toBe("Question 1 sur 6");
    expect(wrapper.find("[data-test=question-cv]").exists()).toBe(false);
    // À la place, la pastille orange, même forme et même place (Kevin, 17.11, 15 h 07).
    expect(wrapper.get("[data-test=question-cv-unread]").text()).toBe("Ton CV n’a pas pu être lu");
    expect(wrapper.text()).not.toContain("Pré-rempli");
    // Aucun poste proposé (PremiersPas1PostesSansCV, Q7 du 9.12) : « Écris-en un ou plusieurs. » et le champ ouvert.
    expect(wrapper.get(".wq-help").text()).toBe("Écris-en un ou plusieurs.");
    expect(wrapper.find("[data-test=role-other]").exists()).toBe(false);
    const field = wrapper.get("[data-test=role-input]");
    expect(field.attributes("placeholder")).toBe("Ex. DevOps, Développeur web");
    // Un premier poste : la pastille cochée, « 3 postes au plus. », et le champ reste ouvert pour un autre.
    await field.setValue("DevOps");
    await field.trigger("keydown.enter");
    expect(wrapper.get("[data-test=roles]").text()).toContain("DevOps");
    expect(wrapper.get(".wq-help").text()).toBe("3 postes au plus.");
    expect(wrapper.find("[data-test=role-input]").exists()).toBe(true);
  });

  it("sans CV : « Complétons ton profil », une expérience, les langues et le nom, puis les critères", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 2, goal: null, trade: null, roles: ["Employée de commerce"] });
    POST.mockResolvedValue({ data: {}, response: { ok: true } });
    await click(wrapper, "welcome-continue");
    const step = wrapper.get("[data-test=welcome-profile]");
    expect(step.find("[data-test=welcome-profile-file]").exists()).toBe(false);
    // Les exemples suivent le poste cherché.
    expect(step.text()).toContain("Ex.\u202F: accueil des clients, caisse, commandes, inventaire.");
    // Le nom est le seul champ obligatoire.
    await click(wrapper, "welcome-profile-continue");
    expect(wrapper.get("[data-test=completion-message]").text()).toBe("Indique ton prénom et ton nom.");
    expect(POST).not.toHaveBeenCalledWith("/api/profile-chunks", expect.anything());

    await step.get("[data-test=completion-title]").setValue("Employée de commerce");
    await step.get("[data-test=completion-employer]").setValue("Coop, Renens");
    await step.get("[data-test=completion-start]").setValue("Mars 2021");
    await step.get("[data-test=completion-current]").setValue(true);
    expect(step.get("[data-test=completion-end]").attributes("disabled")).toBeDefined();
    expect((step.get("[data-test=completion-end]").element as HTMLInputElement).value).toBe("Aujourd’hui");
    await step.get("[data-test=completion-tasks]").setValue("Caisse et mise en rayon.");
    await step.get("[data-test=completion-level-francais]").setValue("native");
    await step.get("[data-test=completion-level-allemand]").setValue("notions");
    await step.get("[data-test=completion-name]").setValue("Léa Martin");
    await click(wrapper, "welcome-profile-continue");

    expect(POST).toHaveBeenCalledWith("/api/profile-chunks", {
      body: { kind: "experience", title: "Employée de commerce, Coop, Renens", content: "Mars 2021 à aujourd’hui.\nCaisse et mise en rayon.", tags: [], active: true },
    });
    expect(calls("/api/identity").at(-1)).toMatchObject({ name: "Léa Martin", street: null });
    expect(calls("/api/criteria").at(-1)).toMatchObject({ language_levels: { francais: "native", allemand: "notions", italien: "unknown", anglais: "unknown" } });
    // Retour aux critères, sans redemander les langues ; elles partent avec les critères.
    expect(wrapper.find("[data-test=welcome-profile]").exists()).toBe(false);
    expect(wrapper.find("[data-test=completion-languages]").exists()).toBe(false);
    expect(question(wrapper)).toBe("Question 1 sur 6");
    await toOffers(wrapper);
    expect(calls("/api/criteria").at(-1)).toMatchObject({ language_levels: { francais: "native", allemand: "notions" } });
  });

  it("un poste tapé sans le « + » part aussi avec « Continuer »", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["Infirmière"] });
    await click(wrapper, "role-other");
    await wrapper.find("[data-test=role-input]").setValue("Aide-soignante");
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 2 sur 6");
    await throughQuestions(wrapper);
    expect(calls("/api/welcome").at(-1)).toMatchObject({ step: 4, roles: ["Infirmière", "Aide-soignante"] });
  });

  it("les critères, une question par écran (§60) : postes (trois au plus), lieu, taux, ORP, objectif, langues", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["Infirmière"] });
    // Le compteur unique « Étape 3 sur 4 », la question en sur-titre (planche PremiersPasCompteur du 29.12).
    const bar = wrapper.get("[data-test=compteur-etapes]");
    expect(bar.attributes("role")).toBe("img");
    expect(bar.attributes("aria-label")).toBe("Étape 3 sur 4");
    expect(bar.findAll(".ui-compteur-point.courant")).toHaveLength(1);
    expect(question(wrapper)).toBe("Question 1 sur 6");
    expect(wrapper.get(".wq-help").text()).toBe("3 postes au plus.");
    await click(wrapper, "role-other");
    for (const role of ["Aide-soignante", "Sage-femme"]) {
      await wrapper.find("[data-test=role-input]").setValue(role);
      await wrapper.find("[data-test=role-input]").trigger("keydown", { key: "Enter" });
    }
    // Au 3e poste coché, « + Autre poste » et son champ disparaissent (Kevin, 1.12, planche PremiersPas1Postes 1796123428).
    let roles = wrapper.findAll("[data-test=roles] button[aria-pressed]");
    expect(roles.filter((r) => r.attributes("aria-pressed") === "true")).toHaveLength(3);
    expect(wrapper.find("[data-test=role-other]").exists()).toBe(false);
    expect(wrapper.find("[data-test=role-input]").exists()).toBe(false);
    // Décocher un poste le fait revenir ; le recocher le retire de nouveau.
    await roles[2]!.trigger("click");
    expect(wrapper.find("[data-test=role-other]").exists()).toBe(true);
    await roles[2]!.trigger("click");
    expect(wrapper.find("[data-test=role-other]").exists()).toBe(false);
    roles = wrapper.findAll("[data-test=roles] button[aria-pressed]");
    expect(roles).toHaveLength(3);

    // 2. Lieu : les villes enregistrées en pastilles cochées, « Toute la Suisse » décochée.
    await click(wrapper, "welcome-continue");
    expect(wrapper.get("h1").text()).toBe("Où veux-tu travailler\u00A0?");
    expect(wrapper.get("[data-test=place-all]").attributes("aria-pressed")).toBe("false");
    expect(wrapper.text()).toContain("VD");
    // 3. Taux : un seul choix parmi les 7 valeurs, 80 % enregistré, « Dès 80 % » coché.
    await click(wrapper, "welcome-continue");
    const rates = wrapper.findAll("[data-test=rates] button");
    expect(rates.map((r) => r.text())).toEqual(["Tous", "Dès 50\u00A0%", "Dès 60\u00A0%", "Dès 70\u00A0%", "Dès 80\u00A0%", "Dès 90\u00A0%", "100\u00A0%"]);
    expect(rates.filter((r) => r.attributes("aria-checked") === "true").map((r) => r.text())).toEqual(["Dès 80\u00A0%"]);
    // 4. « Suivi par un ORP ? » : rien de choisi, « Continuer » attend (aria-disabled) ; 5. l'objectif, de 1 à 99.
    await click(wrapper, "welcome-continue");
    expect(wrapper.get("h1").text()).toBe("Suivi par un ORP\u00A0?");
    expect(wrapper.findAll("[data-test^=orp-]").map((c) => c.attributes("aria-checked"))).toEqual(["false", "false"]);
    expect(wrapper.find("[data-test^=orp-] svg").exists()).toBe(false);
    expect(wrapper.get("[data-test=welcome-continue]").attributes("aria-disabled")).toBe("true");
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 4 sur 6");
    await click(wrapper, "orp-yes");
    expect(wrapper.get("[data-test=welcome-continue]").attributes("aria-disabled")).toBeUndefined();
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 5 sur 6");
    expect(wrapper.find("[data-test=target]").text()).toBe("10");
    await click(wrapper, "target-plus");
    await click(wrapper, "target-plus");
    expect(wrapper.find("[data-test=target]").text()).toBe("12");
    // 6. Langues, puis tout part ensemble.
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 6 sur 6");
    expect(PUT.mock.calls.some((c) => c[0] === "/api/criteria")).toBe(false);

    await click(wrapper, "welcome-continue");
    expect(calls("/api/criteria").at(-1)).toEqual({
      ...CRITERIA,
      locations: ["VD"],
      // Le taux enregistré est gardé tant qu'on ne touche pas aux pastilles.
      min_rate: 80,
      remote_policy: "from_switzerland",
      // « Non renseigné » n'écarte rien (PR 17).
      language_levels: { francais: "unknown", allemand: "unknown", italien: "unknown", anglais: "unknown" },
    });
    expect(calls("/api/settings").at(-1)).toMatchObject({ orp_monthly_target: 12, orp_due_day: 5 });
    expect(calls("/api/welcome").at(-1)).toMatchObject({
      step: 4,
      goal: "orp",
      roles: ["Infirmière", "Aide-soignante", "Sage-femme"],
      trade: "Infirmière",
    });
    // Le téléphone reste désactivé : rien n'est envoyé.
    expect(PUT.mock.calls.some((c) => c[0] === "/api/notifications/phone")).toBe(false);
  });

  it("le lieu et le taux (§60) : une ville tapée devient une pastille, « Toute la Suisse » efface ; le taux choisi", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["Infirmière"] });
    await click(wrapper, "welcome-continue");
    await click(wrapper, "place-all");
    expect(wrapper.get("[data-test=place-all]").attributes("aria-pressed")).toBe("true");
    await wrapper.get("[data-test=place-input]").setValue("Lausanne");
    await wrapper.get("[data-test=place-input]").trigger("keydown", { key: "Enter" });
    expect(wrapper.get("[data-test=place-all]").attributes("aria-pressed")).toBe("false");
    expect(wrapper.get("[aria-label='Retirer Lausanne']").attributes("aria-pressed")).toBe("true");
    await click(wrapper, "welcome-continue");
    const rate = (label: string) => wrapper.findAll("[data-test=rates] button").find((b) => b.text() === label)!;
    await rate("Dès 60\u00A0%").trigger("click");
    await throughQuestions(wrapper);
    expect(calls("/api/criteria").at(-1)).toMatchObject({ locations: ["Lausanne"], min_rate: 60 });
    expect(calls("/api/welcome").filter((c) => c.sources).at(-1)).toEqual({ sources: { roles: "default", places: "user", rate: "user" } });
  });

  it("« Tous » : peu importe ; le retour revient à la question d’avant, sans l’objectif si « Non »", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["Infirmière"] });
    await click(wrapper, "welcome-continue");
    await click(wrapper, "welcome-continue");
    const rate = (label: string) => wrapper.findAll("[data-test=rates] button").find((b) => b.text() === label)!;
    await rate("Tous").trigger("click");
    await click(wrapper, "welcome-continue");
    await click(wrapper, "orp-no");
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 6 sur 6");
    await click(wrapper, "welcome-back");
    expect(question(wrapper)).toBe("Question 4 sur 6");
    await click(wrapper, "welcome-back");
    expect(question(wrapper)).toBe("Question 3 sur 6");
    await throughQuestions(wrapper);
    expect(calls("/api/criteria").at(-1)).toMatchObject({ min_rate: null });
    // Retour depuis l'alerte : la dernière question.
    await click(wrapper, "welcome-back");
    expect(question(wrapper)).toBe("Question 6 sur 6");
    // Retour depuis la question 1 : le CV.
    for (let i = 0; i < 4; i++) await click(wrapper, "welcome-back");
    expect(question(wrapper)).toBe("Question 1 sur 6");
    await click(wrapper, "welcome-back");
    expect(wrapper.find(".wq").exists()).toBe(false);
    expect(wrapper.find("[data-test=cv-upload]").exists()).toBe(true);
  });

  it("sans ORP : pas d’objectif, pas d’objectif enregistré", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null });
    for (let i = 0; i < 3; i++) await click(wrapper, "welcome-continue");
    await click(wrapper, "orp-no");
    await click(wrapper, "welcome-continue");
    expect(question(wrapper)).toBe("Question 6 sur 6");
    expect(wrapper.find("[data-test=target]").exists()).toBe(false);
    await toOffers(wrapper);
    expect(calls("/api/settings").at(-1)).toMatchObject({ orp_monthly_target: null });
    expect(calls("/api/welcome").some((c) => c.step === 4 && c.goal === "job")).toBe(true);
  });

  it("le taux choisi et toutes les langues renseignées partent avec les critères (audit du 1.12, bug 17)", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null, roles: ["Infirmière"] });
    await click(wrapper, "welcome-continue");
    await click(wrapper, "welcome-continue");
    const rate = (label: string) => wrapper.findAll("[data-test=rates] button").find((b) => b.text() === label)!;
    await rate("Dès 60\u00A0%").trigger("click");
    await click(wrapper, "welcome-continue");
    await click(wrapper, "orp-no");
    await click(wrapper, "welcome-continue");
    await wrapper.get("[data-test=level-francais]").setValue("native");
    await wrapper.get("[data-test=level-allemand]").setValue("notions");
    await toOffers(wrapper);
    expect(calls("/api/criteria").at(-1)).toMatchObject({ min_rate: 60, language_levels: { francais: "native", allemand: "notions" } });
  });

  it("« Passer pour l’instant » : les premiers pas finis, l’alerte gardée où elle en est, l’Accueil", async () => {
    const { wrapper, router } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null }, { offers: [OFFER] });
    await toOffers(wrapper);
    expect(PUT.mock.calls.some((c) => String(c[0]).startsWith("/api/alert-searches"))).toBe(false);
    expect(calls("/api/welcome").at(-1)).toEqual({ done: true, postponed: false });
    expect(router.currentRoute.value.path).toBe("/aujourdhui");
  });

  it("l’alerte en 3 parties (étape 4 sur 4) : l’adresse copiée et jobup ouvert, le code reçu puis copié, « C’est validé sur jobup », « C’est prêt »", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null });
    await throughQuestions(wrapper);
    expect(calls("/api/welcome").at(-1)).toMatchObject({ step: 4 });
    expect(wrapper.get("[data-test=compteur-etapes]").attributes("aria-label")).toBe("Étape 4 sur 4");
    expect(wrapper.get("h1").text().replace(/\s+/g, " ")).toBe("Ton alerte jobup");
    // « Passer » quitte l'en-tête à l'étape 4 ; « Passer pour l'instant » est sous le bouton.
    expect(wrapper.find("[data-test=welcome-later]").exists()).toBe(false);
    expect(wrapper.find("[data-test=welcome-alert-later]").exists()).toBe(true);
    const parts = () => wrapper.findAll("[data-test^=welcome-alert-part-]").map((p) => p.find(".ui-partie-ligne").text());
    expect(parts()).toEqual(["1Ouvre jobupÀ faire", "2Le code de jobupÀ faire", "3Valide sur jobupÀ faire"]);
    expect(wrapper.get("[data-test=champ-copie]").text()).toBe("lea+0mwdr89t@alertes.joba1.ch");
    // La première recherche seulement ; le lien ouvre jobup lui-même, dans un nouvel onglet.
    const open = wrapper.get("[data-test=welcome-alert-open]");
    expect(open.attributes("href")).toBe("https://www.jobup.ch/fr/emplois/?term=DevOps");
    expect(open.attributes("target")).toBe("_blank");
    await open.trigger("click");
    expect(open.text()).toContain("Adresse copiée");
    await new Promise((done) => setTimeout(done, 2100));
    await flushPromises();
    // La partie la plus avancée est gardée sur le serveur.
    expect(calls("/api/welcome").at(-1)).toEqual({ alert_step: 2 });
    expect(parts()[1]).toBe("Le code de jobupEn attente de jobup");
    expect(wrapper.get("[data-test=welcome-alert-part-2]").text()).toContain("Depuis");
    expect(wrapper.find("[data-test=welcome-alert-reopen]").attributes("href")).toBe("https://www.jobup.ch/fr/emplois/?term=DevOps");
    wrapper.unmount();
  });

  it("le code reçu : 6 cases, « Copier le code », puis « C’est validé sur jobup » note jobup et ouvre « C’est prêt »", async () => {
    const { wrapper, router } = await mountWelcome({ status: "pending", step: 4, goal: "job", trade: null, alert_step: 2 }, { code: fresh() });
    await flushPromises();
    const part = () => wrapper.get("[data-test=welcome-alert-part-2]");
    expect(part().find(".ui-partie-ligne").text()).toBe("Le code de jobupReçu");
    expect(part().get("[role=group]").attributes("aria-label")).toBe("Code de jobup");
    expect(part().findAll(".ui-code-case").map((c) => c.text()).join("")).toBe("482913");
    expect(wrapper.get("[data-test=welcome-alert-status]").text()).toBe("Code de jobup reçu : 4 8 2 9 1 3.");
    await click(wrapper, "welcome-alert-copy");
    expect(wrapper.find("[data-test=welcome-alert-copied]").exists()).toBe(true);
    expect(calls("/api/welcome").at(-1)).toEqual({ alert_step: 3 });
    expect(wrapper.get("[data-test=welcome-alert-part-3]").text()).toContain("Colle le code sur jobup, puis valide l’alerte.");
    await click(wrapper, "welcome-alert-validated");
    expect(PUT).toHaveBeenCalledWith("/api/alert-searches/{search_id}/sites/{site}", { params: { path: { search_id: 5, site: "jobup" } } });
    expect(calls("/api/welcome").at(-1)).toEqual({ alert_step: null, done: true, postponed: false });
    const ready = wrapper.get("[data-test=welcome-ready]");
    expect(wrapper.get("h1").text().replace(/\s+/g, " ")).toBe("C’est prêt");
    expect(ready.findAll(".ui-partie-ligne").map((l) => l.text())).toEqual(["Ton compteFait", "Ton CVFait", "Ce que tu cherchesFait", "Ton alerte jobup"]);
    expect(ready.text()).toContain("En attente du premier envoi");
    expect(ready.text()).toContain("Ta première alerte arrive en général demain matin.");
    await click(wrapper, "welcome-finish");
    expect(router.currentRoute.value.path).toBe("/aujourdhui");
    wrapper.unmount();
  });

  it("l’attente : « Toujours rien ? » à 2 minutes avec l’adresse et « Copier », l’erreur à 5 minutes et « Recommencer »", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { wrapper } = await mountWelcome({ status: "pending", step: 4, goal: "job", trade: null, alert_step: 2 });
      await vi.advanceTimersByTimeAsync(121_000);
      const part = () => wrapper.get("[data-test=welcome-alert-part-2]");
      expect(part().text()).toContain("Toujours rien ?");
      expect(part().text()).toContain("Depuis 2 min");
      expect(part().get("[data-test=champ-copie]").text()).toBe("lea+0mwdr89t@alertes.joba1.ch");
      await vi.advanceTimersByTimeAsync(180_000);
      expect(part().find(".ui-partie-ligne").text()).toBe("!Le code de jobupErreur");
      expect(part().text()).toContain("Recommence la partie 1 : jobup renverra un code.");
      await click(wrapper, "welcome-alert-restart");
      expect(wrapper.get("[data-test=welcome-alert-part-1]").find(".ui-partie-ligne").text()).toBe("1Ouvre jobupÀ faire");
      expect(wrapper.find("[data-test=welcome-alert-open]").exists()).toBe(true);
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it("jobup demande de confirmer : « Ouvrir sur jobup » est un lien que la personne ouvre, jamais jobA1 (règle I-6)", async () => {
    const confirm = { search_id: 5, site: "jobup", subject: "Confirme ton alerte", received_at: "2026-12-29T09:00:00Z", url: "https://www.jobup.ch/fr/confirmer/abc" };
    const { wrapper } = await mountWelcome({ status: "pending", step: 4, goal: "job", trade: null, alert_step: 2 }, { alerts: { ...ALERTS, to_confirm: [confirm] } });
    expect(wrapper.get("[data-test=welcome-alert-part-2]").text()).toContain("jobup demande de confirmer l’alerte.");
    const link = wrapper.get("[data-test=welcome-alert-confirm]");
    expect(link.attributes("href")).toBe("https://www.jobup.ch/fr/confirmer/abc");
    expect(link.attributes("target")).toBe("_blank");
    POST.mockResolvedValue({ data: {} });
    await link.trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/alert-searches/confirmations/{search_id}", { params: { path: { search_id: 5 } } });
    expect(wrapper.find("[data-test=welcome-alert-validated]").exists()).toBe(true);
    wrapper.unmount();
  });

  it("l’alerte rouverte depuis Aujourd’hui : la flèche et « C’est validé sur jobup » y ramènent", async () => {
    for (const test of ["welcome-back", "welcome-alert-validated"]) {
      const { wrapper, router } = await mountWelcome({ status: "done", step: 9, goal: "job", trade: null, alert_step: 3 }, { path: "/bienvenue?etape=alerte", code: fresh() });
      expect(wrapper.find("[data-test=welcome-alert]").exists()).toBe(true);
      // Reprise à la partie du code : le code reçu se montre de nouveau, à copier.
      expect(wrapper.find("[data-test=welcome-alert-copy]").exists()).toBe(true);
      if (test === "welcome-alert-validated") await click(wrapper, "welcome-alert-copy");
      await click(wrapper, test);
      expect(router.currentRoute.value.path).toBe("/aujourdhui");
      expect(calls("/api/welcome").filter((c) => !("alert_step" in c))).toEqual([]);
      wrapper.unmount();
    }
  });

  it("l’alerte ouverte depuis la page Alertes vide (AlertesVide, §72c) : les mêmes boutons ramènent aux Alertes", async () => {
    for (const test of ["welcome-back", "welcome-alert-validated"]) {
      const { wrapper, router } = await mountWelcome({ status: "done", step: 9, goal: "job", trade: null, alert_step: 3 }, { path: "/bienvenue?etape=alerte&retour=alertes", code: fresh() });
      if (test === "welcome-alert-validated") await click(wrapper, "welcome-alert-copy");
      await click(wrapper, test);
      expect(router.currentRoute.value.path).toBe("/candidatures/alertes");
      wrapper.unmount();
    }
  });

  it("« Passer » remet à plus tard ; un accueil repris revient à son étape", async () => {
    const { wrapper, router } = await mountWelcome({ status: "postponed", step: 3, goal: null, trade: null });
    expect(wrapper.get("[data-test=compteur-etapes]").attributes("aria-label")).toBe("Étape 3 sur 4");
    await click(wrapper, "welcome-later");
    expect(calls("/api/welcome").at(-1)).toEqual({ postponed: true });
    expect(router.currentRoute.value.path).toBe("/aujourdhui");
  });

  it("en changeant d’étape, le focus va au titre de la nouvelle (docs/69 §4)", async () => {
    const { wrapper } = await mountWelcome({ status: "pending", step: 3, goal: null, trade: null }, { attach: true });
    await throughQuestions(wrapper);
    await vi.waitFor(async () => {
      await flushPromises();
      expect(document.activeElement?.tagName).toBe("H1");
      expect(document.activeElement?.textContent?.replace(/\s+/g, " ").trim()).toBe("Ton alerte jobup");
    });
    wrapper.unmount();
  });
});

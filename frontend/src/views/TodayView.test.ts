import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import TodayView from "./TodayView.vue";

const GET = vi.fn();
const PUT = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    POST: vi.fn(),
    PATCH: () => Promise.resolve({ response: { ok: true } }),
  },
}));
afterEach(() => vi.resetAllMocks());

const STEP_KEYS = ["cv", "criteria", "alerts", "keep", "send"] as const;
// Un compte neuf : les `done` premières étapes faites.
function starting(done: number, extra: Record<string, unknown> = {}) {
  return today({ first_steps: STEP_KEYS.map((key, i) => ({ key, done: i < done })), ...extra });
}

function today(extra: Record<string, unknown> = {}) {
  return {
    first_steps: STEP_KEYS.map((key) => ({ key, done: true })),
    first_steps_dismissed: false,
    has_offers: true,
    first_steps_offer_id: null,
    first_steps_finished: false,
    to_review: 12,
    month: "2026-10",
    month_count: 3,
    month_target: 20,
    to_follow_up: 2,
    orp_due_month: "2026-09",
    orp_due_date: "2026-10-05",
    last_collect_at: null,
    week: [
      { day: "2026-10-09", offers: 3, applications: 0 },
      { day: "2026-10-10", offers: 0, applications: 1 },
      { day: "2026-10-11", offers: 0, applications: 0 },
      { day: "2026-10-12", offers: 2, applications: 0 },
      { day: "2026-10-13", offers: 4, applications: 1 },
      { day: "2026-10-14", offers: 1, applications: 0 },
      { day: "2026-10-15", offers: 5, applications: 1 },
    ],
    orp_history: [
      { month: "2026-07", count: 22 },
      { month: "2026-08", count: 12 },
      { month: "2026-09", count: 20 },
    ],
    ...extra,
  };
}

const OFFER = { id: 1, title: "Ingénieur DevOps", company: "Acme SA", location: "Lausanne", score: 82, why: "Kubernetes : dans ton profil.", first_seen_at: "2026-10-14T08:00:00Z", links: [] };

function mockGet(day: unknown): void {
  GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/today" ? day : path === "/api/identity" ? { name: "Kevin Exemple" } : { items: [OFFER], offers: [OFFER] } }));
}

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/aujourdhui/tri", name: "triage", component: { template: "<div />" } },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  const wrapper = mount(TodayView, { global: { plugins: [router] } });
  await flushPromises();
  // L'Accueil du téléphone et l'éventail en petit sont chargés à part.
  await vi.dynamicImportSettled();
  await flushPromises();
  return wrapper;
}

function clearStorage(): void {
  try {
    localStorage.clear();
  } catch {
    // stockage indisponible : rien à nettoyer
  }
}

describe("Les premiers pas (docs/128)", () => {
  it("cinq lignes, « 2 sur 5 » : les faites cochées, la prochaine avec le seul bouton, garder et envoyer grisés (§23 du 15.11)", async () => {
    const summary = { skills: 12, trade: "DevOps", place: "Lausanne", min_rate: 80, kept: 0 };
    mockGet(starting(2, { has_offers: false, first_steps_summary: summary }));
    const wrapper = await mountView();
    const list = wrapper.find("[data-test=first-steps]");
    expect(list.find("h2").text()).toBe("Premiers pas");
    expect(list.find("[data-test=first-steps-count]").text()).toBe("2 sur 5");
    const cv = list.find("[data-test=first-step-cv]");
    expect(cv.text()).toContain("Ton CV est lu");
    expect(cv.text()).toContain("12 compétences reprises");
    expect(cv.text()).toContain("Fait");
    expect(list.find("[data-test=first-step-criteria]").text()).toContain("DevOps · Lausanne · Dès 80 %");
    const alert = list.find("[data-test=first-step-alerts]");
    expect(alert.text()).toContain("Créer ta première alerte");
    expect(alert.text()).toContain("jobup : 2 minutes");
    // Un seul bouton plein, sur la prochaine étape.
    const actions = list.findAll("[data-test=first-steps-action]");
    expect(actions).toHaveLength(1);
    expect(actions[0]!.text()).toBe("Créer mon alerte");
    expect(actions[0]!.attributes("href")).toBe("/bienvenue?etape=alerte");
    for (const key of ["keep", "send"]) {
      const step = list.find(`[data-test=first-step-${key}]`);
      expect(step.attributes("aria-disabled")).toBe("true");
      expect(step.text()).toContain("Dès ta première offre");
      expect(step.find("a").exists()).toBe(false);
    }
    // L'accroche d'un compte sans offre, et « Offres à trier » vide sans marque-page ni « Élargir ».
    expect(wrapper.find("[data-test=today-sentence]").text()).toBe("Bienvenue,tes offres arrivent bientôt");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    const none = wrapper.find("[data-test=today-no-triage]");
    expect(none.text()).toContain("Rien à trier pour l’instant");
    expect(none.text()).toContain("Tes premières offres arrivent après ta première alerte.");
    expect(none.find("svg").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-widen]").exists()).toBe(false);
    // Le tri, « À faire » et « À retenir » attendent (docs/interface.md n° 17).
    expect(wrapper.find("[data-test=action-band]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-tasks]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-retain]").exists()).toBe(false);
  });

  it("trois étapes faites sans offre : « 3 sur 5 », l’étape 4 dit quand la première arrive, aucun bouton", async () => {
    mockGet(starting(3, { has_offers: false, to_review: 0, to_follow_up: 0, follow_ups: [] }));
    const wrapper = await mountView();
    const list = wrapper.find("[data-test=first-steps]");
    expect(list.find("[data-test=first-steps-count]").text()).toBe("3 sur 5");
    expect(list.find("[data-test=first-step-alerts]").text()).toContain("Ta première alerte est créée");
    expect(list.find("[data-test=first-step-alerts]").text()).toContain("jobup · chaque jour");
    expect(list.find("[data-test=first-step-keep]").text()).toContain("Ta première offre arrive après la prochaine collecte");
    expect(list.find("[data-test=first-step-send]").text()).toContain("Dès ta première offre");
    expect(list.find("[data-test=first-steps-action]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    // Les deux liens restent, « Ajouter une offre vue ailleurs » compris.
    expect(wrapper.find("[data-test=start-add]").attributes("href")).toBe("/ajouter-une-offre");
    expect(wrapper.find("[data-test=orp-month]").exists()).toBe(true);
  });

  it("sans ORP (bug 21 de l’audit du 1.12) : ni bande ORP, ni justificatifs à remettre", async () => {
    mockGet(today({ orp_followed: false, orp_due_month: null, orp_due_date: null }));
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=orp-month]").exists()).toBe(false);
    expect(wrapper.find("[data-test=orp-due]").exists()).toBe(false);
    expect(wrapper.find("[data-test=orp-urgent]").exists()).toBe(false);
  });

  it("aucune offre encore : la carte Google Emplois sous les premiers pas, sans « en retard » (§22 du 15.11)", async () => {
    const url = "https://www.google.com/search?q=Comptable+emploi+Sion&udm=8";
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/today" ? starting(2, { has_offers: false, google_jobs: { terms: "Comptable", location: "Sion", url }, month: "2026-11", month_count: 0, month_target: 10, to_review: 0, to_follow_up: 0, follow_ups: [] }) : { items: [] } }),
    );
    const wrapper = await mountView();
    const card = wrapper.find("[data-test=google-jobs]");
    expect(card.find("strong").text()).toBe("Des offres pour toi, en attendant");
    expect(card.find("[data-test=google-jobs-search]").text()).toBe("Comptable · Sion");
    const google = card.find("[data-test=google-jobs-open]");
    expect(google.attributes("href")).toBe(url);
    expect(google.attributes("target")).toBe("_blank");
    expect(google.attributes("rel")).toBe("noopener noreferrer");
    expect(google.attributes("aria-label")).toBe("Voir les offres sur Google Emplois (nouvel onglet)");
    expect(card.find("[data-test=google-jobs-hide]").attributes("aria-label")).toBe("Masquer les offres Google Emplois");
    // Jamais au-dessus des premiers pas.
    const html = wrapper.html();
    expect(html.indexOf('data-test="first-steps"')).toBeLessThan(html.indexOf('data-test="google-jobs"'));
    const links = wrapper.find("[data-test=google-jobs-links]");
    expect(links.find("[data-test=start-add]").attributes("href")).toBe("/ajouter-une-offre");
    expect(links.find("[data-test=start-forward]").attributes("href")).toBe("/candidatures/alertes");
    expect(wrapper.find("[data-test=orp-month]").text()).toContain("10 candidatures d’ici le 5 décembre");
    expect(wrapper.find("[data-test=orp-month]").text()).not.toContain("retard");
  });

  it("premiers pas fermés : la carte vient en premier", async () => {
    const url = "https://www.google.com/search?q=Comptable+emploi&udm=8";
    mockGet(starting(3, { has_offers: false, first_steps_dismissed: true, google_jobs: { terms: "Comptable", location: null, url } }));
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=first-steps]").exists()).toBe(false);
    expect(wrapper.find("[data-test=google-jobs-search]").text()).toBe("Comptable");
  });

  it("« Masquer » demande sur place (bloc bleu à la place de la carte), puis masque tout de suite, sans « Annuler »", async () => {
    const url = "https://www.google.com/search?q=Comptable+emploi+Sion&udm=8";
    mockGet(starting(2, { has_offers: false, google_jobs: { terms: "Comptable", location: "Sion", url } }));
    PUT.mockResolvedValue({ response: { ok: true, status: 204 } });
    const wrapper = await mountView();
    await wrapper.find("[data-test=google-jobs-hide]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(wrapper.find("[data-test=google-jobs]").exists()).toBe(false);
    expect(wrapper.find(".inline-confirm-question").text()).toBe("Masquer la carte Google Emplois pour de bon ?");
    expect(wrapper.find("[data-test=inline-confirm-yes]").classes()).not.toContain("danger");
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=google-jobs]").exists()).toBe(true);
    expect(PUT).not.toHaveBeenCalled();
    await wrapper.find("[data-test=google-jobs-hide]").trigger("click");
    await flushPromises();
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    await vi.dynamicImportSettled();
    expect(PUT).toHaveBeenCalledWith("/api/google-jobs", { body: { hidden: true }, keepalive: false });
    expect(wrapper.find("[data-test=google-jobs]").exists()).toBe(false);
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.find("[data-test=start-forward]").exists()).toBe(true);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Carte Google Emplois masquée");
  });

  it("alertes prêtes, sans métier : pas de carte, les deux liens, et plus rien dès la première offre", async () => {
    mockGet(starting(3, { has_offers: false, google_jobs: null }));
    let wrapper = await mountView();
    expect(wrapper.find("[data-test=google-jobs]").exists()).toBe(false);
    expect(wrapper.find("[data-test=start-add]").exists()).toBe(true);
    expect(wrapper.find("[data-test=start-forward]").exists()).toBe(true);
    mockGet(starting(3, { has_offers: true, google_jobs: null }));
    wrapper = await mountView();
    expect(wrapper.find("[data-test=google-jobs-links]").exists()).toBe(false);
  });

  it("étape 4 en cours, des offres arrivées : « Trier mes offres » ouvre l’écran de tri, un seul bouton", async () => {
    mockGet(starting(3));
    const wrapper = await mountView();
    const actions = wrapper.findAll("[data-test=first-steps-action]");
    expect(actions).toHaveLength(1);
    expect(actions[0]!.text()).toBe("Trier mes offres");
    expect(actions[0]!.attributes("href")).toBe("/aujourdhui/tri");
    expect(wrapper.find("[data-test=first-step-send]").attributes("aria-disabled")).toBe("true");
  });

  it("étape 5 en cours : « Préparer une candidature » sur la dernière offre gardée", async () => {
    const summary = { skills: 12, trade: "DevOps", place: "Lausanne", min_rate: 80, kept: 3 };
    mockGet(starting(4, { first_steps_offer_id: 7, first_steps_summary: summary }));
    const wrapper = await mountView();
    const action = wrapper.find("[data-test=first-steps-action]");
    expect(action.text()).toBe("Préparer une candidature");
    expect(action.attributes("href")).toBe("/candidatures/offres/7/preparer");
    // Le vrai nombre d'offres gardées (Kevin, 16.11).
    expect(wrapper.find("[data-test=first-step-keep]").text()).toContain("3 offres gardées");
    expect(wrapper.find("[data-test=first-step-keep]").text()).toContain("Fait");
  });

  it("étape 1 à faire (parcours sans CV) : pas de bouton, les suivantes grisées", async () => {
    mockGet(starting(0, { has_offers: false }));
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=first-steps-count]").text()).toBe("0 sur 5");
    expect(wrapper.find("[data-test=first-steps-action]").exists()).toBe(false);
    expect(wrapper.find("[data-test=first-step-cv]").attributes("aria-disabled")).toBeUndefined();
    expect(wrapper.find("[data-test=first-step-alerts]").attributes("aria-disabled")).toBe("true");
  });

  it("pendant les premiers pas, pas de lien vers le bilan, mais « Cette semaine » (§22 du 15.11)", async () => {
    mockGet(starting(3, { rhythm: { target: 3, count: 0, days: [], research_today: true } }));
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=orp-month]").text()).not.toContain("Voir le bilan");
    expect(wrapper.find("[data-test=orp-bar-week]").text()).toBe("Cette semaine0 sur 3");
  });

  it("masquer les premiers pas : demande sur place, puis enregistré tout de suite ; un refus garde le bloc", async () => {
    mockGet(starting(2));
    PUT.mockResolvedValueOnce({ response: { ok: false, status: 500 } });
    const wrapper = await mountView();
    await wrapper.find("[data-test=first-steps-dismiss]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(wrapper.find("[data-test=first-steps]").exists()).toBe(false);
    expect(wrapper.find(".inline-confirm-question").text()).toBe("Masquer les premiers pas pour de bon ?");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(true);
    expect(wrapper.find("[data-test=hide-error]").exists()).toBe(true);
    PUT.mockResolvedValue({ response: { ok: true, status: 204 } });
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    await vi.dynamicImportSettled();
    expect(PUT).toHaveBeenLastCalledWith("/api/first-steps", { body: { dismissed: true } });
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.find("[data-test=first-steps]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-sentence]").exists()).toBe(true);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Premiers pas masqués");
  });

  it("tout fait : pas de carte ; la réussite quand le serveur le dit", async () => {
    mockGet(today());
    let wrapper = await mountView();
    expect(wrapper.find("[data-test=first-steps]").exists()).toBe(false);
    PUT.mockResolvedValue({ response: { ok: true } });
    mockGet(today({ first_steps_finished: true, first_application: { id: 7, company: "Logitech", sent_at: "2026-11-12" } }));
    wrapper = await mountView();
    expect(document.body.textContent).toContain("Première candidature notée");
    // « {Entreprise} · {date courte} » (section 44, Kevin le 17.11).
    expect(document.body.querySelector("[data-test=first-application-line]")?.textContent).toBe("Logitech · 12 nov.");
    expect(PUT).toHaveBeenCalledWith("/api/first-steps", { body: { celebrated: true } });
    wrapper.unmount();
  });
});

describe("Aujourd’hui sur ordinateur (maquette AujourdhuiOrdinateurV2 du 13 novembre, état « repos » du 14)", () => {
  const days = [19, 20, 21, 22, 23, 24, 25].map((d, i) => ({ day: `2026-10-${d}`, research: i < 5, sent: i === 1 ? 2 : 0, paused: false }));
  const rhythm = (extra: Record<string, unknown> = {}) => ({ target: 3, count: 1, days, research_today: true, ...extra });
  // Le jour de Zurich, comme l'interface : entre 23 h et minuit UTC, le jour du runner a un jour de retard.
  const isoIn = (n: number): string => {
    const d = new Date(`${new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Zurich" })}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  // Le jeudi 1er octobre 2026, 9 h : 22 jours ouvrables jusqu'au 30.
  function onFirstOfOctober(): void {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 9, 1, 9));
  }
  afterEach(() => {
    vi.useRealTimers();
    clearStorage();
  });

  it("l’accroche : « Bonjour », le titre (l’action du jour, sa fin à la main) en un seul titre, la phrase, le personnage", async () => {
    onFirstOfOctober();
    mockGet(today({ rhythm: rhythm(), orp_due_month: null, orp_due_date: null, to_review: 1 }));
    const wrapper = await mountView();
    const band = wrapper.find("[data-test=today-band]");
    expect(band.find("[data-test=page-eyebrow]").text()).toBe("Bonjour Kevin");
    // Le personnage est décoratif : aucun texte dans l'image.
    expect(band.find("img").attributes("alt")).toBe("");
    // 17 candidatures en 22 jours ouvrables : 1 par jour.
    const title = band.find("h1");
    // Écrit à la main comme ses variantes, sans point final (Kevin, 18.11).
    expect(title.text().replace(/\s+/g, " ")).toBe("1 candidature à envoyer");
    expect(band.findAll("h1")).toHaveLength(1);
    expect(title.findAll(".aj-hand")).toHaveLength(1);
    expect(band.find("[data-test=today-sub]").exists()).toBe(false);
    expect(GET).toHaveBeenCalledWith("/api/offers", { params: { query: { view: "to_review", sort: "score", limit: 5 } } });
    // Plus de bande d'action ni de « À retenir » : le tri est une tâche.
    expect(wrapper.find("[data-test=action-band]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-retain]").exists()).toBe(false);
  });

  it("le titre suit la situation : objectif atteint, jour de repos, pause", async () => {
    const nothing = { to_review: 0, to_follow_up: 0, orp_due_month: null, orp_due_date: null };
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/today" ? today({ ...nothing, month_count: 20, rhythm: rhythm({ count: 3 }) }) : { items: [] } }),
    );
    let wrapper = await mountView();
    // L'objectif du mois atteint (lot du 13 novembre au soir, §6) : en vert, puis la suite en bleu.
    const hands = wrapper.findAll("[data-test=today-sentence] .aj-hand");
    expect(hands.map((h) => h.text())).toEqual(["Objectif du mois atteint,", "la suite est en plus"]);
    expect(hands[0]!.classes()).toContain("aj-hand-reached");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    expect(wrapper.find("[data-test=month-count]").text()).toBe("20 sur 20");
    expect(wrapper.find("[data-test=today-tasks]").exists()).toBe(false);

    mockGet(today({ rhythm: rhythm({ research_today: false, count: 3 }), orp_due_date: isoIn(2) }));
    wrapper = await mountView();
    expect(wrapper.find("h1").text().replace(/\s+/g, " ")).toBe("Jour de repos");
    // Le jour de repos suit le gabarit commun (planche AujourdhuiOrdinateurV2, état « repos », 14 novembre) : tout le
    // titre à la main, la liste « Si tu veux avancer », la barre ORP et « 3 sur 3, faite », les offres à trier.
    expect(wrapper.find(".aj").exists()).toBe(true);
    expect(wrapper.find("[data-test=today-sentence] .aj-hand").text()).toBe("Jour de repos");
    expect(wrapper.find("[data-test=page-eyebrow]").text()).toBe("Bonjour Kevin");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    expect(wrapper.find("#today-todo-title").text()).toBe("Si tu veux avancer");
    expect(wrapper.findAll("[data-test=today-tasks] li").map((li) => li.find("a").attributes("data-test"))).toEqual(["orp-urgent", "triage"]);
    expect(wrapper.find("[data-test=today-later] [data-test=follow-ups]").exists()).toBe(true);
    expect(wrapper.find("[data-test=orp-bar-week] span").text()).toBe("3 sur 3, faite");
    expect(wrapper.find(".rhythm-band-days").exists()).toBe(false);

    mockGet(today({ rhythm: rhythm({ pause_until: "2026-11-03" }), orp_due_date: isoIn(-3) }));
    wrapper = await mountView();
    expect(wrapper.find("h1").text().replace(/\s+/g, " ")).toBe("En pause");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
  });

  it("les tâches : en retard, envoyer, trier, préparer un entretien, puis « Quand tu as le temps »", async () => {
    onFirstOfOctober();
    const soon = new Date(Date.now() + 3 * 3600_000).toISOString();
    const followUps = [
      { application_id: 9, company: "Maquette Médias", job_title: "DevOps", orp_month: "2026-09", sent_at: isoIn(-12), status: "relancee" },
      { application_id: 10, company: "Témoin SA", job_title: "SRE", orp_month: "2026-09", sent_at: isoIn(-10), status: "en_attente" },
    ];
    GET.mockImplementation((path: string, opts?: { params?: { query?: Record<string, unknown> } }) => {
      const query = opts?.params?.query ?? {};
      if (path === "/api/today")
        return Promise.resolve({
          data: today({
            to_follow_up: 6,
            follow_ups: followUps,
            orp_due_date: isoIn(-3),
            upcoming_interviews: [{ application_id: 4, company: "Bientôt SA", at: soon }],
            interviews_to_review: [{ application_id: 5, company: "Passé SA", interview_on: "2026-10-15", link: "/candidatures/suivi" }],
            alerts_waiting: 1,
            rhythm: rhythm(),
            to_review: 1,
            ready_to_send: 2,
            ready_offer_id: 7,
            kept: 3,
          }),
        });
      if (query.view === "in_progress")
        return Promise.resolve({
          data: {
            items: [
              { id: 7, title: "SRE", company: "Beta SA", status: "preparing" },
              { id: 8, title: "Ops", company: "Gamma", status: "preparing" },
              { id: 9, title: "Envoyée", company: "Delta", status: "applied" },
            ],
          },
        });
      return Promise.resolve({ data: { items: [{ ...OFFER, score: 90 }], offers: [{ ...OFFER, score: 90 }] } });
    });
    const wrapper = await mountView();
    const section = wrapper.find("[data-test=today-tasks]");
    expect(section.find("h2").text()).toBe("À faire");
    expect(section.findAll(".today-task").map((r) => r.attributes("data-test"))).toEqual([
      "orp-urgent",
      "ready-to-send",
      "triage",
      "upcoming-interview",
      "interview-to-review",
      "alerts-waiting",
    ]);
    // Les tons : le retard en pêche, l'entretien en vert.
    expect(section.find("[data-test=orp-urgent]").classes()).toContain("tone-late");
    expect(section.find("[data-test=upcoming-interview]").classes()).toContain("tone-interview");
    expect(section.find("[data-test=ready-to-send]").classes()).toContain("tone-normal");
    expect(section.find("[data-test=orp-urgent] strong").text()).toBe("Remettre les justificatifs de septembre");
    expect(section.find("[data-test=orp-urgent] .aj-action").text()).toBe("Remettre");
    // Les tâches sont numérotées ; celle en retard est la première et le dit (PR 49).
    expect(section.element.querySelector("ol")).not.toBeNull();
    // « Remettre les justificatifs » se coche (§61 du 17.11) : un cercle à la place du 1, les autres gardent leur numéro.
    expect(section.findAll(".aj-num").map((n) => n.text())).toEqual(["", "2", "3", "4", "5", "6"]);
    expect(section.get("[data-test=orp-task-check]").attributes("role")).toBe("checkbox");
    expect(section.get("[data-test=orp-task-check]").attributes("aria-checked")).toBe("false");
    expect(section.find("[data-test=orp-urgent]").text()).toMatch(/En retard depuis le \d/);
    // L'accroche : le retard d'abord, à la main, puis le rythme du jour.
    const hands = wrapper.findAll("[data-test=today-sentence] .aj-hand").map((h) => h.text());
    expect(hands[0]).toBe("1 justificatif en retard,");
    expect(hands[1]).toMatch(/^puis \d+ candidatures?$/);
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    // « Quand tu as le temps » garde son icône, sans numéro.
    expect(wrapper.find("[data-test=today-later] .aj-num").exists()).toBe(false);
    // La carte des justificatifs est en tête du Bilan › ORP (récapitulatif du 11 novembre, PR 29).
    expect(section.find("[data-test=orp-urgent]").attributes("href")).toBe("/bilan");
    // « Envoyer » (Kevin, 3.12.2026) : 2 prêtes couvrent le rythme du jour (1) : pas de « Préparer ».
    const send = section.find("[data-test=ready-to-send]");
    expect(send.find("strong").text()).toBe("Envoyer 2 candidatures");
    expect(send.text()).toContain("Lettres et CV déjà prêts");
    expect(send.find(".aj-action").text()).toBe("Envoyer");
    expect(send.attributes("href")).toBe("/candidatures/offres/7/preparer?doc=postuler");
    expect(hands[1]).toBe("puis 2 candidatures");
    const triage = section.find("[data-test=triage]");
    expect(triage.find("strong").text()).toBe("Trier 1 offre");
    expect(triage.text()).toContain("Pas encore vues");
    expect(triage.attributes("href")).toBe("/aujourdhui/tri");
    expect(section.find("[data-test=upcoming-interview]").text()).toMatch(/Bientôt SA · (aujourd’hui|demain) à/);
    // Toute la carte est le lien : pas de bouton dedans (le cercle à cocher est à côté du lien, pas dedans).
    expect(section.find("a button").exists()).toBe(false);
    const later = wrapper.find("[data-test=today-later]");
    expect(later.find("h2").text()).toBe("Quand tu as le temps");
    const follow = later.find("[data-test=follow-ups]");
    expect(follow.find("strong").text()).toBe("Relancer 6 candidatures");
    expect(follow.text()).toContain("La plus ancienne attend depuis 12 jours");
    // Envoyées ouverte sur la plus ancienne en attente (la 9 est déjà relancée), carte « Relance conseillée »
    // visible (Kevin, 8.12, point 4).
    expect(follow.attributes("href")).toBe("/candidatures/suivi?candidature=10");
  });

  // Les lignes « Envoyer », « Préparer » et « Trier » (Kevin, 3.12.2026, paquet accueil-preparer du 2.12).
  function mockLines(extra: Record<string, unknown>): void {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/today" ? today({ to_follow_up: 0, follow_ups: [], orp_due_month: null, orp_due_date: null, rhythm: rhythm(), ...extra }) : { items: [] } }),
    );
  }

  it("rien de prêt, aucune offre gardée, rien à trier (état « rien ») : « Préparer · Choisir », sans bloc à trier", async () => {
    onFirstOfOctober();
    mockLines({ month_target: 40, to_review: 0 });
    const wrapper = await mountView();
    const section = wrapper.find("[data-test=today-tasks]");
    expect(section.findAll(".today-task").map((r) => r.attributes("data-test"))).toEqual(["preparing"]);
    const row = section.find("[data-test=preparing]");
    expect(row.find("strong").text()).toBe("Préparer 2 candidatures");
    expect(row.text()).toContain("Choisis tes offres dans Candidatures");
    expect(row.find(".aj-action").text()).toBe("Choisir");
    expect(row.attributes("href")).toBe("/candidatures/offres");
    // Le titre dit le même nombre ; le bloc « offres à trier » de droite disparaît.
    expect(wrapper.find("h1").text().replace(/\s+/g, " ")).toBe("2 candidatures à envoyer");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-no-triage]").exists()).toBe(false);
    expect(section.findAll(".aj-num").map((n) => n.text())).toEqual(["1"]);
  });

  it("1 prête et des offres gardées : « Envoyer 1 » puis « Préparer 1 · Tu as 3 offres gardées »", async () => {
    onFirstOfOctober();
    mockLines({ month_target: 40, to_review: 0, ready_to_send: 1, ready_offer_id: 5, kept: 3 });
    const wrapper = await mountView();
    const section = wrapper.find("[data-test=today-tasks]");
    expect(section.findAll(".today-task").map((r) => r.attributes("data-test"))).toEqual(["ready-to-send", "preparing"]);
    expect(section.find("[data-test=ready-to-send] strong").text()).toBe("Envoyer 1 candidature");
    const row = section.find("[data-test=preparing]");
    expect(row.find("strong").text()).toBe("Préparer 1 candidature");
    expect(row.text()).toContain("Tu as 3 offres gardées");
    expect(row.find(".aj-action").text()).toBe("Préparer");
    expect(row.attributes("href")).toBe("/candidatures/offres?statut=later");
    expect(wrapper.find("h1").text().replace(/\s+/g, " ")).toBe("2 candidatures à envoyer");
  });

  it("« Trier » compte les offres du jour pas encore triées (Kevin, 13.12) ; la liste finie, la ligne disparaît", async () => {
    onFirstOfOctober();
    // 277 offres non vues en tout : elles restent dans Candidatures › Offres, pas dans le tri du jour.
    const offers = [{ ...OFFER, id: 1, status: "later" }, { ...OFFER, id: 2, status: "to_review" }, { ...OFFER, id: 3, status: "to_review" }];
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/today" ? today({ to_follow_up: 0, follow_ups: [], orp_due_month: null, orp_due_date: null, rhythm: rhythm(), to_review: 277 }) : path === "/api/triage" ? { day: "2026-10-01", offers } : { items: [] } }),
    );
    const wrapper = await mountView();
    const triage = wrapper.find("[data-test=triage]");
    expect(triage.find("strong").text()).toBe("Trier 2 offres");
    expect(triage.attributes("href")).toBe("/aujourdhui/tri");
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    // L'éventail reprend à la 2e offre de la liste : « 2 sur 3 ».
    expect(wrapper.find("[data-test=triage-mini-count]").text()).toBe("2 sur 3");
    // Les deux dernières triées : plus de ligne « Trier », l'éventail dit « Tri terminé · À demain ».
    await wrapper.find("[data-test=triage-mini-keep]").trigger("click");
    await wrapper.find("[data-test=triage-mini-dismiss]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=triage]").exists()).toBe(false);
    expect(wrapper.find("[data-test=today-sub]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-mini-done]").exists()).toBe(true);
  });

  it("liste du jour déjà finie au chargement (rechargement, ou fini sur le téléphone) : ni « Trier » ni éventail", async () => {
    onFirstOfOctober();
    const offers = [{ ...OFFER, id: 1, status: "later" }, { ...OFFER, id: 2, status: "ignored" }];
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/today" ? today({ to_follow_up: 0, follow_ups: [], orp_due_month: null, orp_due_date: null, rhythm: rhythm(), to_review: 277 }) : path === "/api/triage" ? { day: "2026-10-01", offers } : { items: [] } }),
    );
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=triage]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-mini]").exists()).toBe(false);
  });

  it("la bande ORP de la colonne de droite : le mois, la semaine, et « Voir le suivi »", async () => {
    onFirstOfOctober();
    mockGet(today({ rhythm: rhythm() }));
    const wrapper = await mountView();
    const card = wrapper.find("[data-test=orp-month]");
    expect(card.find("h2").text()).toBe("ORP");
    expect(card.find("[data-test=orp-month-link]").text()).toBe("Voir le suivi");
    expect(card.find("[data-test=orp-month-link]").attributes("href")).toBe("/bilan/orp");
    expect(card.find("[data-test=month-count]").text()).toBe("3 sur 20");
    expect(card.text()).toContain("Mois ORP · octobre");
    expect(card.find("[data-test=month-left]").text()).toContain("dans les temps");
    // La barre ORP (PR 48) : la semaine tient en une ligne, sans les ronds des jours.
    expect(card.find("[data-test=orp-bar-week]").text()).toBe("Cette semaine1 sur 3");
    expect(card.findAll("a")).toHaveLength(1);
  });
});

describe("Aujourd’hui, les moments (docs/123 §2)", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    clearStorage();
  });

  it("R : l’objectif atteint, une victoire une seule fois par mois", async () => {
    mockGet(today({ month_count: 20, month_target: 20 }));
    const first = await mountView();
    expect(document.body.querySelector("[data-test=goal-moment]")?.textContent).toContain("Objectif du mois atteint");
    // L'illustration de la réussite à la place du visage (planche « Illustrations »).
    expect(document.body.querySelector("[data-test=goal-moment] .illu")).not.toBeNull();
    expect(document.body.querySelector("[data-test=goal-moment] .face-mark")).toBeNull();
    first.unmount();
    document.body.innerHTML = "";
    await mountView();
    expect(document.body.querySelector("[data-test=goal-moment]")).toBeNull();
  });
});

describe("La scène des 4 personnages (§59 du 17.11) : un seul des trois par écran", () => {
  it("dans le bandeau pêche, 340 px de large, décorative ; pas de « Pas de connexion » avec elle", async () => {
    mockGet(today());
    const wrapper = await mountView();
    const scene = wrapper.find(".aj-hero [data-illustration=troupe]");
    expect(scene.attributes("data-scene")).toBe("accueil-orp");
    expect(scene.attributes("alt")).toBe("");
    expect(scene.attributes("style")).toContain("--troupe-w-wide: 340px");
    expect(wrapper.find(".network-error, [data-test=network-error]").exists()).toBe(false);
  });

  it("panne de réseau : « Pas de connexion » seul, sans la scène", async () => {
    GET.mockRejectedValue(new TypeError("Failed to fetch"));
    const wrapper = await mountView();
    expect(wrapper.find("[data-illustration=troupe]").exists()).toBe(false);
  });
});

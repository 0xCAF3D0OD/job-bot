import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import OrpMeetingView from "./OrpMeetingView.vue";

const GET = vi.fn();
const PUT = vi.fn();
const DELETE = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    POST: (...a: unknown[]) => POST(...a),
    GET: (...a: unknown[]) => GET(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
  },
}));

const PREP = {
  summaries: ["Septembre 2026 : 12 candidatures (objectif 12).", "Octobre 2026 : 4 candidatures (objectif 12)."],
  works: null,
  blockers: ["Aucune réponse en 3 mois, sur 12 candidatures."],
  missing: [{ skill: "Terraform", count: 8, training_id: 3, training_title: "Terraform Associate" }],
  offers: 12,
  questions: [
    { key: "funding:3", text: "Est-il possible de financer la formation « Terraform Associate » ?", checked: true },
    { key: "intermediate", text: "Si je prends un emploi temporaire, comment déclarer un gain intermédiaire ?", checked: false },
  ],
  obligations: [{ text: "Preuves de septembre 2026 : à remettre au plus tard le 5 octobre.", due: "2026-10-05", done: true }],
};
const EMPTY = {
  outcome_at: null,
  agreed_target: null,
  measures: [],
  assignments: null,
  note: null,
  asked: [],
  next_starts_at: null,
  sheet_text: null,
};
const MEETING = { id: 1, starts_at: "2099-10-22T07:30:00Z", place: "ORP de Lausanne", advisor: null, ...EMPTY };
const MORE = { past: [], target: 12, trainings: [{ id: 3, title: "Terraform Associate", accepted: false }] };

beforeEach(() => {
  GET.mockReset();
  PUT.mockReset();
});

describe("Rendez-vous ORP (docs/83)", () => {
  it("le nécessaire : une ligne par mois, pas de partie vide, ce qui reste à faire (docs/131)", async () => {
    const months = [
      { month: "2026-09", count: 10, target: 10, answered: 4, interviews: 1 },
      { month: "2026-10", count: 6, target: 10, answered: 1, interviews: 1 },
    ];
    const obligations = [
      { text: "Preuves de septembre 2026 : à remettre au plus tard le 5 octobre.", due: "2026-10-05", done: true },
      { text: "Rendez-vous le 27 octobre à 09:30.", due: "2026-10-27", done: false },
    ];
    const prep = { ...PREP, months, obligations, blockers: [], works: null, missing: [] };
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: prep, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const lines = wrapper.findAll("[data-test=sheet-summary] li").map((li) => li.text().replace(/\s+/g, " "));
    expect(lines).toEqual([
      "Septembre 2026 · 10 candidatures sur 10 · 4 réponses · 1 entretien",
      "Octobre 2026 · 6 candidatures sur 10 · 1 réponse · 1 entretien",
    ]);
    expect(wrapper.find("[data-test=sheet-blockers]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sheet-missing]").exists()).toBe(false);
    const duties = wrapper.find("[data-test=sheet-obligations]");
    expect(duties.findAll("li")).toHaveLength(1);
    expect(duties.text()).not.toContain("Fait");
  });

  it("rangé en parties : Préparer, Le mois (une carte), le carnet replié (docs/130 §B)", async () => {
    const past = [{ ...MEETING, id: 2, starts_at: "2026-09-15T08:00:00Z", outcome_at: "2026-09-15T10:00:00Z", agreed_target: 10 }];
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE, past } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(wrapper.text()).not.toContain("Une feuille pour ton conseiller");
    expect(wrapper.findAll("h2.orp-section").map((h) => h.text())).toEqual(["Préparer", "Le mois"]);
    // Le message rédigé par l'IA rejoint « La feuille » ; la phrase sur l'ORP en est la description.
    const sheet = wrapper.find("[data-test=sheet-download]");
    expect(sheet.find("[data-test=sheet-ai]").exists()).toBe(true);
    expect(sheet.text()).toContain("Rien n’est envoyé à l’ORP");
    // Le mois : une seule carte ; les obligations toutes faites ne s'affichent pas (docs/131 §B.9).
    const facts = wrapper.find("[data-test=sheet-facts]");
    for (const part of ["sheet-summary", "sheet-blockers", "sheet-missing"]) {
      expect(facts.find(`[data-test=${part}]`).exists()).toBe(true);
    }
    expect(facts.find("[data-test=sheet-obligations]").exists()).toBe(false);
    expect(facts.findAll(".form-card")).toHaveLength(0);
    // Le carnet, une ligne repliable ; « Modifier » sur la ligne du rendez-vous.
    const log = wrapper.find("[data-test=meeting-log]");
    expect(log.text()).toContain("Le carnet");
    expect(log.text()).toContain("1 rendez-vous");
    expect(log.find("[data-test=log-outcome-2]").text()).toBe("Modifier");
  });

  it("aucune candidature encore : l’état vide, puis le formulaire après « Ajouter un rendez-vous » (§13 du 15.11)", async () => {
    GET.mockResolvedValue({ data: { meeting: null, preparation: { ...PREP, has_applications: false }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    // RendezVousOrdinateurVide / RendezVousVide : titre, pastille, un bouton ; plus de formulaire d’emblée (décision de Kevin du 15.11).
    const empty = wrapper.find("[data-test=rdv-none-yet]");
    expect(empty.find("h2").text()).toBe("Aucun rendez-vous");
    expect(empty.find("[data-test=empty-pill]").text()).toBe("jobA1 prépare ta feuille la veille");
    expect(empty.find("[data-test=see-offers]").exists()).toBe(true);
    expect(wrapper.find("[data-test=meeting-form]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sheet-summary]").exists()).toBe(false);
    await empty.find("[data-test=rdv-none-add]").trigger("click");
    expect(wrapper.find("[data-test=rdv-none-yet]").exists()).toBe(false);
    expect(wrapper.find("[data-test=meeting-form]").exists()).toBe(true);
    expect(wrapper.find("[data-test=sheet-none-yet]").text()).toContain("Ta feuille ORP se remplit avec tes candidatures.");
  });

  it("aucun rendez-vous prévu : une carte et « Ajouter », le formulaire dans une fenêtre du bas, plus de personnage (PR 28)", async () => {
    GET.mockResolvedValue({ data: { meeting: null, preparation: PREP, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const empty = wrapper.find("[data-test=meeting-empty]");
    expect(empty.find("h2").text()).toBe("Aucun rendez-vous à venir");
    expect(empty.find(".rdv-empty-text p").text()).toBe("jobA1 prépare ta feuille la veille.");
    // Plus de phrase sur les entretiens d'embauche sous la carte (Kevin, 14.12).
    expect(empty.text()).not.toContain("Un entretien d’embauche");
    expect(wrapper.find("[data-test=meeting-person]").exists()).toBe(false);
    expect(wrapper.find("[data-illustration=personnage]").exists()).toBe(false);
    // Le formulaire n'est plus sur la page : « Ajouter » (à contour, 14.12 ; aria-haspopup) ouvre « Nouveau rendez-vous » (PR 41).
    expect(wrapper.find("[data-test=meeting-form]").exists()).toBe(false);
    const add = empty.find("[data-test=meeting-add]");
    expect(add.text()).toBe("Ajouter");
    expect(add.classes()).toContain("secondary");
    expect(add.attributes("aria-haspopup")).toBe("dialog");
    await add.trigger("click");
    const sheet = wrapper.find("[data-test=new-meeting]");
    expect(sheet.find(".sheet-title").text()).toBe("Nouveau rendez-vous");
    const form = sheet.find("[data-test=new-meeting-form]");
    expect(form.find("[data-test=date-time-field]").classes()).toContain("dt-field-outlined");
    await sheet.find("[data-test=meeting-kind-orp]").trigger("click");
    expect(form.find("[data-test=meeting-where]").element.closest(".form-field")?.querySelector("label")?.textContent?.trim()).toBe("Lieu ou lien (facultatif)");
    expect(sheet.find("[data-test=meeting-save]").text()).toContain("Ajouter le rendez-vous");
    expect(wrapper.find(".face-state").exists()).toBe(false);
    // Sans candidature, le visage de « Pas encore de candidature » prend la place : plus le « 1 ».
    GET.mockResolvedValue({ data: { meeting: null, preparation: { ...PREP, has_applications: false }, ...MORE } });
    const none = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(none.find("[data-test=rdv-none-yet]").exists()).toBe(true);
    expect(none.find("[data-illustration=personnage]").exists()).toBe(false);
    // Un rendez-vous prévu : pas de personnage.
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE } });
    const planned = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(planned.find("[data-illustration=personnage]").exists()).toBe(false);
  });

  it("sans date : le formulaire, et les questions attendent la date", async () => {
    GET.mockResolvedValue({ data: { meeting: null, preparation: PREP, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    await wrapper.find("[data-test=meeting-add]").trigger("click");
    await wrapper.find("[data-test=meeting-kind-orp]").trigger("click");
    expect(wrapper.find("[data-test=new-meeting-form]").exists()).toBe(true);
    expect(wrapper.find("[data-test=sheet-blockers]").text()).toContain("Aucune réponse en 3 mois");
    expect(wrapper.find("[data-test=sheet-missing]").text()).toContain("Terraform");
    expect(wrapper.find("[data-test=sheet-missing]").text()).toContain("12 offres bien notées");
    expect(wrapper.find("[data-test='question-funding:3']").attributes("disabled")).toBeDefined();
    PUT.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE } });
    // Date et heure vides au départ, jamais aujourd'hui.
    expect(wrapper.find("[data-test=new-meeting-form] [data-test=dt-date]").classes()).toContain("dt-pill-empty");
    await wrapper.find("[data-test=new-meeting-form] [data-test=dt-date]").trigger("click");
    wrapper.findComponent({ name: "DateTimePanel" }).vm.$emit("confirm", { date: "2026-10-22", time: "09:30" });
    await flushPromises();
    await wrapper.find("[data-test=new-meeting-form]").trigger("submit");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp-meeting", {
      body: { starts_at: new Date("2026-10-22T09:30").toISOString(), place: "", advisor: "" },
    });
    expect(wrapper.find("[data-test=meeting-when]").text()).toContain("ORP de Lausanne");
  });

  it("cocher une question, en ajouter une, télécharger la feuille avec son nom", async () => {
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE } });
    PUT.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    await wrapper.find("[data-test=question-intermediate]").setValue(true);
    await flushPromises();
    const [path, options] = PUT.mock.calls[0] as [string, { body: { questions: { key: string; checked: boolean }[] } }];
    expect(path).toBe("/api/orp-meeting/questions");
    expect(options.body.questions.find((q) => q.key === "intermediate")?.checked).toBe(true);
    await wrapper.find("[data-test=question-new]").setValue("Puis-je travailler à 80 % ?");
    await wrapper.find("[data-test=sheet-questions] form").trigger("submit");
    await flushPromises();
    const added = (PUT.mock.calls[1] as [string, { body: { questions: { text: string; checked: boolean }[] } }])[1];
    expect(added.body.questions.at(-1)).toMatchObject({ text: "Puis-je travailler à 80 % ?", checked: true });
    expect(wrapper.find("[data-test=sheet-pdf]").attributes("href")).toBe("/api/orp-meeting/feuille.pdf");
    // Le nom est gardé dans le compte quand on quitte la case (§70) : « Enregistrement… », puis « Enregistré ».
    PUT.mockReset();
    let answer: (value: unknown) => void = () => {};
    PUT.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const field = wrapper.find("[data-test=sheet-name]");
    await field.setValue("Camille Exemple ");
    await field.trigger("change");
    expect(wrapper.find("[data-test=sheet-download] [data-test=field-save]").text()).toBe("Enregistrement…");
    answer({ data: { name: "Camille Exemple", advisor: null, office: null } });
    await flushPromises();
    expect(PUT).toHaveBeenCalledTimes(1);
    expect(PUT).toHaveBeenCalledWith("/api/orp-meeting/nom", { body: { name: "Camille Exemple" } });
    expect(wrapper.find("[data-test=sheet-download] [data-test=field-save]").text()).toBe("Enregistré");
    expect(wrapper.find("[data-test=sheet-pdf]").attributes("href")).toBe("/api/orp-meeting/feuille.pdf?name=Camille%20Exemple");
  });

  it("le nom sur la feuille : un échec le dit et garde la saisie, « Réessayer » renvoie", async () => {
    GET.mockImplementation(async (path: string) =>
      path === "/api/orp-meeting/nom"
        ? { data: { name: "Camille Exemple", advisor: null, office: null } }
        : { data: { meeting: MEETING, preparation: PREP, ...MORE } },
    );
    PUT.mockResolvedValueOnce({ error: { detail: "x" } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const field = wrapper.find("[data-test=sheet-name]");
    expect((field.element as HTMLInputElement).value).toBe("Camille Exemple");
    await field.setValue("Camille Autre");
    await field.trigger("change");
    await flushPromises();
    const status = () => wrapper.find("[data-test=sheet-download] [data-test=field-save]");
    expect(status().text()).toContain("Pas enregistré");
    expect((field.element as HTMLInputElement).value).toBe("Camille Autre");
    PUT.mockResolvedValueOnce({ data: { name: "Camille Autre", advisor: null, office: null } });
    await wrapper.find("[data-test=field-save-retry]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenLastCalledWith("/api/orp-meeting/nom", { body: { name: "Camille Autre" } });
    expect(status().text()).toBe("Enregistré");
  });

  it("après le rendez-vous : noter ce qui a été convenu", async () => {
    const held = { ...MEETING, starts_at: "2020-10-22T07:30:00Z" };
    GET.mockResolvedValue({ data: { meeting: held, preparation: PREP, ...MORE } });
    const agreed = {
      ...held,
      outcome_at: "2020-10-22T09:00:00Z",
      agreed_target: 10,
      measures: [{ text: "Terraform Associate", training_id: 3 }, { text: "Cours de CV", training_id: null }],
      note: "Viser aussi l’anglais.",
    };
    PUT.mockResolvedValue({ data: { meeting: agreed, preparation: PREP, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    await wrapper.find("[data-test=meeting-outcome]").trigger("click");
    // La feuille « Ce qui a été convenu » : le compteur part de l'objectif du mois (12), la formation accordée
    // est gardée telle quelle, la mesure libre et la remarque se saisissent.
    const sheet = wrapper.get("[data-test=outcome-sheet]");
    expect(sheet.text()).toContain("Rendez-vous ORP du");
    expect(sheet.get("[data-test=outcome-target]").text()).toBe("12");
    await sheet.get("[data-test=outcome-less]").trigger("click");
    await sheet.get("[data-test=outcome-less]").trigger("click");
    expect(sheet.get("[data-test=outcome-target]").text()).toBe("10");
    expect(sheet.text()).toContain("12 le mois dernier");
    await sheet.get("[data-test=outcome-measures]").setValue("Cours de CV ");
    await sheet.get("[data-test=outcome-note]").setValue("Viser aussi l’anglais.");
    await sheet.get("[data-test=outcome-form]").trigger("submit");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp-meeting/{meeting_id}/convenu", {
      params: { path: { meeting_id: 1 } },
      body: {
        target: 10,
        measures: [{ text: "Cours de CV", training_id: null }],
        assignments: "",
        note: "Viser aussi l’anglais.",
        next_starts_at: null,
      },
    });
    const shown = wrapper.find("[data-test=meeting-agreed]").text();
    expect(shown).toContain("10 candidatures par mois");
    expect(shown).toContain("Terraform Associate, Cours de CV");
  });

  it("le carnet, et le message rédigé par l’IA", async () => {
    const old = { ...MEETING, id: 2, starts_at: "2020-09-15T08:00:00Z", asked: ["Une mesure ?"] };
    const noted = { ...old, id: 3, asked: [], outcome_at: "2020-08-01T10:00:00Z", assignments: "Une assignation." };
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: PREP, ...MORE, past: [old, noted] } });
    POST.mockResolvedValue({
      data: { meeting: { ...MEETING, sheet_text: "Bonjour,\n\nVoici où j’en suis." }, preparation: PREP, ...MORE },
    });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const log = wrapper.find("[data-test=meeting-log]");
    expect(log.find("[data-test=log-outcome-2]").text()).toBe("Noter ce qui a été convenu");
    expect(log.text()).toContain("Une assignation.");
    expect(log.text()).not.toContain("Une mesure ?"); // les questions, seulement une fois noté
    await wrapper.find("[data-test=sheet-write]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/orp-meeting/redaction");
    expect(wrapper.find("[data-test=sheet-text]").text()).toContain("Voici où j’en suis.");
  });
});

describe("Rendez-vous, l’essentiel d’abord (1.6.23, décisions du 25/10)", () => {
  const months = [
    { month: "2026-09", count: 10, target: 10, answered: 4, interviews: 1 },
    { month: "2026-10", count: 6, target: 10, answered: 1, interviews: 1 },
  ];

  it("la conclusion : date et heure en accent, le lieu ; « Préparer » et le « ⋯ » à droite", async () => {
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: { ...PREP, months }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const when = wrapper.find("[data-test=meeting-when]");
    expect(when.text().replace(/\s+/g, " ")).toMatch(/^Prochain rendez-vous \S+ \d+ octobre à \d{1,2} h( \d\d)?, ORP de Lausanne\.$/);
    // « à » et l'heure ne se séparent pas (1.6.30, espace insécable) ; un seul conteneur, chaque bloc sur
    // toute sa largeur (règles §3, 1.6.32).
    expect(when.find("strong").text()).toMatch(/octobre à\u00a0\d{1,2} h( \d\d)?$/);
    expect(wrapper.find(".jobs-body").classes()).toEqual(["jobs-body", "orp-meeting"]);
    // Plus de lien « Préparer » vers la section juste en dessous (K30, Kevin 17.11).
    expect(wrapper.find("[data-test=go-prepare]").exists()).toBe(false);
    expect(wrapper.find(".orp-conclusion [data-test=meeting-more]").exists()).toBe(true);
    // Plus de carte « Le prochain rendez-vous » : la phrase la remplace.
    expect(wrapper.find("[data-test=meeting]").exists()).toBe(false);
    // Le mois : une ligne repliable par partie, « Le mois en bref » ouvert, son résumé.
    const rows = wrapper.findAll(".orp-month-rows > .disclosure");
    expect(rows.map((r) => r.find(".disclosure-title").text())).toEqual(["Le mois en bref", "Ce qui bloque", "Compétences demandées qui manquent"]);
    expect(rows.map((r) => r.find(".disclosure-row").attributes("aria-expanded"))).toEqual(["true", "false", "false"]);
    // Comme les repliables du Bilan (règles §3) : une icône et une phrase, visibles replié.
    expect(rows.every((r) => r.find(".disclosure-icon").exists())).toBe(true);
    expect(rows[0]!.find("[data-test=disclosure-description]").text()).toBe("6 candidatures sur 10");
    // La feuille : « Télécharger » en plein, « Rédiger avec l'IA » en contour.
    expect(wrapper.find("[data-test=sheet-pdf]").classes()).toContain("primary-link");
    expect(wrapper.find("[data-test=sheet-write]").classes()).toContain("secondary");
  });

  it("supprimer le rendez-vous : confirmation sous l’en-tête, puis supprimé avec un toast, sans rouge dans « ⋯ » (paquet du 18.12)", async () => {
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: { ...PREP, months }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const more = wrapper.find("[data-test=meeting-more]");
    expect(more.attributes("aria-label")).toBe("Plus d’actions sur le rendez-vous");
    await more.trigger("click");
    const remove = wrapper.find("[data-test=meeting-delete]");
    expect(remove.classes()).not.toContain("danger");
    await remove.trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    const confirm = wrapper.find("[data-test=inline-confirm]");
    expect(confirm.classes()).toEqual(expect.arrayContaining(["block", "danger"]));
    expect(confirm.find(".inline-confirm-question").text()).toMatch(/^Supprimer le rendez-vous ORP du \d+(er)? \S+( \d{4})? \?$/);
    expect(confirm.find(".inline-confirm-detail").text()).toBe("Tes questions et tes notes de préparation sont effacées aussi.");
    await confirm.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.find("[data-test=meeting-when]").exists()).toBe(true);
    expect(DELETE).not.toHaveBeenCalled();

    DELETE.mockResolvedValue({ data: { meeting: null, preparation: { ...PREP, months }, ...MORE } });
    await wrapper.find("[data-test=meeting-more]").trigger("click");
    await wrapper.find("[data-test=meeting-delete]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/orp-meeting");
    expect(wrapper.find("[data-test=meeting-when]").exists()).toBe(false);
    expect(wrapper.find("[data-test=meeting-added]").text()).toContain("Rendez-vous ORP supprimé");
  });

  it("une obligation en retard rejoint la conclusion, en orange", async () => {
    const obligations = [
      { text: "Preuves de septembre : à remettre au plus tard le 5 octobre.", due: "2020-10-05", done: false },
      { text: "Rendez-vous le 27 octobre à 09:30.", due: "2099-10-27", done: false },
    ];
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: { ...PREP, months, obligations }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    const late = wrapper.find("[data-test=meeting-when] .orp-late");
    expect(late.text()).toBe("En retard : preuves de septembre, à remettre au plus tard le 5 octobre.");
    expect(wrapper.find("[data-test=sheet-obligations] [data-test=disclosure-description]").text()).toBe("1 en retard, 1 échéance");
  });

  it("premier rendez-vous : « Enregistrer » en plein, « Voir les offres » en lien", async () => {
    GET.mockResolvedValue({ data: { meeting: null, preparation: { ...PREP, has_applications: false }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: { template: "<a><slot /></a>" } } } });
    await flushPromises();
    expect(wrapper.find("[data-test=meeting-save]").classes()).toContain("primary");
    expect(wrapper.find("[data-test=see-offers]").classes()).toContain("link");
    expect(wrapper.find("[data-test=meeting-when]").exists()).toBe(false);
    // Seul le formulaire : pas de titre « Préparer » au-dessus (1.6.24).
    expect(wrapper.findAll("h2.orp-section").map((h) => h.text())).toEqual([]);
  });

  it("« Ce qui bloque » sans blocage : sa phrase dit ce qui marche", async () => {
    const prep = { ...PREP, months, blockers: [], works: "Les offres de jobs.ch obtiennent plus souvent une réponse.", missing: [] };
    GET.mockResolvedValue({ data: { meeting: MEETING, preparation: prep, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(wrapper.find("[data-test=sheet-blockers] [data-test=disclosure-description]").text()).toBe(
      "Ce qui marche : les offres de jobs.ch obtiennent plus souvent une réponse",
    );
  });

  it("sans candidature, une échéance passée n’est pas une alerte", async () => {
    const obligations = [{ text: "Preuves de septembre : à remettre au plus tard le 5 octobre.", due: "2020-10-05", done: false }];
    GET.mockResolvedValue({ data: { meeting: null, preparation: { ...PREP, obligations, has_applications: false }, ...MORE } });
    const wrapper = mount(OrpMeetingView, { global: { stubs: { RouterLink: true } } });
    await flushPromises();
    expect(wrapper.find(".orp-late").exists()).toBe(false);
  });
});

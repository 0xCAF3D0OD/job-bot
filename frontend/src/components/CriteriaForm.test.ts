import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import CriteriaView from "./CriteriaForm.vue";
import HoverNote from "./HoverNote.vue";
import { useAuth } from "../composables/useAuth";

const GET = vi.fn();
const PUT = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...args: unknown[]) => GET(...args),
    PUT: (...args: unknown[]) => PUT(...args),
  },
}));

afterEach(() => {
  GET.mockReset();
  PUT.mockReset();
});

const keywords = {
  contract_types: { stage: ["stage", "internship"], apprentissage: [], temporaire: [], freelance: [] },
  language_names: { allemand: ["allemand"], italien: [], anglais: [] },
  requirement_words: ["courant", "fluent"],
};

describe("CriteriaView", () => {
  it("charge, modifie et enregistre les prérequis", async () => {
    GET.mockResolvedValue({ data: { criteria: { locations: ["VD"], min_rate: null }, keywords } });
    PUT.mockImplementation((_path: string, { body }: { body: unknown }) =>
      Promise.resolve({ data: { criteria: body, keywords, returned: 112 }, response: { status: 200 } }),
    );
    const wrapper = mount(CriteriaView);
    await flushPromises();

    expect(wrapper.text()).toContain("VD");
    // La description en une ligne sous son titre, les mots-clés au survol (docs/110, docs/118 §1).
    const descriptions = wrapper.findAll(".setting-desc").map((p) => p.text());
    expect(descriptions).toContain("Écartée si le titre ou l’extrait contient un mot du type.");
    const notes = wrapper.findAllComponents(HoverNote).map((n) => n.props("text"));
    expect(notes.some((t) => t.includes("Stages\u202f: stage, internship…"))).toBe(true);

    const locationInput = wrapper.find("#locations");
    await locationInput.setValue("Genève");
    await locationInput.trigger("keydown.enter");
    await wrapper.find("#min_rate").setValue("80");
    await wrapper.find("input[value=stage]").setValue(true);
    await wrapper.find("[data-test=criteria-form]").trigger("submit");
    await flushPromises();

    expect(PUT).toHaveBeenCalledWith("/api/criteria", {
      body: expect.objectContaining({
        locations: ["VD", "Genève"],
        min_rate: 80,
        excluded_types: ["stage"],
      }),
    });
    expect(wrapper.find("[role=status]").text()).toBe("Critères enregistrés. 112 offres reviennent dans Nouvelles.");
  });
});

describe("CriteriaForm, déjà saisis", () => {
  it("sans lieu, « Toute la Suisse » (section 43 du 17.11)", async () => {
    GET.mockResolvedValue({
      data: {
        criteria: { locations: [], remote_policy: "from_switzerland", min_rate: null, excluded_types: [], banned_words: [], language_levels: {} },
        keywords: { contract_types: {}, language_names: {}, requirement_words: [] },
        saved_at: "2026-10-01T08:00:00Z",
      },
    });
    const wrapper = mount(CriteriaView);
    await flushPromises();
    expect(wrapper.get("[data-test=criteria-row-lieux] .criteria-row-value").text()).toBe("Toute la Suisse");
  });

  it("montre un résumé, puis le formulaire pré-rempli sur « Modifier »", async () => {
    GET.mockResolvedValue({
      data: {
        criteria: {
          locations: ["VD", "Genève"],
          remote_policy: "from_switzerland",
          min_rate: 80,
          excluded_types: ["stage"],
          banned_words: [],
          language_levels: { francais: "native", allemand: "notions" },
        },
        keywords: { contract_types: {}, language_names: {}, requirement_words: [] },
        saved_at: "2026-10-01T08:00:00Z",
      },
    });
    const wrapper = mount(CriteriaView);
    await flushPromises();
    const summary = wrapper.find("[data-test=criteria-summary]");
    // Une ligne cliquable par critère, le libellé au-dessus de la valeur (lot 13.2) ; cantons en toutes lettres
    // (docs/43 n° 23, 24).
    const rows = summary
      .findAll("button.criteria-row")
      .map((row) => [row.find(".criteria-row-label").text(), row.find(".criteria-row-value").text()]);
    expect(rows).toEqual([
      // Audit du 14.12, n° 45 : « Postes » en tête (ici, aucun poste rendu par /api/welcome).
      ["Postes", "Non renseignés"],
      ["Lieux", "Vaud, Genève"],
      ["Télétravail complet", "Accepté s’il est ouvert depuis la Suisse"],
      ["Taux d’activité", "80 % au moins"],
      ["Types d’offres exclus", "Stages"],
      // « Langues » avec les niveaux (PR 17), plus « Langues non parlées ».
      ["Langues", "Français\u202f: langue maternelle, Allemand\u202f: notions (A1-A2)"],
    ]);
    // À droite, le chevron de liste (§49 du 17.11), décoratif.
    for (const row of summary.findAll("button.criteria-row")) {
      expect(row.find(".list-chevron").attributes("aria-hidden")).toBe("true");
    }
    expect(wrapper.find("[data-test=criteria-form]").exists()).toBe(false);
    await wrapper.find("[data-test=criteria-row-taux]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=criteria-form]").exists()).toBe(true);
    expect(wrapper.find("[data-test=cancel-criteria]").exists()).toBe(true);
  });
});

describe("CriteriaForm, chargement et erreurs (règles §4)", () => {
  it("des blocs gris tant que les critères chargent, pas un formulaire vide", async () => {
    GET.mockReturnValue(new Promise(() => undefined));
    const wrapper = mount(CriteriaView);
    await flushPromises();
    expect(wrapper.find("[data-test=loading]").exists()).toBe(true);
    expect(wrapper.find("[data-test=criteria-form]").exists()).toBe(false);
    expect(wrapper.find("[data-test=criteria-missing]").exists()).toBe(false);
  });

  it("taux hors limites : l’erreur sous le champ, pas d’enregistrement", async () => {
    GET.mockResolvedValue({ data: { criteria: { locations: ["VD"], min_rate: null }, keywords } });
    const wrapper = mount(CriteriaView, { attachTo: document.body });
    await flushPromises();
    const rate = wrapper.find("[data-test=criteria-min-rate]");
    await rate.setValue("150");
    await rate.trigger("blur");
    expect(wrapper.find("[data-test=field-error]").text()).toBe("Indique un taux entier de 1 à 100, ou laisse vide.");
    expect(rate.attributes("aria-invalid")).toBe("true");
    await wrapper.find("[data-test=criteria-form]").trigger("submit");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(rate.element);
    await rate.setValue("80");
    expect(wrapper.find("[data-test=field-error]").exists()).toBe(false);
    wrapper.unmount();
  });
});

describe("CriteriaView sous 600 px (planche « Structure téléphone »)", () => {
  const original = globalThis.matchMedia;
  afterEach(() => {
    globalThis.matchMedia = original;
  });

  it("les lignes de ProfilOrdinateur ; toucher une ligne ouvre le formulaire sur ce critère", async () => {
    globalThis.matchMedia = ((query: string) =>
      ({ matches: query.includes("599px"), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/criteria"
          ? {
              data: {
                criteria: { locations: ["VD"], min_rate: 80, excluded_types: ["stage", "temporaire"] },
                keywords,
                saved_at: "2026-10-20T10:00:00Z",
              },
            }
          : {
              data: {
                received: 36,
                retained: 33,
                reasons: [
                  { rule: "type", label: "Type d’offre", count: 1 },
                  { rule: "lieu", label: "Lieu", count: 1 },
                  { rule: "taux", label: "Taux d’activité", count: 1 },
                ],
              },
            },
      ),
    );
    const wrapper = mount(CriteriaView, { attachTo: document.body });
    await flushPromises();

    // Prompt du 10 novembre (PR 20, point 5) : le format de ProfilOrdinateur aussi sur téléphone, libellé gris au-dessus
    // de la valeur en gras, cercle à flèche.
    const summary = wrapper.find("[data-test=criteria-summary]");
    const labels = summary.findAll(".criteria-row-label").map((t) => t.text());
    expect(labels).toEqual(["Postes", "Lieux", "Télétravail complet", "Taux d’activité", "Types d’offres exclus", "Langues", "Suivi ORP"]);
    // « Suivi ORP » (bug 21, planches ProfilTelOrp et ProfilOrdinateurOrp) : sans objectif réglé, « Inscrit ».
    expect(summary.find("[data-test=criteria-row-orp] .criteria-row-value").text()).toBe("Inscrit");
    expect(summary.find("[data-test=criteria-row-taux] .criteria-row-value").text()).toBe("80 % au moins");
    expect(summary.find(".grouped-value").exists()).toBe(false);

    // « Écartées surtout pour » : une ligne par raison.
    const outcome = wrapper.find("[data-test=filter-outcome]");
    expect(outcome.findAll("[data-test=filter-reasons] li").map((t) => t.text())).toEqual([
      "1 offre pour : Type d’offre",
      "1 offre pour : Lieu",
      "1 offre pour : Taux d’activité",
    ].map((t) => t.replace(" :", "\u202f:")));

    await wrapper.find("button[data-test=criteria-row-taux]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=criteria-form]").exists()).toBe(true);
    expect(document.activeElement?.id).toBe("min_rate");
    wrapper.unmount();
  });
});

describe("Suivi ORP dans « Ce que je cherche » (bug 21, planches ProfilTelOrp et ProfilOrdinateurOrp)", () => {
  async function orpRow(target: number | null, followed: boolean): Promise<string> {
    useAuth().me.value = { authenticated: true, username: "lea", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: followed, demo: false };
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/criteria"
          ? { data: { criteria: { locations: ["VD"] }, keywords, saved_at: "2026-10-20T10:00:00Z" } }
          : path === "/api/settings"
            ? { data: { orp_monthly_target: target } }
            : { data: { received: 0, retained: 0, reasons: [] } },
      ),
    );
    const wrapper = mount(CriteriaView, { global: { stubs: { RouterLink: { props: ["to"], template: "<a :data-to=\"JSON.stringify(to)\"><slot /></a>" } } } });
    await flushPromises();
    const row = wrapper.get("[data-test=criteria-row-orp]");
    expect(JSON.parse(row.attributes("data-to")!)).toEqual({ path: "/reglages", query: { rubrique: "recherche" } });
    const text = row.get(".criteria-row-value").text();
    wrapper.unmount();
    useAuth().me.value = null;
    return text;
  }

  it("inscrit avec un objectif, inscrit sans objectif, pas inscrit", async () => {
    expect(await orpRow(10, true)).toBe("Inscrit · 10 recherches par mois");
    expect(await orpRow(null, true)).toBe("Inscrit");
    expect(await orpRow(null, false)).toBe("Pas inscrit");
  });
});

describe("Postes dans « Ce que je cherche » (audit du 14.12, n° 45 ; planches ProfilTel et ProfilOrdinateur)", () => {
  it("les postes des premiers pas en tête ; modifiés, ils sont enregistrés comme choisis par la personne", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/welcome"
          ? { data: { roles: ["DevOps", "Platform Engineer"], sources: { roles: "cv", places: "default" }, status: "done", step: 1, goal: null, trade: null, alert_step: null } }
          : path === "/api/criteria"
            ? { data: { criteria: { locations: ["VD"], min_rate: null }, keywords, saved_at: "2026-10-20T10:00:00Z" } }
            : { data: null },
      ),
    );
    PUT.mockImplementation((path: string, { body }: { body: Record<string, unknown> }) =>
      Promise.resolve(path === "/api/welcome" ? { data: { roles: body.roles, sources: body.sources } } : { data: { criteria: body, saved_at: "2026-12-14T10:00:00Z", returned: 0 } }),
    );
    const wrapper = mount(CriteriaView, { attachTo: document.body });
    await flushPromises();
    const first = wrapper.findAll("[data-test=criteria-summary] button.criteria-row")[0]!;
    expect(first.attributes("data-test")).toBe("criteria-row-postes");
    expect(first.find(".criteria-row-value").text()).toBe("DevOps, Platform Engineer");
    await first.trigger("click");
    await flushPromises();
    expect(document.activeElement?.closest("fieldset")?.id).toBe("criteria-postes");
    // Rien de changé : /api/welcome n'est pas appelé.
    await wrapper.get("[data-test=criteria-form]").trigger("submit");
    await flushPromises();
    expect(PUT.mock.calls.filter(([path]) => path === "/api/welcome")).toHaveLength(0);
    // Un poste retiré : les postes partent à /api/welcome, marqués comme choisis, les autres sources gardées.
    await wrapper.get("button[data-test=criteria-row-postes]").trigger("click");
    await flushPromises();
    await wrapper.get("#criteria-postes [aria-label='Retirer Platform Engineer']").trigger("click");
    await wrapper.get("[data-test=criteria-form]").trigger("submit");
    await flushPromises();
    const sent = PUT.mock.calls.find(([path]) => path === "/api/welcome");
    expect(sent?.[1]).toEqual({ body: { roles: ["DevOps"], sources: { roles: "user", places: "default" } } });
    expect(wrapper.get("[data-test=criteria-row-postes] .criteria-row-value").text()).toBe("DevOps");
    wrapper.unmount();
  });
});

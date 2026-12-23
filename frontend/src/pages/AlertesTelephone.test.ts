import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import { useUndo } from "../composables/useUndo";
import AlertesSelonEcran from "../views/AlertesSelonEcran.vue";
import { etatRecherche, initiales } from "./alertesLignes";

vi.mock("../composables/usePhone", () => ({ PHONE_QUERY: "", useNarrow: () => ({ phone: ref(true) }), usePhone: () => ({ phone: ref(true) }) }));
const GET = vi.fn();
const PATCH = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
    POST: vi.fn(),
  },
}));

const jours = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const SITES = [
  { slug: "jobup", name: "jobup", senders: [], prefilled: false },
  { slug: "linkedin", name: "LinkedIn", senders: [], prefilled: false },
];
const cellule = (site: string, status: string, recue: string | null = null) => ({
  site,
  url: status === "todo" ? null : `https://exemple.ch/${site}`,
  status,
  received_at: recue,
  created_at: status === "todo" ? null : jours(2),
});
function page(extra: Record<string, unknown> = {}) {
  return {
    mailbox: "camille.exemple@exemple.ch",
    folder: null,
    personal_address: true,
    sites: SITES,
    searches: [
      { id: 11, terms: "Linux", location: "lausanne", active: true, cells: [cellule("jobup", "received", jours(21)), cellule("linkedin", "received", jours(0))] },
      { id: 12, terms: "Devops", location: "zurich", active: true, cells: [cellule("jobup", "todo"), cellule("linkedin", "created")] },
      { id: 13, terms: "Cloud", location: "geneve", active: false, cells: [cellule("jobup", "todo"), cellule("linkedin", "todo")] },
    ],
    to_confirm: [],
    codes: [],
    guest_mailbox: false,
    criteria_changed: false,
    ...extra,
  };
}

async function monter(adresse = "/candidatures/alertes") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/candidatures/alertes/:id(\\d+)?", component: AlertesSelonEcran },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(adresse);
  const wrapper = mount({ template: "<RouterView />" }, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  await vi.dynamicImportSettled();
  await flushPromises();
  return { wrapper, router };
}

beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
afterEach(async () => {
  await useUndo().flush();
  vi.useRealTimers();
  vi.resetAllMocks();
  document.body.innerHTML = "";
});

describe("lignes des Alertes e-mail (pages/alertesLignes.ts)", () => {
  it("les initiales d'un site", () => {
    expect(["jobup", "jobs.ch", "LinkedIn", "Indeed"].map(initiales)).toEqual(["JU", "JC", "LI", "IN"]);
  });
  it("un seul état par recherche", () => {
    const p = page() as never;
    const groupe = (terms: string, sites: { kind: string; label: string }[]) =>
      ({ terms, ids: [1], active: true, locations: [], pill: { kind: "waiting", label: "" }, sites: sites.map((state, i) => ({ slug: `s${i}`, name: `S${i}`, url: null, state })) }) as never;
    expect(etatRecherche(p, groupe("a", [{ kind: "todo", label: "À créer" }]))).toEqual({ texte: "À créer", ton: "action" });
    expect(etatRecherche(p, groupe("b", [{ kind: "quiet", label: "rien depuis 21 jours" }, { kind: "received", label: "Reçue hier" }]))).toEqual({
      texte: "Rien depuis 21 jours",
      ton: "alerte",
    });
    expect(etatRecherche(p, groupe("c", [{ kind: "pending", label: "À confirmer" }]))).toEqual({ texte: "À confirmer", ton: "action" });
    expect(etatRecherche(p, groupe("d", [{ kind: "received", label: "Reçue hier" }]))).toEqual({ texte: "Reçue hier", ton: "neutre" });
  });
});

describe("Alertes e-mail au téléphone (pages/AlertesTelephone.vue, planches du 22.12)", () => {
  it("à faire, adresse, une ligne par recherche, mises de côté, reçu par jobA1", async () => {
    GET.mockResolvedValue({ data: page() });
    const { wrapper } = await monter();
    expect(wrapper.find("h1").text()).toBe("Alertes e-mail");
    expect(wrapper.find("[data-test=add-search]").attributes("aria-label")).toBe("Ajouter une recherche");
    const titres = wrapper.findAll(".ui-groupe-nom").map((t) => t.text());
    expect(titres).toEqual(["À faire", "Ton adresse", "Recherches", "Mises de côté", "Reçu par jobA1"]);
    expect(wrapper.find("[data-test=alerts-to-create]").text()).toContain("1 alerte à créer");
    const recherches = wrapper.findAll("[data-test^=alert-search-]");
    expect(recherches.map((r) => r.find(".ui-ligne-titre").text())).toEqual(["Linux", "Devops"]);
    expect(recherches[0]!.attributes("href")).toBe("/candidatures/alertes/11");
    expect(recherches[0]!.text()).toContain("Rien depuis 21 jours");
    expect(wrapper.find("[data-test=alert-resume-13]").text()).toContain("Reprendre");
    expect(wrapper.find("[data-test=received-alerts-link]").attributes("href")).toBe("/candidatures/alertes/recues");
  });

  it("« Reprendre » suit de nouveau la recherche mise de côté", async () => {
    GET.mockResolvedValue({ data: page() });
    const suivie = page();
    suivie.searches[2]!.active = true;
    PATCH.mockResolvedValue({ data: suivie });
    const { wrapper } = await monter();
    await wrapper.find("[data-test=alert-resume-13]").trigger("click");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/alert-searches/{search_id}", { params: { path: { search_id: 13 } }, body: { active: true } });
    expect(wrapper.find("[data-test=alerts-paused]").exists()).toBe(false);
  });

  it("une page qui ne se lit pas : l'encadré et « Réessayer »", async () => {
    GET.mockRejectedValueOnce(new Error("réseau")).mockResolvedValue({ data: page() });
    const { wrapper } = await monter();
    expect(wrapper.find("[data-test=alerts-error]").text()).toContain("Impossible de charger tes alertes");
    await wrapper.find("[data-test=alerts-retry]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=alerts-error]").exists()).toBe(false);
    expect(wrapper.find("[data-test=alert-searches]").exists()).toBe(true);
  });

  it("la page d'une recherche : ses sites, la feuille d'un site, « ⋯ » et la suppression confirmée", async () => {
    GET.mockResolvedValue({ data: page() });
    const sans = page();
    sans.searches = sans.searches.filter((s) => s.id !== 11);
    DELETE.mockResolvedValue({ data: sans });
    const { wrapper, router } = await monter("/candidatures/alertes/11");
    expect(wrapper.find("h1").text()).toBe("Linux");
    expect(wrapper.find(".p-recherche-lieux").text()).toBe("Lausanne");
    const sites = wrapper.findAll("[data-test^=alert-site-]");
    expect(sites.map((s) => s.find(".p-recherche-tuile").text())).toEqual(["JU", "LI"]);
    expect(sites[0]!.text()).toContain("Rien depuis 21 jours");
    await sites[1]!.trigger("click");
    await flushPromises();
    const feuille = wrapper.find("[data-test=alert-sheet]");
    expect(feuille.text()).toContain("Linux sur LinkedIn");
    expect(feuille.text()).toContain("Active, reçue aujourd’hui");
    expect(feuille.find("[data-test=alert-edit]").attributes("href")).toBe("https://exemple.ch/linkedin");
    await wrapper.find("[data-test=alert-search-more]").trigger("click");
    await wrapper.find("[data-test=alert-search-delete]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=alert-search-confirm-delete]").text()).toContain("Supprimer « Linux » ?");
    await wrapper.find("[data-test=alert-search-delete-confirm]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/alert-searches/{search_id}", { params: { path: { search_id: 11 } } });
    expect(router.currentRoute.value.path).toBe("/candidatures/alertes");
  });

  it("« Ne plus suivre » : retour à la liste, la recherche passe dans « Mises de côté »", async () => {
    GET.mockResolvedValue({ data: page() });
    const { wrapper, router } = await monter("/candidatures/alertes/11");
    await wrapper.find("[data-test=alert-search-more]").trigger("click");
    await wrapper.find("[data-test=alert-search-pause]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/candidatures/alertes");
    expect(wrapper.find("[data-test=alerts-paused]").text()).toContain("Linux");
  });

  it("les anciens liens « ?recherche=… » ouvrent la page de la recherche", async () => {
    GET.mockResolvedValue({ data: page() });
    const { router } = await monter("/candidatures/alertes?recherche=devops");
    expect(router.currentRoute.value.path).toBe("/candidatures/alertes/12");
  });
});

// La page Offres du téléphone refaite à neuf (planches du 22.12) : ses fonctions, reprises de l'ancienne page du
// téléphone (OffersView.phone.test.ts, retiré avec elle). L'aspect est vérifié contre les planches par le test
// d'affichage (e2e/offres-telephone.e2e.ts).
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

vi.mock("../composables/usePhone", () => ({
  PHONE_QUERY: "",
  usePhone: (media?: string) => ({ phone: ref(!media?.includes("min-width")) }),
  useNarrow: () => ({ phone: ref(true) }),
}));
const GET = vi.fn();
const PATCH = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), PATCH: (...a: unknown[]) => PATCH(...a), PUT: vi.fn(), POST: vi.fn() },
}));

import OffresTelephone from "./OffresTelephone.vue";

const offer = (id: number, title: string) => ({
  id,
  title,
  company: "Acme SA",
  location: "Lausanne, VD",
  status: "to_review",
  first_seen_at: new Date().toISOString(),
  last_seen_at: new Date().toISOString(),
  links: [],
  filter_reasons: [],
});
const counts = { to_review: 1, pending: 1, pending_all: 1, filtered_out: 0, later: 0, in_progress: 0, expired: 0, all: 1 };
const facets = { sources: [], cantons: [], scores: [] as number[], unscored: 0 };

function answer(items: unknown[], pageFacets = facets, pageCounts = counts, paged: { total: number; more: unknown[] } | null = null) {
  GET.mockImplementation((p: string, init?: { params?: { query?: { offset?: number } } }) =>
    Promise.resolve(
      p === "/api/offers"
        ? { data: { items: paged && init?.params?.query?.offset ? paged.more : items, total: paged?.total ?? items.length, counts: pageCounts, facets: pageFacets } }
        : { data: null },
    ),
  );
}

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/candidatures/offres/:id(\\d+)?", name: "offers", component: OffresTelephone },
      { path: "/aujourdhui/tri", name: "triage", component: { template: "<div />" } },
      { path: "/candidatures/alertes/:p*", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  const host = mount({ template: "<RouterView />" }, { attachTo: document.body, global: { plugins: [router], stubs: { ContactsPanel: true } } });
  await flushPromises();
  await vi.dynamicImportSettled();
  await flushPromises();
  return { host, router };
}
const titles = () => [...document.querySelectorAll("[data-test=offer] .ui-offre-titre")].map((t) => t.textContent);

afterEach(() => {
  GET.mockReset();
  PATCH.mockReset();
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("Offres du téléphone, page neuve (planches du 22.12)", () => {
  it("les offres « Loin » derrière la ligne « Loin de ton profil » d'« Autres offres » ; la feuille compte la liste montrée", async () => {
    const scores = Array.from({ length: 20 }, (_, i) => (i === 8 ? 2 : i === 16 ? 1 : 0));
    answer([{ ...offer(1, "DevOps Engineer"), score: 82 }, { ...offer(2, "Data Engineer"), score: 41 }, { ...offer(3, "SRE"), score: null }], { ...facets, scores });
    const { host } = await mountAt("/candidatures/offres");
    expect(titles()).toEqual(["DevOps Engineer", "SRE"]);
    const far = host.get("[data-test=offers-far]");
    expect(far.text()).toContain("Loin de ton profil");
    expect(far.text()).toContain("2 offres, notées plus bas");
    expect(far.attributes("aria-pressed")).toBe("false");
    await far.trigger("click");
    expect(titles()).toEqual(["DevOps Engineer", "Data Engineer", "SRE"]);
    expect(host.get("[data-test=offers-far]").text()).toContain("2 offres affichées");
    expect(host.get("[data-test=offers-far]").attributes("aria-pressed")).toBe("true");
  });

  it("sans note : le carré « ? » ; l'avertissement le plus grave à la place du lieu", async () => {
    answer([
      { ...offer(3, "SRE"), score: null, employment_type: "CDI" },
      { ...offer(4, "DevOps"), company: "Alpstack", location: "Lausanne", expired_at: "2026-11-01T00:00:00Z", doubts: [{ kind: "scam", text: "Paiement demandé." }] },
    ]);
    const { host } = await mountAt("/candidatures/offres");
    const [plain, warned] = host.findAll("[data-test=offer]");
    expect(plain!.find(".ui-score").text()).toBe("?");
    expect(plain!.find(".ui-score").attributes("aria-label")).toBe("Pas encore notée");
    expect(plain!.find("[data-test=list-card-notice]").exists()).toBe(false);
    const notice = warned!.get("[data-test=list-card-notice]");
    expect(notice.text()).toBe("Arnaque possible");
    expect(notice.classes()).toContain("warn");
  });

  it("les offres expirées : la ligne « Expirées », seulement s'il y en a ; elle les ajoute à la liste", async () => {
    answer([offer(1, "DevOps Engineer")]);
    const none = await mountAt("/candidatures/offres");
    expect(none.host.find("[data-test=offers-expired]").exists()).toBe(false);
    none.host.unmount();
    document.body.innerHTML = "";
    answer([offer(1, "DevOps Engineer")], facets, { ...counts, expired: 3 });
    const { host } = await mountAt("/candidatures/offres");
    const link = host.get("[data-test=offers-expired]");
    expect(link.text()).toContain("3 offres, pour mémoire");
    await link.trigger("click");
    await flushPromises();
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").at(-1)?.[1]).toMatchObject({ params: { query: { with_expired: true } } });
    expect(host.get("[data-test=offers-expired]").text()).toContain("3 offres affichées");
  });

  it("bas de liste : « Afficher n offres de plus », 20 par appui, focus sur la première nouvelle", async () => {
    answer([offer(1, "DevOps Engineer"), offer(2, "SRE")], facets, counts, { total: 3, more: [offer(3, "Data Engineer")] });
    const { host } = await mountAt("/candidatures/offres");
    const more = host.get("[data-test=offers-more]");
    expect(more.text()).toBe("Afficher 1 offre de plus");
    await more.trigger("click");
    await flushPromises();
    expect(GET.mock.calls.filter((c) => c[0] === "/api/offers").at(-1)?.[1]).toMatchObject({ params: { query: { limit: 20, offset: 2 } } });
    await flushPromises();
    expect(document.activeElement?.closest("[data-offer-row]")?.getAttribute("data-offer-row")).toBe("3");
    expect(host.find("[data-test=offers-more]").exists()).toBe(false);
    expect(host.get("[data-test=offers-spontaneous]").text()).toContain("Postuler spontanément");
  });

  it("un filtre de note posé : les offres « Loin » restent dans la liste, sans la ligne", async () => {
    const scores = Array.from({ length: 20 }, (_, i) => (i === 8 ? 1 : 0));
    answer([{ ...offer(2, "Data Engineer"), score: 41 }], { ...facets, scores });
    const { host } = await mountAt("/candidatures/offres?note=0-49");
    expect(host.findAll("[data-test=offer]")).toHaveLength(1);
    expect(host.find("[data-test=offers-far]").exists()).toBe(false);
  });

  it("« Les plus proches » et son nombre, triées par note ; toucher le titre replie le groupe, sans rien enregistrer", async () => {
    answer([{ ...offer(1, "Senior Platform Engineer"), status: "preparing" }, offer(2, "Data Engineer")]);
    const { host } = await mountAt("/candidatures/offres?tri=day");
    expect(GET.mock.calls.find((c) => c[0] === "/api/offers")?.[1]?.params?.query?.sort).toBe("score");
    const groups = host.findAll("[data-test=groupe-entete]");
    expect(groups.map((g) => g.text())).toEqual(["Les plus proches2 offres", "Autres offres"]);
    expect(groups[0]!.attributes("aria-controls")).toBe("pile-proches");
    expect(host.find("[data-test=offer] .ui-offre-sous").text()).toBe("Acme SA, Lausanne");
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    await groups[0]!.trigger("click");
    expect(groups[0]!.attributes("aria-expanded")).toBe("false");
    expect(host.get("#pile-proches").attributes("hidden")).toBeDefined();
    await groups[0]!.trigger("click");
    expect(groups[0]!.attributes("aria-expanded")).toBe("true");
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  it("« Sélectionner » en haut à droite ; en sélection, les cartes deviennent des cases et « Écarter » seul en bas", async () => {
    answer([offer(1, "DevOps"), offer(2, "SRE")]);
    const { host } = await mountAt("/candidatures/offres");
    const start = host.get("[data-test=select-start]");
    expect(start.text()).toBe("Sélectionner");
    expect(start.attributes("aria-label")).toBe("Sélectionner des offres");
    await start.trigger("click");
    await flushPromises();
    expect(host.find("[data-test=select-start]").exists()).toBe(false);
    expect(host.findAll("[data-test=offer][role=checkbox]")).toHaveLength(2);
    await host.findAll("[data-test=offer]")[0]!.trigger("click");
    expect(host.get("[data-test=multi-discard]").text()).toBe("Écarter 1 offre");
    await host.get("[data-test=multi-quit]").trigger("click");
    expect(host.find("[data-test=multi-discard]").exists()).toBe(false);
  });

  it("un seul filtre : sa croix, sans « Tout effacer » ; à partir de 2, « Tout effacer » revient", async () => {
    answer([offer(1, "DevOps")]);
    const one = await mountAt("/candidatures/offres?canton=vd");
    expect(one.host.findAll("[data-test=offer-filter-chip]")).toHaveLength(1);
    expect(one.host.find("[data-test=offers-reset]").exists()).toBe(false);
    expect(one.host.get("[data-test=filters-open]").attributes("aria-label")).toBe("Filtres, 1 actif");
    one.host.unmount();
    document.body.innerHTML = "";
    const two = await mountAt("/candidatures/offres?canton=vd&site=jobup");
    expect(two.host.findAll("[data-test=offer-filter-chip]")).toHaveLength(2);
    expect(two.host.get("[data-test=offers-reset]").text()).toBe("Tout effacer");
    expect(two.host.get("[data-test=filters-open]").attributes("aria-label")).toBe("Filtres, 2 actifs");
  });

  it("la feuille des filtres : un choix met à jour l'adresse ; « Afficher » la ferme", async () => {
    answer([offer(1, "DevOps")]);
    const { host, router } = await mountAt("/candidatures/offres");
    await host.get("[data-test=filters-open]").trigger("click");
    await flushPromises();
    document.querySelector<HTMLElement>("[data-test=sheet-view-to_review]")!.click();
    await flushPromises();
    expect(router.currentRoute.value.query.statut).toBe("to_review");
    document.querySelector<HTMLElement>("[data-test=sheet-show]")!.click();
    await flushPromises();
    expect(document.querySelector("[data-test=filters-sheet]")).toBeNull();
  });

  it("un logo qui ne charge pas : les initiales à la place", async () => {
    answer([{ ...offer(1, "Data Engineer"), company: "Léman Data SA", has_logo: true }]);
    const { host } = await mountAt("/candidatures/offres");
    await host.get("[data-test=offer] img").trigger("error");
    expect(host.find("[data-test=offer] img").exists()).toBe(false);
    expect(host.get("[data-test=offer] .ui-logo").text()).toBe("LD");
  });

  it("aucune offre avec des filtres : un état vide, « Tout effacer »", async () => {
    answer([]);
    const { host } = await mountAt("/candidatures/offres?note=75&taux=80");
    expect(host.find("[data-test=offers-empty]").exists()).toBe(true);
    expect(host.get("[data-test=offers-reset]").text()).toBe("Tout effacer");
    // Gardé sans planche : « Modifier les filtres » ouvre la feuille.
    await host.get("[data-test=offers-edit-filters]").trigger("click");
    await flushPromises();
    expect(document.querySelector("[data-test=sheet-show]")).not.toBeNull();
  });

  it("la vue Préparation vide : « Rien à préparer pour l’instant » et « Commencer le tri » (gardé sans planche)", async () => {
    answer([]);
    const { host, router } = await mountAt("/candidatures/offres?statut=in_progress");
    expect(host.get("[data-test=offers-nothing-to-prepare]").text()).toContain("Rien à préparer pour l’instant");
    await host.get("[data-test=offers-nothing-to-prepare] button").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.name).toBe("triage");
  });

  it("connexion perdue : la phrase des offres et « Réessayer »", async () => {
    GET.mockImplementation((p: string) => (p === "/api/offers" ? Promise.reject(new TypeError("Failed to fetch")) : Promise.resolve({ data: null })));
    const { host } = await mountAt("/candidatures/offres");
    const error = host.get("[data-test=network-error]");
    expect(error.find("[data-test=network-retry]").exists()).toBe(true);
    expect(host.find("[data-test=offers-spontaneous]").exists()).toBe(false);
  });
});

describe("La fiche d'une offre, une sous-page (gardée telle quelle)", () => {
  it("ouvrir une offre mène à /candidatures/offres/12 avec les filtres ; le retour ramène à la liste", async () => {
    answer([offer(12, "DevOps Engineer")]);
    const { host, router } = await mountAt("/candidatures/offres?tri=score");
    await host.get("[data-test=offer]").trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/offres/12?tri=score");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(document.querySelector(".offers-grid .detail-column [data-test=offer-detail]")).not.toBeNull();
    await host.get("[data-test=back-detail]").trigger("click");
    await flushPromises();
    await new Promise((r) => setTimeout(r, 0));
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/offres?tri=score");
    expect(host.find("[data-test=offer-detail]").exists()).toBe(false);
  });

  it("un lien ?offre=12 devient la sous-page", async () => {
    answer([offer(12, "DevOps Engineer")]);
    const { host, router } = await mountAt("/candidatures/offres?offre=12");
    await flushPromises();
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/offres/12");
    expect(host.find("[data-test=offer-detail]").exists()).toBe(true);
  });
});

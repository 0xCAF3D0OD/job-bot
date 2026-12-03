import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import ReceivedAlertsView from "./ReceivedAlertsView.vue";

const phone = vi.hoisted(() => ({ value: false }));
vi.mock("../composables/usePhone", () => ({
  PHONE_QUERY: "",
  useNarrow: () => ({ phone: ref(phone.value) }),
  usePhone: () => ({ phone: ref(phone.value) }),
}));

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...args: unknown[]) => GET(...args),
    POST: (...args: unknown[]) => POST(...args),
  },
}));

afterEach(() => {
  GET.mockReset();
  POST.mockReset();
  phone.value = false;
});

const search = {
  id: 7,
  source: "jobup",
  received_at: new Date().toISOString(),
  subject: "3 nouvelles offres",
  alert_label: "Ingénieur système Lausanne",
  parse_status: "parsed",
  parser_version: "1",
  error: null,
  results_count: 1,
  new_offers_count: 1,
  announced_count: null,
  collected_at: new Date().toISOString(),
};

const detail = {
  ...search,
  offers: [
    {
      id: 1,
      title: "Ingénieur système",
      company: "Acme SA",
      location: "Lausanne",
      rate_min: 80,
      rate_max: 100,
      snippet: null,
      status: "new",
      first_seen_at: "2026-10-02T08:00:00Z",
      last_seen_at: "2026-10-02T08:00:00Z",
      seen_count: 1,
      links: [{ source: "jobup", url: "https://www.jobup.ch/offre/1" }],
      is_first: true,
    },
  ],
};

const SITES = [{ slug: "jobup", url: "https://www.jobup.ch/" }];

function mockApi(items: unknown[] = [search], total = items.length): void {
  GET.mockImplementation((path: string, options?: { params?: { path?: { search_id: number } } }) =>
    Promise.resolve({
      data:
        path === "/api/searches"
          ? { items, total }
          : path === "/api/sites"
            ? SITES
            : { ...detail, id: options?.params?.path?.search_id ?? detail.id },
    }),
  );
}

async function mountView() {
  const wrapper = mount(ReceivedAlertsView, { global: { stubs: { RouterLink: { template: "<a><slot /></a>" } } } });
  await flushPromises();
  return wrapper;
}

const rows = (items: Record<string, unknown>[]) => items.map((extra, i) => ({ ...search, id: i + 1, ...extra }));

describe("Alertes reçues, ordinateur (AlertesRecuesOrdinateur)", () => {
  it("les trois états de la planche : « 2 sur 10 » et Lu, « Aucune offre lue » et le site, « Pas pu être lu » et Réessayer", async () => {
    mockApi(
      rows([
        { results_count: 2, new_offers_count: 2, announced_count: 10 },
        { parse_status: "empty", results_count: 0, new_offers_count: 0 },
        { source: "indeed", parse_status: "unrecognized", results_count: 0, new_offers_count: 0 },
      ]),
    );
    const wrapper = await mountView();
    const lines = wrapper.findAll("[data-test=received-row]");
    expect(lines).toHaveLength(3);
    expect(lines[0]?.find("[data-test=received-offers]").text()).toBe("2 sur 10");
    expect(lines[0]?.find("[data-test=received-state]").text()).toBe("Lu");
    expect(lines[0]?.find("[data-test=received-open]").exists()).toBe(true);
    expect(lines[1]?.find("[data-test=received-state]").text()).toBe("Aucune offre lue");
    const open = lines[1]?.find("[data-test=received-site]");
    expect(open?.attributes("href")).toBe("https://www.jobup.ch/");
    expect(open?.attributes("rel")).toBe("noopener noreferrer");
    expect(lines[2]?.find("[data-test=received-state]").text()).toBe("Pas pu être lu");
    expect(lines[2]?.find("[data-test=received-offers]").text()).toBe("·");
    expect(lines[2]?.find("[data-test=received-retry]").exists()).toBe(true);
  });

  it("sans nombre annoncé, ou s'il est atteint, l'affichage ne change pas (point 2)", async () => {
    mockApi(rows([{ results_count: 5 }, { results_count: 10, announced_count: 10 }]));
    const wrapper = await mountView();
    const offers = wrapper.findAll("[data-test=received-offers]").map((c) => c.text());
    expect(offers).toEqual(["5", "10"]);
  });

  it("le chevron ouvre le détail de l'ancien journal : objet et offres trouvées (point 5)", async () => {
    mockApi();
    const wrapper = await mountView();
    await wrapper.find("[data-test=received-open]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=detail-subject]").text()).toBe("Ingénieur système Lausanne");
    const offer = wrapper.find("[data-test=detail-offer]");
    expect(offer.find("[data-test=detail-offer-new]").text()).toBe("Nouvelle");
    expect(offer.text()).toContain("80–100 %");
    expect(offer.find("a").attributes("href")).toBe("https://www.jobup.ch/offre/1");
    await wrapper.find("[data-test=received-open]").trigger("click");
    expect(wrapper.find("[data-test=received-detail]").exists()).toBe(false);
  });

  it("« Réessayer » relit l'alerte : « Relecture… » désactivé, puis la ligne prend son nouvel état", async () => {
    mockApi(rows([{ parse_status: "failed", results_count: 0, new_offers_count: 0 }]));
    let answer: (value: unknown) => void = () => {};
    POST.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const wrapper = await mountView();
    await wrapper.find("[data-test=received-retry]").trigger("click");
    const busy = wrapper.find("[data-test=received-retry]");
    expect(busy.text()).toBe("Relecture…");
    expect(busy.attributes("disabled")).toBeDefined();
    expect(POST).toHaveBeenCalledWith("/api/searches/{search_id}/reread", { params: { path: { search_id: 1 } } });
    answer({ data: { ...search, id: 1, parse_status: "parsed", results_count: 3, new_offers_count: 2 } });
    await flushPromises();
    const line = wrapper.find("[data-test=received-row]");
    expect(line.find("[data-test=received-state]").text()).toBe("Lu");
    expect(line.find("[data-test=received-offers]").text()).toBe("3");
    expect(wrapper.find("[data-test=received-retry]").exists()).toBe(false);
    expect(wrapper.text()).not.toContain("Toujours illisible");
  });

  it("l'échec persiste : la ligne reste « Pas pu être lu » et la barre noire dit « Toujours illisible »", async () => {
    mockApi(rows([{ parse_status: "unrecognized", results_count: 0, new_offers_count: 0 }]));
    POST.mockResolvedValue({ data: { ...search, id: 1, parse_status: "unrecognized", results_count: 0, new_offers_count: 0 } });
    const wrapper = await mountView();
    await wrapper.find("[data-test=received-retry]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=received-state]").text()).toBe("Pas pu être lu");
    expect(wrapper.find("[data-test=received-retry]").text()).toBe("Réessayer");
    expect(wrapper.text()).toContain("Toujours illisible");
  });

  it("ni filtres ni « Collecter maintenant » (Kevin, 2.12)", async () => {
    mockApi();
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=filter-source]").exists()).toBe(false);
    expect(wrapper.find("[data-test=filter-status]").exists()).toBe(false);
    expect(wrapper.find("[data-test=collect]").exists()).toBe(false);
    expect(wrapper.find("[data-test=received-more]").exists()).toBe(false);
  });

  it("les recommandations hors métier, comptées à part (docs/116 §3)", async () => {
    mockApi(rows([{ off_topic_count: 4 }]));
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=off-topic]").text()).toBe("(+ 4 hors métier, écartées)");
  });

  it("« Afficher plus (n) » charge la suite sur place et met le focus sur la première alerte ajoutée", async () => {
    GET.mockImplementation((path: string, options: { params: { query: { offset: number } } }) =>
      Promise.resolve({
        data:
          path === "/api/sites"
            ? SITES
            : options.params.query.offset === 0
              ? { items: Array.from({ length: 10 }, (_, i) => ({ ...search, id: i + 1 })), total: 12 }
              : { items: [{ ...search, id: 11 }, { ...search, id: 12 }], total: 12 },
      }),
    );
    const wrapper = mount(ReceivedAlertsView, { attachTo: document.body, global: { stubs: { RouterLink: { template: "<a><slot /></a>" } } } });
    await flushPromises();
    expect(wrapper.find("[data-test=received-more]").text()).toBe("Afficher plus (2)");
    await wrapper.find("[data-test=received-more]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=received-row]")).toHaveLength(12);
    expect(wrapper.find("[data-test=received-more]").exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.findAll("[data-test=received-open]")[10]?.element);
    wrapper.unmount();
  });
});

describe("Alertes reçues, téléphone (AlertesRecues)", () => {
  it("groupes « Cette semaine » et « Plus tôt » ; à droite, ce que jobA1 a lu", async () => {
    phone.value = true;
    const old = new Date(Date.now() - 20 * 86_400_000).toISOString();
    mockApi(
      rows([
        { results_count: 2, new_offers_count: 2, announced_count: 10 },
        { source: "jobsch", results_count: 5, new_offers_count: 0 },
        { source: "indeed", parse_status: "unrecognized", results_count: 0, new_offers_count: 0 },
        { parse_status: "empty", results_count: 0, new_offers_count: 0, received_at: old },
      ]),
    );
    const wrapper = await mountView();
    expect(wrapper.findAll(".received-group").map((h) => h.text())).toEqual(["Cette semaine", "Plus tôt"]);
    expect(wrapper.findAll("[data-test=received-state]").map((s) => s.text())).toEqual([
      "2 sur 10 · 2 nouvelles",
      "5 offres · aucune nouvelle",
      "Pas pu être lu",
      "Aucune offre lue",
    ]);
    await wrapper.find("[data-test=received-open]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=received-detail]").exists()).toBe(true);
  });
});

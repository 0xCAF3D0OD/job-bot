import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import AlertsPanel from "./AlertsPanel.vue";

const GET = vi.fn();
const POST = vi.fn();
const PUT = vi.fn();
const PATCH = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    POST: (...a: unknown[]) => POST(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
  },
}));
afterEach(() => vi.resetAllMocks());

const cell = (site: string, extra: Record<string, unknown> = {}) => ({
  site,
  url: `https://${site}.example/?term=DevOps`,
  status: "todo",
  received_at: null,
  created_at: null,
  ...extra,
});

function page(extra: Record<string, unknown> = {}) {
  return {
    mailbox: "moi@exemple.ch",
    folder: "job-bot",
    sites: [
      { slug: "jobup", name: "jobup", senders: ["info@jobup.ch"], prefilled: true },
      { slug: "linkedin", name: "LinkedIn", senders: [], prefilled: true },
    ],
    searches: [
      {
        id: 1,
        terms: "DevOps",
        location: "Lausanne",
        active: true,
        cells: [cell("jobup", { status: "received", received_at: "2026-10-06T08:00:00Z" }), cell("linkedin")],
      },
    ],
    ...extra,
  };
}

describe("AlertsPanel (docs/20 §1)", () => {
  it("« Supprimer » demande sur place, « Garder » remet la ligne, puis supprime avec un toast (paquet du 18.12)", async () => {
    GET.mockResolvedValue({ data: page() });
    const wrapper = mount(AlertsPanel);
    await flushPromises();
    await wrapper.find("[data-test=alert-more]").trigger("click");
    await wrapper.find("[data-test=remove-alert]").trigger("click");
    const confirm = wrapper.find("[data-test=alert-search] [data-test=inline-confirm]");
    expect(confirm.find(".inline-confirm-question").text()).toBe("Supprimer l’alerte « DevOps » ?");
    expect(confirm.find(".inline-confirm-detail").text()).toBe("Tu ne recevras plus ses offres. Celles déjà reçues restent.");
    expect(wrapper.find("[data-test=cell-jobup]").exists()).toBe(false);
    await confirm.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=cell-jobup]").exists()).toBe(true);
    expect(DELETE).not.toHaveBeenCalled();

    DELETE.mockResolvedValueOnce({ data: undefined });
    await wrapper.find("[data-test=alert-more]").trigger("click");
    await wrapper.find("[data-test=remove-alert]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=alert-remove-error]").text()).toBe("Suppression impossible : réessaie dans un instant.");

    DELETE.mockResolvedValueOnce({ data: page({ searches: [] }) });
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/alert-searches/{search_id}", { params: { path: { search_id: 1 } } });
    expect(wrapper.find("[data-test=alert-search]").exists()).toBe(false);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Alerte « DevOps » supprimée");
  });

  it("recherche × sites : lien, état, « J’ai créé l’alerte »", async () => {
    GET.mockResolvedValue({ data: page() });
    PUT.mockResolvedValue({ data: page() });
    const wrapper = mount(AlertsPanel);
    await flushPromises();
    expect(wrapper.find("[data-test=mailbox]").text()).toContain("moi@exemple.ch");
    const jobup = wrapper.find("[data-test=cell-jobup]");
    expect(jobup.text()).toContain("reçue le 6 oct.");
    expect(jobup.find("a").exists()).toBe(false);
    const linkedin = wrapper.find("[data-test=cell-linkedin]");
    expect(linkedin.find("a").attributes("href")).toBe("https://linkedin.example/?term=DevOps");
    expect(linkedin.find("a").attributes("target")).toBe("_blank");
    expect(linkedin.text()).toContain("à créer");
    await wrapper.find("[data-test=created-linkedin]").setValue(true);
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/alert-searches/{search_id}/sites/{site}", {
      params: { path: { search_id: 1, site: "linkedin" } },
    });
  });

  it("ajout d’une recherche, mise de côté", async () => {
    GET.mockResolvedValue({ data: page() });
    POST.mockResolvedValue({ data: page() });
    PATCH.mockResolvedValue({ data: page({ searches: [{ ...page().searches[0], active: false }] }) });
    const wrapper = mount(AlertsPanel);
    await flushPromises();
    await wrapper.find("[data-test=add-alert]").trigger("click");
    await wrapper.find("[data-test=alert-terms]").setValue(" SRE ");
    await wrapper.find("[data-test=add-alert-search]").trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/alert-searches", { body: { terms: "SRE", location: null } });
    await wrapper.find("[data-test=alert-more]").trigger("click");
    await wrapper.find("[data-test=pause]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=alert-search]")).toHaveLength(0);
    expect(wrapper.text()).toContain("Recherches mises de côté1");
  });
});

const editable = (terms: string, location: string | null) => ({ id: 1, terms, location, active: true, cells: [] });
const onePage = (s: unknown) => ({ data: { mailbox: null, folder: null, sites: [], searches: [s], to_confirm: [] } });

describe("AlertsPanel, modifier sur place (docs/108, 0.77.1)", () => {
  it("sans lieu, « Toute la Suisse » (section 43 du 17.11)", async () => {
    GET.mockResolvedValue(onePage(editable("patissier", null)));
    const wrapper = mount(AlertsPanel);
    await flushPromises();
    expect(wrapper.text()).toContain("Toute la Suisse");
    expect(wrapper.text()).not.toContain("toute la Suisse");
  });

  it("les mots et le lieu deviennent des champs dans la ligne ; Échap annule", async () => {
    GET.mockResolvedValue(onePage(editable("patissier", null)));
    PATCH.mockResolvedValue(onePage(editable("boulanger", "Lausanne")));
    const wrapper = mount(AlertsPanel, { attachTo: document.body });
    await flushPromises();
    await wrapper.find("[data-test=alert-more]").trigger("click");
    await wrapper.find("[data-test=edit-alert]").trigger("click");
    await flushPromises();
    expect(document.activeElement).toBe(wrapper.find("[data-test=alert-edit-terms]").element);
    await wrapper.find("[data-test=alert-edit-form]").trigger("keydown", { key: "Escape" });
    expect(wrapper.find("[data-test=alert-edit-form]").exists()).toBe(false);
    expect(PATCH).not.toHaveBeenCalled();

    await wrapper.find("[data-test=alert-more]").trigger("click");
    await wrapper.find("[data-test=edit-alert]").trigger("click");
    await flushPromises();
    await wrapper.find("[data-test=alert-edit-terms]").setValue("boulanger ");
    await wrapper.find("[data-test=alert-edit-location]").setValue(" Lausanne");
    await wrapper.find("[data-test=alert-edit-form]").trigger("submit");
    await flushPromises();
    expect(PATCH).toHaveBeenCalledWith("/api/alert-searches/{search_id}", {
      params: { path: { search_id: 1 } },
      body: { terms: "boulanger", location: "Lausanne" },
    });
    expect(wrapper.text()).toContain("boulanger");
    wrapper.unmount();
  });
});

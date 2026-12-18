import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import ExtensionPanel from "./ExtensionPanel.vue";

const GET = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a), POST: vi.fn(), DELETE: (...a: unknown[]) => DELETE(...a) } }));
afterEach(() => vi.resetAllMocks());

describe("Extension (docs/71)", () => {
  it("s’installe depuis la boutique de Mozilla, et dit ce qu’elle fait", async () => {
    GET.mockResolvedValue({ data: [] });
    const wrapper = mount(ExtensionPanel);
    await flushPromises();
    expect(wrapper.find("[data-test=extension-install]").attributes("href")).toBe(
      "https://addons.mozilla.org/addon/joba1-remplir-mes-candidatures/",
    );
    expect(wrapper.text()).toContain("sans envoyer de candidature.");
  });

  it("se range en lignes de réglage : titre, phrase, et l’action à droite (planche « 5. Réglages »)", async () => {
    GET.mockResolvedValue({ data: [{ id: 3, name: "Firefox sur Mac", created_at: "2026-10-15T10:00:00Z", last_used_at: null }] });
    const wrapper = mount(ExtensionPanel);
    await flushPromises();
    const card = wrapper.find(".setting-card");
    expect(wrapper.find("fieldset").exists()).toBe(false);
    const rows = card.findAll("[data-test=setting-row]");
    expect(rows.map((r) => r.find(".setting-row-title").text())).toEqual([
      "Extension du navigateur",
      "Relier l’extension",
      "Firefox sur Mac",
      "Relier avec un jeton",
    ]);
    expect(rows[0]!.find(".setting-row-control [data-test=extension-install]").text()).toContain("Installer l’extension");
    // Audit du 14.12, n° 42 : l'adresse n'est plus dans la phrase, elle se copie du bouton.
    expect(rows[1]!.find(".setting-row-description").text()).not.toContain(globalThis.location.origin);
    expect(rows[1]!.find(".setting-row-control [data-test=extension-origin-copy]").text()).toContain("Copier l’adresse");
    expect(rows[2]!.find(".setting-row-description").text()).toBe("Navigateur relié · pas encore utilisé.");
    expect(rows[2]!.find(".setting-row-control [data-test=extension-revoke]").exists()).toBe(true);
    expect(rows[3]!.find(".setting-row-control [data-test=extension-create]").text()).toBe("Créer un jeton");
    expect(card.findAll(".setting-row-description a")).toHaveLength(0);
  });

  it("« Révoquer » demande sur place, puis révoque tout de suite avec un toast, sans « Annuler » (décision du 18.12)", async () => {
    const token = { id: 3, name: "Firefox sur Mac", created_at: "2026-10-15T10:00:00Z", last_used_at: null };
    GET.mockResolvedValueOnce({ data: [token] });
    GET.mockResolvedValue({ data: [] });
    DELETE.mockResolvedValue({ error: undefined });
    const wrapper = mount(ExtensionPanel);
    await flushPromises();
    await wrapper.find("[data-test=extension-revoke]").trigger("click");
    expect(wrapper.find(".inline-confirm-question").text()).toBe("Révoquer Firefox sur Mac ?");
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=extension-revoke]").exists()).toBe(true);
    expect(DELETE).not.toHaveBeenCalled();
    await wrapper.find("[data-test=extension-revoke]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/extension-tokens/{token_id}", { params: { path: { token_id: 3 } } });
    expect(wrapper.find("[data-test=extension-revoke]").exists()).toBe(false);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Firefox sur Mac révoqué");
  });

  it("révocation refusée : le bloc reste avec un message", async () => {
    GET.mockResolvedValue({ data: [{ id: 3, name: "Firefox sur Mac", created_at: "2026-10-15T10:00:00Z", last_used_at: null }] });
    DELETE.mockResolvedValue({ error: { detail: "non" } });
    const wrapper = mount(ExtensionPanel);
    await flushPromises();
    await wrapper.find("[data-test=extension-revoke]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(true);
    expect(wrapper.find("[data-test=extension-revoke-error]").text()).toBe("Révocation impossible : réessaie dans un instant.");
  });
});

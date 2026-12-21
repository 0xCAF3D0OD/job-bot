import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import ScoringCard from "./ScoringCard.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

const base = {
  configured: true,
  model: "claude-opus-5",
  month_spend_chf: "2.40",
  budget_chf: "10",
  budget_reached: false,
  active_chunks: 4,
  scored: 120,
  unscored: 3,
  stale: 0,
  failed: 1,
  pending_batches: 0,
  last_error: null,
};

describe("ScoringCard", () => {
  it("« En panne depuis » à l'heure exacte, puis « Active » ; le coût de la relecture en CHF avec le taux (N6, N22)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-21T12:00:00Z"));
    GET.mockImplementation(async (path: string) =>
      path === "/api/scoring/remote"
        ? { data: { pending: 40, estimate_usd: "0.04", estimate_chf: "0.04", usd_chf_rate: "0.89", rate_on: "2026-12-21" } }
        : { data: { ...base, down_since: "2026-12-21T10:42:00Z" } },
    );
    const wrapper = mount(ScoringCard);
    await flushPromises();
    const state = wrapper.get("[data-test=scoring-state]");
    expect(state.text()).toBe("En panne depuis 11 h 42");
    expect(state.classes()).toContain("down");
    expect(wrapper.text()).toContain("environ 0,04 CHF (1 USD = 0,89 CHF au 21.12)");
    expect(wrapper.text()).not.toContain("$");
    GET.mockImplementation(async () => ({ data: { ...base, down_since: "2026-12-20T10:42:00Z" } }));
    await (wrapper.vm as unknown as { load: () => Promise<void> }).load();
    await flushPromises();
    expect(wrapper.get("[data-test=scoring-state]").text()).toBe("En panne depuis le 20.12, 11 h 42");
    GET.mockImplementation(async () => ({ data: { ...base, down_since: null } }));
    await (wrapper.vm as unknown as { load: () => Promise<void> }).load();
    await flushPromises();
    expect(wrapper.get("[data-test=scoring-state]").text()).toBe("Active");
    vi.useRealTimers();
  });

  it("affiche la dépense et les compteurs", async () => {
    GET.mockResolvedValue({ data: base });
    const wrapper = mount(ScoringCard);
    await flushPromises();
    expect(wrapper.text()).toContain("2,40 CHF sur 10,00");
    expect(wrapper.find("[role=progressbar]").attributes("aria-valuenow")).toBe("24");
    expect(wrapper.find("[data-test=rescore]").exists()).toBe(false);
    // Des lignes (1.6.67) : l'état écrit en mots, les notées à droite de leur ligne.
    const rows = wrapper.findAll("[data-test=setting-row]");
    expect(rows[0]?.find(".setting-row-title").text()).toBe("Intelligence artificielle");
    expect(rows[0]?.find(".setting-row-control").text()).toContain("Active");
    const counts = wrapper.find("[data-test=scoring-counts]");
    expect(counts.find(".setting-row-control").text()).toBe("120");
    expect(counts.find(".setting-row-description").text()).toBe("3 à noter · aucun lot en cours · 1 échec.");
  });

  it("erreur de compte, profil vide et renotation", async () => {
    GET.mockResolvedValue({
      data: {
        ...base,
        active_chunks: 0,
        stale: 12,
        last_error: "ScoringUnavailable: crédit API Anthropic épuisé : en racheter dans la console",
      },
    });
    POST.mockResolvedValue({ data: { result: "queued" }, response: { status: 202 } });
    const wrapper = mount(ScoringCard);
    await flushPromises();
    expect(wrapper.find("[data-test=scoring-error] .setting-row-description").text()).toBe(
      "La dernière notation a échoué. Le détail est dans les journaux du serveur.",
    );
    expect(wrapper.text()).not.toMatch(/Anthropic|ScoringUnavailable/);
    expect(wrapper.text()).toContain("Aucun bloc de profil actif");
    await wrapper.find("[data-test=rescore]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/rescore");
    expect(wrapper.find("[data-test=scoring-message]").text()).toContain("Renotation lancée");
  });
});

describe("ScoringCard, IA non configurée (audit du 14.12, n° 54)", () => {
  it("une phrase simple pour un compte ; le renvoi au README pour l’exploitant seulement", async () => {
    const { useAuth } = await import("../composables/useAuth");
    const { me } = useAuth();
    GET.mockResolvedValue({ data: { ...base, configured: false } });
    me.value = { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", demo: false, orp_followed: true };
    const user = mount(ScoringCard);
    await flushPromises();
    expect(user.text()).toContain("Elle ne note pas les offres sur cette plateforme.");
    expect(user.text()).not.toContain("README");
    me.value = { ...me.value, is_owner: true };
    GET.mockResolvedValue({ data: { ...base, configured: false } });
    const owner = mount(ScoringCard);
    await flushPromises();
    expect(owner.text()).toContain("Réglage d’installation, voir le README.");
    me.value = null;
  });
});

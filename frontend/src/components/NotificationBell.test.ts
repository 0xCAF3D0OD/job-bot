import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import NotificationBell from "./NotificationBell.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
afterEach(() => vi.resetAllMocks());

const item = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  kind: "orp_due",
  title: "Preuves de septembre à remettre avant le 5 octobre",
  message: "18 candidatures, 2 lignes à compléter.",
  link: "/orp?mois=2026-09",
  created_at: new Date(Date.now() - 2 * 3600_000).toISOString(),
  read_at: null,
  ...extra,
});

async function mountBell() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
  await router.push("/");
  const wrapper = mount(NotificationBell, { global: { plugins: [router], stubs: { teleport: true } }, attachTo: document.body });
  await flushPromises();
  return { wrapper, router };
}

describe("NotificationBell", () => {
  it("ne se peint qu’une fois l’état connu : invisible avant la première réponse, sans fondu ensuite (audit du code A9)", async () => {
    vi.resetModules();
    const { default: FreshBell } = await import("./NotificationBell.vue");
    let answer: (() => void) | undefined;
    GET.mockImplementation(() => new Promise((resolve) => (answer = () => resolve({ data: { unread: 2, items: [item(1), item(2)] } }))));
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
    await router.push("/");
    const wrapper = mount(FreshBell, { global: { plugins: [router], stubs: { teleport: true } } });
    await flushPromises();
    expect(wrapper.find("[data-test=bell]").classes()).toContain("bell-pending");
    answer?.();
    await flushPromises();
    // L'état est peint avant que la cloche redevienne visible (deux images plus tard).
    expect(wrapper.find("[data-test=bell]").classes()).toContain("has-unread");
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(wrapper.find("[data-test=bell]").classes()).not.toContain("bell-pending");
    wrapper.unmount();
  });

  it("le nombre exact jusqu'à 99, puis « 99+ » (Kevin, 22.12)", async () => {
    GET.mockResolvedValue({ data: { unread: 42, items: [item(1)] } });
    const first = await mountBell();
    expect(first.wrapper.find("[data-test=bell-badge]").text()).toBe("42");
    first.wrapper.unmount();
    GET.mockResolvedValue({ data: { unread: 120, items: [item(1)] } });
    const second = await mountBell();
    expect(second.wrapper.find("[data-test=bell-badge]").text()).toBe("99+");
    second.wrapper.unmount();
  });

  it("pastille, panneau aux lignes de la page, ligne-lien qui marque lue et ouvre la page", async () => {
    GET.mockResolvedValue({ data: { unread: 2, items: [item(1), item(2, { read_at: "2026-10-05T08:00:00Z", title: "Ancienne" })] } });
    POST.mockResolvedValue({ data: { unread: 1, items: [] } });
    const { wrapper, router } = await mountBell();
    expect(wrapper.find("[data-test=bell-badge]").text()).toBe("2");
    // Avec des alertes (1.6.46) : une capsule orange clair, la cloche et le chiffre côte à côte ; la
    // légende reprend le nom accessible.
    const bell = wrapper.find("[data-test=bell]");
    expect(bell.classes()).toContain("has-unread");
    expect(bell.attributes("aria-label")).toBe("Notifications, 2 nouvelles");
    expect(bell.attributes("data-label")).toBe("Notifications, 2 nouvelles");

    await bell.trigger("click");
    await flushPromises();
    // Maquette du 8 novembre (D24) : un panneau latéral non modal, « Nouvelles » puis « Plus tôt ».
    expect(wrapper.find("[data-test=side-panel]").attributes("role")).toBe("complementary");
    expect(wrapper.findAll(".panel-eyebrow").map((h) => h.text())).toEqual(["Nouvelles", "Plus tôt"]);
    expect(wrapper.find("[data-test=read-all]").text()).toBe("Tout marquer comme lu");
    expect(wrapper.find("[data-test=bell-all]").text()).toBe("Voir toutes les notifications");
    const rows = wrapper.findAll("[data-test=notification]");
    expect(rows).toHaveLength(2);
    expect(rows[0]!.classes()).toContain("unread");
    expect(rows[0]!.find("[data-test=unread-dot]").attributes("aria-label")).toBe("non lue");
    expect(rows[1]!.find("[data-test=unread-dot]").exists()).toBe(false);
    // N7 : la ligne entière est un seul lien, sans élément interactif à l'intérieur.
    expect(rows[0]!.element.tagName).toBe("A");
    expect(rows[0]!.find("a, button").exists()).toBe(false);
    expect(rows[0]!.text()).not.toContain("il y a");
    expect(wrapper.find("[data-test=bell-all]").attributes("href")).toBe("/notifications");

    await rows[0]!.trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/inbox/{notification_id}/read", { params: { path: { notification_id: 1 } } });
    expect(router.currentRoute.value.fullPath).toBe("/orp?mois=2026-09");
    expect(wrapper.find("[data-test=bell-panel]").exists()).toBe(false);
    wrapper.unmount();
  });

  it("sans alerte : pas de pastille, message vide", async () => {
    GET.mockResolvedValue({ data: { unread: 0, items: [] } });
    const { wrapper } = await mountBell();
    expect(wrapper.find("[data-test=bell-badge]").exists()).toBe(false);
    // Sans alerte : un rond neutre.
    expect(wrapper.find("[data-test=bell]").classes()).not.toContain("has-unread");
    await wrapper.find("[data-test=bell]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=bell-panel]").text()).toContain("Aucune notification");
    wrapper.unmount();
  });
});

describe("NotificationBell sur téléphone (maquette Notifications, N1)", () => {
  it("mène à la page /notifications, sans panneau", async () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({ matches: query.includes("820px"), media: query, addEventListener: () => undefined, removeEventListener: () => undefined })) as unknown as typeof window.matchMedia;
    GET.mockResolvedValue({ data: { unread: 1, items: [item(1)] } });
    const { wrapper, router } = await mountBell();
    const bell = wrapper.find("[data-test=bell]");
    expect(bell.element.tagName).toBe("A");
    expect(bell.attributes("href")).toBe("/notifications");
    // La cloche seule et un point (maquette Accueil) ; le nombre reste dans le nom accessible.
    expect(wrapper.find("[data-test=bell-dot]").exists()).toBe(true);
    expect(wrapper.find("[data-test=bell-badge]").exists()).toBe(false);
    expect(bell.attributes("aria-label")).toBe("Notifications, 1 nouvelle");
    await bell.trigger("click");
    await flushPromises();
    expect(router.currentRoute.value.path).toBe("/notifications");
    expect(wrapper.find("[data-test=bell-panel]").exists()).toBe(false);
    window.matchMedia = matchMedia;
    wrapper.unmount();
  });
});

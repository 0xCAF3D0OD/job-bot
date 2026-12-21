import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { useUndo } from "../composables/useUndo";
import NotificationsView from "./NotificationsView.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3600_000).toISOString();
const item = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  kind: "orp_due",
  title: `Notification ${id}`,
  message: "Une phrase.\nUne deuxième ligne.",
  link: "/bilan/orp",
  created_at: new Date().toISOString(),
  read_at: null,
  ...extra,
});

async function mountPage() {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
  await router.push("/notifications");
  const wrapper = mount(NotificationsView, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return { wrapper, router };
}

beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
afterEach(async () => {
  await useUndo().flush();
  vi.useRealTimers();
  vi.resetAllMocks();
});

describe("NotificationsView (maquette Notifications, étape 9a)", () => {
  it("retour, titre, filtre, groupes par jour, lignes lues et non lues, réglages", async () => {
    GET.mockResolvedValue({
      data: {
        unread: 2,
        items: [
          item(1),
          item(2, { created_at: hoursAgo(30) }),
          item(3, { created_at: hoursAgo(24 * 3), read_at: hoursAgo(1) }),
          item(4, { created_at: hoursAgo(24 * 20), read_at: hoursAgo(1), link: null }),
        ],
      },
    });
    const { wrapper, router } = await mountPage();
    expect(wrapper.find("h1").text()).toBe("Notifications");
    expect(wrapper.find("[data-test=notifications-back]").attributes("aria-label")).toBe("Retour à l’accueil");
    // Paquet notifications du 18.12 : la barre d'onglets de l'app, le nombre de non lues en pastille.
    expect(wrapper.find("[data-test=filter-unread]").text()).toBe("Non lues 2");
    expect(wrapper.find("[data-test=read-all]").text()).toBe("Tout marquer lu");
    // Les jours sont les onglets repliables des listes, tout déplié ; une feuille par notification.
    const tabs = wrapper.findAll("[data-test=pile-tab]");
    const titles = tabs.map((t) => t.text());
    expect(titles).toContain("Plus tôt");
    expect(titles.at(-1)).toBe("Plus tôt");
    expect(tabs.every((t) => t.attributes("aria-expanded") === "true")).toBe(true);
    expect(wrapper.find(".notifications-card").exists()).toBe(false);
    const rows = wrapper.findAll("[data-test=notification]");
    expect(rows).toHaveLength(4);
    expect(rows.filter((r) => r.classes().includes("unread"))).toHaveLength(2);
    expect(wrapper.findAll(".notif-sheet.unread")).toHaveLength(2);
    // « Non lue » dit aux lecteurs d'écran ; ni point ni trait à la vue.
    expect(rows[0]!.find("[data-test=unread-label]").text()).toBe("Non lue,");
    expect(wrapper.find("[data-test=unread-dot]").exists()).toBe(false);
    // Une phrase par ligne : la première du message.
    expect(rows[0]!.text()).toContain("Une phrase.");
    expect(rows[0]!.text()).not.toContain("deuxième");
    // Sans page : un bouton qui marque lue.
    expect(rows[3]!.element.tagName).toBe("BUTTON");
    expect(wrapper.find("[data-test=notifications-settings]").attributes("href")).toBe("/reglages?rubrique=notifications");

    // Toutes / Non lues : des onglets (liens), le filtre dans l'adresse.
    expect(wrapper.get(".notif-tabs").attributes("role")).toBe("tablist");
    expect(wrapper.find("[data-test=filter-all]").attributes("aria-selected")).toBe("true");
    await router.push("/notifications?filtre=non-lues");
    await flushPromises();
    expect(wrapper.find("[data-test=filter-unread]").attributes("aria-selected")).toBe("true");
    expect(wrapper.find("[data-test=filter-all]").attributes("aria-selected")).toBe("false");
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(2);
    wrapper.unmount();
  });

  it("toucher une ligne la marque lue tout de suite et ouvre sa page", async () => {
    GET.mockResolvedValue({ data: { unread: 1, items: [item(1)] } });
    POST.mockResolvedValue({ data: { unread: 0, items: [item(1, { read_at: hoursAgo(0) })] } });
    const { wrapper, router } = await mountPage();
    await wrapper.find("[data-test=notification]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/inbox/{notification_id}/read", { params: { path: { notification_id: 1 } } });
    expect(router.currentRoute.value.path).toBe("/bilan/orp");
    wrapper.unmount();
  });

  it("« Tout lire » : demande d'abord sur place, puis marque tout tout de suite, sans « Annuler »", async () => {
    GET.mockResolvedValue({ data: { unread: 2, items: [item(1), item(2)] } });
    POST.mockResolvedValue({ data: { unread: 0, items: [item(1, { read_at: hoursAgo(0) }), item(2, { read_at: hoursAgo(0) })] } });
    const { wrapper } = await mountPage();
    const { pending } = useUndo();

    await wrapper.find("[data-test=read-all]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(true);
    expect(wrapper.find(".inline-confirm-detail").text()).toBe("Tes 2 notifications non lues passent en lues.");
    // Planche NotificationsConfirmer du 21.12 : l'encart sous les onglets, « Annuler » et « Tout marquer lu ».
    expect(wrapper.find(".notif-tabs + [data-test=inline-confirm]").exists()).toBe(true);
    expect(wrapper.get("[data-test=inline-confirm-no]").text()).toBe("Annuler");
    expect(wrapper.get("[data-test=inline-confirm-yes]").text()).toBe("Tout marquer lu");
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(POST).not.toHaveBeenCalled();
    expect(wrapper.findAll(".notif-card.unread")).toHaveLength(2);

    await wrapper.find("[data-test=read-all]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/inbox/read-all", { keepalive: false });
    expect(pending.value).toBeNull();
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.findAll(".notif-card.unread")).toHaveLength(0);
    expect(wrapper.find("[data-test=toast]").text()).toContain("2 notifications marquées comme lues");
    wrapper.unmount();
  });

  it("« Tout lire » refusé par le serveur : le bloc reste, avec un message, rien ne change", async () => {
    GET.mockResolvedValue({ data: { unread: 1, items: [item(1)] } });
    POST.mockResolvedValue({ data: undefined });
    const { wrapper } = await mountPage();
    await wrapper.find("[data-test=read-all]").trigger("click");
    expect(wrapper.find(".inline-confirm-detail").text()).toBe("Ta notification non lue passe en lue.");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(true);
    expect(wrapper.find("[data-test=read-all-error]").exists()).toBe(true);
    expect(wrapper.findAll(".notif-card.unread")).toHaveLength(1);
    wrapper.unmount();
  });

  it("archiver (« ⋯ » puis la feuille) : hors de la liste et du compteur, envoyé après 6 s, « Annuler » la remet", async () => {
    GET.mockResolvedValue({ data: { unread: 2, items: [item(1), item(2)] } });
    POST.mockResolvedValue({ data: { unread: 1, items: [item(2)] } });
    const { wrapper } = await mountPage();
    const { pending, undo } = useUndo();

    await wrapper.findAll("[data-test=notification-more]")[0]!.trigger("click");
    await flushPromises();
    const sheet = () => document.querySelector("[data-test=notification-actions]");
    expect(sheet()?.textContent).toContain("Notification 1");
    expect(document.querySelector("[data-test=notification-action-read]")).not.toBeNull();
    (document.querySelector("[data-test=notification-action-archive]") as HTMLButtonElement).click();
    await flushPromises();
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(1);
    expect(wrapper.find("[data-test=filter-unread]").text()).toBe("Non lues 1");
    expect(pending.value?.message).toBe("Notification archivée");
    expect(POST).not.toHaveBeenCalled();
    await undo();
    await flushPromises();
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(2);

    await wrapper.findAll("[data-test=notification-more]")[0]!.trigger("click");
    await flushPromises();
    (document.querySelector("[data-test=notification-action-archive]") as HTMLButtonElement).click();
    vi.advanceTimersByTime(6000);
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/inbox/{notification_id}/archive", {
      params: { path: { notification_id: 1 } },
      keepalive: false,
    });
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(1);
    wrapper.unmount();
  });

  it("« Marquer comme lu » dans la feuille ; une notification lue n’a que « Archiver »", async () => {
    GET.mockResolvedValue({ data: { unread: 1, items: [item(1), item(2, { read_at: hoursAgo(1) })] } });
    POST.mockResolvedValue({ data: { unread: 0, items: [item(1, { read_at: hoursAgo(0) }), item(2, { read_at: hoursAgo(1) })] } });
    const { wrapper } = await mountPage();
    await wrapper.findAll("[data-test=notification-more]")[1]!.trigger("click");
    await flushPromises();
    expect(document.querySelector("[data-test=notification-action-read]")).toBeNull();
    await wrapper.findAll("[data-test=notification-more]")[0]!.trigger("click");
    await flushPromises();
    (document.querySelector("[data-test=notification-action-read]") as HTMLButtonElement).click();
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/inbox/{notification_id}/read", { params: { path: { notification_id: 1 } } });
    expect(wrapper.findAll(".notif-card.unread")).toHaveLength(0);
    wrapper.unmount();
  });

  it("tout est lu : le Sourire et son ombre, « Tout est lu » et « Voir toutes les notifications »", async () => {
    GET.mockResolvedValue({ data: { unread: 0, items: [item(1, { read_at: hoursAgo(1) })] } });
    const { wrapper, router } = await mountPage();
    await router.push("/notifications?filtre=non-lues");
    await flushPromises();
    const empty = wrapper.find("[data-test=notifications-empty]");
    expect(empty.text()).toContain("Tout est lu");
    // Corrections du 13.11, §7 : le Sourire, 140 px de haut. Un seul des trois : ni cloche ni logo transformé.
    const perso = empty.get("[data-test=notifications-perso] img");
    expect(perso.attributes("src")).toMatch(/sourire-pouce-140\.webp/);
    expect(perso.attributes("height")).toBe("140");
    expect(empty.find(".notifications-perso-shadow").exists()).toBe(true);
    expect(empty.find(".mood, .face-transform").exists()).toBe(false);
    // Planche NotificationsVide du 18.12 : la pastille à cloche.
    expect(empty.find(".notifications-empty-chip").text()).toBe("Offres et rappels ORP arrivent ici");
    await empty.find("[data-test=show-all]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(1);
    wrapper.unmount();
  });

  it("groupes : dès 2 du même type, une feuille avec le nombre qui ouvre la page du groupe ; seule, elle reste seule", async () => {
    GET.mockResolvedValue({
      data: {
        unread: 0,
        items: [
          item(1, { kind: "follow_up", title: "4 relances à faire", message: "Sans réponse depuis 10 jours", read_at: hoursAgo(1) }),
          item(2, { kind: "follow_up", title: "2 relances à faire", message: "Sans réponse depuis 10 jours", read_at: hoursAgo(1) }),
          item(3, { kind: "offers", title: "5 nouvelles offres", read_at: hoursAgo(1) }),
        ],
      },
    });
    const { wrapper } = await mountPage();
    const group = wrapper.get("[data-test=notification-group]");
    expect(group.text()).toContain("Relances");
    expect(group.text()).toContain("2");
    expect(group.text()).toContain("Sans réponse depuis 10 jours");
    expect(group.attributes("href")).toMatch(/^\/notifications\/relances\?jour=/);
    expect(wrapper.findAll("[data-test=notification]").map((r) => r.text())).toEqual([expect.stringContaining("5 nouvelles offres")]);
    wrapper.unmount();
  });

  it("aucune notification : le visage, sans bouton", async () => {
    GET.mockResolvedValue({ data: { unread: 0, items: [] } });
    const { wrapper } = await mountPage();
    const empty = wrapper.find("[data-test=notifications-empty]");
    expect(empty.text()).toContain("Aucune notification pour l’instant");
    expect(empty.find("[data-test=show-all]").exists()).toBe(false);
    expect(wrapper.find("[data-test=read-all]").attributes("disabled")).toBeDefined();
    wrapper.unmount();
  });
});

import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import NotificationRow from "./NotificationRow.vue";

const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });
const item = (extra: Record<string, unknown> = {}) => ({
  id: 1,
  kind: "offers",
  title: "5 nouvelles offres",
  message: "Infomaniak en tête\n72 · Dev — Infomaniak",
  link: "/candidatures/offres?tri=score",
  created_at: new Date().toISOString(),
  read_at: null,
  ...extra,
});
const mountRow = (extra: Record<string, unknown> = {}) => mount(NotificationRow, { props: { item: item(extra) }, global: { plugins: [router] } });

describe("NotificationRow (ordinateur, NotificationsOrdinateur)", () => {
  it("un seul lien : « Non lue » pour le lecteur d’écran, le titre, la première ligne et le libellé de l’action", () => {
    const wrapper = mountRow();
    const link = wrapper.get("[data-test=notification]");
    expect(link.element.tagName).toBe("A");
    expect(link.attributes("href")).toBe("/candidatures/offres?tri=score");
    expect(wrapper.find("[data-test=unread-label]").exists()).toBe(true);
    expect(wrapper.get(".notif-row-text").text()).toBe(", Infomaniak en tête");
    // Deux lignes (Kevin, 01.12.2026, partie D) : le sous-titre finit par « · heure ».
    expect(wrapper.get(".notif-row-time").text()).toMatch(/^,\s+· \d\d:\d\d$/);
    expect(wrapper.get("[data-test=notification-action]").text()).toBe("Voir les offres");
    // Aucun élément interactif imbriqué (décision du 2026-11-04).
    expect(link.findAll("a, button")).toHaveLength(0);
  });

  it.each([
    ["follow_up", "Relancer"],
    ["orp_due", "Compléter"],
    ["interview", "Préparer"],
    ["training_funding", "Voir la formation"],
    ["budget", "Voir le budget"],
    ["collect_failed", "Voir"],
  ])("%s : « %s »", (kind, action) => {
    expect(mountRow({ kind }).get("[data-test=notification-action]").text()).toBe(action);
  });

  it("un genre sans action, ou sans page : pas de libellé", () => {
    expect(mountRow({ kind: "rhythm_week" }).find("[data-test=notification-action]").exists()).toBe(false);
    const noLink = mountRow({ kind: "budget", link: null });
    expect(noLink.get("[data-test=notification]").element.tagName).toBe("BUTTON");
    expect(noLink.find("[data-test=notification-action]").exists()).toBe(false);
  });

  it("« ··· » ouvre le menu « Archiver » ; Échap le ferme et rend le focus ; « Archiver » émet l’archivage", async () => {
    const wrapper = mount(NotificationRow, { props: { item: item() }, global: { plugins: [router] }, attachTo: document.body });
    const more = wrapper.get("[data-test=notification-more]");
    expect(more.attributes("aria-haspopup")).toBe("menu");
    await more.trigger("click");
    expect(more.attributes("aria-expanded")).toBe("true");
    expect(wrapper.get("[data-test=notification-menu]").attributes("role")).toBe("menu");
    expect(document.activeElement).toBe(wrapper.get("[data-test=notification-archive]").element);
    await wrapper.get(".notif-line").trigger("keydown", { key: "Escape" });
    expect(wrapper.find("[data-test=notification-menu]").exists()).toBe(false);
    expect(document.activeElement).toBe(more.element);
    await more.trigger("click");
    await wrapper.get("[data-test=notification-archive]").trigger("click");
    expect(wrapper.emitted("archive")).toHaveLength(1);
    expect(wrapper.find("[data-test=notification-menu]").exists()).toBe(false);
    wrapper.unmount();
  });

  it("lue : le point reste à sa place sans couleur, pas de « Non lue »", () => {
    const wrapper = mountRow({ read_at: new Date().toISOString() });
    expect(wrapper.get("[data-test=notification]").classes()).not.toContain("unread");
    expect(wrapper.find(".notif-row-mark").exists()).toBe(true);
    expect(wrapper.find("[data-test=unread-label]").exists()).toBe(false);
  });
});

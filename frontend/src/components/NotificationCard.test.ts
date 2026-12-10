import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import NotificationCard from "./NotificationCard.vue";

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
const mountCard = (extra: Record<string, unknown> = {}) => mount(NotificationCard, { props: { item: item(extra) }, global: { plugins: [router] } });

describe("NotificationCard (planche Notifications et décision de Kevin du 01.12.2026, partie D)", () => {
  it("une carte cliquable sur deux lignes : icône, titre, première ligne · heure, point « Non lue », chevron", () => {
    const wrapper = mountCard();
    const card = wrapper.get("[data-test=notification]");
    expect(card.element.tagName).toBe("A");
    expect(card.classes()).toContain("block-row");
    expect(card.classes()).toContain("unread");
    expect(card.findAll("a, button")).toHaveLength(0);
    expect(wrapper.get(".notif-card-icon").attributes("data-icon")).toBe("briefcase");
    expect(wrapper.get(".notif-card-text").text()).toBe(", Infomaniak en tête");
    // §48 du 17.11 : le point bleu à gauche, lu « Non lue » par les lecteurs d'écran ; le titre reste en gras.
    expect(wrapper.get("[data-test=unread-dot]").attributes("aria-label")).toBe("Non lue");
    expect(wrapper.get("[data-test=unread-dot]").attributes("role")).toBe("img");
    // Jamais de ligne à part pour la date : le sous-titre finit par « · heure ».
    expect(wrapper.get(".notif-card-sub").text()).toMatch(/^, Infomaniak en tête,\s+· \d\d:\d\d$/);
    expect(wrapper.get(".notif-card-time").text()).toMatch(/^,\s+· \d\d:\d\d$/);
    expect(wrapper.find(".notif-card-info").exists()).toBe(false);
    expect(wrapper.find(".list-chevron").attributes("aria-hidden")).toBe("true");
  });

  it("lue : ni point ni « Non lue » ; sans description, le sous-titre n’a que l’heure", () => {
    const wrapper = mountCard({ read_at: new Date().toISOString(), message: null });
    expect(wrapper.get("[data-test=notification]").classes()).not.toContain("unread");
    expect(wrapper.find("[data-test=unread-dot]").exists()).toBe(false);
    expect(wrapper.find(".notif-card-unread").exists()).toBe(false);
    expect(wrapper.find(".notif-card-text").exists()).toBe(false);
    expect(wrapper.get(".notif-card-sub").text()).toMatch(/^, \d\d:\d\d$/);
  });

  it.each([
    ["follow_up", "send", false],
    ["orp_due", "alert-circle", true],
    ["budget", "alert-circle", true],
    ["rhythm_week", "growth", false],
    ["orp_meeting", "calendar", false],
    ["site_code", "file", false],
  ])("%s : icône %s", (kind, icon, late) => {
    const icon_ = mountCard({ kind }).get(".notif-card-icon");
    expect(icon_.attributes("data-icon")).toBe(icon);
    expect(icon_.classes().includes("late")).toBe(late);
  });

  it("sans page : un bouton qui la marque lue", async () => {
    const wrapper = mountCard({ link: null });
    const card = wrapper.get("[data-test=notification]");
    expect(card.element.tagName).toBe("BUTTON");
    await card.trigger("click");
    expect(wrapper.emitted("open")).toHaveLength(1);
  });
});

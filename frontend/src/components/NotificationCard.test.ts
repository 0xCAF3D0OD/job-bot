import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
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
  it("une carte cliquable sur deux lignes : icône, titre, première ligne · heure, point « Non lue », « ⋯ »", () => {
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
    // Planches du 17.12 : le « ⋯ » prend la place du chevron, à côté de la carte (jamais un bouton dans un lien).
    expect(wrapper.find(".list-chevron").exists()).toBe(false);
    const more = wrapper.get("[data-test=notification-more]");
    expect(more.attributes("aria-label")).toBe("Plus d’actions : 5 nouvelles offres");
    expect(more.attributes("aria-haspopup")).toBe("dialog");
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

describe("NotificationCard : « ⋯ », appui long et glisser (planches Notifications du 17.12)", () => {
  afterEach(() => vi.useRealTimers());
  // jsdom n'a pas de PointerEvent : un événement simple qui porte les coordonnées.
  const at = (x: number, y = 0) => ({ clientX: x, clientY: y, isPrimary: true, button: 0, pointerId: 1 });
  async function fire(el: { element: Element }, type: string, init: ReturnType<typeof at>): Promise<void> {
    el.element.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), init));
    await nextTick();
  }

  it("« ⋯ » ouvre la feuille sans ouvrir la notification", async () => {
    const wrapper = mountCard();
    await wrapper.get("[data-test=notification-more]").trigger("click");
    expect(wrapper.emitted("actions")).toHaveLength(1);
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("appui long : la feuille, et le clic qui suit n’ouvre pas la notification", async () => {
    vi.useFakeTimers();
    const wrapper = mountCard();
    const slide = wrapper.get(".notif-slide");
    await fire(slide, "pointerdown", at(100));
    vi.advanceTimersByTime(499);
    expect(wrapper.emitted("actions")).toBeUndefined();
    vi.advanceTimersByTime(1);
    await fire(slide, "pointerup", at(100));
    expect(wrapper.emitted("actions")).toHaveLength(1);
    await wrapper.get("[data-test=notification]").trigger("click");
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("glisser à gauche au-delà de 52 px découvre « Archiver » ; en deçà, la carte revient", async () => {
    const wrapper = mountCard();
    const slide = wrapper.get(".notif-slide");
    await fire(slide, "pointerdown", at(200));
    await fire(slide, "pointermove", at(160));
    await fire(slide, "pointerup", at(160));
    expect(wrapper.get(".notif-item").classes()).not.toContain("revealed");
    expect(wrapper.get("[data-test=notification-swipe-archive]").attributes("inert")).toBeDefined();

    await fire(slide, "pointerdown", at(200));
    await fire(slide, "pointermove", at(120));
    await fire(slide, "pointerup", at(120));
    expect(wrapper.get(".notif-item").classes()).toContain("revealed");
    expect(slide.attributes("style")).toContain("translateX(-104px)");
    await wrapper.get("[data-test=notification-swipe-archive]").trigger("click");
    expect(wrapper.emitted("archive")).toHaveLength(1);
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("un geste vertical fait défiler : la carte ne bouge pas", async () => {
    const wrapper = mountCard();
    const slide = wrapper.get(".notif-slide");
    await fire(slide, "pointerdown", at(200, 100));
    await fire(slide, "pointermove", at(190, 140));
    await fire(slide, "pointerup", at(120, 140));
    expect(slide.attributes("style")).toBeUndefined();
  });

  it("indice : l’anneau seulement sur la carte désignée", () => {
    expect(mountCard().find("[data-test=notification-hint]").exists()).toBe(false);
    const wrapper = mount(NotificationCard, { props: { item: item(), hint: true }, global: { plugins: [router] } });
    expect(wrapper.get("[data-test=notification-hint]").attributes("aria-hidden")).toBe("true");
  });
});

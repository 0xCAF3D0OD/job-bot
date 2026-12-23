import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import CarteNotification from "./CarteNotification.vue";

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
// La carte est la ligne d'une liste (<li>) : montée seule, dans un <li>.
const mountCard = (extra: Record<string, unknown> = {}, hint = false) =>
  mount(CarteNotification, { props: { item: item(extra), hint }, global: { plugins: [router] }, attachTo: document.createElement("li") });

describe("CarteNotification (planche Notifications du 22.12 soir, cartes à entête, et décision de Kevin du 01.12.2026, partie D)", () => {
  it("une ligne cliquable sur deux lignes : icône, titre, « première ligne, heure », « Non lue » lu et point bleu, « ⋯ »", () => {
    const wrapper = mountCard();
    const card = wrapper.get("[data-test=notification]");
    expect(card.element.tagName).toBe("A");
    expect(card.classes()).toContain("unread");
    expect(card.findAll("a, button")).toHaveLength(0);
    expect(wrapper.get(".ui-carte-notif-icone").attributes("data-icon")).toBe("valise");
    expect(wrapper.get(".ui-carte-notif-phrase").text()).toBe(", Infomaniak en tête");
    // « Non lue » dit aux lecteurs d'écran ; à la vue, le point bleu de 8 px (décision du 22.12, point 12) et le titre gras.
    expect(wrapper.get("[data-test=unread-label]").text()).toBe("Non lue,");
    expect(wrapper.get("[data-test=unread-dot]").attributes("aria-hidden")).toBe("true");
    // Jamais de ligne à part pour la date : le sous-titre finit par « , heure » (point 9 : la virgule).
    expect(wrapper.get(".ui-ligne-sous").text()).toMatch(/^, Infomaniak en tête,\s*\d\d:\d\d$/);
    expect(wrapper.get(".ui-carte-notif-heure").text()).toMatch(/^,\s*\d\d:\d\d$/);
    // Planches du 17.12 : le « ⋯ » prend la place du chevron, à côté de la carte (jamais un bouton dans un lien).
    expect(wrapper.find(".list-chevron").exists()).toBe(false);
    const more = wrapper.get("[data-test=notification-more]");
    expect(more.attributes("aria-label")).toBe("Plus d’actions : 5 nouvelles offres");
    expect(more.attributes("aria-haspopup")).toBe("dialog");
  });

  it("lue : ni point ni « Non lue » ; sans description, le sous-titre n’a que l’heure", () => {
    const wrapper = mountCard({ read_at: new Date().toISOString(), message: null });
    expect(wrapper.get("[data-test=notification]").classes()).not.toContain("unread");
    expect(wrapper.find("[data-test=unread-label]").exists()).toBe(false);
    expect(wrapper.find("[data-test=unread-dot]").exists()).toBe(false);
    expect(wrapper.get("[data-test=notification]").classes()).toContain("lue");
    expect(wrapper.find(".ui-carte-notif-phrase").exists()).toBe(false);
    expect(wrapper.get(".ui-ligne-sous").text()).toMatch(/^, \d\d:\d\d$/);
  });

  it.each([
    ["follow_up", "envoi", false],
    ["orp_due", "attention", true],
    ["budget", "attention", true],
    ["rhythm_week", "tendance", false],
    ["orp_meeting", "calendrier", false],
    ["email_unconfirmed", "enveloppe", false],
    ["site_code", "document", false],
  ])("%s : icône %s", (kind, icon, late) => {
    const icon_ = mountCard({ kind }).get(".ui-carte-notif-icone");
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

describe("CarteNotification : « ⋯ », appui long et glisser (planches NotificationsGlisser et NotificationsArchivee)", () => {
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
    const slide = wrapper.get(".ui-carte-notif-glisse");
    await fire(slide, "pointerdown", at(100));
    vi.advanceTimersByTime(499);
    expect(wrapper.emitted("actions")).toBeUndefined();
    vi.advanceTimersByTime(1);
    await fire(slide, "pointerup", at(100));
    expect(wrapper.emitted("actions")).toHaveLength(1);
    await wrapper.get("[data-test=notification]").trigger("click");
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("glisser à gauche : la bande « Archiver » (pas un bouton) ; en deçà de 40 %, la ligne revient ; au-delà, archivée", async () => {
    vi.useFakeTimers();
    const wrapper = mountCard();
    const slide = wrapper.get(".ui-carte-notif-glisse");
    // jsdom : largeur 0, la ligne prend 390 px ; seuil 156 px.
    expect(wrapper.get("[data-test=notification-swipe-band]").attributes("aria-hidden")).toBe("true");
    expect(wrapper.find("[data-test=notification-swipe-band] button").exists()).toBe(false);
    await fire(slide, "pointerdown", at(300));
    await fire(slide, "pointermove", at(200));
    expect(slide.attributes("style")).toContain("translateX(-100px)");
    await fire(slide, "pointerup", at(200));
    expect(slide.attributes("style")).toBeUndefined();
    expect(wrapper.emitted("archive")).toBeUndefined();

    await fire(slide, "pointerdown", at(300));
    await fire(slide, "pointermove", at(100));
    await fire(slide, "pointerup", at(100));
    expect(wrapper.get(".ui-carte-notif").classes()).toContain("leaving");
    vi.advanceTimersByTime(600);
    expect(wrapper.emitted("archive")).toHaveLength(1);
    await wrapper.get("[data-test=notification]").trigger("click");
    expect(wrapper.emitted("open")).toBeUndefined();
  });

  it("un geste vertical fait défiler : la carte ne bouge pas", async () => {
    const wrapper = mountCard();
    const slide = wrapper.get(".ui-carte-notif-glisse");
    await fire(slide, "pointerdown", at(200, 100));
    await fire(slide, "pointermove", at(190, 140));
    await fire(slide, "pointerup", at(120, 140));
    expect(slide.attributes("style")).toBeUndefined();
  });

  it("indice : l’anneau seulement sur la carte désignée", () => {
    expect(mountCard().find("[data-test=notification-hint]").exists()).toBe(false);
    const wrapper = mountCard({}, true);
    expect(wrapper.get("[data-test=notification-hint]").attributes("aria-hidden")).toBe("true");
  });
});

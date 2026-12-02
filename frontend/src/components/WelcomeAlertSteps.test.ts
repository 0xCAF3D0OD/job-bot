import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import WelcomeAlertSteps from "./WelcomeAlertSteps.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
enableAutoUnmount(afterEach);
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-16T20:00:00Z"));
  POST.mockResolvedValue({ data: { queued: true } });
});
afterEach(() => {
  vi.resetAllMocks();
  vi.useRealTimers();
});

const code = (minutesAgo: number, value = "482913", valid = 10) => ({
  code: value,
  received_at: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  valid_minutes: valid,
});
const PROPS = { desk: false, searchLabel: "DevOps · Lausanne", url: "https://www.jobup.ch/fr/emplois/?term=DevOps", mailbox: "alertes+lea@joba1.ch" };
type W = ReturnType<typeof mount>;
const count = (w: W) => w.get("[data-test=welcome-alert-count]").text();
const cells = (w: W) => w.get("[data-test=welcome-code]").findAll("span").map((s) => s.text()).join("");
const done = (w: W) => w.get("[data-test=welcome-alert-done]");

describe("L’alerte jobup en pile (paquet alerte_pile_complet du 2.12.2026)", () => {
  it("étape 1 : « 1 sur 3 », la recherche déjà remplie ; « Ouvrir jobup » copie l’adresse et passe à l’étape 2", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    GET.mockResolvedValue({ data: null });
    const wrapper = mount(WelcomeAlertSteps, { props: PROPS });
    await flushPromises();
    expect(count(wrapper)).toBe("1 sur 3");
    expect(wrapper.text()).toContain("Déjà remplie : DevOps · Lausanne.");
    expect(wrapper.findAll("[data-test^=welcome-alert-band]")).toHaveLength(0);
    const open = wrapper.get("[data-test=wizard-open]");
    expect(open.attributes("target")).toBe("_blank");
    await open.trigger("click");
    expect(writeText).toHaveBeenCalledWith("alertes+lea@joba1.ch");
    expect(count(wrapper)).toBe("2 sur 3");
    expect(wrapper.get("[data-test=welcome-alert-band-1]").text()).toContain("Ouvre jobup");
    expect(wrapper.emitted("reached")?.at(-1)).toEqual([2]);
    expect(done(wrapper).text()).toContain("J’ai créé l’alerte");
    await done(wrapper).trigger("click");
    expect(count(wrapper)).toBe("3 sur 3");
    expect(wrapper.findAll("[data-test^=welcome-alert-band]")).toHaveLength(2);
    expect(wrapper.emitted("reached")?.at(-1)).toEqual([3]);
    // L'attente du code (planche Pile3Expire, état « attente ») : pas d'encart, un message pour les lecteurs d'écran,
    // « J'ai validé l'alerte » éteint.
    const waiting = wrapper.get("[data-test=code-waiting]");
    expect(waiting.attributes("role")).toBe("status");
    expect(waiting.classes()).toContain("visually-hidden");
    expect(waiting.text()).toBe("En attente du code de jobup.");
    expect(wrapper.find(".wp-note").exists()).toBe(false);
    expect(cells(wrapper)).toBe("······");
    expect(done(wrapper).attributes("aria-disabled")).toBe("true");
    await done(wrapper).trigger("click");
    expect(wrapper.emitted("validated")).toBeUndefined();
    expect(wrapper.get("[data-test=wizard-reopen]").text()).toContain("Rouvrir jobup");
  });

  it("étape 3 : le code dans 6 cases en lecture seule ; « J’ai validé l’alerte » le dit au parent", async () => {
    GET.mockResolvedValue({ data: code(1) });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, start: 3 } });
    await flushPromises();
    expect(count(wrapper)).toBe("3 sur 3");
    expect(cells(wrapper)).toBe("482913");
    expect(wrapper.find("input").exists()).toBe(false);
    expect(wrapper.emitted("update:received")?.at(-1)).toEqual([true]);
    expect(wrapper.find("[data-test=code-box-received]").exists()).toBe(false);
    expect(done(wrapper).attributes("aria-disabled")).toBeUndefined();
    await done(wrapper).trigger("click");
    expect(wrapper.emitted("validated")).toHaveLength(1);
  });

  it("code périmé (Pile3Expire) : cases vides, encart orange, bouton éteint, puis le nouveau code tout seul", async () => {
    GET.mockResolvedValue({ data: code(9) });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, start: 3 } });
    await flushPromises();
    expect(cells(wrapper)).toBe("482913");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(wrapper.get("[data-test=code-expired]").text()).toBe("Ce code a expiré.Sur jobup, demande un nouveau code : il s’affichera ici tout seul.");
    expect(cells(wrapper)).toBe("······");
    expect(done(wrapper).attributes("aria-disabled")).toBe("true");
    await done(wrapper).trigger("click");
    expect(wrapper.emitted("validated")).toBeUndefined();
    expect(wrapper.get("[data-test=wizard-reopen]").text()).toContain("Rouvrir jobup");
    GET.mockResolvedValue({ data: code(0, "105277") });
    await vi.advanceTimersByTimeAsync(5000);
    expect(cells(wrapper)).toBe("105277");
    expect(done(wrapper).attributes("aria-disabled")).toBeUndefined();
  });

  it("reprise à l’étape 3 avec un code déjà périmé : l’état « expiré » tout de suite", async () => {
    GET.mockResolvedValue({ data: code(30) });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, start: 3 } });
    await flushPromises();
    expect(wrapper.find("[data-test=code-expired]").exists()).toBe(true);
    expect(done(wrapper).attributes("aria-disabled")).toBe("true");
  });

  it("« Modifier » rouvre une étape faite ; le titre reçoit le focus et « Étape N sur 3 » est annoncé", async () => {
    GET.mockResolvedValue({ data: null });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, start: 3 }, attachTo: document.body });
    await flushPromises();
    await wrapper.get("[data-test=welcome-alert-edit-1]").trigger("click");
    await flushPromises();
    expect(count(wrapper)).toBe("1 sur 3");
    expect(document.activeElement?.id).toBe("wp-title");
    expect(wrapper.get("[data-test=welcome-alert-live]").text()).toBe("Étape 1 sur 3");
  });

  it("le code n’est jamais écrit dans la console", async () => {
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((m) => vi.spyOn(console, m).mockImplementation(() => undefined));
    GET.mockResolvedValue({ data: code(1, "731904") });
    mount(WelcomeAlertSteps, { props: { ...PROPS, start: 3 } });
    await flushPromises();
    await vi.advanceTimersByTimeAsync(20 * 60_000);
    for (const spy of spies) expect(JSON.stringify(spy.mock.calls)).not.toContain("731904");
  });

  it("ordinateur : pas de poignée ; « Retour », « Plus tard » et l’action au pied", async () => {
    GET.mockResolvedValue({ data: null });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, desk: true, start: 2 } });
    await flushPromises();
    expect(wrapper.find(".wp-handle").exists()).toBe(false);
    await wrapper.get("[data-test=welcome-back]").trigger("click");
    await wrapper.get("[data-test=welcome-alert-later]").trigger("click");
    expect(wrapper.emitted("back")).toHaveLength(1);
    expect(wrapper.emitted("later")).toHaveLength(1);
    expect(done(wrapper).classes()).toContain("wdk-cta");
  });
});

describe("La poignée de la pile, téléphone (décision 2026-12-02-1145)", () => {
  const handle = (w: W) => w.get("[data-test=welcome-alert-handle]");
  const fire = (w: W, type: string, clientY: number) => {
    const event = new MouseEvent(type, { clientY, bubbles: true, cancelable: true });
    Object.defineProperty(event, "pointerId", { value: 1 });
    Object.defineProperty(event, "timeStamp", { value: Date.now() });
    handle(w).element.dispatchEvent(event);
  };
  async function swipe(w: W, dy: number, ms: number) {
    fire(w, "pointerdown", 100);
    fire(w, "pointermove", 100 + dy / 2);
    vi.advanceTimersByTime(ms);
    fire(w, "pointermove", 100 + dy);
    fire(w, "pointerup", 100 + dy);
    await handle(w).trigger("click");
    await flushPromises();
  }
  const mountAt = async (start: number) => {
    GET.mockResolvedValue({ data: null });
    const wrapper = mount(WelcomeAlertSteps, { props: { ...PROPS, start }, attachTo: document.body });
    await flushPromises();
    return wrapper;
  };

  it("étape 1 : la poignée garde sa place, sans bouton", async () => {
    const wrapper = await mountAt(1);
    expect(wrapper.find("[data-test=welcome-alert-handle]").exists()).toBe(false);
    const off = wrapper.get(".wp-handle-off");
    expect(off.element.tagName).toBe("SPAN");
    expect(off.attributes("aria-hidden")).toBe("true");
  });

  it("un bouton nommé « Revenir à l’étape précédente »", async () => {
    const wrapper = await mountAt(2);
    expect(handle(wrapper).element.tagName).toBe("BUTTON");
    expect(handle(wrapper).attributes("aria-label")).toBe("Revenir à l’étape précédente");
  });

  it("glissée lente de 79 px : la carte revient en place", async () => {
    const wrapper = await mountAt(3);
    await swipe(wrapper, 79, 1000);
    expect(count(wrapper)).toBe("3 sur 3");
    expect(wrapper.get("[data-test=welcome-alert-sheet]").attributes("style")).toBeUndefined();
  });

  it("glissée de 80 px : l’étape précédente, focus au titre et annonce", async () => {
    const wrapper = await mountAt(3);
    await swipe(wrapper, 80, 1000);
    expect(count(wrapper)).toBe("2 sur 3");
    expect(document.activeElement?.id).toBe("wp-title");
    expect(wrapper.get("[data-test=welcome-alert-live]").text()).toBe("Étape 2 sur 3");
    expect(wrapper.emitted("reached")?.at(-1)).toEqual([2]);
  });

  it("geste rapide, même court : l’étape précédente", async () => {
    const wrapper = await mountAt(2);
    await swipe(wrapper, 40, 30);
    expect(count(wrapper)).toBe("1 sur 3");
  });

  it("au clavier (ou toucher simple), le bouton ramène à l’étape précédente", async () => {
    const wrapper = await mountAt(3);
    await handle(wrapper).trigger("click");
    await flushPromises();
    expect(count(wrapper)).toBe("2 sur 3");
  });
});

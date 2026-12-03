// « Justificatifs déjà remis à l'ORP » (récapitulatif du 11 novembre, PR 29 ; maquettes Orp et BilanOrdinateur).
import { flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import OrpProofCard from "./OrpProofCard.vue";
import { handedMonth } from "./OrpSheet.vue";


const GET = vi.fn();
const PUT = vi.fn();
const DELETE = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), PUT: (...a: unknown[]) => PUT(...a), DELETE: (...a: unknown[]) => DELETE(...a), POST: (...a: unknown[]) => POST(...a) },
}));
const printSheet = vi.fn();
vi.mock("../composables/usePrint", () => ({ printSheet: (...a: unknown[]) => printSheet(...a) }));

const october = {
  month: "2026-10",
  state: "a_remettre",
  due_date: "2026-11-05",
  count: 11,
  target: 13,
  rows: [],
  holder: { name: "Kevin", address: null },
  searches: [],
  changed_after_submit: false,
  submitted_at: null,
};
let month: Record<string, unknown> = october;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-10T10:00:00"));
  month = october;
  GET.mockImplementation(() => Promise.resolve({ data: month }));
  PUT.mockImplementation(() => {
    month = { ...october, state: "remis", submitted_at: "2026-11-10T09:00:00Z" };
    return Promise.resolve({});
  });
  DELETE.mockImplementation(() => {
    month = october;
    return Promise.resolve({});
  });
  POST.mockResolvedValue({});
});
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

async function mountCard(wide = false, review = false) {
  const wrapper = mount(OrpProofCard, { props: { wide, review }, global: { stubs: { RouterLink: RouterLinkStub } } });
  await flushPromises();
  return wrapper;
}

describe("OrpProofCard", () => {
  // Kevin, 30.11.2026 : le Bilan › ORP donne le mois déjà chargé ; la carte s'affiche avec la page, sans la décaler.
  it("mois donné par la page : affiché tout de suite, sans second appel", async () => {
    const wrapper = mount(OrpProofCard, { props: { wide: true, month: october as never }, global: { stubs: { RouterLink: true } } });
    expect(wrapper.text()).toContain("11 recherches");
    await flushPromises();
    expect(GET).not.toHaveBeenCalled();
  });
  it("demande le mois précédent et dit ce qui reste à remettre, échéance passée", async () => {
    const wrapper = await mountCard(true);
    expect(GET).toHaveBeenCalledWith("/api/orp", { params: { query: { month: "2026-10" } } });
    expect(wrapper.get("[data-test=orp-proof]").attributes("role")).toBe("status");
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("Justificatifs d’octobre à remettre");
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("11 recherches · échéance passée le 5 novembre");
    // Remise en pile (décision 2026-12-02-1215, point 5) : « Exporter le PDF » devient « Remettre octobre ».
    expect(wrapper.get("[data-test=orp-proof-handover]").text()).toBe("Remettre octobre");
    expect(wrapper.get("[data-test=orp-proof-mark]").text()).toBe("Déjà remis");
  });

  it("ordinateur : « Remettre octobre » ouvre le volet en pile ; la remise faite, il se ferme sur le bandeau et son compte à rebours", async () => {
    const wrapper = await mountCard(true);
    await wrapper.get("[data-test=orp-proof-handover]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    const sheet = () => wrapper.get("[data-test=orp-remise-sheet]");
    expect(sheet().find(".sheet-title").text()).toBe("Remettre octobre");
    expect(sheet().find("[data-test=remise-handle]").exists()).toBe(false);
    expect(sheet().get("[data-test=remise-count]").text()).toBe("1 sur 3");
    expect(sheet().get("[data-test=remise-primary-1]").text()).toBe("Exporter (PDF)");
    await sheet().get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    expect(printSheet).toHaveBeenCalled();
    expect(sheet().get("[data-test=remise-count]").text()).toBe("2 sur 3");
    await sheet().get("[data-test=remise-primary-2]").trigger("click");
    await flushPromises();
    expect(sheet().get("[data-test=remise-date]").text()).toContain("Envoyé le 10 novembre");
    expect(PUT).not.toHaveBeenCalled();
    await sheet().get("[data-test=remise-primary-3]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" }, query: { sent_on: "2026-11-10" } } });
    expect(wrapper.get("[data-test=orp-proof]").classes()).toContain("banner");
    expect(wrapper.get("[data-test=orp-proof-undo]").text()).toBe("Annuler · 10 s");
  });

  it("ordinateur : fermer le volet avant l’étape 3 n’enregistre rien ; le rouvrir repart de l’étape 1", async () => {
    const wrapper = await mountCard(true);
    await wrapper.get("[data-test=orp-proof-handover]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    await wrapper.get("[data-test=remise-primary-1]").trigger("click");
    await flushPromises();
    await wrapper.get("[data-test=orp-remise-sheet] [data-test=sheet-close]").trigger("click");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    await wrapper.get("[data-test=orp-proof-handover]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(wrapper.get("[data-test=remise-count]").text()).toBe("1 sur 3");
  });

  it("avant l’échéance : « échéance le 5 novembre »", async () => {
    vi.setSystemTime(new Date("2026-11-03T10:00:00"));
    const wrapper = await mountCard(true);
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("11 recherches · échéance le 5 novembre");
  });

  it("« Déjà remis » enregistre tout de suite ; le bandeau « octobre est remis ! » et « Annuler · 10 s » reviennent en arrière", async () => {
    const wrapper = await mountCard(true);
    await wrapper.get("[data-test=orp-proof-mark]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    const card = wrapper.get("[data-test=orp-proof]");
    expect(card.classes()).toContain("banner");
    expect(card.attributes("role")).toBeUndefined();
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("octobre est remis\u00a0!");
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("Le 10 novembre · 11 recherches");
    expect(wrapper.get("[data-test=orp-proof-art]").attributes("alt")).toBe("");
    expect(wrapper.get("[data-test=orp-proof-undo]").text()).toBe("Annuler · 10 s");
    expect(wrapper.get("[data-test=orp-proof-drain]").attributes("aria-hidden")).toBe("true");
    // Une seule annonce, à l'apparition (partie F, point 4).
    expect(wrapper.get("[data-test=orp-proof-announce]").attributes("role")).toBe("status");
    expect(wrapper.get("[data-test=orp-proof-announce]").text()).toBe("Octobre remis. Annuler disponible 10 secondes.");
    expect(wrapper.find("[data-test=orp-proof-mark]").exists()).toBe(false);
    expect(wrapper.emitted("changed")).toBeUndefined();
    await wrapper.get("[data-test=orp-proof-undo]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("Justificatifs d’octobre à remettre");
    expect(wrapper.get("[data-test=orp-proof-announce]").text()).toBe("");
    expect(wrapper.emitted("changed")).toHaveLength(1);
  });

  it("le décompte va de 10 à 1, se met en pause au survol et au focus, puis le mois part dans « Mois précédents »", async () => {
    const wrapper = await mountCard();
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval", "setTimeout"] });
    vi.setSystemTime(new Date("2026-11-10T10:00:00"));
    await wrapper.get("[data-test=orp-proof-check]").trigger("click");
    await flushPromises();
    const undo = () => wrapper.get("[data-test=orp-proof-undo]").text();
    expect(undo()).toBe("Annuler · 10 s");
    vi.advanceTimersByTime(3000);
    await flushPromises();
    expect(undo()).toBe("Annuler · 7 s");
    await wrapper.get("[data-test=orp-proof]").trigger("mouseenter");
    expect(wrapper.get("[data-test=orp-proof-drain]").classes()).toContain("paused");
    vi.advanceTimersByTime(5000);
    await flushPromises();
    expect(undo()).toBe("Annuler · 7 s");
    await wrapper.get("[data-test=orp-proof]").trigger("mouseleave");
    await wrapper.get("[data-test=orp-proof]").trigger("focusin");
    vi.advanceTimersByTime(5000);
    await flushPromises();
    expect(undo()).toBe("Annuler · 7 s");
    await wrapper.get("[data-test=orp-proof]").trigger("focusout");
    vi.advanceTimersByTime(6000);
    await flushPromises();
    expect(undo()).toBe("Annuler · 1 s");
    vi.advanceTimersByTime(1000);
    await flushPromises();
    expect(wrapper.get("[data-test=orp-proof]").classes()).toContain("folding");
    vi.advanceTimersByTime(250);
    await flushPromises();
    expect(wrapper.find("[data-test=orp-proof]").exists()).toBe(false);
    expect(wrapper.emitted("changed")).toHaveLength(1);
    expect(DELETE).not.toHaveBeenCalled();
  });

  it("un mois remis ne revient pas en tête ; regardé depuis « Mois précédents », il garde « Annuler la remise »", async () => {
    month = { ...october, state: "remis", submitted_at: "2026-11-10T09:00:00Z" };
    expect((await mountCard(true)).find("[data-test=orp-proof]").exists()).toBe(false);
    expect((await mountCard()).find("[data-test=orp-proof]").exists()).toBe(false);
    const wide = await mountCard(true, true);
    expect(wide.get("[data-test=orp-proof]").classes()).not.toContain("banner");
    expect(wide.get("[data-test=orp-proof-title]").text()).toBe("Octobre remis à l’ORP");
    expect(wide.get("[data-test=orp-proof-undo]").text()).toBe("Annuler la remise");
    const phone = await mountCard(false, true);
    expect(phone.get("[data-test=orp-proof-line]").text()).toBe("Remis le 10 novembre");
    await phone.get("[data-test=orp-proof-undo]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    expect(phone.emitted("changed")).toHaveLength(1);
  });

  it("téléphone, mois ancien pas encore remis (#3, OrpMoisAncien) : l’encart orange, puis le compte à rebours", async () => {
    const wrapper = await mountCard(false, true);
    const card = wrapper.get("[data-test=orp-proof]");
    expect(card.classes()).toContain("orp-late");
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("Pas encore remis à l’ORP");
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("Trois étapes : exporter, envoyer, confirmer.");
    // Remise en pile (décision 2026-12-02-1215) : « Remettre octobre » ouvre l’écran poussé.
    expect(wrapper.get("[data-test=orp-proof-handover]").text()).toBe("Remettre octobre");
    expect(wrapper.getComponent(RouterLinkStub).props("to")).toBe("/bilan/remettre/2026-10");
    await wrapper.get("[data-test=orp-proof-mark]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    expect(wrapper.get("[data-test=orp-proof]").classes()).toContain("banner");
    expect(wrapper.get("[data-test=orp-proof-undo]").text()).toBe("Annuler · 10 s");
    expect(wrapper.emitted("changed")).toBeUndefined();
  });

  it("retour de l’écran « Remettre octobre » : le bandeau OrpRemisV2 et son compte à rebours, une seule fois", async () => {
    month = { ...october, state: "remis", submitted_at: "2026-11-03T12:00:00Z" };
    handedMonth.value = "2026-10";
    const wrapper = await mountCard(false, true);
    expect(wrapper.get("[data-test=orp-proof]").classes()).toContain("banner");
    expect(wrapper.get("[data-test=orp-proof-undo]").text()).toBe("Annuler · 10 s");
    expect(wrapper.get("[data-test=orp-proof-announce]").text()).toBe("Octobre remis. Annuler disponible 10 secondes.");
    expect(handedMonth.value).toBeNull();
    const again = await mountCard(false, true);
    expect(again.get("[data-test=orp-proof]").classes()).not.toContain("banner");
  });

  it("téléphone (§58 du 17.11) : une tâche à cocher dans la section « En retard », jamais barrée", async () => {
    const wrapper = await mountCard();
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("En retard1");
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("En retard depuis le 5 novembre");
    const check = wrapper.get("[data-test=orp-proof-check]");
    expect(check.attributes("role")).toBe("checkbox");
    expect(check.attributes("aria-checked")).toBe("false");
    expect(check.attributes("aria-label")).toBe("Marquer les justificatifs d’octobre comme remis");
    await check.trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/orp/{month}/submission", { params: { path: { month: "2026-10" } } });
    // Planche OrpRemisV2 : le bandeau remplace la tâche.
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("octobre est remis\u00a0!");
    expect(wrapper.get("[data-test=orp-proof]").classes()).not.toContain("wide");
    expect(wrapper.find("[data-test=orp-proof-check]").exists()).toBe(false);
    expect(wrapper.find("s, del").exists()).toBe(false);
    await wrapper.get("[data-test=orp-proof-undo]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledTimes(1);
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("En retard1");
  });

  it("téléphone, avant l’échéance : « À remettre » et « À remettre avant le 5 novembre »", async () => {
    vi.setSystemTime(new Date("2026-11-03T10:00:00"));
    const wrapper = await mountCard();
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("À remettre1");
    expect(wrapper.get("[data-test=orp-proof-line]").text()).toBe("À remettre avant le 5 novembre");
  });

  it("« Exporter le PDF » imprime la feuille du mois précédent", async () => {
    const wrapper = await mountCard();
    await wrapper.get("[data-test=orp-proof-export]").trigger("click");
    await flushPromises();
    expect(printSheet).toHaveBeenCalledTimes(1);
    expect(printSheet.mock.calls[0]![1]).toMatchObject({ title: "Justificatifs ORP - 2026-10" });
    expect(POST).toHaveBeenCalledWith("/api/orp/{month}/exported", { params: { path: { month: "2026-10" } } });
  });

  it("l’enregistrement échoue : rien ne change et la carte le dit", async () => {
    PUT.mockResolvedValueOnce({ error: { detail: "non" } });
    const wrapper = await mountCard(true);
    await wrapper.get("[data-test=orp-proof-mark]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[role=alert]").text()).toBe("Rien n’a été enregistré. Réessaie.");
    expect(wrapper.get("[data-test=orp-proof-title]").text()).toBe("Justificatifs d’octobre à remettre");
  });

  it("aucune recherche le mois précédent : pas de carte", async () => {
    month = { ...october, count: 0 };
    const wrapper = await mountCard();
    expect(wrapper.find("[data-test=orp-proof]").exists()).toBe(false);
  });
});

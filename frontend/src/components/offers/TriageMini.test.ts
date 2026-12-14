// L'éventail en petit d'Aujourd'hui sur ordinateur (§20 du 15 novembre) : on trie sur place.
import { flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reactive } from "vue";

import type { Offer } from "../../api/client";
import { useUndo } from "../../composables/useUndo";
import TriageMini from "./TriageMini.vue";

const PATCH = vi.fn();
vi.mock("../../api/client", () => ({ api: { PATCH: (...a: unknown[]) => PATCH(...a) } }));

const offer = (id: number, title: string, score: number): Offer =>
  ({ id, title, company: "Acme SA", location: "Lausanne", score, description: "Vous exploitez nos clusters Kubernetes au quotidien.", snippet: null, passages: ["clusters Kubernetes"], has_logo: false, strengths: [{ text: "Kubernetes · Terraform" }], gaps: [{ text: "Anglais ? à vérifier" }] }) as unknown as Offer;

beforeEach(() => PATCH.mockResolvedValue({ response: { ok: true } }));
afterEach(async () => {
  await useUndo().flush();
  vi.resetAllMocks();
});

const mini = () =>
  mount(TriageMini, { props: { offers: [offer(1, "DevOps", 90), offer(2, "SRE", 80)] }, global: { stubs: { RouterLink: RouterLinkStub } }, attachTo: document.body });

describe("L’éventail en petit d’Aujourd’hui (§20)", () => {
  it("« {n} offres à trier », le compteur, l’éventail : un groupe nommé, une carte par offre, sans pastilles", () => {
    const view = mini();
    expect(view.find("h2").text()).toBe("2 offres à trier");
    expect(view.find("[data-test=triage-mini-count]").text()).toBe("1 sur 2");
    const group = view.find("[data-test=triage-mini-group]");
    expect(group.attributes("role")).toBe("group");
    expect(group.attributes("aria-label")).toBe("2 offres à trier, la première : DevOps chez Acme SA");
    const cards = view.findAll("[data-test=fan-card]");
    const [best] = cards;
    expect(cards.map((c) => c.find("b").text())).toEqual(["DevOps", "SRE"]);
    expect(best?.text()).toContain("Acme SA · Lausanne");
    expect(best?.text()).toContain("Kubernetes · Terraform");
    expect(best?.text()).toContain("Anglais ? à vérifier");
    // Deux offres : −4° et +4° (§12) ; la meilleure en bleu.
    expect(cards.map((c) => (c.element as HTMLElement).style.getPropertyValue("--r"))).toEqual(["4deg", "-4deg"]);
    expect(best?.classes()).toContain("fan-blue");
    expect(view.find(".fan-mini").exists()).toBe(true);
    view.unmount();
  });

  it("« Écarter » et « Garder » sont de vrais boutons ; on trie sur place, « Annuler » remet l’offre, la fin se dit", async () => {
    const view = mini();
    const keep = view.find("[data-test=triage-mini-keep]");
    const dismiss = view.find("[data-test=triage-mini-dismiss]");
    expect([keep.element.tagName, keep.text(), dismiss.element.tagName, dismiss.text()]).toEqual(["BUTTON", "Garder", "BUTTON", "Écarter"]);
    await keep.trigger("click");
    await flushPromises();
    expect(view.find("[data-test=triage-mini-count]").text()).toBe("2 sur 2");
    expect(document.activeElement).toBe(view.find("[data-test=triage-mini-group]").element);
    expect(view.find("[data-test=triage-mini-group]").attributes("aria-label")).toBe("1 offre à trier, la première : SRE chez Acme SA");
    expect(view.findAll("[data-test=fan-card]")).toHaveLength(1);
    expect(useUndo().pending.value?.message).toBe("Offre gardée dans tes candidatures");
    // Rien n'est parti au serveur ; « Annuler » remet l'offre à l'écran.
    expect(PATCH).not.toHaveBeenCalled();
    await useUndo().undo();
    await flushPromises();
    expect(view.find("[data-test=fan-card] b").text()).toBe("DevOps");
    await view.find("[data-test=triage-mini-keep]").trigger("click");
    await view.find("[data-test=triage-mini-dismiss]").trigger("click");
    await flushPromises();
    // La dernière offre triée : le bloc de fin, et le parent le sait.
    expect(view.find("[data-test=triage-mini-done]").text()).toContain("Tri terminé · À demain");
    expect(view.emitted("done")).toHaveLength(1);
    await useUndo().flush();
    const sent = PATCH.mock.calls.map((c) => [(c[1] as { params: { path: { offer_id: number } } }).params.path.offer_id, (c[1] as { body: { status: string } }).body.status]);
    expect(sent).toEqual([[1, "later"], [2, "ignored"]]);
    view.unmount();
  });

  it("« Annuler » sur la dernière offre : le tri reprend", async () => {
    const view = mount(TriageMini, { props: { offers: [offer(1, "DevOps", 90)] }, global: { stubs: { RouterLink: RouterLinkStub } } });
    await view.find("[data-test=triage-mini-dismiss]").trigger("click");
    await flushPromises();
    expect(view.emitted("done")).toHaveLength(1);
    await useUndo().undo();
    await flushPromises();
    expect(view.emitted("resumed")).toHaveLength(1);
    expect(view.find("[data-test=fan-card] b").text()).toBe("DevOps");
    expect(PATCH).not.toHaveBeenCalled();
  });

  it("la liste du jour reprend où elle en est : une offre déjà triée (rechargement, ou sur le téléphone) n'est plus proposée", () => {
    const sorted = { ...offer(1, "DevOps", 90), status: "later" } as Offer;
    const view = mount(TriageMini, { props: { offers: [sorted, offer(2, "SRE", 80), offer(3, "Cloud", 75)] }, global: { stubs: { RouterLink: RouterLinkStub } } });
    expect(view.find("h2").text()).toBe("3 offres à trier");
    expect(view.find("[data-test=triage-mini-count]").text()).toBe("2 sur 3");
    expect(view.findAll("[data-test=fan-card]").map((c) => c.find("b").text())).toEqual(["SRE", "Cloud"]);
    view.unmount();
  });

  it("un éventail recréé (fenêtre réduite puis agrandie) garde les choix déjà faits, sans proposer d'autres offres", async () => {
    const offers = reactive([offer(1, "DevOps", 90), offer(2, "SRE", 80)]) as Offer[];
    const first = mount(TriageMini, { props: { offers }, global: { stubs: { RouterLink: RouterLinkStub } } });
    await first.find("[data-test=triage-mini-keep]").trigger("click");
    first.unmount();
    const again = mount(TriageMini, { props: { offers }, global: { stubs: { RouterLink: RouterLinkStub } } });
    expect(again.find("[data-test=triage-mini-count]").text()).toBe("2 sur 2");
    expect(again.find("[data-test=fan-card] b").text()).toBe("SRE");
    again.unmount();
  });
});

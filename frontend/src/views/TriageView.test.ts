// Trier les offres (lot du 11 novembre au soir, PR 45) : une offre à la fois, « Écarter » et « Garder », la fin du tri.
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { useUndo } from "../composables/useUndo";
import TriageView from "./TriageView.vue";

const GET = vi.fn();
const PATCH = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), PATCH: (...a: unknown[]) => PATCH(...a) },
}));

const mounted: VueWrapper[] = [];
beforeEach(() => {
  localStorage.clear();
  PATCH.mockResolvedValue({ response: { ok: true } });
});
afterEach(async () => {
  await useUndo().flush();
  mounted.splice(0).forEach((w) => w.unmount());
  vi.resetAllMocks();
});

const offer = (id: number, title: string, score: number, more: Record<string, unknown> = {}) => ({
  id,
  title,
  company: "Acme SA",
  location: "Lausanne",
  score,
  employment_type: "CDI",
  rate_min: 80,
  rate_max: 100,
  description: "Vous exploitez nos clusters Kubernetes au quotidien.",
  snippet: null,
  passages: ["clusters Kubernetes"],
  strengths: [{ text: "Kubernetes : 40 services en production.", chunk_ids: [1] }, { text: "Terraform : Azure et AWS.", chunk_ids: [2] }, { text: "CI/CD : GitLab.", chunk_ids: [3] }],
  gaps: [{ text: "Allemand : demandé, à vérifier.", chunk_ids: [] }],
  keywords_asks: [],
  links: [],
  ...more,
});
// Un mois déjà atteint : jamais en retard, la dose reste à 3 quel que soit le jour où le test tourne.
const TODAY = { month_count: 10, month_target: 10, month: "2026-10", rhythm: { research_today: true } };

function mockApi(offers: unknown[], today: Record<string, unknown> = TODAY): void {
  GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/today" ? today : { items: offers, offers: offers.slice(0, 3) } }));
}

async function mountTriage() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/aujourdhui", name: "today", component: { template: "<div />" } },
      { path: "/candidatures/trier", name: "triage", component: TriageView },
      { path: "/candidatures/offres/:id/preparer", name: "preparation", component: { template: "<div />" } },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push("/candidatures/trier");
  // Dans un RouterView : la page envoie le dernier choix avant de laisser partir (onBeforeRouteLeave).
  const wrapper = mount({ template: "<RouterView />" }, { global: { plugins: [router] }, attachTo: document.body });
  mounted.push(wrapper);
  await flushPromises();
  return { wrapper, router };
}

// Le téléphone : la carte d'une offre (planche TrierOffresV2).
function asPhone(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("820px"), addEventListener() {}, removeEventListener() {} }));
}

describe("Trier les offres, téléphone (PR 45)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("le titre, une offre à la fois dans une région nommée, le compteur une seule fois", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75), offer(4, "Data", 70)]);
    const { wrapper } = await mountTriage();
    expect(wrapper.find("h1").text()).toBe("Trier les offres");
    // La liste du jour fixée par le serveur (3 offres au plus, 9.12), comme Aujourd'hui.
    expect(wrapper.find("[data-test=triage-count]").text()).toBe("3 offres pour toi");
    const region = wrapper.find("[data-test=triage-offer]");
    expect(region.attributes("aria-label")).toBe("Offre 1 sur 3");
    expect(wrapper.findAll("[data-test=triage-offer]")).toHaveLength(1);
    expect(wrapper.text().match(/1 sur 3/g)).toHaveLength(1);
    // L'ordre de lecture : titre, entreprise et lieu, note, étiquettes, extrait, points.
    const text = region.text();
    const order = ["DevOps", "Acme SA", "Très proche", "CDI", "clusters Kubernetes", "Kubernetes : 40 services"].map((t) => text.indexOf(t));
    expect(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1]!))).toBe(true);
    expect(wrapper.find("[data-test=triage-tags]").text()).toContain("80–100 %");
    // L'onglet « Offre 1 sur 3 » sur la carte, les onglets 2 et 3 sur la pile (planche TrierOffresV2) ; ni signet, ni
    // points de position (Kevin 3.12) ; pas de touches dessinées sur téléphone.
    expect(wrapper.find("[data-test=triage-position]").text()).toBe("Offre 1 sur 3");
    expect(wrapper.findAll(".tri-tab-near, .tri-tab-far").map((t) => t.text())).toEqual(["2", "3"]);
    expect(wrapper.find(".signet-mark").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-counter]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-keys]").exists()).toBe(false);
  });

  it("l’extrait surligne les passages retrouvés, avec sa légende en texte ; trois points au plus, un seul à vérifier", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90)]);
    const { wrapper } = await mountTriage();
    const marks = wrapper.findAll("[data-test=triage-excerpt] mark");
    expect(marks.map((m) => m.text())).toEqual(["clusters Kubernetes"]);
    expect(wrapper.find("[data-test=triage-legend]").text()).toBe("1 point retrouvé");
    const points = wrapper.findAll("[data-test=triage-points] li");
    expect(points).toHaveLength(3);
    expect(points[2]!.text()).toContain("À vérifier : Allemand");
    // Plus de « Lire toute l’annonce » (Kevin 3.12) : « Voir l’offre complète » mène à l'offre.
    expect(wrapper.find("[data-test=triage-read]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-full]").attributes("href")).toBe("/candidatures/offres?offre=1");
  });

  it("sans passage retrouvé : ni surlignage ni légende, le début de l’annonce et « Voir l’offre complète »", async () => {
    asPhone();
    const long = "Notre entreprise familiale grandit chaque année depuis cinquante ans. ".repeat(12);
    mockApi([offer(7, "DevOps", 90, { passages: [], description: long })]);
    const { wrapper } = await mountTriage();
    expect(wrapper.find("[data-test=triage-excerpt] mark").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-legend]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-excerpt]").text()).toContain("Notre entreprise familiale");
    expect(wrapper.find("[data-test=triage-full]").attributes("href")).toBe("/candidatures/offres?offre=7");
  });

  it("après un choix, le focus va au titre de l’offre suivante", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const { wrapper } = await mountTriage();
    await wrapper.find("[data-test=triage-keep]").trigger("click");
    await flushPromises();
    expect(document.activeElement).toBe(wrapper.find("[data-test=triage-title]").element);
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("SRE");
  });

  it("le rond glissé à droite affiche « Lâche pour garder » et garde l’offre ; lâché avant, rien ne change", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75)]);
    const { wrapper } = await mountTriage();
    const knob = () => wrapper.find("[data-test=triage-knob]");
    // jsdom n'a pas PointerEvent : un MouseEvent du même nom porte clientX.
    const slide = async (type: string, clientX = 0) => {
      knob().element.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
      await flushPromises();
    };
    // Lâché à mi-course : retour au milieu, la même offre.
    await slide("pointerdown", 200);
    await slide("pointermove", 240);
    expect(wrapper.find(".tri-fill").exists()).toBe(false);
    await slide("pointerup");
    await flushPromises();
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("DevOps");
    // Glissé au bout : « Lâche pour garder », puis l'offre suivante et « Annuler ».
    await slide("pointerdown", 200);
    await slide("pointermove", 320);
    expect(wrapper.find(".tri-fill").text()).toBe("Lâche pour garder");
    await slide("pointerup");
    await flushPromises();
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("SRE");
    expect(wrapper.find("[data-test=triage-position]").text()).toBe("Offre 2 sur 3");
    // À gauche : « Lâche pour écarter ».
    await slide("pointerdown", 200);
    await slide("pointermove", 80);
    expect(wrapper.find(".tri-fill").text()).toBe("Lâche pour écarter");
    // Les deux boutons restent dans le groupe nommé (aucun geste n'est nécessaire).
    const group = wrapper.find(".tri-slider");
    expect(group.attributes("role")).toBe("group");
    expect(group.find("[data-test=triage-dismiss]").exists()).toBe(true);
    expect(group.find("[data-test=triage-keep]").exists()).toBe(true);
    expect(knob().attributes("aria-hidden")).toBe("true");
  });
});

describe("Trier les offres, ordinateur : l’éventail (§12)", () => {
  it("3 cartes dans un groupe nommé, la meilleure devant ; le titre manuscrit sous l’éventail ; le compteur", async () => {
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75), offer(4, "Data", 70)]);
    const { wrapper } = await mountTriage();
    expect(wrapper.find("h1").text()).toBe("Trier les offres");
    const group = wrapper.find("[data-test=triage-offer]");
    expect([group.attributes("role"), group.attributes("aria-label")]).toEqual(["group", "Offre 1 sur 3"]);
    const cards = group.findAll("[data-test=fan-card]");
    expect(cards.map((c) => c.find("b").text())).toEqual(["DevOps", "SRE", "Cloud"]);
    expect(cards.map((c) => (c.element as HTMLElement).style.getPropertyValue("--r"))).toEqual(["0deg", "-7deg", "7deg"]);
    expect(cards[0]!.classes()).toEqual(expect.arrayContaining(["fan-front", "fan-blue"]));
    // Les pastilles en capitales (contrat, taux, mot de la note) ; pas de phrase d'explication sous le titre.
    expect(cards[0]!.find("[data-test=fan-tags]").text()).toContain("80–100 %");
    expect(wrapper.find("[data-test=triage-count]").text()).toBe("3 offres pour toi");
    expect(wrapper.find("[data-test=triage-counter]").text()).toBe("1 sur 3 · 0 gardée");
    expect(wrapper.text()).not.toContain("Tourne les pages");
  });

  it("chaque carte est un bouton qui la retourne : extrait surligné, verdicts, « Voir l’annonce complète » hors du bouton", async () => {
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const { wrapper } = await mountTriage();
    const flip = wrapper.find("[data-test=fan-flip]");
    expect(flip.element.tagName).toBe("BUTTON");
    expect(flip.attributes("aria-pressed")).toBe("false");
    // Le nom du bouton : poste, entreprise, les notes entières, puis l'action.
    expect(flip.attributes("aria-label")).toBe(
      "DevOps, Acme SA. Kubernetes : 40 services en production. Terraform : Azure et AWS. Allemand : demandé, à vérifier. Retourner pour voir l’extrait",
    );
    await flip.trigger("click");
    expect(wrapper.find("[data-test=fan-flip]").attributes("aria-pressed")).toBe("true");
    const back = wrapper.find("[data-test=fan-back]");
    expect(back.findAll("mark").map((m) => m.text())).toEqual(["clusters Kubernetes"]);
    expect(back.findAll(".fan-verdicts li")).toHaveLength(3);
    const read = back.find("[data-test=fan-read]");
    expect(read.attributes("href")).toBe("/candidatures/offres?offre=1");
    expect(read.find("svg").attributes("aria-hidden")).toBe("true");
    expect(read.text()).toBe("Voir l’annonce complète");
    // Le lien n'est pas dans le bouton : Entrée sur le lien l'ouvre sans retourner la carte.
    expect(read.element.closest("button")).toBeNull();
    await wrapper.find("[data-test=fan-flip]").trigger("click");
    expect(wrapper.find("[data-test=fan-back]").exists()).toBe(false);
  });

  it("« Garder » : badge « Gardée » sur la carte, « Encore 1 à trier », le toast et « Annuler » ; le focus va au groupe", async () => {
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const { wrapper } = await mountTriage();
    const keep = wrapper.find("[data-test=triage-keep]");
    const dismiss = wrapper.find("[data-test=triage-dismiss]");
    expect([keep.element.tagName, keep.text(), keep.attributes("aria-keyshortcuts")]).toEqual(["BUTTON", "Garder", "ArrowRight"]);
    expect([dismiss.element.tagName, dismiss.text(), dismiss.attributes("aria-keyshortcuts")]).toEqual(["BUTTON", "Écarter", "ArrowLeft"]);
    // Les raccourcis se découvrent sur les boutons (Kevin, 15.11) : plus de ligne de touches sous le compteur.
    expect([dismiss.attributes("title"), keep.attributes("title")]).toEqual(["Écarter (←)", "Garder (→)"]);
    expect(wrapper.find("[data-test=triage-keys]").exists()).toBe(false);
    await keep.trigger("click");
    await flushPromises();
    const toast = wrapper.find("[data-test=triage-toast]");
    expect(toast.attributes("role")).toBe("status");
    expect(toast.text()).toContain("Offre gardée dans tes candidatures");
    expect(toast.find(".toast-bar").attributes("aria-hidden")).toBe("true");
    const group = wrapper.find("[data-test=triage-offer]");
    expect(group.attributes("aria-label")).toBe("Offre 2 sur 2");
    expect(document.activeElement).toBe(group.element);
    // L'offre gardée reste dans l'éventail avec son badge ; la suivante passe devant.
    const cards = group.findAll("[data-test=fan-card]");
    expect(cards.map((c) => c.find("b").text())).toEqual(["DevOps", "SRE"]);
    expect(cards[0]!.find("[data-test=fan-kept]").text()).toBe("Gardée");
    expect(cards[1]!.classes()).toContain("fan-front");
    expect(wrapper.find("[data-test=triage-count]").text()).toBe("Encore 1 à trier");
    expect(wrapper.find("[data-test=triage-counter]").text()).toBe("2 sur 2 · 1 gardée");
    // Rien n'est parti au serveur ; « Annuler » remet l'offre devant, sans badge.
    expect(PATCH).not.toHaveBeenCalled();
    await wrapper.find("[data-test=undo]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=fan-kept]").exists()).toBe(false);
    expect(wrapper.find(".fan-front b").text()).toBe("DevOps");
    expect(PATCH).not.toHaveBeenCalled();
  });

  it("« Écarter » : la carte sort de l’éventail, toast « Offre écartée » avec « Annuler »", async () => {
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75)]);
    const { wrapper } = await mountTriage();
    await wrapper.find("[data-test=triage-dismiss]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=triage-toast]").text()).toContain("Offre écartée");
    expect(wrapper.find("[data-test=triage-toast] [data-test=undo]").text()).toBe("Annuler");
    const cards = wrapper.findAll("[data-test=fan-card]");
    // Deux offres : −4° et +4°.
    expect(cards.map((c) => c.find("b").text())).toEqual(["SRE", "Cloud"]);
    expect(cards.map((c) => (c.element as HTMLElement).style.getPropertyValue("--r"))).toEqual(["4deg", "-4deg"]);
    expect(wrapper.find("[data-test=triage-counter]").text()).toBe("2 sur 3 · 0 gardée");
    await wrapper.find("[data-test=undo]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=fan-card]")).toHaveLength(3);
  });

});

describe("Trier les offres : la fin (PR 45)", () => {
  it("trier 3 offres (garder, écarter, garder) : « 2 offres gardées, 1 écartée. », les deux offres, l’état « Gardée » en base", async () => {
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75)]);
    const { wrapper } = await mountTriage();
    for (const choice of ["keep", "dismiss", "keep"]) {
      await wrapper.find(`[data-test=triage-${choice}]`).trigger("click");
      await flushPromises();
    }
    const done = wrapper.find("[data-test=triage-done]");
    expect(done.find("h1").text().replace(/\s+/g, " ")).toBe("C’est trié !");
    expect(done.find("[data-test=triage-summary]").text()).toContain("2 offres gardées, 1 écartée.");
    const kept = done.findAll("[data-test=triage-kept] li");
    expect(kept.map((li) => li.find("b").text())).toEqual(["DevOps", "Cloud"]);
    expect(kept[0]!.find("a").attributes("href")).toBe("/candidatures/offres/1/preparer");
    expect(done.find("[data-test=triage-prepare-first]").attributes("href")).toBe("/candidatures/offres/1/preparer");
    expect(done.find("[data-test=triage-home]").attributes("href")).toBe("/aujourdhui");
    await useUndo().flush();
    const sent = PATCH.mock.calls.map((c) => [(c[1] as { params: { path: { offer_id: number } } }).params.path.offer_id, (c[1] as { body: { status: string } }).body.status]);
    expect(sent).toEqual([[1, "later"], [2, "ignored"], [3, "later"]]);
  });

  it("aucune offre gardée : pas de carte, la pastille des prochaines offres, un seul bouton plein", async () => {
    mockApi([offer(1, "DevOps", 90)]);
    const { wrapper } = await mountTriage();
    await wrapper.find("[data-test=triage-dismiss]").trigger("click");
    await flushPromises();
    const done = wrapper.find("[data-test=triage-done]");
    expect(done.find("[data-test=triage-next]").text()).toBe("Prochaines offres demain matin");
    expect(done.find("[data-test=triage-summary]").exists()).toBe(false);
    expect(done.find("[data-test=triage-home]").classes()).toContain("tri-done-home-alone");
    expect(done.find("[data-test=triage-kept]").exists()).toBe(false);
    expect(done.find("[data-test=triage-prepare-first]").exists()).toBe(false);
    expect(done.findAll("a")).toHaveLength(1);
  });

  it("rien à trier : un écran vide ; un jour de repos ne bloque jamais le tri (planche AujourdhuiOrdinateurV2, is_repos)", async () => {
    mockApi([]);
    const empty = (await mountTriage()).wrapper;
    const scene = empty.find("[data-test=triage-empty]");
    expect(scene.find("h2").text()).toBe("Rien à trier pour l’instant");
    expect(scene.find("[data-test=empty-pill]").text()).toBe("Offres collectées chaque jour");
    expect(scene.find("[data-test=triage-empty-jobs]").text()).toBe("Voir mes candidatures");
    expect(scene.find("[data-test=triage-empty-alerts]").attributes("href")).toBe("/candidatures/alertes");
    expect(empty.find("[data-test=triage-offer]").exists()).toBe(false);
    expect(empty.text()).not.toMatch(/Écarter|Garder/);
    mockApi([offer(1, "DevOps", 90)], { ...TODAY, rhythm: { research_today: false } });
    const rest = (await mountTriage()).wrapper;
    expect(rest.find("[data-test=triage-empty]").exists()).toBe(false);
    expect(rest.find("[data-test=triage-count]").text()).toBe("1 offre pour toi");
  });
});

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
  description: "Notre équipe grandit à Lausanne. Vous exploitez nos clusters Kubernetes au quotidien, avec Terraform. L'allemand est un atout.",
  snippet: null,
  passages: ["clusters Kubernetes"],
  strengths: [{ text: "Kubernetes : 40 services en production.", chunk_ids: [1] }, { text: "Terraform : Azure et AWS.", chunk_ids: [2] }, { text: "CI/CD : GitLab.", chunk_ids: [3] }],
  gaps: [{ text: "Allemand : demandé, à vérifier.", chunk_ids: [] }],
  keywords_asks: [{ text: "Kubernetes", covered: true }, { text: "Terraform", covered: true }, { text: "Allemand", covered: false }],
  links: [],
  ...more,
});
// Un mois déjà atteint : jamais en retard, la dose reste à 3 quel que soit le jour où le test tourne.
const TODAY = { month_count: 10, month_target: 10, month: "2026-10", rhythm: { research_today: true } };

// La liste du jour vient du serveur : 3 offres au plus (9.12), sauf `dose` (les intercalaires se testent jusqu'à 5).
function mockApi(offers: unknown[], today: Record<string, unknown> = TODAY, dose = 3): void {
  GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/today" ? today : { items: offers, offers: offers.slice(0, dose) } }));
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
    // L'ordre de la carte (planche TrierOffresV3) : entreprise et lieu, note, titre, étiquettes, « Pour toi », citation.
    const text = region.text();
    const order = ["Acme SA", "DevOps", "CDI", "Pour toi", "Kubernetes : 40 services", "clusters Kubernetes"].map((t) => text.indexOf(t));
    expect(order.every((at, i) => at >= 0 && (i === 0 || at > order[i - 1]!))).toBe(true);
    expect(wrapper.find("[data-test=triage-tags]").text()).toContain("80–100 %");
    // « 1 sur 3 » dans l'en-tête, plus d'intercalaires (Kevin 17.12) ; le mot de la note est lu avec elle ; ni signet, ni
    // points de position ; pas de touches dessinées sur téléphone.
    expect(wrapper.find(".tri-head [data-test=triage-position]").text()).toBe("1 sur 3");
    expect(wrapper.find("[data-test=triage-tab]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-note]").attributes("aria-label")).toBe("Note : 90 sur 100, très proche de ton profil");
    expect(wrapper.find(".signet-mark").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-counter]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-keys]").exists()).toBe(false);
  });

  it("la citation : la phrase qui contient le plus de compétences du profil, surlignées ; trois points sur une ligne", async () => {
    asPhone();
    const long = "Python : scripts et services en production chaque jour.";
    mockApi([offer(1, "DevOps", 90, { location: "Lausanne, VD", strengths: [{ text: long, chunk_ids: [1] }, { text: "Terraform : Azure et AWS.", chunk_ids: [2] }] })]);
    const { wrapper } = await mountTriage();
    const quote = wrapper.find("[data-test=triage-excerpt]");
    // Pas la première phrase : celle qui nomme Kubernetes et Terraform (Kevin 14.12).
    expect(quote.find("p").text()).toMatch(/^«\s+Vous exploitez nos clusters Kubernetes au quotidien, avec Terraform\.\s+»$/);
    expect(wrapper.findAll("[data-test=triage-excerpt] mark").map((m) => m.text())).toEqual(["Kubernetes", "Terraform"]);
    expect(wrapper.find("[data-test=triage-legend]").text()).toBe("2 points retrouvés");
    // Le lieu sans canton quand la ville suffit.
    expect(wrapper.find(".tri-sub").text()).toBe("Acme SA · Lausanne");
    // Une raison sur une ligne : 32 caractères au plus, « … » en dernier recours ; le texte entier reste lu.
    const points = wrapper.findAll("[data-test=triage-points] li");
    expect(points).toHaveLength(3);
    expect(points[0]!.find(".tri-point-text > [aria-hidden=true]").text()).toBe("Python : scripts et services en…");
    expect(points[0]!.find(".visually-hidden").text()).toBe(`Retrouvé : ${long}`);
    expect(points[2]!.text()).toContain("À vérifier : Allemand");
    // Plus de « Lire toute l’annonce » (Kevin 3.12) : « Voir l’offre complète » mène à l'offre.
    expect(wrapper.find("[data-test=triage-read]").exists()).toBe(false);
    expect(wrapper.find("[data-test=triage-full]").attributes("href")).toBe("/candidatures/offres?offre=1");
  });

  it("aucune phrase avec une compétence du profil : pas de citation, jamais le début de l’annonce", async () => {
    asPhone();
    mockApi([offer(7, "DevOps", 90, { keywords_asks: [{ text: "Kubernetes", covered: false }] })]);
    const { wrapper } = await mountTriage();
    expect(wrapper.find("[data-test=triage-excerpt]").exists()).toBe(false);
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

  it("la carte glissée : la vague suit la distance ; lâchée avant le seuil elle revient, après il garde ou écarte", async () => {
    asPhone();
    vi.stubGlobal("innerWidth", 390);
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75)]);
    const { wrapper } = await mountTriage();
    const card = () => wrapper.find("[data-test=triage-offer]");
    const wave = (side: string) => Number(/--wave: ([\d.]+)/.exec(wrapper.find(`[data-test=triage-wave-${side}]`).attributes("style") ?? "")?.[1]);
    // jsdom n'a pas PointerEvent : un MouseEvent du même nom porte clientX. Une pause avant le lâcher : geste lent.
    const send = async (type: string, clientX = 0) => {
      card().element.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
      await flushPromises();
    };
    const slow = async (from: number, to: number) => {
      await send("pointerdown", from);
      await send("pointermove", to);
      await new Promise((r) => setTimeout(r, 30));
      await send("pointermove", to);
    };
    // Le seuil est à 35 % de 390 px, soit 136,5 px : à 68 px, la vague est à moitié et la carte revient au lâcher.
    await slow(200, 268);
    expect(wave("keep")).toBeCloseTo(0.5, 1);
    expect(wave("dismiss")).toBe(0);
    await send("pointerup");
    expect(wave("keep")).toBe(0);
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("DevOps");
    // Au-delà du seuil vers la droite : gardée, l'offre suivante et « Annuler ».
    await slow(200, 340);
    expect(wave("keep")).toBe(1);
    await send("pointerup");
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("SRE");
    expect(wrapper.find("[data-test=triage-position]").text()).toBe("2 sur 3");
    expect(wrapper.find(".tri-deck").classes()).toContain("fly-keep");
    // Vers la gauche : écartée, la carte sort à gauche.
    await slow(300, 100);
    expect(wave("dismiss")).toBe(1);
    await send("pointerup");
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("Cloud");
    expect(wrapper.find(".tri-deck").classes()).toContain("fly-dismiss");
    // Les deux boutons restent dans le groupe nommé (aucun geste n'est nécessaire) ; les vagues ne sont pas lues.
    const group = wrapper.find(".tri-actions");
    expect([group.attributes("role"), group.attributes("aria-label")]).toEqual(["group", "Trier cette offre"]);
    expect(group.find("[data-test=triage-dismiss]").text()).toBe("Écarter");
    expect(group.find("[data-test=triage-keep]").text()).toBe("Garder");
    expect(wrapper.find("[data-test=triage-wave-keep]").attributes("aria-hidden")).toBe("true");
  });

  it("un geste rapide suffit ; un appui sur « Voir l’offre complète » ne glisse pas la carte", async () => {
    asPhone();
    vi.stubGlobal("innerWidth", 390);
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const { wrapper } = await mountTriage();
    const card = wrapper.find("[data-test=triage-offer]").element;
    card.dispatchEvent(new MouseEvent("pointerdown", { clientX: 200, bubbles: true }));
    await new Promise((r) => setTimeout(r, 20));
    card.dispatchEvent(new MouseEvent("pointermove", { clientX: 170, bubbles: true }));
    await new Promise((r) => setTimeout(r, 10));
    card.dispatchEvent(new MouseEvent("pointermove", { clientX: 150, bubbles: true }));
    card.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await flushPromises();
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("SRE");
    const link = wrapper.find("[data-test=triage-full]").element;
    link.dispatchEvent(new MouseEvent("pointerdown", { clientX: 100, bubbles: true }));
    link.dispatchEvent(new MouseEvent("pointermove", { clientX: 300, bubbles: true }));
    link.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
    await flushPromises();
    expect(wrapper.find("[data-test=triage-title]").text()).toBe("SRE");
  });

  it("l’invitation au geste : une fois par jour, jusqu’au premier choix", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const first = (await mountTriage()).wrapper;
    expect(first.findAll("[data-test=triage-hint]")).toHaveLength(2);
    expect(first.find("[data-test=triage-offer]").classes()).toContain("is-nudging");
    await first.find("[data-test=triage-dismiss]").trigger("click");
    await flushPromises();
    expect(first.find("[data-test=triage-hint]").exists()).toBe(false);
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80)]);
    const again = (await mountTriage()).wrapper;
    expect(again.find("[data-test=triage-hint]").exists()).toBe(false);
  });

  it("le paquet : une carte derrière par offre encore à trier, deux au plus", async () => {
    asPhone();
    mockApi([offer(1, "DevOps", 90), offer(2, "SRE", 80), offer(3, "Cloud", 75)]);
    const { wrapper } = await mountTriage();
    const behind = () => wrapper.findAll(".tri-behind").length;
    expect(behind()).toBe(2);
    await wrapper.find("[data-test=triage-keep]").trigger("click");
    await flushPromises();
    expect(behind()).toBe(1);
    await wrapper.find("[data-test=triage-keep]").trigger("click");
    await flushPromises();
    expect(behind()).toBe(0);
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

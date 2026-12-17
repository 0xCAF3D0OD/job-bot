import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import TrainingsView from "./TrainingsView.vue";

const GET = vi.fn();
const POST = vi.fn();
const PUT = vi.fn();
const DELETE = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    POST: (...a: unknown[]) => POST(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
  },
}));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const training = (id: number, extra: Record<string, unknown> = {}) => ({
  id,
  title: "Certified Kubernetes Administrator (CKA)",
  provider: "The Linux Foundation / CNCF",
  kind: "certification",
  format: "exam_online",
  language: "en",
  price: "paid",
  duration: null,
  level: "intermediate",
  url: `https://training.example/${id}`,
  tags: ["Kubernetes", "CKA"],
  description: "Certification de référence.",
  prep: "KodeKloud.",
  origin: "catalog",
  verified: true,
  matched: ["Kubernetes", "CKA"],
  mark: null,
  ...extra,
});

const page = (items: unknown[], extra: Record<string, unknown> = {}) => ({
  items,
  domain_keywords: ["Kubernetes", "CKA"],
  languages: ["en", "fr"],
  can_suggest: true,
  ...extra,
});

// Téléphone par défaut, sur le catalogue (?onglet=catalogue) ; « Mes formations » d'abord sur les deux formats depuis
// le §37 du 16.11.
async function mountView(path = "/formations?onglet=catalogue", phone = true) {
  vi.stubGlobal("matchMedia", (media: string) => ({ matches: phone && media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: TrainingsView }] });
  await router.push(path);
  const wrapper = mount(TrainingsView, { global: { plugins: [router], stubs: { teleport: true } } });
  await flushPromises();
  return wrapper;
}

// Le suivi se fait dans le panneau latéral (docs/44 §2) : la carte entière l'ouvre (docs/93).
async function openPanel(wrapper: Awaited<ReturnType<typeof mountView>>): Promise<void> {
  await wrapper.find("[data-test=training-open]").trigger("click");
  await flushPromises();
}

describe("TrainingsView", () => {
  it("catalogue : l’encadré du financement, les puces, les lignes groupées (B16 à B18)", async () => {
    GET.mockResolvedValue({
      data: page([
        training(1),
        training(2, { title: "Microsoft Learn", price: "free", kind: "parcours", language: "fr", format: "self_paced" }),
        training(3, { title: "Killercoda", price: "free", kind: "atelier", format: "self_paced" }),
      ]),
    });
    const wrapper = await mountView();
    // Le catalogue de ton domaine, sans bouton « Domaine · Tout » (B17).
    expect(GET).toHaveBeenCalledWith("/api/trainings", { params: { query: { domain_only: true } } });
    expect(wrapper.find("[data-test=filter-all]").exists()).toBe(false);
    // Le financement : l'encadré, puis la feuille « Formation et chômage » (B16, formulation neutre B4).
    const note = wrapper.find("[data-test=orp-note]");
    expect(note.text()).toBe("Financement possible par l’ORPAvec l’accord préalable de l’ORP");
    await note.trigger("click");
    const sheet = wrapper.find("[data-test=orp-sheet]");
    expect(sheet.text()).toContain("Demande l’accord de ta conseillère avant de t’inscrire.");
    expect(sheet.findAll("a")).toHaveLength(2);
    // Les groupes, avec leur nombre ; une ligne sur deux lignes (planche BilanCatalogue, §37) : titre, « éditeur · format », le prix.
    expect(wrapper.find("[data-test=training-section-certifications] h2").text()).toBe("Certifications1");
    expect(wrapper.find("[data-test=training-section-courses] h2").text()).toBe("Cours et ateliers2");
    const first = wrapper.findAll("[data-test=training]")[0]!;
    expect(first.find("strong").text()).toBe("Certified Kubernetes Administrator (CKA)");
    expect(first.text()).toContain("The Linux Foundation / CNCF · examen en ligne");
    expect(first.text()).not.toContain("anglais");
    expect(first.find("[data-test=training-price]").text()).toBe("Payant");
    // Les puces (B17) : un seul genre ; « Gratuites » et « En français » s'ajoutent.
    await wrapper.find("[data-test=chip-cours]").trigger("click");
    expect(wrapper.find("[data-test=chip-cours]").attributes("aria-pressed")).toBe("true");
    expect(wrapper.find("[data-test=chip-all]").attributes("aria-pressed")).toBe("false");
    expect(wrapper.findAll("[data-test=training]")).toHaveLength(2);
    await wrapper.find("[data-test=chip-fr]").trigger("click");
    expect(wrapper.findAll("[data-test=training] strong").map((t) => t.text())).toEqual(["Microsoft Learn"]);
    await wrapper.find("[data-test=chip-free]").trigger("click");
    expect(wrapper.findAll("[data-test=training]")).toHaveLength(1);
    await wrapper.find("[data-test=chip-cert]").trigger("click");
    expect(wrapper.find("[data-test=trainings-no-result]").exists()).toBe(true);
  });

  it("aucun résultat avec des filtres : une ligne grise et « Effacer les filtres » (règles §4)", async () => {
    GET.mockResolvedValue({ data: page([training(1)]) });
    const wrapper = await mountView();
    await wrapper.find("[data-test=chip-free]").trigger("click");
    const none = wrapper.find("[data-test=trainings-no-result]");
    expect(none.text()).toContain("Aucune formation avec ces filtres.");
    expect(none.find("[data-test=face-state]").exists()).toBe(false);
    await none.find("[data-test=trainings-reset]").trigger("click");
    expect(wrapper.findAll("[data-test=training]")).toHaveLength(1);
    expect(wrapper.find("[data-test=chip-free]").attributes("aria-pressed")).toBe("false");
  });

  it("rien pour « Mon domaine » dans le catalogue : l’état vide et la recherche web en bouton principal (Kevin, 16.11)", async () => {
    GET.mockResolvedValue({ data: page([], { domain_keywords: ["Soins infirmiers", "Gériatrie"] }) });
    POST.mockResolvedValue({ data: { added: 3 } });
    const wrapper = await mountView();
    const empty = wrapper.find("[data-test=trainings-domain-empty]");
    expect(empty.text()).toContain("Rien dans le catalogue pour Soins infirmiers");
    expect(empty.text()).toContain("Le catalogue couvre surtout l’informatique pour l’instant");
    expect(wrapper.find("[data-test=trainings-no-result]").exists()).toBe(false);
    expect(wrapper.find("[data-test=suggest]").exists()).toBe(false);
    const button = wrapper.find("[data-test=suggest-domain]");
    expect(button.text()).toContain("Chercher des formations en Soins infirmiers");
    expect(button.classes()).toContain("primary");
    await button.trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/trainings/suggest");
  });

  it("rien pour le domaine, mais l’IA indisponible : l’état vide sans bouton", async () => {
    GET.mockResolvedValue({ data: page([], { domain_keywords: ["Soins infirmiers"], can_suggest: false }) });
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=trainings-domain-empty]").exists()).toBe(true);
    expect(wrapper.find("[data-test=suggest-domain]").exists()).toBe(false);
  });

  it("suivi : intéressé, en cours avec progression, retrait", async () => {
    GET.mockResolvedValue({ data: page([training(1)]) });
    PUT.mockImplementation((_p: string, { body }: { body: Record<string, unknown> }) =>
      Promise.resolve({ data: { progress: null, done_at: null, certified: null, ...body } }),
    );
    DELETE.mockResolvedValue({});
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=mark-in_progress]").exists()).toBe(false);
    await openPanel(wrapper);
    await wrapper.find("[data-test=mark-in_progress]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/trainings/{training_id}/mark", {
      params: { path: { training_id: 1 } },
      body: { status: "in_progress", progress: null, done_at: null, certified: null, modules_total: null, modules_done: null },
    });
    await wrapper.find("[data-test=progress]").setValue("module 4/12");
    await flushPromises();
    expect(PUT.mock.calls.at(-1)![1].body.progress).toBe("module 4/12");
    // Sur téléphone, la ligne du catalogue ne montre plus l'avancement (planche BilanCatalogue, §37).
    expect(wrapper.find("[data-test=training] [data-test=training-progress]").exists()).toBe(false);
    await wrapper.find("[data-test=mark-in_progress]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalled();
  });

  it("le signet : gardée, puis retirée ; en cours, il ouvre le panneau (docs/101)", async () => {
    const inProgress = { status: "in_progress", progress: "module 2/6", done_at: null, certified: null };
    GET.mockResolvedValue({ data: page([training(1), training(2, { title: "Autre", mark: inProgress })]) });
    PUT.mockImplementation((_p: string, { body }: { body: Record<string, unknown> }) =>
      Promise.resolve({ data: { progress: null, done_at: null, certified: null, ...body } }),
    );
    DELETE.mockResolvedValue({});
    const wrapper = await mountView();
    const heart = () => wrapper.findAll("[data-test=interest]")[0]!;
    expect(heart().attributes("aria-label")).toBe("Garder : Certified Kubernetes Administrator (CKA)");
    await heart().trigger("click");
    await flushPromises();
    expect(PUT.mock.calls[0]![1].body.status).toBe("interested");
    expect(heart().attributes("aria-pressed")).toBe("true");
    await heart().trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledTimes(1);
    await wrapper.findAll("[data-test=interest]")[1]!.trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledTimes(1);
    expect(wrapper.find("[data-test=side-panel]").attributes("aria-label")).toBe("Autre");
  });

  it("suggestions de l’IA : recherche, garder, écarter", async () => {
    const ai = training(5, { title: "Kubernetes en français", origin: "ai", verified: false, price: "free" });
    GET.mockResolvedValue({ data: page([ai, training(6, { origin: "ai", verified: false, title: "Autre" })]) });
    POST.mockImplementation((path: string) =>
      Promise.resolve(path === "/api/trainings/suggest" ? { data: { added: 2 } } : {}),
    );
    const wrapper = await mountView();
    await wrapper.find("[data-test=suggest]").trigger("click");
    await flushPromises();
    expect(wrapper.text()).toContain("2 formations proposées");
    expect(wrapper.findAll("[data-test=unverified]")).toHaveLength(2);
    await wrapper.findAll("[data-test=keep]")[0]!.trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/trainings/{training_id}/review", { params: { path: { training_id: 5 } }, body: { keep: true } });
    await wrapper.find("[data-test=dismiss]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=training]")).toHaveLength(1);
    expect(wrapper.findAll("[data-test=unverified]")).toHaveLength(0);
  });

  it("Mes formations d’abord : en cours en carte avec l’avancement, puis les gardées et les terminées (§37)", async () => {
    const done = { status: "done", progress: null, done_at: "2026-09-30", certified: true };
    const current = { status: "in_progress", progress: "Module 3 sur 6", done_at: null, certified: null };
    const kept = { status: "interested", progress: null, done_at: null, certified: null };
    GET.mockResolvedValue({
      data: page([training(1, { mark: done }), training(2), training(3, { title: "CKAD", mark: current }), training(4, { title: "Terraform", mark: kept })]),
    });
    const wrapper = await mountView("/formations");
    expect(wrapper.find("[data-test=trainings-overview]").exists()).toBe(true);
    expect(wrapper.find("[data-test=tab-mine]").exists()).toBe(false);
    expect(wrapper.findAll("[data-test=training]")).toHaveLength(0);
    expect(wrapper.find("[data-test=orp-note]").text()).toBe("L’ORP peut financer une formationAvec l’accord de ta conseillère");
    const card = wrapper.find("[data-test=training-current]");
    expect(card.text()).toContain("CKAD");
    expect(card.find(".training-current-progress").text()).toBe("Module 3 sur 6");
    expect(card.find("[data-test=training-continue]").attributes("href")).toBe("https://training.example/3");
    const rows = wrapper.findAll("[data-test=training-kept]");
    expect(rows.map((li) => li.find("strong").text())).toEqual(["Terraform", "Certified Kubernetes Administrator (CKA)"]);
    // Sur téléphone, « Terminée » passe en ligne 2.
    expect(rows[1]!.find(".training-kept-text [data-test=training-kept-status]").text()).toBe("Terminée");
    expect(wrapper.find("[data-test=trainings-catalog]").attributes("href")).toBe("/formations?onglet=catalogue");
    await rows[1]!.find("button").trigger("click");
    await flushPromises();
    expect((wrapper.find("[data-test=certified]").element as HTMLInputElement).checked).toBe(true);
    // Sans nombre de modules, « Noter l’avancement » ouvre le panneau, comme avant.
    await card.find("[data-test=training-update]").trigger("click");
    expect(wrapper.find("[data-test=side-panel]").attributes("aria-label")).toBe("CKAD");
  });

  it("le compteur quitte la carte : « Noter l’avancement » ouvre la feuille, envoi unique et « Marquer comme terminée » (§37)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const current = { status: "in_progress", progress: null, done_at: null, certified: null, modules_total: 12, modules_done: 6 };
    GET.mockResolvedValue({ data: page([training(3, { title: "CKAD", mark: current })]) });
    PUT.mockImplementation((_url: string, { body }: { body: Record<string, unknown> }) => Promise.resolve({ data: { ...current, ...body } }));
    const wrapper = await mountView("/formations");
    const card = wrapper.find("[data-test=training-current]");
    expect(card.find(".training-modules-line").text()).toBe("Module 6 sur 1250 %");
    const bar = card.find("[data-test=modules-bar]");
    expect([bar.attributes("aria-valuenow"), bar.attributes("aria-valuemin"), bar.attributes("aria-valuemax")]).toEqual(["6", "0", "12"]);
    expect(card.find("[data-test=module-more]").exists()).toBe(false);
    expect(card.find("[data-test=module-less]").exists()).toBe(false);
    expect(wrapper.find("[data-test=module-more]").exists()).toBe(false);

    await card.find("[data-test=training-update]").trigger("click");
    await flushPromises();
    const sheet = () => wrapper.find("[data-test=progress-sheet]");
    expect(sheet().find("[data-test=module-more]").attributes("aria-label")).toBe("Un module de plus");
    expect(sheet().find("[data-test=module-less]").attributes("aria-label")).toBe("Un module de moins");
    expect(sheet().find("[data-test=modules-status]").text()).toBe("");

    // Trois appuis : l'écran suit tout de suite, un seul envoi 500 ms après le dernier.
    for (let i = 0; i < 3; i++) await sheet().find("[data-test=module-more]").trigger("click");
    expect(sheet().find("[data-test=module-count]").text()).toBe("9");
    expect(sheet().find("[data-test=modules-status]").text()).toBe("Module 9 sur 12");
    expect(PUT).not.toHaveBeenCalled();
    vi.advanceTimersByTime(499);
    expect(PUT).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    await flushPromises();
    expect(PUT).toHaveBeenCalledTimes(1);
    expect(PUT.mock.calls[0]![1].body).toMatchObject({ status: "in_progress", modules_total: 12, modules_done: 9 });

    // Au dernier module : + désactivé, « Marquer comme terminée » proposé ; le statut ne change pas seul.
    for (let i = 0; i < 3; i++) await sheet().find("[data-test=module-more]").trigger("click");
    expect(sheet().find("[data-test=module-count]").text()).toBe("12");
    expect(sheet().find("[data-test=module-more]").attributes("disabled")).toBeDefined();
    vi.advanceTimersByTime(500);
    await flushPromises();
    expect(PUT.mock.calls.at(-1)![1].body).toMatchObject({ status: "in_progress", modules_done: 12 });
    await sheet().find("[data-test=module-finish]").trigger("click");
    await flushPromises();
    expect(PUT.mock.calls.at(-1)![1].body).toMatchObject({ status: "done", modules_done: 12 });
    vi.useRealTimers();
  });

  it("le titre de la carte en cours ouvre le panneau de la formation", async () => {
    const current = { status: "in_progress", progress: null, done_at: null, certified: null, modules_total: 12, modules_done: 6 };
    GET.mockResolvedValue({ data: page([training(3, { title: "CKAD", mark: current })]) });
    const wrapper = await mountView("/formations");
    await wrapper.find("[data-test=training-now-open]").trigger("click");
    expect(wrapper.find("[data-test=side-panel]").attributes("aria-label")).toBe("CKAD");
  });

  it("feuille : − désactivé à 0 ; une formation gardée avec ses modules est une carte, + la garde « gardée »", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const kept = { status: "interested", progress: null, done_at: null, certified: null, modules_total: 4, modules_done: 0 };
    GET.mockResolvedValue({ data: page([training(5, { title: "Terraform", mark: kept })]) });
    PUT.mockResolvedValue({ data: { ...kept, status: "in_progress", modules_done: 1 } });
    const wrapper = await mountView("/formations");
    expect(wrapper.findAll("[data-test=training-kept]")).toHaveLength(0);
    await wrapper.find("[data-test=training-update]").trigger("click");
    await flushPromises();
    const sheet = () => wrapper.find("[data-test=progress-sheet]");
    expect(sheet().find("[data-test=module-less]").attributes("disabled")).toBeDefined();
    await sheet().find("[data-test=module-less]").trigger("click");
    expect(sheet().find("[data-test=module-count]").text()).toBe("0");
    await sheet().find("[data-test=module-more]").trigger("click");
    vi.advanceTimersByTime(500);
    await flushPromises();
    expect(PUT.mock.calls[0]![1].body).toMatchObject({ status: "interested", modules_total: 4, modules_done: 1 });
    vi.useRealTimers();
  });

  it("B19 : le nombre de modules se note dans le panneau ; vide, on revient au texte libre", async () => {
    const current = { status: "in_progress", progress: "module 2", done_at: null, certified: null, modules_total: null, modules_done: null };
    GET.mockResolvedValue({ data: page([training(3, { title: "CKAD", mark: current })]) });
    PUT.mockImplementation((_url: string, { body }: { body: Record<string, unknown> }) => Promise.resolve({ data: { ...current, ...body } }));
    const wrapper = await mountView("/formations");
    await wrapper.find("[data-test=training-update]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=progress]").exists()).toBe(true);
    await wrapper.find("[data-test=modules-total]").setValue("12");
    await flushPromises();
    expect(PUT.mock.calls.at(-1)![1].body).toMatchObject({ modules_total: 12, modules_done: 0 });
    expect(wrapper.find("[data-test=progress]").exists()).toBe(false);
    expect(wrapper.find("[data-test=training-modules]").exists()).toBe(true);
    await wrapper.find("[data-test=modules-total]").setValue("");
    await flushPromises();
    expect(PUT.mock.calls.at(-1)![1].body).toMatchObject({ modules_total: null, modules_done: null });
    expect(wrapper.find("[data-test=progress]").exists()).toBe(true);
  });

  it("aucune suivie : l’état vide et « Voir le catalogue » (planche BilanFormationsVide)", async () => {
    GET.mockResolvedValue({ data: page([training(1)]) });
    const wrapper = await mountView("/formations");
    // Planche BilanFormationsVide (§37 du 16.11) : scène « introuvable », pastille courte, « Voir le catalogue ».
    const none = wrapper.find("[data-test=trainings-none]");
    expect(none.find(".empty-state-title").text()).toBe("Aucune formation suivie");
    expect(none.find("[data-test=empty-pill]").text()).toBe("Garde-en une avec son signet");
    expect(none.find(".empty-state-scene").exists()).toBe(true);
    expect(none.find("[data-test=trainings-none-catalog]").attributes("href")).toBe("/formations?onglet=catalogue");
  });

  it("formation terminée : « Ajouter à mon profil », bloc prérempli, puis « Dans ton profil »", async () => {
    const done = { status: "done", progress: null, done_at: "2026-09-30", certified: true, chunk_id: null };
    GET.mockResolvedValue({ data: page([training(1, { mark: done })]) });
    POST.mockResolvedValue({ data: { ...done, chunk_id: 42 } });
    const wrapper = await mountView();
    await openPanel(wrapper);
    expect(wrapper.find("[data-test=section-profile] h3").text()).toBe("Profil");
    await wrapper.find("[data-test=add-to-profile]").trigger("click");
    expect((wrapper.find("[data-test=block-title]").element as HTMLInputElement).value).toBe(
      "Certified Kubernetes Administrator (CKA) (The Linux Foundation / CNCF)",
    );
    const content = (wrapper.find("[data-test=block-content]").element as HTMLTextAreaElement).value;
    expect(content).toBe("Formation terminée en septembre 2026, certificat obtenu. Certification de référence.");
    expect((wrapper.find("[data-test=block-tags]").element as HTMLInputElement).value).toBe("Kubernetes, CKA");
    await wrapper.find("[data-test=block-form]").trigger("submit");
    await flushPromises();
    expect(POST.mock.calls[0]![0]).toBe("/api/trainings/{training_id}/profile-block");
    expect(POST.mock.calls[0]![1].body.tags).toEqual(["Kubernetes", "CKA"]);
    expect(wrapper.find("[data-test=in-profile]").exists()).toBe(true);
  });

  it("financement ORP : texte avec l’argument tiré des offres, puis demandée et acceptée", async () => {
    const interested = { status: "interested", progress: null, done_at: null, certified: null, chunk_id: null, funding_status: null, funding_requested_at: null };
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/trainings/{training_id}/funding-request"
          ? { data: { offers: 12, matched: ["Kubernetes", "CKA"], examples: [{ title: "Ingénieur DevOps", company: "Consort Group" }], sender: "Camille Exemple", advisor: "Mme Rochat" } }
          : { data: page([training(1, { mark: interested, duration: "2 h d’examen" })]) },
      ),
    );
    PUT.mockResolvedValueOnce({ data: { ...interested, funding_status: "requested", funding_requested_at: "2026-10-15" } });
    const wrapper = await mountView();
    await openPanel(wrapper);
    expect(wrapper.find("[data-test=section-funding] h3").text()).toBe("Financement ORP");
    await wrapper.find("[data-test=prepare-funding]").trigger("click");
    await flushPromises();
    const text = (wrapper.find("[data-test=funding-letter]").element as HTMLTextAreaElement).value;
    expect(text).toContain("« Certified Kubernetes Administrator (CKA) » (The Linux Foundation / CNCF");
    expect(text).toContain("12 offres que j’ai reçues demandaient Kubernetes ou CKA, par exemple « Ingénieur DevOps » chez Consort Group.");
    // Durée reprise de la fiche, coût inconnu : sa phrase seule, jamais de crochets (Kevin, 17.12).
    expect(text).toContain("\n\nDurée : 2 h d’examen.\n\n");
    expect(text).not.toMatch(/[[\]]|Coût/);
    expect(text.startsWith("Bonjour Madame Rochat,")).toBe(true);
    expect(text.trim().endsWith("Camille Exemple")).toBe(true);
    expect((wrapper.find("[data-test=funding-duration]").element as HTMLInputElement).value).toBe("2 h d’examen");
    await wrapper.find("[data-test=funding-cost]").setValue("450 CHF");
    await wrapper.find("[data-test=funding-duration]").setValue("");
    const withCost = (wrapper.find("[data-test=funding-letter]").element as HTMLTextAreaElement).value;
    expect(withCost).toContain("\n\nCoût : 450 CHF.\n\n");
    expect(withCost).not.toContain("Durée");

    await wrapper.find("[data-test=funding-requested]").trigger("click");
    await flushPromises();
    expect(PUT.mock.calls[0]![1].body).toEqual({ status: "requested" });
    expect(wrapper.find("[data-test=funding-badge]").text()).toBe("Financement demandé");
    expect(wrapper.find("[data-test=training-funding]").text()).toContain("Demandée le 15 oct.");
  });

  it("financement ORP sans nom dans le profil : « Ton prénom et nom » d’abord, puis la demande signée (Kevin, 17.12)", async () => {
    const interested = { status: "interested", progress: null, done_at: null, certified: null, chunk_id: null, funding_status: null, funding_requested_at: null };
    GET.mockImplementation((path: string) =>
      Promise.resolve(
        path === "/api/trainings/{training_id}/funding-request"
          ? { data: { offers: 0, matched: [], examples: [], sender: null, advisor: "Rochat" } }
          : { data: page([training(1, { mark: interested, duration: null })]) },
      ),
    );
    PUT.mockResolvedValueOnce({ data: { name: "Camille Exemple" }, response: { ok: true } });
    const wrapper = await mountView();
    await openPanel(wrapper);
    await wrapper.find("[data-test=prepare-funding]").trigger("click");
    await flushPromises();
    // Pas de demande, ni « Copier », ni « Marquer comme demandée » sans signature.
    expect(wrapper.find("[data-test=funding-name]").exists()).toBe(true);
    expect(wrapper.find("[data-test=funding-letter]").exists()).toBe(false);
    expect(wrapper.find("[data-test=funding-copy]").exists()).toBe(false);
    expect(wrapper.find("[data-test=funding-requested]").exists()).toBe(false);
    await wrapper.find("[data-test=funding-ask-name]").trigger("submit");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Écris ton prénom et ton nom pour signer la demande.");
    await wrapper.find("[data-test=funding-name]").setValue(" Camille Exemple ");
    await wrapper.find("[data-test=funding-ask-name]").trigger("submit");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/identity", { body: { name: "Camille Exemple" } });
    const text = (wrapper.find("[data-test=funding-letter]").element as HTMLTextAreaElement).value;
    // Nom du conseiller sans civilité : « Bonjour, » ; ni coût ni durée : pas de phrase.
    expect(text.startsWith("Bonjour,\n\n")).toBe(true);
    expect(text).not.toMatch(/[[\]]|Coût|Durée|Rochat/);
    expect(text.endsWith("\n\nCamille Exemple")).toBe(true);
    expect(wrapper.find("[data-test=funding-copy]").exists()).toBe(true);
  });

  it("« Chercher d’autres formations » sans domaine : le champ du domaine s’ouvre", async () => {
    GET.mockResolvedValue({ data: page([training(1)], { domain_keywords: [] }) });
    const wrapper = await mountView();
    expect(GET).toHaveBeenLastCalledWith("/api/trainings", { params: { query: { domain_only: false } } });
    await wrapper.find("[data-test=suggest]").trigger("click");
    await flushPromises();
    expect(POST).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Indique d’abord ton domaine");
    expect(wrapper.find("#domaine-champ").exists()).toBe(true);
  });

  describe("sur ordinateur (planche BilanOrdinateur, état Formations)", () => {
    const current = training(1, { mark: { status: "in_progress", progress: null, done_at: null, certified: null, modules_total: 12, modules_done: 3 } });
    const kept = training(2, {
      title: "HashiCorp Terraform Associate",
      provider: "HashiCorp",
      format: "self_paced",
      duration: "2 semaines",
      mark: { status: "interested", progress: null, done_at: null, certified: null, funding_status: "accepted" },
    });
    const free = training(3, { title: "Azure Administrator (AZ-104)", provider: "Microsoft Learn", price: "free", format: "self_paced", mark: { status: "interested", progress: null, done_at: null, certified: null } });

    it("montre la carte de l’ORP, En cours et Gardées, sans onglets ni catalogue", async () => {
      GET.mockResolvedValue({ data: page([current, kept, free, training(4)]) });
      const wrapper = await mountView("/formations", false);
      expect(wrapper.find("[data-test=trainings-overview]").exists()).toBe(true);
      expect(wrapper.find("[data-test=tab-catalog]").exists()).toBe(false);
      expect(wrapper.find("[data-test=training-orp-card]").text()).toContain("L’ORP peut financer une formation");
      expect(wrapper.text()).toContain("En cours");
      expect(wrapper.text()).toContain("1 formation");
      expect(wrapper.find("[data-test=training-current]").text()).toContain("Continuer le cours");
      expect(wrapper.find("[data-test=modules-bar]").exists()).toBe(true);
      // Kevin, 2026-11-15 : « Module N sur 12 » suffit, plus de « Module terminé » ni de − et +.
      expect(wrapper.find("[data-test=training-current]").text()).not.toContain("Module terminé");
      expect(wrapper.find("[data-test=module-more]").exists()).toBe(false);
      expect(wrapper.find("[data-test=module-less]").exists()).toBe(false);
      const rows = wrapper.findAll("[data-test=training-kept]");
      expect(rows).toHaveLength(2);
      expect(rows[0]!.text()).toContain("HashiCorp · À ton rythme · 2 semaines");
      expect(rows[0]!.find("[data-test=training-kept-status]").text()).toBe("Financement accordé");
      expect(rows[1]!.text()).toContain("Microsoft Learn · À ton rythme · gratuit");
      expect(rows[1]!.find("[data-test=training-kept-status]").exists()).toBe(false);
      expect(wrapper.findAll("[data-test=training]")).toHaveLength(0);
    });

    it("« Noter l’avancement » ouvre la feuille du compteur ; dans le panneau, « Modules faits » au-delà du total est refusé", async () => {
      GET.mockResolvedValue({ data: page([current]) });
      PUT.mockImplementation((_url: string, { body }: { body: Record<string, unknown> }) =>
        Promise.resolve({ data: { status: "in_progress", modules_total: 12, modules_done: 3, ...body } }),
      );
      const wrapper = await mountView("/formations", false);
      // §37 du 16.11 : « Même chose sur ordinateur », le compteur est dans la feuille.
      await wrapper.find("[data-test=training-update]").trigger("click");
      await flushPromises();
      expect(wrapper.find("[data-test=progress-sheet] [data-test=module-more]").exists()).toBe(true);
      expect(wrapper.find("[data-test=training-current] [data-test=module-more]").exists()).toBe(false);
      // Le panneau, ouvert par le titre, garde le champ « Modules faits ».
      await wrapper.find("[data-test=training-now-open]").trigger("click");
      await flushPromises();
      const field = wrapper.find("[data-test=modules-done]");
      expect([field.attributes("type"), field.attributes("inputmode"), field.attributes("min"), field.attributes("max")]).toEqual(["number", "numeric", "0", "12"]);
      expect(wrapper.text()).toContain("Modules faits");
      await field.setValue("13");
      await flushPromises();
      expect(PUT).not.toHaveBeenCalled();
      expect(wrapper.text()).toContain("Pas plus de 12 modules");
      expect(field.attributes("aria-invalid")).toBe("true");
      expect((field.element as HTMLInputElement).value).toBe("13");
      await field.setValue("9");
      await flushPromises();
      expect(PUT.mock.calls.at(-1)![1].body).toMatchObject({ status: "in_progress", modules_total: 12, modules_done: 9 });
      expect(wrapper.text()).not.toContain("Pas plus de 12 modules");
      expect(wrapper.find("[data-test=training-current] .training-modules-line").text()).toContain("Module 9 sur 12");
    });

    it("« Chercher d’autres formations » ouvre le catalogue inchangé, et Suivies y ramène", async () => {
      GET.mockResolvedValue({ data: page([current, kept, training(4)]) });
      const wrapper = await mountView("/formations", false);
      const link = wrapper.find("[data-test=trainings-catalog]");
      expect(link.attributes("href")).toBe("/formations?onglet=catalogue");
      const catalog = await mountView("/formations?onglet=catalogue", false);
      expect(catalog.find("[data-test=trainings-overview]").exists()).toBe(false);
      expect(catalog.find("[data-test=chip-free]").exists()).toBe(true);
      expect(catalog.findAll("[data-test=training]").length).toBeGreaterThan(0);
      // Planche BilanOrdinateurCatalogue (16.11) : « ← Mes formations » à la place des onglets, groupes comptés en toutes lettres.
      expect(catalog.find("[data-test=tab-mine]").exists()).toBe(false);
      expect(catalog.find("[data-test=trainings-back]").attributes("href")).toBe("/formations");
      expect(catalog.find("[data-test=training-section-certifications] h2").text()).toMatch(/formations?$/);
    });

    it("« Comment demander » ouvre la feuille Formation et chômage", async () => {
      GET.mockResolvedValue({ data: page([]) });
      const wrapper = await mountView("/formations", false);
      expect(wrapper.find("[data-test=trainings-none]").exists()).toBe(true);
      // Planche BilanOrdinateurFormVide (16.11) : la pastille et « Voir le catalogue ».
      expect(wrapper.find("[data-test=empty-pill]").text()).toBe("Garde une formation du catalogue avec son signet");
      expect(wrapper.find("[data-test=trainings-none-catalog]").attributes("href")).toBe("/formations?onglet=catalogue");
      await wrapper.find("[data-test=orp-note]").trigger("click");
      expect(wrapper.find("[data-test=orp-sheet]").exists()).toBe(true);
    });
  });
});

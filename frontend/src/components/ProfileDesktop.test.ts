import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { resetCvReading } from "../composables/useCvReading";
import ProfileDesktop from "./ProfileDesktop.vue";

const GET = vi.fn();
const PUT = vi.fn();
const PATCH = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    PUT: (...a: unknown[]) => PUT(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
    POST: (...a: unknown[]) => POST(...a),
  },
  QUIET: {},
  PROFILE_KEY: "jobA1.profile",
}));
vi.mock("../composables/useAuth", async () => {
  const { ref } = await import("vue");
  return { useAuth: () => ({ me: ref({ authenticated: true, username: "kevin" }) }) };
});

const IDENTITY = { name: "Kevin Di Nocera", street: "Rue 1", postcode: "1020", city: "Renens", phone: "079 123 45 67", email: "k@example.ch", linkedin: null, website: null, availability: null, salary: null, permit: null };
const DATA: Record<string, unknown> = {
  "/api/identity": IDENTITY,
  "/api/profile-image": { avatar: null },
  "/api/profiles": { current_id: 1, items: [{ id: 1, name: "Principal", occupation: "Junior DevOps", is_main: true, domain_keywords: [] }] },
  "/api/documents": [
    { id: 1, filename: "ancien.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-10-01T10:00:00Z", chunk_count: 2, kind: null },
    { id: 2, filename: "CV_Kevin.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-11-02T10:00:00Z", chunk_count: 4, kind: null },
    { id: 3, filename: "certificat.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-11-03T10:00:00Z", chunk_count: 0, kind: "certificate" },
  ],
  "/api/profile-chunks": [
    { id: 10, kind: "competence", title: "Kubernetes", content: "x", tags: [], active: true },
    { id: 11, kind: "competence", title: "Terraform", content: "x", tags: [], active: true },
    { id: 12, kind: "competence", title: "Ancien", content: "x", tags: [], active: false },
    { id: 13, kind: "experience", title: "Stage", content: "x", tags: [], active: true },
    { id: 14, kind: "formation", title: "CFC", content: "x", tags: [], active: true },
  ],
  "/api/criteria": { saved_at: null },
};

async function mountPage() {
  GET.mockImplementation((path: string) => Promise.resolve({ data: DATA[path] ?? null }));
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/profil", component: { template: "<div />" } }] });
  await router.push("/profil");
  const wrapper = mount(ProfileDesktop, { global: { plugins: [router], stubs: { CriteriaForm: { props: ["heading"], template: "<section data-test='criteria'><h2>{{ heading }}</h2></section>" }, ProfileGauge: true } } });
  await flushPromises();
  return wrapper;
}

afterEach(() => {
  vi.resetAllMocks();
  resetCvReading();
});

describe("Profil ordinateur, page unique (PR 9b, décision de Kevin du 10 novembre)", () => {
  it("CV redéposé (PR 24) : nouveau fichier → « Nouveau CV déposé » ; même fichier jamais lu → « déjà déposé, jamais lu » ; Fermer", async () => {
    const wrapper = await mountPage();
    const fresh = { id: 7, filename: "CV_2.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-11-10T10:00:00Z", chunk_count: 0, kind: null, read_state: null, read_at: null, found: null };
    DATA["/api/documents"] = [fresh, ...(DATA["/api/documents"] as unknown[])];
    POST.mockResolvedValue({ data: fresh, response: { status: 201 } });
    const input = wrapper.get("[data-test=profile-cv-input]");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "CV_2.pdf")], configurable: true });
    await input.trigger("change");
    await flushPromises();
    // Un CV existe : « Remplacer ton CV ? » d'abord (bug 8).
    expect(POST).not.toHaveBeenCalled();
    await wrapper.get("[data-test=replace-cv-confirm]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[data-test=profile-cv-line]").text()).toBe("Déposé à l’instant · pas encore lu");
    expect(wrapper.find("[data-test=cv-state-nouveau]").text()).toContain("Nouveau CV déposé");
    expect(wrapper.find("[data-test=cv-later]").exists()).toBe(true);

    POST.mockResolvedValue({ data: fresh, response: { status: 200 } });
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "CV_2.pdf")], configurable: true });
    await input.trigger("change");
    await flushPromises();
    await wrapper.get("[data-test=replace-cv-confirm]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=cv-state-jamais]").text()).toContain("jamais été lu");
    expect(wrapper.get("[data-test=cv-close]").attributes("aria-label")).toBe("Fermer le message");
    await wrapper.get("[data-test=cv-close]").trigger("click");
    expect(wrapper.find("[data-test=cv-state-jamais]").exists()).toBe(false);
    expect(wrapper.find("[data-test=cv-state-relire]").exists()).toBe(true);
    (DATA["/api/documents"] as unknown[]).shift();
  });

  it("« Remplacer ton CV ? » (bug 8) : le nom du nouveau fichier ; « Annuler » ne dépose rien ; ordre des boutons", async () => {
    const wrapper = await mountPage();
    const input = wrapper.get("[data-test=profile-cv-input]");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "CV_decembre.pdf")], configurable: true });
    await input.trigger("change");
    await flushPromises();
    const dialog = wrapper.get("[data-test=replace-cv]");
    expect(dialog.get("h2").text()).toBe("Remplacer ton CV ?");
    // Le texte suit la décision de Kevin du 2.12 (docs/decisions/2026-12-02-1210-remplacer-cv.md).
    expect(dialog.text()).toContain(
      "jobA1 lit le nouveau CV, puis efface l’ancien et refait la note de tes offres. Ce que tu as ajouté ou modifié reste ; tes candidatures déjà envoyées gardent l’ancien.",
    );
    expect(dialog.get("[data-test=replace-cv-file]").text()).toBe("CV_decembre.pdf");
    expect(dialog.attributes("aria-labelledby")).toBe("rcv-title");
    // Ordinateur : « Annuler » puis « Remplacer », sans croix.
    expect(dialog.findAll("button").map((b) => b.text())).toEqual(["Annuler", "Remplacer"]);
    await wrapper.get("[data-test=replace-cv-cancel]").trigger("click");
    await flushPromises();
    expect(POST).not.toHaveBeenCalled();
    expect(wrapper.get("[data-test=replace-cv]").attributes("open")).toBeUndefined();
  });

  it("« Remplacer » envoie l'ancien CV à remplacer ; un échec de lecture garde l'ancien et le dit (bug 8, décision du 2.12)", async () => {
    const wrapper = await mountPage();
    const fresh = { id: 8, filename: "CV_3.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-12-02T10:00:00Z", chunk_count: 0, kind: null, read_state: "reading", read_at: null, found: null, replaces_id: 2 };
    POST.mockResolvedValue({ data: fresh, response: { status: 201 } });
    DATA["/api/documents"] = [fresh, ...(DATA["/api/documents"] as unknown[])];
    const input = wrapper.get("[data-test=profile-cv-input]");
    Object.defineProperty(input.element, "files", { value: [new File(["x"], "CV_3.pdf")], configurable: true });
    await input.trigger("change");
    await flushPromises();
    await wrapper.get("[data-test=replace-cv-confirm]").trigger("click");
    await flushPromises();
    expect(POST.mock.calls[0]?.[1]).toMatchObject({ params: { query: { replaces: 2 } } });
    // La carte suit la lecture lancée par le serveur, sans « pas encore lu ».
    expect(wrapper.get("[data-test=profile-cv-line]").text()).toBe("Lecture en cours");
    expect(wrapper.find("[data-test=profile-cv-message]").exists()).toBe(false);
    // La lecture a échoué : le serveur a retiré le nouveau, l'ancien revient.
    DATA["/api/documents"] = (DATA["/api/documents"] as unknown[]).slice(1);
    const { useCvReading } = await import("../composables/useCvReading");
    await useCvReading().load();
    await flushPromises();
    expect(wrapper.get("[data-test=profile-cv-message]").text()).toBe("Ton nouveau CV n’a pas pu être lu : ton CV actuel est gardé.");
    expect(wrapper.get("[data-test=profile-cv-line]").text()).not.toBe("Lecture en cours");
  });

  it("sans CV, « Déposer mon CV » dépose tout de suite, sans confirmation", async () => {
    const saved = DATA["/api/documents"];
    DATA["/api/documents"] = [];
    try {
      const wrapper = await mountPage();
      const fresh = { id: 8, filename: "CV.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-11-10T10:00:00Z", chunk_count: 0, kind: null, read_state: null, read_at: null, found: null };
      POST.mockResolvedValue({ data: fresh, response: { status: 201 } });
      const input = wrapper.get("[data-test=profile-cv-input]");
      Object.defineProperty(input.element, "files", { value: [new File(["x"], "CV.pdf")], configurable: true });
      await input.trigger("change");
      await flushPromises();
      expect(POST).toHaveBeenCalledTimes(1);
    } finally {
      DATA["/api/documents"] = saved;
    }
  });

  it("CV jamais lu (PR 21) : ligne orange « pas encore lu » et bloc « Relire mon CV » sous un filet, dans une zone annoncée", async () => {
    const saved = DATA["/api/documents"];
    DATA["/api/documents"] = [{ id: 5, filename: "CV.pdf", doc_type: "pdf", size: 1000, text_status: "ok", uploaded_at: "2026-11-02T10:00:00Z", chunk_count: 0, kind: null, read_state: null, read_at: null, found: null }];
    try {
      const wrapper = await mountPage();
      const line = wrapper.get("[data-test=profile-cv-line]");
      expect(line.text()).toMatch(/^Déposé .* · pas encore lu$/);
      expect(line.classes()).toContain("profile-cv-line-todo");
      const live = wrapper.get("[data-test=cv-card] [data-test=cv-state-live]");
      expect(live.attributes("role")).toBe("status");
      expect(live.attributes("aria-live")).toBe("polite");
      expect(live.find("[data-test=cv-state-relire]").exists()).toBe(true);
    } finally {
      DATA["/api/documents"] = saved;
    }
  });

  it("l’ordre : en-tête, Mon CV, Compétences trouvées, Ce que je cherche, Mon parcours", async () => {
    const wrapper = await mountPage();
    expect(wrapper.findAll(".profile-desktop-body h2").map((h) => h.text())).toEqual(["Mon CV", "Compétences trouvées", "Ce que je cherche", "Mon parcours"]);
    expect(wrapper.get("[data-test=profile-head] h1").text()).toBe("Kevin Di Nocera");
    expect(wrapper.get("[data-test=profile-subline]").text()).toBe("Junior DevOps · Renens");
  });

  it("plus de « Changer d’image » : la pastille crayon de l’image ouvre « Ton image »", async () => {
    const wrapper = await mountPage();
    expect(wrapper.find("[data-test=change-image]").exists()).toBe(false);
    expect(wrapper.findAll(".profile-head-actions button").map((b) => b.text())).toEqual(["Modifier"]);
    const picker = wrapper.findComponent({ name: "AvatarPicker" });
    expect(picker.props("open")).toBe(false);
    await wrapper.get("[data-test=profile-image-edit]").trigger("click");
    expect(picker.props("open")).toBe(true);
  });

  it("« Modifier » ne change que le nom, le poste et le lieu", async () => {
    const wrapper = await mountPage();
    await wrapper.get("[data-test=profile-edit]").trigger("click");
    await flushPromises();
    const sheet = wrapper.findComponent({ name: "ProfileEditSheet" });
    expect(sheet.props("open")).toBe(true);
    const form = wrapper.get("[data-test=profile-edit-form]");
    expect(form.findAll("label").map((l) => l.text())).toEqual(["Nom", "Poste", "NPA", "Lieu"]);
    await wrapper.get("[data-test=profile-edit-city]").setValue("Lausanne");
    await wrapper.get("[data-test=profile-edit-occupation]").setValue("DevOps");
    PUT.mockResolvedValue({ data: {} });
    PATCH.mockResolvedValue({ data: {} });
    await form.trigger("submit");
    await flushPromises();
    // Les autres coordonnées repartent telles quelles.
    expect(PUT).toHaveBeenCalledWith("/api/identity", { body: { ...IDENTITY, city: "Lausanne" } });
    expect(PATCH).toHaveBeenCalledWith("/api/profiles/{profile_id}", { params: { path: { profile_id: 1 } }, body: { occupation: "DevOps" } });
  });

  it("Mon CV : le dernier document qui n’est pas un certificat, Voir et Remplacer", async () => {
    const wrapper = await mountPage();
    expect(wrapper.get("[data-test=profile-cv-name]").text()).toBe("CV_Kevin.pdf");
    expect(wrapper.get("[data-test=profile-cv-open]").attributes("href")).toBe("/api/documents/2/file");
    expect(wrapper.get("[data-test=profile-cv-replace]").text()).toContain("Remplacer");
  });

  it("Compétences trouvées : les blocs Compétence actifs ; « + Ajouter » ouvre un nouveau bloc", async () => {
    const wrapper = await mountPage();
    expect(wrapper.findAll(".profile-skill").map((s) => s.text())).toEqual(["Kubernetes", "Terraform"]);
    expect(wrapper.get("[data-test=profile-skill-10]").attributes("href")).toBe("/profil?onglet=competences&bloc=10");
    expect(wrapper.get("[data-test=profile-skill-add]").attributes("href")).toBe("/profil?onglet=competences&nouveau=1");
  });

  it("avant la réponse, des blocs gris : jamais « Rien pour l’instant » ni « Aucune pour l’instant » (audit du code A5)", async () => {
    let answer: (() => void) | undefined;
    GET.mockImplementation((path: string) =>
      path === "/api/profile-chunks"
        ? new Promise((resolve) => {
            answer = () => resolve({ data: DATA[path] });
          })
        : Promise.resolve({ data: DATA[path] ?? null }),
    );
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/profil", component: { template: "<div />" } }] });
    await router.push("/profil");
    const wrapper = mount(ProfileDesktop, { global: { plugins: [router], stubs: { CriteriaForm: true, ProfileGauge: true } } });
    await flushPromises();
    expect(wrapper.find("[data-test=profile-skills] [data-test=loading]").exists()).toBe(true);
    expect(wrapper.find("[data-test=profile-skills-empty]").exists()).toBe(false);
    expect(wrapper.get("[data-test=profile-parcours]").text()).not.toContain("pour l’instant");
    answer?.();
    await flushPromises();
    expect(wrapper.find("[data-test=profile-skills] [data-test=loading]").exists()).toBe(false);
    expect(wrapper.get("[data-test=profile-parcours-formations]").text()).toContain("1 formation");
  });

  it("Mon parcours : quatre lignes, un résumé chacune, et leur page", async () => {
    const wrapper = await mountPage();
    const rows = wrapper.findAll("[data-test=profile-parcours] .criteria-row");
    expect(rows.map((r) => [r.find(".criteria-row-label").text(), r.find(".criteria-row-value").text()])).toEqual([
      ["Formations", "1 formation"],
      ["Expériences", "1 expérience"],
      ["Documents et certificats", "2 documents · 1 certificat"],
      ["Coordonnées", "Renens · 079…"],
    ]);
    expect(rows.map((r) => r.attributes("href"))).toEqual([
      "/profil?onglet=formations",
      "/profil?onglet=experiences",
      "/profil?onglet=documents",
      "/profil?onglet=coordonnees",
    ]);
    expect(rows[0]!.find(".list-chevron").attributes("aria-hidden")).toBe("true");
  });
});

describe("Profil téléphone, page unique (maquette ProfilTel, prompt du 10 novembre, PR 20)", () => {
  const original = globalThis.matchMedia;
  afterEach(() => {
    globalThis.matchMedia = original;
  });

  it("le nom n’est pas un second titre ; la carte du CV finit par « Voir | Remplacer » ; compétences vides avec leur lien", async () => {
    globalThis.matchMedia = ((query: string) =>
      ({ matches: query.includes("599px"), addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    const saved = DATA["/api/profile-chunks"];
    DATA["/api/profile-chunks"] = [];
    const wrapper = await mountPage();
    DATA["/api/profile-chunks"] = saved;
    expect(wrapper.find("h1").exists()).toBe(false);
    expect(wrapper.get(".profile-head-name").text()).toBe("Kevin Di Nocera");
    const card = wrapper.get("[data-test=cv-card]");
    expect(card.findAll(".profile-cv-split > *").map((e) => e.text())).toEqual(["Voir CV_Kevin.pdf (nouvel onglet)", "Remplacer"]);
    expect(card.find(".profile-cv .button").exists()).toBe(false);
    const empty = wrapper.get("[data-test=profile-skills-empty]");
    expect(empty.text()).toContain("Rien pour l’instant. Relis ton CV ou ajoute-les à la main.");
    expect(empty.get("[data-test=profile-skill-add]").text()).toBe("Ajouter une compétence");
    const lines = wrapper.findAll("[data-test=profile-parcours] .criteria-row-value").map((v) => v.text());
    expect(lines.slice(0, 2)).toEqual(["Aucune pour l’instant", "Aucune pour l’instant"]);
  });
});

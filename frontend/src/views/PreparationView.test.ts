import { useDocTemplate } from "../composables/useDocTemplate";
import { flushPromises as flushVue, mount } from "@vue/test-utils";
// Les panneaux secondaires de Préparer sont chargés à la demande (defineAsyncComponent) : on attend aussi leur import.
async function flushPromises(): Promise<void> {
  await flushVue();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await flushVue();
}
// Chargés une fois d'avance : leur import() se résout alors dans le même tour que dans le navigateur.
await Promise.all([
  import("../components/ApplicationSent.vue"),
  import("../components/GoalReached.vue"),
  import("../components/OfferCompatSheet.vue"),
  import("../components/FalseClaimSheet.vue"),
  import("../components/ProfileCompletionPanel.vue"),
]);
import { afterEach, describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";

import { usePlan } from "../composables/usePlan";
import { useUndo } from "../composables/useUndo";
import PreparationView from "./PreparationView.vue";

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
  QUIET: {},
}));
afterEach(() => vi.resetAllMocks());

const offer = {
  id: 7,
  title: "Ingénieur DevOps junior",
  company: "Acme SA",
  location: "Lausanne, VD",
  status: "to_review",
  apply_url: "https://acme.example/jobs/1",
  apply_kind: "external",
  links: [],
};

function letter(id: number, version: number, extra: Record<string, unknown> = {}) {
  return {
    id,
    offer_id: 7,
    version,
    name: `Version ${version}`,
    language: "fr",
    subject: "Candidature au poste d’ingénieur DevOps junior",
    paragraphs: [
      { text: "Votre annonce a retenu mon attention.", chunk_ids: [] },
      { text: "J’administre un cluster K3s.", chunk_ids: [1] },
    ],
    employer: { address: null, contact_name: null, contact_phone: null },
    instruction: null,
    model: "claude-opus-5",
    created_at: `2026-10-05T0${version}:00:00Z`,
    edited_at: null,
    document: {
      language: "fr",
      sender: ["Camille Exemple", "Rue du Test 1", "1020 Renens"],
      place_date: "Renens, le 5 octobre 2026",
      recipient: ["Acme SA"],
      subject_line: "Objet : Candidature au poste d’ingénieur DevOps junior",
      salutation: "Madame, Monsieur,",
      paragraphs: [],
      closing: "Je vous prie d’agréer, Madame, Monsieur, mes salutations distinguées.",
      signature: "Camille Exemple",
      enclosure: "Annexe : curriculum vitae",
      missing_identity: [],
    },
    ...extra,
  };
}

// Le dernier élément rendu dans le corps de la page (les panneaux s'y téléportent, d'un test à l'autre).
function last<T extends Element = HTMLElement>(test: string): T {
  return [...document.body.querySelectorAll<T>(`[data-test=${test}]`)].at(-1)!;
}
const IDENTITY = { name: "Camille Exemple", street: "Rue du Test 1", postcode: "1020", city: "Renens", phone: "079 000 00 00" };
const FITS = { fits: true, overflow_lines: 0, adjusted: false, break_paragraph: null, break_word: null };
function mockGet(letters: unknown[], page: unknown = FITS): void {
  GET.mockImplementation((path: string) =>
    Promise.resolve({
      data:
        path === "/api/offers/{offer_id}"
          ? offer
          : path === "/api/offers/{offer_id}/letters"
            ? letters
            : path === "/api/letters/{draft_id}/page"
              ? page
              : path === "/api/identity"
                ? IDENTITY
                : [{ id: 1, title: "Kubernetes", active: true }],
    }),
  );
}

async function mountView(path = "/offres/7/preparer") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/offres/:id/preparer", component: PreparationView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  const wrapper = mount(PreparationView, { global: { plugins: [router], stubs: { ContactsPanel: true, FormSheet: true } } });
  await flushPromises();
  return wrapper;
}

describe("PreparationView", () => {
  it("sans lettre : propose de la rédiger, puis affiche la lettre assemblée", async () => {
    mockGet([]);
    POST.mockResolvedValue({ data: letter(11, 1) });
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=no-letter]").exists()).toBe(true);
    expect(wrapper.find("[data-test=instruction]").exists()).toBe(false);

    await wrapper.find("[data-test=letter-card] [data-test=language-fr]").trigger("click");
    await wrapper.find("[data-test=write]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/offers/{offer_id}/letters", {
      params: { path: { offer_id: 7 } },
      body: { language: "fr", instruction: null, base_draft_id: null, modele: "moderne" },
    });
    const sheet = wrapper.find("[data-test=letter]");
    expect(sheet.text()).toContain("Renens, le 5 octobre 2026");
    expect(sheet.text()).toContain("Objet :");
    expect(sheet.text()).toContain("Blocs : Kubernetes");
    expect(wrapper.find<HTMLInputElement>("[data-test=subject]").element.value).toBe(
      "Candidature au poste d’ingénieur DevOps junior",
    );
    expect(wrapper.find("[data-test=docx]").attributes("href")).toBe("/api/letters/11/docx?modele=moderne");
    expect(wrapper.find("[data-test=pdf]").attributes("href")).toBe("/api/letters/11/pdf?modele=moderne");
  });

  it("la page de la lettre suit le modèle choisi : le nom en tête hors du Sobre", async () => {
    mockGet([]);
    POST.mockResolvedValue({ data: letter(11, 1) });
    const wrapper = await mountView();
    await wrapper.find("[data-test=letter-card] [data-test=language-fr]").trigger("click");
    await wrapper.find("[data-test=write]").trigger("click");
    await flushPromises();
    const { template } = useDocTemplate();
    const sheet = () => wrapper.find("[data-test=letter]");
    template.value = "bandeau";
    await flushPromises();
    expect(sheet().classes()).toContain("tpl-bandeau");
    expect(sheet().attributes("data-template")).toBe("bandeau");
    expect(wrapper.find("[data-test=letter-head]").exists()).toBe(true);
    // Le nom en tête n'est pas répété dans l'expéditeur, comme dans le PDF (décision du 10.12).
    const sender = () => sheet().find(".letter-sender").findAll("span").map((s) => s.text());
    expect(sender()).toEqual(["Rue du Test 1", "1020 Renens"]);
    template.value = "sobre";
    await flushPromises();
    expect(sheet().classes()).toContain("tpl-sobre");
    expect(wrapper.find("[data-test=letter-head]").exists()).toBe(false);
    expect(sender()).toEqual(["Camille Exemple", "Rue du Test 1", "1020 Renens"]);
    template.value = "moderne";
  });

  it("la version modifiée en dernier est celle affichée ; les corrections s’enregistrent", async () => {
    mockGet([letter(12, 2), letter(11, 1, { edited_at: "2026-10-05T09:00:00Z" })]);
    PUT.mockResolvedValue({ data: letter(11, 1, { subject: "Candidature", edited_at: "2026-10-05T10:00:00Z" }) });
    const wrapper = await mountView();
    // Les versions sont dans le panneau « Versions et téléchargement » (§2.2), ouvert par la ligne « Versions · 2 ».
    expect(wrapper.get("[data-test=versions-open]").text()).toContain("Versions · 2");
    expect(wrapper.findAll("[data-test=sheet-version]")).toHaveLength(2);
    // La version affichée est marquée (pastille de sélection, aria-current).
    expect(wrapper.find(".versions [aria-current=page]").text()).toContain("Version 1");

    await wrapper.find("[data-test=subject]").setValue("Candidature");
    expect(wrapper.find("[data-test=docx]").exists()).toBe(false);
    await wrapper.find("[data-test=save-letter]").trigger("click");
    await flushPromises();
    const [path, opts] = PUT.mock.calls[0] as [string, { params: unknown; body: { subject: string } }];
    expect(path).toBe("/api/letters/{draft_id}");
    expect(opts.body.subject).toBe("Candidature");
    expect(wrapper.find("[data-test=docx]").exists()).toBe(true);
  });

  it("une consigne longue : un nom court, la consigne entière en sous-titre et au-dessus de la lettre, sans « … »", async () => {
    const long = "Insiste davantage sur Kubernetes et Terraform, raccourcis ".repeat(6).trim();
    expect(long.length).toBeGreaterThan(300);
    mockGet([letter(12, 2, { instruction: long }), letter(11, 1)]);
    const wrapper = await mountView();
    const versions = wrapper.findAll("[data-test=sheet-version]");
    const named = versions.find((v) => v.text().includes("Insiste"))!;
    expect(named.find(".grouped-row-title").text()).toBe("Version 2");
    expect(named.find(".grouped-row-description").text()).toBe(long);
    expect(named.text()).not.toContain("…");
    // Sans consigne : le nom, puis la version, la langue et la date en sous-titre.
    const first = versions.find((v) => v.find(".grouped-row-title").text() === "Version 1")!;
    expect(first.find(".grouped-row-description").text()).toContain("v1 · Français");
    // Sur ordinateur, « Consigne : … » ne s'affiche plus au-dessus de la lettre (lot 15.1).
    await named.trigger("click");
    expect(wrapper.find("[data-test=version-instruction]").exists()).toBe(false);
    // La consigne passe par la zone de saisie commune sous la lettre (maquette du 8 novembre).
    expect(wrapper.find("[data-test=prep-revise] [data-test=composer-input]").attributes("placeholder")).toBe("Demander une modification de la lettre");
  });

  it("nouvelle version avec consigne : part de la version affichée", async () => {
    mockGet([letter(11, 1)]);
    POST.mockResolvedValue({ data: letter(12, 2, { instruction: "plus court", name: "Plus courte" }) });
    const wrapper = await mountView();
    await wrapper.find("[data-test=prep-revise] [data-test=composer-input]").setValue("plus court");
    await wrapper.find("[data-test=prep-revise] [data-test=composer-send]").trigger("click");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toEqual({ language: null, instruction: "plus court", base_draft_id: 11, modele: "moderne" });
    expect(wrapper.find(".versions [aria-current=page] .grouped-row-title").text()).toBe("Plus courte");
  });

  it("les retouches proposées : « Plus court » part en consigne ; plus de puce « En allemand » (9 novembre, §2.2 et §9)", async () => {
    mockGet([letter(11, 1)]);
    POST.mockResolvedValue({ data: letter(12, 2, { instruction: "Plus court" }) });
    const wrapper = await mountView();
    const chips = () => wrapper.findAll("[data-test=prep-revise] .suggestion-chips button");
    await chips().find((b) => b.text() === "Plus court")!.trigger("click");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toMatchObject({ instruction: "Plus court", base_draft_id: 11 });
    expect(chips().map((b) => b.text())).not.toContain("En allemand");
  });

  it("la lettre s’affiche relue : « Relue : 6/7 », le détail avec ses pastilles, « Relecture… »", async () => {
    mockGet([letter(11, 1)]);
    const criteria = [
      ["accroche", "Accroche", true],
      ["pertinence", "Pertinence", true],
      ["precision", "Précision", false],
      ["longueur", "Longueur", true],
      ["conclusion", "Conclusion", true],
      ["invention", "Aucune invention", true],
      ["regles", "Règles", true],
    ].map(([key, label, ok]) => ({ key, label, ok, reason: ok ? "Bien." : "Peu de chiffres." }));
    let release: (value: unknown) => void = () => undefined;
    POST.mockImplementation((path: string) =>
      path === "/api/letters/{draft_id}/review"
        ? new Promise((resolve) => {
            release = resolve;
          })
        : Promise.resolve({ data: letter(12, 2, { instruction: "plus court" }) }),
    );
    const wrapper = await mountView();
    await wrapper.find("[data-test=prep-revise] [data-test=composer-input]").setValue("plus court");
    await wrapper.find("[data-test=prep-revise] [data-test=composer-send]").trigger("click");
    await flushPromises();
    // Pendant la relecture, le bouton le dit.
    expect(wrapper.find("[data-test=write]").text()).toContain("Relecture…");
    release({ data: letter(12, 2, { instruction: "plus court", review: { criteria, corrected: true } }) });
    await flushPromises();
    const line = wrapper.find("[data-test=review-line]");
    expect(line.attributes("aria-live")).toBe("polite");
    expect(line.text()).toBe("Relue : 6/7. À renforcer : précision.");
    // Sur ordinateur (§2.2) : la ligne Relecture de « Ta candidature » ouvre le panneau, le point à renforcer d'abord.
    const row = wrapper.get("[data-test=review-open]");
    expect(row.text()).toContain("6 sur 7, 1 point à renforcer");
    expect(row.find(".prep-file-sub").classes()).toContain("todo");
    await row.trigger("click");
    const sheet = wrapper.get("[data-test=review-sheet]");
    expect(sheet.findAll("h3").map((h) => h.text())).toEqual(["À renforcer · 1", "Vérifié · 6"]);
    expect(sheet.get("[data-test=review-precision]").text()).toContain("Peu de chiffres.");
    expect(sheet.text()).toContain("corrigée une fois");
  });

  it("consigne hors de portée : une ligne sous la consigne, gardée, pas de nouvelle version", async () => {
    mockGet([letter(11, 1)]);
    POST.mockResolvedValue({
      data: undefined,
      error: { detail: "consigne_refusee" },
      response: { status: 422 },
    });
    const wrapper = await mountView();
    await wrapper.find("[data-test=prep-revise] [data-test=composer-input]").setValue("change mon téléphone");
    await wrapper.find("[data-test=prep-revise] [data-test=composer-send]").trigger("click");
    await vi.waitFor(() => expect(wrapper.find("[data-test=instruction-note]").text()).not.toBe(""));
    const note = wrapper.find("[data-test=instruction-note]");
    expect(note.attributes("aria-live")).toBe("polite");
    expect(note.text()).toBe("Cette consigne ne peut pas s’appliquer à la lettre. Change-la, ou rédige une nouvelle version.");
    expect(wrapper.find<HTMLTextAreaElement>("[data-test=prep-revise] [data-test=composer-input]").element.value).toBe("change mon téléphone");
    expect(wrapper.findAll("[data-test=version]")).toHaveLength(0);
  });

  it("erreur de l’API : message lisible", async () => {
    mockGet([]);
    POST.mockResolvedValue({ data: undefined, error: { detail: "ia_plafond" } });
    const wrapper = await mountView();
    await wrapper.find("[data-test=write]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[role=alert]").text()).toBe("Le plafond de l’IA de ce mois est atteint. Réessaie le mois prochain.");
  });

  it("coordonnées manquantes : renvoie vers les Réglages", async () => {
    const incomplete = letter(11, 1);
    incomplete.document.missing_identity = ["NPA", "localité"] as never[];
    mockGet([incomplete]);
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=missing-identity]").text()).toContain("NPA, localité");
  });
});

describe("barre de candidature", () => {
  it("postuler, télécharger, puis marquer comme envoyée sans quitter la page", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}"
            ? offer
            : path === "/api/offers/{offer_id}/letters"
              ? [letter(11, 1, { read_at: "2026-10-05T09:00:00Z" })]
              : path === "/api/offers/{offer_id}/cvs"
                ? [{ id: 31, version: 1, created_at: "2026-10-05T08:00:00Z", edited_at: null }]
                : path === "/api/offers/{offer_id}/application-prefill"
                  ? {
                      offer_id: 7,
                      sent_at: "2026-10-05",
                      method: "electronique",
                      assigned_by_orp: false,
                      company: "Acme SA",
                      job_title: "Ingénieur DevOps junior",
                      application_url: "https://acme.example/jobs/1",
                    }
                  : [],
      }),
    );
    POST.mockResolvedValue({ data: { id: 5, company: "Acme SA", orp_month: "2026-10" } });
    const letterTab = await mountView();
    // Trois onglets numérotés (docs/47) : lettre et CV faits, cochés ; plus de barre du haut.
    expect(letterTab.find("[data-test=tab-letter] [data-test=step-done]").exists()).toBe(true);
    expect(letterTab.find("[data-test=tab-cv] [data-test=step-done]").exists()).toBe(true);
    // Une seule étape « courante » pour les lecteurs d'écran (WCAG 4.1.2, audit du 22.10.2026).
    const current = letterTab.findAll("[aria-current]").filter((a) => !a.element.closest("dialog"));
    expect(current.map((a) => a.attributes("data-test"))).toEqual(["tab-letter"]);
    expect(letterTab.find("[data-test=tab-letter]").attributes("aria-current")).toBe("step");
    expect(letterTab.find("[data-test=apply-bar]").exists()).toBe(false);
    expect(letterTab.find("[data-test=pdf]").text()).toBe("Lettre (PDF)");
    expect(letterTab.find("[data-test=save-letter]").exists()).toBe(false);
    letterTab.unmount();

    const wrapper = await mountView("/offres/7/preparer?doc=postuler");
    // Le retour à l'offre, toujours possible (C1) ; sur ordinateur, le poste en titre (lot 15.1), « Ma candidature »
    // seulement dans le titre de l'onglet.
    expect(wrapper.find("[data-test=back-to-offer]").attributes("href")).toBe("/candidatures/offres/7");
    expect(wrapper.find("h1").text()).toBe(offer.title);
    expect(wrapper.find("[data-test=prep-offer-title]").text()).toBe(offer.title);
    expect(document.title).toBe(`Ma candidature · ${offer.title} · jobA1`);
    // La ligne de l'entreprise, sans le canton (maquette : « Alpstack · Lausanne »).
    expect(wrapper.find(".prep-desk-title p").text()).toMatch(/· Lausanne$/);
    const steps = wrapper.find("[data-test=apply-steps]");
    // Postuler (C7) : où l'annonce se postule, les pièces, ce qu'on recopie, puis un contact dans la fiche.
    // Sur ordinateur (§2.4) : « Où postuler » en capitales, le site en titre.
    expect(steps.findAll("h2").filter((h) => !h.element.closest("dialog")).map((h) => h.text())).toEqual([
      "Chez l’employeur",
      "À recopier sur le formulaire",
    ]);
    expect(steps.find("[data-test=apply-where] .apply-cap").text()).toBe("Où postuler");
    expect(steps.find("[data-test=sheet-letter]").text()).toBe("Lettre.pdf");
    expect(steps.find("[data-test=download-all]").text()).toBe("Tout télécharger");
    // La coche après le téléchargement (Kevin, 16.11) : « Tout télécharger » coche les deux, le nom le dit.
    expect(steps.find("[data-test=sheet-letter] .icon-download").exists()).toBe(true);
    expect(steps.find("[data-test=sheet-letter]").attributes("aria-label")).toBeUndefined();
    // Le fichier bien arrivé (useFileDownloads, monté par l'appli) : « file-done » sur chaque lien.
    for (const link of steps.findAll(".apply-attach a[download]")) link.element.dispatchEvent(new CustomEvent("file-done"));
    await flushPromises();
    expect(steps.find("[data-test=sheet-letter] .icon-done").exists()).toBe(true);
    expect(steps.find("[data-test=sheet-letter] .icon-download").exists()).toBe(false);
    expect(steps.find("[data-test=sheet-letter]").attributes("aria-label")).toBe("Lettre.pdf, téléchargée");
    expect(steps.find("[data-test=sheet-cv]").attributes("aria-label")).toBe("CV.pdf, téléchargé");
    expect(JSON.parse(localStorage.getItem("jobA1.telecharges") ?? "[]")).toEqual(expect.arrayContaining(["cv-31"]));
    localStorage.removeItem("jobA1.telecharges");
    expect(steps.find("[data-test=sheet-cv]").attributes("href")).toBe("/api/cvs/31/pdf?modele=moderne");
    // Sur ordinateur, pas de ligne « Modèle … » (maquette téléphone seulement).
    expect(steps.find("[data-test=apply-template-note]").exists()).toBe(false);
    // Le contact passe dans la carte Entreprise, à droite : une ligne qui ouvre le panneau des contacts.
    expect(steps.find("[data-test=find-contact]").exists()).toBe(false);
    expect(steps.find("[data-test=contacts-open]").text()).toContain("Trouver un contact chez Acme SA");
    expect(steps.find("[data-test=contacts-open]").attributes("aria-haspopup")).toBe("dialog");
    expect(steps.find("[data-test=apply-after]").text()).toContain("relancer dans 7 jours");
    // Les actions au pied de la carte « Où postuler », pas dans une barre à part.
    expect(steps.find("[data-test=apply-where] [data-test=apply]").exists()).toBe(true);
    // D'abord le formulaire, seul bouton plein (docs/29 §1.3) ; une fois ouvert, « J'ai postulé » (C8).
    const apply = steps.find("[data-test=apply]");
    expect(apply.attributes("href")).toBe("https://acme.example/jobs/1");
    expect(apply.classes()).toContain("primary-link");
    expect(wrapper.findAll(".primary, .primary-link")).toHaveLength(1);
    expect(steps.find("[data-test=mark-applied]").exists()).toBe(false);
    // Déjà postulé ailleurs (e-mail, téléphone, page rechargée) : un lien tertiaire, pas un second bouton plein.
    expect(steps.find("[data-test=already-applied]").text()).toContain("J’ai déjà postulé");
    expect(steps.find("[data-test=already-applied]").classes()).toContain("link");
    apply.element.addEventListener("click", (event) => event.preventDefault());
    await apply.trigger("click");
    expect(steps.find("[data-test=apply]").text()).toBe("Rouvrir le site de l’employeur (nouvel onglet)");
    expect(steps.find("[data-test=already-applied]").exists()).toBe(false);
    expect(wrapper.findAll(".primary, .primary-link")).toHaveLength(1);

    // « J'ai postulé » enregistre tout de suite, avec les valeurs de l'annonce et la date du jour.
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}/application-prefill"
            ? { offer_id: 7, sent_at: "2026-10-05", method: "electronique", company: "Acme SA", job_title: "Ingénieur DevOps junior", application_url: "https://acme.example/jobs/1" }
            : path === "/api/orp"
              ? { count: 9, target: 10 }
              : null,
      }),
    );
    POST.mockResolvedValue({ data: { id: 5, company: "Acme SA", job_title: "Ingénieur DevOps junior", sent_at: "2026-10-05", orp_month: "2026-10" } });
    await steps.find("[data-test=mark-applied]").trigger("click");
    await flushPromises();
    const [path, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(path).toBe("/api/applications");
    expect(opts.body).toMatchObject({ offer_id: 7, sent_at: "2026-10-05", application_url: "https://acme.example/jobs/1" });

    // « Candidature envoyée. » (maquette CandidatureEnvoyee, §15) à la place de la page : la scène « envoyee »,
    // ce qui compte pour l'ORP, « Voir mes candidatures », « Préparer la prochaine », « Je n'ai pas postulé ».
    const done = wrapper.find("[data-test=sent-moment]");
    expect(done.find("h1").text()).toBe("Candidature envoyée.");
    expect(done.find("[role=status]").exists()).toBe(true);
    expect(done.find("[data-illustration=troupe]").attributes("data-scene")).toBe("envoyee");
    expect(done.find("[data-mood-animation]").exists()).toBe(false);
    expect(done.text()).toContain("Ingénieur DevOps junior chez Acme SA. Elle compte pour l’ORP : 9 recherches sur 10 ce mois.");
    expect(done.find("[data-test=sent-follow-up]").exists()).toBe(false);
    expect(done.find("[data-test=sent-applications]").attributes("href")).toBe("/candidatures/suivi");
    expect(done.find("[data-test=next-offer]").attributes("href")).toBe("/candidatures/offres");
    expect(wrapper.find("[data-test=apply-steps]").exists()).toBe(false);

    // « Je n'ai pas postulé » (décision du 18.12) : demande sur place, puis la candidature part tout de suite.
    expect(done.find("[data-test=cancel-applied]").text()).toBe("Je n’ai pas postulé");
    await done.find("[data-test=cancel-applied]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm] .inline-confirm-question").text()).toBe("Retirer cette candidature ?");
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=cancel-applied]").exists()).toBe(true);
    expect(DELETE).not.toHaveBeenCalled();
    DELETE.mockResolvedValueOnce({ response: { ok: false } });
    await wrapper.find("[data-test=cancel-applied]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=sent-moment]").exists()).toBe(true);
    expect(wrapper.find("[data-test=cancel-applied-error]").text()).toBe("Retrait impossible : réessaie dans un instant.");
    DELETE.mockResolvedValue({ response: { ok: true } });
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/applications/{application_id}", { params: { path: { application_id: 5 } } });
    expect(useUndo().pending.value).toBeNull();
    expect(wrapper.find("[data-test=sent-moment]").exists()).toBe(false);
    expect(wrapper.find("[data-test=mark-applied]").exists()).toBe(false);
    expect(wrapper.find("[data-test=apply]").classes()).toContain("primary-link");
    expect(wrapper.find("[data-test=toast]").text()).toContain("Candidature retirée");
  });

  it("« C’est fait ! » remplace « Candidature notée » quand l’envoi atteint l’objectif, une fois par mois (B10)", async () => {
    localStorage.clear();
    const orp = { month: "2026-10", count: 10, target: 10, rows: [], holder: { name: "Kevin", address: null }, searches: [], changed_after_submit: false };
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}"
            ? offer
            : path === "/api/offers/{offer_id}/application-prefill"
              ? { offer_id: 7, sent_at: "2026-10-05", method: "electronique", company: "Acme SA", job_title: "Ingénieur DevOps junior" }
              : path === "/api/orp"
                ? orp
                : [],
      }),
    );
    POST.mockResolvedValue({ data: { id: 5, company: "Acme SA", job_title: "Ingénieur DevOps junior", sent_at: "2026-10-05", orp_month: "2026-10" } });
    const wrapper = await mountView("/offres/7/preparer?doc=postuler");
    await wrapper.find("[data-test=already-applied]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=sent-moment]").exists()).toBe(false);
    expect(wrapper.find("[data-test=goal-reached] h1").text()).toBe("C’est fait !");
    // Retenu sur l'appareil, avec la même clé que la carte de l'Accueil.
    expect(localStorage.getItem("jobA1.orp-goal.2026-10")).toBe("1");

    // « Je n'ai pas postulé » : l'objectif n'est plus atteint, la fête pourra revenir.
    DELETE.mockResolvedValue({ response: { ok: true } });
    await wrapper.find("[data-test=cancel-applied]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=goal-reached]").exists()).toBe(false);
    expect(localStorage.getItem("jobA1.orp-goal.2026-10")).toBeNull();

    // L'envoi retiré, l'objectif n'est plus atteint : la fête revient au prochain envoi, puis plus ce mois-ci.
    const again = await mountView("/offres/7/preparer?doc=postuler");
    await again.find("[data-test=already-applied]").trigger("click");
    await flushPromises();
    expect(again.find("[data-test=goal-reached]").exists()).toBe(true);
    const third = await mountView("/offres/7/preparer?doc=postuler");
    await third.find("[data-test=already-applied]").trigger("click");
    await flushPromises();
    expect(third.find("[data-test=goal-reached]").exists()).toBe(false);
    expect(third.find("[data-test=sent-moment] h1").text()).toBe("Candidature envoyée.");
    localStorage.clear();
  });

  it("« J’ai déjà postulé » enregistre l’envoi sans rouvrir le formulaire", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}"
            ? offer
            : path === "/api/offers/{offer_id}/application-prefill"
              ? { offer_id: 7, sent_at: "2026-10-05", method: "electronique", company: "Acme SA", job_title: "Ingénieur DevOps junior" }
              : path === "/api/orp"
                ? { count: 3, target: null }
                : [],
      }),
    );
    POST.mockResolvedValue({ data: { id: 5, company: "Acme SA", job_title: "Ingénieur DevOps junior", sent_at: "2026-10-05", orp_month: "2026-10" } });
    const wrapper = await mountView("/offres/7/preparer?doc=postuler");
    await wrapper.find("[data-test=already-applied]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/applications", { body: expect.objectContaining({ offer_id: 7, sent_at: "2026-10-05" }) });
    expect(wrapper.find("[data-test=sent-moment] h1").text()).toBe("Candidature envoyée.");
    expect(wrapper.find("[data-test=sent-orp]").text()).toBe("3 recherches");
  });

  it("une candidature déjà envoyée : « Envoyée le … » et le lien vers le suivi, plus d’étape « Suivre » (Q1)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}"
            ? { ...offer, status: "applied" }
            : path === "/api/applications"
              ? [{ id: 5, sent_at: "2026-10-05" }]
              : [],
      }),
    );
    const wrapper = await mountView("/offres/7/preparer?doc=suivre");
    expect(wrapper.find("[data-test=applied-notice]").text()).toBe("Envoyée le 5 octobre. Voir le suivi");
    expect(wrapper.find("[data-test=tab-follow]").exists()).toBe(false);
    expect(wrapper.find("[data-test=tab-apply]").attributes("aria-current")).toBe("step");
    expect(wrapper.find("[data-test=tab-apply] [data-test=step-done]").exists()).toBe(true);
    expect(wrapper.find("[data-test=mark-applied]").exists()).toBe(false);
  });
});

describe("Ma candidature sur téléphone (maquette Preparer, étape 7a)", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("avant l’offre : la ligne de l’offre en blocs, les étapes déjà là, la lettre en blocs sur la feuille (planche MaCandidatureChargement du 17.12)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("599px") || media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    let answer: (() => void) | undefined;
    mockGet([letter(11, 1)]);
    const fallback = GET.getMockImplementation()!;
    GET.mockImplementation((path: string, ...rest: unknown[]) =>
      path === "/api/offers/{offer_id}" ? new Promise((resolve) => (answer = () => resolve({ data: offer }))) : fallback(path, ...rest),
    );
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=prep-offer-loading]").exists()).toBe(true);
    expect(wrapper.find("[data-test=prep-offer]").exists()).toBe(false);
    expect(wrapper.findAll(".step-tabs")).toHaveLength(1);
    const letterLoading = wrapper.find(".prep-letter-loading");
    expect(letterLoading.exists()).toBe(true);
    expect(letterLoading.attributes("role")).toBe("status");
    expect(letterLoading.find(".prep-sk-page").exists()).toBe(true);
    expect(letterLoading.find("fieldset").attributes("disabled")).toBeDefined();
    expect(letterLoading.find(".prep-bar button").attributes("disabled")).toBeDefined();
    answer?.();
    await flushPromises();
    expect(wrapper.find("[data-test=prep-offer-loading]").exists()).toBe(false);
    expect(wrapper.find(".prep-letter-loading").exists()).toBe(false);
    expect(wrapper.find("[data-test=prep-offer]").exists()).toBe(true);
  });

  it("une seule tête : celle du téléphone, sans l’en-tête de l’ordinateur, pour un compte hors démo (17.12)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("599px") || media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    const wrapper = await mountView();
    expect(wrapper.find(".prep-head").exists()).toBe(true);
    expect(wrapper.find("[data-test=prep-desk-head]").exists()).toBe(false);
    expect(wrapper.findAll("[data-test=back-to-offer]")).toHaveLength(1);
    expect(wrapper.findAll(".step-tabs")).toHaveLength(1);
  });

  it("un seul bouton plein en bas ; la langue choisie dans la feuille le change en « Rédiger à nouveau en allemand » (C3, §9)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("599px") || media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1), letter(12, 2, { instruction: "plus court", read_at: "2026-10-05T09:00:00Z" })]);
    POST.mockResolvedValue({ data: letter(13, 3, { language: "de" }) });
    const wrapper = await mountView();
    const bar = wrapper.find("[data-test=bottom-bar]");
    // Rien à rédiger : un seul bouton, « J'ai relu, continuer ».
    expect(bar.find("[data-test=next-step]").text()).toBe("J’ai relu, continuer");
    expect(bar.find("[data-test=write]").exists()).toBe(false);
    expect(wrapper.findAll(".primary, .primary-link")).toHaveLength(1);
    // En-tête : plus d'anneau de note (§9).
    expect(wrapper.find("[data-test=prep-offer] .score-ring").exists()).toBe(false);
    // La carte de la lettre : le titre, « Moderne · Français » dessous et « Changer » ; plus de FR / DE / EN à l'écran.
    const card = wrapper.find("[data-test=letter-card]");
    expect(card.find("h2").text()).toBe("Lettre de motivation");
    expect(card.get("[data-test=layout-summary]").text()).toBe("Moderne · Français");
    expect(card.find(".doc-language").exists()).toBe(false);
    expect(wrapper.find("[data-test=template-row]").exists()).toBe(false);
    const change = card.get("[data-test=layout-change]");
    expect(change.text()).toBe("Changer");
    expect(change.attributes("aria-haspopup")).toBe("dialog");
    expect(card.find("[data-test=edit-text]").exists()).toBe(false);
    // Les cartes de côté laissent place au « ⋯ » de la tête (versions et téléchargement).
    expect(wrapper.find("[data-test=download-card]").exists()).toBe(false);
    await wrapper.find("[data-test=versions-open]").trigger("click");
    const versions = wrapper.find("[data-test=versions-sheet]");
    expect(versions.findAll("[data-test=sheet-version]")).toHaveLength(2);
    expect(versions.find("[data-test=pdf]").text()).toContain("Lettre (PDF)");
    // La feuille : la langue en trois boutons en toutes lettres. Choisir ne rédige rien ; le bouton plein le propose.
    await change.trigger("click");
    const sheet = wrapper.get("[data-test=layout-sheet]");
    const pills = sheet.findAll("[data-test^=language-][role=radio]");
    expect(pills.map((b) => b.text())).toEqual(["Français", "Deutsch", "English"]);
    expect(sheet.get("[data-test=language-fr]").attributes("aria-checked")).toBe("true");
    await sheet.get("[data-test=language-de]").trigger("click");
    expect(POST).not.toHaveBeenCalled();
    expect(card.get("[data-test=layout-summary]").text()).toBe("Moderne · Deutsch");
    expect(bar.find("[data-test=write]").text()).toContain("Rédiger à nouveau en allemand");
    await bar.find("[data-test=write]").trigger("click");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toMatchObject({ language: "de" });
  });

  it("les puces de retouche n’apparaissent qu’avec le focus dans la zone de saisie ; l’aperçu passe de 384 à 300 px (§9)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    const wrapper = await mountView();
    const revise = wrapper.get("[data-test=prep-revise]");
    const preview = () => wrapper.get("[data-test=letter-card] [data-test=doc-preview]");
    expect(revise.text()).not.toContain("Retoucher la lettre");
    expect(revise.find(".suggestion-chips").exists()).toBe(false);
    expect(preview().classes()).toContain("doc-preview-tall");
    expect(preview().classes()).not.toContain("doc-preview-composing");
    await revise.get("[data-test=composer-input]").trigger("focusin");
    expect(revise.findAll(".suggestion-chips button").map((b) => b.text())).toEqual(["Plus court", "Plus formel"]);
    expect(preview().classes()).toContain("doc-preview-composing");
    await revise.get("[data-test=composer-input]").trigger("focusout", { relatedTarget: null });
    expect(revise.find(".suggestion-chips").exists()).toBe(false);
  });

  it("« J’ai relu, continuer » : plus de case ; le bouton note la relecture et passe au CV (§9, C11)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    PUT.mockResolvedValue({ data: letter(11, 1, { read_at: "2026-10-05T09:00:00Z" }) });
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=letter-read]").exists()).toBe(false);
    expect(wrapper.find("[data-test=next-step-hint]").exists()).toBe(false);
    expect(wrapper.find("[data-test=tab-letter] [data-test=step-done]").exists()).toBe(false);
    // L'étape CV reste ouverte.
    expect(wrapper.find("[data-test=tab-cv]").attributes("href")).toContain("doc=cv");
    await wrapper.get("[data-test=bottom-bar] [data-test=next-step]").trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/letters/{draft_id}/read", { params: { path: { draft_id: 11 } }, body: { read: true } });
    expect(wrapper.vm.$router.currentRoute.value.query.doc).toBe("cv");
    expect(wrapper.find("[data-test=tab-letter] [data-test=step-done]").exists()).toBe(true);
  });

  it("ordinateur (§2.2) : vignettes de modèle, carte « Ta candidature », « J’ai relu, continuer » dans la colonne de droite", async () => {
    mockGet([letter(11, 1)]);
    PUT.mockResolvedValue({ data: letter(11, 1, { read_at: "2026-10-05T09:00:00Z" }) });
    const wrapper = await mountView();
    const steps = wrapper.find("[data-test=prep-desk-head] .step-tabs");
    // Onglets en dossier (décision du 8.12, point 1) : rond numéroté et libellé, plus de « 1. Lettre ».
    expect(steps.classes()).toContain("folder-tabs");
    expect(steps.findAll(".folder-tab-label").map((l) => l.text())).toEqual(["Lettre", "CV", "Postuler"]);
    expect(steps.text()).not.toContain("1. Lettre");
    // Quatre vignettes de 48 × 64, une seule choisie.
    const thumbs = wrapper.findAll("[data-test=layout-card] .layout-card-thumbs button");
    expect(thumbs.map((b) => b.text())).toEqual(["Sobre", "Moderne", "Bandeau", "Classique"]);
    expect(thumbs.every((b) => b.find("svg[width='48'][height='64']").exists())).toBe(true);
    expect(thumbs.filter((b) => b.attributes("aria-pressed") === "true")).toHaveLength(1);
    // « Ta candidature » : Versions et CV adapté ; la retouche reste à gauche, sans le bouton.
    const file = wrapper.get("[data-test=prep-file]");
    expect(file.find("h2").text()).toBe("Ta candidature");
    expect(file.get("[data-test=versions-open]").text()).toContain("Versions · 1");
    expect(file.get("[data-test=cv-row]").text()).toContain("CV adapté");
    // §34 du 16.11 : la loupe de l'en-tête ouvre la recherche dans la lettre, qui passe en texte à lire.
    const search = wrapper.get("[data-test=letter-search-open]");
    expect(search.attributes("aria-label")).toBe("Chercher dans la lettre");
    await search.trigger("click");
    expect(wrapper.get("[data-test=doc-search-input]").attributes("aria-label")).toBe("Chercher dans la lettre");
    expect(wrapper.get("[data-test=letter]").classes()).toContain("doc-reading");
    await wrapper.get("[data-test=doc-search-close]").trigger("click");
    expect(wrapper.find("[data-test=doc-search]").exists()).toBe(false);
    expect(wrapper.find("[data-test=prep-desk-bottom] [data-test=letter-read]").exists()).toBe(false);
    expect(wrapper.find("[data-test=prep-desk-bottom] [data-test=composer-input]").exists()).toBe(true);
    const read = wrapper.get("[data-test=prep-aside] [data-test=letter-read]");
    expect(read.text()).toBe("J’ai relu, continuer");
    await read.trigger("click");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/letters/{draft_id}/read", { params: { path: { draft_id: 11 } }, body: { read: true } });
    expect(wrapper.vm.$router.currentRoute.value.query.doc).toBe("cv");
  });

  it("ordinateur (§9 du 14.11) : l'anneau seul, nommé avec la note, ouvre le panneau Compatibilité", async () => {
    const scored = { ...offer, score: 80, strengths: [{ text: "Kubernetes : 40 services" }], gaps: [{ text: "Allemand : B2 demandé" }] };
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/offers/{offer_id}" ? scored : path === "/api/offers/{offer_id}/letters" ? [letter(11, 1)] : path === "/api/letters/{draft_id}/page" ? FITS : [] }),
    );
    const wrapper = await mountView();
    const score = wrapper.get("[data-test=prep-score]");
    expect(score.text()).not.toContain("Proche de ton profil");
    expect(score.text()).not.toContain("Voir la compatibilité");
    expect(score.attributes("aria-label")).toBe("Compatibilité, Proche de ton profil : 80 sur 100, voir le détail");
    expect(score.attributes("aria-haspopup")).toBe("dialog");
    await score.trigger("click");
    await flushPromises(); // le panneau se charge à sa première ouverture
    const sheet = wrapper.get("[data-test=compat-sheet]");
    expect(sheet.text()).toContain("Kubernetes");
    expect(sheet.text()).toContain("B2 demandé");
  });

  it("ordinateur (§2.2) : sans lettre, la page A4 grisée et la carte « Pas encore de lettre » avec « Générer la lettre »", async () => {
    mockGet([]);
    const wrapper = await mountView();
    const empty = wrapper.get("[data-test=no-letter]");
    expect(empty.text()).toContain("Pas encore de lettre pour cette offre");
    expect(empty.get("[data-test=write]").text()).toContain("Générer la lettre");
    expect(wrapper.find("[data-test=prep-file]").exists()).toBe(false);
  });

  it("« Préparer ma candidature » (§7 n° 1, §7.1) : la lettre s’écrit dès l’arrivée, le CV adapté en même temps", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/offers/{offer_id}"
            ? offer
            : path === "/api/letters/{draft_id}/page"
              ? FITS
              : path === "/api/profile-chunks"
                ? [{ id: 1, title: "Vente", active: true }]
                : path === "/api/identity"
                  ? IDENTITY
                  : [],
      }),
    );
    POST.mockImplementation(() => new Promise(() => {}));
    const wrapper = await mountView("/offres/7/preparer?ecrire=1");
    const paths = POST.mock.calls.map((call) => call[0]);
    expect(paths).toContain("/api/offers/{offer_id}/letters");
    expect(paths).toContain("/api/offers/{offer_id}/cvs");
    // Le lancement ne se refait pas au rechargement de la page.
    expect(wrapper.vm.$router.currentRoute.value.query.ecrire).toBeUndefined();
    const band = wrapper.get("[data-test=letter-writing] [role=status]");
    expect(band.text()).toContain("J’écris ta lettre… environ 20 secondes");
    expect(band.text()).toContain("Le CV adapté se prépare en même temps");
    const file = wrapper.get("[data-test=prep-file]");
    expect(file.get("[data-test=letter-row]").text()).toContain("En cours d’écriture");
    expect(file.get("[data-test=cv-row]").text()).toContain("En préparation");
    expect(wrapper.get("[data-test=letter-read]").attributes("disabled")).toBeDefined();
    // Puces et saisie grisées, hors d'atteinte tant que la lettre n'est pas écrite.
    const bottom = wrapper.get("[data-test=prep-desk-bottom]");
    expect(bottom.attributes("inert")).toBeDefined();
    expect(bottom.get("[data-test=composer-input]").attributes("placeholder")).toBe("Tu pourras retoucher la lettre dès qu’elle est écrite");
  });

  // CV adapté préparé avec la lettre (Kevin, 8.12, docs/decisions/2026-12-08-preparer-etapes-langue-cv.md, point 4).
  describe("CV adapté préparé avec la lettre (décision du 8.12)", () => {
    // Aucun CV adapté encore pour l'offre (mockGet renvoie sinon une liste non vide).
    function noCvYet(): void {
      mockGet([]);
      const base = GET.getMockImplementation()!;
      GET.mockImplementation((path: string) => (path === "/api/offers/{offer_id}/cvs" ? Promise.resolve({ data: [] }) : base(path)));
    }
    function cvPending(): void {
      POST.mockImplementation((path: string) =>
        path === "/api/offers/{offer_id}/cvs" ? new Promise(() => {}) : Promise.resolve({ data: path === "/api/offers/{offer_id}/letters" ? letter(11, 1) : null }),
      );
    }

    it("« Générer la lettre » lance aussi le CV adapté ; la lettre s’affiche sans attendre le CV", async () => {
      noCvYet();
      cvPending();
      const wrapper = await mountView();
      await wrapper.find("[data-test=write]").trigger("click");
      await flushPromises();
      const paths = POST.mock.calls.map((call) => call[0]);
      expect(paths).toContain("/api/offers/{offer_id}/letters");
      expect(paths.filter((p) => p === "/api/offers/{offer_id}/cvs")).toHaveLength(1);
      // Le CV n'a pas répondu : la lettre est là quand même.
      expect(wrapper.find("[data-test=letter]").text()).toContain("Objet :");
      expect(wrapper.get("[data-test=cv-row]").text()).toContain("En préparation");
    });

    it("l’étape 2 ouverte avant la fin : l’état de chargement du CV", async () => {
      noCvYet();
      cvPending();
      const wrapper = await mountView();
      await wrapper.find("[data-test=write]").trigger("click");
      await flushPromises();
      await wrapper.vm.$router.push("/offres/7/preparer?doc=cv");
      await flushPromises();
      await vi.dynamicImportSettled();
      await flushPromises();
      expect(wrapper.find("[data-test=cv-writing]").exists()).toBe(true);
      expect(wrapper.find("[data-test=no-cv]").exists()).toBe(false);
    });

    it("formule du mois épuisée pour les CV : aucun appel pour le CV avant l’étape 2", async () => {
      const plan = { unlimited: false, usage: [{ key: "cv", label: "CV adaptés", used: 3, limit: 3 }] };
      noCvYet();
      const base = GET.getMockImplementation()!;
      GET.mockImplementation((path: string) => (path === "/api/plan" ? Promise.resolve({ data: plan }) : base(path)));
      await usePlan().refresh();
      cvPending();
      const wrapper = await mountView();
      await wrapper.find("[data-test=write]").trigger("click");
      await flushPromises();
      const paths = POST.mock.calls.map((call) => call[0]);
      expect(paths).toContain("/api/offers/{offer_id}/letters");
      expect(paths).not.toContain("/api/offers/{offer_id}/cvs");
      // La formule partagée revient à « sans limite » pour les tests suivants.
      GET.mockImplementation((path: string) => Promise.resolve({ data: path === "/api/plan" ? { unlimited: true, usage: [] } : [] }));
      await usePlan().refresh();
    });
  });

  it("sans ?ecrire=1, rien ne part tout seul", async () => {
    mockGet([]);
    await mountView();
    expect(POST).not.toHaveBeenCalled();
  });

  it("ordinateur (§7.3) : la lettre en échec, « La lettre n’a pas pu être écrite » et « Réessayer »", async () => {
    mockGet([]);
    POST.mockResolvedValue({ error: { detail: "ia_indisponible" }, response: { status: 502 } });
    const wrapper = await mountView();
    await wrapper.get("[data-test=write]").trigger("click");
    await flushPromises();
    const failed = wrapper.get("[data-test=letter-failed]");
    expect(failed.text()).toContain("La lettre n’a pas pu être écrite");
    expect(failed.text()).toContain("Rien n’est perdu");
    expect(failed.get("[data-test=write]").text()).toContain("Réessayer");
  });

  it("sans bloc de profil : « Il manque ton profil » et « Ajouter une expérience » au lieu de « Réessayer »", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/offers/{offer_id}" ? offer : path === "/api/letters/{draft_id}/page" ? FITS : [] }),
    );
    const wrapper = await mountView("/offres/7/preparer?ecrire=1");
    // Rien ne part : la lettre ne pourrait pas s'écrire.
    expect(POST).not.toHaveBeenCalled();
    const card = wrapper.get("[data-test=no-profile]");
    expect(card.text()).toContain("Il manque ton profil");
    expect(card.find("[data-test=write]").exists()).toBe(false);
    // Le formulaire des premiers pas s'ouvre en panneau (PR 17, point 5), la page reste là.
    await card.get("[data-test=no-profile-link]").trigger("click");
    await flushPromises();
    expect(wrapper.vm.$router.currentRoute.value.path).toBe("/offres/7/preparer");
    expect(document.body.querySelector("[data-test=completion-experiences]")).not.toBeNull();
    wrapper.unmount();
  });

  it("coordonnée manquante : « Tes coordonnées » ne demande que les champs vides, puis la lettre s’écrit (§72o)", async () => {
    mockGet([]);
    const base = GET.getMockImplementation()!;
    GET.mockImplementation((path: string, ...rest: unknown[]) =>
      path === "/api/identity"
        ? Promise.resolve({ data: { ...IDENTITY, street: null } })
        : path === "/api/documents"
          ? Promise.resolve({ data: [] })
          : base(path, ...rest),
    );
    POST.mockImplementation(() => new Promise(() => {}));
    PUT.mockResolvedValue({ data: {}, response: { ok: true } });
    const wrapper = await mountView();
    await wrapper.get("[data-test=write]").trigger("click");
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 0));
      await flushPromises();
    }
    await flushPromises();
    expect(POST).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(last("letter-identity")).toBeTruthy(), { timeout: 3000 });
    const sheet = last("letter-identity").closest("[role=dialog]")!;
    expect(sheet.textContent).toContain("Tes coordonnées");
    expect(sheet.textContent).not.toContain("Du CV");
    expect(sheet.querySelector("[data-test=letter-identity-name]")).toBeNull();
    expect(sheet.querySelector("[data-test=letter-identity-email]")).not.toBeNull();
    const street = last<HTMLInputElement>("letter-identity-street");
    street.value = "Rue du Test 1";
    street.dispatchEvent(new Event("input"));
    last<HTMLButtonElement>("letter-identity-save").click();
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/identity", { body: expect.objectContaining({ name: "Camille Exemple", street: "Rue du Test 1" }) });
    expect(POST.mock.calls.map((c) => c[0])).toContain("/api/offers/{offer_id}/letters");
    wrapper.unmount();
  });

  it("le CV a toutes les coordonnées : pas de feuille, elles sont enregistrées et la lettre s’écrit (§72o)", async () => {
    mockGet([]);
    const base = GET.getMockImplementation()!;
    GET.mockImplementation((path: string, ...rest: unknown[]) =>
      path === "/api/identity"
        ? Promise.resolve({ data: { name: "Camille Exemple" } })
        : path === "/api/documents"
          ? Promise.resolve({ data: [{ id: 4, kind: "cv", text_status: "ok" }] })
          : path === "/api/identity/from-document/{document_id}"
            ? Promise.resolve({ data: { street: "Rue du Test 1", postcode: "1020", city: "Renens", phone: "079 000 00 00" } })
            : base(path, ...rest),
    );
    POST.mockImplementation(() => new Promise(() => {}));
    PUT.mockResolvedValue({ data: {}, response: { ok: true } });
    const wrapper = await mountView();
    await wrapper.get("[data-test=write]").trigger("click");
    for (let i = 0; i < 5; i++) {
      await new Promise((r) => setTimeout(r, 0));
      await flushPromises();
    }
    await flushPromises();
    expect(document.body.querySelector("[data-test=letter-identity]")).toBeNull();
    expect(PUT).toHaveBeenCalledWith("/api/identity", {
      body: expect.objectContaining({ name: "Camille Exemple", street: "Rue du Test 1", city: "Renens", phone: "079 000 00 00" }),
    });
    expect(POST.mock.calls.map((c) => c[0])).toContain("/api/offers/{offer_id}/letters");
    wrapper.unmount();
  });

  it("le serveur répond « aucun bloc de profil actif » : la page envoie vers Profil", async () => {
    mockGet([]);
    POST.mockResolvedValue({ error: { detail: "aucun_bloc_actif" }, response: { status: 409 } });
    const wrapper = await mountView();
    await wrapper.get("[data-test=write]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=letter-failed]").exists()).toBe(false);
    expect(wrapper.get("[data-test=no-profile]").text()).toContain("Ajouter une expérience");
  });

  it("ordinateur (§2.3, §7.3) : sans CV adapté, la page grisée et « Ce CV » ; en échec, « Réessayer »", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({ data: path === "/api/offers/{offer_id}" ? offer : path === "/api/letters/{draft_id}/page" ? FITS : [] }),
    );
    POST.mockResolvedValue({ error: { detail: "ia_indisponible" } });
    const wrapper = await mountView("/offres/7/preparer?doc=cv");
    const empty = wrapper.get("[data-test=no-cv]");
    expect(empty.text()).toContain("Pas encore de CV adapté à cette offre");
    expect(empty.text()).toContain("Ton CV d’origine ne change pas.");
    expect(wrapper.get("[data-test=cv-side]").text()).toContain("Le CV adapté se prépare normalement pendant que tu relis la lettre.");
    expect(wrapper.get("[data-test=layout-note]").text()).toBe("Le CV suivra ce modèle.");
    await empty.get("[data-test=write-cv]").trigger("click");
    await flushPromises();
    const failed = wrapper.get("[data-test=cv-failed]");
    expect(failed.text()).toContain("Le CV adapté n’a pas pu être préparé");
    expect(failed.get("[data-test=write-cv]").text()).toContain("Réessayer");
  });

  it("« J’ai relu, continuer » refusé (démo) : le refus s’affiche et l’on reste sur la lettre", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    PUT.mockResolvedValue({ error: { detail: "demo_lecture_seule" } });
    const wrapper = await mountView();
    await wrapper.get("[data-test=bottom-bar] [data-test=next-step]").trigger("click");
    await flushPromises();
    expect(wrapper.get("[role=alert]").text()).toBe("Dans la démo, rien n’est enregistré.");
    expect(wrapper.vm.$router.currentRoute.value.query.doc).toBeUndefined();
  });

  it("le modèle (Kevin, 2026-11-05 ; feuille « Mise en page et langue », §9) : l’aperçu de la lettre et le PDF dans le modèle choisi", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    const wrapper = await mountView();
    // « Changer » ouvre la feuille ; plus de vignettes ni de carte « Mise en page » sur l'écran.
    await wrapper.get("[data-test=layout-change]").trigger("click");
    const sheet = wrapper.get("[data-test=layout-sheet]");
    const picker = sheet.find("[data-test=template-picker]");
    expect(sheet.text()).toContain("Mise en page et langue");
    expect(sheet.text()).toContain("Le même modèle s’applique à ta lettre et à ton CV.");
    expect(sheet.text()).toContain("Tient sur une page A4.");
    expect(sheet.text()).toContain("Langue de la lettre");
    expect(picker.classes()).toContain("tpl-picker-grid");
    expect(picker.findAll("[role=radio] .tpl-card-label").map((r) => r.text())).toEqual(["Sobre", "Moderne", "Bandeau", "Classique"]);
    // La vignette Classique porte les initiales de l'expéditeur, comme la maquette (« K D »).
    expect(picker.find("[data-test=template-classique] .tpl-thumb-initials").text()).toMatch(/^\p{Lu} \p{Lu}$/u);
    const preview = () => wrapper.find("[data-test=letter-card] [data-test=doc-preview]");
    expect(preview().attributes("data-template")).toBe("moderne");
    await picker.find("[data-test=template-bandeau]").trigger("click");
    expect(picker.find("[data-test=template-bandeau]").attributes("aria-checked")).toBe("true");
    expect(preview().attributes("data-template")).toBe("bandeau");
    expect(wrapper.get("[data-test=layout-summary]").text()).toBe("Bandeau · Français");
    expect(wrapper.find("[data-test=edit-text]").exists()).toBe(false);
    await wrapper.find("[data-test=versions-open]").trigger("click");
    expect(wrapper.find("[data-test=versions-sheet] [data-test=pdf]").attributes("href")).toBe("/api/letters/11/pdf?modele=bandeau");
    await picker.find("[data-test=template-moderne]").trigger("click");
  });

  it("Postuler, sur téléphone : « Modèle Moderne, en allemand. » sous Lettre.pdf, le vrai modèle et la vraie langue", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1, { language: "de" })]);
    const wrapper = await mountView("/offres/7/preparer?doc=postuler");
    const note = wrapper.find("[data-test=apply-where] [data-test=apply-template-note]");
    expect(note.text()).toBe("Modèle Moderne, en allemand.");
  });

  it("Postuler, sur téléphone : la barre du bas commune, « J'ai déjà postulé » à contour et l'annonce en plein (Kevin, 19.11)", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    const wrapper = await mountView("/offres/7/preparer?doc=postuler");
    const bar = wrapper.get("[data-test=bottom-bar]");
    expect(wrapper.findAll("[data-test=bottom-bar]")).toHaveLength(1);
    expect(bar.get("[data-test=apply]").classes()).toContain("bb-main");
    expect(bar.get("[data-test=already-applied]").classes()).toContain("bb-alt");
    expect(bar.get("[data-test=already-applied]").text()).toContain("J’ai déjà postulé");
  });

  it("sans lettre : l’aperçu vide du modèle à la place de « Aucune lettre »", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([]);
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=letter-card] [data-test=doc-preview-empty]").exists()).toBe(true);
    expect(wrapper.text()).not.toContain("Aucune lettre pour cette offre.");
  });

  it("sans lettre : « Rédiger la lettre », ou « Rédiger en anglais » une fois la langue choisie", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([]);
    const wrapper = await mountView();
    expect(wrapper.find("[data-test=bottom-bar] [data-test=write]").text()).toContain("Rédiger la lettre");
    await wrapper.find("[data-test=letter-card] [data-test=language-en]").trigger("click");
    expect(wrapper.find("[data-test=bottom-bar] [data-test=write]").text()).toContain("Rédiger en anglais");
  });
});

describe("« Pas vrai » (30.10.2026)", () => {
  afterEach(() => vi.unstubAllGlobals());
  function choose(wrapper: Awaited<ReturnType<typeof mountView>>, index: number, from: number, to: number) {
    const area = wrapper.findAll("[data-test=paragraph]")[index]!;
    const el = area.element as HTMLTextAreaElement;
    el.setSelectionRange(from, to);
    return area.trigger("select");
  }

  it("ordinateur : la sélection s’étend à la phrase, « Pas vrai », retirer, « Annuler » pendant 6 s", async () => {
    const two = letter(11, 1, {
      paragraphs: [
        { text: "Votre annonce a retenu mon attention.", chunk_ids: [] },
        { text: "J’administre un cluster K3s. Il tourne en production à l’État de Vaud.", chunk_ids: [1] },
      ],
    });
    mockGet([two]);
    POST.mockResolvedValue({ data: { letter: { ...two, paragraphs: [two.paragraphs[0], { text: "J’administre un cluster K3s.", chunk_ids: [1] }] }, claim_id: 5 } });
    const wrapper = await mountView();
    const text = two.paragraphs[1]!.text;
    await choose(wrapper, 1, text.indexOf("production"), text.indexOf("production") + 5);
    await wrapper.find("[data-test=false-claim]").trigger("click");
    await flushPromises(); // le panneau se charge à sa première ouverture
    const sheet = wrapper.find("[data-test=false-claim-sheet]");
    expect(sheet.find("[data-test=false-claim-quote]").text()).toBe("« Il tourne en production à l’État de Vaud. »");
    await sheet.find("[data-test=false-claim-confirm]").trigger("click");
    await flushPromises();
    // Retirée tout de suite à l'écran ; la demande part après 6 s, sauf « Annuler ».
    const area = () => wrapper.findAll("[data-test=paragraph]")[1]!.element as HTMLTextAreaElement;
    expect(area().value).toBe("J’administre un cluster K3s.");
    expect(POST).not.toHaveBeenCalled();
    await useUndo().undo();
    await flushPromises();
    expect(area().value).toBe(text);
    await choose(wrapper, 1, text.indexOf("production"), text.indexOf("production") + 5);
    await wrapper.find("[data-test=false-claim]").trigger("click");
    await flushPromises(); // le panneau se charge à sa première ouverture
    await wrapper.find("[data-test=false-claim-confirm]").trigger("click");
    await useUndo().flush();
    await flushPromises();
    expect(POST).toHaveBeenCalledWith(
      "/api/letters/{draft_id}/false-claim",
      expect.objectContaining({ body: { sentence: "Il tourne en production à l’État de Vaud.", mode: "remove" } }),
    );
  });

  it("une phrase qui est tout le paragraphe : le paragraphe disparaît, « Annuler » le remet", async () => {
    mockGet([letter(11, 1)]);
    const wrapper = await mountView();
    await choose(wrapper, 1, 0, 5);
    await wrapper.find("[data-test=false-claim]").trigger("click");
    await flushPromises(); // le panneau se charge à sa première ouverture
    await wrapper.find("[data-test=false-claim-confirm]").trigger("click");
    await flushPromises();
    // Aucun paragraphe vide ne reste à sa place.
    expect(wrapper.findAll("[data-test=paragraph]")).toHaveLength(1);
    expect(wrapper.findAll(".letter-paragraph")).toHaveLength(1);
    await useUndo().undo();
    await flushPromises();
    const texts = wrapper.findAll("[data-test=paragraph]").map((p) => (p.element as HTMLTextAreaElement).value);
    expect(texts).toEqual(["Votre annonce a retenu mon attention.", "J’administre un cluster K3s."]);
  });

  it("réécrire d’après le profil : une nouvelle version relue ; « Annuler » revient à l’ancienne", async () => {
    const first = letter(11, 1);
    mockGet([first]);
    const rewritten = letter(12, 2, { instruction: "Pas vrai : « J’administre un cluster K3s. »" });
    POST.mockImplementation((path: string) =>
      Promise.resolve({ data: path.endsWith("/review") ? rewritten : { letter: rewritten, claim_id: 7 } }),
    );
    DELETE.mockResolvedValue({ response: { ok: true } });
    const wrapper = await mountView();
    await choose(wrapper, 1, 0, 5);
    await wrapper.find("[data-test=false-claim]").trigger("click");
    await flushPromises(); // le panneau se charge à sa première ouverture
    await wrapper.find("[data-test=false-claim-rewrite] input").setValue(true);
    await wrapper.find("[data-test=false-claim-confirm]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith(
      "/api/letters/{draft_id}/false-claim",
      expect.objectContaining({ body: { sentence: "J’administre un cluster K3s.", mode: "rewrite" } }),
    );
    expect(POST).toHaveBeenCalledWith("/api/letters/{draft_id}/review", expect.anything());
    expect(wrapper.find(".versions [aria-current=page] .grouped-row-description").text()).toContain("Pas vrai");
    await useUndo().undo();
    await flushPromises();
    expect(DELETE).toHaveBeenCalledWith("/api/forbidden-claims/{claim_id}", { params: { path: { claim_id: 7 } } });
    expect(wrapper.find(".versions [aria-current=page] .grouped-row-description").text()).not.toContain("Pas vrai");
  });

  it("téléphone : toucher une phrase la choisit, « Pas vrai » remplace « Rédiger » dans le panneau", async () => {
    vi.stubGlobal("matchMedia", (media: string) => ({ matches: media.includes("599px") || media.includes("820px"), addEventListener() {}, removeEventListener() {} }));
    mockGet([letter(11, 1)]);
    const wrapper = await mountView();
    // Sur téléphone, la lettre est d'abord un aperçu dans le modèle ; touché, il ouvre la lettre entière.
    expect(wrapper.find("[data-test=paragraph]").exists()).toBe(false);
    await wrapper.find("[data-test=doc-preview]").trigger("click");
    const area = wrapper.findAll("[data-test=paragraph]")[1]!;
    (area.element as HTMLTextAreaElement).setSelectionRange(3, 3);
    await area.trigger("click");
    const bar = wrapper.find("[data-test=bottom-bar]");
    expect(bar.find("[data-test=false-claim-chosen]").text()).toBe("« J’administre un cluster K3s. »");
    expect(bar.find("[data-test=next-step]").exists()).toBe(false);
    // Une tâche à la fois : ni la langue ni la consigne pendant le choix.
    expect(wrapper.find("[data-test=prep-revise]").exists()).toBe(false);
    await bar.find("[data-test=false-claim-cancel]").trigger("click");
    expect(wrapper.find("[data-test=bottom-bar] [data-test=next-step]").exists()).toBe(true);
    expect(wrapper.find("[data-test=prep-revise]").exists()).toBe(true);
  });
  it("une page A4 : « Tient sur une page A4 », ou le débordement, la marque de fin de page et « Raccourcir »", async () => {
    mockGet([letter(11, 1)]);
    let wrapper = await mountView();
    expect(GET).toHaveBeenCalledWith("/api/letters/{draft_id}/page", { params: { path: { draft_id: 11 }, query: { modele: "moderne" } } });
    // Sur ordinateur, la ligne de la page est dans « Mise en page » (lot 15.1).
    expect(wrapper.find("[data-test=layout-note]").text()).toMatch(/^Tient sur une page A4 · \d+ mots$/);
    expect(wrapper.find("[data-test=page-end]").exists()).toBe(false);
    wrapper.unmount();

    mockGet([letter(11, 1)], { fits: false, overflow_lines: 3, adjusted: true, break_paragraph: 1, break_word: 3 });
    POST.mockResolvedValue({ data: letter(12, 2, { instruction: "Raccourcir pour tenir sur une page A4", name: "Plus courte" }) });
    wrapper = await mountView();
    expect(wrapper.find("[data-test=layout-note]").text()).toContain("Déborde de 3 lignes ·");
    // La page 1 se termine dans le 2e paragraphe, après « J'administre un cluster ».
    const marks = wrapper.findAll("[data-test=page-end]");
    expect(marks).toHaveLength(1);
    expect(marks[0]!.text()).toBe("Fin de la page A4 dans ce paragraphe, après «\u00a0J’administre un cluster\u00a0».");
    expect(wrapper.findAll(".letter-paragraph")[1]!.find("[data-test=page-end]").exists()).toBe(true);

    await wrapper.find("[data-test=shorten]").trigger("click");
    await flushPromises();
    const [, opts] = POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(opts.body).toEqual({ language: null, instruction: "Raccourcir pour tenir sur une page A4", base_draft_id: 11, modele: "moderne" });
  });
});

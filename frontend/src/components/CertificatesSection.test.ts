import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import CertificatesSection from "./CertificatesSection.vue";

const GET = vi.fn();
const POST = vi.fn();
const PUT = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a), PUT: (...a: unknown[]) => PUT(...a) },
  QUIET: {},
}));
const global = { stubs: { teleport: true } };
afterEach(() => vi.resetAllMocks());

// Les certificats de travail, décodés (docs/87).
const weak = {
  document_id: 2,
  filename: "Démo SA.pdf",
  readable: true,
  language: "fr",
  grade: 1,
  grade_label: "à revoir",
  explanation: "À revoir : « dans l’ensemble à notre satisfaction ».",
  advice: "correct",
  advice_label: "à faire corriger d’abord",
  passages: [
    { text: "dans l’ensemble à notre satisfaction", meaning: "À revoir.", tone: "bad", category: "performance", level: 1 },
  ],
  notes: [{ text: "Pas de formule de fin.", tone: "bad" }],
  ai: null,
  ai_at: null,
};
const page = { certificates: [weak], summary: "Pour « Démo SA », demande d’abord une correction." };

describe("Certificats de travail", () => {
  it("la note, le conseil, le détail, puis la lecture de l’IA", async () => {
    GET.mockResolvedValue({ data: page });
    const wrapper = mount(CertificatesSection, { props: { version: 0 } });
    await flushPromises();
    expect(wrapper.find("[data-test=certificates-summary]").text()).toContain("demande d’abord une correction");
    const card = wrapper.find("[data-test=certificate-2]");
    expect(card.find("[data-test=certificate-grade]").text()).toBe("à revoir");
    expect(card.find("[data-test=certificate-advice]").text()).toBe("À faire corriger d’abord");
    await card.find("[data-test=certificate-details-2]").trigger("click");
    expect(card.find(".certificate-passages").text()).toContain("« dans l’ensemble à notre satisfaction »");
    expect(card.find(".certificate-notes").text()).toContain("Pas de formule de fin.");
    POST.mockResolvedValue({
      data: {
        ...page,
        certificates: [
          {
            ...weak,
            explanation: "Le travail est jugé insuffisant.",
            ai: { grade: 1, explanation: "Le travail est jugé insuffisant.", missing: ["Les tâches manquent."], order: null, advice: "correct", advice_text: "Demande une reformulation." },
            ai_at: "2026-10-19T10:00:00Z",
          },
        ],
      },
    });
    await card.find("[data-test=certificate-read-2]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/certificates/{document_id}/lecture", { params: { path: { document_id: 2 } } });
    const read = wrapper.find("[data-test=certificate-2]");
    expect(read.find("[data-test=certificate-advice]").text()).toContain("Demande une reformulation.");
    expect(read.find(".certificate-notes").text()).toContain("Les tâches manquent.");
    expect(read.find("[data-test=certificate-read-2] .busy-label").text()).toBe("Relire en détail");
  });

  it("sans certificat : rien ; l’IA indisponible : le dit", async () => {
    GET.mockResolvedValue({ data: { certificates: [], summary: null } });
    const empty = mount(CertificatesSection, { props: { version: 0 } });
    await flushPromises();
    expect(empty.find("[data-test=certificates]").exists()).toBe(false);
    GET.mockResolvedValue({ data: page });
    POST.mockResolvedValue({ error: { detail: "ia_plafond" } });
    const wrapper = mount(CertificatesSection, { props: { version: 0 } });
    await flushPromises();
    await wrapper.find("[data-test=certificate-read-2]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[role=status]").text()).toBe("Le plafond de l’IA de ce mois est atteint. Réessaie le mois prochain.");
  });

  it("la lettre de correction, puis rédigée par l’IA ; le certificat intermédiaire (0.69.1)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/certificates"
            ? page
            : path === "/api/identity"
              ? { name: "Camille Exemple" }
              : { subject: "Demande de correction de mon certificat de travail", text: "Madame, Monsieur,\n- « dans l’ensemble »", ai: false, reason: null },
      }),
    );
    const wrapper = mount(CertificatesSection, { props: { version: 0 }, global });
    await flushPromises();
    await wrapper.find("[data-test=certificate-correction-2]").trigger("click");
    await flushPromises();
    expect(GET).toHaveBeenCalledWith("/api/certificates/{document_id}/correction", {
      params: { path: { document_id: 2 } },
    });
    const letter = wrapper.find("[data-test=certificate-letter]");
    expect(letter.text()).toContain("Demande de correction de mon certificat de travail");
    expect((letter.find("textarea").element as HTMLTextAreaElement).value).toContain("« dans l’ensemble »");
    POST.mockResolvedValue({ data: { subject: "Demande de correction de mon certificat de travail", text: "Écrit par l’IA.", ai: true } });
    await letter.find("[data-test=certificate-letter-ai]").trigger("click");
    await flushPromises();
    expect(POST).toHaveBeenLastCalledWith("/api/certificates/{document_id}/correction", {
      params: { path: { document_id: 2 } },
    });
    expect((wrapper.find("[data-test=certificate-letter-text]").element as HTMLTextAreaElement).value).toBe("Écrit par l’IA.");
    expect(wrapper.find("[data-test=certificate-letter-ai]").exists()).toBe(false);
  });

  it("sans certificat : comment en marquer un, et le certificat intermédiaire", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/certificates"
            ? { certificates: [], summary: null }
            : path === "/api/identity"
              ? { name: "Camille Exemple" }
              : { subject: "Demande de certificat de travail intermédiaire", text: "Madame, Monsieur,", ai: false },
      }),
    );
    const wrapper = mount(CertificatesSection, { props: { version: 0, documents: 2 }, global });
    await flushPromises();
    await wrapper.find("[data-test=certificates-hint] [data-test=interim-letter]").trigger("click");
    await flushPromises();
    expect(GET).toHaveBeenCalledWith("/api/certificates/intermediaire", { params: { query: { langue: "fr" } } });
    expect(wrapper.find("[data-test=certificate-letter]").text()).toContain("intermédiaire");
  });
  it("profil avec nom : pas de champ « Ton nom », la lettre tout de suite (Kevin, 16.12)", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/certificates"
            ? page
            : path === "/api/identity"
              ? { name: "Camille Exemple" }
              : { subject: "Demande de correction de mon certificat de travail", text: "Madame, Monsieur,\n\nCamille Exemple", ai: false },
      }),
    );
    const wrapper = mount(CertificatesSection, { props: { version: 0 }, global });
    await flushPromises();
    await wrapper.find("[data-test=certificate-correction-2]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=certificate-letter-name]").exists()).toBe(false);
    expect(PUT).not.toHaveBeenCalled();
    expect((wrapper.find("[data-test=certificate-letter-text]").element as HTMLTextAreaElement).value).toMatch(/Camille Exemple$/);
  });

  it("profil sans nom : « Ton nom » obligatoire, enregistré dans le profil, puis la lettre signée avec (Kevin, 16.12)", async () => {
    let saved = "";
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/certificates"
            ? page
            : path === "/api/identity"
              ? { name: null }
              : { subject: "Demande de correction de mon certificat de travail", text: `Madame, Monsieur,\n\n${saved}`, ai: false },
      }),
    );
    PUT.mockImplementation((_path: string, init: { body: { name: string } }) => {
      saved = init.body.name;
      return Promise.resolve({ data: { name: saved }, response: { ok: true } });
    });
    const wrapper = mount(CertificatesSection, { props: { version: 0 }, global });
    await flushPromises();
    await wrapper.find("[data-test=certificate-correction-2]").trigger("click");
    await flushPromises();
    // Le champ s'affiche à la place de la lettre : rien n'est rédigé sans nom.
    const field = wrapper.find("[data-test=certificate-letter-name]");
    expect(field.exists()).toBe(true);
    expect(wrapper.find("label[for]").text()).toContain("Ton nom");
    expect(wrapper.find("[data-test=certificate-letter-text]").exists()).toBe(false);
    expect(GET).not.toHaveBeenCalledWith("/api/certificates/{document_id}/correction", expect.anything());
    // Vide : obligatoire, rien n'est enregistré.
    await wrapper.find("[data-test=certificate-letter-ask-name]").trigger("submit");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain("Écris ton nom pour signer la lettre.");
    await field.setValue("  Camille Exemple ");
    await wrapper.find("[data-test=certificate-letter-ask-name]").trigger("submit");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/identity", { body: { name: "Camille Exemple" } });
    expect(wrapper.find("[data-test=certificate-letter-name]").exists()).toBe(false);
    const text = (wrapper.find("[data-test=certificate-letter-text]").element as HTMLTextAreaElement).value;
    expect(text).toMatch(/Camille Exemple$/);
    expect(text).not.toContain("[");
  });
});


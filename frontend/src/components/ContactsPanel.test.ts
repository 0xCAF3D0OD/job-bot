import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { isoDay } from "../contactLabels";
import ContactsPanel from "./ContactsPanel.vue";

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
// Les choix sont chargés avec les contacts (import à part) : le fichier est prêt avant les tests.
beforeAll(async () => {
  await import("./ChoiceField.vue");
});
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return isoDay(d);
}

const contact = (id: number, extra: Record<string, unknown>) => ({
  id,
  offer_id: 7,
  application_id: 3,
  name: null,
  role: "recruiter",
  channel: "linkedin_invite",
  contacted_on: daysAgo(8),
  answered_on: null,
  note: null,
  ...extra,
});

function page(contacts: unknown[]) {
  return {
    data: {
      company: "Acme SA",
      website: "https://acme.ch",
      searches: [
        { kind: "recruiting", label: "Recrutement", url: "https://www.linkedin.com/search/results/people/?keywords=a" },
        { kind: "team", label: "L’équipe du poste", url: "https://www.linkedin.com/search/results/people/?keywords=b" },
      ],
      contacts,
    },
  };
}

describe("ContactsPanel", () => {
  it("vide : « Aucun contact pour l’instant. » sous la tête, sans « · 0 » (règles §4)", async () => {
    GET.mockResolvedValue(page([]));
    const wrapper = mount(ContactsPanel, { props: { applicationId: 3 } });
    await flushPromises();
    expect(wrapper.find(".contacts-empty").text()).toBe("Aucun contact pour l’instant.");
    expect(wrapper.text()).not.toContain("· 0");
  });

  it("ouvre les recherches dans un nouvel onglet et propose la relance après 7 jours", async () => {
    GET.mockResolvedValue(page([contact(1, { name: "Marie" }), contact(2, { contacted_on: daysAgo(2) })]));
    const wrapper = mount(ContactsPanel, { props: { applicationId: 3, company: "Acme SA", bare: true } });
    await flushPromises();
    const links = wrapper.findAll("[data-test=contact-search]");
    expect(links).toHaveLength(2);
    expect(links[0]!.attributes("target")).toBe("_blank");
    expect(wrapper.find("[data-test=contact-website]").exists()).toBe(true);
    const due = wrapper.findAll("[data-test=contact-due]");
    expect(due).toHaveLength(1);
    expect(due[0]!.text()).toContain("relancer Marie");
  });

  it("enregistre une prise de contact sans nom, datée d’aujourd’hui", async () => {
    GET.mockResolvedValue(page([]));
    POST.mockResolvedValue({ data: contact(5, {}) });
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    await wrapper.find("[data-test=contact-add]").trigger("click");
    await wrapper.find("[data-test=contact-form]").trigger("submit");
    await flushPromises();
    expect(POST.mock.calls[0]![1].body).toMatchObject({ offer_id: 7, name: null, contacted_on: isoDay() });
    expect(wrapper.emitted("changed")).toHaveLength(1);
  });

  it("note la réponse", async () => {
    GET.mockResolvedValue(page([contact(1, {})]));
    PUT.mockResolvedValue({ data: {} });
    const wrapper = mount(ContactsPanel, { props: { applicationId: 3, company: "Acme SA", bare: true } });
    await flushPromises();
    await wrapper.find("[data-test=contact-answered]").trigger("click");
    await wrapper.find("[data-test=contact-note]").setValue("Appel jeudi");
    await wrapper.find(".contacts-list form").trigger("submit");
    await flushPromises();
    expect(PUT.mock.calls[0]![1].body).toMatchObject({ answered_on: isoDay(), note: "Appel jeudi" });
  });

  it("rédige un message, compte les caractères d’une invitation et reprend le rôle", async () => {
    GET.mockResolvedValue(page([]));
    POST.mockResolvedValueOnce({ data: { text: "Bonjour [Prénom], ".repeat(20), limit: 300 } });
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    // « Écrire à » : un bouton qui ouvre le menu de l’app, plus de menu du système (audit du 17.11, K13).
    expect(wrapper.find("[data-test=contact-writer] select").exists()).toBe(false);
    await wrapper.find("[data-test=contact-write-role]").trigger("click");
    await wrapper.find("[data-test=choice-team]").trigger("click");
    expect(wrapper.find("[data-test=contact-write-role]").attributes("aria-label")).toBe("Écrire à : Membre de l’équipe");
    await wrapper.find("[data-test=contact-writer] form").trigger("submit");
    await flushPromises();
    expect(POST.mock.calls[0]![0]).toBe("/api/contacts/message");
    expect(POST.mock.calls[0]![1].body).toMatchObject({ offer_id: 7, role: "team", channel: "linkedin_invite" });
    expect(wrapper.find("[data-test=contact-count]").text()).toContain("trop long");
    await wrapper.find("[data-test=contact-add]").trigger("click");
    expect(wrapper.find("[data-test=contact-role]").attributes("aria-label")).toBe("Rôle : Membre de l’équipe");
  });

  it("explique pourquoi le message n’a pas pu être rédigé", async () => {
    GET.mockResolvedValue(page([]));
    POST.mockResolvedValueOnce({ error: { detail: "plafond mensuel de l’IA atteint" } });
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    await wrapper.find("[data-test=contact-writer] form").trigger("submit");
    await flushPromises();
    expect(wrapper.find("[role=alert]").text()).toBe("Rédaction impossible : plafond mensuel de l’IA atteint.");
  });

  it("dit que le chargement a échoué, réseau coupé compris", async () => {
    GET.mockRejectedValue(new TypeError("Failed to fetch"));
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    const error = wrapper.find("[data-test=contacts-error]");
    expect(error.attributes("role")).toBe("alert");
    expect(error.text()).toBe("Impossible de charger les contacts.");
  });

  it("« Retirer » demande sur place, « Garder » remet la ligne, puis retire avec un toast ; l’échec le dit (paquet du 18.12)", async () => {
    GET.mockResolvedValue(page([contact(1, { name: "Marc Exemple" })]));
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    await wrapper.find("[data-test=contact-more]").trigger("click");
    await wrapper.find("[data-test=contact-remove]").trigger("click");
    await flushPromises();
    const confirm = wrapper.find("[data-test=inline-confirm]");
    expect(confirm.find(".inline-confirm-question").text()).toBe("Retirer Marc Exemple des contacts ?");
    expect(confirm.find(".inline-confirm-detail").text()).toBe("Ta note sur ce contact part avec lui.");
    expect(wrapper.find("[data-test=contact-more]").exists()).toBe(false);
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.find("[data-test=contact-more]").exists()).toBe(true);
    expect(DELETE).not.toHaveBeenCalled();

    DELETE.mockResolvedValue({ error: { detail: "introuvable" } });
    await wrapper.find("[data-test=contact-more]").trigger("click");
    await wrapper.find("[data-test=contact-remove]").trigger("click");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(DELETE).toHaveBeenCalledTimes(1);
    expect(wrapper.find("[data-test=contact-error]").text()).toBe("Retrait impossible : réessaie dans un instant.");
    expect(wrapper.find("[data-test=toast]").exists()).toBe(false);
    expect(wrapper.emitted("changed")).toBeUndefined();

    DELETE.mockResolvedValue({ data: null });
    GET.mockResolvedValue(page([]));
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    expect(wrapper.find("[data-test=toast]").text()).toContain("Marc Exemple retiré des contacts");
    expect(wrapper.emitted("changed")).toHaveLength(1);
  });

  it("dit que l’ajout a échoué", async () => {
    GET.mockResolvedValue(page([]));
    POST.mockResolvedValue({ error: { detail: "invalide" } });
    const wrapper = mount(ContactsPanel, { props: { offerId: 7, company: "Acme SA", bare: true } });
    await flushPromises();
    await wrapper.find("[data-test=contact-add]").trigger("click");
    await wrapper.find("[data-test=contact-form]").trigger("submit");
    await flushPromises();
    expect(wrapper.find("[data-test=contact-error]").attributes("role")).toBe("alert");
  });
});

describe("ContactsPanel en deux colonnes (lot 12)", () => {
  it("find : seulement « Trouver quelqu’un », libellé sans parenthèse ; follow : le premier message et les prises de contact", async () => {
    const data = page([]);
    data.data.searches[1]!.label = "L’équipe du poste (DevOps Engineer)";
    GET.mockResolvedValue(data);
    const find = mount(ContactsPanel, { props: { applicationId: 3, part: "find" } });
    const follow = mount(ContactsPanel, { props: { applicationId: 3, part: "follow" } });
    await flushPromises();
    expect(find.find(".detail-overline").text()).toBe("Trouver quelqu’un");
    expect(find.findAll("[data-test=contact-search]")[1]!.text()).toBe("L’équipe du poste (nouvel onglet)");
    expect(find.find("[data-test=contact-writer]").exists()).toBe(false);
    expect(follow.find("[data-test=contact-search]").exists()).toBe(false);
    expect(follow.findAll(".detail-section .detail-overline").map((p) => p.text())).toEqual(["Premier message", "Prises de contact"]);
    expect(follow.find("[data-test=contact-add]").text()).toBe("J’ai contacté quelqu’un");
  });
});

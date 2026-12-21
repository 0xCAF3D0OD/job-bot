// Le détail d'Envoyées sur ordinateur (MODIFICATIONS du 9 novembre, §8.1).
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SentDetail from "./SentDetail.vue";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) } }));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-08T09:00:00"));
  GET.mockResolvedValue({
    data: {
      company: "Lombard Odier",
      website: null,
      contacts: [],
      searches: [
        { kind: "recruiting", label: "Recrutement", url: "https://www.linkedin.com/search/rh" },
        { kind: "team", label: "L’équipe du poste (Application Monitoring)", url: "https://www.linkedin.com/search/team" },
      ],
    },
  });
  POST.mockResolvedValue({ data: { subject: "Relance", text: "Bonjour, je me permets de revenir vers vous.", language: "fr", ai: true, reason: null } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

const application = {
  id: 9,
  sent_at: "2026-09-13",
  method: "electronique",
  assigned_by_orp: false,
  company: "Lombard Odier",
  location: "Genève",
  job_title: "Internship, Software Engineer",
  status: "en_attente",
  application_url: "https://www.linkedin.com/jobs/1",
  letter_draft_id: 4,
  cv_draft_id: 5,
  follow_up_on: null,
  followed_up_at: null,
  interviews: [],
  contacts: [],
  orp_month: "2026-09",
  created_at: "2026-09-12T10:00:00Z",
};

function mountDetail(overrides: Record<string, unknown> = {}) {
  return mount(SentDetail, {
    props: { application: { ...application, ...overrides } as never, orpRow: { declared_at: "2026-10-05", missing: [], job_room: [] } as never },
    global: { stubs: { teleport: true, ContactsPanel: true } },
  });
}

describe("Le détail d’Envoyées en cartes (§8.1)", () => {
  it("en-tête : titre en H2, entreprise · ville, mots de statut, puis le Suivi en 5 étapes avec l’étape en cours", async () => {
    const wrapper = mountDetail();
    await flushPromises();
    expect(wrapper.find("[data-test=panel-title]").element.tagName).toBe("H2");
    expect(wrapper.find(".sent-head-title p").text()).toBe("Lombard Odier · Genève");
    expect(wrapper.find("[data-test=word-no-answer]").text()).toBe("Sans réponse · 56 jours");
    expect(wrapper.find("[data-test=word-declared]").text()).toBe("Déclarée à l’ORP");
    const steps = wrapper.findAll("[data-test=sent-steps] li");
    expect(steps.map((s) => s.find(".sent-step-label").text())).toEqual(["Préparée", "Envoyée", "Déclarée ORP", "Relance", "Réponse"]);
    expect(steps[3]!.attributes("aria-current")).toBe("step");
    // Traits verts jusqu'à l'étape en cours, gris ensuite.
    expect(steps.map((s) => s.find(".sent-step-line").exists() && s.find(".sent-step-line").classes("on"))).toEqual([true, true, true, false, false]);
  });

  it("à droite : « Ce que tu as envoyé » (PDF et annonce) et « Trouver un contact » depuis les recherches", async () => {
    const wrapper = mountDetail();
    await flushPromises();
    expect(wrapper.find("[data-test=sent-letter]").attributes("href")).toBe("/api/letters/4/pdf");
    expect(wrapper.find("[data-test=sent-cv]").attributes("href")).toBe("/api/cvs/5/pdf");
    expect(wrapper.find("[data-test=sent-offer]").text()).toContain("Sur linkedin.com");
    expect(wrapper.find("[data-test=find-recruiting]").text()).toContain("Lombard Odier sur LinkedIn");
    expect(wrapper.find("[data-test=find-team] b").text()).toBe("L’équipe du poste");
    expect(wrapper.find("[data-test=find-team]").text()).toContain("Application Monitoring");
  });

  it("la relance conseillée montre le message déjà écrit ; sans adresse e-mail, « Copier et ouvrir LinkedIn »", async () => {
    // Une autre candidature : la rédaction est gardée par candidature pendant la session.
    const wrapper = mountDetail({ id: 15 });
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/applications/{application_id}/follow-up/draft", expect.anything());
    expect(wrapper.find("[data-test=follow-quote]").text()).toBe("Bonjour, je me permets de revenir vers vous.");
    expect(wrapper.find("[data-test=follow-to]").text()).toContain("Recrutement, Lombard Odier · LinkedIn");
    expect(wrapper.find("[data-test=follow-open]").text()).toContain("Copier et ouvrir LinkedIn");
  });

  it("pendant la rédaction, « Copier et ouvrir LinkedIn » reste bleu (aria-disabled, pas disabled) et ne fait rien (contrôle du 20.12, N20)", async () => {
    let resolve: (value: unknown) => void = () => undefined;
    POST.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const wrapper = mountDetail({ id: 71 });
    await flushPromises();
    const open = wrapper.get("[data-test=follow-open]");
    expect(open.attributes("disabled")).toBeUndefined();
    expect(open.attributes("aria-disabled")).toBe("true");
    expect(wrapper.get("[data-test=follow-edit]").attributes("aria-disabled")).toBe("true");
    resolve({ data: { subject: "Relance", text: "Bonjour.", language: "fr", ai: true, reason: null } });
    await flushPromises();
    expect(wrapper.get("[data-test=follow-open]").attributes("aria-disabled")).toBeUndefined();
  });

  it("avec une adresse : « Ouvrir l’e-mail » prépare le message ; « Modifier » rend le texte modifiable", async () => {
    const wrapper = mountDetail({ id: 10, contact_email: "rh@exemple.ch", contact_name: "Mme Rochat" });
    await flushPromises();
    const open = wrapper.find("a[data-test=follow-open]");
    expect(open.attributes("href")).toMatch(/^mailto:rh%40exemple\.ch\?subject=Relance&body=Bonjour/);
    expect(wrapper.find("[data-test=follow-to]").text()).toContain("Mme Rochat · E-mail");
    await wrapper.find("[data-test=follow-edit]").trigger("click");
    expect(wrapper.find("textarea[data-test=follow-text]").exists()).toBe(true);
  });

  it("au retour après l’envoi, la candidature passe à « Relancée »", async () => {
    const wrapper = mountDetail({ id: 11, contact_email: "rh@exemple.ch" });
    await flushPromises();
    await wrapper.find("a[data-test=follow-open]").trigger("click");
    POST.mockResolvedValueOnce({ data: { ...application, status: "relancee" } });
    window.dispatchEvent(new Event("focus"));
    await flushPromises();
    expect(POST).toHaveBeenLastCalledWith("/api/applications/{application_id}/follow-up", { params: { path: { application_id: 11 } } });
    expect(wrapper.emitted("changed")).toHaveLength(1);
  });

  it("rédaction impossible : « Le message n’a pas pu être écrit » et « Réessayer »", async () => {
    POST.mockResolvedValueOnce({ data: undefined });
    const wrapper = mountDetail({ id: 12 });
    await flushPromises();
    expect(wrapper.find(".follow-card-title").text()).toBe("Le message n’a pas pu être écrit");
    expect(wrapper.find("[data-test=follow-retry]").exists()).toBe(true);
  });

  it("une réponse reçue : pas de carte de relance, l’Historique et « J’ai contacté quelqu’un » restent", async () => {
    const wrapper = mountDetail({ id: 13, status: "refus", status_at: "2026-10-30" });
    await flushPromises();
    expect(wrapper.find("[data-test=follow-card]").exists()).toBe(false);
    expect(wrapper.find("[data-test=sent-history] li").text()).toContain("Réponse : refus");
    expect(wrapper.find("[data-test=contacted-open]").exists()).toBe(true);
  });

  it("« J’ai contacté quelqu’un » (PR 28) : bouton teinté à chevron, la carte se déplie avec Nom, Rôle et Comment, puis enregistre", async () => {
    const wrapper = mountDetail({ id: 15 });
    await flushPromises();
    const toggle = wrapper.find("[data-test=contacted-open]");
    expect(toggle.text()).toBe("J’ai contacté quelqu’un");
    expect(toggle.attributes("aria-expanded")).toBe("false");
    expect(toggle.attributes("aria-controls")).toBe(wrapper.find("[data-test=contacted-zone]").attributes("id"));
    expect(wrapper.find("[data-test=contact-quick]").exists()).toBe(false);
    await toggle.trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("true");
    const form = wrapper.find("[data-test=contacted-zone] [data-test=contact-quick]");
    // Rôle et Comment en pastilles (Kevin, 18.11, §72) : des boutons radio de 44 px, LinkedIn choisi d'office.
    expect(form.findAll("label").map((l) => l.text())).toEqual(["Nom"]);
    expect(form.findAll(".contact-quick-label").map((l) => l.text())).toEqual(["Son rôle · facultatif", "Comment"]);
    const role = form.find("[data-test=contact-role]");
    expect(role.attributes("role")).toBe("radiogroup");
    expect(role.findAll("[role=radio]").map((o) => o.text())).toEqual(["Recrutement", "Responsable du poste", "Équipe", "Autre"]);
    expect(role.findAll("[role=radio]").map((o) => o.attributes("aria-checked"))).toEqual(["false", "false", "false", "false"]);
    const channel = form.find("[data-test=contact-channel]");
    expect(channel.findAll("[role=radio]").map((o) => o.text())).toEqual(["LinkedIn", "E-mail", "Téléphone", "En personne", "Autre"]);
    expect(channel.find("[aria-checked=true]").text()).toBe("LinkedIn");
    // « Autre » ouvre « Précise » ; un nouveau clic sur la pastille choisie la désélectionne et ferme le champ.
    await form.find("[data-test=contact-role-other]").trigger("click");
    expect(form.find("[data-test=contact-role-precise]").attributes("aria-label")).toBe("Son rôle, autre");
    await form.find("[data-test=contact-role-other]").trigger("click");
    expect(form.find("[data-test=contact-role-precise]").exists()).toBe(false);
    expect(role.find("[aria-checked=true]").exists()).toBe(false);
    expect(form.findAll(".contact-quick-actions button").map((b) => b.text())).toEqual(["Annuler", "Enregistrer"]);
    expect(form.find(".contact-quick-lead").exists()).toBe(false);
    // Sans nom, rien n'est envoyé et l'erreur vient sous le champ.
    POST.mockClear();
    await form.trigger("submit");
    expect(POST).not.toHaveBeenCalled();
    expect(form.find("[data-test=field-error]").text()).toBe("Indique le nom de la personne.");
    POST.mockResolvedValueOnce({ data: { id: 1 } });
    await form.find("[data-test=contact-name]").setValue("Mme Rochat");
    await form.find("[data-test=contact-role-recruiter]").trigger("click");
    await form.find("[data-test=contact-channel-other]").trigger("click");
    await form.find("[data-test=contact-channel-precise]").setValue("Salon de l’emploi");
    await form.trigger("submit");
    await flushPromises();
    expect(POST).toHaveBeenCalledWith("/api/contacts", {
      body: { application_id: 15, name: "Mme Rochat", role: "recruiter", channel: "other", contacted_on: "2026-11-08", note: "Moyen : Salon de l’emploi" },
    });
    expect(wrapper.emitted("changed")).toHaveLength(1);
    expect(toggle.attributes("aria-expanded")).toBe("false");
    // « Annuler » replie sans rien enregistrer.
    await toggle.trigger("click");
    await wrapper.find("[data-test=contact-cancel]").trigger("click");
    expect(toggle.attributes("aria-expanded")).toBe("false");
  });

  it("des contacts déjà notés : l’historique les montre et « Voir les prises de contact » ouvre leur panneau", async () => {
    const contact = { id: 3, name: "Mme Rochat", role: "recruiter", channel: "email", contacted_on: "2026-11-02", answered_on: null, note: null };
    const wrapper = mountDetail({ id: 16, contacts: [contact] });
    await flushPromises();
    expect(wrapper.find("[data-test=sent-history]").text()).toContain("Contact : Mme Rochat");
    await wrapper.find("[data-test=contacts-open]").trigger("click");
    expect(wrapper.find("contacts-panel-stub").attributes("part")).toBe("follow");
    expect(mountDetail({ id: 17 }).find("[data-test=contacts-open]").exists()).toBe(false);
  });

  it("« Changer le statut » dans « … » ouvre le choix du statut", async () => {
    const wrapper = mountDetail({ id: 14 });
    await flushPromises();
    await wrapper.find("[data-test=panel-more] button, button[data-test=panel-more]").trigger("click");
    const item = wrapper.find("[data-test=panel-status-open]");
    await item.trigger("click");
    // « En attente » coché, et dessous le temps de l'en-tête (Kevin, 21.12, N16).
    const since = wrapper.get("[data-test=status-waiting-since]");
    expect(since.text()).toBe("Sans réponse depuis 56 jours");
    expect(wrapper.get("[data-test=panel-status] input[value=en_attente]").attributes("aria-describedby")).toBe(since.attributes("id"));
    expect(wrapper.findAll("[data-test=status-waiting-since]")).toHaveLength(1);
    await wrapper.find("[data-test=panel-status] input[value=entretien]").setValue(true);
    expect(wrapper.emitted("status")?.[0]?.[1]).toBe("entretien");
  });

  it("« J’ai un entretien » dans « … » ouvre « Nouveau rendez-vous », la candidature déjà choisie (PR 41)", async () => {
    const wrapper = mountDetail({ id: 14 });
    await flushPromises();
    const sheet = () => wrapper.findComponent({ name: "NewMeetingSheet" });
    expect(sheet().props("open")).toBe(false);
    await wrapper.find("[data-test=panel-more] button, button[data-test=panel-more]").trigger("click");
    await wrapper.find("[data-test=panel-interview-new]").trigger("click");
    expect(sheet().props("open")).toBe(true);
    expect(sheet().props("applicationId")).toBe(14);
    sheet().vm.$emit("interview", {});
    await flushPromises();
    expect(wrapper.emitted("changed")).toBeTruthy();
    expect(sheet().props("open")).toBe(false);
  });
});

describe("Le détail d’Envoyées sur téléphone (§8.3)", () => {
  function mountPhone(overrides: Record<string, unknown> = {}) {
    return mount(SentDetail, {
      props: { phone: true, application: { ...application, ...overrides } as never, orpRow: { declared_at: "2026-10-05", missing: [], job_room: [] } as never },
      global: { stubs: { teleport: true, ContactsPanel: true } },
    });
  }

  it("barre « ← Candidature » et « … » (maquette du 14 novembre) ; titre en H1, mots de statut, frise de 4 étapes (§40)", async () => {
    const wrapper = mountPhone({ id: 20 });
    await flushPromises();
    expect(wrapper.find("[data-test=sent-back]").attributes("aria-label")).toBe("Retour aux envoyées");
    expect(wrapper.find(".sent-screen-title").text()).toBe("Candidature");
    expect(wrapper.find("[data-test=panel-title]").element.tagName).toBe("H1");
    expect(wrapper.find(".sent-head-logo").exists()).toBe(false);
    const steps = wrapper.findAll("[data-test=sent-steps] li");
    expect(steps.map((s) => s.text())).toEqual(["Envoyée (faite)", "Réponse (en cours)", "Entretien", "Décision"]);
    expect(steps[1]!.attributes("aria-current")).toBe("step");
    expect(wrapper.find("[data-test=word-no-answer]").exists()).toBe(true);
    await wrapper.find("[data-test=sent-back]").trigger("click");
    expect(wrapper.emitted("close")).toHaveLength(1);
  });

  it("carte de relance compacte : « Voir et envoyer » ouvre la feuille Relance avec le message entier", async () => {
    const wrapper = mountPhone({ id: 21 });
    await flushPromises();
    expect(wrapper.find(".follow-card-help").text()).toBe("Court et poli, à envoyer sur LinkedIn à Lombard Odier.");
    await wrapper.find("[data-test=follow-sheet-open]").trigger("click");
    expect(wrapper.find("[data-test=follow-sheet] [data-test=follow-quote]").text()).toBe("Bonjour, je me permets de revenir vers vous.");
    expect(wrapper.find("[data-test=follow-edit]").text()).toBe("Modifier le message");
  });

  it("deux lignes « Ce que tu as envoyé » et « Trouver un contact », chacune ouvre sa feuille", async () => {
    const wrapper = mountPhone({ id: 22 });
    await flushPromises();
    expect(wrapper.find("[data-test=sent-docs-open]").text()).toContain("Lettre, CV adapté et l’annonce");
    expect(wrapper.find("[data-test=sent-find-open]").text()).toContain("2 pistes chez Lombard Odier");
    expect(wrapper.find("[data-test=section-documents]").exists()).toBe(false);
    await wrapper.find("[data-test=sent-docs-open]").trigger("click");
    expect(wrapper.find("[data-test=sent-docs-sheet] [data-test=sent-cv]").attributes("href")).toBe("/api/cvs/5/pdf");
    await wrapper.find("[data-test=sent-find-open]").trigger("click");
    expect(wrapper.find("[data-test=sent-find-sheet] [data-test=find-recruiting]").exists()).toBe(true);
  });

  it("« J’ai contacté quelqu’un » (PR 28) : la fenêtre du bas, la phrase, les mêmes champs et « Enregistrer » plein", async () => {
    const wrapper = mountPhone({ id: 23 });
    await flushPromises();
    const open = wrapper.find("[data-test=contacted-open]");
    expect(open.attributes("aria-haspopup")).toBe("dialog");
    expect(wrapper.find("[data-test=contacted-zone]").exists()).toBe(false);
    await open.trigger("click");
    const sheet = wrapper.find("[data-test=contacted-sheet]");
    expect(sheet.find(".sheet-title").text()).toBe("J’ai contacté quelqu’un");
    // Plus de phrase sous le titre (Kevin, 18.11, §72g).
    expect(sheet.find(".contact-quick-lead").exists()).toBe(false);
    expect(sheet.findAll("label").map((l) => l.text())).toEqual(["Nom"]);
    expect(sheet.findAll("[role=radiogroup]").map((g) => g.findAll("[role=radio]").length)).toEqual([4, 5]);
    expect(sheet.findAll(".contact-quick-actions button").map((b) => b.text())).toEqual(["Enregistrer"]);
    expect(sheet.find("[data-test=contact-save]").classes()).toContain("primary");
  });

  it("EnvoyeeDetail (18.11) : plus de carte « Pour l’ORP », l’état ORP est sur la ligne d’état", async () => {
    const declared = mountPhone({ id: 24 });
    await flushPromises();
    expect(declared.find("[data-test=section-orp]").exists()).toBe(false);
    expect(declared.find("[data-test=word-declared]").text()).toBe("Déclarée à l’ORP");
    expect(declared.find("[data-test=word-to-declare]").exists()).toBe(false);
    const todo = mount(SentDetail, {
      props: { phone: true, application: { ...application, id: 25 } as never, orpRow: { declared_at: null, date: "02.11.2026", missing: ["Adresse"], job_room: [] } as never },
      global: { stubs: { teleport: true, ContactsPanel: true, RouterLink: { props: ["to"], template: "<a :data-to=\"JSON.stringify(to)\"><slot /></a>" } } },
    });
    await flushPromises();
    expect(todo.find("[data-test=section-orp]").exists()).toBe(false);
    expect(todo.find("[data-test=word-declared]").exists()).toBe(false);
    const link = todo.find("[data-test=word-to-declare]");
    expect(link.text()).toBe("À déclarer à l’ORP");
    expect(JSON.parse(link.attributes("data-to")!)).toEqual({ path: "/bilan/orp/candidature/25", query: { mois: "2026-11" } });
    // Le texte « Pour l’ORP » n’apparaît plus nulle part dans l’écran.
    expect(todo.text()).not.toContain("Pour l’ORP");
  });

  it("Kevin (18.11, points 9 et 10) : trois états de la ligne ORP, sur téléphone et sur ordinateur, sans carte", async () => {
    const stubs = { teleport: true, ContactsPanel: true, RouterLink: { props: ["to"], template: "<a :data-to=\"JSON.stringify(to)\"><slot /></a>" } };
    for (const phone of [true, false]) {
      const incomplete = mount(SentDetail, {
        props: { phone, application: { ...application, id: 27 } as never, orpRow: { declared_at: "2026-10-05", date: "02.10.2026", missing: ["Adresse"], job_room: [] } as never },
        global: { stubs },
      });
      await flushPromises();
      const link = incomplete.find("[data-test=word-to-complete]");
      expect(link.text()).toBe("À compléter pour l’ORP");
      expect(link.classes()).toContain("orange");
      expect(JSON.parse(link.attributes("data-to")!)).toEqual({ path: "/bilan/orp/candidature/27", query: { mois: "2026-10" } });
      expect(incomplete.find("[data-test=word-declared]").exists()).toBe(false);
      expect(incomplete.find("[data-test=section-orp]").exists()).toBe(false);
      expect(incomplete.text()).not.toContain("Pour l’ORP");

      const todo = mount(SentDetail, {
        props: { phone, application: { ...application, id: 28 } as never, orpRow: { declared_at: null, date: "02.11.2026", missing: [], job_room: [] } as never },
        global: { stubs },
      });
      await flushPromises();
      expect(todo.find("[data-test=word-to-declare]").classes()).toContain("blue");

      const done = mount(SentDetail, {
        props: { phone, application: { ...application, id: 29 } as never, orpRow: { declared_at: "2026-10-05", missing: [], job_room: [] } as never },
        global: { stubs },
      });
      await flushPromises();
      expect(done.find("[data-test=word-declared]").text()).toBe("Déclarée à l’ORP");
      expect(done.find(".sent-orp-todo").exists()).toBe(false);
    }
  });

  it("Historique replié : titre en casse normale, résumé, chevron ; la liste s’ouvre au toucher", async () => {
    const wrapper = mountPhone({ id: 26 });
    await flushPromises();
    const row = wrapper.find("[data-test=sent-history-open]");
    expect(row.text()).toMatch(/^Historique\d+ étapes? · dernière le /);
    expect(row.attributes("aria-expanded")).toBe("false");
    expect(wrapper.find("[data-test=sent-history]").attributes("style")).toContain("display: none");
    await row.trigger("click");
    expect(row.attributes("aria-expanded")).toBe("true");
    expect(wrapper.find("[data-test=sent-history]").attributes("style") ?? "").not.toContain("display: none");
  });

  it("« Supprimer » dans « … » demande sur place, sous l’en-tête, avant de remonter la suppression (décision du 18.12)", async () => {
    const wrapper = mountDetail({ id: 14 });
    const removeApplication = vi.fn(async () => false);
    await wrapper.setProps({ removeApplication });
    await flushPromises();
    await wrapper.find("[data-test=panel-more] button, button[data-test=panel-more]").trigger("click");
    await wrapper.find("[data-test=panel-remove]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(removeApplication).not.toHaveBeenCalled();
    expect(wrapper.find(".inline-confirm-question").text()).toBe("Supprimer cette candidature ?");
    expect(wrapper.find(".inline-confirm-detail").text()).toBe("Elle sort de tes recherches ORP de septembre et de ton bilan.");
    await wrapper.find("[data-test=inline-confirm-no]").trigger("click");
    expect(wrapper.find("[data-test=inline-confirm]").exists()).toBe(false);
    await wrapper.find("[data-test=panel-more] button, button[data-test=panel-more]").trigger("click");
    await wrapper.find("[data-test=panel-remove]").trigger("click");
    await flushPromises();
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    await flushPromises();
    expect(removeApplication).toHaveBeenCalledWith(expect.objectContaining({ id: 14 }));
    expect(wrapper.find("[data-test=inline-confirm-error]").text()).toBe("Suppression impossible : réessaie dans un instant.");
  });
});


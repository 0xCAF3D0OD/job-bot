import { flushPromises, mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import ApplicationCard from "./ApplicationCard.vue";
import ApplicationPanel from "./ApplicationPanel.vue";
import InterviewForm from "./InterviewForm.vue";
import { pickDate } from "./DateField.testing";

describe("InterviewForm (docs/23 §2)", () => {
  it("« Supprimer ce retour » demande sur place, avec le nom du retour (décision du 18.12)", async () => {
    const removeInterview = vi.fn(async () => true);
    const initial = { id: 3, kind: "technique", held_at: "2026-11-19", rating: 4, questions: [], interviewers: [] };
    const wrapper = mount(InterviewForm, {
      props: { company: "Exemple SA", initial: initial as never, heldAt: "2026-11-19", withEmployerFeedback: false, error: "", removeInterview },
    });
    await wrapper.find("[data-test=remove-interview]").trigger("click");
    await vi.dynamicImportSettled();
    await flushPromises();
    expect(removeInterview).not.toHaveBeenCalled();
    expect(wrapper.find(".inline-confirm-question").text()).toMatch(/^Supprimer le retour « Entretien technique · 19 nov\.? » \?$/);
    expect(wrapper.find(".inline-confirm-detail").text()).toBe("Tes notes sur cet entretien seront effacées.");
    await wrapper.find("[data-test=inline-confirm-yes]").trigger("click");
    expect(removeInterview).toHaveBeenCalledTimes(1);
  });

  it("ressenti obligatoire, questions proposées, réponse salaire, suite datée", async () => {
    const wrapper = mount(InterviewForm, {
      props: { company: "Exemple SA", initial: null, heldAt: "2026-10-06", withEmployerFeedback: false, error: "" },
    });
    // Bouton actif (docs/29 §3) : sans ressenti, il le rappelle au lieu d'être grisé.
    expect(wrapper.find("[data-test=save-interview]").attributes("disabled")).toBeUndefined();
    await wrapper.find("form").trigger("submit");
    expect(wrapper.find("[data-test=rating-missing]").text()).toContain("ressenti global");
    expect(wrapper.emitted("save")).toBeUndefined();
    await wrapper.find("[data-test=kind-technique]").trigger("click");
    await wrapper.find("[data-test=rating-4]").trigger("click");
    await wrapper.findAll("[data-test=suggested-question]")[1]!.trigger("click"); // « Pourquoi ce poste ? »
    await wrapper.find("[data-test=new-question]").setValue("Kubernetes en production");
    await wrapper.find("[data-test=new-question]").trigger("keydown", { key: "Enter" });
    const questions = wrapper.findAll("[data-test=interview-question]");
    expect(questions).toHaveLength(2);
    await questions[1]!.find("input").setValue(true);
    await wrapper.find("[data-test=salary-yes]").setValue(true);
    await wrapper.find("[data-test=salary-answer]").setValue("95 000 CHF");
    await wrapper.find("[data-test=went-well]").setValue("Démo réussie");
    await wrapper.find("[data-test=next-step]").setValue("reponse");
    await pickDate(wrapper, "next-step-at", "2026-10-20");
    await wrapper.find("[data-test=interview-form]").trigger("submit");
    const [value] = wrapper.emitted("submit")![0] as [Record<string, unknown>];
    expect(value).toMatchObject({
      kind: "technique",
      held_at: "2026-10-06",
      rating: 4,
      questions: [
        { text: "Pourquoi ce poste ?", difficult: false },
        { text: "Kubernetes en production", difficult: true },
      ],
      salary_asked: true,
      salary_answer: "95 000 CHF",
      went_well: "Démo réussie",
      went_badly: null,
      next_step: "reponse",
      next_step_at: "2026-10-20",
    });
  });
});

const application = {
  id: 3,
  offer_id: null,
  sent_at: "2026-10-02",
  method: "electronique",
  assigned_by_orp: false,
  company: "Exemple SA",
  job_title: "Ingénieur DevOps",
  status: "entretien",
  // Un entretien passé, quelle que soit la date du jour (pas une date écrite en dur).
  interview_at: new Date(Date.now() - 20 * 86_400_000).toISOString(),
  orp_month: "2026-10",
  reminded_at: null,
  created_at: "2026-10-02T10:00:00Z",
  letter_draft_id: null,
  cv_draft_id: null,
};

describe("Carte et panneau d’une candidature, retour d’entretien (docs/23 §3, docs/46)", () => {
  it("entretien passé sans retour : « Faire le point » sur la carte", async () => {
    const wrapper = mount(ApplicationCard, { props: { application: { ...application, interviews: [] } as never } });
    await wrapper.find("[data-test=card-step-feedback]").trigger("click");
    expect(wrapper.emitted("interview")![0]).toEqual([expect.objectContaining({ id: 3 }), null]);
  });

  it("retour fait : résumé d’une ligne et « Voir le retour » dans le panneau", async () => {
    // Le retour porte le jour de l'entretien, calculé comme lui depuis la date du jour : écrit en dur
    // (« 2026-10-06 »), il ne correspondait à l'entretien « il y a 20 jours » que le 26.10.
    const heldAt = application.interview_at.slice(0, 10);
    const interview = { id: 9, application_id: 3, kind: "technique", held_at: heldAt, rating: 4, next_step: "reponse", next_step_at: "2026-10-20" };
    const wrapper = mount(ApplicationPanel, {
      props: { application: { ...application, interviews: [interview] } as never },
      global: { stubs: { teleport: true, ContactsPanel: true } },
    });
    expect(wrapper.find("[data-test=interview-summary]").text()).toMatch(/^Technique · ressenti 4\/5 · suite : une réponse attendue avant le 20 octobre( 2026)?$/);
    expect(wrapper.find("[data-test=interview-feedback]").exists()).toBe(false);
    // « Voir le retour » est dans le « ⋯ » des entretiens (docs/74).
    await wrapper.find("[data-test=interviews-more]").trigger("click");
    expect(wrapper.find("[data-test=interview-open]").exists()).toBe(true);
  });
});

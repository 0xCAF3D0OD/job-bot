// Les états de la page Rendez-vous du téléphone, un par planche du paquet docs/maquette/2026-12-22/rendezvous (LISEZMOI),
// avec les rendez-vous que montrent les planches (entreprises des planches, aucune personne). Ces données ne vivent que
// dans le test. La planche RendezVousFeuilleV2 (veille de rendez-vous) est l'écran de préparation, refait à part.
import type { Page } from "@playwright/test";

import type { Ecart, Etat as EtatBase } from "./envoyees-telephone";
import { Fusion, type Donnees } from "./servir";

export type { Ecart };
export interface Etat extends EtatBase {
  /** Des pièces de l'app gardées sans planche (en attente d'une réponse de Kevin), cachées pour la comparaison et listées
   *  dans la PR. */
  masquer?: string;
}

// Le jour des planches : le lundi 9 novembre ; le rendez-vous ORP est demain, l'entretien chez Témoin Industrie a eu
// lieu jeudi.
export const HEURE = "2026-11-09T10:00:00+01:00";

let suivant = 700;
function candidature(champs: Record<string, unknown>) {
  const id = suivant++;
  return {
    id,
    sent_at: "2026-10-20",
    method: "electronique",
    assigned_by_orp: false,
    company: "",
    company_address: null,
    contact_name: null,
    contact_phone: null,
    contact_email: null,
    job_title: "",
    location: "Lausanne",
    rate_text: "temps plein (100 %)",
    application_url: null,
    status: "entretien",
    status_reason: null,
    status_at: null,
    interview_at: null,
    interview_place: null,
    interview_format: null,
    offer_id: null,
    letter_draft_id: null,
    cv_draft_id: null,
    orp_month: "2026-10",
    reminded_at: null,
    followed_up_at: null,
    follow_up_on: null,
    created_at: "2026-10-20T08:00:00Z",
    interview_round: null,
    interviews: [],
    planned: [],
    remote_full: false,
    remote_region: null,
    contacts: [],
    spontaneous: false,
    ...champs,
  };
}

function rendezVous(id: number, starts_at: string, champs: Record<string, unknown> = {}) {
  return {
    id,
    starts_at,
    place: "ORP Renens",
    advisor: null,
    outcome_at: null,
    agreed_target: null,
    measures: [],
    assignments: null,
    note: null,
    asked: [],
    next_starts_at: null,
    sheet_text: null,
    ...champs,
  };
}

// Passés : le 13 octobre, à noter, et trois rendez-vous notés (« Carnet ORP · 4 rendez-vous »).
const PASSES = [
  rendezVous(11, "2026-10-13T08:00:00Z"),
  ...["2026-09-15T08:00:00Z", "2026-08-18T08:00:00Z", "2026-07-14T08:00:00Z"].map((at, i) =>
    rendezVous(12 + i, at, { outcome_at: at, agreed_target: 10 }),
  ),
];

function candidatures(avecAVenir: boolean) {
  suivant = 700;
  return [
    ...(avecAVenir
      ? [
          candidature({ company: "Alpstack", job_title: "DevOps Engineer", interview_at: "2026-11-12T14:00:00+01:00", interview_format: "visio" }),
          candidature({ company: "Romandie Logistique", job_title: "Ingénieur Cloud junior", interview_at: "2026-11-16T10:00:00+01:00", interview_place: "Lausanne" }),
        ]
      : []),
    candidature({ company: "Témoin Industrie", job_title: "SRE junior", interview_at: "2026-11-05T14:00:00+01:00" }),
  ];
}

function base(meeting: unknown, past: unknown[], applications: unknown[], nombres = true): Donnees {
  return {
    "/api/auth/me": {
      authenticated: true,
      username: null,
      setup_needed: false,
      auth_enabled: false,
      is_owner: false,
      welcome: "done",
      orp_followed: true,
      account_tag: null,
      demo: false,
      demo_url: null,
    },
    "/api/orp-meeting": new Fusion({ meeting, past }),
    "/api/applications": applications,
    "/api/assistant/status": { available: true, model: "assistant" },
    // Les nombres des onglets des planches : 3 offres nouvelles, 2 rendez-vous à noter ; aucun sur la planche Vide.
    "/api/today": new Fusion({
      to_review: nombres ? 3 : 0,
      interviews_to_review: [],
      orp_meetings_to_note: nombres ? 2 : 0,
    }),
  };
}

// Le dernier rendez-vous noté (« Derniers rendez-vous ORP » d'avant) n'est sur aucune planche : gardé dans « Passés »
// en attendant la réponse de Kevin (question 2 du 22.12), caché pour la comparaison.
const DERNIER_NOTE = ".ui-carte-ligne:has([data-test='rdv-agreed'])";

const ECARTS_LISTE: Ecart[] = [];

export const ETATS: Etat[] = [
  {
    planche: "RendezVous",
    donnees: base(rendezVous(10, "2026-11-10T08:30:00Z"), PASSES, candidatures(true)),
    attendre: "[data-test='rdv-prep-open']",
    masquer: DERNIER_NOTE,
    ecarts: ECARTS_LISTE,
  },
  {
    planche: "RendezVousRepliee",
    donnees: base(rendezVous(10, "2026-11-10T08:30:00Z"), PASSES, candidatures(true)),
    attendre: "[data-test='rdv-prep-open']",
    masquer: DERNIER_NOTE,
    ecarts: ECARTS_LISTE,
    agir: async (page: Page) => {
      await page.locator("[data-test='rdv-section-venir'] button").click();
      await page.waitForTimeout(400);
    },
    // Le script de la planche ne replie pas de lui-même son groupe : sa propre fonction le replie, sans animation.
    planche_prete: async (page) => {
      await page.evaluate(() => (window as unknown as { jobFold: (id: string, anime: boolean) => void }).jobFold("sec0", false));
    },
  },
  {
    planche: "RendezVousAucunAVenir",
    donnees: base(null, PASSES, candidatures(false)),
    attendre: "[data-test='rdv-none-upcoming']",
    masquer: DERNIER_NOTE,
  },
  { planche: "RendezVousVide", donnees: base(null, [], [], false), attendre: "[data-test='rdv-none-yet']" },
];

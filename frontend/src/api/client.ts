import createClient from "openapi-fetch";

import { ACCOUNT_CHANGED_EVENT, ACCOUNT_HEADER, shownAccountTag } from "./accountTag";
import type { components, paths } from "./schema";

// Chemin relatif : aucune URL d'API n'est figée dans le build.
export const api = createClient<paths>({ baseUrl: globalThis.location?.origin ?? "" });

// Profil d'essai choisi (docs/17), retenu par le navigateur et envoyé à chaque requête.
export const PROFILE_KEY = "jobbot-profile";
export const PROFILE_HEADER = "X-Jobbot-Profile";

export function storedProfile(): string | null {
  try {
    return globalThis.localStorage?.getItem(PROFILE_KEY) ?? null;
  } catch {
    return null;
  }
}

// Session expirée ou fermée ailleurs : la page de connexion prend le relais (docs/18 §1).
export const UNAUTHORIZED_EVENT = "jobbot:unauthorized";
// Démo publique (docs/72) : une écriture refusée ; le message est montré tel quel.
export const DEMO_REFUSED_EVENT = "jobbot:demo-refused";
// Maintenance (docs/79) : l'API répond « en maintenance », ou ne répond plus (elle redémarre,
// l'intermédiaire renvoie 502 à 504) ; la page d'attente se pose par-dessus, le message en détail.
export const MAINTENANCE_EVENT = "jobbot:maintenance";
// Maintenance en lecture seule (docs/80) : une écriture refusée ; on consulte encore.
export const MAINTENANCE_READ_EVENT = "jobbot:maintenance-read";
// Une écriture que la page fait d'elle-même, sans clic (la visite des Actualités…) : refusée
// pendant une maintenance en lecture seule, elle est abandonnée sans message (docs/81 §2).
const BACKGROUND_HEADER = "X-Jobbot-Background";
export const BACKGROUND = { headers: { [BACKGROUND_HEADER]: "1" } };
// Une requête que la page sait reprendre seule (la lecture du CV des premiers pas, MODIFICATIONS_9 §5.2) : une
// coupure ou un 502/504 ne pose pas la page d'attente, la page affiche « En pause » et réessaie. Seule une vraie
// maintenance (réponse marquée « maintenance ») la pose encore.
const QUIET_HEADER = "X-Jobbot-Quiet";
export const QUIET = { headers: { [QUIET_HEADER]: "1" } };

// Le compte que cet onglet affiche (bug 7) : voir accountTag.ts.
export { ACCOUNT_CHANGED_EVENT, ACCOUNT_HEADER, setAccountTag } from "./accountTag";
const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

function maintenance(message: string | null = null): void {
  globalThis.dispatchEvent?.(new CustomEvent(MAINTENANCE_EVENT, { detail: message }));
}

// Un serveur qui ne répond pas, ou un intermédiaire qui renvoie 502 à 504 sans « maintenance », n'est pas forcément une
// mise à jour (rapport d'audit du 14.12, n° 55 ; Kevin, question 1) : on le demande à /api/maintenance, lu sans passer par
// ce client. La page d'attente ne s'ouvre que si une maintenance est en cours ; sinon la page montre son erreur
// (« Pas de connexion »). Une seule question à la fois, quel que soit le nombre de requêtes ratées.
let asking: Promise<void> | null = null;
type MaintenanceState = { active?: boolean; maintenance?: boolean; mode?: string; message?: string | null; bypass?: boolean };
function confirmMaintenance(): Promise<void> {
  asking ??= (async () => {
    try {
      const response = await globalThis.fetch("/api/maintenance", { credentials: "same-origin", cache: "no-store" });
      const state = (await response.json().catch(() => null)) as MaintenanceState | null;
      // Caddy répond lui-même « en maintenance » quand l'API redémarre (deploy/prod/Caddyfile).
      if (state?.maintenance) maintenance(state.message ?? null);
      else if (response.ok && state?.active && !state.bypass && state.mode !== "lecture") maintenance(state.message ?? null);
    } catch {
      // Pas de réponse : ce n'est pas une maintenance annoncée, la page garde son erreur.
    } finally {
      asking = null;
    }
  })();
  return asking;
}

api.use({
  onRequest({ request }) {
    const profile = storedProfile();
    if (profile) request.headers.set(PROFILE_HEADER, profile);
    const tag = shownAccountTag();
    if (tag && !SAFE.has(request.method)) request.headers.set(ACCOUNT_HEADER, tag);
    return request;
  },
  async onResponse({ request, response }) {
    if (response.status === 401 && !new URL(request.url).pathname.startsWith("/api/auth/")) {
      globalThis.dispatchEvent?.(new Event(UNAUTHORIZED_EVENT));
    }
    if ([502, 503, 504].includes(response.status)) {
      const body = (await response.clone().json().catch(() => null)) as
        | { maintenance?: boolean; mode?: string; message?: string | null }
        | null;
      if (request.headers.get(QUIET_HEADER) && !body?.maintenance) return response;
      if (body?.maintenance && body.mode === "lecture") {
        if (request.headers.get(BACKGROUND_HEADER)) return response;
        globalThis.dispatchEvent?.(new CustomEvent(MAINTENANCE_READ_EVENT, { detail: body.message ?? null }));
      } else if (body?.maintenance) {
        maintenance(body.message ?? null);
      } else if (response.status !== 503 || !body) {
        // Un 503 de l'API sans « maintenance » (IA indisponible…) reste une erreur de la page ; un 502 ou 504 de
        // l'intermédiaire ouvre la page d'attente seulement si /api/maintenance le confirme (n° 55).
        await confirmMaintenance();
      }
    }
    if (response.status === 409) {
      const body = (await response.clone().json().catch(() => null)) as { detail?: string } | null;
      if (body?.detail === "compte_change") globalThis.dispatchEvent?.(new Event(ACCOUNT_CHANGED_EVENT));
    }
    if (response.status === 403) {
      const body = (await response.clone().json().catch(() => null)) as { demo?: boolean; detail?: string } | null;
      if (body?.demo) globalThis.dispatchEvent?.(new CustomEvent(DEMO_REFUSED_EVENT, { detail: body.detail }));
    }
    return response;
  },
  onError({ request, error }) {
    // Le serveur ne répond pas du tout : l'erreur suit son cours, et la page d'attente s'affiche seulement si
    // /api/maintenance annonce une maintenance (n° 55). Une requête annulée par la page elle-même n'en est pas une.
    // Hors ligne (le navigateur le sait), ce n'est pas une maintenance : la page montre son erreur
    // « Connexion perdue » et « Réessayer » (maquette ErreurConnexion, décision du 2026-11-06).
    if (error instanceof DOMException && error.name === "AbortError") return;
    if (request.headers.get(QUIET_HEADER)) return;
    if (globalThis.navigator && globalThis.navigator.onLine === false) return;
    void confirmMaintenance();
  },
});

type Schemas = components["schemas"];
export type StatusResponse = Schemas["StatusResponse"];
export type JobRun = Schemas["JobRunOut"];
export type Search = Schemas["SearchOut"];
export type SearchDetail = Schemas["SearchDetail"];
export type Offer = Schemas["OfferOut"];
export type Plan = Schemas["PlanOut"];
export type ChatAction = Schemas["ChatActionOut"];
// Identifiant d'un site suivi (jobup, indeed, jobsch, linkedin, ou ajouté dans les Réglages).
export type Source = string;
export type SiteOut = Schemas["SiteOut"];
export type CriteriaIn = Schemas["CriteriaIn"];
export type Keywords = Schemas["KeywordsOut"];
export type ContractType = Schemas["ContractType"];
export type SettingsModel = Schemas["SettingsModel"];
export type DocumentOut = Schemas["DocumentOut"];
export type DocumentText = Schemas["DocumentText"];
export type Chunk = Schemas["ChunkOut"];
export type ChunkIn = Schemas["ChunkIn"];
export type ChunkKind = Schemas["ChunkKind"];
export type OfferFacets = Schemas["OfferFacets"];
export type ScoringStatus = Schemas["ScoringStatus"];
export type ChunkProposal = Schemas["ChunkProposal"];
export type Application = Schemas["ApplicationOut"];
export type ApplicationUpdate = Schemas["ApplicationUpdate"];
export type ApplicationStatus = Schemas["ApplicationStatus"];
export type Identity = Schemas["Identity"];
export type Letter = Schemas["LetterOut"];
export type LetterLanguage = Letter["language"];
export type Cv = Schemas["CvOut"];
export type OrpMonth = Schemas["OrpMonthOut"];
export type OrpRow = Schemas["OrpRowOut"];
export type Today = Schemas["TodayOut"];
export type GoogleJobs = Schemas["GoogleJobsOut"];
export type Contact = Schemas["ContactOut"];
export type ContactIn = Schemas["ContactIn"];
export type ContactsPage = Schemas["ContactsPage"];
export type RegistryCandidate = Schemas["RegistryCandidate"];
export type Inbox = Schemas["Inbox"];
export type InboxItem = Schemas["NotificationOut"];
export type Training = Schemas["TrainingOut"];
export type Profile = Schemas["ProfileOut"];
export type ProfileList = Schemas["ProfileList"];
export type Me = Schemas["Me"];
export type PlatformOut = Schemas["PlatformOut"];
export type AccountOut = Schemas["AccountOut"];
export type AlertsPage = Schemas["AlertsPage"];
export type AlertSearch = Schemas["AlertSearchOut"];
export type Interview = Schemas["InterviewOut"];
export type InterviewIn = Schemas["InterviewIn"];
export type InterviewInsights = Schemas["InsightsOut"];
export type Practice = Schemas["PracticeOut"];
export type PracticeDefaults = Schemas["PracticeDefaults"];

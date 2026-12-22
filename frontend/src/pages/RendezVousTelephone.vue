<script setup lang="ts">
// Candidatures › Rendez-vous au téléphone, refaite à neuf d'après les planches du 22.12 (docs/maquette/2026-12-22/rendezvous ;
// méthode « construire à neuf, puis remplacer », docs/decisions/2026-12-22-methode-nouveau-style.md). Seulement des
// pièces de frontend/src/ui/ ; la logique est celle de l'ordinateur (composables/useRendezVous.ts) et de lib/orp/rendezVous,
// inchangées. Les fonctions qu'aucune planche ne dessine (préparation du rendez-vous, formulaires, feuilles, confirmation,
// « ⋯ » de la carte ORP, chargement, erreur) gardent leur pièce d'avant, telle quelle : liste dans la PR, exceptions de la
// règle ESLint (eslint.config.js). La feuille complète (?feuille=, Carnet ORP) reste la page d'avant (EnTeteSelonEcran).
import { computed, defineAsyncComponent, inject, onMounted, ref, type Ref } from "vue";

import type { Application } from "../api/client";
import type { components } from "../api/schema";
import { useAuth } from "../composables/useAuth";
import { useRendezVous } from "../composables/useRendezVous";
import { companyName } from "../lib/format/companyName";
import { plural } from "../lib/format/format";
import { dateInSentence, dayMonthShort, timeOfDay, todayDay } from "../lib/dates/dates";
import { sceneFile } from "../lib/illustrations/troupe";
import {
  appointmentMatches,
  interviewFormat,
  interviewPlace,
  interviewsToNote,
  meetingMatches,
  meetingsToNote,
  notedMeetings,
  pastTitle,
  sheetLines,
  upcomingAppointments,
  upcomingLabel,
  type InterviewToNote,
  type Upcoming,
} from "../lib/orp/rendezVous";
import { useSheetIdentity } from "../sheetIdentity";
import BoutonContour from "../ui/BoutonContour.vue";
import ChampRecherche from "../ui/ChampRecherche.vue";
import DateCalendrier from "../ui/DateCalendrier.vue";
import EnTete from "../ui/EnTete.vue";
import EtatVide from "../ui/EtatVide.vue";
import GroupCard from "../ui/GroupCard.vue";
import GroupRow from "../ui/GroupRow.vue";
import Icone from "../ui/Icone.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import PileTexte from "../ui/PileTexte.vue";
import RetourHaut from "../ui/RetourHaut.vue";
// Gardées sans planche, telles quelles.
import AppToast from "../components/AppToast.vue";
import DemoBanner from "../components/DemoBanner.vue";
import FaceState from "../components/FaceState.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import MeetingPrepSheet from "../components/MeetingPrepSheet.vue";
import MoreMenu from "../components/MoreMenu.vue";
import NewMeetingSheet from "../components/NewMeetingSheet.vue";
import OrpMeetingForm from "../components/OrpMeetingForm.vue";
import OrpOutcomeSheet from "../components/OrpOutcomeSheet.vue";

const InterviewPreparation = defineAsyncComponent(() => import("../components/InterviewPreparation.vue"));
const InlineConfirm = defineAsyncComponent(() => import("../components/InlineConfirm.vue"));
const FeuilleNomSheet = defineAsyncComponent(() => import("../components/FeuilleNomSheet.vue"));

type Meeting = components["schemas"]["MeetingOut"];

const {
  page,
  failed,
  editing,
  noting,
  meeting,
  prep,
  noApplications,
  started,
  notingMeeting,
  outcomeSaved,
  sheetLink,
  meetingSaved,
  adding,
  addingKind,
  openAdd,
  added,
  orpAdded,
  interviewAdded,
  confirmingMeeting,
  meetingConfirm,
  saveQuestions,
  toggle,
  phoneMeetingItems,
  applications,
  preparing,
  formOpen,
  noMeetings,
  addFirst,
  query,
  words,
  searchEmpty,
  openSheet,
  viewSheetFromPrep,
  LOADING_PHONE,
} = useRendezVous();
const { me } = useAuth();

// --- L'en-tête : les onglets de Candidatures (leurs nombres viennent de JobsView), replié au défilement. ---
type ParentTab = { value: string; label: string; to: Onglet["to"]; count?: number; tone?: string; hint?: string; test?: string };
const parentTabs = inject<Ref<ParentTab[]>>("candidaturesOnglets", ref([]));
const onglets = computed<Onglet[]>(() => parentTabs.value.map((t) => ({ ...t, tone: t.tone === "orange" ? "orange" : "bleu" })));

const list = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
function scrolled(): void {
  scrollTop.value = list.value?.scrollTop ?? 0;
}
const folded = computed(() => scrollTop.value > 0);
const backToTop = computed(() => scrollTop.value > 360);
function toTop(): void {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  list.value?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}

// --- Les trois groupes (planche RendezVous) : À venir, À noter, Passés ; chacun se replie (planche RendezVousRepliee). ---
type GroupKey = "venir" | "noter" | "passes";
const closedGroups = ref(new Set<GroupKey>());
function toggleGroup(key: GroupKey): void {
  const next = new Set(closedGroups.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  closedGroups.value = next;
}

const now = new Date();
const upcoming = computed<Upcoming[]>(() =>
  page.value ? upcomingAppointments(page.value.meeting ?? null, applications.value, now).filter((item) => appointmentMatches(item, words.value)) : [],
);
// « Aucun rendez-vous à venir » (planche RendezVousAucunAVenir) : la carte et « Ajouter », comme avant (OrpMeetingEmpty).
// Comme avant (OrpMeetingEmpty) : tant qu'aucun rendez-vous ORP n'est prévu, la carte reste, sous les entretiens à venir.
const noneUpcoming = computed(() => !meeting.value && !editing.value && !noApplications.value);
const lines = computed(() => (prep.value ? sheetLines(prep.value) : []));
const readyWord = computed(() => (lines.value.length ? "Feuille prête" : "Feuille à compléter"));
// La 2e ligne d'une ligne à venir (planche RendezVous) : « 9 h 30, ORP Renens », « Alpstack, 14 h, visio » (point 9).
function upcomingLine(item: Upcoming): string {
  if (item.kind === "orp") return [timeOfDay(item.at), item.meeting.place?.trim()].filter(Boolean).join(", ");
  const a = item.application;
  // Au milieu de la ligne, le format en minuscules (« Alpstack, 14 h, visio »).
  return [companyName(a.company), timeOfDay(item.at), interviewFormat(a)?.toLowerCase(), interviewPlace(a)].filter(Boolean).join(", ");
}
function cal(iso: string): { day: number; month: number } {
  const d = new Date(iso);
  return { day: d.getDate(), month: d.getMonth() + 1 };
}

type ToNoteRow = { key: string; at: string } & ({ kind: "orp"; meeting: Meeting } | (InterviewToNote & { kind: "point" }));
const toNoteRows = computed<ToNoteRow[]>(() => {
  if (!page.value) return [];
  const orp = meetingsToNote(page.value, now).filter((m) => meetingMatches(m, words.value));
  const points = interviewsToNote(applications.value, now).filter((item) =>
    appointmentMatches({ kind: "entretien", key: item.key, at: item.at, application: item.application }, words.value),
  );
  return [
    ...orp.map((m): ToNoteRow => ({ kind: "orp", key: `orp-${m.id}`, at: m.starts_at, meeting: m })),
    ...points.map((item): ToNoteRow => ({ ...item, kind: "point" })),
  ].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
});
const orpTitle = (at: string): string => `ORP ${dateInSentence(at, now).replace(/^le /, "du ")}`;
const pointLine = (item: InterviewToNote): string => `Entretien, ${companyName(item.application.company)}, ${dayMonthShort(todayDay(new Date(item.at)))}`;
// Le dernier rendez-vous ORP noté, une ligne de « Passés » au-dessus de Carnet ORP (point 14 de la décision du 22.12) :
// l'objectif convenu, sinon les mesures.
const lastNoted = computed<Meeting | null>(() => (page.value ? (notedMeetings(page.value, now).filter((m) => meetingMatches(m, words.value))[0] ?? null) : null));
function agreedLine(m: Meeting): string {
  if (m.agreed_target) return `Objectif : ${plural(m.agreed_target, "recherche", "recherches")} par mois`;
  return m.measures.map((x) => x.text).join(", ") || "Rien de particulier";
}
const pastCount = computed(() => page.value?.past.length ?? 0);

type Group = { key: GroupKey; title: string; count: string | null };
const groups = computed<Group[]>(() => {
  const list: Group[] = [];
  if (upcoming.value.length || noneUpcoming.value || editing.value || (meeting.value && confirmingMeeting.value)) {
    list.push({ key: "venir", title: "À venir", count: upcoming.value.length ? plural(upcoming.value.length, "rendez-vous", "rendez-vous") : null });
  }
  if (toNoteRows.value.length) list.push({ key: "noter", title: "À noter", count: plural(toNoteRows.value.length, "rendez-vous", "rendez-vous") });
  if (pastCount.value) list.push({ key: "passes", title: "Passés", count: null });
  return list;
});
const lastGroup = computed(() => groups.value.at(-1)?.key);

// La teinte des groupes (point 7 de la décision du 22.12) : bleu pour ce qui vient, pêche pour ce qui est à noter.
const TEINTES: Record<GroupKey, "bleu" | "peche" | "gris"> = { venir: "bleu", noter: "peche", passes: "gris" };

// --- La préparation du rendez-vous ORP (planche RendezVousFeuilleV2, refaite à part, question 1) : la page d'avant. ---
const prepOpen = ref(false);
const identity = useSheetIdentity();
const nameLine = computed(() => [identity.values.name, identity.values.office].map((v) => v.trim()).filter(Boolean).join(" · "));
const checked = computed(() => prep.value?.questions.filter((q) => q.checked).length ?? 0);
const sheetLine = computed(() => {
  const month = prep.value?.months?.at(-1);
  return [month ? plural(month.count, "recherche", "recherches") : "", plural(checked.value, "question", "questions")].filter(Boolean).join(", ");
});
const nameShown = ref(false);
const nameOpen = ref(false);
onMounted(() => {
  if (page.value?.meeting) void identity.load();
});
function openPrep(): void {
  void identity.load();
  prepOpen.value = true;
}
function openName(): void {
  nameShown.value = true;
  nameOpen.value = true;
}
function nameClosed(): void {
  if (!prepOpen.value) prepOpen.value = true;
  else nameOpen.value = false;
}
function prepareInterview(application: Application): void {
  preparing.value = application;
}

const imageVide = sceneFile("rendez-vous-vide", 234, false);
const imageVideSombre = sceneFile("rendez-vous-vide", 234, true);
</script>

<template>
  <div
    :class="['p-rdv', { vide: noMeetings }]"
    data-test="rendez-vous-telephone"
  >
    <header :class="['p-rdv-tete', { replie: folded }]">
      <EnTete
        title="Candidatures"
        :folded="folded"
      />
      <DemoBanner
        v-if="me?.demo"
        under-head
        class="p-rdv-demo"
      />
      <!-- Les états vides gardent la recherche (point 13 de la décision du 22.12) : les onglets ne sautent pas. -->
      <div class="p-rdv-recherche">
        <ChampRecherche
          :value="query"
          label="Rechercher un rendez-vous"
          placeholder="Poste, entreprise, lieu"
          @search="(q) => (query = q)"
        />
      </div>
      <Onglets
        :tabs="onglets"
        selected="rendez-vous"
        label="Candidatures"
      />
    </header>

    <div class="p-rdv-zone">
      <div
        ref="list"
        :class="['p-rdv-liste', { vide: noMeetings }]"
        tabindex="-1"
        @scroll.passive="scrolled"
      >
        <p
          v-if="failed"
          class="notice error"
        >
          Impossible de préparer le rendez-vous pour l’instant.
        </p>
        <LoadingBlocks
          v-else-if="!page"
          :rows="LOADING_PHONE"
        />
        <EtatVide
          v-else-if="noMeetings"
          :image="imageVide"
          :image-sombre="imageVideSombre"
          mini
          title="Aucun rendez-vous"
          action="Ajouter un rendez-vous"
          action-icon="plus"
          action-test="rdv-none-add"
          test="rdv-none-yet"
          @action="addFirst"
        >
          <!-- Sans candidature : le lien vers les offres, gardé sans planche. -->
          <RouterLink
            v-if="noApplications"
            to="/candidatures/offres"
            class="p-rdv-lien"
            data-test="see-offers"
          >
            Voir les offres
          </RouterLink>
        </EtatVide>
        <!-- Sans candidature, « Ajouter un rendez-vous » ouvre le formulaire ORP sur place, comme avant. -->
        <template v-else-if="formOpen && noApplications && !meeting">
          <OrpMeetingForm
            :meeting="null"
            @saved="meetingSaved"
            @cancel="formOpen = false"
          />
          <FaceState
            title="Pas encore de candidature"
            data-test="sheet-none-yet"
          >
            <p>Ta feuille ORP se remplit avec tes candidatures.</p>
            <RouterLink
              to="/candidatures/offres"
              class="p-rdv-lien"
              data-test="see-offers"
            >
              Voir les offres
            </RouterLink>
          </FaceState>
        </template>
        <template v-else>
          <!-- Modifier le rendez-vous ORP (« ⋯ ») : le formulaire d'avant, au-dessus des groupes. -->
          <OrpMeetingForm
            v-if="editing"
            :meeting="meeting"
            @saved="meetingSaved"
            @cancel="editing = false"
          />
          <GroupCard
            v-for="(group, index) in groups"
            :id="`rdv-${group.key}`"
            :key="group.key"
            :titre="group.title"
            :compte="group.count"
            :teinte="TEINTES[group.key]"
            :ouvert="!closedGroups.has(group.key)"
            :couche="index + 1"
            :derniere="group.key === lastGroup"
            :test="`rdv-section-${group.key}`"
            @toggle="toggleGroup(group.key)"
          >
            <ul class="p-rdv-lignes">
              <template v-if="group.key === 'venir'">
                <template
                  v-for="item in upcoming"
                  :key="item.key"
                >
                  <li
                    v-if="item.kind === 'orp' && meetingConfirm"
                    class="p-rdv-confirmer"
                  >
                    <InlineConfirm
                      block
                      v-bind="meetingConfirm"
                      @cancel="confirmingMeeting = false"
                    />
                  </li>
                  <li
                    v-else-if="item.kind === 'orp'"
                    class="p-rdv-orp"
                  >
                    <GroupRow
                      chevron
                      :label="upcomingLabel(item, readyWord, now)"
                      aria-haspopup="dialog"
                      test="rdv-prep-open"
                      @select="openPrep"
                    >
                      <template #debut>
                        <DateCalendrier
                          v-bind="cal(item.at)"
                          tone="orp"
                        />
                      </template>
                      <PileTexte
                        title="Rendez-vous ORP"
                        :line="upcomingLine(item)"
                        :status="readyWord"
                        :tone="lines.length ? 'pret' : 'neutre'"
                        :test-statut="lines.length ? 'rdv-ready' : 'rdv-todo'"
                      />
                    </GroupRow>
                    <!-- Le « ⋯ » du rendez-vous ORP (Modifier, Supprimer), gardé sans planche, à gauche du chevron. -->
                    <div
                      v-if="meeting && !started && !editing"
                      class="p-rdv-plus"
                    >
                      <MoreMenu
                        :items="phoneMeetingItems"
                        :inline="false"
                        label="Plus d’actions sur le rendez-vous ORP"
                        test-id="rdv-more"
                      />
                    </div>
                  </li>
                  <li v-else>
                    <GroupRow
                      chevron
                      :label="upcomingLabel(item, 'Entretien', now)"
                      :test="`rdv-prepare-${item.application.id}`"
                      @select="prepareInterview(item.application)"
                    >
                      <template #debut>
                        <DateCalendrier
                          v-bind="cal(item.at)"
                          tone="bleu"
                        />
                      </template>
                      <PileTexte
                        :title="item.application.job_title || 'Poste non indiqué'"
                        :line="upcomingLine(item)"
                      />
                    </GroupRow>
                  </li>
                </template>
                <li
                  v-if="noneUpcoming"
                  data-test="rdv-none-upcoming"
                >
                  <GroupRow
                    statique
                    retrait="aucun"
                    class="p-rdv-aucun"
                  >
                    <span class="p-rdv-aucun-texte">
                      <span class="p-rdv-aucun-titre">Aucun rendez-vous à venir</span>
                      <span class="p-rdv-aucun-sous">jobA1 prépare ta feuille la veille.</span>
                    </span>
                    <template #fin>
                      <BoutonContour
                        petit
                        aria-label="Ajouter un rendez-vous"
                        aria-haspopup="dialog"
                        data-test="meeting-add"
                        @click="openAdd()"
                      >
                        Ajouter
                      </BoutonContour>
                    </template>
                  </GroupRow>
                </li>
              </template>
              <template v-else-if="group.key === 'noter'">
                <li
                  v-for="row in toNoteRows"
                  :key="row.key"
                >
                  <GroupRow
                    v-if="row.kind === 'orp'"
                    :label="`${orpTitle(row.at)}, à noter`"
                    aria-haspopup="dialog"
                    test="rdv-note"
                    @select="noting = row.meeting.id"
                  >
                    <template #debut>
                      <DateCalendrier
                        v-bind="cal(row.at)"
                        tone="orp"
                      />
                    </template>
                    <PileTexte
                      :title="orpTitle(row.at)"
                      line="1 minute pour noter l’essentiel"
                    />
                  </GroupRow>
                  <GroupRow
                    v-else
                    :href="`/entretien/${row.application.id}/faire-le-point`"
                    :label="`${row.application.job_title || 'Poste non indiqué'}, ${pointLine(row)}, à noter`"
                    :test="`rdv-point-${row.application.id}`"
                    @select="$router.push(`/entretien/${row.application.id}/faire-le-point`)"
                  >
                    <template #debut>
                      <DateCalendrier
                        v-bind="cal(row.at)"
                        tone="orp"
                      />
                    </template>
                    <PileTexte
                      :title="row.application.job_title || 'Poste non indiqué'"
                      :line="pointLine(row)"
                    />
                  </GroupRow>
                </li>
              </template>
              <template v-else>
                <!-- Le dernier rendez-vous ORP noté et son objectif (point 14 de la décision du 22.12) : toucher le rouvre,
                     l’objectif s’y modifie. -->
                <li v-if="lastNoted">
                  <GroupRow
                    chevron
                    :label="`${pastTitle(lastNoted.starts_at, now)}, ${agreedLine(lastNoted)}`"
                    aria-haspopup="dialog"
                    test="rdv-agreed"
                    @select="noting = lastNoted.id"
                  >
                    <template #debut>
                      <DateCalendrier
                        v-bind="cal(lastNoted.starts_at)"
                        tone="gris"
                      />
                    </template>
                    <PileTexte
                      :title="pastTitle(lastNoted.starts_at, now)"
                      :line="agreedLine(lastNoted)"
                    />
                  </GroupRow>
                </li>
                <li>
                  <GroupRow
                    :label="`Carnet ORP, ${plural(pastCount, 'rendez-vous', 'rendez-vous')}`"
                    class="p-rdv-carnet-ligne"
                    test="rdv-log"
                    @select="openSheet('carnet')"
                  >
                    <span class="p-rdv-carnet">Carnet ORP</span>
                    <template #fin>
                      <span class="p-rdv-carnet-nombre">{{ plural(pastCount, "rendez-vous", "rendez-vous") }}<Icone
                        name="chevron-droite"
                        :size="18"
                        :stroke="2.4"
                      /></span>
                    </template>
                  </GroupRow>
                </li>
              </template>
            </ul>
          </GroupCard>
          <div
            v-if="searchEmpty"
            class="p-rdv-aucun-resultat"
            role="status"
            data-test="rdv-search-none"
          >
            <p>Aucun rendez-vous ne correspond</p>
            <BoutonContour
              petit
              data-test="rdv-search-clear"
              @click="query = ''"
            >
              Effacer la recherche
            </BoutonContour>
          </div>
          <!-- Aucune candidature encore (docs/128 §3), gardé sans planche : la feuille se remplira avec elles. -->
          <FaceState
            v-if="noApplications"
            title="Pas encore de candidature"
            data-test="sheet-none-yet"
          >
            <p>Ta feuille ORP se remplit avec tes candidatures.</p>
            <RouterLink
              to="/candidatures/offres"
              class="p-rdv-lien"
              data-test="see-offers"
            >
              Voir les offres
            </RouterLink>
          </FaceState>
        </template>
      </div>
      <RetourHaut
        v-if="backToTop"
        @click="toTop"
      />
    </div>
    <div
      class="p-rdv-marge"
      aria-hidden="true"
    />
  </div>

  <FeuilleNomSheet
    v-if="nameShown"
    :open="nameOpen"
    :identity="identity"
    class="rdv-prep-page"
    @close="nameClosed"
  />
  <MeetingPrepSheet
    v-if="meeting && !started"
    :open="prepOpen"
    :at="meeting.starts_at"
    :place="meeting.place"
    :lines="lines"
    :questions="prep?.questions ?? []"
    :checked="checked"
    :pdf="sheetLink"
    :name-line="nameLine"
    :sheet-line="sheetLine"
    :save="saveQuestions"
    @close="prepOpen = false"
    @sheet="viewSheetFromPrep"
    @toggle="toggle"
    @name="openName"
  />
  <OrpOutcomeSheet
    v-if="page"
    :meeting="notingMeeting"
    :target="page.target"
    @saved="outcomeSaved"
    @close="noting = null"
  />
  <InterviewPreparation
    v-if="preparing"
    :application="preparing"
    @close="preparing = null"
  />
  <NewMeetingSheet
    :open="adding"
    :kind="addingKind"
    :applications="applications"
    :planned="meeting && !started ? meeting : null"
    @close="adding = false"
    @orp="orpAdded"
    @interview="interviewAdded"
  />
  <AppToast
    v-if="added"
    :message="added"
    data-test="meeting-added"
    @close="added = ''"
  />
</template>

<style scoped>
/* La page occupe l'écran au-dessus de la barre du bas, comme la planche : l'en-tête, la liste qui défile, la marge
   de 22 px. Fond blanc, une carte par groupe : « À venir » bleue, « À noter » pêche, « Passés » gris clair (points 7 et
   11 de la décision du 22.12). */
.p-rdv {
  --page-pad: var(--space-5);
  --groupe-page: var(--bg-liste);
  --tabs-bg: var(--rail);
  --statut-neutre-bg: var(--statut-carte);
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg-liste); color: var(--text);
}
.p-rdv-tete { flex: none; display: flex; flex-direction: column; gap: var(--entete-gap); padding: var(--space-4) var(--page-pad) var(--space-3); transition: box-shadow var(--t-fast); }
.p-rdv-tete.replie { box-shadow: 0 1px 0 var(--line-muted); }
.p-rdv-recherche { display: flex; }
.p-rdv-demo { margin: 0 calc(-1 * var(--page-pad)); }
.p-rdv-zone { position: relative; flex: 1; min-height: 0; display: flex; }
.p-rdv-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; outline: none; scrollbar-width: none; }
.p-rdv-liste.vide { padding: 0 0 var(--space-6); }
/* Ce qui n'est pas une carte (chargement, erreur, formulaire, « Aucun rendez-vous ne correspond ») garde la marge. */
.p-rdv-liste:not(.vide) > :not(.ui-groupe) { margin-left: var(--page-pad); margin-right: var(--page-pad); }
.p-rdv-lignes { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
.p-rdv-lignes > li + li > :deep(.ui-ligne)::before {
  content: ""; position: absolute; top: 0; left: var(--ligne-retrait); right: var(--space-5); height: 1px; background: var(--line-muted);
}
/* Les calendriers de 48 px dans la place de la tuile de 44 px, comme la planche (le trait part à 76 px). */
.p-rdv-lignes :deep(.ui-ligne-debut) { width: auto; height: auto; margin-top: calc(-1 * var(--space-1)); }
.p-rdv-marge { flex: none; height: var(--nav-spacer); background: var(--bg-liste); }
/* « Aucun rendez-vous à venir » (planche RendezVousAucunAVenir) : le texte et « Ajouter ». */
.p-rdv-aucun-texte { display: flex; flex-direction: column; gap: var(--space-1); min-width: 0; }
.p-rdv-aucun-titre { font-size: var(--font-body); line-height: var(--space-5); font-weight: var(--weight-bold); color: var(--text); }
.p-rdv-aucun-sous { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
.p-rdv-confirmer { list-style: none; padding: var(--space-3) var(--space-5); }
.p-rdv-orp { position: relative; }
.p-rdv-plus { position: absolute; top: 50%; right: var(--space-8); z-index: 2; transform: translateY(-50%); }
/* « Carnet ORP » (planche RendezVous) : le titre aligné sur le texte des lignes, le nombre et le chevron à droite. */
.p-rdv-carnet { padding-left: calc(var(--ligne-tuile) - var(--space-6)); font-size: var(--font-body); font-weight: var(--weight-bold); }
.p-rdv-carnet-nombre { display: flex; align-items: center; gap: var(--tab-gap); font-size: var(--font-small); color: var(--text-secondary); }
.p-rdv-aucun-resultat { display: grid; justify-items: center; gap: var(--space-3); padding: var(--space-8) 0; font-weight: var(--weight-semibold); }
.p-rdv-aucun-resultat p { margin: 0; }
.p-rdv-lien { margin-top: var(--space-4); color: var(--primary-text); font-weight: var(--weight-bold); }
</style>

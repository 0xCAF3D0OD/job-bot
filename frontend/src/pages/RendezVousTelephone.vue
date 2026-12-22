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
  notedSummary,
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
import GroupHeader from "../ui/GroupHeader.vue";
import Icone from "../ui/Icone.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import PileCarteBase from "../ui/PileCarteBase.vue";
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
// La 2e ligne d'une carte à venir (planche RendezVous) : « 9 h 30 · ORP Renens », « Alpstack · 14 h · visio ».
function upcomingLine(item: Upcoming): string {
  if (item.kind === "orp") return [timeOfDay(item.at), item.meeting.place?.trim()].filter(Boolean).join(" · ");
  const a = item.application;
  // Au milieu de la ligne, le format en minuscules (« Alpstack · 14 h · visio »).
  return [companyName(a.company), timeOfDay(item.at), interviewFormat(a)?.toLowerCase(), interviewPlace(a)].filter(Boolean).join(" · ");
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
const pointLine = (item: InterviewToNote): string => `Entretien · ${companyName(item.application.company)} · ${dayMonthShort(todayDay(new Date(item.at)))}`;
// Le dernier rendez-vous ORP noté (« Derniers rendez-vous ORP » d'avant), gardé sans planche dans « Passés » (question 2).
const lastNoted = computed<Meeting | null>(() => (page.value ? (notedMeetings(page.value, now).filter((m) => meetingMatches(m, words.value))[0] ?? null) : null));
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

// Les couches de la pile : chaque feuille passe sur la précédente, d'un groupe à l'autre.
const layers = computed(() => {
  let n = 0;
  const at = new Map<string, number>();
  for (const item of upcoming.value) at.set(item.key, ++n);
  for (const row of toNoteRows.value) at.set(row.key, ++n);
  if (lastNoted.value) at.set("noted", ++n);
  at.set("carnet", ++n);
  return at;
});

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
        :basse="noMeetings"
      />
      <DemoBanner
        v-if="me?.demo"
        under-head
        class="p-rdv-demo"
      />
      <div
        v-if="!noMeetings"
        class="p-rdv-recherche"
      >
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
          <template
            v-for="(group, index) in groups"
            :key="group.key"
          >
            <GroupHeader
              :class="['p-rdv-groupe', index === 0 ? 'premier' : 'suivant']"
              :style="{ zIndex: 30 + index * 10 }"
              :title="group.title"
              :count="group.count ?? ''"
              :expanded="!closedGroups.has(group.key)"
              :controls="`rdv-${group.key}`"
              :data-test="`rdv-section-${group.key}`"
              @toggle="toggleGroup(group.key)"
            />
            <div
              :id="`rdv-${group.key}`"
              :class="['p-rdv-corps', { replie: closedGroups.has(group.key), dernier: group.key === lastGroup }]"
              :style="{ zIndex: 10 + index * 10 }"
            >
              <ul class="p-rdv-pile">
                <template v-if="group.key === 'venir'">
                  <template
                    v-for="(item, at) in upcoming"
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
                    <PileCarteBase
                      v-else-if="item.kind === 'orp'"
                      :layer="layers.get(item.key) ?? 1"
                      :fin="group.key !== lastGroup && at === upcoming.length - 1 && !noneUpcoming"
                      :label="upcomingLabel(item, readyWord, now)"
                      aria-haspopup="dialog"
                      test="rdv-prep-open"
                      @select="openPrep"
                    >
                      <DateCalendrier
                        v-bind="cal(item.at)"
                        tone="orp"
                      />
                      <PileTexte
                        title="Rendez-vous ORP"
                        :line="upcomingLine(item)"
                        :status="readyWord"
                        :tone="lines.length ? 'pret' : 'neutre'"
                        :test-statut="lines.length ? 'rdv-ready' : 'rdv-todo'"
                      />
                    </PileCarteBase>
                    <PileCarteBase
                      v-else
                      :layer="layers.get(item.key) ?? 1"
                      :fin="group.key !== lastGroup && at === upcoming.length - 1 && !noneUpcoming"
                      :label="upcomingLabel(item, 'Entretien', now)"
                      :test="`rdv-prepare-${item.application.id}`"
                      @select="prepareInterview(item.application)"
                    >
                      <DateCalendrier
                        v-bind="cal(item.at)"
                        tone="bleu"
                      />
                      <PileTexte
                        :title="item.application.job_title || 'Poste non indiqué'"
                        :line="upcomingLine(item)"
                      />
                    </PileCarteBase>
                  </template>
                  <li
                    v-if="noneUpcoming"
                    class="p-rdv-aucun"
                    data-test="rdv-none-upcoming"
                    :style="{ zIndex: upcoming.length + 1 }"
                  >
                    <div class="p-rdv-aucun-texte">
                      <p class="p-rdv-aucun-titre">
                        Aucun rendez-vous à venir
                      </p>
                      <p class="p-rdv-aucun-sous">
                        jobA1 prépare ta feuille la veille.
                      </p>
                    </div>
                    <BoutonContour
                      petit
                      aria-label="Ajouter un rendez-vous"
                      aria-haspopup="dialog"
                      data-test="meeting-add"
                      @click="openAdd()"
                    >
                      Ajouter
                    </BoutonContour>
                  </li>
                </template>
                <template v-else-if="group.key === 'noter'">
                  <template
                    v-for="(row, at) in toNoteRows"
                    :key="row.key"
                  >
                    <PileCarteBase
                      v-if="row.kind === 'orp'"
                      :layer="layers.get(row.key) ?? 1"
                      :fin="group.key !== lastGroup && at === toNoteRows.length - 1"
                      :label="`${orpTitle(row.at)}, à noter`"
                      test="rdv-note"
                      @select="noting = row.meeting.id"
                    >
                      <DateCalendrier
                        v-bind="cal(row.at)"
                        tone="orp"
                      />
                      <PileTexte
                        :title="orpTitle(row.at)"
                        line="1 minute pour noter l’essentiel"
                      />
                    </PileCarteBase>
                    <PileCarteBase
                      v-else
                      :layer="layers.get(row.key) ?? 1"
                      :fin="group.key !== lastGroup && at === toNoteRows.length - 1"
                      :href="`/entretien/${row.application.id}/faire-le-point`"
                      :label="`${row.application.job_title || 'Poste non indiqué'}, ${pointLine(row)}, à noter`"
                      :test="`rdv-point-${row.application.id}`"
                      @select="$router.push(`/entretien/${row.application.id}/faire-le-point`)"
                    >
                      <DateCalendrier
                        v-bind="cal(row.at)"
                        tone="orp"
                      />
                      <PileTexte
                        :title="row.application.job_title || 'Poste non indiqué'"
                        :line="pointLine(row)"
                      />
                    </PileCarteBase>
                  </template>
                </template>
                <template v-else>
                  <!-- Le dernier rendez-vous noté, gardé sans planche (question 2) : toucher le rouvre pour le modifier. -->
                  <PileCarteBase
                    v-if="lastNoted"
                    :layer="layers.get('noted') ?? 1"
                    :label="`${pastTitle(lastNoted.starts_at, now)}, ce qui a été convenu : ${notedSummary(lastNoted)}`"
                    test="rdv-agreed"
                    @select="noting = lastNoted.id"
                  >
                    <DateCalendrier
                      v-bind="cal(lastNoted.starts_at)"
                      tone="orp"
                    />
                    <PileTexte
                      :title="pastTitle(lastNoted.starts_at, now)"
                      :line="notedSummary(lastNoted)"
                    />
                  </PileCarteBase>
                  <PileCarteBase
                    :layer="layers.get('carnet') ?? 1"
                    :label="`Carnet ORP, ${plural(pastCount, 'rendez-vous', 'rendez-vous')}`"
                    test="rdv-log"
                    @select="openSheet('carnet')"
                  >
                    <span class="p-rdv-carnet">Carnet ORP</span>
                    <span class="p-rdv-carnet-nombre">{{ plural(pastCount, "rendez-vous", "rendez-vous") }}<Icone
                      name="chevron-droite"
                      :size="18"
                      :stroke="2.4"
                    /></span>
                  </PileCarteBase>
                </template>
              </ul>
              <!-- Le « ⋯ » de la carte ORP (Modifier, Supprimer), gardé sans planche, dans le coin de sa carte. -->
              <div
                v-if="group.key === 'venir' && meeting && !started && !editing && !meetingConfirm && upcoming.some((i) => i.kind === 'orp')"
                class="p-rdv-plus"
                :style="{ top: `${upcoming.findIndex((i) => i.kind === 'orp') * 80}px` }"
              >
                <MoreMenu
                  :items="phoneMeetingItems"
                  :inline="false"
                  label="Plus d’actions sur le rendez-vous ORP"
                  test-id="rdv-more"
                />
              </div>
            </div>
          </template>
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
          <div
            v-if="groups.length"
            class="p-rdv-fond"
            aria-hidden="true"
          />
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
   blanche de 22 px. */
.p-rdv {
  --page-pad: var(--space-5);
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
}
.p-rdv-tete { flex: none; display: flex; flex-direction: column; gap: var(--entete-gap); padding: var(--space-4) var(--page-pad) var(--space-3); transition: box-shadow var(--t-fast); }
.p-rdv-tete.replie { box-shadow: 0 1px 0 var(--line); }
.p-rdv-recherche { display: flex; }
.p-rdv-demo { margin: 0 calc(-1 * var(--page-pad)); }
.p-rdv-zone { position: relative; flex: 1; min-height: 0; display: flex; }
.p-rdv-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; padding: 0 var(--page-pad); overscroll-behavior: contain; outline: none; }
.p-rdv-liste.vide { padding: 0 0 var(--space-6); }
.p-rdv-groupe { position: relative; }
.p-rdv-groupe.premier { margin: calc(-1 * var(--space-2)) 0 calc(-1 * var(--space-1)); }
.p-rdv-groupe.suivant { margin: calc(-1 * var(--groupe-sur-feuille)) 0 calc(-1 * var(--space-1)); }
.p-rdv-corps { position: relative; flex: none; display: flex; flex-direction: column; margin: 0 calc(-1 * var(--page-pad)); padding: 0 var(--page-pad); border-top: 1px solid transparent; }
.p-rdv-corps.replie { box-sizing: content-box; height: var(--corps-replie); overflow: hidden; background: var(--surface); border-top-color: var(--line); border-radius: 0 var(--space-4) 0 0; }
.p-rdv-corps.dernier.replie { height: var(--corps-replie-dernier); }
.p-rdv-corps.replie > * { visibility: hidden; }
.p-rdv-pile { margin: 0; padding: 0; display: flex; flex-direction: column; }
.p-rdv-fond { position: relative; z-index: 90; flex: 1 0 auto; min-height: var(--fond-min); margin: calc(-1 * var(--pile-over)) calc(-1 * var(--page-pad)) 0; background: var(--surface); }
.p-rdv-marge { flex: none; height: var(--nav-spacer); background: var(--surface); }
.p-rdv.vide .p-rdv-marge { background: var(--bg); }
/* « Aucun rendez-vous à venir » (planche RendezVousAucunAVenir) : une feuille de 144 px, le texte et « Ajouter ». */
.p-rdv-aucun {
  position: relative; box-sizing: border-box; display: flex; flex-wrap: nowrap; align-items: flex-start; gap: var(--space-3); height: var(--rdv-aucun-h);
  margin: 0 calc(-1 * var(--page-pad)); padding: var(--space-6) var(--page-pad) var(--rdv-aucun-bas); list-style: none; background: var(--surface);
  border-top: 1px solid var(--line); border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow);
}
.p-rdv-pile > * + .p-rdv-aucun { margin-top: calc(-1 * var(--pile-over)); }
.p-rdv-aucun-texte { flex: 1; min-width: 0; }
.p-rdv-aucun-titre { margin: 0; font-size: var(--font-body); line-height: var(--space-5); font-weight: var(--weight-bold); color: var(--text); }
.p-rdv-aucun-sous { margin: var(--space-1) 0 0; font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
.p-rdv-confirmer { list-style: none; }
.p-rdv-plus { position: absolute; right: 0; z-index: 100; }
/* « Carnet ORP » (planche RendezVous) : le titre en 15 px gras, le nombre et le chevron à droite. */
.p-rdv-carnet { font-size: var(--font-label); font-weight: var(--weight-bold); }
.p-rdv-carnet-nombre { display: flex; align-items: center; gap: var(--tab-gap); font-size: var(--font-small); color: var(--text-secondary); }
.p-rdv-aucun-resultat { display: grid; justify-items: center; gap: var(--space-3); padding: var(--space-8) 0; font-weight: var(--weight-semibold); }
.p-rdv-aucun-resultat p { margin: 0; }
.p-rdv-lien { margin-top: var(--space-4); color: var(--primary-text); font-weight: var(--weight-bold); }
</style>

<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import AppIcon from "../components/AppIcon.vue";
import AppToast from "../components/AppToast.vue";
import BusyButton from "../components/BusyButton.vue";
import EmptyState from "../components/EmptyState.vue";
import FaceState from "../components/FaceState.vue";
import FormField from "../components/FormField.vue";
import CopyButton from "../components/CopyButton.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
import IconButton from "../components/IconButton.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import MoreMenu from "../components/MoreMenu.vue";
import OrpMeetingEmpty from "../components/OrpMeetingEmpty.vue";
import NewMeetingSheet from "../components/NewMeetingSheet.vue";
import OrpMeetingForm from "../components/OrpMeetingForm.vue";
import OrpOutcomeSheet from "../components/OrpOutcomeSheet.vue";
import RendezVousDesktop from "../components/RendezVousDesktop.vue";
import HoverNote from "../components/HoverNote.vue";
import SavedStatus from "../components/SavedStatus.vue";
import FieldSaveStatus from "../components/FieldSaveStatus.vue";
// Ouverte à la demande (« Préparer l’entretien ») : chargée à ce moment-là, ce qui compense le poids des onglets
// gardés (Kevin, 30.11.2026).
const InterviewPreparation = defineAsyncComponent(() => import("../components/InterviewPreparation.vue"));
import RendezVousPhone from "../components/orp/RendezVousPhone.vue";
import OfferSearch from "../components/OfferSearch.vue";
// La confirmation de suppression (paquet du 18.12), chargée seulement quand elle s'ouvre : poids des Rendez-vous.
const InlineConfirm = defineAsyncComponent(() => import("../components/InlineConfirm.vue"));

import { dateInSentence } from "../lib/dates/dates";
import { plural } from "../lib/format/format";
import { useRendezVous } from "../composables/useRendezVous";

// La logique est dans composables/useRendezVous.ts, partagée avec la page neuve des Rendez-vous du téléphone.
const {
  savedAt,
  aiNote,
  page,
  failed,
  editing,
  custom,
  identity,
  name,
  message,
  noting,
  writing,
  writeMessage,
  meeting,
  prep,
  monthTitle,
  pendingObligations,
  noApplications,
  started,
  conclusion,
  monthValue,
  blockersLine,
  dutiesValue,
  dayText,
  agreed,
  notingMeeting,
  outcomeSaved,
  writeSheet,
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
  addQuestion,
  phoneMeetingItems,
  meetingItems,
  phone,
  sheetPart,
  sheetView,
  compact,
  wideView,
  applications,
  preparing,
  loadApplications,
  noMeetings,
  addFirst,
  query,
  words,
  searchEmpty,
  openSheet,
  nameLine,
  openName,
  viewSheetFromPrep,
  logRow,
  here,
  LOADING_PHONE,
  LOADING_DESK,
} = useRendezVous();
// `logRow` est la référence de gabarit du carnet (ref="logRow"), lue par la logique.
void logRow;
</script>

<template>
  <section :class="['jobs-body', 'orp-meeting', { 'jobs-empty': noMeetings }]">
    <Teleport
      v-if="phone && !sheetView && !noMeetings"
      to="#jobs-tools"
      :disabled="!here"
      defer
    >
      <OfferSearch
        class="rdv-search"
        :value="query"
        placeholder="Poste, entreprise, lieu"
        label="Rechercher un rendez-vous"
        @search="query = $event"
      />
    </Teleport>
    <p
      v-if="failed"
      class="notice error"
    >
      Impossible de préparer le rendez-vous pour l’instant.
    </p>
    <LoadingBlocks
      v-else-if="!page"
      :class="{ 'rdv-loading': !phone }"
      :rows="phone ? LOADING_PHONE : LOADING_DESK"
    />
    <EmptyState
      v-else-if="noMeetings"
      scene="rendez-vous-vide"
      :width="117"
      :desktop-width="180"
      title="Aucun rendez-vous"
      pill="jobA1 prépare ta feuille la veille"
      pill-icon="calendar"
      data-test="rdv-none-yet"
    >
      <template #actions>
        <button
          type="button"
          class="primary"
          data-test="rdv-none-add"
          @click="addFirst"
        >
          <AppIcon name="plus" />Ajouter un rendez-vous
        </button>
      </template>
      <!-- Sans candidature : le lien vers les offres d’avant reste, sous le bouton (texte hors carte = lien). -->
      <RouterLink
        v-if="noApplications"
        to="/candidatures/offres"
        class="link"
        data-test="see-offers"
      >
        Voir les offres
      </RouterLink>
    </EmptyState>
    <RendezVousDesktop
      v-else-if="wideView"
      :page="page"
      :applications="applications"
      :sheet-link="sheetLink"
      :meeting-items="editing ? [] : meetingItems"
      :meeting-confirm="meetingConfirm"
      :editing="editing"
      :save-questions="saveQuestions"
      :name-line="nameLine"
      :reload-applications="loadApplications"
      @keep-meeting="confirmingMeeting = false"
      @toggle="toggle"
      @sheet="openSheet()"
      @name="openName"
      @prepare="preparing = $event"
      @note="noting = $event"
      @saved="meetingSaved"
      @cancel="editing = false"
      @add="openAdd"
    />
    <template v-else>
      <!-- Ordre de la planche RendezVous du 18.11 (Kevin, 18.11) : « À venir », puis « À noter », puis les derniers
           rendez-vous ORP. Avant : « À noter » en premier (corrections du 9 novembre). -->
      <RendezVousPhone
        v-if="compact"
        part="upcoming"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :meeting-items="editing ? [] : phoneMeetingItems"
        :meeting-confirm="meetingConfirm"
        :words="words"
        :save-questions="saveQuestions"
        @keep-meeting="confirmingMeeting = false"
        @toggle="toggle"
        @sheet="viewSheetFromPrep"
        @prepare="preparing = $event"
      />
      <RendezVousPhone
        v-if="compact"
        part="to-note"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :words="words"
        @note="noting = $event"
      />
      <div
        v-if="searchEmpty"
        class="sent-none"
        role="status"
        data-test="rdv-search-none"
      >
        <p>Aucun rendez-vous ne correspond</p>
        <button
          type="button"
          class="secondary"
          data-test="rdv-search-clear"
          @click="query = ''"
        >
          Effacer la recherche
        </button>
      </div>
      <!-- La conclusion d'abord (règles §3.2, décision du 25/10) : date, heure et lieu, et le « ⋯ » du rendez-vous à
           droite (dessous sur téléphone). Plus de lien « Préparer » : il menait à la section juste en dessous (K30,
           décision de Kevin du 17.11). -->
      <div
        v-if="conclusion.length && !compact"
        class="orp-conclusion"
      >
        <p
          class="offers-sentence"
          data-test="meeting-when"
        >
          <component
            :is="part.strong ? 'strong' : 'span'"
            v-for="(part, index) in conclusion"
            :key="index"
            :class="{ 'orp-late': part.late }"
          >
            {{ part.text }}
          </component>
        </p>
        <div class="orp-conclusion-actions">
          <MoreMenu
            v-if="meeting && !editing"
            :items="meetingItems"
            label="Plus d’actions sur le rendez-vous"
            test-id="meeting-more"
          />
        </div>
      </div>
      <InlineConfirm
        v-if="meetingConfirm && !compact"
        block
        class="orp-meeting-confirm"
        v-bind="meetingConfirm"
        @cancel="confirmingMeeting = false"
      />
      <!-- Préparer (docs/130 §B, docs/133 §4) : ce qu'on modifie, chaque carte sur toute la
           largeur pour que le texte respire : les questions, la feuille. -->
      <!-- Sans candidature, seul le formulaire du rendez-vous reste : pas de titre (1.6.24, comme Figma). -->
      <h2
        v-if="prep && !noApplications && !compact"
        class="section-title orp-section"
      >
        Préparer
      </h2>
      <div class="orp-meeting-sheet">
        <!-- Aucun rendez-vous à venir (maquette RendezVous, état `vide`) : le personnage, le formulaire compact ;
             pas avec l’écran « Pas encore de candidature », un seul des trois par écran. -->
        <OrpMeetingEmpty
          v-if="!meeting && !editing && !noApplications"
          @add="openAdd"
        />
        <OrpMeetingForm
          v-else-if="!meeting || editing"
          :meeting="editing ? meeting : null"
          @saved="meetingSaved"
          @cancel="editing = false"
        />
        <div
          v-else-if="started && !compact"
          class="form-card"
          data-test="meeting"
        >
          <div class="orp-meeting-when">
            <h2>Ce qui a été convenu</h2>
          </div>
          <dl
            v-if="meeting.outcome_at"
            class="orp-agreed"
            data-test="meeting-agreed"
          >
            <template
              v-for="line in agreed(meeting)"
              :key="line.label"
            >
              <dt>{{ line.label }}</dt>
              <dd>{{ line.text }}</dd>
            </template>
          </dl>
          <div class="form-actions">
            <button
              type="button"
              :class="{ secondary: !!meeting.outcome_at }"
              data-test="meeting-outcome"
              @click="noting = meeting.id"
            >
              {{ meeting.outcome_at ? "Modifier ce qui a été convenu" : "Noter ce qui a été convenu" }}
            </button>
          </div>
        </div>
        <template v-if="prep && !noApplications && !compact">
          <section
            class="form-card"
            data-test="sheet-questions"
          >
            <h2>Questions au conseiller</h2>
            <p
              v-if="!meeting"
              class="hint"
            >
              Indique d’abord la date du rendez-vous : tes questions lui seront rattachées.
            </p>
            <ul class="orp-meeting-questions">
              <li
                v-for="question in prep.questions"
                :key="question.key"
              >
                <label>
                  <input
                    type="checkbox"
                    :checked="question.checked"
                    :disabled="!meeting"
                    :data-test="`question-${question.key}`"
                    @change="toggle(question, ($event.target as HTMLInputElement).checked)"
                  >
                  {{ question.text }}
                </label>
              </li>
            </ul>
            <SavedStatus :at="savedAt" />
            <FormField
              v-if="meeting"
              v-slot="{ id, describedby, invalid }"
              label="Une autre question"
              class="orp-question-new"
            >
              <form
                class="inline-field"
                @submit.prevent="addQuestion()"
              >
                <input
                  :id="id"
                  v-model="custom"
                  class="field-compact"
                  type="text"
                  maxlength="300"
                  :aria-describedby="describedby"
                  :aria-invalid="invalid"
                  data-test="question-new"
                >
                <IconButton
                  type="submit"
                  icon="plus"
                  label="Ajouter la question"
                  data-test="question-add"
                />
              </form>
            </FormField>
            <p
              v-if="message"
              role="status"
              class="notice error"
            >
              {{ message }}
            </p>
            <p class="hint">
              Sur tes droits, c’est ton conseiller qui répond.
            </p>
          </section>

          <section
            class="form-card orp-sheet-wide"
            data-test="sheet-download"
          >
            <h2>La feuille</h2>
            <p class="setting-desc">
              Rien n’est envoyé à l’ORP : tu la télécharges, ou tu l’envoies toi-même.
            </p>
            <FormField
              v-slot="{ id, describedby, invalid }"
              class="orp-sheet-name"
              label="Ton nom sur la feuille"
              optional
              :width="20"
            >
              <input
                :id="id"
                v-model="name"
                type="text"
                maxlength="120"
                autocomplete="name"
                :aria-describedby="`${describedby ?? ''} ${id}-save`.trim()"
                :aria-invalid="invalid"
                data-test="sheet-name"
                @change="identity.save('name')"
              >
              <FieldSaveStatus
                :id="`${id}-save`"
                :state="identity.states.name"
                reserve
                @retry="identity.save('name')"
              />
            </FormField>
            <!-- Une colonne (décision du 25/10) : la seule action principale, puis l'IA en contour. -->
            <div class="form-actions orp-sheet-actions">
              <a
                class="button-link primary-link"
                :href="sheetLink"
                download
                data-test="sheet-pdf"
              ><span class="with-icon"><AppIcon name="download" />Télécharger la feuille (PDF)</span></a>
              <BusyButton
                v-if="meeting"
                class="secondary"
                :busy="writing"
                busy-label="Rédaction…"
                data-test="sheet-write"
                @click="writeSheet"
              >
                <HoverNote :text="aiNote('Environ 0,02 CHF.')">
                  <span class="with-icon"><AppIcon name="ai" />{{ meeting.sheet_text ? "Rédiger à nouveau" : "Rédiger avec l’IA" }}</span>
                </HoverNote>
              </BusyButton>
            </div>
            <!-- Le même contenu en message, rédigé par l'IA (docs/130 §B). -->
            <div
              v-if="meeting"
              class="orp-sheet-message"
              data-test="sheet-ai"
            >
              <p
                v-if="meeting.sheet_text"
                class="orp-sheet-text"
                data-test="sheet-text"
              >
                {{ meeting.sheet_text }}
              </p>
              <CopyButton
                v-if="meeting.sheet_text"
                :value="meeting.sheet_text"
                label="Copier le message"
                test-id="sheet-copy"
              />
              <p
                v-if="writeMessage"
                role="status"
                class="notice error"
              >
                {{ writeMessage }}
              </p>
              <p class="hint">
                Ni ton nom, ni le lieu, ni ton conseiller ne partent à l’IA.
              </p>
            </div>
          </section>
        </template>
      </div>
      <!-- Aucune candidature encore (docs/128 §3) : la feuille se remplira avec elles. -->
      <FaceState
        v-if="noApplications"
        title="Pas encore de candidature"
        data-test="sheet-none-yet"
      >
        <p>Ta feuille ORP se remplit avec tes candidatures.</p>
        <div class="face-state-actions">
          <!-- Un lien (décision du 25/10) : « Enregistrer » reste la seule action principale. -->
          <RouterLink
            to="/candidatures/offres"
            class="link"
            data-test="see-offers"
          >
            Voir les offres
          </RouterLink>
        </div>
      </FaceState>
      <!-- Le mois (règles §3.4, décision du 25/10) : une ligne repliable par partie, avec son résumé ;
           « Le mois en bref » ouvert ; une partie vide ne s’affiche pas (docs/131 §B.8). -->
      <RendezVousPhone
        v-if="compact"
        part="past"
        :page="page"
        :applications="applications"
        :sheet-link="sheetLink"
        :words="words"
        @note="noting = $event"
        @log="openSheet('carnet')"
      />
      <template v-if="((prep && !noApplications) || page.past.length) && !compact">
        <h2 class="section-title orp-section">
          Le mois
        </h2>
        <div
          class="orp-month-rows"
          data-test="sheet-facts"
        >
          <template v-if="prep && !noApplications">
            <DisclosureRow
              title="Le mois en bref"
              icon="stats"
              :description="monthValue || 'Le résumé de tes derniers mois'"
              start-open
              data-test="sheet-summary"
            >
              <!-- Une ligne de chiffres par mois (docs/131 §A.5) ; le texte complet va à la feuille. -->
              <ul
                v-if="prep.months?.length"
                class="orp-month-lines"
              >
                <li
                  v-for="month in prep.months"
                  :key="month.month"
                >
                  <strong>{{ monthTitle(month.month) }}</strong> · {{ plural(month.count, "candidature", "candidatures") }}{{ month.target ? ` sur ${month.target}` : "" }} · {{ plural(month.answered, "réponse", "réponses") }} · {{ plural(month.interviews, "entretien", "entretiens") }}
                </li>
              </ul>
              <template v-else>
                <p
                  v-for="line in prep.summaries"
                  :key="line"
                >
                  {{ line }}
                </p>
              </template>
            </DisclosureRow>
            <DisclosureRow
              v-if="prep.blockers.length || prep.works"
              title="Ce qui bloque"
              icon="alert"
              :description="blockersLine"
              data-test="sheet-blockers"
            >
              <ul v-if="prep.blockers.length">
                <li
                  v-for="line in prep.blockers"
                  :key="line"
                >
                  {{ line }}
                </li>
              </ul>
              <p
                v-if="prep.works"
                class="orp-meeting-works"
              >
                Ce qui marche : {{ prep.works }}
              </p>
            </DisclosureRow>
            <DisclosureRow
              v-if="prep.missing.length"
              title="Compétences demandées qui manquent"
              icon="book"
              :description="`Le plus demandé : ${prep.missing[0]!.skill}`"
              data-test="sheet-missing"
            >
              <ul v-if="prep.missing.length">
                <li
                  v-for="item in prep.missing"
                  :key="item.skill"
                >
                  <strong>{{ item.skill }}</strong> : demandé dans {{ item.count }} des
                  {{ plural(prep.offers, "offre bien notée", "offres bien notées") }} des 3 derniers mois.
                  <RouterLink
                    v-if="item.training_title"
                    to="/bilan/formations"
                  >
                    {{ item.training_title }}
                  </RouterLink>
                </li>
              </ul>
            </DisclosureRow>
            <DisclosureRow
              v-if="pendingObligations.length"
              title="Obligations et échéances"
              icon="clock"
              :description="dutiesValue"
              data-test="sheet-obligations"
            >
              <ul class="orp-meeting-duties">
                <li
                  v-for="item in pendingObligations"
                  :key="item.text"
                >
                  {{ item.text }}
                </li>
              </ul>
            </DisclosureRow>
          </template>
          <!-- Le carnet, replié (docs/130 §B) : « Modifier » sur la ligne de chaque rendez-vous. -->
          <DisclosureRow
            v-if="page.past.length"
            ref="logRow"
            class="orp-log"
            :start-open="sheetPart === 'carnet'"
            title="Le carnet"
            icon="calendar"
            :description="`${plural(page.past.length, 'rendez-vous', 'rendez-vous')}, le dernier ${dateInSentence(page.past[0]!.starts_at)}`"
            data-test="meeting-log"
          >
            <ul>
              <li
                v-for="item in page.past"
                :key="item.id"
              >
                <div class="orp-log-head">
                  <h3>{{ dayText(item.starts_at) }}<span v-if="item.place"> · {{ item.place }}</span></h3>
                  <button
                    v-if="item.outcome_at"
                    type="button"
                    class="link"
                    :data-test="`log-outcome-${item.id}`"
                    @click="noting = item.id"
                  >
                    Modifier
                  </button>
                </div>
                <dl
                  v-if="item.outcome_at"
                  class="orp-agreed"
                >
                  <template v-if="item.asked.length">
                    <dt>Questions</dt>
                    <dd>{{ item.asked.join(" · ") }}</dd>
                  </template>
                  <template
                    v-for="line in agreed(item)"
                    :key="line.label"
                  >
                    <dt>{{ line.label }}</dt>
                    <dd>{{ line.text }}</dd>
                  </template>
                </dl>
                <button
                  v-if="!item.outcome_at"
                  type="button"
                  class="orp-log-note"
                  :data-test="`log-outcome-${item.id}`"
                  @click="noting = item.id"
                >
                  Noter ce qui a été convenu
                </button>
              </li>
            </ul>
          </DisclosureRow>
        </div>
      </template>
    </template>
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
  </section>
</template>

<style>
/* Liste Rendez-vous sur téléphone (planche RendezVous du 18.11) : le bloc « Préparer » vide de la vue téléphone ne
   doit pas ajouter un écart de grille de 16 px avant « Derniers rendez-vous ORP » (16 px sur la planche, 40 avant). */
.orp-meeting-sheet:empty { display: none; }
/* Ordinateur, le temps du chargement (contrôle du 17.12, CLS) : la liste et le détail chargés remplissent la fenêtre
   jusqu'en bas (useLinkedNotch) ; le squelette aussi, pour que le pied de page ne passe pas de l'écran au-dessous. Le
   haut de la grille est à 200 px environ (en-tête, onglets, bandeau de démo). */
.rdv-loading { --rdv-loading-top: 200px; min-height: calc(100dvh - var(--rdv-loading-top)); }
/* « Noter ce qui a été convenu » dans le carnet (K28 de l'audit du 17.11) : la pilule bleu pâle de 48 px des planches
   BilanResultats et RendezVousPreparer, texte centré, 12 px sous la ligne du rendez-vous ; à sa largeur sur ordinateur. */
.orp-log .orp-log-note {
  display: flex; align-items: center; justify-content: center; min-height: var(--btn-tertiary); margin-top: var(--space-3);
  padding: 0 var(--space-6); border: 0; border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text);
  font-size: var(--font-label); font-weight: var(--weight-bold);
}
</style>

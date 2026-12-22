<script setup lang="ts">
import { defineAsyncComponent } from "vue";

import AppIcon from "../components/AppIcon.vue";
import IconButton from "../components/IconButton.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import NetworkError from "../components/NetworkError.vue";
import ApplicationCard from "../components/ApplicationCard.vue";
import OfferLine from "../components/OfferLine.vue";
import ApplicationPanel from "../components/ApplicationPanel.vue";
import SidePanel from "../components/SidePanel.vue";
import ApplicationForm from "../components/ApplicationForm.vue";
import BottomSheet from "../components/BottomSheet.vue";
import DisclosureRow from "../components/DisclosureRow.vue";
// Le formulaire d'entretien ne s'ouvre qu'après un clic : chargé à la demande, comme l'Assistant (poids de Suivi, audit du 17.11).
const InterviewForm = defineAsyncComponent(() => import("../components/InterviewForm.vue"));
import InterviewPreparation from "../components/InterviewPreparation.vue";
import MomentScreen from "../components/MomentScreen.vue";
import OrpBlocks from "../components/OrpBlocks.vue";
import OrpGoalCard from "../components/OrpGoalCard.vue";
import OrpSearchRows from "../components/OrpSearchRows.vue";
import OrpSheet from "../components/OrpSheet.vue";
import SuiviCalendar from "../components/SuiviCalendar.vue";
import CardHead from "../components/CardHead.vue";
import EmptyState from "../components/EmptyState.vue";
import MoreMenu from "../components/MoreMenu.vue";
import EngagementMoment from "../components/EngagementMoment.vue";
import ShowMore from "../components/ShowMore.vue";
import SuccessCard from "../components/SuccessCard.vue";
import InlineConfirm from "../components/InlineConfirm.vue";
import SentCard from "../components/SentCard.vue";
import SentDetail from "../components/SentDetail.vue";
import LinkedDetail from "../components/LinkedDetail.vue";
import LinkedPin from "../components/LinkedPin.vue";
import SentFilterPanel from "../components/applications/SentFilterPanel.vue";
import SentFilters from "../components/SentFilters.vue";
import SentPhoneFilters from "../components/applications/SentPhoneFilters.vue";
// Les justificatifs du mois passé (§58 du 17.11) : seulement sur la page Suivi ORP du téléphone, chargés à part pour ne
// pas peser sur les autres vues de Candidatures (limite de poids js-suivi).
const OrpProofCard = defineAsyncComponent(() => import("../components/OrpProofCard.vue"));
import { companyName } from "../lib/format/companyName";
import { dateInSentence } from "../lib/dates/dates";
import { formatMonth, ofMonth, plural } from "../lib/format/format";
import { useEnvoyees } from "../composables/useEnvoyees";

// La logique est dans composables/useEnvoyees.ts, partagée avec la page neuve des Envoyées du téléphone.
const {
  TODO_ROWS,
  phone,
  twoColumns,
  sentList,
  orpPage,
  orp,
  all,
  editing,
  error,
  loaded,
  noneSent,
  busy,
  selectedDay,
  words,
  statusFilter,
  sentSort,
  statusCounts,
  filtering,
  clearFilters,
  resetPhoneSentFilters,
  sections,
  rowsById,
  incomplete,
  toDeclare,
  sheet,
  monthMenu,
  firstIncomplete,
  dayTitle,
  bannerText,
  calendarLine,
  dayCards,
  showAllDeclare,
  declareShown,
  calendarKey,
  offline,
  load,
  go,
  today,
  edit,
  searchMode,
  addManual,
  celebrating,
  interviewWon,
  refused,
  prepareWon,
  save,
  setStatus,
  remove,
  openId,
  openApplication,
  opened,
  shown,
  choosing,
  sentScreen,
  closeScreen,
  sentFiltersOpen,
  shownCount,
  resetSentFilters,
  editFromPanel,
  interviewFromPanel,
  prepareFromPanel,
  practiceFromPanel,
  interviewing,
  preparing,
  interviewError,
  openInterview,
  interviewDay,
  saveInterview,
  removeInterview,
  proofCovers,
  submitted,
  confirmingCancel,
  submit,
  LOADING_PHONE,
  LOADING_DESK,
} = useEnvoyees();
</script>

<template>
  <MomentScreen
    v-if="interviewWon"
    scene="objectif"
    :title="`Entretien décroché chez ${companyName(interviewWon.company)}.`"
    line="Ta candidature a retenu l’attention."
    data-test="interview-moment"
  >
    <template #actions>
      <button
        type="button"
        class="button-link primary-link sent-screen-primary"
        data-test="interview-prepare"
        @click="prepareWon"
      >
        Préparer l’entretien
      </button>
      <button
        type="button"
        class="link sent-screen-next"
        data-test="interview-later"
        @click="interviewWon = null"
      >
        Plus tard
      </button>
    </template>
  </MomentScreen>
  <MomentScreen
    v-else-if="refused"
    icon="mail"
    :title="`Réponse de ${companyName(refused.company)}.`"
    line="Pas pour cette fois. Chaque candidature envoyée te rapproche d’un oui."
    data-test="refusal-moment"
  >
    <template #actions>
      <RouterLink
        to="/candidatures/offres"
        class="button-link primary-link sent-screen-primary"
        data-test="refusal-next"
      >
        Préparer la prochaine
      </RouterLink>
      <button
        type="button"
        class="link sent-screen-next"
        data-test="refusal-close"
        @click="refused = null"
      >
        Voir mes candidatures
      </button>
    </template>
  </MomentScreen>
  <section
    v-else
    :class="['jobs-body', { 'orp-page': orpPage, 'sent-columns': twoColumns && !noneSent, 'jobs-empty': noneSent, 'sent-panel-open': twoColumns && sentFiltersOpen, 'blocks-page orp-page-blocks': orpPage && phone }]"
  >
    <!-- Ordinateur (§3) : le volet Filtres à la place de la colonne liste ; le détail reste à droite. -->
    <SentFilterPanel
      v-if="twoColumns && sentFiltersOpen && !orpPage"
      v-model:filter="statusFilter"
      v-model:sort="sentSort"
      :counts="statusCounts"
      :total="shownCount"
      @reset="resetSentFilters"
      @close="sentFiltersOpen = false"
    />
    <!-- Ordinateur (§11 du 15 novembre) : la colonne liste, reliée au détail ; les filtres restent en
         haut, seules les cartes défilent. Ailleurs, la colonne n’existe pas pour la mise en page (display: contents). -->
    <div
      ref="sentList"
      :class="['sent-col', { 'linked-list': twoColumns && !noneSent }]"
    >
      <!-- Ordinateur : les filtres au-dessus de la liste. L’objectif ORP du mois n'est plus en haut d'Envoyées (Kevin, 3.12,
           appliqué le 14.12) : il reste sur l’Accueil et dans le Bilan. -->
      <div
        v-if="orp && !orpPage && twoColumns && loaded && all.length"
        class="sent-tools"
        :data-linked-tools="twoColumns || undefined"
      >
        <SentFilters
          v-model:words="words"
          v-model:filter="statusFilter"
          v-model:sort="sentSort"
          :counts="statusCounts"
          :panel="twoColumns"
          :open="sentFiltersOpen"
          @open="sentFiltersOpen = true"
        />
      </div>
      <!-- Le temps du chargement, sur ordinateur : la place des filtres (une seule annonce, dans la liste). -->
      <div
        v-else-if="twoColumns && !orpPage && !orp && !offline"
        class="sent-tools"
        data-linked-tools
        aria-hidden="true"
      >
        <span
          class="loading-block"
          style="height: 44px; margin-bottom: 4px"
        />
      </div>
      <LinkedPin
        v-if="twoColumns && shown"
        side="top"
        :title="shown.job_title"
        :sub="companyName(shown.company) ?? 'Entreprise non indiquée'"
        :name="shown.company ?? shown.job_title"
      />
      <div class="linked-cards">
        <template v-if="orp">
          <template v-if="orpPage">
            <!-- La tête de la sous-page (maquette Orp) : le retour au Bilan et le titre. -->
            <header class="orp-page-head">
              <RouterLink
                :to="{ path: '/bilan', query: { vue: 'orp' } }"
                class="icon-button icon-only"
                aria-label="Retour au Bilan"
                data-test="orp-back"
              >
                <AppIcon name="chevron-left" />
              </RouterLink>
              <h1>Suivi ORP</h1>
            </header>
            <!-- Téléphone : le mois précédent à remettre, ou remis, en tête (récapitulatif du 11 novembre, PR 29). -->
            <OrpProofCard
              v-if="phone"
              @changed="load()"
            />
            <!-- Les chevrons ‹ › de la maquette Orp ; pas de mois suivant après le mois en cours. -->
            <div class="month-nav orp-page-month">
              <IconButton
                icon="chevron"
                label="Mois précédent"
                class="orp-month-prev"
                data-test="prev-month"
                @click="go(-1)"
              />
              <strong data-test="month">{{ formatMonth(orp.month) }}</strong>
              <IconButton
                icon="chevron"
                label="Mois suivant"
                :disabled="orp.month >= today().slice(0, 7)"
                data-test="next-month"
                @click="go(1)"
              />
            </div>
            <!-- Téléphone (lot 18, §10.2 ; maquette Orp) : l'objectif, « À déclarer à l'ORP » et « Recherches du mois » en
                 blocs, l’export dans le dernier bloc. -->
            <OrpBlocks
              v-if="phone"
              :data="orp"
              @open="openApplication($event)"
              @export="sheet?.printPdf()"
            />
            <OrpGoalCard
              v-else
              :data="orp"
            />
            <!-- L'état des preuves du mois, juste sous l'objectif (B8) : une phrase, une action ; seulement s'il y
                 a à faire ou si elles sont remises (docs/134). -->
            <div
              v-if="orp.count && (orp.state !== 'en_cours' || firstIncomplete) && !proofCovers"
              :class="['today-banner', 'applications-banner', { done: orp.state === 'remis' }]"
              data-test="orp-banner"
            >
              <span data-test="state">{{ bannerText }}</span>
              <!-- Une action ORP à la fois (docs/22 §2). -->
              <button
                v-if="orp.state === 'remis'"
                type="button"
                class="link"
                :disabled="busy"
                data-test="cancel-submit"
                @click="confirmingCancel = true"
              >
                Annuler la remise
              </button>
              <button
                v-else-if="firstIncomplete"
                type="button"
                class="link"
                data-test="complete-next"
                @click="edit(firstIncomplete)"
              >
                Compléter
              </button>
              <button
                v-else
                type="button"
                class="link"
                :disabled="busy"
                data-test="submit"
                @click="submit(true)"
              >
                Marquer comme remis
              </button>
            </div>
            <InlineConfirm
              v-if="confirmingCancel && orp.state === 'remis'"
              message="Annuler la remise de ce mois ? Les justificatifs repassent « à remettre »."
              confirm-label="Annuler la remise"
              cancel-label="Garder la remise"
              @confirm="submit(false)"
              @cancel="confirmingCancel = false"
            />
            <!-- L'export du formulaire ; le CSV et le PDF avec le journal restent dans le « ⋯ » (docs/85 §3). -->
            <div class="orp-export-row">
              <button
                v-if="!phone"
                type="button"
                class="secondary orp-export"
                data-test="pdf"
                @click="sheet?.printPdf()"
              >
                <AppIcon name="download" />Exporter le formulaire (PDF)
              </button>
              <MoreMenu
                v-if="orp.count"
                :items="monthMenu.slice(1)"
                label="Plus d’actions sur le mois"
                test-id="orp-more"
              />
            </div>
            <OrpSheet
              ref="sheet"
              :data="orp"
              @reload="load"
            />
            <section
              v-if="!phone"
              class="orp-last orp-month-list"
              aria-labelledby="orp-month-title"
            >
              <h2 id="orp-month-title">
                <span>Recherches du mois</span>
                <span>{{ plural(orp.rows.length, "entrée", "entrées") }}</span>
              </h2>
              <OrpSearchRows
                :rows="orp.rows"
                open
                @open="openApplication($event)"
              />
            </section>
            <button
              type="button"
              class="pill add-application"
              data-test="add-application"
              @click="addManual"
            >
              <span class="with-icon"><AppIcon name="plus" />Ajouter une recherche</span>
            </button>
          </template>

          <EngagementMoment
            v-if="celebrating"
            :company="celebrating"
            @close="celebrating = null"
          />
          <SuccessCard
            v-if="submitted"
            name="preuves-orp"
            :title="`Justificatifs ${ofMonth(submitted.month)} remis`"
            test-id="submitted-moment"
            @close="submitted = null"
          >
            <p v-if="submitted.nextDue">
              Prochaine remise avant {{ dateInSentence(`${submitted.nextDue}T12:00:00`) }}.
            </p>
          </SuccessCard>

          <!-- Aucune candidature du tout (§13 du 15 novembre, EnvoyeesOrdinateurVide / EnvoyeesVide) : l’état vide commun,
               centré sur toute la largeur, sans la carte de l’objectif ni les filtres ; l’objectif devient la pastille. -->
          <EmptyState
            v-if="noneSent"
            scene="envoyees-vide"
            :width="161"
            :desktop-width="248"
            title="Aucune candidature envoyée"
            :pill="orp?.target ? `Objectif ORP ${ofMonth(orp.month)} : ${plural(orp.target, 'candidature', 'candidatures')}` : undefined"
            pill-icon="target"
            data-test="applications-none-yet"
          >
            <template #actions>
              <RouterLink
                to="/candidatures/offres"
                class="button-link primary-link"
              >
                <AppIcon name="arrow-right" />Voir les offres à préparer
              </RouterLink>
            </template>
          </EmptyState>
          <template v-else-if="loaded">
            <!-- Envoyées : les rubriques, la carte de Toutes (maquette Envoyees). -->
            <template v-if="!orpPage">
              <!-- Téléphone (maquette du 14 novembre, Envoyees, §3 et §6) : la recherche au-dessus des onglets, l’icône
                   Filtres dans l’en-tête, statuts et tri dans la feuille Filtres. -->
              <SentPhoneFilters
                v-if="phone"
                v-model:words="words"
                v-model:filter="statusFilter"
                v-model:sort="sentSort"
                :counts="statusCounts"
                :total="shownCount"
                @reset="resetPhoneSentFilters"
              />
              <SentFilters
                v-else-if="!twoColumns"
                v-model:words="words"
                v-model:filter="statusFilter"
                v-model:sort="sentSort"
                :counts="statusCounts"
                :panel="twoColumns"
                :open="sentFiltersOpen"
                @open="sentFiltersOpen = true"
              />
              <div
                v-if="filtering && !sections.length"
                class="sent-none"
                role="status"
                data-test="sent-none"
              >
                <p>Aucune candidature ne correspond</p>
                <button
                  type="button"
                  class="secondary"
                  data-test="sent-clear"
                  @click="clearFilters"
                >
                  Effacer les filtres
                </button>
              </div>
              <ul
                class="offer-cards sent-list"
                data-test="sent-list"
              >
                <template
                  v-for="section in sections"
                  :key="section.key"
                >
                  <li
                    v-if="section.title"
                    class="offer-day"
                    :data-test="`sent-section-${section.key}`"
                  >
                    <h2 class="offer-day-title">
                      <span class="offer-day-name">{{ section.title }}</span>
                      <span class="offer-day-count">{{ twoColumns ? section.items.length : plural(section.items.length, "candidature", "candidatures") }}</span>
                    </h2>
                  </li>
                  <li
                    v-for="application in section.items"
                    :key="application.id"
                  >
                    <SentCard
                      :application="application"
                      :section="section.key"
                      :selected="(shown?.id ?? openId) === application.id"
                      @select="openApplication(application.id)"
                    />
                  </li>
                </template>
              </ul>
            </template>
            <section
              v-if="orpPage && orp.count && !phone"
              class="dash-card suivi-todo suivi-declare"
              aria-label="À déclarer dans Job-Room"
              data-test="declare"
            >
              <CardHead
                title="À déclarer"
                :count="toDeclare.length || undefined"
              />
              <p
                v-if="!toDeclare.length"
                class="hint"
                data-test="declare-done"
              >
                Tout est déclaré.
              </p>
              <ul
                v-else
                class="today-rows"
              >
                <li
                  v-for="item in declareShown"
                  :key="item.id"
                >
                  <!-- La Ligne d'offre compacte (planche « Ligne d'offre ») : « Déclarer » à droite. -->
                  <OfferLine
                    :title="item.title"
                    :company="item.company"
                    :location="all.find((x) => x.id === item.id)?.location ?? null"
                    :state="`Envoyée ${item.day}${item.incomplete ? ' · à compléter' : ''}`"
                    :urgent="item.incomplete"
                    action="Déclarer"
                    :action-test="`declare-${item.id}`"
                    @select="openApplication(item.id)"
                    @action="openApplication(item.id)"
                  />
                </li>
              </ul>
              <ShowMore
                v-if="toDeclare.length > TODO_ROWS"
                v-model="showAllDeclare"
                :hidden="toDeclare.length - TODO_ROWS"
                test-id="declare-all"
              />
            </section>

            <!-- Le calendrier replié (règles §3.4), dans le Suivi ORP ; sur téléphone, le Suivi ORP s'arrête à
                 « À déclarer » (Kevin, 6.11). -->
            <section
              v-if="orpPage && !phone"
              class="bilan-detail suivi-detail"
              data-test="suivi-detail"
            >
              <DisclosureRow
                :key="calendarKey"
                :title="`Calendrier ${ofMonth(orp.month)}`"
                icon="calendar"
                :description="calendarLine"
                :start-open="!!selectedDay"
                data-test="detail-calendar"
              >
                <SuiviCalendar
                  :month="orp.month"
                  :applications="all"
                  :incomplete="incomplete"
                  :selected="selectedDay"
                  @select="selectedDay = selectedDay === $event ? null : $event"
                />
                <!-- Le jour choisi : ses candidatures, sous le calendrier. -->
                <section
                  v-if="selectedDay"
                  class="suivi-day"
                  data-test="day-panel"
                >
                  <h3 class="suivi-panel-title">
                    {{ dayTitle.format(new Date(`${selectedDay}T12:00:00`)) }}
                  </h3>
                  <p
                    v-if="!dayCards.length"
                    class="hint"
                  >
                    Aucune candidature ce jour-là.
                    <button
                      type="button"
                      class="link"
                      @click="addManual"
                    >
                      En ajouter une
                    </button>
                  </p>
                  <ul
                    v-else
                    class="today-rows"
                  >
                    <li
                      v-for="application in dayCards"
                      :key="application.id"
                    >
                      <ApplicationCard
                        :application="application"
                        :orp-row="rowsById.get(application.id) ?? null"
                        @open="openApplication($event.id)"
                        @status="setStatus"
                        @edit="edit"
                        @interview="openInterview"
                        @prepare="preparing = $event"
                        @changed="load"
                      />
                    </li>
                  </ul>
                </section>
              </DisclosureRow>
            </section>
          </template>
        </template>
        <NetworkError
          v-else-if="offline"
          @retry="load()"
        />
        <LoadingBlocks
          v-else-if="orpPage"
          :heights="['3rem', '22rem']"
        />
        <LoadingBlocks
          v-else
          :rows="phone ? LOADING_PHONE : LOADING_DESK"
        />
      </div>
      <LinkedPin
        v-if="twoColumns && shown"
        side="bottom"
        :title="shown.job_title"
        :sub="companyName(shown.company) ?? 'Entreprise non indiquée'"
        :name="shown.company ?? shown.job_title"
      />
    </div>
    <!-- Le détail après la liste dans l'ordre de lecture (WCAG 1.3.2, contrôle du 20.12, N24) ; la grille le pose à droite. -->
    <aside
      v-if="shown"
      class="sent-detail"
      :aria-label="companyName(shown.company)"
      data-test="sent-detail"
    >
      <LinkedDetail :list="sentList">
        <SentDetail
          :application="shown"
          :orp-row="rowsById.get(shown.id) ?? null"
          :remove-application="remove"
          @status="setStatus"
          @edit="editFromPanel"
          @interview="interviewFromPanel"
          @prepare="prepareFromPanel"
          @practice="practiceFromPanel"
          @changed="load"
        />
      </LinkedDetail>
    </aside>
    <aside
      v-else-if="choosing"
      class="sent-detail"
      aria-label="Aucune candidature ouverte"
    >
      <LinkedDetail :list="sentList">
        <EmptyState
          class="choose-detail"
          data-test="choose-detail"
          scene="choisis-candidature"
          title="Choisis une candidature"
          :width="340"
          :desktop-width="340"
        />
      </LinkedDetail>
    </aside>
  </section>

  <!-- Téléphone (§8.3, EnvoyeeDetail) : la candidature est un écran poussé, par-dessus la liste et la barre d'onglets. -->
  <div
    v-if="opened && sentScreen"
    class="sent-screen"
    data-test="sent-screen"
  >
    <SentDetail
      phone
      :application="opened"
      :orp-row="rowsById.get(opened.id) ?? null"
      :remove-application="remove"
      @close="closeScreen"
      @status="setStatus"
      @edit="editFromPanel"
      @interview="interviewFromPanel"
      @prepare="prepareFromPanel"
      @practice="practiceFromPanel"
      @changed="load"
    />
  </div>
  <SidePanel
    v-else-if="opened && !twoColumns"
    open
    :title="companyName(opened.company)"
    @close="closeScreen"
  >
    <ApplicationPanel
      :application="opened"
      :orp-row="rowsById.get(opened.id) ?? null"
      :remove-application="remove"
      @status="setStatus"
      @edit="editFromPanel"
      @interview="interviewFromPanel"
      @prepare="prepareFromPanel"
      @practice="practiceFromPanel"
      @changed="load"
    />
  </SidePanel>
  <InterviewPreparation
    v-if="preparing"
    :application="preparing"
    @close="preparing = null"
  />
  <InterviewForm
    v-if="interviewing"
    :company="interviewing.application.company"
    :initial="interviewing.interview"
    :held-at="interviewing.interview?.held_at ?? interviewDay(interviewing.application)"
    :with-employer-feedback="['refus', 'engagement'].includes(interviewing.application.status ?? '')"
    :error="interviewError"
    :remove-interview="removeInterview"
    @submit="saveInterview"
    @close="interviewing = null"
  />
  <!-- « + Ajouter une recherche » depuis le Bilan, sur téléphone (Kevin, 02.12.2026, choix A ; planche
       AjouterRechercheOrpTel corrigée) : la feuille du bas, trois champs, l’encart doux et « Ajouter la recherche ». -->
  <BottomSheet
    v-if="editing && searchMode"
    open
    title="Ajouter une recherche"
    class="search-sheet"
    data-test="search-sheet"
    @close="editing = null"
  >
    <ApplicationForm
      search
      form-id="add-search-form"
      title="Ajouter une recherche"
      :initial="editing.value"
      :with-status="false"
      :error="error"
      @submit="save"
      @close="editing = null"
    />
    <template #actions>
      <button
        type="submit"
        form="add-search-form"
        class="primary search-sheet-submit"
        data-test="save-search"
      >
        Ajouter la recherche
      </button>
    </template>
  </BottomSheet>
  <ApplicationForm
    v-else-if="editing"
    :title="editing.id === null ? 'Ajouter une candidature' : 'Modifier la candidature'"
    :initial="editing.value"
    :with-status="editing.id !== null"
    :focus-address="editing.focusAddress"
    :error="error"
    @submit="save"
    @close="editing = null"
  />
</template>

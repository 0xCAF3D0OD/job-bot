<script setup lang="ts">
import { computed, defineAsyncComponent, h, nextTick, watch } from "vue";

import { api } from "../api/client";
import BrandMark from "../components/BrandMark.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import { usePremiersPas } from "../composables/usePremiersPas";
import CompteurEtapes from "../ui/CompteurEtapes.vue";
import EnTetePremiersPas from "../ui/EnTetePremiersPas.vue";
import PremiersPasCv from "./PremiersPasCv.vue";

// Les premiers pas du téléphone, refaits à neuf (règle de Kevin du 22.12 ; planches du 29.12,
// docs/maquette/2026-12-29/premiers-pas-alerte) : le compteur unique « Étape N sur 4 » en haut de chaque écran (1 Ton
// compte, la page d'invitation ; 2 Ton CV ; 3 Ce que tu cherches ; 4 Ton alerte jobup), puis « C'est prêt ».
// - Étape 2 : pages/PremiersPasCv.vue ; la lecture garde l'écran ChargementCV (LoadingSteps), le CV absent ou illisible
//   ouvre « Complétons ton profil » (WelcomeProfileStep), comme avant.
// - Étape 3 : les 6 questions (WelcomeQuestions, planches PremiersPas1Postes à PremiersPas6Langues inchangées), une par
//   écran, « Question N sur 6 » en sur-titre.
// - Étape 4 : pages/PremiersPasAlerte.vue ; « Passer » quitte l'en-tête, « Passer pour l'instant » est sous le bouton.
// - « C'est prêt » : pages/PremiersPasPret.vue.
const chargement = { render: () => h(LoadingBlocks, { heights: ["4rem", "16rem"] }) };
const asynchrone = (loader: () => Promise<unknown>) =>
  defineAsyncComponent({ loader: loader as () => Promise<never>, loadingComponent: chargement, delay: 0 });
const WelcomeQuestions = asynchrone(() => import("../components/WelcomeQuestions.vue"));
const WelcomeProfileStep = asynchrone(() => import("../components/WelcomeProfileStep.vue"));
const PremiersPasAlerte = asynchrone(() => import("./PremiersPasAlerte.vue"));
const PremiersPasPret = asynchrone(() => import("./PremiersPasPret.vue"));
const LoadingSteps = defineAsyncComponent(() => import("../components/LoadingSteps.vue"));

// La lecture du CV (ChargementCV, §53) : quatre étapes, environ 20 secondes en tout.
const CV_STEPS = ["Coordonnées", "Expériences", "Compétences", "Langues"];
const CV_LINES = ["Je lis ton CV,", "environ 20 secondes"];

const pp = usePremiersPas();
const {
  ecran, loaded, completing, criteria, cvName, cvId, cvReason, cvError, cvSkipped, uploading, uploadName, reading, readDone, understanding,
  competences, roles, picked, places, rate, orp, target, question, questionsBlock, sources, cvUnread, cvLanguages, languageLevels,
  alerts, alertBusy, alertUrl, alertStep, assistantAvailable,
} = pp;

// En changeant d'étape, le focus va au titre de la nouvelle (docs/69 §4) ; les questions gardent le leur.
watch(ecran, async (suivant) => {
  if (suivant === "questions") return;
  await nextTick();
  document.querySelector<HTMLElement>(".pp-titre, .pp-cv-titre")?.focus({ preventScroll: true });
});

// jobup demande de confirmer l'alerte (le lien est ouvert par la personne, docs/65 §3).
const aConfirmer = computed(() => {
  const item = alerts.value?.to_confirm.find((c) => c.site === "jobup");
  return item ? { searchId: item.search_id, url: item.url } : null;
});
async function confirme(searchId: number): Promise<void> {
  await api.POST("/api/alert-searches/confirmations/{search_id}", { params: { path: { search_id: searchId } } });
}
</script>

<template>
  <component
    :is="WelcomeProfileStep"
    v-if="loaded && completing"
    :desk="false"
    :cv-name="cvName"
    :cv-reason="cvReason"
    :document-id="cvId"
    :roles="picked.length ? picked : roles"
    @back="completing = false"
    @later="pp.profileLater"
    @done="pp.profileDone"
    @file="pp.profileFile"
  />
  <component
    :is="LoadingSteps"
    v-else-if="loaded && ecran === 'cv' && reading"
    class="loading-steps-full"
    :lines="CV_LINES"
    :steps="CV_STEPS"
    :every-ms="5000"
    :done="readDone"
    label="Lecture du CV"
    data-test="cv-reading-screen"
  >
    <BrandMark :size="64" />
  </component>
  <PremiersPasCv
    v-else-if="loaded && ecran === 'cv'"
    :cv-name="uploading ? uploadName : cvName"
    :uploading="uploading"
    :lu="!!understanding"
    :competences="competences"
    :erreur="cvError"
    :assistant="assistantAvailable"
    @fichier="pp.onCv"
    @continuer="pp.confirmCv"
    @passer="pp.later"
    @assistant="pp.askForCv"
  />
  <div
    v-else-if="loaded"
    class="pp"
    data-test="welcome"
  >
    <EnTetePremiersPas
      :retour="ecran !== 'pret'"
      :passer="ecran === 'questions'"
      @retour="pp.back"
      @passer="pp.later"
    />
    <CompteurEtapes :etape="ecran === 'questions' ? 3 : 4" />

    <template v-if="ecran === 'questions'">
      <div
        class="pp-questions"
        data-test="welcome-step-3"
      >
        <component
          :is="WelcomeQuestions"
          :ref="(el: unknown) => (questionsBlock = el as typeof questionsBlock)"
          v-model:question="question"
          v-model:roles="roles"
          v-model:picked="picked"
          v-model:places="places"
          v-model:rate="rate"
          v-model:orp="orp"
          v-model:target="target"
          v-model:levels="languageLevels"
          :reading="reading"
          :cv-unread="cvUnread"
          :sources="sources"
          :max-roles="pp.MAX_ROLES"
          :cv-languages="cvLanguages"
          :saved-levels="(criteria?.language_levels ?? {}) as Record<string, never>"
          @edited="(key: 'roles' | 'places' | 'rate') => pp.setSources({ [key]: 'user' })"
        />
      </div>
      <footer class="pp-questions-bas">
        <button
          type="button"
          class="pp-continuer"
          data-test="welcome-continue"
          :aria-disabled="question === 4 && orp === null ? 'true' : undefined"
          @click="pp.nextQuestion"
        >
          Continuer<span aria-hidden="true">»</span>
        </button>
      </footer>
    </template>

    <template v-else>
      <h1
        class="pp-titre"
        tabindex="-1"
      >
        <template v-if="ecran === 'pret'">
          C’est <span class="pp-main">prêt</span>
        </template>
        <template v-else>
          Ton alerte <span class="pp-main">jobup</span>
        </template>
      </h1>
      <component
        :is="PremiersPasPret"
        v-if="ecran === 'pret'"
        :sans-cv="cvSkipped"
        @accueil="pp.finish('/aujourdhui')"
      />
      <component
        :is="PremiersPasAlerte"
        v-else-if="alerts"
        :url="alertUrl"
        :mailbox="alerts.mailbox"
        :start="alertStep"
        :busy="alertBusy"
        :a-confirmer="aConfirmer"
        @reached="pp.alertReached"
        @validated="pp.alertDone"
        @later="pp.alertLater"
        @relire="pp.loadAlerts"
        @confirme="confirme"
      />
    </template>
  </div>
</template>

<style scoped>
.pp { --pp-28: 28px; --pp-26: 26px; --pp-34: 34px; --pp-32: 32px; display: flex; flex-direction: column; height: 100dvh; background: var(--bg); color: var(--text); }
.pp-titre { margin: var(--space-2) var(--space-6) var(--space-4); font-size: var(--pp-26); line-height: var(--pp-32); font-weight: var(--weight-heavy); }
.pp-titre:focus { outline: none; }
.pp-main { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: var(--pp-34); line-height: var(--pp-32); color: var(--primary-graphic); }
.pp-questions { flex: 1; min-height: 0; overflow-y: auto; padding: 0 var(--space-6); }
.pp-questions-bas { padding: var(--space-4) var(--space-5) calc(var(--pp-28) + env(safe-area-inset-bottom)); }
.pp-continuer {
  all: unset; box-sizing: border-box; display: flex; width: 100%; align-items: center; justify-content: space-between; height: var(--sq-bloc);
  padding: 0 var(--space-6); border-radius: var(--radius-pill); background: var(--action); color: var(--on-action); font-size: var(--encart-q);
  font-weight: var(--weight-bold); cursor: pointer;
}
.pp-continuer span { font-size: var(--title-sub); }
.pp-continuer[aria-disabled="true"] { opacity: 0.5; cursor: default; }
.pp-continuer:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>

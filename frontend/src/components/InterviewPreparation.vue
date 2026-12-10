<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { companyName } from "../lib/format/companyName";
import { useRouter } from "vue-router";

import { api, type Application, type InterviewInsights, type Offer, type Practice } from "../api/client";
import { dateInList, meetingDate } from "../lib/dates/dates";
import { feelingText } from "../interviewLabels";
import InterviewCoaching from "./InterviewCoaching.vue";
import AiWriting from "./AiWriting.vue";
import AppIcon from "./AppIcon.vue";
import BusyButton from "./BusyButton.vue";
import IconButton from "./IconButton.vue";
import HoverNote from "./HoverNote.vue";
import { usePlan } from "../composables/usePlan";
import PlanLimit from "./PlanLimit.vue";

const { aiNote, reached } = usePlan();
const router = useRouter();

// Fiche « Préparer l'entretien » (docs/23 §3) : le poste, les questions difficiles déjà
// rencontrées, ce qui reste à préparer, les questions à poser ; pistes de l'IA à la demande.
const props = defineProps<{ application: Application }>();
const emit = defineEmits<{ close: [] }>();

const insights = ref<InterviewInsights | null>(null);
const offer = ref<Offer | null>(null);
const busy = ref(false);
const message = ref("");
// S'entraîner (docs/75) : un nouvel entraînement, ou en rouvrir un, sur sa page (PR 42).
const practices = ref<Practice[]>([]);
function practise(practiceId?: number): void {
  void router.push({ name: "practice", params: { candidatureId: props.application.id }, query: practiceId ? { seance: String(practiceId) } : {} });
}
const KIND_LABELS: Record<string, string> = { rh: "RH", manager: "manager", technique: "technique" };
function levels(item: Practice): string {
  if (item.status !== "termine" || !item.feedback) return "en cours";
  const count = (level: string) => item.feedback!.questions.filter((q) => q.level === level).length;
  return [
    count("solide") && `${count("solide")} solide${count("solide") > 1 ? "s" : ""}`,
    count("a_preciser") && `${count("a_preciser")} à préciser`,
    count("a_retravailler") && `${count("a_retravailler")} à retravailler`,
  ]
    .filter(Boolean)
    .join(" · ");
}
async function loadPractices(): Promise<void> {
  practices.value =
    (await api.GET("/api/interview-practices", { params: { query: { application_id: props.application.id } } })).data ?? [];
}

const difficult = computed(() => (insights.value?.questions ?? []).filter((q) => q.difficult));
const frequent = computed(() => (insights.value?.questions ?? []).filter((q) => !q.difficult && q.count > 1));
const todo = computed(() => (insights.value?.to_prepare ?? []).filter((t) => !t.done));
const coaching = computed(() =>
  insights.value?.coaching?.application_id === props.application.id ? insights.value.coaching : null,
);

async function coach(): Promise<void> {
  busy.value = true;
  message.value = "";
  try {
    const { data, error } = await api.POST("/api/interviews/coach", { body: { application_id: props.application.id } });
    if (data) insights.value = data;
    else {
      const detail = (error as { detail?: unknown } | undefined)?.detail;
      message.value = typeof detail === "string" ? `Impossible : ${detail}.` : "Impossible pour l’instant.";
    }
  } finally {
    busy.value = false;
  }
}

onMounted(async () => {
  void loadPractices();
  insights.value = (await api.GET("/api/interviews/insights")).data ?? null;
  if (props.application.offer_id) {
    offer.value =
      (await api.GET("/api/offers/{offer_id}", { params: { path: { offer_id: props.application.offer_id } } })).data ??
      null;
  }
});
</script>

<template>
  <div
    class="overlay"
    @click.self="emit('close')"
  >
    <article
      class="form-card editor application-form preparation-sheet"
      data-test="interview-preparation"
    >
      <header class="preparation-sheet-head">
        <h3>Préparer l’entretien · {{ companyName(application.company) }}</h3>
        <IconButton
          icon="close"
          label="Fermer"
          data-test="prep-close"
          @click="emit('close')"
        />
      </header>
      <p class="hint">
        {{ application.job_title }}<template v-if="application.interview_at">
          · {{ meetingDate(application.interview_at) }}
        </template>
      </p>
      <div
        v-if="insights?.can_coach"
        class="practice-cta"
      >
        <button
          type="button"
          class="primary small"
          data-test="prep-practice"
          :disabled="reached('practice')"
          @click="practise()"
        >
          <HoverNote :text="aiNote('Environ 0,20 CHF.', 'practice', 'Cinq questions de l’IA, une à la fois, puis un retour ; tu peux répondre en dictant.')">
            <span class="with-icon"><AppIcon name="ai" />M’entraîner pour cet entretien</span>
          </HoverNote>
        </button>
        <PlanLimit usage="practice" />
      </div>
      <section v-if="offer?.summary_role">
        <h4>Le poste</h4>
        <p>{{ offer.summary_role }}</p>
        <p
          v-if="offer.summary_asks"
          class="muted"
        >
          Demande : {{ offer.summary_asks }}
        </p>
      </section>
      <section v-if="application.interviews?.length">
        <h4>Entretiens précédents ici</h4>
        <ul>
          <li
            v-for="item in application.interviews"
            :key="item.id"
          >
            Ressenti {{ feelingText(item) }}<template v-if="item.went_badly">
              · à améliorer : {{ item.went_badly }}
            </template>
          </li>
        </ul>
      </section>
      <section v-if="difficult.length">
        <h4>Les questions qui t’ont déjà mis en difficulté</h4>
        <ul data-test="prep-difficult">
          <li
            v-for="question in difficult"
            :key="question.text"
          >
            {{ question.text }}
          </li>
        </ul>
      </section>
      <section v-if="frequent.length">
        <h4>Les questions qui reviennent</h4>
        <ul>
          <li
            v-for="question in frequent"
            :key="question.text"
          >
            {{ question.text }}
          </li>
        </ul>
      </section>
      <section v-if="todo.length">
        <h4>Encore à préparer</h4>
        <ul data-test="prep-todo">
          <li
            v-for="item in todo"
            :key="item.text"
          >
            {{ item.text }}
          </li>
        </ul>
      </section>
      <section v-if="insights?.missed_questions.length">
        <h4>Des questions à poser</h4>
        <ul>
          <li
            v-for="(note, index) in insights.missed_questions.slice(0, 5)"
            :key="index"
          >
            {{ note.text }}
          </li>
        </ul>
      </section>
      <p
        v-if="insights && !insights.count"
        class="hint"
      >
        Aucun retour d’entretien pour l’instant.
      </p>
      <section
        v-if="practices.length"
        data-test="prep-practices"
      >
        <h4>Entraînements</h4>
        <ul class="practice-history">
          <li
            v-for="item in practices"
            :key="item.id"
          >
            <button
              type="button"
              class="link"
              data-test="prep-practice-open"
              @click="practise(item.id)"
            >
              {{ dateInList(item.created_at) }} · {{ KIND_LABELS[item.kind] }}
            </button>
            <span class="hint">{{ levels(item) }}</span>
          </li>
        </ul>
      </section>
      <InterviewCoaching
        v-if="coaching"
        :coaching="coaching"
      />
      <p
        v-if="message"
        class="notice error"
        role="alert"
      >
        {{ message }}
      </p>
      <AiWriting
        v-if="busy"
        kind="coaching"
      />
      <div class="form-actions">
        <BusyButton
          v-if="insights?.can_coach && insights.count"
          class="secondary small"
          :busy="busy"
          busy-label="Analyse en cours…"
          data-test="prep-coach"
          @click="coach"
        >
          <HoverNote :text="busy ? '' : aiNote('Environ 0,03 $.')">
            <span class="with-icon"><AppIcon name="ai" />Pistes de l’IA</span>
          </HoverNote>
        </BusyButton>
      </div>
    </article>
  </div>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.preparation-sheet-head { display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-3); }
</style>

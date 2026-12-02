<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";

import { useJobupCode } from "../composables/useJobupCode";
import { timeOfDay } from "../dates";
import AppIcon from "./AppIcon.vue";
import "./pile.css";

// Premiers pas, l'alerte jobup « à la main » en pile de 3 étapes (Kevin, 2.12.2026, paquet alerte_pile_complet,
// planches OnboardingAlertePile1 à 3, …Pile3Expire et OnboardingOrdinateurAlertePile1 à 3, …Pile3Expire, clair et sombre).
// - L'étape en cours prend toute la place ; une étape faite reste au-dessus en bande de 72 px (coche verte, titre,
//   « Modifier »), bleue puis ambre ; l'étape en cours reste blanche.
// - L'action qui fait avancer est en bas : bouton noir sur téléphone, bouton bleu du pied sur ordinateur. Les boutons à
//   contour dans l'étape sont des aides.
// - Le code de jobup s'affiche dans 6 cases en lecture seule : le serveur le reçoit dans la boîte jobA1, la personne le
//   recopie sur jobup. Un code périmé : cases vides en pointillés, encart orange, « J'ai validé l'alerte » éteint
//   jusqu'au nouveau code, qui s'affiche tout seul.
// - L'étape la plus avancée est gardée sur le serveur (décision 2026-12-02-1140) : `reached` la remonte au parent, qui ne
//   la fait jamais baisser ; « Reprendre · étape N sur 3 » de l'Accueil rouvre la pile à `start`.
// - Téléphone, étapes 2 et 3 : la poignée (décision 2026-12-02-1145) ramène à l'étape précédente, glissée d'au moins
//   80 px ou d'un geste rapide, ou touchée comme un bouton ; à l'étape 1, elle garde sa place sans être un bouton.
const props = defineProps<{
  desk: boolean;
  searchLabel: string;
  url: string | null;
  mailbox: string | null;
  // L'étape gardée sur le serveur (1 à 3), sinon 1.
  start?: number | null;
  busy?: boolean;
  // Rouverte depuis l'Accueil ou les Alertes : « Retour » y ramène (le parent le sait).
}>();
const emit = defineEmits<{ reached: [step: number]; validated: []; back: []; later: [] }>();
// Le code est arrivé : le parent le sait (le bouton principal s'allume).
const received = defineModel<boolean>("received", { default: false });

const STEPS = 3;
const step = ref(Math.min(Math.max(props.start ?? 1, 1), STEPS));
const { state, code, copied, down, late, restart, copy } = useJobupCode({ relisten: true, resumeExpired: step.value === 3 });
const got = computed(() => state.value === "received" && !!code.value);
const expired = computed(() => state.value === "expired");
watch(got, (value) => (received.value = value), { immediate: true });
const digits = computed(() => (got.value ? code.value!.code.replace(/\D/g, "").padEnd(6, " ").slice(0, 6).split("") : Array(6).fill("")));
const addressCopied = ref(false);

const BANDS = ["Ouvre jobup", "Colle l’adresse sur jobup"];
const live = ref("");
const title = ref<HTMLElement | null>(null);

function show(next: number, announce = false): void {
  step.value = next;
  emit("reached", next);
  void nextTick(() => {
    title.value?.focus({ preventScroll: true });
    if (announce) live.value = `Étape ${next} sur ${STEPS}`;
  });
}

function copyAddress(): void {
  if (!props.mailbox) return;
  void navigator.clipboard
    ?.writeText(props.mailbox)
    .then(() => (addressCopied.value = true))
    .catch(() => undefined);
}
// « Ouvrir jobup » (étape 1) : l'adresse est copiée, l'écoute du code repart, la pile passe à l'étape 2.
function openJobup(): void {
  copyAddress();
  if (state.value !== "received") restart();
  show(2);
}
// « J'ai créé l'alerte » (étape 2) : l'étape du code ; l'écoute repart si le code n'est pas déjà là.
function created(): void {
  if (state.value !== "received") restart();
  show(3);
}
// « Copier et rouvrir jobup » (étape 3) : le code copié, jobup rouvert dans un nouvel onglet par le lien lui-même.
function copyAndReopen(): void {
  copy();
}

const primaryOff = computed(() => step.value === 3 && expired.value);
function primary(): void {
  if (step.value === 2) created();
  else if (step.value === 3 && !primaryOff.value && !props.busy) emit("validated");
}

// La poignée (téléphone, étapes 2 et 3) : glisser vers le bas d'au moins 80 px, ou d'un geste rapide, ramène à
// l'étape précédente ; plus court, la carte revient en place. Pendant le glissement, la page ne défile pas.
const DRAG_MIN = 80;
const FLICK = 0.6; // px/ms
const drag = ref(0);
let from: { y: number; t: number; id: number } | null = null;
let moved = false;
const canDrag = computed(() => !props.desk && step.value > 1);
function previous(): void {
  if (step.value > 1) show(step.value - 1, true);
}
function onDown(event: PointerEvent): void {
  if (!canDrag.value) return;
  from = { y: event.clientY, t: event.timeStamp, id: event.pointerId };
  moved = false;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function onMove(event: PointerEvent): void {
  if (!from || event.pointerId !== from.id) return;
  const dy = event.clientY - from.y;
  if (Math.abs(dy) > 4) moved = true;
  drag.value = Math.max(0, dy);
  event.preventDefault();
}
function onUp(event: PointerEvent): void {
  if (!from || event.pointerId !== from.id) return;
  const dy = event.clientY - from.y;
  const speed = dy / Math.max(1, event.timeStamp - from.t);
  from = null;
  drag.value = 0;
  if (dy >= DRAG_MIN || (dy > 16 && speed >= FLICK)) previous();
}
function onCancel(): void {
  from = null;
  drag.value = 0;
}
// Un glissement ne vaut pas un clic ; un toucher ou le clavier, si.
function onHandleClick(): void {
  if (moved) {
    moved = false;
    return;
  }
  previous();
}
defineExpose({ step, previous });
</script>

<template>
  <div
    :class="['wp', { 'wp-desk': desk }]"
    data-test="welcome-alert-steps"
    :data-step="step"
  >
    <div class="wp-pile">
      <div
        v-for="(band, i) in BANDS.slice(0, step - 1)"
        :key="band"
        :class="['wp-band', `wp-band-${i + 1}`]"
        :data-test="`welcome-alert-band-${i + 1}`"
      >
        <span
          class="wp-ok"
          aria-hidden="true"
        ><AppIcon name="tick" /></span>
        <b>{{ band }}</b><span class="visually-hidden"> : fait</span>
        <button
          type="button"
          class="wp-mod"
          :data-test="`welcome-alert-edit-${i + 1}`"
          @click="show(i + 1, true)"
        >
          Modifier<span class="visually-hidden"> « {{ band }} »</span>
        </button>
      </div>
      <section
        class="wp-sheet"
        :style="drag ? { transform: `translateY(${drag}px)` } : undefined"
        :class="{ 'wp-dragging': drag > 0 }"
        aria-labelledby="wp-title"
        data-test="welcome-alert-sheet"
      >
        <template v-if="!desk">
          <button
            v-if="canDrag"
            type="button"
            class="wp-handle"
            aria-label="Revenir à l’étape précédente"
            data-test="welcome-alert-handle"
            @pointerdown="onDown"
            @pointermove="onMove"
            @pointerup="onUp"
            @pointercancel="onCancel"
            @click="onHandleClick"
          >
            <i aria-hidden="true" />
          </button>
          <span
            v-else
            class="wp-handle wp-handle-off"
            aria-hidden="true"
          ><i /></span>
        </template>
        <div class="wp-eyebrow">
          <span data-test="welcome-alert-count">{{ step }} sur {{ STEPS }}</span>
          <svg
            v-if="step === 1"
            class="wp-icon wp-icon-1"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="3"
          /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></svg>
          <svg
            v-else-if="step === 2"
            class="wp-icon wp-icon-2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><rect
            x="6"
            y="4"
            width="12"
            height="17"
            rx="2"
          /><path d="M9 4V3h6v1M9 10h6M9 14h4" /></svg>
          <svg
            v-else
            class="wp-icon wp-icon-3"
            viewBox="0 0 24 24"
            aria-hidden="true"
          ><circle
            cx="8"
            cy="15"
            r="4"
          /><path d="M11 12l8-8M16 7l2 2M14 9l2 2" /></svg>
        </div>

        <template v-if="step === 1">
          <h2
            id="wp-title"
            ref="title"
            tabindex="-1"
          >
            Ouvre jobup
          </h2>
          <p class="wp-lead">
            Déjà remplie : {{ searchLabel }}.
          </p>
          <a
            href="https://www.jobup.ch/u/login"
            target="_blank"
            rel="noopener noreferrer"
            class="wp-aid"
            data-test="welcome-alert-account"
          >Créer un compte jobup<span class="visually-hidden"> (nouvel onglet)</span></a>
          <p class="wp-note">
            <AppIcon name="info" />Après jobup, reviens ici : rien n’est perdu.
          </p>
        </template>

        <template v-else-if="step === 2">
          <h2
            id="wp-title"
            ref="title"
            tabindex="-1"
          >
            Colle l’adresse sur jobup
          </h2>
          <p class="wp-lead">
            Colle-la dans « E-mail », puis crée l’alerte.
          </p>
          <button
            v-if="mailbox"
            type="button"
            class="wp-address"
            data-test="wizard-address"
            @click="copyAddress"
          >
            <span>{{ mailbox }}</span><AppIcon :name="addressCopied ? 'tick' : 'copy'" /><span class="visually-hidden">{{ addressCopied ? " (copiée)" : " (copier)" }}</span>
          </button>
          <span
            class="visually-hidden"
            role="status"
          >{{ addressCopied ? "Adresse copiée" : "" }}</span>
          <p class="wp-note">
            <AppIcon name="info" />jobA1 ne lit que tes alertes jobup.
          </p>
        </template>

        <template v-else>
          <h2
            id="wp-title"
            ref="title"
            tabindex="-1"
          >
            Recopie le code sur jobup
          </h2>
          <p class="wp-lead">
            jobup le demande pour valider l’alerte.
          </p>
          <div
            :class="['wp-code', { got }]"
            role="group"
            aria-label="Code de jobup"
            data-test="welcome-code"
          >
            <span
              v-for="(digit, d) in digits"
              :key="d"
            >{{ got ? digit : "·" }}</span>
          </div>
          <span
            v-if="got && code"
            class="wp-received"
            data-test="code-box-received"
          ><AppIcon name="tick" />Reçu à {{ timeOfDay(code.received_at) }} · valable {{ code.valid_minutes }} minutes</span>
          <p
            v-if="expired"
            class="wp-expired"
            role="status"
            data-test="code-expired"
          >
            <b>Ce code a expiré.</b>Sur jobup, demande un nouveau code : il s’affichera ici tout seul.
          </p>
          <p
            v-else-if="!got && down"
            class="wp-note"
            role="status"
            data-test="code-box-down"
          >
            <AppIcon name="alert-circle" />La boîte jobA1 ne répond pas. On réessaie dans 1 minute.
          </p>
          <p
            v-else-if="!got"
            class="wp-note"
            role="status"
            data-test="code-waiting"
          >
            <svg
              class="wp-spinner"
              viewBox="0 0 24 24"
              aria-hidden="true"
            ><circle
              cx="12"
              cy="12"
              r="9"
            /><path d="M12 3a9 9 0 0 1 9 9" /></svg>{{ late ? "Toujours rien ? Vérifie que l’adresse est bien collée dans jobup." : "Il s’affiche ici dès que jobup l’envoie." }}
          </p>
          <a
            v-if="got && url"
            :href="url"
            target="_blank"
            rel="noopener noreferrer"
            class="wp-aid"
            data-test="code-box-copy"
            @click="copyAndReopen"
          ><AppIcon :name="copied ? 'tick' : 'copy'" />Copier et rouvrir jobup<span class="visually-hidden"> (nouvel onglet)</span></a>
          <a
            v-else-if="url"
            :href="url"
            target="_blank"
            rel="noopener noreferrer"
            class="wp-aid"
            data-test="wizard-reopen"
          ><AppIcon name="external" />Rouvrir jobup<span class="visually-hidden"> (nouvel onglet)</span></a>
        </template>

        <!-- Téléphone : le bouton noir, au bas de l'étape. -->
        <div
          v-if="!desk"
          class="wp-actions"
        >
          <a
            v-if="step === 1 && url"
            :href="url"
            target="_blank"
            rel="noopener noreferrer"
            class="wp-primary"
            data-test="wizard-open"
            @click="openJobup"
          >Ouvrir jobup<span class="visually-hidden"> (nouvel onglet)</span><AppIcon name="external" /></a>
          <button
            v-else-if="step > 1"
            type="button"
            class="wp-primary"
            :aria-disabled="primaryOff || busy ? 'true' : undefined"
            data-test="welcome-alert-done"
            @click="primary"
          >
            {{ step === 2 ? "J’ai créé l’alerte" : "J’ai validé l’alerte" }}<span
              class="wp-guillemet"
              aria-hidden="true"
            >»</span>
          </button>
        </div>
      </section>
    </div>

    <!-- Ordinateur : « Retour », « Plus tard » puis l'action en bleu, au pied. -->
    <div
      v-if="desk"
      class="wdk-foot wp-foot"
    >
      <button
        type="button"
        class="secondary wdk-back"
        data-test="welcome-back"
        @click="emit('back')"
      >
        Retour
      </button>
      <span class="wdk-foot-end">
        <button
          type="button"
          class="wdk-link"
          data-test="welcome-alert-later"
          @click="emit('later')"
        >
          Plus tard
        </button>
        <a
          v-if="step === 1 && url"
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="button-link primary-link wdk-cta wp-cta"
          data-test="wizard-open"
          @click="openJobup"
        ><AppIcon name="external" />Ouvrir jobup<span class="visually-hidden"> (nouvel onglet)</span></a>
        <button
          v-else-if="step > 1"
          type="button"
          :class="['primary', 'wdk-cta', { 'wp-off': primaryOff }]"
          :aria-disabled="primaryOff || busy ? 'true' : undefined"
          data-test="welcome-alert-done"
          @click="primary"
        >
          {{ step === 2 ? "J’ai créé l’alerte" : "J’ai validé l’alerte" }}
        </button>
      </span>
    </div>
    <p
      class="visually-hidden"
      aria-live="polite"
      data-test="welcome-alert-live"
    >
      {{ live }}
    </p>
  </div>
</template>

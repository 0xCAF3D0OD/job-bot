<script setup lang="ts">
import { onMounted, ref } from "vue";

// Une confirmation dans la page (docs/108 §1), à l'endroit du bouton : ce qui va se passer,
// l'action (rouge si elle détruit), et « Garder ». Le focus va sur « Garder » : Entrée ne
// détruit rien par mégarde ; Échap garde aussi.
// Dessin du paquet « confirmations » du 18.12 (§1), le même partout : la question en 16/700, une phrase facultative
// (`detail`) en 14 gris, deux boutons à contour en pilule (44 px au téléphone, 40 sur ordinateur), rouge pour une
// action qui détruit, bleu sinon, jamais plein. Dans une carte, il prend la place de la ligne, sans cadre ; `block` :
// pour une action de page ou de tête de carte, un bloc posé sous l'en-tête, fond --surface, contour de 1,5 px.
const props = withDefaults(
  defineProps<{
    message: string;
    detail?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    altLabel?: string;
    danger?: boolean;
    busy?: boolean;
    block?: boolean;
    run?: () => Promise<boolean>;
  }>(),
  {
    detail: "",
    confirmLabel: "Supprimer",
    cancelLabel: "Garder",
    altLabel: "",
    danger: true,
    run: undefined,
  },
);
// `alt` : une troisième voie, quand il y en a une (« Rédiger sans enregistrer »).
const emit = defineEmits<{ confirm: []; cancel: []; alt: [] }>();
// `run` : l'envoi, fait ici (« occupé » pendant, une erreur sous les boutons s'il échoue) ; si c'est fait, la page
// ferme la confirmation elle-même. Garde le poids des pages qui la chargent à part (Rendez-vous).
const running = ref(false);
const failed = ref(false);
async function confirm(): Promise<void> {
  if (!props.run) return emit("confirm");
  if (running.value) return;
  running.value = true;
  failed.value = !(await props.run());
  running.value = false;
}
const keep = ref<HTMLButtonElement | null>(null);
onMounted(() => keep.value?.focus({ preventScroll: true }));
</script>

<template>
  <div
    :class="['inline-confirm', { block, danger }]"
    role="group"
    :aria-label="message"
    data-test="inline-confirm"
    @keydown.esc="emit('cancel')"
  >
    <p class="inline-confirm-question">
      {{ message }}
    </p>
    <p
      v-if="detail"
      class="inline-confirm-detail"
    >
      {{ detail }}
    </p>
    <slot />
    <div class="inline-confirm-actions">
      <button
        type="button"
        :class="['inline-confirm-button', { danger }]"
        :disabled="busy || running"
        data-test="inline-confirm-yes"
        @click="confirm"
      >
        {{ confirmLabel }}
      </button>
      <button
        v-if="altLabel"
        type="button"
        class="inline-confirm-button"
        :disabled="busy"
        data-test="inline-confirm-alt"
        @click="emit('alt')"
      >
        {{ altLabel }}
      </button>
      <button
        ref="keep"
        type="button"
        class="inline-confirm-button"
        data-test="inline-confirm-no"
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </button>
    </div>
    <p
      v-if="failed"
      class="field-error"
      role="alert"
      data-test="inline-confirm-error"
    >
      Suppression impossible : réessaie dans un instant.
    </p>
  </div>
</template>

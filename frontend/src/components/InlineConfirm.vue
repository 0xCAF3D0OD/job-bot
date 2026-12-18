<script setup lang="ts">
import { onMounted, ref } from "vue";

// Une confirmation dans la page (docs/108 §1), à l'endroit du bouton : ce qui va se passer,
// l'action (rouge si elle détruit), et « Garder ». Le focus va sur « Garder » : Entrée ne
// détruit rien par mégarde ; Échap garde aussi.
// Dessin du paquet « confirmations » du 18.12 (§1), le même partout : la question en 16/700, une phrase facultative
// (`detail`) en 14 gris, deux boutons à contour en pilule (44 px au téléphone, 40 sur ordinateur), rouge pour une
// action qui détruit, bleu sinon, jamais plein. Dans une carte, il prend la place de la ligne, sans cadre ; `block` :
// pour une action de page ou de tête de carte, un bloc posé sous l'en-tête, fond --surface, contour de 1,5 px.
withDefaults(
  defineProps<{
    message: string;
    detail?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    altLabel?: string;
    danger?: boolean;
    busy?: boolean;
    block?: boolean;
  }>(),
  {
    detail: "",
    confirmLabel: "Supprimer",
    cancelLabel: "Garder",
    altLabel: "",
    danger: true,
    busy: false,
    block: false,
  },
);
// `alt` : une troisième voie, quand il y en a une (« Rédiger sans enregistrer »).
const emit = defineEmits<{ confirm: []; cancel: []; alt: [] }>();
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
        :disabled="busy"
        data-test="inline-confirm-yes"
        @click="emit('confirm')"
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
  </div>
</template>

<style>
/* Paquet « confirmations » du 18.12, §1 : bloc de 16 px de marge intérieure, question 16/22 700, phrase 14/20
   --text-secondary 4 px dessous, boutons 12 px dessous et 12 px entre eux, contour de 1,5 px, 20 px de marge
   intérieure, 15 px sur ordinateur et 16 au téléphone. */
.inline-confirm { --ic-line: 22px; --ic-detail-line: 20px; --ic-border: 1.5px; padding: var(--space-4); }
.inline-confirm.block { border: var(--ic-border) solid var(--action); border-radius: var(--radius-card); background: var(--surface); }
.inline-confirm.block.danger { border-color: var(--danger); }
.inline-confirm p { margin: 0; }
.inline-confirm-question { font-size: var(--font-body); line-height: var(--ic-line); font-weight: var(--weight-bold); color: var(--text); }
.inline-confirm p.inline-confirm-detail { margin-top: var(--space-1); font-size: var(--font-small); line-height: var(--ic-detail-line); color: var(--text-secondary); }
.inline-confirm-actions { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-3); }
.inline-confirm-button, .inline-confirm-button:hover:not(:disabled) {
  box-sizing: border-box; height: var(--btn-compact); min-height: var(--btn-compact); padding: 0 var(--space-5);
  border: var(--ic-border) solid var(--action); border-radius: var(--radius-pill); background: transparent; box-shadow: none;
  color: var(--primary-text); font-size: var(--font-label); font-weight: var(--weight-bold); white-space: nowrap;
}
.inline-confirm-button.danger, .inline-confirm-button.danger:hover:not(:disabled) { border-color: var(--danger); color: var(--danger); }
.inline-confirm-button:focus-visible { outline: 2px solid var(--action); outline-offset: 2px; }
@media (max-width: 820px) {
  .inline-confirm-button, .inline-confirm-button:hover:not(:disabled) { height: var(--target-min); min-height: var(--target-min); font-size: var(--font-body); }
}
@media (prefers-reduced-motion: no-preference) { .inline-confirm { animation: motion-in var(--motion-enter) backwards; } }
</style>

<script setup lang="ts">
import { onMounted, ref } from "vue";

// L'encart de confirmation sous les onglets (« Tout marquer comme lu ? », planche NotificationsConfirmer du 21.12,
// gardée : voir la PR des Notifications du 22.12) : cadre de 1,5 px bleu, coins de 18 px, 20 px de marge ; la question
// 17/24 gras, la phrase 15/22 ; à droite « Annuler » à contour puis l'action pleine, 48 px chacun.
defineProps<{ question: string; detail?: string; confirm: string; cancel: string; busy?: boolean }>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();
// Comme les autres confirmations (docs/108 §1) : le focus va sur « Annuler », Échap annule.
const keep = ref<HTMLButtonElement | null>(null);
onMounted(() => keep.value?.focus({ preventScroll: true }));
</script>

<template>
  <div
    class="ui-encart"
    role="group"
    :aria-label="question"
    data-test="inline-confirm"
    @keydown.esc="emit('cancel')"
  >
    <h2 class="ui-encart-question">
      {{ question }}
    </h2>
    <p
      v-if="detail"
      class="ui-encart-detail"
    >
      {{ detail }}
    </p>
    <div class="ui-encart-actions">
      <button
        ref="keep"
        type="button"
        class="ui-encart-bouton contour"
        data-test="inline-confirm-no"
        @click="emit('cancel')"
      >
        {{ cancel }}
      </button>
      <button
        type="button"
        class="ui-encart-bouton plein"
        :aria-busy="busy ? 'true' : undefined"
        :disabled="busy"
        data-test="inline-confirm-yes"
        @click="emit('confirm')"
      >
        {{ confirm }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.ui-encart { margin-top: var(--space-4); padding: var(--space-5); border: var(--outline-w) solid var(--primary-graphic); border-radius: var(--radius-card); background: var(--surface); }
.ui-encart-question { margin: 0; font-size: var(--encart-q); line-height: var(--space-6); font-weight: var(--weight-bold); letter-spacing: normal; color: var(--text); }
.ui-encart-detail { margin: var(--space-1) 0 0; font-size: var(--font-label); line-height: var(--encart-lh); color: var(--text-secondary); }
.ui-encart-actions { display: flex; justify-content: flex-end; gap: var(--space-3); margin-top: var(--space-4); }
.ui-encart-bouton {
  all: unset; box-sizing: border-box; height: var(--btn-tertiary); padding: 0 var(--space-5); border-radius: var(--radius-pill); font-family: inherit;
  font-size: var(--font-label); font-weight: var(--weight-bold); cursor: pointer;
}
.ui-encart-bouton.contour { border: var(--outline-w) solid var(--primary-graphic); color: var(--primary-text); }
.ui-encart-bouton.plein { background: var(--action); color: var(--on-action); }
.ui-encart-bouton:disabled { cursor: progress; }
.ui-encart-bouton:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>

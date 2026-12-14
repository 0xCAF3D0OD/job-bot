<script setup lang="ts">
import type { Offer } from "../api/client";
import type { MoreMenuItem } from "./MoreMenu.vue";
import AppIcon from "./AppIcon.vue";
import BottomSheet from "./BottomSheet.vue";
import CompanyLogo from "./CompanyLogo.vue";
import { companyPlace } from "../lib/format/format";

// La feuille d'actions d'une offre (ActionsOffre, §45 du 17.11) : ouverte par le « ⋯ » de la page de l'offre, jamais
// depuis la carte de la liste. Une feuille en îlot, courte, sans poignée : en-tête logo de 40 px, poste, entreprise · lieu
// et croix ronde (plus de « Annuler »). Les actions en lignes simples, « J'ai déjà postulé » puis celles de la fiche
// (`extra`, dans leur ordre : Signaler comme expirée, Cette note ne me correspond pas, Partager…). « Écarter l'offre »
// n'y est plus quand la barre du bas l'a déjà (Kevin, 14.12, `discardable` faux) ; ailleurs elle reste, en dernier, à
// l'encre (--text, jamais rouge). Tous les séparateurs : le même trait de 1 px --line, sans bande épaisse.
withDefaults(defineProps<{ offer: Offer | null; extra?: MoreMenuItem[]; sentTitle?: string; discardable?: boolean }>(), {
  extra: () => [],
  sentTitle: "Marquer comme envoyée",
  discardable: true,
});
const emit = defineEmits<{ close: []; discard: [offer: Offer]; sent: [offer: Offer] }>();
</script>

<template>
  <BottomSheet
    :open="offer !== null"
    :title="offer?.title ?? ''"
    :subtitle="offer ? companyPlace(offer.company, offer.location) : ''"
    class="offer-actions-sheet"
    data-test="offer-actions"
    @close="emit('close')"
  >
    <template #lead>
      <CompanyLogo
        v-if="offer"
        :offer="offer"
      />
    </template>
    <template v-if="offer">
      <div class="offer-actions-list">
        <button
          v-if="offer.status !== 'applied'"
          type="button"
          class="offer-action"
          data-test="offer-action-sent"
          @click="emit('sent', offer)"
        >
          <AppIcon name="send" />{{ sentTitle }}
        </button>
        <button
          v-for="item in extra"
          :key="item.test"
          type="button"
          class="offer-action"
          :data-test="`offer-action-${item.test}`"
          @click="emit('close'); item.run?.()"
        >
          <AppIcon :name="item.icon ?? 'more'" />{{ item.label }}
        </button>
      </div>
      <div
        v-if="discardable && offer.status !== 'ignored'"
        class="offer-actions-end"
      >
        <button
          type="button"
          class="offer-action offer-actions-discard"
          data-test="offer-action-discard"
          @click="emit('discard', offer)"
        >
          <AppIcon name="close" />Écarter l’offre
        </button>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
/* ActionsOffre : en-tête logo 40 px (rayon 11) et titre 18/24 ; lignes de 56 px, 16/600, icône 22 bleue à 12 px du texte,
   trait --line de 1 px au-dessus de chacune, « Écarter » compris (14.12 : plus de bande de 8 px ni de rouge). */
.offer-actions-sheet { --act-row: 56px; }
/* Collée aux bords gauche, droit et bas, coins arrondis en haut seulement (BottomSheet des consignes, Kevin le 14.12) ;
   la zone de sécurité du bas reste sous les actions. */
@media (max-width: 820px) {
  .offer-actions-sheet.sheet { inset: auto 0 0; border-bottom: 0; border-radius: var(--sheet-radius) var(--sheet-radius) 0 0; }
  .offer-actions-sheet :deep(.sheet-inner) { padding-bottom: calc(var(--sheet-pad) + env(safe-area-inset-bottom)); }
}
.offer-actions-sheet :deep(.sheet-head) { gap: var(--space-3); }
.offer-actions-sheet :deep(.logo) { flex: none; width: var(--btn-compact); height: var(--btn-compact); }
.offer-actions-sheet :deep(.sheet-title) { font-size: var(--font-title); line-height: var(--space-6); }
.offer-actions-sheet :deep(.sheet-subtitle) { margin: 0; }
.offer-actions-sheet :deep(.sheet-body) { display: block; padding-top: 0; }
.offer-action {
  display: flex; gap: var(--space-3); width: 100%; min-height: var(--act-row); padding: 0 var(--space-1);
  border: 0; border-top: 1px solid var(--line); border-radius: 0; background: transparent;
  color: var(--text); font-size: var(--font-body); font-weight: var(--weight-semibold); text-align: left;
}
.offer-action .icon { flex: none; width: var(--title-sub); height: var(--title-sub); color: var(--primary-graphic); stroke-width: 2.2; }
</style>

<script setup lang="ts">
// Le texte d'une feuille de pile (planches Envoyees et RendezVous du 22.12) : le titre en 16 px gras, coupé par « … »,
// et sa pastille d'état à droite, puis une ligne grise de 14 px.
export type TonStatut = "bleu" | "vert" | "pret" | "neutre";
defineProps<{
  title: string;
  line: string;
  status?: string | null;
  tone?: TonStatut;
  testTitre?: string;
  testStatut?: string;
  testLigne?: string;
}>();
</script>

<template>
  <span class="ui-pile-texte">
    <span class="ui-pile-texte-haut">
      <span
        class="ui-pile-texte-titre"
        :data-test="testTitre"
      >{{ title }}</span>
      <span
        v-if="status"
        :class="['ui-pile-texte-statut', tone ?? 'neutre']"
        :data-test="testStatut"
      >{{ status }}</span>
    </span>
    <span
      class="ui-pile-texte-sous"
      :data-test="testLigne"
    >{{ line }}</span>
  </span>
</template>

<style scoped>
.ui-pile-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--pile-texte-gap); }
.ui-pile-texte-haut { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.ui-pile-texte-titre { min-width: 0; font-size: var(--font-body); line-height: var(--pile-titre-lh-grand); font-weight: var(--weight-bold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-pile-texte-statut {
  flex: none; padding: var(--space-1) var(--space-2); border-radius: var(--radius-pill); font-size: var(--font-caption); line-height: var(--statut-lh);
  font-weight: var(--weight-bold); white-space: nowrap; background: var(--statut-neutre-bg); color: var(--statut-neutre-texte);
}
.ui-pile-texte-statut.bleu { background: var(--primary-soft); color: var(--primary-text); }
.ui-pile-texte-statut.pret { background: var(--statut-pret-bg); color: var(--statut-pret-texte); }
.ui-pile-texte-statut.vert { background: var(--success-soft); color: var(--success); }
.ui-pile-texte-sous { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>

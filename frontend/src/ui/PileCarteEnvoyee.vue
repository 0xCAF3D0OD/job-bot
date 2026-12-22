<script setup lang="ts">
import LogoEntreprise from "./LogoEntreprise.vue";
import PileCarteBase from "./PileCarteBase.vue";
import PileTexte from "./PileTexte.vue";

// Une candidature envoyée dans la pile du téléphone (planches Envoyees du 22.12), sur une feuille de pile : la tuile des
// initiales de 44 px, le poste en 16 px gras et sa pastille d'état (aucune quand le titre du groupe la dit déjà), puis
// « entreprise · quand ».
import type { TonStatut } from "./PileTexte.vue";
defineProps<{
  href: string;
  label: string;
  title: string;
  line: string;
  name: string;
  status?: string | null;
  tone?: TonStatut;
  fin?: boolean;
  selected?: boolean;
  layer: number;
  /** L'état de la candidature, lu par les audits (scripts/grille.py). */
  etat?: string;
}>();
defineEmits<{ select: [] }>();
</script>

<template>
  <PileCarteBase
    :href="href"
    :label="label"
    :fin="fin"
    :selected="selected"
    :layer="layer"
    :data-status="etat"
    test="application"
    @select="$emit('select')"
  >
    <LogoEntreprise
      :src="null"
      :name="name"
      grand
    />
    <PileTexte
      :title="title"
      :line="line"
      :status="status"
      :tone="tone"
      test-titre="list-card-title"
      test-statut="sent-status"
      test-ligne="sent-line"
    />
  </PileCarteBase>
</template>

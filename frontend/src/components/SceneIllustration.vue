<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";

// Les scènes de la page de présentation (docs/67) : elles présentent et expliquent une situation (présentation, premiers
// pas, alertes d'un nouveau compte ; MODIFICATIONS_9 §6, qui modifie docs/141 §4 : la série reste). Une image générée, préparée par
// scripts/illustrations.mjs. Chargée seulement quand elle s'affiche ; elle entre une fois, en
// fondu, quand elle est là.
// Décorative par défaut ; `label` la décrit aux lecteurs d'écran quand elle dit quelque chose.
// `sizes` : la largeur affichée, pour que le navigateur choisisse la bonne version.
// `eager` : l'image du haut de la page, chargée tout de suite au lieu d'attendre d'être vue (audit du code A8).
const props = withDefaults(defineProps<{ name: SceneName; label?: string; sizes?: string; eager?: boolean }>(), {
  label: "",
  sizes: "(max-width: 820px) 240px, 440px",
  eager: false,
});

// Servies telles quelles depuis public/illustrations/, comme le personnage : pas d'adresses hachées dans le
// code (48 adresses de moins dans le budget de poids, docs/117). Pas de série sombre : la claire, assombrie
// par la feuille de style.
const file = (width: number) => `/illustrations/${props.name}-${width}.webp`;
const srcset = computed(() => `${file(480)} 480w, ${file(800)} 800w`);
// La hauteur de chaque image dans sa version de 480 px de large (la 800 a les mêmes proportions) : donnée au
// navigateur, elle réserve la place de l'image avant son arrivée, sans faire descendre le texte (audit du code A8).
// SceneIllustration.test.ts vérifie ces nombres sur les fichiers de public/illustrations/.
const HEIGHT_480: Record<SceneName, number> = {
  "accueil-reseau": 382,
  "actualites-video": 219,
  "alertes-carte": 302,
  "assistant-vide": 407,
  "bilan": 357,
  "connexion-perdue": 288,
  "emails-tries": 147,
  "formations": 369,
  "formations-vide": 350,
  "ia-vide": 412,
  "lecture-calme": 288,
  "lieux-carte": 326,
  "messager": 418,
  "offres-profils": 283,
  "porte-ouverte": 229,
  "preparer-vide": 356,
  "preuves-orp": 355,
  "reussite": 221,
  "suivi-envoi": 308,
  "tableau-de-bord": 332,
  "trop-tot": 341,
};
const loaded = ref(false);
const img = ref<HTMLImageElement | null>(null);
watch(
  () => props.name,
  () => (loaded.value = false),
);
// Une image déjà en cache peut être prête avant que la page écoute son chargement.
onMounted(() => {
  if (img.value?.complete && img.value.naturalWidth) loaded.value = true;
});
</script>

<script lang="ts">
export type SceneName =
  | "accueil-reseau"
  | "actualites-video"
  | "alertes-carte"
  | "bilan"
  | "emails-tries"
  | "formations"
  | "lecture-calme"
  | "lieux-carte"
  | "messager"
  | "offres-profils"
  | "porte-ouverte"
  | "preuves-orp"
  | "suivi-envoi"
  | "tableau-de-bord"
  // Série du 27.10 (règle §4) : écrans vides, premiers pas, réussites, erreurs.
  | "reussite"
  | "assistant-vide"
  | "preparer-vide"
  | "ia-vide"
  | "formations-vide"
  | "trop-tot"
  // Coupure pendant la lecture du CV (MODIFICATIONS_9 §13), version provisoire sans personnage.
  | "connexion-perdue";
</script>

<template>
  <span
    :class="['illu', 'no-dark', { loaded }]"
    :role="label ? 'img' : undefined"
    :aria-label="label || undefined"
    :aria-hidden="label ? undefined : 'true'"
    :data-illustration="name"
  >
    <img
      ref="img"
      :key="name"
      :src="file(480)"
      :srcset="srcset"
      :sizes="sizes"
      width="480"
      :height="HEIGHT_480[name]"
      alt=""
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : undefined"
      decoding="async"
      @load="loaded = true"
    >
  </span>
</template>

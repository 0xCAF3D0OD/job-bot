<script setup lang="ts">
// Les boutons du bas des premiers pas (planches OnboardingAlerte4*, OnboardingCV* et OnboardingCestPret du 29.12).
// - plein : le seul bouton principal, 56 px, fond bleu, 17 px gras (« Copier l'adresse et ouvrir jobup », « Continuer »).
// - contour : 52 px, trait bleu de 1,5 px, 16 px gras (« Rouvrir jobup »).
// - lien : 44 px, texte bleu 16 px gras (« Passer pour l'instant »).
// - petit : à contour, 44 px, à sa largeur (« Copié » sous le code).
// `href` : un lien qui s'ouvre dans un nouvel onglet (jobup), sinon un bouton. `occupe` : « Import en cours » dans le
// bouton, avec le rond qui tourne, au lieu d'un bouton gris muet.
withDefaults(defineProps<{ genre?: "plein" | "contour" | "lien" | "petit"; href?: string | null; occupe?: boolean }>(), {
  genre: "plein",
  href: null,
});
defineEmits<{ click: [] }>();
</script>

<template>
  <div
    v-if="occupe"
    role="status"
    class="ui-bouton-etape occupe"
  >
    <span
      class="ui-bouton-etape-rond"
      aria-hidden="true"
    /><slot />
  </div>
  <a
    v-else-if="href"
    :href="href"
    target="_blank"
    rel="noopener noreferrer"
    class="ui-bouton-etape"
    :class="genre"
    @click="$emit('click')"
  ><slot /></a>
  <button
    v-else
    type="button"
    class="ui-bouton-etape"
    :class="genre"
    @click="$emit('click')"
  >
    <slot />
  </button>
</template>

<style scoped>
.ui-bouton-etape {
  all: unset; box-sizing: border-box; display: flex; width: 100%; align-items: center; justify-content: center; gap: var(--space-2);
  height: var(--sq-bloc); padding: 0 var(--space-6); border-radius: var(--radius-pill); background: var(--action); color: var(--on-action);
  font-weight: var(--weight-bold); font-size: var(--encart-q); white-space: nowrap; cursor: pointer; text-decoration: none;
}
.ui-bouton-etape.contour {
  height: var(--btn-secondary); padding: 0 var(--space-5); background: none; border: var(--outline-w) solid var(--primary-graphic);
  color: var(--primary-text); font-size: var(--font-body);
}
.ui-bouton-etape.lien { height: var(--target-min); padding: 0; background: none; color: var(--primary-text); font-size: var(--font-body); }
.ui-bouton-etape.petit {
  display: inline-flex; width: auto; height: var(--target-min); margin-top: var(--space-3); padding: 0 var(--space-5); background: none;
  border: var(--outline-w) solid var(--primary-graphic); color: var(--primary-text); font-size: var(--font-body);
}
.ui-bouton-etape.occupe { background: var(--primary-soft); color: var(--primary-text); cursor: default; }
.ui-bouton-etape-rond {
  box-sizing: border-box; width: 20px; height: 20px; border-radius: var(--radius-pill); border: 3px solid var(--surface);
  border-top-color: var(--primary-graphic); animation: ui-bouton-tourne 1s linear infinite;
}
@keyframes ui-bouton-tourne { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ui-bouton-etape-rond { animation: none; } }
.ui-bouton-etape:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>

<script setup lang="ts">
// Une feuille de la pile des Notifications au téléphone (planches Notifications et NotificationsRelances du 22.12) :
// toute la largeur, 92 px de haut, coins de 28 px en haut, l'ombre vers le haut ; chaque feuille recouvre la précédente
// de 20 px. Non lue : fond bleuté et bord du haut de 1,5 px bleu. La dernière d'un groupe suivi d'un autre mesure 144 px,
// le titre du groupe suivant se pose sur son bas. Son contenu (une ligne) vient du slot.
defineProps<{ unread?: boolean; fin?: boolean; layer: number }>();
</script>

<template>
  <li
    :class="['ui-feuille-notif', { unread, fin }]"
    :style="{ zIndex: layer }"
  >
    <slot />
  </li>
</template>

<style scoped>
.ui-feuille-notif {
  --sheet-over: var(--pile-over);
  position: relative; box-sizing: border-box; height: var(--notif-feuille-h); margin: 0 calc(-1 * var(--page-pad)); padding: var(--hairline-2) 0 0;
  overflow: hidden; list-style: none; background: var(--surface); border-top: 1px solid var(--line); border-radius: var(--pile-r) var(--pile-r) 0 0;
  box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow);
}
.ui-feuille-notif + .ui-feuille-notif { margin-top: calc(-1 * var(--pile-over)); }
.ui-feuille-notif.fin { height: var(--notif-feuille-fin); }
.ui-feuille-notif.unread { background: var(--notif-non-lue-bg); border-top: var(--notif-trait-non-lue) solid var(--primary-graphic); }
</style>

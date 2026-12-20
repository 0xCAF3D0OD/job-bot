<script setup lang="ts">
import { RouterLink } from "vue-router";

import { plural } from "../../lib/format/format";

// L'encart « N alertes e-mail n'ont pas pu être lues » (planches CandidaturesAlerteIllisible du paquet listes-80 du 18.12 ;
// Kevin, 18.12, 22 h 31) : sous les onglets, seulement quand une alerte est en erreur ; il mène à « Alertes reçues ».
// Il ne reçoit que le nombre, jamais une adresse ni le contenu d'un e-mail.
defineProps<{ count: number }>();
</script>

<template>
  <RouterLink
    to="/candidatures/alertes/recues"
    class="unreadable-alerts"
    data-test="unreadable-alerts"
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.2"
      stroke-linecap="round"
      aria-hidden="true"
    ><circle
      cx="12"
      cy="12"
      r="9"
    /><path d="M12 7.5v5.5M12 16.5v.01" /></svg>
    <span class="unreadable-alerts-text">{{ count > 1 ? `${plural(count, "alerte e-mail", "alertes e-mail")} n’ont pas pu être lues` : "1 alerte e-mail n’a pas pu être lue" }}</span>
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.4"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    ><path d="M9 6l6 6-6 6" /></svg>
  </RouterLink>
</template>

<style>
/* 52 px, coins de 16, --warning-box-* ; 15 px 600 ; 12 px entre icône et texte, 16 à gauche, 12 à droite ; à 14 px des onglets et de la liste (les onglets gardent déjà 8 px dessous). */
.unreadable-alerts {
  --ua-h: 52px; --ua-r: 16px; --ua-gap: 14px; --ua-font: 15px;
  display: flex; align-items: center; gap: var(--space-3); min-height: var(--ua-h); margin: calc(var(--ua-gap) - var(--space-2)) 0 var(--space-2);
  padding: 0 var(--space-3) 0 var(--space-4); box-sizing: border-box; border: 1px solid var(--warning-box-line);
  border-radius: var(--ua-r); background: var(--warning-box-bg); color: var(--warning-box-text);
  font-size: var(--ua-font); font-weight: var(--weight-semibold); text-decoration: none;
}
.unreadable-alerts svg { flex: none; }
.unreadable-alerts-text { flex: 1; }
</style>

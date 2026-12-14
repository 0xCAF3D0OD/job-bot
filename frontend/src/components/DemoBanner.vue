<script setup lang="ts">
// Le bandeau « Démo » (styles dans style.css). Sur une sous-page du téléphone qui a sa propre tête (Préparer), il
// se place sous cette tête, comme sous l'en-tête ailleurs (audit du 14.12, n° 30) : la sous-page le rend elle-même
// (`under-head`), et celui de App.vue se cache tant qu'il est là.
defineProps<{ underHead?: boolean }>();
</script>

<template>
  <div
    :class="['demo-banner', { 'demo-banner-under-head': underHead }]"
    role="region"
    aria-label="Démo"
    data-test="demo-banner"
  >
    <strong>Démo</strong>
    <span>Données fictives : rien de ce que tu fais n’est enregistré.</span>
    <RouterLink to="/la-plateforme">
      Découvrir jobA1
    </RouterLink>
  </div>
</template>

<style>
:root:has(.demo-banner-under-head) .demo-banner:not(.demo-banner-under-head) { display: none; }
</style>

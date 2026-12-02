<script setup lang="ts">
// Le lien « Protection des données » en bas des pages sans connexion (planche Connexion ; Kevin, 02.12 : le même
// composant sur Connexion, Mot de passe oublié, Nouveau mot de passe et Confirmation d'adresse). Dernier de la colonne :
// 4 px sous un lien, 14 px sous un bouton (`after`). 13 px, centré, cible de 44 px de haut.
withDefaults(defineProps<{ after?: "link" | "button" }>(), { after: "link" });
</script>

<template>
  <p
    class="privacy-link"
    :class="{ 'after-button': after === 'button' }"
  >
    <RouterLink
      to="/tes-donnees"
      data-test="privacy-link"
    >
      Protection des données
    </RouterLink>
  </p>
</template>

<style>
.privacy-link { --pl-size: 13px; --pl-after-button: 14px; margin: var(--space-1) 0 0; text-align: center; font-size: var(--pl-size); }
.privacy-link.after-button { margin-top: var(--pl-after-button); }
.privacy-link a { display: inline-flex; align-items: center; min-height: var(--target-min); padding: 0 var(--space-2); color: var(--legal-link); font-weight: var(--weight-regular); text-decoration: underline; }
</style>

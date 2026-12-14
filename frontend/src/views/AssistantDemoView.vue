<script setup lang="ts">
import { useAssistant } from "../composables/useAssistant";
import { useAuth } from "../composables/useAuth";

// L'onglet Assistant de la démo (Kevin, 14.12, écart n° 5 de l'audit) : la démo n'a pas d'IA, la barre du bas garde
// pourtant ses 5 onglets ; l'onglet ouvre cette page simple au lieu de renvoyer vers l'Accueil. Avec l'IA branchée,
// rien ici : le panneau de l'Assistant occupe la page.
const { me } = useAuth();
const { available } = useAssistant();
</script>

<template>
  <section
    v-if="me?.demo && !available"
    class="band assistant-demo"
    data-test="assistant-demo"
  >
    <!-- Le texte seul, dicté par Kevin (14.12) : sans planche, pas de personnage (docs/141 : les 4 personnages du logo
         restent aux écrans de leur liste). -->
    <h1 class="assistant-demo-title">
      L’assistant n’est pas disponible dans la démo.
    </h1>
  </section>
</template>

<style scoped>
/* Titre de section à 22 px en gras, centré dans la page (valeurs de CharacterState, sans sa scène). */
.assistant-demo { display: grid; place-items: center; min-height: 50vh; padding-inline: var(--space-5); text-align: center; }
.assistant-demo-title { margin: 0; font-size: var(--font-section); font-weight: var(--weight-bold); }
</style>

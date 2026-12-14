<script setup lang="ts">
import TroupeScene from "../components/TroupeScene.vue";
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
    <!-- La mise en page des états à personnages (CharacterState), sans le composant : il resterait sinon dans un
         morceau partagé avec Candidatures. -->
    <div class="face-state character-state">
      <TroupeScene
        scene="groupe"
        class="character-state-scene"
      />
      <h1 class="face-state-title character-state-title">
        L’assistant n’est pas disponible dans la démo.
      </h1>
    </div>
  </section>
</template>

<style scoped>
/* Les valeurs de CharacterState (maquette AucuneOffre, 390 px) : titre à 22 px en gras, 8 px sous la scène. */
.character-state-scene { margin-inline: auto; }
.character-state-title { margin-top: var(--space-2); font-size: var(--font-section); font-weight: var(--weight-bold); }
</style>

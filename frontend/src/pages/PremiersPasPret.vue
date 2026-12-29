<script setup lang="ts">
import BoutonEtape from "../ui/BoutonEtape.vue";
import FeuilleEtape from "../ui/FeuilleEtape.vue";
import { FORMES_PREMIERS_PAS } from "../ui/formesPremiersPas";
import Icone from "../ui/Icone.vue";
import ListeEtapes from "../ui/ListeEtapes.vue";
import PartieEtape from "../ui/PartieEtape.vue";

// « C'est prêt », la fin des premiers pas (planche OnboardingCestPret du 29.12) : les 4 étapes et leur état, ce qui va se
// passer et quand, « Voir mon accueil ». L'alerte vient d'être validée sur jobup : « En attente du premier envoi ».
// Un CV passé (« Continuer sans CV ») garde son numéro gris et « À faire ».
defineProps<{ sansCv?: boolean }>();
defineEmits<{ accueil: [] }>();
</script>

<template>
  <FeuilleEtape data-test="welcome-ready">
    <ListeEtapes label="Tes premiers pas">
      <PartieEtape
        :numero="1"
        titre="Ton compte"
        etat="fait"
        libelle="Fait"
      />
      <PartieEtape
        :numero="2"
        titre="Ton CV"
        :etat="sansCv ? 'a-faire' : 'fait'"
        :libelle="sansCv ? 'À faire' : 'Fait'"
      />
      <PartieEtape
        :numero="3"
        titre="Ce que tu cherches"
        etat="fait"
        libelle="Fait"
      />
      <PartieEtape
        :numero="4"
        titre="Ton alerte jobup"
        etat="attente"
        libelle="En attente du premier envoi"
        dessous
      />
    </ListeEtapes>
    <div class="pp-pret-suite">
      <p>Ta première alerte arrive en général demain matin. On te prévient dès qu’elle est là.</p>
    </div>
    <template #actions>
      <BoutonEtape
        data-test="welcome-finish"
        @click="$emit('accueil')"
      >
        Voir mon accueil<Icone
          :formes="FORMES_PREMIERS_PAS"
          name="fleche-droite"
          :size="20"
        />
      </BoutonEtape>
    </template>
  </FeuilleEtape>
</template>

<style scoped>
.pp-pret-suite { border-top: 1px solid var(--line); padding-top: var(--space-4); }
.pp-pret-suite p { --pp-pret-22: 22px; margin: 0; font-size: var(--font-label); line-height: var(--pp-pret-22); color: var(--text-tertiary); }
</style>

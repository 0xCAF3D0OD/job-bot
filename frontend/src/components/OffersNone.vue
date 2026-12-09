<script setup lang="ts">
import { computed, inject, ref, type Ref } from "vue";

import { api, type GoogleJobs } from "../api/client";
import { collectWhen } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import EmptyState from "./EmptyState.vue";

// Candidatures, aucune offre encore (planches CandidaturesVide, CandidaturesVideAlertes et CandidaturesOrdinateurVide
// du 2.12), sortie d'OffersView et chargée à part. Le suivi de « Collecter maintenant » reste dans OffersView.
defineProps<{ wide: boolean; collecting: boolean }>();
const emit = defineEmits<{ collect: []; add: []; spontaneous: [] }>();
// Au moins une recherche suivie (CandidaturesVideAlertes, paquet du 2.12, version 3) : pas de pastille, le titre dit l'heure de la
// prochaine collecte que le serveur calcule d'après sa planification (« Tes offres arrivent demain à 7 h »). Sans heure
// (planificateur arrêté), le titre de l'état sans alerte et la pastille « En attente des premières offres » : jamais une
// heure inventée. Sans alerte : « Pas encore d'offre » et « Offres collectées chaque jour ».
const followedSearches = inject<Ref<number | null>>("followedSearches", ref(null));
const alertsReady = computed(() => (followedSearches.value ?? 0) > 0);
const nextCollectAt = inject<Ref<string | null>>("nextCollectAt", ref(null));
const noneTitle = computed(() => {
  if (!alertsReady.value) return "Pas encore d’offre";
  // Heure inconnue (réponse de Kevin du 2.12) : « bientôt », jamais d'heure inventée.
  return `Tes offres arrivent ${nextCollectAt.value ? collectWhen(nextCollectAt.value) : "bientôt"}`;
});
// Sans alerte seulement : « Offres collectées chaque jour ». Avec des alertes, pas de pastille (CandidaturesVideAlertes).
const nonePill = computed(() => (alertsReady.value ? undefined : "Offres collectées chaque jour"));
// Candidatures vide, avec ou sans alerte (§22 du 15.11) : la ligne Google Emplois dans « Autres pistes » (planches du 2.12).
// « Masquer » sur Aujourd'hui ne le cache pas (Kevin, 15.11) ; le serveur ne l'envoie que sans offre et avec un métier.
const googleLink = ref<GoogleJobs | null>(null);
void (async () => {
  try {
    googleLink.value = (await api.GET("/api/google-jobs")).data ?? null;
  } catch {
    googleLink.value = null;
  }
})();
</script>

<template>
  <!-- Un compte neuf, sans offre ni filtre (planches CandidaturesVide et CandidaturesOrdinateurVide du 2.12) : les
       4 personnages du logo, « Pas encore d’offre », la pastille, un seul bouton principal (« Créer mes alertes »
       sans alerte, « Collecter maintenant » avec des alertes), puis « Autres pistes » en carte. -->
  <EmptyState
    scene="aucune-offre"
    :title="noneTitle"
    :pill="nonePill"
    class="offers-none"
    data-test="offers-none-yet"
  >
    <template #actions>
      <RouterLink
        v-if="!alertsReady"
        to="/candidatures/alertes"
        class="button-link primary-link"
        data-test="offers-none-alerts"
      >
        <AppIcon name="bell" />Créer mes alertes
      </RouterLink>
      <!-- Le même lancement que « Collecter maintenant » des Réglages, suivi jusqu'à la fin (useCollectWatch). -->
      <button
        v-else
        type="button"
        class="primary"
        :disabled="collecting"
        :aria-busy="collecting || undefined"
        data-test="offers-none-collect"
        @click="emit('collect')"
      >
        <AppIcon name="refresh" />{{ collecting ? "Collecte en cours…" : "Collecter maintenant" }}
      </button>
    </template>
    <span
      v-if="alertsReady"
      class="visually-hidden"
      role="status"
      data-test="offers-none-collect-status"
    >{{ collecting ? "Collecte en cours…" : "" }}</span>
    <!-- Autres pistes : lignes de 56 px séparées d’un trait, icône colorée sans cadre, chevron ou flèche en biais.
         Sur ordinateur, « + Ajouter » est déjà dans l’en-tête : la ligne « Ajouter une offre » n’y est pas. -->
    <section
      class="offers-none-more"
      aria-labelledby="offers-none-more-title"
    >
      <h3 id="offers-none-more-title">
        Autres pistes
      </h3>
      <div class="offers-none-card">
        <button
          v-if="!wide"
          type="button"
          class="offers-none-row"
          data-test="offers-none-add"
          @click="emit('add')"
        >
          <AppIcon
            name="plus"
            class="offers-none-lead lead-add"
          /><span>Ajouter une offre</span><AppIcon name="chevron" />
        </button>
        <a
          v-if="googleLink"
          :href="googleLink.url"
          target="_blank"
          rel="noopener noreferrer"
          class="offers-none-row"
          aria-label="Voir les offres sur Google Emplois (nouvel onglet)"
          data-test="offers-none-google"
        ><AppIcon
          name="search"
          class="offers-none-lead lead-google"
        /><span>Voir les offres sur Google Emplois</span><AppIcon
          name="trend"
          class="offers-none-out"
        /></a>
        <button
          type="button"
          class="offers-none-row"
          data-test="offers-none-spontaneous"
          @click="emit('spontaneous')"
        >
          <AppIcon
            name="send"
            class="offers-none-lead lead-spontaneous"
          /><span>Faire une candidature spontanée</span><AppIcon name="chevron" />
        </button>
      </div>
    </section>
  </EmptyState>
</template>

<style scoped>
/* Pas encore d’offre (planches CandidaturesVide et CandidaturesOrdinateurVide du 2.12) : un seul bouton principal, de la
   largeur de la carte sur téléphone (342 px, bords alignés), de la largeur du texte et centré sur ordinateur ; puis
   « Autres pistes » 16/22 700, 12 px au-dessus de la carte, à 28 px du bouton. Téléphone : une carte, lignes de 56 px,
   16 px de côté, séparées d’un trait, icône de 22 sans cadre à 16 px du texte (14 sur la planche, grille de 4), texte
   15/600, chevron de 18 ou flèche en biais de 16. Ordinateur : 2 tuiles côte à côte de 64 px, sur 720 px au plus, 16 px
   d’écart, à 32 px du bouton, texte sur une ligne ; 16 px de côté (18 sur la planche, grille de 4). */
.offers-none { --none-w: 342px; --none-28: 28px; --none-22: 22px; --none-56: 56px; --none-18: 18px; --none-16: 16px; }
.offers-none :deep(.empty-state-actions) { max-width: var(--none-w); }
.offers-none-more { width: 100%; max-width: var(--none-w); margin-top: var(--none-28); text-align: left; }
.offers-none-more h3 { margin: 0 0 var(--space-3); font-size: var(--font-body); line-height: var(--none-22); font-weight: var(--weight-bold); color: var(--text); }
.offers-none-card { overflow: hidden; border: 1.5px solid var(--card-line); border-radius: var(--radius-card); background: var(--surface); }
.offers-none-row {
  display: flex; align-items: center; gap: var(--space-4); width: 100%; min-height: var(--none-56); box-sizing: border-box; margin: 0;
  padding: 0 var(--space-4); border: 0; border-radius: 0; background: none; color: var(--text); font: inherit;
  font-size: var(--font-label); font-weight: var(--weight-semibold); text-align: left; text-decoration: none; cursor: pointer;
}
.offers-none-row + .offers-none-row { border-top: 1px solid var(--list-card-line); }
.offers-none-row > span { flex: 1; min-width: 0; }
.offers-none-row > .icon { flex: none; width: var(--none-18); height: var(--none-18); color: var(--text-secondary); }
.offers-none-row > .offers-none-lead { width: var(--none-22); height: var(--none-22); }
.offers-none-row > .offers-none-out { width: var(--none-16); height: var(--none-16); }
.offers-none-row > .lead-add { color: var(--primary-graphic); }
.offers-none-row > .lead-google { color: var(--success); }
.offers-none-row > .lead-spontaneous { color: var(--icon-peach); }
@media (min-width: 1024px) {
  .offers-none { --none-w: 720px; --none-64: 64px; }
  .offers-none :deep(.empty-state-actions) { max-width: none; }
  .offers-none :deep(.empty-state-actions) > * { min-height: var(--btn-secondary); }
  .offers-none-more { margin-top: var(--space-8); }
  .offers-none-card { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); overflow: visible; border: 0; border-radius: 0; background: none; }
  .offers-none-row { min-height: var(--none-64); border: 1.5px solid var(--card-line); border-radius: var(--radius-card); background: var(--surface); white-space: nowrap; }
  .offers-none-row + .offers-none-row { border-top: 1.5px solid var(--card-line); }
}</style>

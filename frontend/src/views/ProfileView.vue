<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

import type { ChunkKind } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import IdentityForm from "../components/IdentityForm.vue";
import ProfileDesktop from "../components/ProfileDesktop.vue";
import ProfileGauge from "../components/ProfileGauge.vue";
import ProfileParcours from "../components/ProfileParcours.vue";
import { useNarrow } from "../composables/usePhone";

// Tout ce qui te concerne au même endroit (docs/10 §2 a). Prompt du 10 novembre (PR 20, décision B) : une page unique
// sur téléphone et sur ordinateur, sans onglets (ProfileDesktop ; maquettes ProfilTel et ProfilOrdinateur). Chaque ligne
// de « Mon parcours » ouvre sa page, ?onglet=… avec un retour. Les anciens liens (?onglet=recherche, parcours,
// coordonnees) mènent toujours au bon endroit : « recherche » est la page unique, où se trouve « Ce que je cherche ».
type Page = { title: string; part?: "all" | "documents" | "blocks"; kind?: ChunkKind };
const PAGES: Record<string, Page> = {
  formations: { title: "Formations", part: "blocks", kind: "formation" },
  experiences: { title: "Expériences", part: "blocks", kind: "experience" },
  competences: { title: "Compétences", part: "blocks", kind: "competence" },
  documents: { title: "Documents et certificats", part: "documents" },
  parcours: { title: "Mon parcours", part: "all" },
  coordonnees: { title: "Coordonnées" },
};

const route = useRoute();
const { phone: narrow } = useNarrow();
const wanted = computed(() => (typeof route.query.onglet === "string" ? route.query.onglet : ""));
const page = computed<Page | null>(() => PAGES[wanted.value] ?? null);
const openChunk = computed(() => (typeof route.query.bloc === "string" ? Number(route.query.bloc) || null : null));
const create = computed(() => (route.query.nouveau ? (page.value?.kind ?? null) : null));
</script>

<template>
  <!-- Lot 18 (§10.5) : sur ordinateur, toute la page sur le fond des blocs. -->
  <div :class="{ 'page-blocks-wide': wanted !== 'coordonnees' }">
    <template v-if="!page">
      <!-- Téléphone (ProfilTel) : « Mon profil » avec le retour au Compte, au-dessus de la même page. -->
      <header
        v-if="narrow"
        class="profile-topbar"
        data-test="profile-topbar"
      >
        <RouterLink
          to="/compte"
          class="profile-topbar-back"
          aria-label="Retour au compte"
          data-test="profile-topbar-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <h1>Mon profil</h1>
      </header>
      <ProfileDesktop />
    </template>
    <template v-else>
      <header
        :class="['jobs-head', 'profile-subhead', { 'profile-topbar': narrow, 'profile-subhead-coord': wanted === 'coordonnees' }]"
        data-test="profile-subhead"
      >
        <RouterLink
          :to="{ query: {} }"
          :class="narrow ? 'profile-topbar-back' : 'profile-back'"
          :aria-label="narrow ? 'Retour au profil' : undefined"
          data-test="profile-back"
        >
          <AppIcon name="arrow-left" /><template v-if="!narrow">
            {{ wanted === "coordonnees" ? "Mon profil" : "Profil" }}
          </template>
        </RouterLink>
        <h1>{{ page.title }}</h1>
      </header>
      <section
        class="band profile-page"
        :class="{ 'profile-page-plain': wanted === 'coordonnees' }"
      >
        <div class="container">
          <!-- La jauge, comme sur chaque onglet d'avant ; elle annonce aussi que la page est prête. Coordonnées n'en a plus
               (planches du 1.12, décision de Kevin : doublon avec « 4 réponses sur 5 » ; la jauge reste dans Mon profil). -->
          <ProfileGauge v-if="wanted !== 'coordonnees'" />
          <div
            v-if="wanted === 'coordonnees'"
            class="narrow-block"
          >
            <IdentityForm />
          </div>
          <ProfileParcours
            v-else
            :key="wanted"
            :part="page.part"
            :start-kind="page.kind ?? null"
            :create="create"
            :open-chunk="openChunk"
          />
        </div>
      </section>
    </template>
  </div>
</template>

<style>
/* Coordonnées sur ordinateur (planches CoordonneesOrdinateur* du 1.12.2026) : colonne de 880 centrée sur le fond de la
   page, « ← Mon profil », titre 34/40, 20 entre les blocs, formulaire de 640. */
.band.profile-page-plain { padding-top: var(--space-2); border-top: 0; }
@media (min-width: 600px) {
  .jobs-head.profile-subhead.profile-subhead-coord { width: min(880px, 100% - 2 * var(--space-6)); max-width: none; box-sizing: border-box; margin: 0 auto; padding: var(--space-6) 0 0; gap: var(--space-5); }
  .jobs-head.profile-subhead-coord h1 { margin: 0; line-height: calc(var(--space-8) + var(--space-2)); }
  .band.profile-page-plain { padding-top: 0; border-top: 0; }
  .profile-page-plain > .container { width: min(880px, 100% - 2 * var(--space-6)); max-width: none; margin: 0 auto; padding: var(--space-5) 0 var(--space-12); }
}
</style>

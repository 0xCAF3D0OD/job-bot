<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

import type { Application } from "../api/client";
import { sentStatus, sentWhen, type SentSectionKey } from "../lib/applications/sentList";
import AppIcon from "./AppIcon.vue";
import ListCard from "./ListCard.vue";

// Une candidature dans Envoyées (maquette Envoyees, 7.11.2026) : la carte de liste d'À traiter, « entreprise · lieu ·
// quand » en deuxième ligne (sans puce, 14.12), et le statut à droite (icône dans un rond, un mot).
// Dans « À relancer », ni pastille ni colonne « Sans réponse » : le titre de la rubrique le dit (Kevin, 3.12, appliqué le
// 14.12) ; le nom lu de la carte garde le statut. Un clic ouvre le panneau de la candidature (?candidature=).
const props = defineProps<{ application: Application; section: SentSectionKey; selected?: boolean }>();
const route = useRoute();

const to = computed(() => ({ path: route.path, query: { ...route.query, candidature: String(props.application.id) } }));
const status = computed(() => sentStatus(props.application, props.section));

const when = computed(() => sentWhen(props.application, props.section));
const follow = computed(() => props.section === "follow");
defineEmits<{ select: [] }>();
</script>

<template>
  <ListCard
    :title="application.job_title"
    :company="application.company"
    :location="application.location"
    :after="when"
    :to="to"
    :selected="selected"
    data-test="application"
    @select="$emit('select')"
  >
    <template #end>
      <span
        v-if="follow"
        class="visually-hidden"
        data-test="sent-status"
      >{{ status.word }}</span>
      <span
        v-else
        :class="['sent-status', status.tone]"
        data-test="sent-status"
      >
        <span class="sent-status-icon"><AppIcon :name="status.icon" /></span>
        {{ status.word }}
      </span>
    </template>
  </ListCard>
</template>

<style>
/* Le rond de 44 px, l'icône de 20 au trait de 2,2, le mot en 12 gras (maquette Envoyees). */
.sent-status { --sent-6: 6px; --sent-15: 15px; display: flex; flex-direction: column; align-items: center; gap: var(--sent-6); line-height: var(--sent-15); font-size: var(--font-caption); font-weight: var(--weight-bold); white-space: nowrap; }
/* Maquette Envoyees (8.11) : l'icône seule, sans fond (D23), 26 px dans une case de 44 × 32. */
.sent-status-icon { display: grid; place-items: center; width: var(--target-min); height: 32px; }
.sent-status-icon .icon { width: 26px; height: 26px; stroke-width: 2; }
.sent-status.peach { color: var(--peach-text); }
.sent-status.green { color: var(--success); }
.sent-status.grey { color: var(--text-tertiary); }
.sent-status.muted { color: var(--text-secondary); }
/* Ordinateur, maquette du 14 novembre (§2) : la puce reste dans la colonne du titre (logo, colonne titre · entreprise ·
   puce, statut) ; le logo et le statut sont centrés sur toute la hauteur de la carte. */
@media (min-width: 1024px) {
  .list-card[data-test="application"] { grid-template-areas: "logo text end" "logo chips end"; }
  .list-card[data-test="application"] > .list-card-end { align-self: center; }
}
</style>

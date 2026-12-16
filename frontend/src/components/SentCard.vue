<script setup lang="ts">
import { computed } from "vue";
import { companyName } from "../lib/format/companyName";
import { useRoute } from "vue-router";

import type { Application } from "../api/client";
import { usePhone } from "../composables/usePhone";
import { initials } from "../lib/format/format";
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

// Téléphone (planche Envoyees du 13.11, §27) : deux lignes, le poste et sa pastille d'état, puis « entreprise · quand ».
// Ni colonne de statut ni puce : chaque information n'apparaît qu'une fois dans la carte.
const { phone } = usePhone();
const when = computed(() => sentWhen(props.application, props.section));
const line = computed(() => [companyName(props.application.company), when.value].filter(Boolean).join(" · "));
const label = computed(() => [props.application.job_title, companyName(props.application.company), status.value.word, when.value].filter(Boolean).join(", "));
const follow = computed(() => props.section === "follow");
const pillTone = computed(() => (status.value.tone === "peach" || status.value.tone === "green" ? status.value.tone : "neutral"));
const href = computed(() => {
  const query = new URLSearchParams(to.value.query as Record<string, string>).toString();
  return `${to.value.path}?${query}`;
});
const emit = defineEmits<{ select: [] }>();
function onClick(event: MouseEvent): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  emit("select");
}
</script>

<template>
  <a
    v-if="phone"
    :href="href"
    class="sent-tel"
    :aria-label="label"
    :aria-current="selected ? 'true' : undefined"
    :data-status="application.status"
    data-test="application"
    @click="onClick"
  >
    <span
      class="sent-tel-logo"
      aria-hidden="true"
    >{{ initials(application.company || application.job_title) }}</span>
    <span class="sent-tel-text">
      <span class="sent-tel-top">
        <span
          class="sent-tel-title"
          data-test="list-card-title"
        >{{ application.job_title }}</span>
        <span
          v-if="!follow"
          :class="['sent-tel-pill', pillTone]"
          data-test="sent-status"
        >{{ status.word }}</span>
      </span>
      <span
        class="sent-tel-sub"
        data-test="sent-line"
      >{{ line }}</span>
    </span>
  </a>
  <ListCard
    v-else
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
/* Téléphone, planche Envoyees (HTML) : carte 20 px de marge, trait 1 px, rayon 18, écart 14 ; logo neutre 44 aux coins
   de 12 (§40 : initiales sur fond neutre) ; titre 16/22 gras coupé par « … », pastille 12/18 gras, 2 px 8 px, jamais
   coupée ; ligne 2 en 14/20 grise coupée par « … ». */
.sent-tel {
  --sent-tel-2: 2px; --sent-tel-3: 3px; --sent-tel-8: 8px; --sent-tel-12: 12px; --sent-tel-14: 14px; --sent-tel-18: 18px; --sent-tel-22: 22px;
  display: flex; align-items: center; gap: var(--sent-tel-14); padding: var(--space-5); background: var(--surface);
  border: 1px solid var(--line); border-radius: var(--radius-card); color: var(--text); text-decoration: none;
}
.sent-tel[aria-current="true"] { padding: calc(var(--space-5) - 1px); border: 2px solid var(--primary-graphic); background: var(--selected-bg); }
.sent-tel-logo {
  flex: none; display: grid; place-items: center; width: var(--target-min); height: var(--target-min); border-radius: var(--sent-tel-12);
  background: color-mix(in srgb, var(--surface-muted) 70%, var(--surface)); color: var(--text-lead); font-size: var(--font-label); font-weight: var(--weight-bold);
}
.sent-tel-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--sent-tel-3); }
.sent-tel-top { display: flex; align-items: center; gap: var(--sent-tel-8); min-width: 0; }
.sent-tel-title { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--font-body); line-height: var(--sent-tel-22); font-weight: var(--weight-bold); }
.sent-tel-pill {
  flex: none; padding: var(--sent-tel-2) var(--sent-tel-8); border-radius: var(--radius-pill); white-space: nowrap; font-size: var(--font-caption);
  line-height: var(--sent-tel-18); font-weight: var(--weight-bold);
  background: color-mix(in srgb, var(--surface-muted) 70%, var(--surface)); color: var(--text-lead);
}
.sent-tel-pill.peach { background: var(--peach-soft); color: var(--peach-text); }
.sent-tel-pill.green { background: var(--success-soft); color: var(--success); }
.sent-tel-sub { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--font-small); line-height: var(--space-5); color: var(--text-secondary); }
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

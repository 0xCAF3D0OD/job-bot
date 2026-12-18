<script setup lang="ts">
import { computed } from "vue";

import { briefRows } from "../lib/offers/offerHeroText";
import AppIcon from "./AppIcon.vue";
import type { OfferHeroState } from "./OfferHero.vue";

// Le haut de la feuille de la fiche du téléphone (paquet du 17.12) : « Ce qui correspond » pour une note provisoire,
// puis « L’offre en bref », une ligne de 56 px par donnée connue, l’icône en couleur sans fond, le libellé en gris, la
// valeur à droite. Chargé à part avec la zone sombre (lib/offers/offerPhone.ts).
const props = defineProps<{
  matchLines: { mark: "ok" | "gap"; text: string }[];
  h: OfferHeroState;
}>();
const rows = computed(() => briefRows(props.h));
</script>

<template>
  <section
    v-if="matchLines.length"
    class="od-sheet-sec"
    aria-labelledby="od-match-title"
  >
    <h3 id="od-match-title">
      Ce qui correspond
    </h3>
    <ul
      class="od-rows od-match"
      data-test="match-lines"
    >
      <li
        v-for="line in matchLines"
        :key="line.mark + line.text"
        :class="line.mark"
      >
        <span><span class="visually-hidden">{{ line.mark === "ok" ? "Point fort : " : "Manque : " }}</span>{{ line.text }}</span>
        <AppIcon :name="line.mark === 'ok' ? 'tick' : 'alert-circle'" />
      </li>
    </ul>
  </section>
  <section
    v-if="rows.length"
    class="od-sheet-sec"
    aria-labelledby="od-brief-title"
  >
    <h3 id="od-brief-title">
      L’offre en bref
    </h3>
    <dl
      class="od-rows od-brief"
      data-test="offer-grid"
    >
      <div
        v-for="row in rows"
        :key="row.test"
        :class="`is-${row.test}`"
        :data-test="`grid-${row.test}`"
      >
        <AppIcon :name="row.icon" />
        <dt>{{ row.label }}</dt>
        <dd>{{ row.value }}</dd>
      </div>
    </dl>
  </section>
</template>

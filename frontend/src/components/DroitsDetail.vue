<script setup lang="ts">
import { computed } from "vue";

import { keyword, sourcePill, type Droits, type DroitsTopic } from "../lib/droits/droits";

// Un détail de « Tes droits » (planches DroitsVacances, DroitsFormation, DroitsGain, DroitsFrais, DroitsMaladie,
// DroitsOpposition, §72r et §72v) : le grand mot-clé et sa phrase, « Comment ça marche » en lignes, la pastille source
// datée. Les textes viennent de docs/droits ; un chiffre qui manque renvoie à Ta situation, jamais deviné.
const props = defineProps<{ topic: DroitsTopic; figures: Droits["figures"]; missing: string }>();
const big = computed(() => keyword(props.topic, props.figures));
</script>

<template>
  <div
    class="droits-detail"
    :data-test="`droits-detail-${topic.key}`"
  >
    <p
      v-if="big"
      class="droits-keyword"
      data-test="droits-keyword"
    >
      {{ big.word }}
    </p>
    <RouterLink
      v-else
      to="/compte/droits/situation"
      class="droits-keyword droits-missing"
      data-test="droits-keyword-missing"
    >
      {{ missing }}
    </RouterLink>
    <p class="droits-keyword-sub">
      {{ big ? big.sub : topic.keyword_sub }}
    </p>
    <h2 class="droits-h2">
      Comment ça marche
    </h2>
    <ul class="droits-card droits-lines">
      <li
        v-for="line in topic.lines"
        :key="line.title"
        class="droits-line"
      >
        <span class="droits-line-title">{{ line.title }}</span>
        <span class="droits-line-sub">{{ line.detail }}</span>
      </li>
    </ul>
    <p class="droits-pill-line">
      <span
        class="droits-pill"
        data-test="droits-detail-source"
      >{{ sourcePill(topic.source_label, topic.verified) }}</span>
    </p>
  </div>
</template>

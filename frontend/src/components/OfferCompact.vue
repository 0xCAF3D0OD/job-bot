<script setup lang="ts">
import { heroScoreLabel, heroTone } from "../lib/offers/offerHeroText";
import { displayTitle } from "../offerTitle";
import AppIcon from "./AppIcon.vue";
import IconButton from "./IconButton.vue";
import type { OfferHeroState } from "./OfferHero.vue";

// La barre compacte de la fiche du téléphone, une fois la zone sombre passée (planche OffreDefilee, 17.12) : retour,
// titre, note, garder, « ⋯ ». Chargée à part avec la zone sombre (lib/offers/offerPhone.ts).
defineProps<{ h: OfferHeroState }>();
</script>

<template>
  <div
    class="od-compact"
    data-test="offer-compact"
  >
    <IconButton
      icon="arrow-left"
      label="Retour aux candidatures"
      @click="h.close()"
    />
    <span class="od-compact-title">
      <b>{{ displayTitle(h.offer.title, h.offer) }}</b>
      <b
        v-if="h.scored"
        :class="['od-compact-note', `is-${heroTone(h)}`]"
        role="img"
        :aria-label="heroScoreLabel(h)"
      >{{ h.offer.score }}</b>
    </span>
    <button
      v-if="h.canSave"
      type="button"
      class="icon-button icon-only offer-save"
      :aria-pressed="h.saved"
      aria-label="Garder pour plus tard"
      data-label="Garder pour plus tard"
      @click="h.toggleSaved()"
    >
      <AppIcon name="bookmark" />
    </button>
    <IconButton
      icon="more"
      label="Plus d’actions sur l’offre"
      @click="h.openMore()"
    />
  </div>
</template>

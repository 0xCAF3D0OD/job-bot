<script setup lang="ts">
import type { SearchDetail } from "../api/client";
import { companyName } from "../lib/format/companyName";
import { frenchName, rateText, sourceLabel } from "../lib/format/format";
import { displayTitle } from "../offerTitle";
import AppIcon from "./AppIcon.vue";
import StatusPill from "./StatusPill.vue";
import { codeMessage } from "../lib/erreurs";

// Le détail d'une alerte reçue (objet, offres trouvées), sorti tel quel de l'ancien journal (JournalPanel) : il n'a pas
// de planche, son visuel ne change pas (Kevin, 02.12.2026, docs/decisions/2026-12-02-1630-alertes-recues.md, point 5).
// L'objet était une colonne du journal (« Alerte ») ; la planche n'a plus cette colonne : il passe en tête du détail.
defineProps<{ detail: SearchDetail }>();
</script>

<template>
  <p
    class="muted"
    data-test="detail-subject"
  >
    {{ detail.alert_label ?? detail.subject ?? "–" }}
  </p>
  <p
    v-if="detail.error"
    class="notice error"
  >
    {{ codeMessage(detail.error, {}, "Cet e-mail n’a pas pu être lu.") }}
  </p>
  <p
    v-if="detail.offers.length === 0"
    class="muted"
  >
    Aucune offre extraite de cet e-mail.
  </p>
  <ul
    v-else
    class="offer-list"
  >
    <li
      v-for="offer in detail.offers"
      :key="offer.id"
      data-test="detail-offer"
    >
      <strong>{{ displayTitle(offer.title, offer) }}</strong>
      <StatusPill
        v-if="offer.is_first"
        :dot="false"
        data-test="detail-offer-new"
      >
        Nouvelle
      </StatusPill>
      <span
        class="detail meta-line"
        data-test="detail-offer-meta"
      >
        <span v-if="companyName(offer.company)"><AppIcon name="building" /><span class="visually-hidden">Entreprise : </span>{{ companyName(offer.company) }}</span>
        <span v-if="offer.location"><AppIcon name="pin" /><span class="visually-hidden">Lieu : </span>{{ frenchName(offer.location) }}</span>
        <span v-if="rateText(offer.rate_min, offer.rate_max)"><AppIcon name="rate" /><span class="visually-hidden">Taux : </span>{{ rateText(offer.rate_min, offer.rate_max) }}</span>
      </span>
      <a
        v-for="link in offer.links"
        :key="link.source"
        :href="link.url"
        target="_blank"
        rel="noopener noreferrer"
        class="link"
      ><span class="with-icon">voir sur {{ sourceLabel[link.source] }}<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></span></a>
    </li>
  </ul>
</template>

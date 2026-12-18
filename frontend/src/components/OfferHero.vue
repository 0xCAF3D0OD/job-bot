<script lang="ts">
import type { Offer } from "../api/client";

// Ce que la zone sombre lit de la fiche (OfferDetail calcule tout ; ici, l'affichage seul).
export interface OfferHeroState {
  offer: Offer;
  statusLabel: string;
  pillTone: "ok" | "neutral";
  noText: boolean;
  matchTone: string;
  matchTitle: string;
  discarded: boolean;
  discardedLabel: string;
  provisional: boolean;
  gridCells: { test: string; label: string; value: string }[];
  scored: boolean;
  unrated: boolean;
  scoringNow: boolean;
  needsProfile: boolean;
  finalCause: string | null;
  matchSub: string;
  outsideNote?: string | null;
  retryable: boolean;
  retrying: boolean;
  expiredShown: boolean;
  expiredCard: { title: string; text: string } | null;
  partial: boolean;
  tooShort: boolean;
  redone: boolean;
  agencyBusy: boolean;
  scoreNowError: string;
  aside: boolean;
  backToTriage: boolean;
  postLink: { url: string; label: string } | null;
  aiNote: (text: string) => string;
  scoreNow: () => void;
  retryScore: () => void;
  correctAgency: (agency: boolean) => void;
  openCompat: () => void;
  openCompletion: () => void;
  changed: (reread: boolean) => void;
  backToSort: () => void;
  canSave: boolean;
  saved: boolean;
  toggleSaved: () => void;
  close: () => void;
  openMore: () => void;
  setGone: (gone: boolean) => void;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { companyName } from "../lib/format/companyName";
import { cityOnly } from "../lib/format/format";
import { isBlankLogo } from "../logoImage";
import { heroScoreLabel, heroStatus, heroTone } from "../lib/offers/offerHeroText";
import { displayTitle } from "../offerTitle";
import AgencyNote from "./AgencyNote.vue";
import AppIcon from "./AppIcon.vue";
import BusyButton from "./BusyButton.vue";
import CompanyLogo from "./CompanyLogo.vue";
import HoverNote from "./HoverNote.vue";
import OfferTextNotice from "./OfferTextNotice.vue";
import StatusPill from "./StatusPill.vue";

// La zone sombre de la fiche du téléphone (paquet du 17.12, fiche-offre-telephone) : l'entreprise, le titre, l'état et
// la note en grand, la carte d'état et ses actions. Chargée à part de Candidatures (poids), préchargée dès l'affichage
// de la page sur téléphone. Les styles restent dans OfferDetail.vue, chargés avec la page.
const props = defineProps<{ h: OfferHeroState }>();

// La barre compacte de la fiche paraît quand la zone sombre sort de l'écran, sous la barre du haut (56 px).
const root = ref<HTMLElement | null>(null);
let watcher: IntersectionObserver | null = null;
onMounted(() => {
  if (!root.value || typeof IntersectionObserver === "undefined") return;
  watcher = new IntersectionObserver(([entry]) => props.h.setGone(!entry!.isIntersecting), { rootMargin: "-56px 0px 0px 0px" });
  watcher.observe(root.value);
});

// Le logo sur sa tuile blanche et la teinte de la zone (paquet fiche-logo-teinte du 18.12). La teinte vient du
// serveur (offer.hero_tint, calculée une fois par entreprise) ; elle n'est posée qu'une fois le logo affiché, en fondu
// de 200 ms (--t-fast, coupé si le téléphone demande moins d'animations). Logo absent, vide ou en erreur : la tuile
// d'initiales et la zone noire.
const logo = ref<"wait" | "ok" | "wide" | "none">("wait");
const name = computed(() => companyName(props.h.offer.company) ?? props.h.offer.title);
const shown = computed(() => props.h.offer.has_logo && logo.value !== "none");
function panel(): HTMLElement | null {
  return root.value?.closest<HTMLElement>(".offer-blocks") ?? null;
}
function paint(on: boolean) {
  const el = panel();
  const tint = props.h.offer.hero_tint;
  if (!el) return;
  el.classList.toggle("is-tinted", on && Boolean(tint));
  el.style.setProperty("--tint-l", on && tint ? tint.light : null);
  el.style.setProperty("--tint-d", on && tint ? tint.dark : null);
}
function loaded(event: Event) {
  const img = event.target as HTMLImageElement;
  if (isBlankLogo(img)) {
    logo.value = "none";
    return;
  }
  logo.value = img.naturalWidth > 2 * img.naturalHeight ? "wide" : "ok";
  paint(true);
}
watch(
  () => props.h.offer.id,
  () => {
    logo.value = "wait";
    paint(false);
  },
);
onBeforeUnmount(() => {
  watcher?.disconnect();
  props.h.setGone(false);
  paint(false);
});
</script>

<template>
  <div
    ref="root"
    class="od-hero-body grille-info"
    data-test="section-offer"
  >
    <p
      class="od-hero-company"
      data-test="detail-meta"
    >
      <span
        v-if="shown"
        role="img"
        :aria-label="logo === 'wait' ? 'Logo en chargement' : `Logo de ${name}`"
        :class="['od-logo', { wide: logo === 'wide' }]"
        data-test="hero-logo"
      >
        <img
          :key="h.offer.id"
          :src="`/api/offers/${h.offer.id}/logo`"
          alt=""
          :hidden="logo === 'wait'"
          @load="loaded"
          @error="logo = 'none'"
        ><span
          v-if="logo === 'wait'"
          class="od-logo-wait"
        />
      </span>
      <CompanyLogo
        v-else
        :offer="h.offer"
        pair
      />
      <span><span class="visually-hidden">Entreprise : </span>{{ companyName(h.offer.company) ?? "Entreprise non indiquée"
      }} · <span class="visually-hidden">Lieu : </span>{{ cityOnly(h.offer.location) || "Lieu non précisé" }}</span>
    </p>
    <h2
      tabindex="-1"
      class="od-hero-title"
      data-test="offer-detail-title"
    >
      {{ displayTitle(h.offer.title, h.offer) }}
    </h2>
    <div
      v-if="h.offer.status === 'applied' && h.statusLabel"
      class="status-line"
    >
      <StatusPill
        :tone="h.pillTone"
        data-test="status-pill"
      >
        {{ h.statusLabel }}
      </StatusPill>
      <RouterLink
        to="/candidatures/suivi"
        class="link"
      >
        Voir le suivi
      </RouterLink>
    </div>
    <div
      v-if="!h.noText"
      class="od-hero-score"
      data-test="section-for-you"
    >
      <div>
        <span
          :class="['od-hero-status', `is-${h.matchTone}`]"
          data-test="match-title"
        >{{ heroStatus(h) }}</span>
        <span
          role="img"
          :aria-label="heroScoreLabel(h)"
          :class="['od-hero-note', `is-${heroTone(h)}`]"
          data-test="hero-score"
        ><b>{{ h.scored ? h.offer.score : "?" }}</b><span v-if="h.scored">sur 100</span></span>
      </div>
      <button
        v-if="h.scored"
        type="button"
        class="od-hero-action"
        aria-haspopup="dialog"
        data-test="compat-open"
        @click="h.openCompat()"
      >
        Compatibilité<AppIcon name="chevron" />
      </button>
      <BusyButton
        v-else-if="h.unrated"
        class="od-hero-action"
        :busy="h.scoringNow"
        busy-label="Notation en cours"
        data-test="score-now"
        @click="h.scoreNow"
      >
        <HoverNote :text="h.scoringNow ? '' : h.aiNote('Environ 0,01 $.')">
          Noter maintenant
        </HoverNote>
        <AppIcon name="chevron" />
      </BusyButton>
    </div>
    <!-- Ce que les planches ne dessinent pas et que main fait (gardé, CLAUDE.md §2) : la phrase d'une note impossible ou
         d’un profil vide, « Réessayer », « Compléter mon profil », la note venue d’ailleurs. -->
    <p
      v-if="h.needsProfile || h.finalCause"
      class="od-hero-sub"
      data-test="match-sub"
    >
      {{ h.matchSub }}
    </p>
    <p
      v-if="h.outsideNote"
      class="od-hero-sub"
      role="status"
      aria-live="polite"
      data-test="outside-note"
    >
      {{ h.outsideNote }}
    </p>
    <button
      v-if="h.retryable"
      type="button"
      class="od-hero-link"
      :disabled="h.retrying"
      data-test="retry-score"
      @click="h.retryScore"
    >
      Réessayer
    </button>
    <button
      v-if="h.needsProfile"
      type="button"
      class="od-hero-link"
      aria-haspopup="dialog"
      data-test="match-profile-link"
      @click="h.openCompletion()"
    >
      Compléter mon profil<AppIcon name="chevron" />
    </button>
    <!-- La carte d'état : orange pleine pour ce qui change ce qu'on peut faire (offre expirée, annonce illisible),
         --surface-muted pour une information (agence, lecture en cours, pas de note). -->
    <section
      v-if="h.expiredShown && h.expiredCard"
      class="od-state is-strong"
      role="status"
      data-test="expired"
    >
      <b>Offre expirée</b>
      <span>{{ h.expiredCard.text }}</span>
    </section>
    <OfferTextNotice
      v-if="h.partial || h.tooShort"
      :offer="h.offer"
      :short="h.tooShort"
      @changed="h.changed(true)"
      @refresh="h.changed(false)"
    />
    <p
      v-else-if="h.redone"
      class="od-state"
      role="status"
      data-test="redone"
    >
      <AppIcon name="done" /><span>Note refaite sur l’annonce complète.</span>
    </p>
    <AgencyNote
      v-if="h.offer.agency"
      :kind="h.offer.agency"
      :company="h.offer.company"
      :duplicate="h.offer.agency_duplicate"
      :busy="h.agencyBusy"
      @correct="h.correctAgency(false)"
    />
    <div
      v-if="h.unrated && !h.partial"
      class="od-state"
      role="status"
      data-test="score-now-block"
    >
      <b>Environ 10 secondes</b><span>La note compte dans ta formule.</span>
    </div>
    <p
      v-if="h.scoreNowError"
      class="field-error od-hero-sub"
      role="alert"
      data-test="score-now-error"
    >
      {{ h.scoreNowError }}
    </p>
    <div
      v-if="h.aside"
      class="od-state"
      role="status"
    >
      <b>Pas de note</b><span>jobA1 ne note pas les offres écartées.</span>
    </div>
    <div
      v-if="h.aside || h.backToTriage"
      class="od-hero-acts"
    >
      <button
        type="button"
        data-test="back-to-triage"
        @click="h.backToSort()"
      >
        Remettre dans le tri
      </button>
      <a
        v-if="h.postLink"
        :href="h.postLink.url"
        target="_blank"
        rel="noopener noreferrer"
      >Voir l’annonce<span class="visually-hidden"> (nouvel onglet)</span></a>
    </div>
  </div>
</template>

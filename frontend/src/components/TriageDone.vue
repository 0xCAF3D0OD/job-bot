<script setup lang="ts">
import { computed, ref } from "vue";

import type { Offer } from "../api/client";
import { usePhone } from "../composables/usePhone";
import { companyPlace, plural } from "../lib/format/format";
import { displayTitle } from "../offerTitle";
import AppIcon from "./AppIcon.vue";
import CompanyLogo from "./CompanyLogo.vue";
import MomentScreen from "./MomentScreen.vue";

// La fin du tri (lot du 11 novembre au soir, PR 45 ; maquettes FinDuTri et FinDuTriOrdinateur), sur le modèle de
// « C’est fait ! » et « Candidature envoyée » : l'illustration, « C’est trié ! », le compte des offres gardées et
// écartées, puis une ligne par offre gardée avec « Préparer ». Sans offre gardée (FinDuTriAucune, paquet du 13
// novembre) : pas de carte, la pastille « Prochaines offres demain matin » (planches FinDuTriAucune et
// FinDuTriAucuneOrdinateur du 18.11), un seul bouton plein.
const props = defineProps<{ kept: Offer[]; dismissed: number }>();
const { phone } = usePhone();

const line = computed(() => {
  const parts = [plural(props.kept.length, "offre gardée", "offres gardées")];
  if (props.dismissed) parts.push(plural(props.dismissed, "écartée", "écartées"));
  return `${parts.join(", ")}.`;
});
const prepare = (offer: Offer) => ({ name: "preparation", params: { id: offer.id } });

// Le focus arrive ici quand la dernière offre est triée.
const root = ref<HTMLElement | null>(null);
defineExpose({ focus: () => root.value?.focus() });
</script>

<template>
  <div
    ref="root"
    class="tri-done"
    tabindex="-1"
    data-test="triage-done"
  >
    <MomentScreen
      image="/tri/fin-du-tri.webp"
      title="C’est"
      hand="trié !"
      hand-phone
    >
      <p
        v-if="kept.length"
        data-test="triage-summary"
      >
        {{ line }}
      </p>
      <span
        v-else
        class="empty-state-pill tri-done-pill"
        data-test="triage-next"
      ><AppIcon name="clock" />Prochaines offres demain matin</span>
      <ul
        v-if="kept.length"
        class="tri-done-list"
        data-test="triage-kept"
      >
        <li
          v-for="offer in kept"
          :key="offer.id"
        >
          <CompanyLogo
            :offer="offer"
            pair
            class="tri-done-logo"
          />
          <span class="tri-done-names">
            <b>{{ displayTitle(offer.title, offer) }}</b>
            <span>{{ companyPlace(offer.company || "Entreprise non indiquée", offer.location) }}</span>
          </span>
          <RouterLink
            :to="prepare(offer)"
            class="tri-done-prepare"
            :aria-label="`Préparer : ${displayTitle(offer.title, offer)}`"
          >
            Préparer
          </RouterLink>
        </li>
      </ul>
      <template #actions>
        <RouterLink
          v-if="kept.length"
          :to="prepare(kept[0]!)"
          class="button-link primary-link tri-done-main"
          data-test="triage-prepare-first"
        >
          {{ phone ? "Préparer la première candidature" : "Préparer la première" }}
        </RouterLink>
        <RouterLink
          :to="{ name: 'today' }"
          :class="['tri-done-home', { 'tri-done-home-alone': !kept.length }]"
          data-test="triage-home"
        >
          Retour à l’accueil
        </RouterLink>
      </template>
    </MomentScreen>
  </div>
</template>

<style scoped>
.tri-done { --td-logo: 44px; --td-row: 68px; --td-card: 480px; --td-16: 1rem; --td-21: 1.3125rem; --td-14: 0.875rem; --td-15: 0.9375rem; --td-17: 1.0625rem; --td-48: 48px; outline: none; }
/* Sur ordinateur, la fin du tri reste dans la page, sous l'en-tête (maquette FinDuTriOrdinateur) : la règle
   globale « .sent-screen » (écran poussé du téléphone) ne s'applique pas. */
@media (min-width: 821px) { .tri-done :deep(.sent-screen) { position: static; overflow: visible; background: none; } }
@media (min-width: 1024px) { .tri-done :deep(.sent-screen-actions) { gap: var(--space-3); } }
/* Planche FinDuTriOrdinateur : l'ensemble est centré dans la hauteur qui reste sous l'en-tête (24 px en haut, 48 px
   en bas), pas collé en haut de la page. */
@media (min-width: 1024px) { .tri-done :deep(.sent-screen) { min-height: calc(100dvh - var(--header-h)); justify-content: center; padding-bottom: var(--space-12); } }
.tri-done-list { width: 100%; box-sizing: border-box; margin: var(--space-2) 0 0; padding: 0; list-style: none; border: 1px solid var(--line); border-radius: var(--radius-card); background: var(--surface); text-align: left; }
.tri-done-list li { display: flex; align-items: center; gap: var(--space-3); min-height: var(--td-row); padding: 0 var(--space-2) 0 var(--space-4); }
.tri-done-list li + li { border-top: 1px solid var(--tri-rule); }
.tri-done-logo { flex: none; width: var(--td-logo); height: var(--td-logo); }
.tri-done-names { flex: 1; min-width: 0; display: grid; }
/* Planche FinDuTriAucune : la pastille à 4 px sous « C’est trié ! ». */
.tri-done-pill { margin-top: var(--space-1); }
/* Une ligne par offre, coupée par « … » (décision « score sobre » du 1.12, point 6 ; planche FinDuTri). */
.tri-done-names b, .tri-done-names span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.tri-done-names b { font-size: var(--td-16); line-height: var(--td-21); font-weight: var(--weight-bold); color: var(--text); }
.tri-done-names span { font-size: var(--td-14); color: var(--text-secondary); }
.tri-done-prepare { display: flex; align-items: center; min-height: var(--target-min); padding: 0 var(--space-2); font-size: var(--td-15); font-weight: var(--weight-bold); color: var(--primary-text); text-decoration: none; }
.tri-done-main { justify-content: center; width: 100%; box-sizing: border-box; min-height: var(--btn-primary); border-radius: var(--radius-pill); font-size: var(--td-17); font-weight: var(--weight-bold); }
.tri-done-home { display: flex; align-items: center; justify-content: center; min-height: var(--td-48); font-size: var(--td-16); font-weight: var(--weight-bold); color: var(--primary-text); text-decoration: none; }
/* Sans offre gardée : « Retour à l’accueil » est le seul bouton, plein (54 px sur téléphone, 44 px sur ordinateur). */
.tri-done-home.tri-done-home-alone { width: 100%; box-sizing: border-box; min-height: var(--btn-primary); border-radius: var(--radius-pill); background: var(--action); color: var(--on-action); font-size: var(--td-17); }
@media (min-width: 1024px) {
  .tri-done-list { width: var(--td-card); margin-top: var(--space-5); }
  .tri-done-main { order: 2; width: auto; min-height: var(--target-min); padding: 0 var(--space-5); font-size: var(--td-15); }
  .tri-done-home { order: 1; min-height: var(--target-min); padding: 0 var(--space-4); border: 1.5px solid var(--tri-outline); border-radius: var(--radius-pill); background: var(--surface); color: var(--text); font-size: var(--td-15); font-weight: var(--weight-semibold); }
  .tri-done-home.tri-done-home-alone { width: auto; min-height: var(--target-min); padding: 0 var(--space-5); border: 0; background: var(--action); color: var(--on-action); font-weight: var(--weight-bold); }
}
</style>

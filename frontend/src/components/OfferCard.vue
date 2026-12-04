<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute } from "vue-router";

import type { Offer } from "../api/client";
import { dateInList, sentDay } from "../dates";
import { rateText, remoteText } from "../format";
import ListCard from "./ListCard.vue";
import ScoreTile from "./ScoreTile.vue";
import { usePlan } from "../composables/usePlan";
import { useProfileEmpty } from "../composables/useProfileEmpty";
import { usePhone } from "../composables/usePhone";
import { displayTitle } from "../offerTitle";

// Une offre dans À traiter (maquettes CandidaturesOrdinateur et Candidatures, 7.11.2026) : la carte de liste
// commune, avec l'anneau et son mot à droite. Ce qui demande attention (écartée, à vérifier, retirée) et la note
// provisoire deviennent des puces ; rien d'autre n'entre dans la carte (ni « Préparer », ni « ⋯ », ni ligne
// « Il te manque » : la fiche les a). La date n'y est que hors du tri « Par date », où le titre du jour la donne.
// `outside` (Kevin, 16.11) : l'offre renotée gardée en tête alors que sa note sort des filtres.
// `checked` (§72q, Kevin le 19.11) : en mode sélection, la carte est une case à cocher ; null hors de ce mode.
const props = withDefaults(defineProps<{ offer: Offer; selected: boolean; showDate?: boolean; outside?: boolean; checked?: boolean | null }>(), {
  showDate: false,
  outside: false,
  checked: null,
});
defineEmits<{ select: [] }>();
const { phone } = usePhone();
const route = useRoute();
const { empty: profileEmpty } = useProfileEmpty();
const unscored = computed(() => props.offer.score === null || props.offer.score === undefined);
// A2 (Kevin, 16.11) : écartée sans note, ni anneau ni « Pas encore notée », la pastille neutre « Écartée » ; note
// impossible (trois échecs, ou annonce sans texte), le carré « ? » en pointillés, nommé « Pas de note » (sans pastille, 03.12).
// Une offre ajoutée à la main est notée même écartée (Kevin, 15.11) : elle garde le cercle d'attente.
const setAside = computed(
  () => unscored.value && !props.offer.added_by_you && (props.offer.status === "filtered_out" || props.offer.status === "ignored"),
);
const noScore = computed(() => unscored.value && !setAside.value && !!props.offer.score_final);
const unratedLabel = computed(() => (noScore.value ? "Pas de note" : "Pas encore notée"));

// Le lien de la carte : la sous-page sur téléphone, ?offre= à côté de la liste sur ordinateur (filtres gardés).
const to = computed(() =>
  phone.value
    ? { path: `${route.path.replace(/\/\d+$/, "")}/${props.offer.id}`, query: route.query }
    : { path: route.path, query: { ...route.query, offre: String(props.offer.id) } },
);

// Une pastille dit une information, jamais qu'elle manque (§11 du 15 novembre, téléphone et ordinateur) : une valeur
// absente ou inconnue ne donne pas de pastille ; l'information reste dans « L'offre en bref » de la fiche.
const UNKNOWN = /^(non (précisée?|indiquée?|renseignée?|communiquée?)|inconnue?|n\/a|-)$/i;
function known(value: string | null | undefined): string | null {
  const text = value?.trim();
  return text && !UNKNOWN.test(text) ? text : null;
}
type Chip = { text: string; tone?: "peach" | "blue" | "warn" | "kept" | "agency" | "expired"; title?: string };
const chips = computed<Chip[]>(() => {
  const o = props.offer;
  const out: Chip[] = [];
  // Pastille neutre, en tête (Kevin, 16.11).
  if (props.outside) out.push({ text: "Hors de tes filtres" });
  // Section 35 du 16.11 (CandidaturesOrdinateurAgence, OffreAgence) : « Agence » en premier dans la rangée. Le doute
  // « Employeur caché : annonce d'agence » qu'elle dit déjà ne donne plus, seul, la pastille « À vérifier ».
  const agency = !!o.agency;
  if (agency) out.push({ text: "Agence", tone: "agency", title: "Agence de placement : elle recrute pour un client dont le nom n’est pas donné." });
  const doubts = agency ? o.doubts?.filter((d) => d.kind !== "hidden_employer") : o.doubts;
  // Sans profil, « Profil à compléter » dit pourquoi l'offre n'est pas notée.
  // Une offre écartée pendant la visite reste à sa place avec cette pastille (K5, Kevin le 17.11).
  if (setAside.value || o.status === "ignored") out.push({ text: "Écartée" });
  // Ni « Pas encore notée » ni « Pas de note » en pastille : le carré « ? » le dit déjà (score sobre, Kevin le
  // 01.12 ; « Pas de note » retirée par Kevin le 03.12, doublon). Le carré garde son nom pour le lecteur d'écran.
  // « Gardée » (décision de Kevin du 11 novembre : le libellé de l'état `later`, partout), en tête, avec le
  // marque-page orange (planche CandidaturesOrdinateurB du 13.11).
  if (o.status === "later") out.push({ text: "Gardée", tone: "kept" });
  // Doublon probable (décision de Kevin du 16.11) : même titre chez la même entreprise qu'une candidature envoyée
  // depuis une autre fiche. L'offre reste visible, la pastille neutre le dit ; c'est toi qui décides.
  if (o.applied_before) out.push({ text: `Déjà postulé ${sentDay(o.applied_before)}` });
  if (o.filter_reasons?.length) out.push({ text: o.filter_reasons[0]!, tone: "warn" });
  else if (doubts?.length)
    // « À vérifier » en neutre (Kevin, 01.12 au soir) ; « Arnaque possible » garde l'orange de l'avertissement.
    out.push(doubts.some((d) => d.kind === "scam") ? { text: "Arnaque possible", tone: "warn", title: doubts.map((d) => d.text).join(" ") } : { text: "À vérifier", title: doubts.map((d) => d.text).join(" ") });
  // En mode sélection, la pastille orange « Offre expirée » de la planche CandidaturesSelection (§72q) ; hors de ce
  // mode, « Retirée » ne change pas.
  else if (o.expired_at && o.status !== "applied") out.push(props.checked === null ? { text: "Retirée", tone: "warn" } : { text: "Offre expirée", tone: "expired" });
  // Sans profil, aucune offre n'est notée : la puce le dit, au lieu d'un « Pas encore notée » sans fin.
  if (profileEmpty.value && unscored.value && !setAside.value && !noScore.value && !out.length) out.push({ text: "Profil à compléter", tone: "warn", title: "Ajoute ton dernier poste dans Profil pour que jobA1 note les offres." });
  if (!o.description && !o.spontaneous && o.score !== null && o.score !== undefined) out.push({ text: "Provisoire", tone: "peach" });
  const rate = rateText(o.rate_min, o.rate_max);
  if (rate) out.push({ text: rate });
  const contract = known(o.employment_type);
  if (contract) out.push({ text: contract });
  const remote = remoteText(o, phone.value);
  if (remote) out.push({ text: remote });
  if (o.spontaneous) out.push({ text: "Spontanée", tone: "blue" });
  else if (o.added_by_you) out.push({ text: "Ajoutée par toi", tone: "blue" });
  if (props.showDate) out.push({ text: `Reçue ${dateInList(o.first_seen_at)}` });
  return out;
});

// La limite de la formule (docs/125) explique une offre sans note.
const { reached } = usePlan();

// Téléphone (Kevin, 15.11 ; planche Candidatures) : les puces qui ne tiennent pas sur la ligne passent dans « +N »,
// jamais coupées. Mesuré après rendu, et de nouveau quand la carte change de largeur.
const card = ref<{ $el: HTMLElement } | null>(null);
const fits = ref(99);
async function fit(): Promise<void> {
  fits.value = 99;
  if (!phone.value) return;
  await nextTick();
  const box = card.value?.$el.querySelector(".list-card-chips");
  const edge = box?.getBoundingClientRect().right ?? 0;
  while (box && fits.value > 1 && [...box.children].some((c) => c.getBoundingClientRect().right > edge + 0.5)) {
    fits.value = Math.min(fits.value, chips.value.length) - 1;
    await nextTick();
  }
}
let watcher: ResizeObserver | undefined;
onMounted(() => {
  void fit();
  if (typeof ResizeObserver !== "undefined" && card.value) (watcher = new ResizeObserver(() => void fit())).observe(card.value.$el);
});
onUnmounted(() => watcher?.disconnect());
watch([chips, phone], () => void fit());
</script>

<template>
  <ListCard
    ref="card"
    :title="displayTitle(offer.title, offer)"
    :company="offer.company ?? 'Entreprise non indiquée'"
    :location="offer.location"
    :logo="offer.has_logo ? `/api/offers/${offer.id}/logo` : null"
    :to="to"
    :selected="selected"
    :checked="checked"
    :class="['list-card-offer', { expired: offer.expired_at && offer.status !== 'applied' }]"
    data-test="offer"
    @select="$emit('select')"
  >
    <template #chips>
      <span
        v-for="chip in chips.slice(0, fits)"
        :key="chip.text"
        :class="chip.tone"
        :title="chip.title"
        data-test="offer-chip"
      ><svg
        v-if="chip.tone === 'kept'"
        class="chip-mark"
        width="9"
        height="12"
        viewBox="0 0 12 15"
        aria-hidden="true"
        focusable="false"
      ><path
        d="M1 1.5A1.5 1.5 0 0 1 2.5 0h7A1.5 1.5 0 0 1 11 1.5V15L6 11.5 1 15z"
        fill="#F2853A"
      /></svg><svg
        v-if="chip.tone === 'agency'"
        class="chip-mark"
        :width="phone ? 12 : 14"
        :height="phone ? 12 : 14"
        :stroke-width="phone ? 2.6 : 2.4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      ><path d="M7 7h11l-3-3M17 17H6l3 3" /></svg>{{ chip.text }}</span>
      <span
        v-if="fits < chips.length"
        class="more"
        data-test="offer-chip"
      >+{{ chips.length - fits }}</span>
    </template>
    <template #end>
      <!-- Score sobre (Kevin, 01.12) : le carré de la note, ou le carré « ? » en pointillés sans note. -->
      <ScoreTile
        v-if="!setAside"
        :score="unscored ? null : (offer.score ?? null)"
        :unrated-label="unratedLabel"
        :pending="noScore ? 'Pas de note' : profileEmpty || offer.summary_role ? 'Pas de note : ton profil est vide' : reached('score') ? 'Pas encore notée : les offres notées du mois sont utilisées' : 'Pas encore notée, à noter'"
        :stale="offer.score_stale"
        :provisional="!offer.description && !offer.spontaneous && !unscored"
      />
    </template>
  </ListCard>
</template>

<style>
/* Score sobre (décision de Kevin du 01.12.2026, docs/decisions/2026-12-01-1515-score-sobre.md) : le carré de la note de
   la taille de l'ancien anneau (48 px, 40 px sur ordinateur), seule couleur de la carte ; les pastilles neutres, seule
   leur icône garde sa couleur ; le logo sans cadre ni fond, les initiales en gris 17 px. */
.list-card-offer { --tile: 3rem; }
.list-card-offer .list-card-end:has(.score-tile) { align-self: start; width: auto; }
.list-card.expired:not(.list-card-check) { opacity: 0.6; }
.list-card-offer > .list-card-chips > * { --chip-r8: 8px; border-radius: var(--chip-r8); }
.list-card-offer > .list-card-chips > :not(.warn, .expired) { background: var(--chip-soft); color: var(--text-lead); font-weight: var(--weight-semibold); }
/* « Offre expirée » en mode sélection (§72q) : l'orange de la pastille de la fiche (décision du 18.11, orange partout). */
.list-card-chips > .expired { background: var(--orange-soft); color: var(--orange-text); font-weight: var(--weight-bold); }
.chip-mark { flex: none; }
.list-card-offer > .list-card-chips > .agency .chip-mark { color: var(--agency-text); }
.list-card-offer .list-card-logo { --logo-slot: 36px; --logo-img: 28px; --initials: 17px; width: var(--logo-slot); border: 0; border-radius: 0; background: none; }
.list-card-offer .list-card-logo:not(.image) { background: none; border: 0; color: var(--text-secondary); font-size: var(--initials); font-weight: var(--weight-heavy); }
.list-card-offer .list-card-logo.image img { width: var(--logo-img); height: var(--logo-img); }
@media (min-width: 1024px) {
  .list-card-offer { --tile: 2.5rem; }
}
/* Téléphone (planche Candidatures du 01.12) : 20 px de marge, trait de 1 px #ECE9E1 (#38322B en sombre), coins de 20 px,
   ombre très légère en clair ; le carré en haut à droite ; les pastilles sur toute la largeur dessous, à 8 px, 6 px
   entre elles. */
@media (max-width: 820px) {
  .list-card.list-card-offer {
 --offer-19: 19px; --offer-18: 18px; --offer-2: 2px; --offer-3: 3px; --offer-r: 20px;
    grid-template-areas: "logo text end" "chips chips chips"; row-gap: var(--space-2); height: auto;
    padding: var(--offer-19); border: 1px solid var(--list-card-line); border-radius: var(--offer-r); box-shadow: var(--list-card-shadow);
  }
  .list-card.list-card-offer[aria-current="true"] { padding: var(--offer-18); }
  .list-card-offer .list-card-text { align-self: center; gap: var(--offer-2); }
  .list-card-offer .list-card-end:has(.score-tile) { justify-self: end; align-items: flex-end; }
  .list-card-offer > .list-card-chips { margin-top: 0; }
  .list-card-offer > .list-card-chips > * { display: inline-flex; align-items: center; gap: var(--space-1); padding: var(--offer-3) var(--space-2); line-height: normal; }
  .list-card-offer > .list-card-chips > .more { font-weight: var(--weight-semibold); }
}
/* « +N » : sans la marge de 20 px de la classe globale .more, qui étirait la rangée et toutes ses pastilles à 40 px. */
.list-card-offer > .list-card-chips > .more { margin-top: 0; }
</style>

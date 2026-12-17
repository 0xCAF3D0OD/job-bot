<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";

import type { Offer } from "../api/client";
import { dateInList, sentDay } from "../lib/dates/dates";
import { companyPlace, rateText, remoteText } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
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
type Chip = { text: string; tone?: "blue" | "warn" | "expired"; title?: string };
// Cartes de liste (Kevin, 9.12) : « Gardée » est le signet après le titre, « Agence » se met devant le nom de l'agence
// dans la deuxième ligne (« Agence Adecco · Lieu », 11.12), « Provisoire » est le contour du carré de la note ; plus aucune de ces trois
// pastilles, ni « Ajoutée par toi ».
const kept = computed(() => props.offer.status === "later");
const agency = computed(() => !!props.offer.agency);
const chips = computed<Chip[]>(() => {
  const o = props.offer;
  const out: Chip[] = [];
  // Pastille neutre, en tête (Kevin, 16.11).
  if (props.outside) out.push({ text: "Hors de tes filtres" });
  // Le doute « Employeur caché : annonce d'agence », que la ligne « Agence … · Lieu » dit déjà, ne donne pas, seul, la
  // pastille « À vérifier » (section 35 du 16.11).
  const doubts = agency.value ? o.doubts?.filter((d) => d.kind !== "hidden_employer") : o.doubts;
  // Sans profil, « Profil à compléter » dit pourquoi l'offre n'est pas notée.
  // Une offre écartée pendant la visite reste à sa place avec cette pastille (K5, Kevin le 17.11).
  if (setAside.value || o.status === "ignored") out.push({ text: "Écartée" });
  // Ni « Pas encore notée » ni « Pas de note » en pastille : le carré « ? » le dit déjà (score sobre, Kevin le
  // 01.12 ; « Pas de note » retirée par Kevin le 03.12, doublon). Le carré garde son nom pour le lecteur d'écran.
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
  const rate = rateText(o.rate_min, o.rate_max);
  if (rate) out.push({ text: rate });
  const contract = known(o.employment_type);
  if (contract) out.push({ text: contract });
  const remote = remoteText(o, phone.value);
  if (remote) out.push({ text: remote });
  if (o.spontaneous) out.push({ text: "Spontanée", tone: "blue" });
  if (props.showDate) out.push({ text: `Reçue ${dateInList(o.first_seen_at)}` });
  return out;
});

// Cartes fines du téléphone (Kevin, 14.12, 13 h 14, point 5) : 72 px, pas de 3e ligne. Un seul avertissement, le plus
// grave, prend la place du lieu : Arnaque possible, Retirée, Déjà postulé, Écartée, À vérifier, Hors de tes filtres ;
// puis, hors de sa liste, la raison d'un filtre, « Profil à compléter » et « Spontanée ». « Arnaque possible » et
// « Retirée » en --warning avec l'icône, les autres neutres. Taux, contrat, télétravail et date restent dans la fiche.
const notice = computed<{ text: string; warn?: boolean } | null>(() => {
  if (!phone.value) return null;
  const o = props.offer;
  const doubts = agency.value ? o.doubts?.filter((d) => d.kind !== "hidden_employer") : o.doubts;
  const expired = !!o.expired_at && o.status !== "applied";
  const order: ({ text: string; warn?: boolean } | false)[] = [
    !!doubts?.some((d) => d.kind === "scam") && { text: "Arnaque possible", warn: true },
    expired && { text: props.checked === null ? "Retirée" : "Offre expirée", warn: true },
    !!o.applied_before && { text: "Déjà postulé" },
    (setAside.value || o.status === "ignored") && { text: "Écartée" },
    !!doubts?.length && { text: "À vérifier" },
    props.outside && { text: "Hors de tes filtres" },
    !!o.filter_reasons?.length && { text: o.filter_reasons[0]! },
    profileEmpty.value && unscored.value && !setAside.value && !noScore.value && { text: "Profil à compléter" },
    !!o.spontaneous && { text: "Spontanée" },
  ];
  return order.find((n) => n) || null;
});
// Avec un avertissement : l'entreprise seule (« Agence » devant, comme ListCard), le lieu dit au lecteur d'écran.
const who = computed(() => {
  const name = companyPlace(props.offer.company, null);
  if (!agency.value) return name;
  if (!name) return "Agence";
  return name.toLocaleLowerCase("fr-CH").startsWith("agence") ? name : `Agence ${name}`;
});
const hiddenPlace = computed(() => companyPlace(null, props.offer.location, true));

// La limite de la formule (docs/125) explique une offre sans note.
const { reached } = usePlan();

</script>

<template>
  <ListCard
    :title="displayTitle(offer.title, offer)"
    :company="offer.company ?? (agency ? null : 'Entreprise non indiquée')"
    :location="offer.location"
    :lead="agency ? 'Agence' : null"
    :logo="offer.has_logo ? `/api/offers/${offer.id}/logo` : null"
    :to="to"
    :selected="selected"
    :checked="checked"
    :class="['list-card-offer', { expired: offer.expired_at && offer.status !== 'applied' }]"
    data-test="offer"
    @select="$emit('select')"
  >
    <template
      v-if="kept"
      #mark
    >
      <svg
        class="list-card-signet"
        width="11"
        height="14"
        viewBox="0 0 12 15"
        role="img"
        aria-label="Gardée"
        data-test="offer-kept"
      ><path
        d="M1 1.5A1.5 1.5 0 0 1 2.5 0h7A1.5 1.5 0 0 1 11 1.5V15L6 11.5 1 15z"
        fill="currentColor"
      /></svg>
    </template>
    <template
      v-if="notice"
      #sub
    >
      <span
        class="list-card-sub list-card-notice-line"
        data-test="list-card-notice-line"
      ><span
        v-if="who"
        class="list-card-who"
      >{{ who }}</span><span
        v-if="who"
        class="list-card-dot"
      > · </span><span
        :class="['list-card-notice', { warn: notice.warn }]"
        data-test="list-card-notice"
      ><AppIcon
        v-if="notice.warn"
        name="alert-circle"
      />{{ notice.text }}</span><span
        v-if="hiddenPlace"
        class="visually-hidden"
      >, {{ hiddenPlace }}</span></span>
    </template>
    <template
      v-if="!phone"
      #chips
    >
      <span
        v-for="chip in chips"
        :key="chip.text"
        :class="chip.tone"
        :title="chip.title"
        data-test="offer-chip"
      >{{ chip.text }}</span>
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
/* Signet « Gardée » (Kevin, 9.12) : 11 × 14 px juste après le titre, icône de couleur --icon-peach (contraste mesuré
   le 9.12 : 3,92:1 au plus bas, sur la carte choisie). */
.list-card-signet { flex: none; color: var(--icon-peach); }
/* « Provisoire » (Kevin, 9.12) : le carré de la note à contour de 2 px, sans fond, de la couleur du chiffre. */
.list-card-offer .score-tile-wrap.provisional .score-tile { background: transparent; border: 2px solid var(--tile-fg); }
/* Initiales : la tuile beige de ListCard (décision de Kevin du 4.12, remplace le texte gris du 1.12). Un vrai logo prend
   sa place, à la même taille, sans cadre ni fond (score sobre, point 4). */
.list-card-offer .list-card-logo.image { background: none; }
@media (min-width: 1024px) {
  .list-card-offer { --tile: 2.5rem; }
}
/* Ligne « entreprise · avertissement » (cartes fines, 14.12) : l'entreprise se coupe par « … », l'avertissement jamais. */
.list-card-notice-line { display: flex; min-width: 0; }
.list-card-who { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.list-card-dot, .list-card-notice { flex: none; white-space: pre; }
.list-card-notice { display: inline-flex; align-items: center; gap: var(--space-1); }
.list-card-notice.warn { color: var(--warning); font-weight: var(--weight-semibold); }
.list-card-notice .icon { flex: none; }
/* Téléphone, cartes fines (Kevin, 14.12, 13 h 14, point 5 ; planche Candidatures du 01.12 sans sa 3e ligne) : 72 px
   fixes, une ligne de titre, une ligne « entreprise · lieu » (ou « entreprise · avertissement ») ; 15 px sur les côtés,
   trait de 1 px #ECE9E1 (#38322B en sombre), coins de 20 px, ombre très légère en clair ; tuile d'initiales compacte
   de 32 px (--logo-tile-compact) ; le carré de la note centré à droite. */
@media (max-width: 820px) {
  .list-card.list-card-offer {
    --offer-pad: 15px; --offer-pad-on: 14px; --offer-2: 2px; --offer-r: 20px; --offer-tile-r: 10px; --offer-h: 72px;
    grid-template-areas: "logo text end"; height: var(--offer-h);
    padding: 0 var(--offer-pad); border: 1px solid var(--list-card-line); border-radius: var(--offer-r); box-shadow: var(--list-card-shadow);
  }
  .list-card.list-card-offer[aria-current="true"] { padding: 0 var(--offer-pad-on); }
  .list-card-offer .list-card-logo { width: var(--logo-tile-compact); height: var(--logo-tile-compact); border-radius: var(--offer-tile-r); font-size: var(--font-caption); }
  .list-card-offer .list-card-text { align-self: center; gap: var(--offer-2); }
  .list-card-offer .list-card-end:has(.score-tile) { align-self: center; justify-self: end; align-items: flex-end; }
}
</style>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRouter, type RouteLocationRaw } from "vue-router";
import LinkedArrow from "./LinkedArrow.vue";

import { companyPlace, initials } from "../lib/format/format";
import { isBlankLogo } from "../logoImage";

// La carte d'une liste de Candidatures (maquettes CandidaturesOrdinateur, Candidatures et Envoyees du 7.11.2026),
// la même sur ordinateur et sur téléphone : 104 px de haut, le logo de 44 px, le poste et « entreprise · lieu »
// sur une ligne chacun (coupés par « … »), les puces en bas, une colonne de 76 px à droite (slot `end` : l'anneau
// et son mot, ou le statut d'une candidature). Rien d'autre dans la carte.
// Toute la carte est un lien (`to`) ; sans touche de modification, le clic émet `select` à la place, pour que la
// liste garde la main (focus sur la fiche, adresse remplacée…).
const props = withDefaults(
  defineProps<{
    title: string;
    company?: string | null;
    location?: string | null;
    logo?: string | null;
    to: RouteLocationRaw;
    selected?: boolean;
    // Sélection multiple (§72q, Kevin le 19.11) : la carte devient une case à cocher (role="checkbox"), la case de
    // 24 px (zone de 44) à la place du logo ; null hors du mode sélection.
    checked?: boolean | null;
    // Le mot mis devant l'entreprise dans la deuxième ligne (« Agence Adecco · Lieu », Kevin, 11.12).
    lead?: string | null;
    // Ce qui finit la deuxième ligne, après le lieu : la date d'une candidature envoyée (« · 12 sept. », Kevin le 14.12).
    after?: string | null;
  }>(),
  { company: null, location: null, logo: null, selected: false, checked: null, lead: null, after: null },
);
const emit = defineEmits<{ select: [] }>();

const router = useRouter();
const href = computed(() => router.resolve(props.to).href);
const name = computed(() => props.company || props.title);
// « Agence » en premier (Kevin, 11.12) : le mot n'est jamais coupé par « … », qui ne prend que la fin de la ligne.
// Un nom qui commence déjà par ce mot ne le répète pas ; sans nom, « Agence · Lieu ».
const place = computed(() => {
  const line = companyPlace(props.company, props.location, true);
  const lead = props.lead;
  if (!lead) return line;
  if (!props.company?.trim()) return companyPlace(lead, props.location, true);
  return line.toLocaleLowerCase("fr-CH").startsWith(lead.toLocaleLowerCase("fr-CH")) ? line : `${lead} ${line}`;
});
// La date d'une candidature envoyée finit la ligne (« · 12 sept. », Kevin le 14.12).
const sub = computed(() => [place.value, props.after].filter(Boolean).join(" · "));


// Une image qui ne charge pas, ou vide (un carré blanc générique) : les initiales colorées à la place.
const logoFailed = ref(false);
watch(
  () => props.logo,
  () => (logoFailed.value = false),
);
const showLogo = computed(() => !!props.logo && !logoFailed.value);

const checking = computed(() => props.checked !== null);

function onClick(event: MouseEvent): void {
  if (checking.value) {
    emit("select");
    return;
  }
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  emit("select");
}

function onKey(event: KeyboardEvent): void {
  if (!checking.value || (event.key !== " " && event.key !== "Enter")) return;
  event.preventDefault();
  emit("select");
}
</script>

<template>
  <component
    :is="checking ? 'div' : 'a'"
    :href="checking ? undefined : href"
    :class="['list-card', { 'list-card-check': checking }]"
    :role="checking ? 'checkbox' : undefined"
    :aria-checked="checking ? String(checked) : undefined"
    :tabindex="checking ? 0 : undefined"
    :aria-current="selected && !checking ? 'true' : undefined"
    data-test="list-card"
    @click="onClick"
    @keydown="onKey"
  >
    <span
      v-if="checking"
      class="list-card-box"
      aria-hidden="true"
    ><svg
      v-if="checked"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="3"
      stroke-linecap="round"
      stroke-linejoin="round"
    ><path d="m5 12 5 5 9-10" /></svg></span>
    <span
      v-else
      :class="['list-card-logo', { image: showLogo }]"
      aria-hidden="true"
    >
      <img
        v-if="showLogo"
        :src="logo!"
        alt=""
        loading="lazy"
        @load="logoFailed = isBlankLogo($event.target as HTMLImageElement)"
        @error="logoFailed = true"
      >
      <template v-else>{{ initials(name) }}</template>
    </span>
    <span class="list-card-text">
      <!-- Une marque juste après le titre (signet « Gardée », décision du 9.12) : le titre se coupe avant elle. -->
      <span
        v-if="$slots.mark"
        class="list-card-head"
      ><span
        class="list-card-title"
        data-test="list-card-title"
      >{{ title }}</span><slot name="mark" /></span>
      <span
        v-else
        class="list-card-title"
        data-test="list-card-title"
      >{{ title }}</span>
      <!-- La deuxième ligne, remplaçable (« entreprise · avertissement » des cartes fines d'offre, 14.12). -->
      <slot name="sub"><span
        v-if="sub"
        class="list-card-sub"
      >{{ sub }}</span></slot>
    </span>
    <span class="list-card-end"><slot name="end" /></span>
    <span
      v-if="$slots.chips"
      class="list-card-chips"
    ><slot name="chips" /></span>
    <!-- La flèche de la carte choisie dans une liste reliée au détail (ordinateur, §18 du 15 novembre). -->
    <LinkedArrow v-if="selected && !checking" />
  </component>
</template>

<style>
/* Valeurs de la maquette (HTML de CandidaturesOrdinateur et Envoyees) : hauteur fixe 104, marges 14 et 16, écart
   14, logo 44 aux coins de 12, colonne de droite 76. Sélectionnée : bordure de 2 px bleue, fond bleu très pâle
   (#F5F7FE en clair, mélangé ici pour suivre le sombre), les marges réduites d'1 px pour garder la taille. */
.list-card {
  --card-14: 14px; --card-3: 3px; --card-5: 5px; --card-6: 6px; --card-2: 2px; --card-9: 9px; --card-12: 12px; --card-21: 21px;
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "logo text end" "logo chips end";
  align-items: center; align-content: center; column-gap: var(--card-14); box-sizing: border-box; height: 104px; min-width: 0;
  padding: var(--card-14) var(--space-4); background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-card);
  color: var(--text); text-decoration: none;
}
.list-card:hover { border-color: var(--field-border); }
/* Version du 9 novembre (D29, §2.9), téléphone : une carte sur la page a un trait de 1,5 px --card-line et 20 px de
   marge intérieure sur les côtés, trait compris (18,5 + 1,5) ; 16 px en haut et en bas (14,5 + 1,5). */
@media (max-width: 820px) {
  .list-card { --card-pad-y: 14.5px; --card-pad-x: 18.5px; padding: var(--card-pad-y) var(--card-pad-x); border: 1.5px solid var(--card-line); }
}
.list-card[aria-current="true"] {
  padding: calc(var(--card-14) - 1px) calc(var(--space-4) - 1px); border: 2px solid var(--primary-graphic);
  background: var(--selected-bg);
}
/* Sans liste reliée (téléphone, autres listes), pas de flèche. */
.list-card-arrow { display: none; }
.list-card-logo {
  grid-area: logo; flex: none; display: grid; place-items: center; width: var(--target-min); height: var(--target-min); overflow: hidden;
  border-radius: var(--card-12); font-size: var(--font-label); font-weight: var(--weight-bold);
}
/* Initiales : la tuile beige, 44 px, coins de 12 (planche Envoyees du 01.12 ; décision de Kevin du 4.12). */
.list-card-logo:not(.image) { background: var(--logo-tile-bg); color: var(--logo-tile-fg); }
.list-card-logo.image { background: var(--logo-paper); }
.list-card-logo img { width: 100%; height: 100%; object-fit: contain; }
/* Sélection multiple (planches CandidaturesSelection et CandidaturesOrdinateurSelection du 19.11) : la case de 24 px aux
   coins de 6, trait de 2 px gris, au centre d'une zone de 44 ; cochée, pleine bleue et coche blanche ; la carte cochée a
   un contour bleu de 2 px (outline, la taille ne bouge pas) et le fond --check-bg. */
.list-card-check { cursor: pointer; }
.list-card-box {
  --box: 24px; --box-r: 6px; grid-area: logo; display: grid; place-items: center; width: var(--box); height: var(--box); box-sizing: border-box;
  margin: calc((var(--target-min) - var(--box)) / 2); border: 2px solid var(--field-border); border-radius: var(--box-r);
}
.list-card-check[aria-checked="true"] .list-card-box { border-color: var(--action); background: var(--action); color: var(--on-action); }
.list-card.list-card-check[aria-checked="true"] { border-color: var(--action); outline: 2px solid var(--action); outline-offset: -2px; background: var(--check-bg); }
.list-card-text { grid-area: text; align-self: end; min-width: 0; display: flex; flex-direction: column; gap: var(--card-3); }
.list-card:not(:has(.list-card-chips)) .list-card-text { align-self: center; }
.list-card-title, .list-card-sub { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.list-card-head { display: flex; align-items: center; gap: var(--space-1); min-width: 0; }
.list-card-head > .list-card-title { min-width: 0; }
.list-card-title { font-size: var(--font-body); font-weight: var(--weight-bold); line-height: var(--card-21); }
.list-card-sub { font-size: var(--font-small); color: var(--text-secondary); }
.list-card > .list-card-chips { grid-area: chips; align-self: start; display: flex; gap: var(--card-6); min-width: 0; margin-top: calc(var(--card-3) + var(--card-5)); overflow: hidden; }
.list-card-chips > * {
  flex: none; padding: var(--card-3) var(--card-9); border-radius: var(--radius-sm); white-space: nowrap; font-size: var(--font-caption);
  font-weight: var(--weight-semibold); background: color-mix(in srgb, var(--surface-muted) 70%, var(--surface)); color: var(--text-tertiary);
}
.list-card-chips > .peach { background: var(--peach-soft); color: var(--peach-text); }
.list-card-chips > .blue { background: var(--primary-soft); color: var(--primary-text); }
.list-card-chips > .green { background: var(--success-soft); color: var(--success); }
.list-card-chips > .warn { background: var(--warning-soft); color: var(--warning); }
.list-card-end { grid-area: end; flex: none; width: 76px; display: flex; flex-direction: column; align-items: center; text-align: center; }
/* Ordinateur, planches CandidaturesOrdinateur* du 13.11.2026 : les puces prennent toute la largeur sous le logo (8 px
   dessous, 14 px entre les colonnes) ; trait de 1,5 px --card-line, 14 px en
   haut et en bas, 20 px sur les côtés trait compris ; logo aux coins de 10 sur la tuile beige, texte en 15 px ; poste et
   « entreprise · lieu » à 2 px ; colonne de droite de 72 px ; puces à 6 px, 2 et 8 px dedans, coins de 6. */
@media (min-width: 1024px) {
  .list-card {
    --card-14: 14px; --card-pad-x: 18.5px; --card-2: 2px; --card-8: 8px; --chip-r: 6px;
    grid-template-areas: "logo text end" "chips chips chips"; height: auto; min-height: 104px;
    padding: var(--card-14) var(--card-pad-x); border: 1.5px solid var(--card-line);
  }
  /* §18 du 15 novembre : la carte choisie garde le trait et les marges des autres (le contour de 2 px est un outline,
     LinkedDetail) : changer de sélection ne change pas sa taille. */
  .list-card[aria-current="true"] { padding: var(--card-14) var(--card-pad-x); border-width: 1.5px; }
  /* Maquette du 14 novembre (§1) : la carte d'une offre a 16 px de marge partout (trait compris), pour que l'anneau soit
     à la même distance du haut et de la droite ; hauteur minimale 104 inchangée. */
  .list-card[data-test="offer"] { --card-offer-pad: 14.5px; padding: var(--card-offer-pad); }
  .list-card[data-test="offer"][aria-current="true"] { padding: var(--card-offer-pad); }
  .list-card-logo { font-size: var(--font-label); box-sizing: border-box; }
  .list-card-text { align-self: center; gap: var(--card-2); }
  .list-card-end { width: 72px; }
  .list-card > .list-card-chips { margin-top: var(--card-8); }
  .list-card > .list-card-chips > * { display: inline-flex; align-items: center; gap: var(--space-1); padding: var(--card-2) var(--card-8); border-radius: var(--chip-r); line-height: normal; }
  .list-card > .list-card-chips > :not(.peach, .blue, .green, .warn, .expired) { color: var(--text-lead); }
}
/* Planches CandidaturesOrdinateur* : hors téléphone, coins de 10 ; la tuile reste beige (décision de Kevin du 4.12). */
@media (min-width: 821px) {
  .list-card-logo { --head-r: 10px; border-radius: var(--head-r); }
}
</style>

<script setup lang="ts">
import { ref } from "vue";
import type { RouteLocationRaw } from "vue-router";

import CountBadge from "./CountBadge.vue";

// Les onglets des pages à vues. Téléphone : une barre de pastilles (paquet listes-pile du 18.12). Ordinateur : les
// onglets « dossier » (LISEZMOI du 17.11, §47), qui remplacent le contrôle segmenté des pages à vues
// (Candidatures, Envoyées, Rendez-vous, Bilan, étapes de Ma candidature). Des onglets de classeur posés sur une
// ligne : l'actif a le fond de la page, recouvre la ligne et porte une bordure sans le bas ; les autres, plus bas,
// sur un fond neutre, sans bordure ni ombre. Chaque onglet est un lien (les vues ont leur adresse) ; l'actif porte
// aria-selected et aria-current (`current`, « page » ou « step »). Clavier : un seul onglet dans l'ordre Tab, les
// flèches gauche et droite (et Début, Fin) passent d'un onglet à l'autre ; Entrée ouvre l'onglet.
// `count` : la pastille après le libellé, absente à zéro ; `tone` : « accent » (nouvelles offres) ou « orange »
// (rendez-vous à noter).
export type FolderTab = {
  value: string;
  label: string;
  to: RouteLocationRaw;
  test?: string;
  count?: number;
  tone?: "accent" | "orange";
  hint?: string;
};

const props = withDefaults(defineProps<{ tabs: FolderTab[]; selected: string; label: string; current?: "page" | "step" }>(), {
  current: "page",
});
const list = ref<HTMLElement | null>(null);

function move(event: KeyboardEvent): void {
  const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1 };
  const items = [...(list.value?.querySelectorAll<HTMLElement>("[role=tab]") ?? [])];
  const at = items.indexOf(event.target as HTMLElement);
  if (at < 0) return;
  let next: number;
  if (event.key in keys) next = (at + keys[event.key]! + items.length) % items.length;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = items.length - 1;
  else if (event.key === " ") {
    event.preventDefault();
    (event.target as HTMLElement).click();
    return;
  } else return;
  event.preventDefault();
  items[next]!.focus();
}

const isSelected = (tab: FolderTab) => props.selected === tab.value;
</script>

<template>
  <div
    ref="list"
    class="folder-tabs"
    role="tablist"
    :aria-label="label"
    @keydown="move"
  >
    <RouterLink
      v-for="tab in tabs"
      :key="tab.value"
      :to="tab.to"
      role="tab"
      :aria-selected="isSelected(tab)"
      :aria-current="isSelected(tab) ? current : undefined"
      :tabindex="isSelected(tab) || !tabs.some(isSelected) ? 0 : -1"
      :data-test="tab.test ?? `tab-${tab.value}`"
    >
      <slot
        name="tab"
        :tab="tab"
        :selected="isSelected(tab)"
      >
        <!-- Plus de 99 : « 99+ » à la vue, le nombre exact au lecteur d'écran (Kevin, 14.12). -->
        <span class="folder-tab-label">{{ tab.label }}</span>{{ tab.count ? " " : "" }}<CountBadge
          v-if="tab.count"
          class="tab-count"
          :tone="tab.tone"
          :title="tab.hint"
          :count="(tab.count ?? 0) > 99 ? '99+' : tab.count"
          :aria-hidden="(tab.count ?? 0) > 99 ? 'true' : undefined"
        /><span
          v-if="(tab.count ?? 0) > 99"
          class="visually-hidden"
        >{{ tab.count }}</span>
      </slot>
    </RouterLink>
  </div>
</template>

<style>
/* Téléphone (paquet listes-pile du 18.12, toutes les planches du téléphone) : une barre de pastilles. Barre --surface-muted,
   4 px de marge intérieure, coins ronds (24) ; pastilles de 40 px (zone de 44 px par ::before), 4 px entre elles, coins ronds
   (20), la même largeur pour chacune ; la choisie sur --surface avec une ombre, texte --text 700 ; les autres
   transparentes, --text-tertiary 600. Les 6 px de la planche (entre le libellé et sa pastille, dans la pastille) mis sur la
   grille de 4 (audit-grille) : 8 et 4 px. En sombre : barre --bg cerclée de --line, la choisie --surface-muted cerclée de
   --tile-dash. Pastille de nombre 20 px, 12 px 800. */
.folder-tabs, .folder-head { --tab-line: #DDD8CC; --tab-idle: #ECE8DF; --tab-new: var(--primary); --tab-over: 1.5px; --tab-orange: #A95A1A; }
.folder-tabs { display: flex; gap: var(--space-1); box-sizing: border-box; margin: 0; }
.folder-tabs > a {
  position: relative; display: inline-flex; align-items: center; gap: var(--space-2); box-sizing: border-box; padding: 0 var(--space-4);
  font-size: var(--font-label); font-weight: var(--weight-semibold); line-height: var(--leading-none); text-decoration: none; white-space: nowrap;
}
.folder-tabs > a:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.folder-tabs .count-badge { min-width: 20px; height: 20px; background: var(--tab-new); color: #FFFFFF; font-size: var(--font-caption); font-weight: var(--weight-heavy); box-shadow: none; }
.folder-tabs .count-badge.orange { background: var(--tab-orange); } /* §66 : 5,0:1 avec le blanc. */
@media (max-width: 820.98px) {
  .folder-tabs { --tab-orange: #A8540E; padding: var(--space-1); border-radius: var(--radius-pill); background: var(--bar, var(--surface-muted)); box-shadow: inset 0 0 0 1px var(--ring, transparent); }
  .folder-tabs > a { flex: 1 1 0; min-width: 0; justify-content: center; height: 40px; padding: 0 var(--space-2); border-radius: var(--radius-pill); color: var(--text-tertiary); }
  /* La zone de toucher de 44 px (data-cible des planches) : 2 px de plus en haut et en bas. */
  .folder-tabs > a::before { content: ""; position: absolute; inset: -2px 0; }
  .folder-tabs > a[aria-selected="true"] { background: var(--on, var(--surface)); box-shadow: var(--on-ring, 0 1px 3px rgba(27,31,42,.12)); color: var(--text); font-weight: var(--weight-bold); }
  .folder-tabs .count-badge { padding: 0 var(--space-1); }
  /* Au moins 8 px de chaque côté, quelle que soit la police (Kevin, 18.12) : un libellé trop long se coupe avec « … »
     au lieu de toucher le bord du segment. */
  .folder-tab-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* Sous 360 px (CI en 320), les trois pastilles et leurs nombres tiennent sans couper le libellé : 4 px de marge. */
  @media (max-width: 359px) { .folder-tabs > a { gap: var(--space-1); padding: 0 var(--space-1); } .folder-tab-label { overflow: visible; } }
}
/* Ordinateur (§47 du 17.11, inchangé) : les onglets « dossier ». Ligne 1,5 px (#DDD8CC / #38322B), onglet actif 48 px au
   fond de la page, inactif 44 px sur #ECE8DF / #25201B, texte 15 px (800 / 600), coins de 14 px en haut ; marges de
   16 px (14,5 + le bord de 1,5 sur l'actif), 8 px entre le libellé et la pastille ; l'actif descend sur la ligne par un
   décalage (pas de marge négative). */
@media (min-width: 821px) {
  .folder-tabs { --r: 14px; --pad-on: 14.5px; align-items: flex-end; height: 46px; padding: 0; border-bottom: 1.5px solid var(--tab-line); }
  .folder-tabs > a { flex: none; height: 44px; border-radius: var(--r) var(--r) 0 0; background: var(--tab-idle); color: var(--text-secondary); }
  .folder-tabs > a[aria-selected="true"] {
    height: 48px; padding: 0 var(--pad-on); border: 1.5px solid var(--tab-line); border-bottom: 0; transform: translateY(var(--tab-over));
    background: var(--bg); color: var(--text); font-weight: var(--weight-heavy);
  }
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) :is(.folder-tabs, .folder-head) { --tab-line: var(--line); --tab-idle: #25201B; --tab-new: #3A5BD9; --bar: var(--bg); --ring: var(--line); --on: var(--surface-muted); --on-ring: inset 0 0 0 1px var(--tile-dash); }
}
:root[data-theme="dark"] :is(.folder-tabs, .folder-head) { --tab-line: var(--line); --tab-idle: #25201B; --tab-new: #3A5BD9; --bar: var(--bg); --ring: var(--line); --on: var(--surface-muted); --on-ring: inset 0 0 0 1px var(--tile-dash); }
</style>

<script setup lang="ts">
import LogoEntreprise from "./LogoEntreprise.vue";

// Une feuille de la pile des candidatures envoyées au téléphone (planches Envoyees du 22.12) : 100 px de haut, coins de
// 28 px en haut, l'ombre vers le haut, chaque feuille recouvre la précédente de 20 px ; la dernière d'un groupe suivi
// d'un autre mesure 152 px, le titre du groupe suivant se pose sur son bas. La tuile des initiales de 44 px, le poste en
// 16 px gras et sa pastille d'état (aucune quand le titre du groupe la dit déjà), puis « entreprise · quand ».
export type TonStatut = "bleu" | "vert" | "neutre";
defineProps<{
  href: string;
  label: string;
  title: string;
  line: string;
  name: string;
  status?: string | null;
  tone?: TonStatut;
  fin?: boolean;
  selected?: boolean;
  layer: number;
  /** L'état de la candidature, lu par les audits (scripts/grille.py). */
  etat?: string;
}>();
const emit = defineEmits<{ select: [] }>();
function click(event: MouseEvent): void {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  emit("select");
}
</script>

<template>
  <li
    class="ui-envoyee-ligne"
    :style="{ zIndex: layer }"
  >
    <a
      :href="href"
      :class="['ui-envoyee', { fin }]"
      :aria-label="label"
      :aria-current="selected ? 'true' : undefined"
      :data-status="etat"
      data-test="application"
      @click="click"
    >
      <LogoEntreprise
        :src="null"
        :name="name"
        grand
      />
      <span class="ui-envoyee-texte">
        <span class="ui-envoyee-haut">
          <span
            class="ui-envoyee-titre"
            data-test="list-card-title"
          >{{ title }}</span>
          <span
            v-if="status"
            :class="['ui-envoyee-statut', tone ?? 'neutre']"
            data-test="sent-status"
          >{{ status }}</span>
        </span>
        <span
          class="ui-envoyee-sous"
          data-test="sent-line"
        >{{ line }}</span>
      </span>
    </a>
  </li>
</template>

<style scoped>
.ui-envoyee-ligne { position: relative; margin: 0 calc(-1 * var(--page-pad)); list-style: none; }
.ui-envoyee-ligne + .ui-envoyee-ligne { margin-top: calc(-1 * var(--pile-over)); }
.ui-envoyee {
  all: unset; box-sizing: border-box; position: relative; width: 100%; display: flex; flex-wrap: nowrap; align-items: flex-start; gap: var(--space-3);
  height: var(--pile-h); padding: var(--page-pad) var(--page-pad) var(--space-4); background: var(--surface); border-top: 1px solid var(--line);
  border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: 0 calc(-1 * var(--pile-lift)) var(--space-4) var(--pile-shadow); color: var(--text);
  cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.ui-envoyee.fin { height: var(--pile-h-fin); }
.ui-envoyee:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-envoyee[aria-current="true"] { background: var(--linked-selected-bg); }
.ui-envoyee > .ui-logo { align-self: flex-start; }
.ui-envoyee-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--pile-texte-gap); }
.ui-envoyee-haut { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.ui-envoyee-titre { min-width: 0; font-size: var(--font-body); line-height: var(--pile-titre-lh-grand); font-weight: var(--weight-bold); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ui-envoyee-statut {
  flex: none; padding: var(--space-1) var(--space-2); border-radius: var(--radius-pill); font-size: var(--font-caption); line-height: var(--statut-lh);
  font-weight: var(--weight-bold); white-space: nowrap; background: var(--statut-neutre-bg); color: var(--statut-neutre-texte);
}
.ui-envoyee-statut.bleu { background: var(--primary-soft); color: var(--primary-text); }
.ui-envoyee-statut.vert { background: var(--success-soft); color: var(--success); }
.ui-envoyee-sous { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>

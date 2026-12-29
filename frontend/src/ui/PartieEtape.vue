<script setup lang="ts">
import { FORMES_PREMIERS_PAS } from "./formesPremiersPas";
import Icone from "./Icone.vue";

// Une partie de ui/ListeEtapes.vue (planches OnboardingAlerte4* du 29.12) : le rond (numéro, coche, rond qui tourne ou
// « ! »), le titre, l'état écrit à droite ; le mot et l'icône, jamais la couleur seule (WCAG 1.4.1). La partie ouverte
// a son titre en gras et son détail dessous (slot), aligné sur le titre.
// `etat` : courant (à faire, celle qu'on fait : rond bleu), a-faire (rond gris), fait, attente (rond qui tourne),
// recu (coche, état vert), erreur.
export type EtatPartie = "courant" | "a-faire" | "fait" | "attente" | "recu" | "erreur";
// `dessous` : l'état écrit sous le titre, quand il est long (« En attente du premier envoi », planche OnboardingCestPret).
const props = defineProps<{ numero: number; titre: string; etat: EtatPartie; libelle: string; ouverte?: boolean; dessous?: boolean }>();
const coche = (): boolean => props.etat === "fait" || props.etat === "recu";
</script>

<template>
  <li class="ui-partie">
    <div class="ui-partie-ligne">
      <span
        v-if="coche()"
        class="ui-partie-rond plein"
      >
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="coche"
          :size="16"
          :stroke="3"
        />
      </span>
      <span
        v-else-if="etat === 'attente'"
        class="ui-partie-rond tourne"
        role="img"
        aria-label="En cours"
      />
      <span
        v-else-if="etat === 'erreur'"
        class="ui-partie-rond erreur"
      >!</span>
      <span
        v-else
        class="ui-partie-rond"
        :class="{ courant: etat === 'courant' }"
      >{{ numero }}</span>
      <span
        class="ui-partie-titre"
        :class="{ ouverte }"
      >{{ titre }}</span>
      <span
        v-if="!dessous"
        class="ui-partie-etat"
        :class="etat"
      >{{ libelle }}</span>
    </div>
    <div
      v-if="dessous"
      class="ui-partie-dessous"
    >
      <span
        class="ui-partie-etat"
        :class="etat"
      >{{ libelle }}</span>
    </div>
    <div
      v-if="ouverte && $slots.default"
      class="ui-partie-detail"
    >
      <slot />
    </div>
  </li>
</template>

<style scoped>
.ui-partie { --ui-partie-2: 2px; --ui-partie-20: 20px; --ui-partie-24: 24px; --ui-partie-40: 40px; list-style: none; padding: var(--space-4) 0; }
.ui-partie-ligne { display: flex; align-items: center; gap: var(--space-3); min-height: 28px; }
.ui-partie-rond {
  flex: none; box-sizing: border-box; width: 28px; height: 28px; border-radius: var(--radius-pill); border: 2px solid var(--line-strong);
  display: flex; align-items: center; justify-content: center; font-size: var(--font-small); font-weight: var(--weight-heavy); color: var(--text-secondary);
}
.ui-partie-rond.courant { border-color: var(--primary-graphic); color: var(--primary-text); }
.ui-partie-rond.plein { border: 0; background: var(--success); color: var(--on-action); }
.ui-partie-rond.erreur { border: 0; background: var(--danger); color: var(--on-action); font-size: var(--font-body); }
.ui-partie-rond.tourne { border: 3px solid var(--primary-soft); border-top-color: var(--primary-graphic); animation: ui-partie-tourne 1s linear infinite; }
@keyframes ui-partie-tourne { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ui-partie-rond.tourne { animation: none; } }
.ui-partie-titre {
  flex: 1; min-width: 0; font-size: var(--encart-q); line-height: var(--ui-partie-24); font-weight: var(--weight-semibold); color: var(--text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-partie-titre.ouverte { font-weight: var(--weight-heavy); }
.ui-partie-etat { flex: none; font-size: var(--font-small); line-height: var(--ui-partie-20); font-weight: var(--weight-bold); color: var(--text-secondary); white-space: nowrap; }
.ui-partie-etat.fait, .ui-partie-etat.recu { color: var(--success); }
.ui-partie-etat.attente { color: var(--primary-text); }
.ui-partie-etat.erreur { color: var(--danger); }
.ui-partie-detail { padding: var(--space-1) 0 0 var(--ui-partie-40); }
.ui-partie-dessous { padding: var(--ui-partie-2) 0 0 var(--ui-partie-40); }
</style>

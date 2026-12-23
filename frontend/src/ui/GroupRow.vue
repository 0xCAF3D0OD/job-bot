<script setup lang="ts">
// Une ligne d'une carte de groupe au téléphone (décision de Kevin du 22.12, points 4 à 6 et 9) : toute la ligne se
// touche ; un trait de 1 px en retrait la sépare de la précédente (il commence après la tuile ou l'icône et s'arrête à
// 20 px du bord) ; un chevron gris à droite seulement si elle ouvre une page. Appui : un voile bleu sur toute la ligne,
// affiché après 80 ms et annulé si le doigt bouge (défilement), le même voile au survol avec une souris ; aucune autre
// animation. La ligne garde la couleur de sa carte, opaque, pour qu'un calque posé dessous (glisser pour écarter ou
// archiver) ne se voie pas au repos.
import { onBeforeUnmount, ref } from "vue";

import Icone from "./Icone.vue";

defineOptions({ inheritAttrs: false });
const props = withDefaults(
  defineProps<{
    /** Un lien (dont le clic simple est rendu à la page par `select`), sinon un bouton ; `statique` : ni l'un ni l'autre. */
    href?: string;
    statique?: boolean;
    /** La ligne ouvre une page : chevron à droite. */
    chevron?: boolean;
    titre?: string;
    sous?: string;
    label?: string;
    /** Où commence le trait : après une tuile de 44 px (76 px), une icône de 24 px (58 px), ou au bord du texte (20 px). */
    retrait?: "tuile" | "icone" | "aucun";
    /** 76 px avec une tuile, 68 px sinon, 56 px pour une ligne d'une seule ligne de texte. */
    taille?: "tuile" | "moyenne" | "petite";
    /** Trait au-dessus : par défaut entre deux lignes voisines ; à forcer quand la ligne est enveloppée. */
    trait?: boolean;
    selected?: boolean;
    test?: string;
  }>(),
  {
    href: undefined,
    statique: false,
    chevron: false,
    titre: undefined,
    sous: undefined,
    label: undefined,
    retrait: "tuile",
    taille: "tuile",
    trait: undefined,
    selected: false,
    test: undefined,
  },
);
const emit = defineEmits<{ select: [event: MouseEvent] }>();

function click(event: MouseEvent): void {
  if (props.statique) return;
  if (props.href && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)) return;
  if (props.href) event.preventDefault();
  emit("select", event);
}

// L'appui (point 6) : Safari sur iPhone ne donne l'état d'appui qu'avec un écouteur touchstart ; le voile attend 80 ms
// pour ne pas clignoter pendant le défilement, et s'en va dès que le doigt bouge ou se lève.
const appui = ref(false);
let minuteur: ReturnType<typeof setTimeout> | undefined;
function toucher(): void {
  if (props.statique) return;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => (appui.value = true), 80);
}
function relacher(): void {
  clearTimeout(minuteur);
  appui.value = false;
}
onBeforeUnmount(() => clearTimeout(minuteur));
</script>

<template>
  <component
    :is="statique ? 'div' : href ? 'a' : 'button'"
    :href="statique ? undefined : href"
    :type="statique || href ? undefined : 'button'"
    :class="[
      'ui-ligne',
      `retrait-${retrait}`,
      `taille-${taille}`,
      { statique, appui, 'avec-trait': trait === true, 'sans-trait': trait === false },
    ]"
    :aria-label="label"
    :aria-current="selected ? 'true' : undefined"
    :data-test="test"
    :data-appui="appui ? '' : undefined"
    v-bind="$attrs"
    @click="click"
    @touchstart.passive="toucher"
    @touchmove.passive="relacher"
    @touchend.passive="relacher"
    @touchcancel.passive="relacher"
  >
    <span
      v-if="$slots.debut"
      class="ui-ligne-debut"
    ><slot name="debut" /></span>
    <span class="ui-ligne-textes">
      <slot>
        <span class="ui-ligne-haut">
          <span class="ui-ligne-titre">{{ titre }}</span>
          <slot name="apres-titre" />
        </span>
        <span
          v-if="sous || $slots.sous"
          class="ui-ligne-sous"
        ><slot name="sous">{{ sous }}</slot></span>
      </slot>
    </span>
    <span
      v-if="$slots.fin"
      class="ui-ligne-fin"
    ><slot name="fin" /></span>
    <Icone
      v-if="chevron"
      name="chevron-droite"
      :size="18"
      class="ui-ligne-chevron"
    />
  </component>
</template>

<style scoped>
.ui-ligne {
  all: unset; box-sizing: border-box; position: relative; width: 100%; display: flex; flex-wrap: nowrap; align-items: center; gap: var(--space-3);
  min-height: var(--ligne-tuile); padding: var(--space-3) var(--space-5); background-color: var(--carte-fond, var(--card-muted)); color: var(--text);
  font-family: inherit; text-align: left; text-decoration: none; cursor: pointer; -webkit-tap-highlight-color: transparent;
  --ligne-retrait: var(--ligne-tuile);
}
.ui-ligne.statique { cursor: auto; }
.ui-ligne.taille-moyenne { min-height: var(--ligne-moyenne); }
.ui-ligne.taille-petite { min-height: var(--target-min); }
.ui-ligne.retrait-icone { --ligne-retrait: var(--ligne-retrait-icone); }
.ui-ligne.retrait-aucun { --ligne-retrait: var(--space-5); }
/* Le trait en retrait, entre deux lignes. */
.ui-ligne + .ui-ligne:not(.sans-trait)::before, .ui-ligne.avec-trait::before {
  content: ""; position: absolute; top: 0; left: var(--ligne-retrait); right: var(--space-5); height: 1px; background: var(--line-muted);
}
/* Le voile d'appui (et de survol), par-dessus la couleur de la carte, sous le contenu. */
.ui-ligne.appui:not(.statique) { box-shadow: inset 0 0 0 100vmax var(--pressed); }
@media (hover: hover) { .ui-ligne:not(.statique):hover { box-shadow: inset 0 0 0 100vmax var(--pressed); } }
.ui-ligne:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-ligne[aria-current="true"] { box-shadow: inset 0 0 0 100vmax var(--pressed); }
.ui-ligne-debut { flex: none; width: var(--target-min); height: var(--target-min); display: flex; align-items: center; justify-content: center; }
.ui-ligne.retrait-icone .ui-ligne-debut { width: var(--icone-24); height: var(--icone-24); margin-right: var(--hairline-2); }
.ui-ligne-textes { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--pile-texte-gap); }
.ui-ligne-haut { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.ui-ligne-titre {
  min-width: 0; font-size: var(--font-body); line-height: var(--pile-titre-lh-grand); font-weight: var(--weight-bold);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-ligne-sous {
  font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-ligne-fin { flex: none; display: flex; align-items: center; }
.ui-ligne-chevron { flex: none; color: var(--chevron); }
</style>

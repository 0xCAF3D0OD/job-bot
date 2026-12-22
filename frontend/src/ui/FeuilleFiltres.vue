<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from "vue";

import { useFilterEntry } from "../filterHistory";
import Icone from "./Icone.vue";

// La feuille « Filtres » du téléphone (planches Filtres et FiltresSombre du 22.12) : elle monte du bas jusqu'à 96 px du
// haut, coins de 28 px, la poignée, « Filtres » en 20 px très gras et la croix ronde ; des rubriques séparées d'un trait,
// chacune une grille de pastilles de 44 px (3 colonnes, 2 pour 2 ou 4 choix) ; des interrupteurs ; en pied, « Tout
// effacer » à contour et « Afficher N offres » plein. Le fond s'assombrit ; Échap ou le fond referment.
export type ChoixFiltre = { key: string; label: string; count?: string; checked: boolean; empty?: boolean; test?: string };
export type RubriqueFiltre = { key: string; title: string; note?: string; multiple?: boolean; columns?: 2 | 3; choices: ChoixFiltre[] };
export type Interrupteur = { key: string; title: string; description?: string; on: boolean; test?: string };
// Le titre (« Filtres des envoyées », planche FiltresEnvoyees) ; `ajustee` : la feuille prend la hauteur de son contenu,
// jusqu'à 780 px (même planche), au lieu de monter à 96 px du haut.
const props = defineProps<{ rubriques: RubriqueFiltre[]; interrupteurs?: Interrupteur[]; show: string; titre?: string; ajustee?: boolean }>();
const emit = defineEmits<{ pick: [rubrique: string, choix: string]; toggle: [key: string]; reset: []; close: [] }>();

const sheet = ref<HTMLElement | null>(null);
const columns = (r: RubriqueFiltre) => r.columns ?? (r.choices.length === 2 || r.choices.length === 4 ? 2 : 3);
// Une seule pastille dans l'ordre Tab par groupe à choix unique : la choisie, sinon la première.
const tabStop = (r: RubriqueFiltre, c: ChoixFiltre) => (r.multiple || c.checked || (!r.choices.some((x) => x.checked) && c === r.choices[0]) ? 0 : -1);
// Flèches dans un groupe à choix unique : la pastille suivante prend le focus (pas le choix : il faut l'appuyer).
function arrows(event: KeyboardEvent, r: RubriqueFiltre): void {
  if (r.multiple || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return;
  const buttons = [...(event.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>("button")];
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
  buttons[(at + step + buttons.length) % buttons.length]?.focus();
  event.preventDefault();
}
// Le bouton retour du téléphone ferme la feuille et garde les choix : une seule entrée d'historique par application
// (règle de Kevin du 17.11, docs/decisions/2026-11-17-1327-filtres-historique.md).
useFilterEntry(() => emit("close"));
// La tabulation tourne dans la feuille (WCAG 2.4.3) ; Échap la ferme.
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])";
function key(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    event.preventDefault();
    emit("close");
    return;
  }
  if (event.key !== "Tab" || !sheet.value) return;
  const stops = [...sheet.value.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((s) => !s.hasAttribute("disabled"));
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) return;
  const at = document.activeElement;
  if (event.shiftKey ? at === first || at === sheet.value : at === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}
// Tirée vers le bas par sa poignée ou son titre, au-delà de 80 px, la feuille se ferme.
const DRAG_CLOSE = 80;
const drag = ref(0);
let dragStart: number | null = null;
function dragDown(event: PointerEvent): void {
  if ((event.target as HTMLElement).closest("button")) return;
  dragStart = event.clientY;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}
function dragMove(event: PointerEvent): void {
  if (dragStart !== null) drag.value = Math.max(0, event.clientY - dragStart);
}
function dragEnd(): void {
  if (dragStart === null) return;
  const far = drag.value > DRAG_CLOSE;
  dragStart = null;
  drag.value = 0;
  if (far) emit("close");
}
let before: HTMLElement | null = null;
watch(
  sheet,
  async (el) => {
    if (!el) return;
    before = document.activeElement as HTMLElement | null;
    await nextTick();
    el.focus();
  },
  { immediate: true },
);
onBeforeUnmount(() => before?.focus?.());
void props;
</script>

<template>
  <Teleport to="body">
    <div
      class="ui-feuille-fond"
      aria-hidden="true"
      @click="emit('close')"
    />
    <section
      ref="sheet"
      :class="['ui-feuille-filtres', { ajustee }]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ui-filtres-titre"
      tabindex="-1"
      data-test="filters-sheet"
      :style="drag ? { transform: `translateY(${drag}px)` } : undefined"
      @keydown="key"
    >
      <div
        class="ui-feuille-prise"
        @pointerdown="dragDown"
        @pointermove="dragMove"
        @pointerup="dragEnd"
        @pointercancel="dragEnd"
      >
        <div
          class="ui-feuille-poignee"
          aria-hidden="true"
        >
          <span />
        </div>
        <div class="ui-feuille-tete">
          <h2
            id="ui-filtres-titre"
            class="ui-feuille-titre"
          >
            {{ titre ?? "Filtres" }}
          </h2>
          <button
            type="button"
            class="ui-feuille-fermer"
            aria-label="Fermer"
            data-test="sheet-close"
            @click="emit('close')"
          >
            <Icone
              name="croix"
              :size="20"
              :stroke="2.4"
            />
          </button>
        </div>
      </div>
      <div class="ui-feuille-corps">
        <div
          v-for="r in rubriques"
          :key="r.key"
          class="ui-rubrique"
          :data-test="`sheet-group-${r.key}`"
        >
          <div class="ui-rubrique-tete">
            <span
              :id="`ui-rubrique-${r.key}`"
              class="ui-rubrique-titre"
            >{{ r.title }}</span>
            <span
              v-if="r.note"
              class="ui-rubrique-note"
            >{{ r.note }}</span>
          </div>
          <div
            :class="['ui-grille', `cols-${columns(r)}`]"
            :role="r.multiple ? 'group' : 'radiogroup'"
            :aria-labelledby="`ui-rubrique-${r.key}`"
            @keydown="arrows($event, r)"
          >
            <button
              v-for="c in r.choices"
              :key="c.key"
              type="button"
              :class="['ui-choix', { vide: c.empty }]"
              :role="r.multiple ? 'checkbox' : 'radio'"
              :aria-checked="c.checked"
              :tabindex="tabStop(r, c)"
              :data-test="c.test"
              @click="emit('pick', r.key, c.key)"
            >
              <span class="ui-choix-libelle">{{ c.label }}</span><span
                v-if="c.count !== undefined"
                class="ui-choix-nombre"
              >{{ c.count }}</span>
            </button>
          </div>
        </div>
        <label
          v-for="i in interrupteurs ?? []"
          :key="i.key"
          class="ui-interrupteur-ligne"
          :data-test="i.test"
        >
          <span class="ui-interrupteur-texte">
            <span class="ui-interrupteur-titre">{{ i.title }}</span>
            <span
              v-if="i.description"
              class="ui-interrupteur-phrase"
            >{{ i.description }}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            class="ui-interrupteur"
            :checked="i.on"
            @change="emit('toggle', i.key)"
          >
        </label>
      </div>
      <div class="ui-feuille-pied">
        <button
          type="button"
          class="ui-feuille-effacer"
          data-test="sheet-reset"
          @click="emit('reset')"
        >
          Tout effacer
        </button>
        <button
          type="button"
          class="ui-feuille-afficher"
          data-test="sheet-show"
          @click="emit('close')"
        >
          {{ show }}
        </button>
      </div>
    </section>
  </Teleport>
</template>

<style scoped>
.ui-feuille-fond { position: fixed; inset: 0; z-index: 90; background: var(--voile-feuille); }
.ui-feuille-filtres {
  /* La feuille est posée sur le body (Teleport) : elle porte elle-même la marge de page et l'interligne des planches. */
  --page-pad: var(--space-5);
  line-height: normal;
  position: fixed; left: 0; right: 0; bottom: 0; top: var(--feuille-haut); z-index: 91; display: flex; flex-direction: column; background: var(--surface);
  border-radius: var(--pile-r) var(--pile-r) 0 0; box-shadow: var(--feuille-ombre); color: var(--text); outline: none;
}
.ui-feuille-filtres.ajustee { top: auto; max-height: var(--feuille-max); }
.ui-feuille-prise { touch-action: none; }
.ui-feuille-poignee { display: flex; justify-content: center; padding: var(--poignee-haut) 0 0; }
.ui-feuille-poignee > span { width: var(--poignee-w); height: var(--poignee-h); border-radius: var(--poignee-r); background: var(--poignee); }
.ui-feuille-tete { display: flex; align-items: center; justify-content: space-between; padding: var(--space-2) var(--space-3) var(--space-3) var(--page-pad); }
.ui-feuille-titre { margin: 0; font-size: var(--font-feuille-titre); font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.ui-feuille-fermer {
  all: unset; box-sizing: border-box; width: var(--target-min); height: var(--target-min); border-radius: var(--target-half); border: var(--outline-w) solid var(--button-outline);
  background: var(--surface); color: var(--text); display: flex; align-items: center; justify-content: center; cursor: pointer;
}
.ui-feuille-corps { flex: 1; min-height: 0; overflow-y: auto; padding: 0 var(--page-pad); overscroll-behavior: contain; }
.ui-rubrique { padding: var(--page-pad) 0; border-top: 1px solid var(--line); }
.ui-rubrique-tete { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: var(--space-3); }
.ui-rubrique-titre { font-size: var(--font-body); font-weight: var(--weight-bold); }
.ui-rubrique-note { font-size: var(--label-caps); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.ui-grille { display: grid; gap: var(--space-2); }
.ui-grille.cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.ui-grille.cols-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.ui-choix {
  all: unset; box-sizing: border-box; display: flex; align-items: center; justify-content: center; gap: var(--choix-gap); min-width: 0; height: var(--target-min);
  padding: 0 var(--space-1); border-radius: var(--choix-r); border: var(--outline-w) solid var(--choix-trait); color: var(--text);
  font-size: var(--font-label); font-weight: var(--weight-regular); white-space: nowrap; overflow: hidden; cursor: pointer;
}
.ui-choix-libelle { overflow: hidden; text-overflow: ellipsis; }
.ui-choix-nombre { flex: none; font-size: var(--label-caps); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.ui-choix[aria-checked="true"] { background: var(--primary-soft); border-color: var(--primary-graphic); color: var(--primary-text); }
.ui-choix[aria-checked="true"] .ui-choix-nombre { color: var(--primary-text); }
.ui-choix.vide:not([aria-checked="true"]) { color: var(--text-secondary); }
.ui-choix:focus-visible, .ui-feuille-fermer:focus-visible, .ui-feuille-pied button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.ui-interrupteur-ligne { display: flex; align-items: center; gap: var(--space-4); min-height: var(--vide-ligne); padding: var(--space-3) 0; border-top: 1px solid var(--line); cursor: pointer; }
.ui-interrupteur-texte { flex: 1; min-width: 0; }
.ui-interrupteur-titre { display: block; font-size: var(--font-body); font-weight: var(--weight-bold); }
.ui-interrupteur-phrase { display: block; margin-top: var(--hairline-2); font-size: var(--font-small); color: var(--text-secondary); }
.ui-interrupteur {
  all: unset; position: relative; flex: none; width: var(--switch-w); height: var(--switch-h); border-radius: var(--switch-r); background: var(--choix-trait); cursor: pointer;
}
.ui-interrupteur::after {
  content: ""; position: absolute; top: var(--space-1); left: var(--space-1); width: var(--case); height: var(--case); border-radius: var(--space-3); background: var(--switch-thumb);
  transition: transform var(--t-fast) var(--ease-soft);
}
.ui-interrupteur:checked { background: var(--primary-graphic); }
.ui-interrupteur:checked::after { transform: translateX(var(--switch-course)); }
.ui-interrupteur:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.ui-feuille-pied { display: flex; gap: var(--space-3); padding: var(--space-3) var(--space-4) calc(var(--space-6) + env(safe-area-inset-bottom, 0)); border-top: 1px solid var(--line); }
.ui-feuille-effacer, .ui-feuille-afficher {
  all: unset; box-sizing: border-box; height: var(--btn-secondary); border-radius: var(--btn-secondary-r); font-size: var(--font-body); font-weight: var(--weight-bold);
  text-align: center; cursor: pointer;
}
.ui-feuille-effacer { padding: 0 var(--page-pad); border: var(--outline-w) solid var(--primary-graphic); color: var(--primary-text); }
.ui-feuille-afficher { flex: 1; background: var(--action); color: var(--on-action); }
@media (prefers-reduced-motion: no-preference) {
  .ui-feuille-filtres { animation: ui-monte var(--t-standard) var(--ease-soft); }
  .ui-feuille-fond { animation: ui-voile var(--t-standard) var(--ease-soft); }
}
@keyframes ui-monte { from { transform: translateY(100%); } }
@keyframes ui-voile { from { opacity: 0; } }
</style>

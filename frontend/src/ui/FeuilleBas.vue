<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from "vue";

import Icone from "./Icone.vue";

// Une feuille du bas au téléphone (planches AlertesSite, AlertesRechercheMenu et AlertesSupprimer du 22.12) : gris très
// clair, coins de 24 px en haut, la poignée de 36 × 4, le titre 20/26 gras, une phrase dessous, « Fermer » de 44 px à
// droite (sauf pour une confirmation), puis son contenu (slot). Un voile sombre derrière ; Échap, « Fermer » ou un
// toucher sur le voile la ferment ; le focus revient où il était.
const props = withDefaults(defineProps<{ open: boolean; titre: string; sous?: string; fermer?: boolean; test?: string }>(), {
  sous: undefined,
  fermer: true,
  test: undefined,
});
const emit = defineEmits<{ close: [] }>();
const feuille = ref<HTMLDialogElement | null>(null);
const titreId = useId();
let avant: HTMLElement | null = null;

watch(
  () => props.open,
  async (ouvert) => {
    await nextTick();
    const el = feuille.value;
    if (!el) return;
    if (ouvert && !el.open) {
      avant = document.activeElement as HTMLElement | null;
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    } else if (!ouvert && el.open) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
      avant?.focus?.();
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  if (feuille.value?.open) avant?.focus?.();
});
// Un toucher sur le voile (hors de la feuille) la ferme.
function toucher(event: MouseEvent): void {
  if (event.target === feuille.value) emit("close");
}
</script>

<template>
  <dialog
    ref="feuille"
    class="ui-feuille"
    :aria-labelledby="titreId"
    :data-test="test"
    @cancel.prevent="emit('close')"
    @click="toucher"
  >
    <div class="ui-feuille-dedans">
      <span
        class="ui-feuille-poignee"
        aria-hidden="true"
      />
      <div class="ui-feuille-tete">
        <div class="ui-feuille-textes">
          <h2
            :id="titreId"
            class="ui-feuille-titre"
          >
            {{ titre }}
          </h2>
          <p
            v-if="sous"
            class="ui-feuille-sous"
          >
            {{ sous }}
          </p>
        </div>
        <button
          v-if="fermer"
          type="button"
          class="ui-feuille-fermer"
          aria-label="Fermer"
          data-test="feuille-fermer"
          @click="emit('close')"
        >
          <Icone
            name="croix"
            :stroke="2.2"
          />
        </button>
      </div>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
.ui-feuille {
  --feuille-r: 24px;
  --feuille-titre-lh: 26px;
  position: fixed; inset: auto 0 0; width: 100%; max-width: none; max-height: calc(100dvh - var(--space-6)); margin: 0; padding: 0; border: 0;
  border-radius: var(--feuille-r) var(--feuille-r) 0 0; background: var(--card-muted); color: var(--text); overflow-y: auto; line-height: normal;
}
.ui-feuille::backdrop { background: var(--voile); }
.ui-feuille-dedans { box-sizing: border-box; padding: var(--space-2) var(--space-5) calc(var(--space-6) + var(--space-1) + env(safe-area-inset-bottom)); }
.ui-feuille-poignee { display: block; width: var(--poignee-w); height: var(--space-1); margin: 0 auto var(--space-2); border-radius: var(--hairline-2); background: var(--line-muted); }
.ui-feuille-tete { display: flex; align-items: flex-start; gap: var(--space-2); margin-bottom: var(--space-4); }
.ui-feuille-textes { flex: 1; min-width: 0; padding-top: var(--space-2); }
.ui-feuille-titre { margin: 0; font-size: var(--font-feuille-titre); line-height: var(--feuille-titre-lh); font-weight: var(--weight-bold); letter-spacing: normal; color: var(--text); }
.ui-feuille-sous { margin: var(--hairline-2) 0 0; font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
.ui-feuille-fermer {
  all: unset; flex: none; box-sizing: border-box; width: var(--target-min); height: var(--target-min); display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-pill); color: var(--text); cursor: pointer;
}
.ui-feuille-fermer:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
</style>

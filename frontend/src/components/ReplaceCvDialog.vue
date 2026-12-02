<script setup lang="ts">
import { nextTick, ref, watch } from "vue";

import AppIcon from "./AppIcon.vue";

// « Remplacer ton CV ? » (bug 8 de l'audit du 1.12, planches ProfilTelRemplacerCV et ProfilOrdinateurRemplacerCV du lot 3,
// 2.12). Le choix du fichier est fait : la fenêtre dit ce qui change et ce qui ne change pas, avec le nom du nouveau
// fichier. Téléphone : feuille qui monte du bas, poignée décorative, sans croix, « Remplacer » plein puis « Annuler » à
// contour, sur toute la largeur. Ordinateur : fenêtre centrée de 480 px, boutons à droite, « Annuler » puis « Remplacer ».
// Une <dialog> modale : le focus reste dedans et revient au bouton d'origine ; Échap et le voile valent « Annuler ».
const props = defineProps<{ open: boolean; filename: string; narrow: boolean }>();
const emit = defineEmits<{ confirm: []; cancel: [] }>();
const dialog = ref<HTMLDialogElement | null>(null);
let returnTo: HTMLElement | null = null;

watch(
  () => props.open,
  async (open) => {
    await nextTick();
    const el = dialog.value;
    if (!el) return;
    if (open && !el.open) {
      returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (typeof el.showModal === "function") el.showModal();
      else el.setAttribute("open", "");
    } else if (!open && el.open) {
      if (typeof el.close === "function") el.close();
      else el.removeAttribute("open");
      returnTo?.focus();
      returnTo = null;
    }
  },
  { immediate: true },
);

// Un toucher sur le voile (hors de la boîte) vaut « Annuler ».
function onClick(event: MouseEvent): void {
  if (event.target === dialog.value) emit("cancel");
}
</script>

<template>
  <dialog
    ref="dialog"
    :class="['rcv', narrow ? 'rcv-phone' : 'rcv-desk']"
    aria-labelledby="rcv-title"
    aria-describedby="rcv-text"
    data-test="replace-cv"
    @cancel.prevent="emit('cancel')"
    @click="onClick"
  >
    <span
      v-if="narrow"
      class="rcv-grip"
      aria-hidden="true"
    />
    <h2
      id="rcv-title"
      class="rcv-title"
    >
      Remplacer ton CV ?
    </h2>
    <p
      id="rcv-text"
      class="rcv-text"
    >
      jobA1 lit le nouveau CV, puis efface l’ancien et refait la note de tes offres. Ce que tu as ajouté ou modifié reste ; tes candidatures déjà envoyées gardent l’ancien.
    </p>
    <div
      class="rcv-file"
      data-test="replace-cv-file"
    >
      <AppIcon
        name="file"
        class="rcv-file-icon"
      />
      <b>{{ filename }}</b>
    </div>
    <div class="rcv-actions">
      <!-- L'ordre du clavier suit l'ordre affiché : « Remplacer » d'abord sur téléphone, « Annuler » d'abord sur ordinateur. -->
      <button
        v-for="action in narrow ? (['confirm', 'cancel'] as const) : (['cancel', 'confirm'] as const)"
        :key="action"
        type="button"
        :class="['rcv-btn', `rcv-${action}`]"
        :data-test="`replace-cv-${action}`"
        @click="action === 'confirm' ? emit('confirm') : emit('cancel')"
      >
        {{ action === "confirm" ? "Remplacer" : "Annuler" }}
      </button>
    </div>
  </dialog>
</template>

<style scoped>
/* Valeurs des planches. Ce qui n'a pas de jeton (poignée, bouton plein du téléphone, rayons de 24 et 14 px, interlignes,
   marges de 10, 14 et 28 px, texte de 17 px) est nommé ici. */
.rcv {
  --rcv-grip: #DCD8CE;
  --rcv-ink-bg: var(--text);
  --rcv-ink-text: #FFFFFF;
  --rcv-body: var(--text-tertiary);
  --rcv-scrim: rgba(23, 20, 17, 0.45);
  --rcv-round: 24px;
  --rcv-file-round: 14px;
  --rcv-grip-round: 3px;
  --rcv-title-lh: 28px;
  --rcv-text-lh: 22px;
  --rcv-10: 10px;
  --rcv-14: 14px;
  --rcv-28: 28px;
  --rcv-btn-text: 17px;
  box-sizing: border-box;
  max-width: none;
  margin: 0;
  border: 0;
  background: var(--surface);
  color: var(--text);
  font-family: inherit;
}
.rcv::backdrop { background: var(--rcv-scrim); }
.rcv-phone {
  inset: auto 0 0;
  width: 100%;
  padding: var(--rcv-10) var(--space-5) calc(var(--rcv-28) + env(safe-area-inset-bottom, 0));
  border-radius: var(--rcv-round) var(--rcv-round) 0 0;
}
.rcv-desk {
  inset: 0;
  width: 480px;
  max-width: calc(100vw - var(--space-8));
  height: fit-content;
  margin: auto;
  padding: var(--rcv-28);
  border-radius: var(--rcv-round);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.25);
}
.rcv-grip { display: block; width: 36px; height: 5px; margin: 0 auto var(--space-4); border-radius: var(--rcv-grip-round); background: var(--rcv-grip); }
.rcv-title { margin: 0 0 var(--space-2); font-size: var(--font-section); line-height: var(--rcv-title-lh); font-weight: var(--weight-heavy); }
.rcv-text { margin: 0; font-size: var(--font-label); line-height: var(--rcv-text-lh); color: var(--rcv-body); }
.rcv-phone .rcv-title, .rcv-phone .rcv-text { margin-inline: var(--space-1); }
.rcv-file { display: flex; align-items: center; gap: var(--rcv-10); min-height: 52px; margin-top: var(--space-4); padding: 0 var(--rcv-14); border-radius: var(--rcv-file-round); background: var(--chip-soft); font-size: var(--font-label); }
.rcv-phone .rcv-file { margin-inline: var(--space-1); }
.rcv-file-icon { flex: none; width: 20px; height: 20px; color: var(--primary-graphic); }
.rcv-file b { flex: 1; min-width: 0; overflow: hidden; font-weight: var(--weight-semibold); white-space: nowrap; text-overflow: ellipsis; }
.rcv-actions { display: flex; margin-top: var(--space-6); }
.rcv-btn { display: flex; align-items: center; justify-content: center; box-sizing: border-box; font-family: inherit; font-weight: var(--weight-bold); cursor: pointer; }
.rcv-btn:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.rcv-cancel { border: 1.5px solid var(--primary-graphic); background: transparent; color: var(--primary-text); }
/* Téléphone : « Remplacer » plein (fond --text) puis « Annuler », 56 px, toute la largeur. */
.rcv-phone .rcv-actions { flex-direction: column; gap: var(--rcv-10); }
.rcv-phone .rcv-btn { height: 56px; border-radius: var(--radius-pill); font-size: var(--rcv-btn-text); }
.rcv-phone .rcv-confirm { border: 0; background: var(--rcv-ink-bg); color: var(--rcv-ink-text); }
/* Ordinateur : à droite, « Annuler » puis « Remplacer » (bleu), 44 px. */
.rcv-desk .rcv-actions { justify-content: flex-end; gap: var(--rcv-10); }
.rcv-desk .rcv-btn { height: 44px; padding: 0 var(--space-4); border-radius: var(--radius-pill); font-size: var(--font-label); }
.rcv-desk .rcv-confirm { border: 0; background: var(--primary-graphic); color: var(--rcv-ink-text); }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .rcv { --rcv-grip: #4A443C; --rcv-ink-text: #171411; --rcv-body: var(--text-secondary); --rcv-scrim: rgba(23, 20, 17, 0.6); }
}
:root[data-theme="dark"] .rcv { --rcv-grip: #4A443C; --rcv-ink-text: #171411; --rcv-body: var(--text-secondary); --rcv-scrim: rgba(23, 20, 17, 0.6); }
</style>

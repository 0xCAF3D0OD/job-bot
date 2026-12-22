<script setup lang="ts">
import { computed } from "vue";

import Icone from "./Icone.vue";
import { useSombre } from "./useSombre";

// Une page vide (planches CandidaturesVide et CandidaturesVideAlertes du 22.12) : l'image de 260 px au milieu, le titre
// en 22 px très gras, un seul bouton plein de 48 px, puis « Autres pistes » : une carte à trait de 1,5 px, des lignes de
// 56 px avec leur icône de couleur et le chevron (ou la flèche en biais pour un lien qui sort de l'app).
export type Piste = { key: string; label: string; icon: string; tone: "bleu" | "vert" | "ambre"; href?: string; ariaLabel?: string; test?: string };
// `petite` : l'image de 161 px (planche EnvoyeesVide du 22.12) ; `mini` : celle de 117 px (planche RendezVousVide) ;
// sans pistes, pas de carte « Autres pistes ».
const props = defineProps<{ image: string; imageSombre?: string; title: string; action: string; actionIcon: string; busy?: boolean; pistes?: Piste[]; test?: string; petite?: boolean; mini?: boolean; actionTest?: string; actionStroke?: number }>();
const emit = defineEmits<{ action: []; piste: [key: string] }>();
const sombre = useSombre();
const src = computed(() => (sombre.value && props.imageSombre ? props.imageSombre : props.image));
</script>

<template>
  <div
    class="ui-vide"
    :data-test="test"
  >
    <img
      :class="['ui-vide-image', { petite: petite || mini, mini }]"
      :src="src"
      alt=""
      aria-hidden="true"
    >
    <h2 class="ui-vide-titre">
      {{ title }}
    </h2>
    <div class="ui-vide-actions">
      <button
        type="button"
        class="ui-vide-bouton"
        :aria-busy="busy || undefined"
        :disabled="busy"
        :data-test="actionTest ?? 'offers-none-action'"
        @click="emit('action')"
      >
        <Icone
          :name="actionIcon"
          :size="18"
          :stroke="actionStroke ?? 2.2"
        />{{ action }}
      </button>
    </div>
    <slot />
    <section
      v-if="pistes?.length"
      class="ui-vide-pistes"
      aria-labelledby="ui-vide-pistes-titre"
    >
      <h3
        id="ui-vide-pistes-titre"
        class="ui-vide-pistes-titre"
      >
        Autres pistes
      </h3>
      <div class="ui-vide-carte">
        <template
          v-for="piste in pistes"
          :key="piste.key"
        >
          <a
            v-if="piste.href"
            :href="piste.href"
            target="_blank"
            rel="noopener noreferrer"
            class="ui-vide-ligne"
            :aria-label="piste.ariaLabel"
            :data-test="piste.test"
          ><span :class="['ui-vide-icone', piste.tone]"><Icone
            :name="piste.icon"
            :size="22"
            :stroke="2"
          /></span><span class="ui-vide-libelle">{{ piste.label }}</span><Icone
            class="ui-vide-fin"
            name="lien-externe"
            :size="16"
          /></a>
          <button
            v-else
            type="button"
            class="ui-vide-ligne"
            :data-test="piste.test"
            @click="emit('piste', piste.key)"
          >
            <span :class="['ui-vide-icone', piste.tone]"><Icone
              :name="piste.icon"
              :size="22"
              :stroke="piste.tone === 'bleu' ? 2.4 : 2"
            /></span><span class="ui-vide-libelle">{{ piste.label }}</span><Icone
              class="ui-vide-fin"
              name="chevron-droite"
              :size="18"
            />
          </button>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ui-vide { flex: 1; min-height: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 var(--page-pad) var(--space-10); }
.ui-vide-image { display: block; width: var(--vide-image); height: auto; }
.ui-vide-image.petite { width: var(--vide-image-petite); }
.ui-vide-image.mini { width: var(--vide-image-mini); }
.ui-vide-titre { margin: var(--page-pad) 0 0; font-size: var(--title-sub); line-height: var(--vide-titre-lh); font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.ui-vide-actions { display: flex; flex-direction: column; gap: var(--space-3); margin-top: var(--space-6); width: 100%; max-width: var(--vide-max); }
.ui-vide-bouton {
  all: unset; box-sizing: border-box; height: var(--btn-tertiary); padding: 0 var(--space-6); border-radius: var(--target-half-l); background: var(--action);
  color: var(--on-action); font-size: var(--font-body); font-weight: var(--weight-bold); display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); cursor: pointer;
}
.ui-vide-bouton:focus-visible, .ui-vide-ligne:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.ui-vide-image.petite ~ .ui-vide-actions { max-width: var(--vide-action-petite); }
.ui-vide-pistes { width: 100%; max-width: var(--vide-max); margin-top: var(--vide-pistes-haut); text-align: left; }
.ui-vide-pistes-titre { margin: 0 0 var(--space-3); font-size: var(--font-body); line-height: var(--vide-pistes-lh); font-weight: var(--weight-bold); letter-spacing: normal; color: var(--text); }
.ui-vide-carte { background: var(--surface); border: var(--outline-w) solid var(--card-line); border-radius: var(--radius-card); overflow: hidden; }
.ui-vide-ligne {
  all: unset; box-sizing: content-box; display: flex; align-items: center; gap: var(--vide-ligne-gap); min-height: var(--vide-ligne); padding: 0 var(--space-4);
  color: var(--text); font-size: var(--font-label); font-weight: var(--weight-semibold); cursor: pointer;
}
.ui-vide-ligne + .ui-vide-ligne { border-top: 1px solid var(--surface-muted); }
.ui-vide-icone { display: flex; }
.ui-vide-icone.bleu { color: var(--primary-graphic); }
.ui-vide-icone.vert { color: var(--success); }
.ui-vide-icone.ambre { color: var(--pile-amber); }
.ui-vide-libelle { flex: 1; min-width: 0; }
.ui-vide-fin { color: var(--text-secondary); }
</style>

<script setup lang="ts">
// Une carte par groupe au téléphone, avec son entête (décision de Kevin du 22.12,
// docs/decisions/2026-12-22-1526-cartes-entete-telephone.md, points 1 à 3, 7 et 11) : d'un bord à l'autre, rayon 32 px en
// haut, la carte suivante recouvre 28 px de la précédente, ombre vers le haut, trait de 1 px en haut. L'entête (64 px,
// titre 22 px 800, nombre à droite, chevron pour replier) reste collé en haut de la zone qui défile tant que son groupe
// est à l'écran ; le groupe suivant le recouvre en montant (pas d'entêtes empilés). La dernière carte prend la hauteur
// restante. Commune à Offres, Envoyées, Rendez-vous, Notifications, Alertes e-mail et Compte.
import { onBeforeUnmount, onMounted, ref } from "vue";

import Icone from "./Icone.vue";

// La couleur de la carte (point 7 et 11) : gris clair par défaut, pêche pour un groupe qui demande d'agir, bleu pour les
// rendez-vous, blanc sur la page Offres (fond gris). Jamais une couleur en dur dans une page.
type TeinteGroupe = "gris" | "peche" | "bleu" | "blanc";

const props = withDefaults(
  defineProps<{
    titre: string;
    /** L'id du corps, lu par `aria-controls`. */
    id: string;
    compte?: string | null;
    teinte?: TeinteGroupe;
    /** Sans chevron ni bouton (Compte : rien à cacher dans une page de réglages). */
    repliable?: boolean;
    ouvert?: boolean;
    /** La dernière carte de la page : elle prend la hauteur restante, jusqu'à la barre du bas. */
    derniere?: boolean;
    /** L'ordre d'empilement : chaque carte passe au-dessus de la précédente. */
    couche?: number;
    test?: string;
  }>(),
  { compte: null, teinte: "gris", repliable: true, ouvert: true, derniere: false, couche: 1, test: undefined },
);
defineEmits<{ toggle: [] }>();

// L'entête collé : ses coins arrondis laissent voir ce qui passe dessous ; une fois collé en haut, le fond de la page
// remplit ces coins, pour qu'aucune ligne du groupe ne se voie derrière (planche CandidaturesDefilee).
const repere = ref<HTMLElement | null>(null);
const colle = ref(false);
let observateur: IntersectionObserver | null = null;
function zoneQuiDefile(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === "auto" || o === "scroll") return p;
  }
  return null;
}
onMounted(() => {
  const el = repere.value;
  if (!el || typeof IntersectionObserver === "undefined") return;
  const root = zoneQuiDefile(el);
  observateur = new IntersectionObserver(
    ([entree]) => {
      if (!entree) return;
      const haut = entree.rootBounds?.top ?? 0;
      colle.value = !entree.isIntersecting && entree.boundingClientRect.top < haut;
    },
    { root, threshold: 0 },
  );
  observateur.observe(el);
});
onBeforeUnmount(() => observateur?.disconnect());

const FONDS: Record<TeinteGroupe, [string, string]> = {
  gris: ["var(--card-muted)", "var(--tile-on-card)"],
  peche: ["var(--card-peach)", "var(--tile-on-tint)"],
  bleu: ["var(--card-blue)", "var(--tile-on-tint)"],
  blanc: ["var(--surface)", "var(--tile-muted)"],
};
const style = () => ({ zIndex: props.couche, "--carte-fond": FONDS[props.teinte][0], "--tuile-fond": FONDS[props.teinte][1] });
</script>

<template>
  <section
    :class="['ui-groupe', { derniere }]"
    :style="style()"
    :aria-label="titre"
    :data-test="test"
    :data-teinte="teinte"
  >
    <span
      ref="repere"
      class="ui-groupe-repere"
      aria-hidden="true"
    />
    <div :class="['ui-groupe-entete', { colle }]">
      <div class="ui-groupe-entete-carte">
        <h2 class="ui-groupe-titre">
          <button
            v-if="repliable"
            type="button"
            class="ui-groupe-bouton"
            :aria-expanded="ouvert"
            :aria-controls="id"
            data-test="groupe-entete"
            @click="$emit('toggle')"
          >
            <span class="ui-groupe-nom">{{ titre }}</span>
            <span
              v-if="compte"
              class="ui-groupe-compte"
            >{{ compte }}</span>
            <span class="ui-groupe-chevron">
              <Icone
                name="chevron-haut"
                :size="18"
                :class="['ui-groupe-chevron-icone', { ferme: !ouvert }]"
              />
            </span>
          </button>
          <span
            v-else
            class="ui-groupe-bouton fixe"
          >
            <span class="ui-groupe-nom">{{ titre }}</span>
            <span
              v-if="compte"
              class="ui-groupe-compte"
            >{{ compte }}</span>
          </span>
        </h2>
        <slot name="entete" />
      </div>
    </div>
    <div
      :id="id"
      class="ui-groupe-corps"
      :hidden="repliable && !ouvert"
    >
      <slot />
    </div>
    <div
      class="ui-groupe-pied"
      aria-hidden="true"
    />
  </section>
</template>

<style>
/* Les jetons des cartes à entête (décision de Kevin du 22.12, points 1, 7 et 11, validés tels quels le 22.12) : chargés
   avec la première carte, seulement par les pages du téléphone qui s'en servent ; le reste de l'app ne change pas (le
   CSS commun est à sa limite de poids sur Bilan). */
:root {
  --band-radius: 32px;
  --groupe-over: 28px;
  --groupe-entete: 64px;
  --groupe-pied: 48px;
  --groupe-pied-dernier: 64px;
  --groupe-titre: 22px;
  --groupe-titre-lh: 28px;
  --ligne-tuile: 76px;
  --ligne-moyenne: 68px;
  --ligne-retrait-icone: 58px;
  --motion-chevron: 300ms;
  --bg-liste: #FFFFFF;
  --card-muted: #F6F6F6;
  --card-peach: #F9F1EC;
  --card-blue: #F0F2F9;
  --line-muted: #E2E2DF;
  --rail: #EDEDEB;
  --tile-muted: #F1F1EF;
  --tile-on-card: #FFFFFF;
  --tile-on-tint: #FFFFFF;
  --pressed: rgba(36,69,194,.08);
  --card-up-shadow: 0 -4px 10px rgba(27,31,42,.04);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
  --bg-liste: #171411; --card-muted: #221E1A; --card-peach: #2A211B; --card-blue: #1F2436; --line-muted: #38322B; --rail: #171411;
  --tile-muted: #2C2722; --tile-on-card: #2C2722; --tile-on-tint: #221E1A; --pressed: rgba(125,149,255,.14);
  --card-up-shadow: 0 -4px 10px rgba(0,0,0,.25);
  }
}
:root[data-theme="dark"] {
  --bg-liste: #171411; --card-muted: #221E1A; --card-peach: #2A211B; --card-blue: #1F2436; --line-muted: #38322B; --rail: #171411;
  --tile-muted: #2C2722; --tile-on-card: #2C2722; --tile-on-tint: #221E1A; --pressed: rgba(125,149,255,.14);
  --card-up-shadow: 0 -4px 10px rgba(0,0,0,.25);
}
</style>

<style scoped>
.ui-groupe {
  position: relative; flex: none; display: flex; flex-direction: column; color: var(--text);
  background: var(--carte-fond); border-radius: var(--band-radius) var(--band-radius) 0 0;
}
.ui-groupe + .ui-groupe { margin-top: calc(-1 * var(--groupe-over)); }
.ui-groupe.derniere { flex: 1 0 auto; }
.ui-groupe-repere { position: absolute; top: 0; left: 0; width: 1px; height: 1px; pointer-events: none; }
/* L'entête collé dans la zone qui défile : il porte le trait du haut, l'ombre et les coins de la carte. */
.ui-groupe-entete { position: sticky; top: 0; z-index: 1; }
.ui-groupe-entete.colle { background: var(--groupe-page, var(--bg-liste)); }
.ui-groupe-entete-carte {
  display: flex; align-items: center; gap: var(--space-2); padding: 0 var(--space-5);
  background: var(--carte-fond); border-top: 1px solid var(--line-muted); border-radius: var(--band-radius) var(--band-radius) 0 0;
  box-shadow: var(--card-up-shadow);
}
.ui-groupe-titre { flex: 1; min-width: 0; margin: 0; font: inherit; letter-spacing: normal; }
.ui-groupe-bouton {
  all: unset; box-sizing: border-box; width: 100%; height: var(--groupe-entete); display: flex; align-items: center; gap: var(--space-2);
  color: var(--text); cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.ui-groupe-bouton.fixe { cursor: auto; }
.ui-groupe-bouton:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; border-radius: var(--radius-sm); }
.ui-groupe-nom {
  flex: 1; min-width: 0; text-align: left; font-size: var(--groupe-titre); line-height: var(--groupe-titre-lh); font-weight: var(--weight-heavy);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-groupe-compte { flex: none; font-size: var(--font-small); font-weight: var(--weight-semibold); color: var(--text-secondary); }
.ui-groupe-chevron {
  flex: none; width: var(--target-min); height: var(--target-min); margin-right: calc(-1 * var(--space-3));
  display: flex; align-items: center; justify-content: center; color: var(--chevron);
}
.ui-groupe-chevron-icone { transition: transform var(--motion-chevron) var(--ease-soft); }
.ui-groupe-chevron-icone.ferme { transform: rotate(180deg); }
.ui-groupe-corps { display: flex; flex-direction: column; }
.ui-groupe-pied { flex: none; height: var(--groupe-pied); }
.ui-groupe.derniere .ui-groupe-pied { height: var(--groupe-pied-dernier); }
@media (prefers-reduced-motion: reduce) { .ui-groupe-chevron-icone { transition: none; } }
</style>

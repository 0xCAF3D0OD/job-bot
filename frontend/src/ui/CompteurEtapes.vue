<script setup lang="ts">
// Le compteur unique des premiers pas (planche PremiersPasCompteur du 29.12) : 4 points reliés, « Étape N sur 4 » dessous.
// Point fait bleu de 12 px et trait plein ; point courant pêche de 16 px dans un anneau de la couleur du fond ; point à
// venir gris, trait pointillé. `inverse` : sur l'en-tête bleu de « Ton CV » (planches OnboardingCV*), en blanc.
withDefaults(defineProps<{ etape: number; total?: number; inverse?: boolean }>(), { total: 4 });
</script>

<template>
  <div
    class="ui-compteur"
    :class="{ inverse }"
  >
    <div
      class="ui-compteur-points"
      role="img"
      :aria-label="`Étape ${etape} sur ${total}`"
      data-test="compteur-etapes"
    >
      <template
        v-for="i in total"
        :key="i"
      >
        <span
          v-if="i > 1"
          class="ui-compteur-trait"
          :class="{ fait: i <= etape }"
        />
        <span
          class="ui-compteur-point"
          :class="i < etape ? 'fait' : i === etape ? 'courant' : ''"
        />
      </template>
    </div>
    <p
      class="ui-compteur-texte"
      aria-hidden="true"
    >
      Étape {{ etape }} sur {{ total }}
    </p>
  </div>
</template>

<style scoped>
.ui-compteur {
  --ui-compteur-2: 2px; --ui-compteur-16: 16px;
  --ui-compteur-attente: var(--tile-dash); --ui-compteur-plein: var(--primary-graphic); --ui-compteur-anneau: var(--bg); --ui-compteur-texte: var(--text-secondary);
  padding: var(--space-1) var(--space-6) 0;
}
.ui-compteur.inverse {
  --ui-compteur-attente: color-mix(in srgb, var(--on-primary) 32%, transparent); --ui-compteur-plein: var(--on-primary);
  --ui-compteur-anneau: var(--primary); --ui-compteur-texte: var(--on-primary);
}
.ui-compteur-points { display: flex; align-items: center; height: 16px; }
.ui-compteur-point { flex: none; width: 12px; height: 12px; border-radius: var(--radius-pill); background: var(--ui-compteur-attente); }
.ui-compteur-point.fait { background: var(--ui-compteur-plein); }
.ui-compteur-point.courant { width: 16px; height: 16px; background: var(--spark); box-shadow: 0 0 0 3px var(--ui-compteur-anneau); }
.ui-compteur-trait {
  flex: 1; height: 3px; margin: 0 var(--space-1); border-radius: var(--ui-compteur-2);
  background: repeating-linear-gradient(90deg, var(--ui-compteur-attente) 0 6px, transparent 6px 10px);
}
.ui-compteur-trait.fait { background: var(--ui-compteur-plein); }
.ui-compteur-texte { margin: var(--space-2) 0 0; font-size: var(--label-caps); line-height: var(--ui-compteur-16); font-weight: var(--weight-bold); color: var(--ui-compteur-texte); }
</style>

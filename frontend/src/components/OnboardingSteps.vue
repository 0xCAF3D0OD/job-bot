<script setup lang="ts">
// L'indicateur d'étapes de l'en-tête des premiers pas sur ordinateur (décision de Kevin du 02.12.2026,
// docs/decisions/2026-12-02-1106-entete-onboarding-points-relies.md ; planche OnboardingOrdinateurEtape3 du lot 5,
// docs/maquette/2026-12-02) : 150 px, des points de 12 px reliés par des traits de 3 px (4 px de part et d'autre),
// l'étape en cours en point de 16 px couleur étincelle, entouré de 3 px du fond. Les étapes faites et les traits qui y
// mènent à la couleur principale. Les étapes à venir (Kevin, 02.12 ; planches OnboardingOrdinateurAlertePile3Expire) :
// point gris de 12 px #DCD8CE (sombre #4A443C), trait pointillé 6 px plein / 4 px vide de la même couleur.
// Un seul composant pour tous les écrans OnboardingOrdinateur*.
const props = withDefaults(defineProps<{ step: number; total?: number }>(), { total: 4 });
</script>

<template>
  <span
    class="onb-steps"
    role="progressbar"
    :aria-label="`Étape ${props.step} sur ${props.total}`"
    aria-valuemin="1"
    :aria-valuemax="props.total"
    :aria-valuenow="props.step"
    data-test="welcome-dots"
  >
    <template
      v-for="i in props.total"
      :key="i"
    >
      <span
        v-if="i > 1"
        :class="['onb-steps-line', { on: i <= props.step }]"
      />
      <span :class="['onb-steps-dot', { on: i < props.step, current: i === props.step }]" />
    </template>
  </span>
</template>

<style>
.onb-steps { --onb-w: 150px; --onb-h: 16px; --onb-dot: 12px; --onb-current: 16px; --onb-line: 3px; --onb-ring: 3px; --onb-gap: 4px; --onb-start: 12px; --onb-dash: 6px; --onb-space: 10px;
  flex: none; box-sizing: border-box; display: flex; align-items: center; width: var(--onb-w); height: var(--onb-h); margin-left: var(--onb-start); }
.onb-steps-dot { flex: none; width: var(--onb-dot); height: var(--onb-dot); border-radius: var(--radius-pill); background: var(--step-todo); }
.onb-steps-dot.on { background: var(--primary-graphic); }
.onb-steps-dot.current { width: var(--onb-current); height: var(--onb-current); background: var(--spark); box-shadow: 0 0 0 var(--onb-ring) var(--bg); }
.onb-steps-line { flex: 1; height: var(--onb-line); margin: 0 var(--onb-gap); border-radius: var(--radius-pill);
  background: repeating-linear-gradient(90deg, var(--step-todo) 0 var(--onb-dash), transparent var(--onb-dash) var(--onb-space)); }
.onb-steps-line.on { background: var(--primary-graphic); }
</style>

<script setup lang="ts">
// La barre des premiers pas en points reliés (Kevin, 2.12.2026, LISEZMOI du paquet alerte_pile_complet, décisions 1 et 2) :
// une étape faite = point bleu de 12 px et trait plein jusqu'au suivant ; l'étape en cours = point pêche de 16 px dans un
// anneau de la couleur du fond ; une étape à venir = point gris de 12 px, trait pointillé. Téléphone : 7 points (les 6
// questions puis l'alerte) ; ordinateur : 4 points, en haut à droite. role="img" et « Étape N sur T ».
defineProps<{ current: number; total: number }>();
</script>

<template>
  <div
    class="od"
    role="img"
    :aria-label="`Étape ${current} sur ${total}`"
    data-test="onboarding-dots"
  >
    <template
      v-for="i in total"
      :key="i"
    >
      <span
        v-if="i > 1"
        :class="['od-line', { on: i <= current }]"
      />
      <span :class="['od-dot', i < current ? 'done' : i === current ? 'now' : 'next']" />
    </template>
  </div>
</template>

<style>
.od { --od-dot: 12px; --od-now: 16px; --od-line: 3px; --od-gap: 4px; --od-r: 2px; display: flex; align-items: center; height: var(--od-now); }
.od-dot { flex: none; width: var(--od-dot); height: var(--od-dot); border-radius: 50%; background: var(--pile-mute); }
.od-dot.done { background: var(--primary-graphic); }
.od-dot.now { width: var(--od-now); height: var(--od-now); background: var(--spark); box-shadow: 0 0 0 3px var(--bg); }
.od-line { flex: 1; height: var(--od-line); margin: 0 var(--od-gap); border-radius: var(--od-r); background: repeating-linear-gradient(90deg, var(--pile-mute) 0 6px, transparent 6px 10px); }
.od-line.on { background: var(--primary-graphic); }
</style>

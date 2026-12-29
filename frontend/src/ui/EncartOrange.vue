<script setup lang="ts">
// L'encart orange des messages qui durent (planches OnboardingAlerte4AttenteLongue, …CodeExpire, …BoiteMuette du 29.12) :
// le titre en gras sur sa ligne, puis ce qu'il faut faire ; annoncé (role="status").
defineProps<{ titre: string }>();
</script>

<template>
  <div
    role="status"
    class="ui-encart-orange"
  >
    <b>{{ titre }}</b><slot />
  </div>
</template>

<style scoped>
.ui-encart-orange {
  --ui-encart-20: 20px;
  margin-top: var(--space-3); padding: var(--space-3) var(--space-4); border-radius: var(--space-4); background: var(--warning-box-bg);
  border: 1px solid var(--warning-box-line); color: var(--warning-box-text); font-size: var(--font-small); line-height: var(--ui-encart-20);
}
.ui-encart-orange b { display: block; font-weight: var(--weight-bold); }
</style>

<script setup lang="ts">
import { inject, unref } from "vue";
import { RouterView, viewDepthKey, type RouteLocationNormalizedLoaded } from "vue-router";
import KeptPage from "./KeptPage.vue";

// Le RouterView des onglets (Kevin, 30.11.2026, option « garder la page vue + squelette direct ») : Aujourd'hui,
// Candidatures et Bilan, avec leurs onglets, restent montés quand on change d'onglet. Au retour, la page vue
// s'affiche tout de suite, à la même position, et ses données se mettent à jour sans bouger (onReturn).
// Les autres pages (Préparer, Réglages, Profil…) se montent et se démontent comme avant.
const depth = unref(inject(viewDepthKey, 0));
function page(route: RouteLocationNormalizedLoaded): string | null {
  const record = route.matched[depth];
  return record && (record.meta.tab !== undefined || record.meta.keep) ? record.path : null;
}
</script>

<template>
  <RouterView v-slot="{ Component, route }">
    <KeepAlive
      :include="['KeptPage']"
      :max="12"
    >
      <KeptPage
        v-if="Component && page(route)"
        :key="page(route)!"
      >
        <component :is="Component" />
      </KeptPage>
      <component
        :is="Component"
        v-else
      />
    </KeepAlive>
  </RouterView>
</template>

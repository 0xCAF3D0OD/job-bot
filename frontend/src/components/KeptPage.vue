<script setup lang="ts">
import { inject, onActivated, onDeactivated, provide, ref, shallowReactive, shallowRef, watch } from "vue";
import {
  matchedRouteKey,
  routeLocationKey,
  routerViewLocationKey,
  START_LOCATION,
  useRouter,
  type RouteLocationNormalizedLoaded,
} from "vue-router";

import { KEPT_HERE } from "../composables/useReturn";

// Une page gardée en mémoire au changement d'onglet (Kevin, 30.11.2026) : elle ne voit l'adresse que tant que
// l'adresse est la sienne. Partie (cachée par KeepAlive), elle garde la dernière : ses `watch` sur la route ne
// partent pas pendant qu'une autre page est ouverte, et son RouterView ne cherche pas à afficher l'autre page.
const router = useRouter();
const record = inject(matchedRouteKey)?.value;
const shown = shallowRef<RouteLocationNormalizedLoaded>(router.currentRoute.value);
watch(
  router.currentRoute,
  (to) => {
    if (record && to.matched.includes(record)) shown.value = to;
  },
  { flush: "sync" },
);
const route = {} as RouteLocationNormalizedLoaded;
for (const key in START_LOCATION) {
  Object.defineProperty(route, key, { get: () => shown.value[key as keyof RouteLocationNormalizedLoaded], enumerable: true });
}
provide(routeLocationKey, shallowReactive(route));
provide(routerViewLocationKey, shown);
const here = ref(true);
onActivated(() => (here.value = true));
onDeactivated(() => (here.value = false));
provide(KEPT_HERE, here);
</script>

<template>
  <slot />
</template>

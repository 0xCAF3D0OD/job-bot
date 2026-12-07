<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useId, watch } from "vue";

import AppIcon from "./AppIcon.vue";

// Panneau latéral (docs/32 §2.2) : le contenu long et secondaire glisse depuis la droite,
// la page dessous ne bouge pas. Fermeture par la croix, Échap ou clic à côté. Le contenu reste
// monté une fois la page ouverte (comptes, formulaires en cours).
// `modeless` (maquette du 8 novembre, docs/143, D24) : les panneaux de l'en-tête sur ordinateur (cloche, compte,
// Assistant). Sans voile, sous l'en-tête, coin haut gauche arrondi, ombre --shadow-panel, entrée ja-slide-r ; la page
// reste utilisable. Focus sur le titre à l'ouverture ; la fermeture (croix, Échap, clic à l'extérieur) passe par
// useDismissLayer, qui rend le focus au déclencheur. `role="complementary"`.
// `subtitle` (planche PreparerOrdinateurCoordonnees) : une phrase sous le titre, dans la tête du panneau.
// `eyebrow` (planche AlertesOrdinateurSite) : une ligne en capitales au-dessus du titre (« Site 1 sur 5 »).
// Le pied (`footer`) reste en bas du panneau, sous un trait, quand le contenu défile.
const props = withDefaults(
  defineProps<{ open: boolean; title: string; modeless?: boolean; width?: 420 | 480; closeLabel?: string; eyebrow?: string; panelClass?: string; subtitle?: string }>(),
  {
  modeless: false,
  width: 420,
  closeLabel: "Fermer",
  eyebrow: "",
  panelClass: "",
  subtitle: "",
  },
);
const emit = defineEmits<{ close: [] }>();
const titleId = useId();
const heading = ref<HTMLElement | null>(null);
// Sous l'en-tête : le haut du panneau suit le bas de l'en-tête (et du bandeau de la démo, s'il est là).
const top = ref(0);
function measureTop(): void {
  const header = document.querySelector<HTMLElement>("[data-test=app-header]");
  top.value = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
}

const closeButton = ref<HTMLButtonElement | null>(null);
const aside = ref<HTMLElement | null>(null);
const self = Symbol("side-panel");
let returnTo: HTMLElement | null = null;
let locked = false;

// La page derrière ne défile plus tant qu'un panneau est ouvert (retour du 2026-10-15) :
// sa barre de défilement n'a pas de sens à côté du panneau.
function lockPage(lock: boolean): void {
  if (lock === locked) return;
  locked = lock;
  const index = openStack.indexOf(self);
  if (lock && index < 0) openStack.push(self);
  if (!lock && index >= 0) openStack.splice(index, 1);
  document.documentElement.classList.toggle("side-open", openStack.length > 0);
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Tab et Maj+Tab restent dans le panneau ouvert (fenêtre modale).
function trapFocus(event: KeyboardEvent): void {
  const items = [...(aside.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !aside.value?.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !aside.value?.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

// Seul le panneau du dessus réagit au clavier : Échap ferme celui-là, pas ceux d'en dessous
// ni l'offre ouverte dans la page.
function onKey(event: KeyboardEvent): void {
  if (openStack[openStack.length - 1] !== self) return;
  if (event.key === "Escape") {
    if (event.defaultPrevented) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    emit("close");
  } else if (event.key === "Tab") trapFocus(event);
}

function restoreFocus(): void {
  returnTo?.focus?.();
  returnTo = null;
}

watch(
  () => props.open,
  async (open) => {
    if (props.modeless) {
      if (open) modelessOpen.add(self);
      else modelessOpen.delete(self);
      setPageInert();
      if (open) {
        measureTop();
        await nextTick();
        (heading.value ?? aside.value?.querySelector<HTMLElement>("h2"))?.focus({ preventScroll: true });
      }
      return;
    }
    lockPage(open);
    if (open) {
      returnTo = document.activeElement as HTMLElement | null;
      document.addEventListener("keydown", onKey);
      await nextTick();
      closeButton.value?.focus();
    } else {
      document.removeEventListener("keydown", onKey);
      restoreFocus();
    }
  },
  { immediate: true },
);
// Panneau monté avec `v-if … open` puis démonté : le focus revient aussi à son point de départ.
onBeforeUnmount(() => {
  if (props.modeless) {
    modelessOpen.delete(self);
    setPageInert();
    return;
  }
  document.removeEventListener("keydown", onKey);
  lockPage(false);
  restoreFocus();
});
</script>

<script lang="ts">
// Panneaux ouverts, du plus ancien au plus récent : le dernier est celui du dessus.
const openStack: symbol[] = [];

// Panneau sans voile ouvert (cloche, compte, Assistant) : la couche transparente couvre la page, que la souris ne peut
// plus atteindre sans fermer le panneau. Le clavier suit : la page et le pied deviennent inertes, Tab ne va plus
// sur des liens cachés derrière le panneau (WCAG 2.4.11, audit E6) ; l'en-tête et le panneau restent atteignables (le
// bandeau de la démo suit la page).
const modelessOpen = new Set<symbol>();
function setPageInert(): void {
  const inert = modelessOpen.size > 0;
  document.querySelectorAll<HTMLElement>("#contenu, [data-test=app-footer], [data-test=demo-banner]").forEach((e) => (e.inert = inert));
}
</script>

<template>
  <Teleport
    v-if="modeless"
    to="body"
  >
    <section
      v-if="open"
      ref="aside"
      :class="['side-panel-modeless', `side-panel-${width}`]"
      role="complementary"
      :aria-labelledby="titleId"
      :style="{ top: `${top}px` }"
      data-test="side-panel"
    >
      <header class="side-panel-modeless-head">
        <slot
          name="head"
          :title-id="titleId"
        >
          <h2
            :id="titleId"
            ref="heading"
            tabindex="-1"
          >
            {{ title }}
          </h2>
        </slot>
        <slot name="head-actions" />
        <button
          type="button"
          class="icon-button icon-only side-panel-close"
          :aria-label="closeLabel"
          :data-label="closeLabel"
          data-test="side-close"
          @click="emit('close')"
        >
          <AppIcon name="close" />
        </button>
      </header>
      <div class="side-panel-modeless-body">
        <slot />
      </div>
      <footer
        v-if="$slots.footer"
        class="side-panel-modeless-foot"
      >
        <slot name="footer" />
      </footer>
    </section>
  </Teleport>
  <Teleport
    v-else
    to="body"
  >
    <Transition
      name="side-fade"
      appear
    >
      <div
        v-show="open"
        class="side-backdrop"
        data-test="side-backdrop"
        @click="emit('close')"
      />
    </Transition>
    <Transition
      name="side-slide"
      appear
    >
      <div
        v-show="open"
        ref="aside"
        :class="['side-panel', panelClass, { 'side-panel-480': width === 480 }]"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
        data-test="side-panel"
      >
        <header class="side-panel-head">
          <div
            v-if="eyebrow || subtitle"
            class="side-panel-titles"
          >
            <p
              v-if="eyebrow"
              class="side-panel-eyebrow"
            >
              {{ eyebrow }}
            </p>
            <h2>{{ title }}</h2>
            <p
              v-if="subtitle"
              class="side-panel-subtitle"
            >
              {{ subtitle }}
            </p>
          </div>
          <h2 v-else>
            {{ title }}
          </h2>
          <!-- Une action à côté du titre (planche BilanOrdinateurFiche : « Ouvrir Job-Room »). -->
          <slot name="head-actions" />
          <!-- Le bouton de IconButton (docs/101), écrit ici pour garder la référence du focus. -->
          <button
            ref="closeButton"
            type="button"
            class="icon-button icon-only side-panel-close"
            aria-label="Fermer"
            data-label="Fermer"
            data-test="side-close"
            @click="emit('close')"
          >
            <AppIcon name="close" />
          </button>
        </header>
        <slot name="top" />
        <div class="side-panel-body">
          <slot />
        </div>
        <footer
          v-if="$slots.footer"
          class="side-panel-foot"
        >
          <slot name="footer" />
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

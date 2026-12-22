<script setup lang="ts">
import type { InboxItem } from "../api/client";
import { useCarteNotification } from "../composables/useCarteNotification";
import { timeInCard } from "../lib/dates/dates";
import FeuilleNotification from "./FeuilleNotification.vue";
import { FORMES_NOTIFICATION } from "./formesNotification";
import Icone from "./Icone.vue";
import LigneNotification from "./LigneNotification.vue";
import { iconeNotification } from "./iconeNotification";

// Une notification au téléphone (planches Notifications, NotificationsGlisser et NotificationsArchivee du 22.12) : sa
// feuille, sa ligne et le « ⋯ » de 44 px à 4 px du bord. Glisser vers la gauche découvre la bande foncée « Archiver »
// (ce n'est pas un bouton : le « ⋯ » est l'équivalent sans geste). `hint` : la première visite, la ligne se décale de
// 44 px puis un anneau de 48 px se pose deux fois en son centre (rien en mouvement réduit).
// La logique (glisser, appui long, sortie) : composables/useCarteNotification.ts, la même qu'avant.
const props = withDefaults(defineProps<{ item: InboxItem; hint?: boolean; fin?: boolean; layer: number }>(), { hint: false, fin: false });
const emit = defineEmits<{ open: [item: InboxItem]; actions: [item: InboxItem]; archive: [item: InboxItem]; hinted: [] }>();
const { unread, text, kind, root, offset, dragging, leaving, onPointerDown, onPointerMove, onPointerUp, onClickCapture } = useCarteNotification(props, emit);
// `root` : la référence du gabarit (ref="root").
void root;
</script>

<template>
  <FeuilleNotification
    :unread="unread"
    :fin="fin"
    :layer="layer"
  >
    <div
      ref="root"
      :class="['ui-carte-notif', { dragging, leaving }]"
      data-test="notification-item"
    >
      <span
        class="ui-carte-notif-bande"
        aria-hidden="true"
        data-test="notification-swipe-band"
      ><span
        class="ui-carte-notif-archiver"
        :style="offset ? { width: `${-offset}px` } : undefined"
      ><Icone
        :formes="FORMES_NOTIFICATION"
        name="archive"
        :size="22"
        :stroke="2"
      />Archiver</span></span>
      <div
        :class="['ui-carte-notif-glisse', { indice: hint }]"
        :style="offset ? { transform: `translateX(${offset}px)` } : undefined"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
        @click.capture="onClickCapture"
        @contextmenu.prevent
      >
        <LigneNotification
          :to="item.link || null"
          :icon="iconeNotification(kind.icon)"
          :late="kind.late"
          :title="item.title"
          :line="text"
          :time="timeInCard(item.created_at)"
          :unread="unread"
          test="notification"
          @click="emit('open', item)"
        />
        <button
          type="button"
          class="ui-carte-notif-plus notif-card-more"
          :aria-label="`Plus d’actions : ${item.title}`"
          aria-haspopup="dialog"
          data-test="notification-more"
          @click="emit('actions', item)"
        >
          <Icone
            :formes="FORMES_NOTIFICATION"
            name="points"
            :size="20"
          />
        </button>
        <span
          v-if="hint"
          class="ui-carte-notif-anneau"
          aria-hidden="true"
          data-test="notification-hint"
          @animationend="emit('hinted')"
        />
      </div>
    </div>
  </FeuilleNotification>
</template>

<style scoped>
/* La bande « Archiver » derrière la ligne : le fond du glisser, coins de 26 px en haut ; l'étiquette (icône de 22 px et
   « Archiver » 13 px gras) au centre de la part découverte, au moins 44 px. */
.ui-carte-notif { position: relative; background: var(--swipe-discard); border-radius: var(--notif-bande-r) var(--notif-bande-r) 0 0; touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.ui-carte-notif-bande { position: absolute; inset: 0; display: flex; justify-content: flex-end; pointer-events: none; }
.ui-carte-notif-archiver {
  box-sizing: border-box; width: var(--target-min); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-1);
  color: var(--swipe-text); font-size: var(--label-caps); font-weight: var(--weight-bold);
}
.ui-carte-notif-glisse { position: relative; background: var(--notif-fond, var(--surface)); transition: transform var(--t-fast) var(--ease-soft); }
:global(.ui-feuille-notif.unread) .ui-carte-notif-glisse { --notif-fond: var(--notif-non-lue-bg); }
.ui-carte-notif.dragging .ui-carte-notif-glisse { transition: none; }
.ui-carte-notif.leaving .ui-carte-notif-glisse { transition: transform var(--notif-sortie) var(--ease-soft); }
.ui-carte-notif-plus {
  all: unset; position: absolute; right: var(--space-1); top: 50%; transform: translateY(-50%); box-sizing: border-box; width: var(--target-min);
  height: var(--target-min); display: flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); color: var(--text-secondary); cursor: pointer;
}
.ui-carte-notif-plus:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
/* L'indice de la première visite (planche Notifications) : la ligne se décale de 44 px, puis l'anneau de 48 px. */
.ui-carte-notif-glisse.indice { animation: ui-notif-decale var(--notif-indice) var(--ease-soft) var(--notif-indice-attente) 1 both; }
.ui-carte-notif-anneau {
  position: absolute; left: 50%; top: 50%; box-sizing: border-box; width: var(--btn-tertiary); height: var(--btn-tertiary);
  margin: calc(-1 * var(--btn-tertiary) / 2) 0 0 calc(-1 * var(--btn-tertiary) / 2); border: var(--notif-anneau-w) solid var(--primary-graphic);
  border-radius: var(--radius-pill); opacity: 0; pointer-events: none; animation: ui-notif-anneau var(--notif-anneau) ease-out var(--notif-anneau-attente) 2 both;
}
@keyframes ui-notif-decale { 0%, 100% { transform: none; } 35%, 55% { transform: translateX(calc(-1 * var(--target-min))); } }
@keyframes ui-notif-anneau { 0% { opacity: 0; transform: scale(.4); } 15% { opacity: .9; } 70% { opacity: .9; transform: scale(1); } 100% { opacity: 0; transform: scale(1.15); } }
@media (prefers-reduced-motion: reduce) {
  .ui-carte-notif-glisse, .ui-carte-notif-glisse.indice { animation: none; transition: none; }
  .ui-carte-notif-anneau { display: none; }
}
</style>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";

import type { InboxItem } from "../api/client";
import { useCarteNotification } from "../composables/useCarteNotification";
import { timeInCard } from "../lib/dates/dates";
import { FORMES_NOTIFICATION } from "./formesNotification";
import GroupRow from "./GroupRow.vue";
import Icone from "./Icone.vue";
import { iconeNotification } from "./iconeNotification";

// Une notification au téléphone, ligne d'une carte de groupe (planches Notifications, NotificationsGlisser et
// NotificationsArchivee du paquet du 22.12 soir ; décision de Kevin du 22.12, « cartes à entête ») : la ligne de 68 px
// (GroupRow) avec l'icône du type de 24 px, le titre (700 non lue, 500 lue), « phrase, heure » dessous, le point bleu de
// 8 px des non lues, et le « ⋯ » de 44 px à 4 px du bord. Glisser vers la gauche découvre la bande foncée « Archiver »
// (ce n'est pas un bouton : le « ⋯ » est l'équivalent sans geste). `hint` : la première visite, la ligne se décale de
// 44 px puis un anneau de 48 px se pose deux fois en son centre (rien en mouvement réduit).
// La logique (glisser, appui long, sortie) : composables/useCarteNotification.ts, la même qu'avant.
const props = withDefaults(defineProps<{ item: InboxItem; hint?: boolean }>(), { hint: false });
const emit = defineEmits<{ open: [item: InboxItem]; actions: [item: InboxItem]; archive: [item: InboxItem]; hinted: [] }>();
const { unread, text, kind, root, offset, dragging, leaving, onPointerDown, onPointerMove, onPointerUp, onClickCapture } = useCarteNotification(props, emit);
// `root` : la référence du gabarit (ref="root").
void root;

const router = useRouter();
const href = computed(() => (props.item.link ? router.resolve(props.item.link).href : undefined));
// Toucher la ligne la marque lue, puis ouvre sa page quand elle en a une.
function ouvrir(): void {
  emit("open", props.item);
  if (props.item.link) void router.push(props.item.link);
}
</script>

<template>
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
      <GroupRow
        :href="href"
        :class="['ui-carte-notif-ligne', { lue: !unread, unread }]"
        retrait="icone"
        taille="moyenne"
        :trait="false"
        :titre="item.title"
        test="notification"
        draggable="false"
        @select="ouvrir"
      >
        <template #debut>
          <span
            v-if="unread"
            class="visually-hidden"
            data-test="unread-label"
          >Non lue, </span>
          <span
            v-if="unread"
            class="ui-carte-notif-point"
            aria-hidden="true"
            data-test="unread-dot"
          />
          <Icone
            :formes="FORMES_NOTIFICATION"
            :name="iconeNotification(kind.icon)"
            :stroke="2"
            :class="['ui-carte-notif-icone', { late: kind.late }]"
            :data-icon="iconeNotification(kind.icon)"
          />
        </template>
        <template #sous>
          <span
            v-if="text"
            class="ui-carte-notif-phrase"
          ><span class="visually-hidden">, </span>{{ text }}</span><span class="ui-carte-notif-heure"><span
            v-if="text"
            aria-hidden="true"
          >, </span><span
            v-else
            class="visually-hidden"
          >, </span>{{ timeInCard(item.created_at) }}</span>
        </template>
      </GroupRow>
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
</template>

<style scoped>
/* La bande « Archiver » derrière la ligne, au même endroit qu'elle ; l'étiquette (icône de 22 px et « Archiver » 13 px
   gras) au centre de la part découverte, au moins 44 px. La ligne est opaque (couleur de sa carte) : la bande ne se voit
   qu'en glissant. */
.ui-carte-notif { position: relative; background: var(--swipe-discard); touch-action: pan-y; user-select: none; -webkit-user-select: none; }
.ui-carte-notif-bande { position: absolute; inset: 0; display: flex; justify-content: flex-end; pointer-events: none; }
.ui-carte-notif-archiver {
  box-sizing: border-box; width: var(--target-min); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-1);
  color: var(--swipe-text); font-size: var(--label-caps); font-weight: var(--weight-bold);
}
.ui-carte-notif-glisse { position: relative; background: var(--carte-fond, var(--card-muted)); transition: transform var(--t-fast) var(--ease-soft); }
.ui-carte-notif.dragging .ui-carte-notif-glisse { transition: none; }
.ui-carte-notif.leaving .ui-carte-notif-glisse { transition: transform var(--notif-sortie) var(--ease-soft); }
/* 60 px à droite pour le « ⋯ » ; le titre 500 une fois lue (700 non lue, celui de la ligne). */
.ui-carte-notif-glisse .ui-carte-notif-ligne { padding-right: var(--notif-ligne-fin); -webkit-user-drag: none; }
.ui-carte-notif-ligne.lue :deep(.ui-ligne-titre) { font-weight: var(--weight-medium); }
/* 2 px entre le titre et sa 2e ligne : la ligne fait 68 px (planche Notifications). */
.ui-carte-notif-ligne :deep(.ui-ligne-textes) { gap: var(--hairline-2); }
/* Le point des non lues (point 12 de la décision) : 8 px bleu, à 6 px du bord, au milieu de la ligne. */
.ui-carte-notif-point {
  position: absolute; left: calc(var(--space-1) + var(--hairline-2)); top: 50%; width: var(--space-2); height: var(--space-2); margin-top: calc(-1 * var(--space-1));
  border-radius: var(--radius-pill); background: var(--primary-graphic);
}
.ui-carte-notif-icone { color: var(--primary-graphic); }
.ui-carte-notif-icone.late { color: var(--todo-text); }
/* « phrase, heure » : la phrase coupée par « … », l'heure jamais (décision de Kevin du 01.12.2026, partie D). */
.ui-carte-notif-ligne :deep(.ui-ligne-sous) { display: flex; min-width: 0; }
.ui-carte-notif-phrase { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-carte-notif-heure { flex: none; white-space: pre; }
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

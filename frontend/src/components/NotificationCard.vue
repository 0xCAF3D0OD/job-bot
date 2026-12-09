<script setup lang="ts">
import { computed } from "vue";

import type { InboxItem } from "../api/client";
import { timeInCard } from "../lib/dates/dates";
import { notificationKind, notificationLine } from "../notificationKinds";
import AppIcon from "./AppIcon.vue";

// Une notification sur téléphone (planche Notifications du 01.12.2026 ; décision de Kevin du 01.12, partie D) : une
// carte cliquable (D29), un seul arrêt de tabulation, toujours sur deux lignes et à hauteur fixe. L'icône du type
// (24 px, sans fond), le titre sur une ligne (700 non lue, 500 lue), coupé par « … », puis le sous-titre sur une ligne :
// la première ligne du message, « · » et l'heure ou la date. Le message se coupe par « … », l'heure jamais. « Non lue »
// est dit par le point bleu (nom accessible, la couleur n'est jamais le seul repère). Le chevron est décoratif.
// Toucher la carte la marque lue et ouvre sa page ; sans page, elle la marque lue.
const props = defineProps<{ item: InboxItem }>();
const emit = defineEmits<{ open: [item: InboxItem] }>();

const unread = computed(() => !props.item.read_at);
const text = computed(() => notificationLine(props.item.message));
const kind = computed(() => notificationKind(props.item.kind));
</script>

<template>
  <component
    :is="item.link ? 'RouterLink' : 'button'"
    v-bind="item.link ? { to: item.link } : { type: 'button' }"
    :class="['block-row', 'notif-card', { unread }]"
    data-test="notification"
    @click="emit('open', item)"
  >
    <!-- §48 du 17.11 : le point bleu « Non lue » à gauche ; sa place reste sur les lignes lues, les icônes restent alignées. -->
    <span class="notif-card-lead">
      <span class="notif-card-dot-slot"><span
        v-if="unread"
        class="notif-card-dot"
        role="img"
        aria-label="Non lue"
        data-test="unread-dot"
      /></span>
      <span
        :class="['notif-card-icon', { late: kind.late }]"
        :data-icon="kind.icon"
      ><AppIcon :name="kind.icon" /></span>
    </span>
    <span class="block-row-text">
      <span class="notif-card-title">{{ item.title }}</span>
      <span class="notif-card-sub"><span
        v-if="text"
        class="notif-card-text"
      ><span class="visually-hidden">, </span>{{ text }}</span><span class="notif-card-time"><span class="visually-hidden">, </span><span
        v-if="text"
        aria-hidden="true"
      > · </span>{{ timeInCard(item.created_at) }}</span></span>
    </span>
    <span
      class="list-chevron"
      aria-hidden="true"
    ><AppIcon name="chevron" /></span>
  </component>
</template>

<style>
/* Valeurs du HTML de Notifications (01.12.2026) : carte de 72 px au moins, 14,5 et 18,5 px de marge intérieure (avec
   la bordure de 1,5 px), 16 px entre les colonnes ; titre 16/22 et sous-titre 14/20 avec 2 px
   au-dessus, rendus par une hauteur de ligne de 22 px (la grille de 4 refuse une marge de 2 px), chacun sur une ligne : la carte a la même hauteur quel que soit le texte. */
/* Le titre d'une notification lue : 500, valeur de la maquette (pas de jeton). */
/* 14,5 px en haut et en bas, 18,5 px sur les côtés : 76 px avec la bordure, comme la planche. */
.notif-card { --notif-read: 500; --notif-pad: 14.5px 18.5px; }
.notifications-families .block-row.notif-card { padding: var(--notif-pad); }
.notif-card .notif-card-icon { display: flex; flex: none; color: var(--primary-graphic); }
.notif-card .notif-card-icon.late { color: var(--peach-text); }
.notif-card .notif-card-icon .icon { width: 24px; height: 24px; }
.notif-card-title { min-width: 0; font-size: var(--font-body); line-height: var(--row-title-lh); font-weight: var(--notif-read); color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notif-card.unread .notif-card-title { font-weight: var(--weight-bold); }
.notif-card-sub { display: flex; min-width: 0; font-size: var(--font-small); line-height: var(--row-title-lh); color: var(--text-secondary); white-space: nowrap; }
.notif-card-text { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.notif-card-time { flex: none; white-space: pre; }
.notif-card-dot { flex: none; width: 8px; height: 8px; border-radius: var(--radius-pill); background: var(--primary-graphic); }
.notif-card-lead { display: flex; flex: none; align-items: center; gap: var(--space-2); }
.notif-card-dot-slot { display: flex; flex: none; width: 8px; height: 8px; }
.blocks-page .block-row.notif-card.unread, .notif-card.unread { background: color-mix(in srgb, var(--primary-soft) 50%, var(--surface)); }
</style>

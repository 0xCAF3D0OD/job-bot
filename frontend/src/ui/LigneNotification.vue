<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

import { FORMES_NOTIFICATION } from "./formesNotification";
import Icone from "./Icone.vue";

// La ligne d'une notification (planches Notifications et NotificationsRelances du 22.12) : 68 px, l'icône du type de
// 24 px (bleue, orange quand c'est en retard), à 14 px du texte ; le titre 16/22 sur une ligne (700 non lue, 500 lue),
// le nombre d'un groupe dans une pastille grise de 22 px ; dessous la phrase 14/20 et « · heure », chacun sur une ligne
// et coupé par « … », l'heure jamais (décision de Kevin du 01.12.2026, partie D). Un lien (`to`)
// ou un bouton. `chevron` : le chevron à droite (groupe, page d'un groupe) ; sinon 60 px restent pour le « ⋯ ».
// « Non lue » est dit aux lecteurs d'écran.
defineProps<{
  to?: RouteLocationRaw | null;
  icon: string;
  late?: boolean;
  title: string;
  line?: string;
  time?: string;
  count?: number;
  unread?: boolean;
  chevron?: boolean;
  test?: string;
}>();
defineEmits<{ click: [] }>();
</script>

<template>
  <component
    :is="to ? 'RouterLink' : 'button'"
    v-bind="to ? { to } : { type: 'button' }"
    :class="['ui-ligne-notif', { unread, chevron }]"
    :data-test="test"
    draggable="false"
    @click="$emit('click')"
  >
    <span
      v-if="unread"
      class="visually-hidden"
      data-test="unread-label"
    >Non lue, </span>
    <Icone
      :formes="FORMES_NOTIFICATION"
      :name="icon"
      :stroke="2"
      :class="['ui-ligne-notif-icone', { late }]"
      :data-icon="icon"
    />
    <span class="ui-ligne-notif-texte">
      <span class="ui-ligne-notif-tete">
        <span class="ui-ligne-notif-titre">{{ title }}</span>
        <span
          v-if="count"
          class="ui-ligne-notif-nombre"
          :aria-label="`${count} notifications`"
        >{{ count }}</span>
      </span>
      <span
        v-if="line || time"
        class="ui-ligne-notif-sous"
      ><span
        v-if="line"
        class="ui-ligne-notif-phrase"
      ><span class="visually-hidden">, </span>{{ line }}</span><span
        v-if="time"
        class="ui-ligne-notif-heure"
      ><span class="visually-hidden">, </span><span
        v-if="line"
        aria-hidden="true"
      > · </span>{{ time }}</span></span>
    </span>
    <Icone
      v-if="chevron"
      name="chevron-droite"
      :size="20"
      :stroke="2.4"
      class="ui-ligne-notif-chevron"
    />
  </component>
</template>

<style scoped>
.ui-ligne-notif {
  all: unset; position: relative; box-sizing: border-box; width: 100%; display: flex; align-items: center; gap: var(--notif-ligne-gap);
  min-height: var(--notif-ligne-h); padding: var(--space-3) var(--notif-ligne-fin) var(--space-3) var(--page-pad); color: var(--text);
  font-family: inherit; text-align: left; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-drag: none;
}
.ui-ligne-notif.chevron { padding-right: var(--page-pad); }
.ui-ligne-notif:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.ui-ligne-notif-icone { color: var(--primary-graphic); }
.ui-ligne-notif-icone.late { color: var(--todo-text); }
.ui-ligne-notif-texte { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--hairline-2); }
.ui-ligne-notif-tete { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.ui-ligne-notif-titre {
  min-width: 0; font-size: var(--font-body); line-height: var(--pile-titre-lh-grand); font-weight: var(--weight-medium); color: var(--text);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ui-ligne-notif.unread .ui-ligne-notif-titre { font-weight: var(--weight-bold); }
.ui-ligne-notif-nombre {
  flex: none; box-sizing: border-box; min-width: var(--notif-nombre); height: var(--notif-nombre); padding: 0 var(--notif-nombre-pad);
  display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--notif-nombre-bg);
  color: var(--text); font-size: var(--label-caps); font-weight: var(--weight-bold);
}
.ui-ligne-notif-sous { display: flex; min-width: 0; font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; }
.ui-ligne-notif-phrase { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-ligne-notif-heure { flex: none; white-space: pre; }
.ui-ligne-notif-chevron { color: var(--notif-chevron); }
</style>

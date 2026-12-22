<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import AppToast from "../components/AppToast.vue";
import InlineConfirm from "../components/InlineConfirm.vue";
import FaceTransform from "../components/FaceTransform.vue";
import FolderTabs from "../components/FolderTabs.vue";
import PileTab from "../components/offers/PileTab.vue";
import NotificationActionSheet from "../components/NotificationActionSheet.vue";
import NotificationCard from "../components/NotificationCard.vue";
import NotificationRow from "../components/NotificationRow.vue";
import { useNotifications } from "../composables/useNotifications";
import { timeInCard } from "../lib/dates/dates";
import { daySlug, groupLine, pileEntries } from "../lib/notifications/groups";
import "../blocks.css";
import "../lib/notifications/notifPile.css";

// La logique est dans composables/useNotifications.ts, partagée avec la page neuve des Notifications du téléphone.
const {
  inbox,
  unread,
  markRead,
  confirmingAll,
  markingAll,
  toast,
  readAllError,
  readAllQuestion,
  confirmReadAll,
  archive,
  filter,
  setFilter,
  wide,
  tabs,
  groups,
  phoneGroups,
  hintId,
  acting,
  hint,
  hintSeen,
  archiveFrom,
  readFrom,
} = useNotifications();
</script>

<template>
  <section class="band page-blocks-wide">
    <div
      :class="['container', 'notifications-page', { 'notifications-wide': wide }]"
      data-test="notifications"
    >
      <header
        v-if="wide"
        class="notifications-head-wide"
      >
        <h1>Notifications</h1>
        <FolderTabs
          class="notif-tabs"
          :tabs="tabs"
          :selected="filter"
          label="Filtre"
        />
        <!-- « Tout marquer lu », grisé quand rien n’est à marquer (planches du 21.12, NotificationsOrdinateurVide comprise). -->
        <button
          type="button"
          class="notifications-read-all"
          :disabled="!unread"
          data-test="read-all"
          @click="confirmingAll = true"
        >
          Tout marquer lu
        </button>
      </header>
      <header
        v-else
        class="notifications-head"
      >
        <RouterLink
          to="/"
          class="icon-button icon-only"
          aria-label="Retour à l’accueil"
          data-test="notifications-back"
        >
          <AppIcon name="arrow-left" />
        </RouterLink>
        <h1>Notifications</h1>
        <button
          type="button"
          class="notifications-read-all"
          :disabled="!unread"
          data-test="read-all"
          @click="confirmingAll = true"
        >
          Tout marquer lu
        </button>
      </header>
      <FolderTabs
        v-if="!wide"
        class="notif-tabs"
        :tabs="tabs"
        :selected="filter"
        label="Filtre"
      />
      <InlineConfirm
        v-if="confirmingAll && unread"
        class="notifications-confirm"
        message="Tout marquer comme lu ?"
        :detail="readAllQuestion"
        confirm-label="Tout marquer lu"
        cancel-label="Annuler"
        :danger="false"
        :busy="markingAll"
        block
        @confirm="confirmReadAll"
        @cancel="confirmingAll = false; readAllError = ''"
      />
      <p
        v-if="readAllError"
        class="notifications-confirm-error"
        role="alert"
        data-test="read-all-error"
      >
        {{ readAllError }}
      </p>
      <template v-if="groups.length">
        <template v-if="wide">
          <section
            v-for="group in groups"
            :key="group.title"
            class="notifications-group"
          >
            <h2>{{ group.title }}</h2>
            <ul class="notifications-card">
              <li
                v-for="entry in pileEntries(group.items)"
                :key="entry.type === 'item' ? entry.item.id : `g-${entry.group.key}`"
              >
                <NotificationRow
                  v-if="entry.type === 'item'"
                  :item="entry.item"
                  @open="markRead"
                  @archive="archive"
                />
                <!-- Dès 2 Relances ou Nouvelles offres du même jour, une ligne qui ouvre la page du groupe (réponses de
                     Maquette du 22.12, point 2) : le point des non lues, le nom et le nombre, la 2e ligne du groupe,
                     un chevron. -->
                <RouterLink
                  v-else
                  :to="{ path: `/notifications/${entry.group.key}`, query: { jour: daySlug(group.title), ...(filter === 'unread' ? { filtre: 'non-lues' } : {}) } }"
                  :class="['notif-row', 'notif-row-plain', 'notif-row-group', { unread: entry.items.some((i) => !i.read_at) }]"
                  data-test="notification-group"
                >
                  <span
                    class="notif-row-mark"
                    aria-hidden="true"
                  />
                  <span
                    v-if="entry.items.some((i) => !i.read_at)"
                    class="visually-hidden"
                  >Non lue, </span>
                  <span class="notif-row-body">
                    <span class="notif-row-group-head"><strong class="notif-row-title">{{ entry.group.title }}</strong><span
                      class="notif-row-count"
                      :aria-label="`${entry.items.length} notifications`"
                    >{{ entry.items.length }}</span></span>
                    <span class="notif-row-sub"><span class="notif-row-text">{{ groupLine(entry.group, entry.items[0]!) }}</span><span
                      v-if="entry.group.key === 'offres'"
                      class="notif-row-time"
                    ><span aria-hidden="true"> · </span>{{ timeInCard(entry.items[0]!.created_at) }}</span></span>
                  </span>
                  <AppIcon
                    class="notif-row-chevron"
                    name="chevron"
                  />
                </RouterLink>
              </li>
            </ul>
          </section>
        </template>
        <div
          v-else
          class="notif-pile"
        >
          <template
            v-for="(group, index) in phoneGroups"
            :key="group.title"
          >
            <PileTab
              :target="`notif-jour-${index}`"
              :title="group.title"
              :next="index > 0"
              :level="index + 1"
            />
            <ol
              :id="`notif-jour-${index}`"
              :class="['pile-body', 'notif-pile-body', { 'is-last': index === phoneGroups.length - 1 }]"
              :style="{ zIndex: (index + 1) * 10 }"
              :aria-label="group.title"
            >
              <li
                v-for="entry in group.entries"
                :key="entry.type === 'item' ? entry.item.id : `g-${entry.group.key}`"
                :class="['notif-sheet', { unread: entry.type === 'item' ? !entry.item.read_at : entry.items.some((i) => !i.read_at) }]"
              >
                <NotificationCard
                  v-if="entry.type === 'item'"
                  :item="entry.item"
                  :hint="hint && entry.item.id === hintId"
                  @open="markRead"
                  @actions="acting = $event"
                  @archive="archive"
                  @hinted="hintSeen"
                />
                <RouterLink
                  v-else
                  :to="{ path: `/notifications/${entry.group.key}`, query: { jour: daySlug(group.title), ...(filter === 'unread' ? { filtre: 'non-lues' } : {}) } }"
                  :class="['notif-card', 'notif-group', { unread: entry.items.some((i) => !i.read_at) }]"
                  data-test="notification-group"
                >
                  <span
                    v-if="entry.items.some((i) => !i.read_at)"
                    class="visually-hidden"
                  >Non lue, </span>
                  <span class="notif-card-icon"><AppIcon :name="entry.group.icon" /></span>
                  <span class="notif-card-text-col">
                    <span class="notif-group-head"><span class="notif-card-title">{{ entry.group.title }}</span><span
                      class="notif-group-count"
                      :aria-label="`${entry.items.length} notifications`"
                    >{{ entry.items.length }}</span></span>
                    <span class="notif-card-sub"><span class="notif-card-text">{{ groupLine(entry.group, entry.items[0]!) }}</span><span
                      v-if="entry.group.key === 'offres'"
                      class="notif-card-time"
                    ><span aria-hidden="true"> · </span>{{ timeInCard(entry.items[0]!.created_at) }}</span></span>
                  </span>
                  <AppIcon
                    class="notif-group-chevron"
                    name="chevron"
                  />
                </RouterLink>
              </li>
            </ol>
          </template>
          <div class="notif-sheet notif-pile-end">
            <RouterLink
              to="/reglages?rubrique=notifications"
              class="notifications-settings"
              data-test="notifications-settings"
            >
              Choisir tes notifications
            </RouterLink>
          </div>
        </div>
        <NotificationActionSheet
          v-if="!wide"
          :item="acting"
          @close="acting = null"
          @archive="archiveFrom"
          @read="readFrom"
        />
        <RouterLink
          v-if="wide"
          to="/reglages?rubrique=notifications"
          class="notifications-settings"
          data-test="notifications-settings"
        >
          Choisir tes notifications<AppIcon name="chevron" />
        </RouterLink>
      </template>
      <div
        v-else
        class="face-state notifications-empty"
        role="status"
        data-test="notifications-empty"
      >
        <!-- « Tout est lu » : le Sourire et son ombre (liseré clair en sombre), 140 px sur téléphone (corrections du
             13.11 au soir, §7), 200 px sur ordinateur (planche NotificationsOrdinateurVide du 16.11). Un seul des trois
             personnages par écran. -->
        <div
          v-if="inbox.items.length"
          class="notifications-perso"
          data-test="notifications-perso"
        >
          <img
            class="notifications-sourire"
            :src="wide ? '/illustrations/sourire-pouce-280.webp' : '/illustrations/sourire-pouce-140.webp'"
            :srcset="wide ? undefined : '/illustrations/sourire-pouce-140.webp 1x, /illustrations/sourire-pouce-280.webp 2x'"
            :width="wide ? 211 : 148"
            :height="wide ? 200 : 140"
            alt=""
            aria-hidden="true"
            decoding="async"
            data-test="notifications-sourire"
          >
          <span
            class="notifications-perso-shadow"
            aria-hidden="true"
          />
        </div>
        <!-- Aucune notification, sur ordinateur (planche NotificationsPageOrdinateurVide du 22.12) : la cloche, « Rien de
             nouveau » et sa phrase, sans bouton. -->
        <AppIcon
          v-else-if="wide"
          class="notifications-empty-bell"
          name="bell"
        />
        <FaceTransform
          v-else
          kind="alerts"
          :size="120"
        />
        <h2 class="face-state-title">
          {{ inbox.items.length ? "Tout est lu" : wide ? "Rien de nouveau" : "Aucune notification pour l’instant" }}
        </h2>
        <!-- Liste lue : la pastille à cloche (planches NotificationsOrdinateurVide et NotificationsVide) ; sinon la phrase. -->
        <p
          v-if="inbox.items.length"
          class="notifications-empty-chip"
        >
          <AppIcon name="bell" />Offres et rappels ORP arrivent ici
        </p>
        <p
          v-else
          class="face-state-line"
        >
          {{ wide ? "Les relances, les rappels ORP et les nouvelles offres arriveront ici." : "Les nouvelles offres et les rappels ORP arriveront ici." }}
        </p>
        <button
          v-if="inbox.items.length"
          type="button"
          class="primary"
          data-test="show-all"
          @click="setFilter('all')"
        >
          Voir toutes les notifications
        </button>
      </div>
    </div>
    <AppToast
      v-if="toast"
      :message="toast"
      @close="toast = ''"
    />
  </section>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
/* Ordinateur (planches NotificationsOrdinateur du 21.12) : la barre d’onglets du téléphone, pas les onglets « dossier » :
   barre --surface-muted, 4 px de marge, onglets de 40 px ; le choisi sur --surface avec une ombre, --text 700. */
@media (min-width: 821px) {
  .notif-tabs { --notif-tab-shadow: 0 1px 3px rgba(27, 31, 42, .12); }
  .folder-tabs.notif-tabs { align-items: center; height: auto; padding: var(--space-1); border: 0; border-radius: var(--radius-pill); background: var(--surface-muted); }
  .folder-tabs.notif-tabs > a { height: var(--btn-compact); padding: 0 var(--space-4); border: 0; border-radius: var(--radius-pill); transform: none; background: transparent; color: var(--text-tertiary); font-weight: var(--weight-semibold); }
  .folder-tabs.notif-tabs > a[aria-selected="true"] { background: var(--surface); box-shadow: var(--notif-tab-shadow); color: var(--text); font-weight: var(--weight-bold); }
  .notif-tabs .count-badge { background: var(--action); color: var(--on-action); }
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .notif-tabs { --notif-tab-shadow: 0 1px 3px rgba(0, 0, 0, .4); } }
:root[data-theme="dark"] .notif-tabs { --notif-tab-shadow: 0 1px 3px rgba(0, 0, 0, .4); }
/* L’encart « Tout marquer comme lu ? » (planches NotificationsConfirmer du 21.12) : cadre de 1 px --action, 20 px de marge,
   question 17/24, phrase 15/22 ; à droite, « Annuler » à contour puis « Tout marquer lu » plein (48 px au téléphone, 44 sur
   ordinateur). */
.inline-confirm.block.notifications-confirm { --ic-border: 1px; --ic-q: 17px; --ic-line: 24px; --ic-detail-line: 22px; padding: var(--space-5); }
.notifications-confirm .inline-confirm-question { font-size: var(--ic-q); }
.notifications-confirm p.inline-confirm-detail { font-size: var(--font-label); }
.notifications-confirm .inline-confirm-actions { justify-content: flex-end; margin-top: var(--space-4); }
.notifications-confirm .inline-confirm-button, .notifications-confirm .inline-confirm-button:hover:not(:disabled) { height: var(--target-min); min-height: var(--target-min); font-size: var(--font-label); }
.notifications-confirm [data-test=inline-confirm-no] { order: -1; }
.notifications-confirm [data-test=inline-confirm-yes], .notifications-confirm [data-test=inline-confirm-yes]:hover:not(:disabled) { border-color: var(--action); background: var(--action); color: var(--on-action); }
@media (max-width: 820px) {
  .notifications-page:not(.notifications-wide) .notifications-confirm { margin-bottom: var(--space-4); }
  .notifications-confirm .inline-confirm-button, .notifications-confirm .inline-confirm-button:hover:not(:disabled) { height: var(--btn-tertiary); min-height: var(--btn-tertiary); }
}
.notifications-card li + li { border-top: 1px solid var(--line-soft); }
.notifications-head-wide .notifications-read-all { min-height: var(--target-min); padding: 0 var(--space-1); font-size: var(--font-label); font-weight: var(--weight-bold); }
.notifications-wide .notifications-head-wide { align-items: center; gap: var(--space-6); }
/* La carte du jour (planches NotificationsPageOrdinateur du 22.12), malgré les blocs sans bordure du lot 18 : trait de 1 px,
   20 px de marge sur les côtés, ombre légère (aucune en sombre) ; les lignes séparées par --line, dans la marge. La ligne
   d'un groupe : le nom, son nombre dans une pastille --surface-muted, un chevron à droite. */
.notifications-wide { --notif-card-line: var(--surface-muted); --notif-card-shadow: 0 1px 2px rgba(27, 31, 42, .04), 0 4px 12px rgba(27, 31, 42, .04); --notif-count: 22px; --notif-count-font: 13px; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .notifications-wide { --notif-card-line: var(--line); --notif-card-shadow: none; } }
:root[data-theme="dark"] .notifications-wide { --notif-card-line: var(--line); --notif-card-shadow: none; }
.page-blocks-wide .notifications-wide ul.notifications-card { min-width: 0; padding: 0 var(--space-5); border: 1px solid var(--notif-card-line); box-shadow: var(--notif-card-shadow); overflow: visible; }
.notifications-wide .notifications-card li + li { border-top-color: var(--line); }
.notif-row-group-head { display: flex; align-items: center; gap: var(--space-2); min-width: 0; }
.notif-row-count { display: inline-flex; flex: none; align-items: center; justify-content: center; min-width: var(--notif-count); height: var(--notif-count); box-sizing: border-box; padding: 0 var(--space-1); border-radius: var(--radius-pill); background: var(--surface-muted); color: var(--text); font-size: var(--notif-count-font); font-weight: var(--weight-bold); }
.notif-row-plain .notif-row-chevron { flex: none; align-self: center; width: var(--space-5); height: var(--space-5); color: var(--text-secondary); }
/* Les lignes coupent leur texte par « … » au lieu d’élargir la grille de la page. */
.notifications-wide .notifications-group { gap: var(--space-3); min-width: 0; }
.notifications-wide .notifications-group h2 { padding: 0; font-size: var(--font-title); font-weight: var(--weight-heavy); letter-spacing: normal; text-transform: none; color: var(--text); }
.notifications-wide .notifications-settings { justify-content: flex-start; justify-self: start; gap: var(--space-1); min-height: var(--target-min); font-size: var(--font-label); }
/* Titres de section en casse normale (planche Notifications et décision de Kevin du 01.12.2026, D3) : 18 px, 800, encre. */
.notifications-families .notifications-group h2 { padding: 0; font-size: var(--font-title); line-height: var(--space-4); font-weight: var(--weight-heavy); letter-spacing: normal; text-transform: none; color: var(--text); }
.notifications-page:not(.notifications-wide) .notifications-settings { min-height: var(--btn-tertiary); color: var(--primary-text); font-size: var(--font-label); }
@media (prefers-color-scheme: dark) {
:root:not([data-theme="light"]) .notifications-sourire { filter: drop-shadow(0 0 1px var(--text)) drop-shadow(0 0 1px var(--text)); }
}
:root[data-theme="dark"] .notifications-sourire { filter: drop-shadow(0 0 1px var(--text)) drop-shadow(0 0 1px var(--text)); }
@media (prefers-color-scheme: dark) {
:root:not([data-theme="light"]) .notifications-perso { --perso-shadow: rgb(0 0 0 / 35%); }
}
:root[data-theme="dark"] .notifications-perso { --perso-shadow: rgb(0 0 0 / 35%); }
/* Ordinateur (planches NotificationsOrdinateur et NotificationsOrdinateurVide du 16.11) : fond de page --bg ; « Tout est
   lu » centré, Sourire de 200 px sans ombre, titre 28/34 800, pastille à cloche, bouton pilule de 52 px, bleu plein (21.12). */
.band.page-blocks-wide:has(> .notifications-wide) { background: var(--bg); }
.notifications-wide .notifications-empty { --notif-empty-title: 28px; --notif-empty-chip-pad: 6px; --notif-empty-gap: 28px; --notif-empty-bottom: 72px; --notif-empty-h: calc(100dvh - 260px); min-height: var(--notif-empty-h); box-sizing: border-box; align-content: center; gap: 0; padding: 0 0 var(--notif-empty-bottom); }
.notifications-wide .notifications-perso-shadow { display: none; }
.notifications-wide .notifications-sourire { height: var(--notif-empty-perso, 200px); }
.notifications-wide .notifications-empty .face-state-title { margin-top: var(--space-6); font-size: var(--notif-empty-title); line-height: calc(var(--notif-empty-title) + var(--notif-empty-chip-pad)); font-weight: var(--weight-heavy); }
/* Planche NotificationsPageOrdinateurVide du 22.12 : à 120 px sous les onglets, cloche de 40 px, titre 18/27 800 à 16 px,
   phrase 14/21 sur 280 px à 8 px. */
.notifications-wide .notifications-empty:not(:has(.notifications-perso)) { --notif-empty-w: 280px; --notif-empty-top: 120px; --notif-27: 27px; min-height: 0; align-content: start; padding: var(--notif-empty-top) 0 0; }
.notifications-empty-bell { width: var(--btn-compact); height: var(--btn-compact); color: var(--text-secondary); }
.notifications-wide .notifications-empty:not(:has(.notifications-perso)) .face-state-title { margin-top: var(--space-4); font-size: var(--font-title); line-height: var(--notif-27); }
.notifications-wide .notifications-empty:not(:has(.notifications-perso)) .face-state-line { max-width: var(--notif-empty-w); margin: var(--space-2) auto 0; font-size: var(--font-small); color: var(--text-secondary); }
.notifications-empty-chip { display: inline-flex; align-items: center; gap: var(--notif-empty-chip-pad); margin: var(--space-3) 0 0; padding: var(--notif-empty-chip-pad) var(--space-3); border-radius: var(--radius-pill); background: var(--primary-soft); color: var(--primary-text); font-size: var(--font-small); line-height: var(--space-5); font-weight: var(--weight-semibold); }
.notifications-empty-chip .icon { width: var(--space-4); height: var(--space-4); }
.notifications-wide .notifications-empty [data-test=show-all] { min-height: var(--btn-secondary); margin-top: var(--notif-empty-gap); padding: 0 var(--space-6); border: 0; border-radius: var(--radius-pill); background: var(--action); color: var(--on-action); font-size: var(--font-body); font-weight: var(--weight-bold); }
@media (max-width: 820px) {
.notifications-confirm-error { margin: 0; color: var(--danger); font-size: var(--font-label); }
.notifications-page:not(.notifications-wide) .notifications-empty { --notif-empty-h: calc(100dvh - 168px); min-height: var(--notif-empty-h); box-sizing: border-box; align-content: center; padding: var(--space-6); }
.notifications-page:not(.notifications-wide) .notifications-empty [data-test=show-all] { min-height: var(--btn-secondary); margin-top: var(--space-2); padding: 0 var(--space-6); border-radius: var(--radius-pill); }
}
</style>

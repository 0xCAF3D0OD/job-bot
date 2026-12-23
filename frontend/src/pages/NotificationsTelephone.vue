<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";
import { useNotifications } from "../composables/useNotifications";
import { timeInCard } from "../lib/dates/dates";
import { daySlug, groupLine } from "../lib/notifications/groups";
import CarteNotification from "../ui/CarteNotification.vue";
import EncartConfirmer from "../ui/EncartConfirmer.vue";
import EnTeteSousPage from "../ui/EnTeteSousPage.vue";
import EtatToutLu from "../ui/EtatToutLu.vue";
import { FORMES_NOTIFICATION } from "../ui/formesNotification";
import GroupCard from "../ui/GroupCard.vue";
import GroupRow from "../ui/GroupRow.vue";
import Icone from "../ui/Icone.vue";
import LienTexte from "../ui/LienTexte.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import { iconeNotification } from "../ui/iconeNotification";
// Gardées sans planche, telles quelles.
import DemoBanner from "../components/DemoBanner.vue";
import AppToast from "../components/AppToast.vue";
import FaceTransform from "../components/FaceTransform.vue";
import NotificationActionSheet from "../components/NotificationActionSheet.vue";

// Les Notifications au téléphone, refaites à neuf en cartes à entête (planches du paquet du 22.12 soir,
// docs/maquette/2026-12-22/notifications/ ; décision de Kevin du 22.12, docs/decisions/archive/2026-12-22-1526-cartes-entete-telephone.md).
// Sous 1 024 px ; l'ordinateur garde views/NotificationsView.vue. La logique est celle d'avant (composables/useNotifications.ts) :
// - en-tête de sous-page (retour à l'accueil, « Notifications », « Tout marquer lu », grisé sans non lue), les onglets
//   Toutes / Non lues (le nombre en pastille), l'encart « Tout marquer comme lu ? » (planche du 21.12) dessous ;
// - fond blanc, une carte grise par jour (Aujourd'hui, Hier, Plus tôt), son entête de 64 px collé en haut, qui replie le
//   groupe ; une ligne par notification (glisser pour archiver, « ⋯ » ou appui long pour la feuille d'actions), une ligne
//   par groupe de Relances ou de Nouvelles offres du même jour (le nombre en pastille, le chevron, ouvre la page du groupe) ;
// - la dernière carte jusqu'en bas, puis « Choisir tes notifications » ;
// - « Tout est lu » (planche NotificationsVide) quand la liste filtrée est vide ; sans aucune notification, l'état
//   d'avant (sans planche).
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
  tabs,
  phoneGroups,
  hintId,
  acting,
  hint,
  hintSeen,
  archiveFrom,
  readFrom,
} = useNotifications();

type Entry = (typeof phoneGroups.value)[number]["entries"][number];
type GroupEntry = Extract<Entry, { type: "group" }>;
// Un groupe replié (son entête, planche Notifications) : seulement à l'écran, comme avant.
const closed = ref(new Set<string>());
function toggle(title: string): void {
  const next = new Set(closed.value);
  if (next.has(title)) next.delete(title);
  else next.add(title);
  closed.value = next;
}
const groupUnread = (entry: GroupEntry): boolean => entry.items.some((item) => !item.read_at);
// La 2e ligne d'un groupe : celle de la logique ; l'heure seulement pour les Nouvelles offres, comme avant.
const groupTime = (entry: GroupEntry): string | undefined => (entry.group.key === "offres" ? timeInCard(entry.items[0]!.created_at) : undefined);
const groupLink = (entry: GroupEntry, title: string) => ({
  path: `/notifications/${entry.group.key}`,
  query: { jour: daySlug(title), ...(filter.value === "unread" ? { filtre: "non-lues" } : {}) },
});
const router = useRouter();
const groupHref = (entry: GroupEntry, title: string): string => router.resolve(groupLink(entry, title)).href;
const openGroup = (entry: GroupEntry, title: string): void => void router.push(groupLink(entry, title));
// La 2e ligne d'un groupe : sa phrase, puis « , heure » des Nouvelles offres (point 9 : la virgule).
const groupSous = (entry: GroupEntry): string => [groupLine(entry.group, entry.items[0]!), groupTime(entry)].filter(Boolean).join(", ");
// Les onglets Toutes / Non lues de la logique, sans leur teinte d'ordinateur : le nombre en pastille bleue.
const onglets = computed<Onglet[]>(() => tabs.value.map(({ value, label, to, count, test }) => ({ value, label, to, count, test })));
const cancelAll = (): void => {
  confirmingAll.value = false;
  readAllError.value = "";
};
// Au téléphone, la page est nue (sans l'en-tête de l'app) : elle rend le bandeau Démo elle-même, en haut, comme avant.
const { me } = useAuth();
const { phone } = usePhone();
</script>

<template>
  <div
    class="p-notifs"
    data-test="notifications"
  >
    <DemoBanner v-if="me?.demo && phone" />
    <EnTeteSousPage
      title="Notifications"
      back="/"
      back-label="Retour à l’accueil"
      back-test="notifications-back"
    >
      <LienTexte
        fort
        :disabled="!unread"
        data-test="read-all"
        @click="confirmingAll = true"
      >
        Tout marquer lu
      </LienTexte>
    </EnTeteSousPage>
    <div class="p-notifs-onglets">
      <Onglets
        :tabs="onglets"
        :selected="filter"
        label="Filtre"
      />
      <EncartConfirmer
        v-if="confirmingAll && unread"
        question="Tout marquer comme lu ?"
        :detail="readAllQuestion"
        confirm="Tout marquer lu"
        cancel="Annuler"
        :busy="markingAll"
        @confirm="confirmReadAll"
        @cancel="cancelAll"
      />
      <p
        v-if="readAllError"
        class="p-notifs-erreur"
        role="alert"
        data-test="read-all-error"
      >
        {{ readAllError }}
      </p>
    </div>

    <div
      v-if="phoneGroups.length"
      class="p-notifs-liste"
    >
      <GroupCard
        v-for="(group, index) in phoneGroups"
        :id="`notif-jour-${index}`"
        :key="group.title"
        :titre="group.title"
        :ouvert="!closed.has(group.title)"
        :couche="index + 1"
        :derniere="index === phoneGroups.length - 1"
        :test="`notifications-jour-${index}`"
        @toggle="toggle(group.title)"
      >
        <ol
          class="p-notifs-lignes"
          :aria-label="group.title"
        >
          <li
            v-for="entry in group.entries"
            :key="entry.type === 'item' ? entry.item.id : `g-${entry.group.key}`"
          >
            <CarteNotification
              v-if="entry.type === 'item'"
              :item="entry.item"
              :hint="hint && entry.item.id === hintId"
              @open="markRead"
              @actions="acting = $event"
              @archive="archive"
              @hinted="hintSeen"
            />
            <GroupRow
              v-else
              :href="groupHref(entry, group.title)"
              :class="['p-notifs-groupe', { lue: !groupUnread(entry) }]"
              :titre="entry.group.title"
              :sous="groupSous(entry)"
              retrait="icone"
              taille="moyenne"
              chevron
              :trait="false"
              test="notification-group"
              @select="openGroup(entry, group.title)"
            >
              <template #debut>
                <span
                  v-if="groupUnread(entry)"
                  class="visually-hidden"
                  data-test="unread-label"
                >Non lue, </span>
                <span
                  v-if="groupUnread(entry)"
                  class="p-notifs-point"
                  aria-hidden="true"
                  data-test="unread-dot"
                />
                <Icone
                  :formes="FORMES_NOTIFICATION"
                  :name="iconeNotification(entry.group.icon)"
                  :stroke="2"
                  class="p-notifs-icone"
                  :data-icon="iconeNotification(entry.group.icon)"
                />
              </template>
              <template #apres-titre>
                <span
                  class="p-notifs-nombre"
                  :aria-label="`${entry.items.length} notifications`"
                >{{ entry.items.length }}</span>
              </template>
            </GroupRow>
          </li>
        </ol>
      </GroupCard>
      <div class="p-notifs-fin">
        <RouterLink
          to="/reglages?rubrique=notifications"
          class="p-notifs-reglages"
          data-test="notifications-settings"
        >
          Choisir tes notifications
        </RouterLink>
      </div>
    </div>
    <EtatToutLu
      v-else-if="inbox.items.length"
      title="Tout est lu"
      chip="Offres et rappels ORP arrivent ici"
      action="Voir toutes les notifications"
      action-test="show-all"
      @action="setFilter('all')"
    />
    <div
      v-else
      class="p-notifs-aucune"
      role="status"
      data-test="notifications-empty"
    >
      <FaceTransform
        kind="alerts"
        :size="120"
      />
      <h2 class="p-notifs-aucune-titre">
        Aucune notification pour l’instant
      </h2>
      <p class="p-notifs-aucune-phrase">
        Les nouvelles offres et les rappels ORP arriveront ici.
      </p>
    </div>

    <NotificationActionSheet
      :item="acting"
      @close="acting = null"
      @archive="archiveFrom"
      @read="readFrom"
    />
    <AppToast
      v-if="toast"
      :message="toast"
      @close="toast = ''"
    />
  </div>
</template>

<style scoped>
/* La page occupe l'écran, comme la planche : l'en-tête et les onglets, puis la liste qui défile. Fond blanc, une carte
   grise par jour (points 7 et 11 de la décision du 22.12). */
.p-notifs {
  --page-pad: var(--space-5);
  --groupe-page: var(--bg-liste);
  --tabs-bg: var(--rail);
  line-height: normal;
  box-sizing: border-box; height: 100dvh; display: flex; flex-direction: column; background: var(--bg-liste); color: var(--text);
}
.p-notifs-onglets { flex: none; padding: var(--space-1) var(--page-pad) var(--space-4); }
.p-notifs-erreur { margin: var(--space-2) 0 0; color: var(--danger); font-size: var(--font-label); }
.p-notifs-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; scrollbar-width: none; }
.p-notifs-lignes { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
/* Le trait en retrait entre deux lignes, fixe pendant qu'une ligne glisse ; une ligne archivée se referme jusqu'à 0. */
.p-notifs-lignes > li { position: relative; --sheet-over: 0px; }
.p-notifs-lignes > li + li::before {
  content: ""; position: absolute; z-index: 1; top: 0; left: var(--ligne-retrait-icone); right: var(--space-5); height: 1px; background: var(--line-muted);
  pointer-events: none;
}
.p-notifs-groupe.lue :deep(.ui-ligne-titre) { font-weight: var(--weight-medium); }
.p-notifs-groupe :deep(.ui-ligne-textes) { gap: var(--hairline-2); }
.p-notifs-point {
  position: absolute; left: calc(var(--space-1) + var(--hairline-2)); top: 50%; width: var(--space-2); height: var(--space-2); margin-top: calc(-1 * var(--space-1));
  border-radius: var(--radius-pill); background: var(--primary-graphic);
}
.p-notifs-icone { color: var(--primary-graphic); }
.p-notifs-nombre {
  flex: none; box-sizing: border-box; min-width: var(--notif-nombre); height: var(--notif-nombre); padding: 0 var(--notif-nombre-pad);
  display: inline-flex; align-items: center; justify-content: center; border-radius: var(--radius-pill); background: var(--nombre-carte);
  color: var(--text); font-size: var(--label-caps); font-weight: var(--weight-bold);
}
/* Sous la dernière carte, « Choisir tes notifications » (planche Notifications). */
.p-notifs-fin { position: relative; z-index: 40; flex: none; min-height: var(--fond-min); box-sizing: border-box; margin: var(--space-4) 0 0; padding: var(--space-3) 0 var(--space-6); background: var(--bg-liste); }
.p-notifs-reglages {
  min-height: var(--btn-tertiary); display: flex; align-items: center; justify-content: center; font-size: var(--font-label); font-weight: var(--weight-bold);
  color: var(--primary-text); text-decoration: none;
}
.p-notifs-reglages:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; border-radius: var(--radius-sm); }
.p-notifs-aucune { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-3); padding: var(--vide-pad) var(--space-6); text-align: center; }
.p-notifs-aucune-titre { margin: 0; font-size: var(--font-section); font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.p-notifs-aucune-phrase { margin: 0; font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
</style>
<style>
/* Le bandeau « Notification archivée » (rendu par App.vue) à 112 px du bas, 60 px de haut, foncé en clair comme en
   sombre (planches NotificationsArchivee du 22.12 soir). Seulement sur cette page. */
:root:has(.p-notifs) .undo-toast:not(.inline) {
  bottom: calc(2 * var(--target-min) + var(--space-6) + env(safe-area-inset-bottom)); min-height: calc(var(--bandeau-min) + 2 * var(--space-1));
  padding-left: var(--space-5); background: var(--snackbar-bg); color: var(--snackbar-text);
}
:root:has(.p-notifs) .undo-toast:not(.inline) > button.link { color: var(--snackbar-action); font-weight: var(--weight-bold); }
</style>

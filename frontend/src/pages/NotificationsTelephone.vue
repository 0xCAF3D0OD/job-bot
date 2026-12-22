<script setup lang="ts">
import { computed, ref } from "vue";

import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";
import { useNotifications } from "../composables/useNotifications";
import { timeInCard } from "../lib/dates/dates";
import { daySlug, groupLine } from "../lib/notifications/groups";
import CarteNotification from "../ui/CarteNotification.vue";
import EncartConfirmer from "../ui/EncartConfirmer.vue";
import EnTeteSousPage from "../ui/EnTeteSousPage.vue";
import EtatToutLu from "../ui/EtatToutLu.vue";
import FeuilleNotification from "../ui/FeuilleNotification.vue";
import FinDePile from "../ui/FinDePile.vue";
import GroupHeader from "../ui/GroupHeader.vue";
import LienTexte from "../ui/LienTexte.vue";
import LigneNotification from "../ui/LigneNotification.vue";
import Onglets, { type Onglet } from "../ui/Onglets.vue";
import { iconeNotification } from "../ui/iconeNotification";
// Gardées sans planche, telles quelles.
import DemoBanner from "../components/DemoBanner.vue";
import AppToast from "../components/AppToast.vue";
import FaceTransform from "../components/FaceTransform.vue";
import NotificationActionSheet from "../components/NotificationActionSheet.vue";

// Les Notifications au téléphone, refaites à neuf (planches du 22.12, docs/maquette/2026-12-22/notifications/ ; règle
// de Kevin du 22.12, docs/decisions/2026-12-22-refaire-la-page-entiere.md). Sous 1 024 px ; l'ordinateur garde
// views/NotificationsView.vue. La logique est celle d'avant (composables/useNotifications.ts) :
// - en-tête de sous-page (retour à l'accueil, « Notifications », « Tout marquer lu », grisé sans non lue), les onglets
//   Toutes / Non lues (le nombre en pastille), l'encart « Tout marquer comme lu ? » (planche du 21.12) dessous ;
// - un groupe par jour (Aujourd'hui, Hier, Plus tôt), son titre en petites capitales qui replie le groupe ; une feuille
//   par notification (glisser pour archiver, « ⋯ » ou appui long pour la feuille d'actions), une feuille par groupe de
//   Relances ou de Nouvelles offres du même jour (le nombre en pastille, le chevron, ouvre la page du groupe) ;
// - la dernière feuille, « Choisir tes notifications », jusqu'en bas ;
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
// Un groupe replié (titre en petites capitales, planche Notifications) : seulement à l'écran, comme avant.
const closed = ref(new Set<string>());
function toggle(title: string): void {
  const next = new Set(closed.value);
  if (next.has(title)) next.delete(title);
  else next.add(title);
  closed.value = next;
}
// Chaque feuille recouvre la précédente : leur ordre de pile, de haut en bas, toutes listes confondues.
const layers = computed(() => {
  const out = new Map<Entry, number>();
  let n = 0;
  for (const group of phoneGroups.value) for (const entry of group.entries) out.set(entry, ++n);
  return out;
});
const groupUnread = (entry: GroupEntry): boolean => entry.items.some((item) => !item.read_at);
// La 2e ligne d'un groupe : celle de la logique ; l'heure seulement pour les Nouvelles offres, comme avant.
const groupTime = (entry: GroupEntry): string | undefined => (entry.group.key === "offres" ? timeInCard(entry.items[0]!.created_at) : undefined);
const groupLink = (entry: GroupEntry, title: string) => ({
  path: `/notifications/${entry.group.key}`,
  query: { jour: daySlug(title), ...(filter.value === "unread" ? { filtre: "non-lues" } : {}) },
});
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
      <template
        v-for="(group, index) in phoneGroups"
        :key="group.title"
      >
        <GroupHeader
          :class="['p-notifs-groupe', index === 0 ? 'premier' : 'suivant']"
          :style="{ zIndex: 30 + index * 10 }"
          :title="group.title"
          :expanded="!closed.has(group.title)"
          :controls="`notif-jour-${index}`"
          :data-test="`notifications-jour-${index}`"
          @toggle="toggle(group.title)"
        />
        <ol
          :id="`notif-jour-${index}`"
          :class="['p-notifs-corps', { replie: closed.has(group.title), dernier: index === phoneGroups.length - 1 }]"
          :style="{ zIndex: 10 + index * 10 }"
          :aria-label="group.title"
        >
          <template
            v-for="(entry, at) in group.entries"
            :key="entry.type === 'item' ? entry.item.id : `g-${entry.group.key}`"
          >
            <CarteNotification
              v-if="entry.type === 'item'"
              :item="entry.item"
              :hint="hint && entry.item.id === hintId"
              :fin="index < phoneGroups.length - 1 && at === group.entries.length - 1"
              :layer="layers.get(entry) ?? 1"
              @open="markRead"
              @actions="acting = $event"
              @archive="archive"
              @hinted="hintSeen"
            />
            <FeuilleNotification
              v-else
              :unread="groupUnread(entry)"
              :fin="index < phoneGroups.length - 1 && at === group.entries.length - 1"
              :layer="layers.get(entry) ?? 1"
            >
              <LigneNotification
                :to="groupLink(entry, group.title)"
                :icon="iconeNotification(entry.group.icon)"
                :title="entry.group.title"
                :count="entry.items.length"
                :line="groupLine(entry.group, entry.items[0]!)"
                :time="groupTime(entry)"
                :unread="groupUnread(entry)"
                chevron
                test="notification-group"
              />
            </FeuilleNotification>
          </template>
        </ol>
      </template>
      <FinDePile
        to="/reglages?rubrique=notifications"
        label="Choisir tes notifications"
        :layer="(phoneGroups.length + 1) * 10"
        test="notifications-settings"
      />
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
/* La page occupe l'écran, comme la planche : l'en-tête, les onglets, la liste dont la dernière feuille descend en bas. */
.p-notifs {
  --page-pad: var(--space-5);
  line-height: normal;
  box-sizing: border-box; min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
}
.p-notifs-onglets { flex: none; padding: var(--space-1) var(--page-pad) var(--space-4); }
.p-notifs-erreur { margin: var(--space-2) 0 0; color: var(--danger); font-size: var(--font-label); }
.p-notifs-liste { flex: 1 0 auto; display: flex; flex-direction: column; padding: 0 var(--page-pad); }
.p-notifs-groupe { position: relative; }
.p-notifs-groupe.premier { margin: calc(-1 * var(--space-2)) 0 calc(-1 * var(--space-1)); }
.p-notifs-groupe.suivant { margin: calc(-1 * var(--groupe-sur-feuille)) 0 calc(-1 * var(--space-1)); }
.p-notifs-corps {
  position: relative; flex: none; display: flex; flex-direction: column; margin: 0 calc(-1 * var(--page-pad)); padding: 0 var(--page-pad);
  border-top: 1px solid transparent; list-style: none;
}
.p-notifs-corps.replie {
  box-sizing: content-box; height: var(--corps-replie); overflow: hidden; background: var(--surface); border-top-color: var(--line);
  border-radius: 0 var(--space-4) 0 0;
}
.p-notifs-corps.dernier.replie { height: var(--corps-replie-dernier); }
.p-notifs-corps.replie > * { visibility: hidden; }
.p-notifs-aucune { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-3); padding: var(--vide-pad) var(--space-6); text-align: center; }
.p-notifs-aucune-titre { margin: 0; font-size: var(--font-section); font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.p-notifs-aucune-phrase { margin: 0; font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
</style>

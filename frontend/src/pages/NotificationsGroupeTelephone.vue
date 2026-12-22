<script setup lang="ts">
import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";
import { useNotificationsGroupe } from "../composables/useNotificationsGroupe";
import { timeInCard } from "../lib/dates/dates";
import type { GroupKey } from "../lib/notifications/groups";
import { notificationLine } from "../notificationKinds";
import EnTeteSousPage from "../ui/EnTeteSousPage.vue";
import FeuilleNotification from "../ui/FeuilleNotification.vue";
import FinDePile from "../ui/FinDePile.vue";
import LigneNotification from "../ui/LigneNotification.vue";
import { iconeNotification } from "../ui/iconeNotification";
// Gardée sans planche, telle quelle.
import DemoBanner from "../components/DemoBanner.vue";

// La page d'un groupe de notifications au téléphone, refaite à neuf (planche NotificationsRelances du 22.12) : l'en-tête
// de sous-page (retour aux Notifications, le nom du groupe), une feuille par notification du groupe et de son jour,
// avec un chevron (la toucher la marque lue et ouvre sa page), puis une feuille vide jusqu'en bas. La logique est celle
// d'avant (composables/useNotificationsGroupe.ts).
const props = defineProps<{ groupe: GroupKey }>();
const { markRead, group, back, items } = useNotificationsGroupe(props);
// Au téléphone, la page est nue (sans l'en-tête de l'app) : elle rend le bandeau Démo elle-même, en haut, comme avant.
const { me } = useAuth();
const { phone } = usePhone();
</script>

<template>
  <div
    class="p-notif-groupe"
    data-test="notifications-group"
  >
    <DemoBanner v-if="me?.demo && phone" />
    <EnTeteSousPage
      :title="group.title"
      :back="back"
      back-label="Retour aux notifications"
      back-test="notifications-back"
    />
    <div class="p-notif-groupe-liste">
      <ol class="p-notif-groupe-pile">
        <FeuilleNotification
          v-for="(item, index) in items"
          :key="item.id"
          :unread="!item.read_at"
          :layer="index + 1"
        >
          <LigneNotification
            :to="item.link || null"
            :icon="iconeNotification(group.icon)"
            :title="item.title"
            :line="notificationLine(item.message)"
            :time="timeInCard(item.created_at)"
            :unread="!item.read_at"
            chevron
            test="notification"
            @click="markRead(item)"
          />
        </FeuilleNotification>
      </ol>
      <!-- La dernière feuille, vide, descend jusqu’en bas ; pas de barre du bas ici (planche NotificationsRelances). -->
      <FinDePile :layer="40" />
    </div>
  </div>
</template>

<style scoped>
/* Planche NotificationsRelances : la première feuille à 16 px sous l'en-tête ; la dernière, vide, jusqu'en bas. */
.p-notif-groupe {
  --page-pad: var(--space-5);
  line-height: normal;
  box-sizing: border-box; min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg); color: var(--text);
}
.p-notif-groupe-liste { flex: 1 0 auto; display: flex; flex-direction: column; padding: 0 var(--page-pad); }
.p-notif-groupe-pile { flex: none; display: flex; flex-direction: column; margin: var(--space-4) 0 0; padding: 0; list-style: none; }
</style>

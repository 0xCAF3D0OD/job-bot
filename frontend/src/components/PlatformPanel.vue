<script setup lang="ts">
import { usePlatformAdmin } from "../composables/usePlatformAdmin";
import { dateInList, dateInSentence } from "../lib/dates/dates";
import { plural, untilDay } from "../lib/format/format";
import AppIcon from "./AppIcon.vue";
import CopyButton from "./CopyButton.vue";
import IconButton from "./IconButton.vue";
import MoreMenu from "./MoreMenu.vue";
import InlineConfirm from "./InlineConfirm.vue";
import LoadingBlocks from "./LoadingBlocks.vue";
import SettingCard from "./SettingCard.vue";
import SettingRow from "./SettingRow.vue";
import StatusPill from "./StatusPill.vue";

// Plateforme (docs/65 §2, §4, §5) : les comptes, réservé à l'exploitant. De chaque compte,
// l'usage seulement (connexion, dépense de l'IA, offres reçues), jamais ses données. La rubrique des Réglages
// sur téléphone ; l'état et les actions sont dans usePlatformAdmin, partagés avec la page /administration.
const {
  platform, MILESTONES, endingTest, setUserTest, steps, stoppedAt, failed, link, total, caps, signupOpen, money,
  invite, accountItems, withdraw, confirming, typedName, confirmPending, confirmMessage, savedRow, rowErrors,
  saveCap, savePlan, saveTotal, approve, refuse, saveSignup, mentions, saveMentions, accountLine, requestLine,
  linkLine, backupLate, backupLast, backupTest, tabsLine, tabsRefused,
} = usePlatformAdmin();
</script>

<template>
  <p
    v-if="failed"
    class="notice error"
  >
    Impossible de lire les comptes pour l’instant.
  </p>
  <!-- L'administration (1.6.67, planche « 5. Réglages ») : des cartes de lignes ; chaque ligne, son
       titre, une phrase et son contrôle ou son action à droite. -->
  <template v-else-if="platform">
    <p
      v-if="platform.database_admin"
      class="notice error"
      role="alert"
      data-test="platform-database-admin"
    >
      Le serveur se connecte à la base en administrateur : la séparation des comptes ne tient qu’à lui.
      Dans le fichier <code>.env</code>, utilise le rôle <code>jobbot_app</code> pour l’API et
      <code>jobbot_worker</code> pour le worker (voir <code>docs/exploitation.md</code>, « Accès à la base »).
    </p>
    <p
      v-if="!platform.auth_enabled"
      class="notice"
      data-test="platform-auth-disabled"
    >
      Connexion désactivée : les comptes invités ne peuvent pas se connecter.
    </p>

    <!-- Les demandes en tête (docs/102) : accepter l'active, refuser l'efface avec le compte. -->
    <SettingCard
      v-if="platform.signup_requests.length"
      class="platform-card"
      data-test="platform-requests"
    >
      <SettingRow
        title="Demandes en attente"
        :description="`${plural(platform.signup_requests.length, 'personne attend', 'personnes attendent')} ta réponse.`"
      />
      <template
        v-for="request in platform.signup_requests"
        :key="request.id"
      >
        <SettingRow
          :title="request.username"
          :description="requestLine(request)"
          :data-test="`request-${request.username}`"
        >
          <button
            type="button"
            class="secondary small"
            :aria-label="`Accepter ${request.username}`"
            :data-test="`approve-${request.username}`"
            @click="approve(request.id)"
          >
            <span class="with-icon"><AppIcon name="done" />Accepter</span>
          </button>
          <button
            type="button"
            class="secondary small danger"
            :aria-label="`Refuser ${request.username}`"
            :data-test="`refuse-${request.username}`"
            @click="refuse(request.id, request.username)"
          >
            Refuser
          </button>
        </SettingRow>
        <InlineConfirm
          v-if="confirming?.kind === 'refuse' && confirming.id === request.id"
          :message="confirmMessage"
          confirm-label="Refuser"
          @confirm="confirmPending"
          @cancel="confirming = null"
        />
      </template>
    </SettingCard>

    <!-- Les comptes (docs/65 §5) : de chacun, l'usage seulement ; la formule et le plafond sur place,
         le reste dans son « ⋯ » (docs/74). -->
    <SettingCard
      class="platform-card"
      data-test="platform-accounts"
    >
      <SettingRow
        title="Comptes"
        description="Leur usage seulement : connexion, dépense de l’IA, offres reçues."
      />
      <template
        v-for="account in platform.accounts"
        :key="account.id"
      >
        <SettingRow
          :title="account.is_owner ? `${account.username} (toi)` : account.username"
          :description="accountLine(account)"
          :saved="savedRow === `account-${account.id}`"
          :error="rowErrors[`account-${account.id}`]"
          :stack="!account.is_owner"
          :data-test="`account-${account.username}`"
        >
          <!-- Le « … » sur la ligne du nom, à droite, 48 px (PR 20, point 6). -->
          <template
            v-if="!account.is_owner"
            #aside
          >
            <MoreMenu
              :items="accountItems(account)"
              :label="`Plus d’actions sur le compte ${account.username}`"
              :test-id="`account-more-${account.username}`"
            />
          </template>
          <template #default="c">
            <template v-if="!account.is_owner">
              <select
                :value="account.plan"
                :aria-labelledby="`${c.labelledby} plan-label-${account.id}`"
                :aria-describedby="c.describedby"
                :data-test="`plan-${account.username}`"
                @change="savePlan(account, ($event.target as HTMLSelectElement).value as 'essentiel' | 'plus')"
              >
                <option value="essentiel">
                  Essentiel
                </option>
                <option value="plus">
                  Plus
                </option>
              </select>
              <span
                :id="`plan-label-${account.id}`"
                class="visually-hidden"
              >formule</span>
              <!-- « Plafond IA par mois », « CHF » dans le champ (PR 20, point 6). -->
              <label class="platform-cap">
                <span :id="`cap-label-${account.id}`">Plafond IA par mois</span>
                <span class="field-suffix">
                  <input
                    v-model="caps[account.id]"
                    class="setting-number"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    max="1000"
                    step="0.5"
                    :aria-labelledby="`${c.labelledby} cap-label-${account.id}`"
                    :aria-describedby="c.describedby"
                    :aria-invalid="c.invalid"
                    :data-test="`cap-${account.username}`"
                    @change="saveCap(account)"
                  >
                  <span aria-hidden="true">CHF</span>
                </span>
              </label>
            </template>
          </template>
        </SettingRow>
        <InlineConfirm
          v-if="confirming && confirming.kind !== 'refuse' && confirming.id === account.id"
          :message="confirmMessage"
          :confirm-label="confirming.kind === 'suspend' ? 'Suspendre' : 'Supprimer'"
          :busy="confirming.kind === 'delete' && typedName.trim() !== account.username"
          @confirm="confirmPending"
          @cancel="confirming = null"
        >
          <input
            v-if="confirming.kind === 'delete'"
            v-model="typedName"
            type="text"
            autocomplete="off"
            :aria-label="`Identifiant de ${account.username}`"
            :placeholder="account.username"
            data-test="delete-account-name"
          >
        </InlineConfirm>
      </template>
    </SettingCard>

    <!-- Les nouveaux comptes : les demandes ouvertes ou fermées, les invitations. Un lien créé est
         montré une seule fois, à transmettre soi-même. -->
    <SettingCard
      class="platform-card"
      data-test="platform-invite"
    >
      <SettingRow
        v-slot="c"
        title="Demandes de compte"
        :description="signupOpen
          ? 'Ouvertes : on peut demander un compte depuis la page de connexion.'
          : 'Fermées : seules tes invitations ouvrent un compte.'"
        :saved="savedRow === 'signup'"
        :error="rowErrors.signup"
      >
        <input
          type="checkbox"
          role="switch"
          :checked="signupOpen"
          :aria-labelledby="c.labelledby"
          :aria-describedby="c.describedby"
          data-test="signup-open"
          @change="saveSignup"
        >
      </SettingRow>
      <SettingRow
        title="Inviter quelqu’un"
        description="Un lien de création de compte, valable une fois."
      >
        <button
          type="button"
          class="secondary small"
          data-test="invite"
          @click="invite"
        >
          <span class="with-icon"><AppIcon name="users" />Créer un lien</span>
        </button>
      </SettingRow>
      <SettingRow
        v-if="link"
        class="platform-link"
        :title="link.kind === 'invite' ? 'Lien d’invitation' : `Lien de nouveau mot de passe pour ${link.username}`"
        :description="linkLine(link)"
        data-test="platform-link"
      >
        <CopyButton
          :value="link.url"
          label="Copier le lien"
          test-id="platform-link-copy"
        />
      </SettingRow>
      <SettingRow
        v-for="invitation in platform.invitations"
        :key="invitation.id"
        :title="`Invitation ${dateInSentence(invitation.created_at).replace(/^le /, 'du ')}`"
        :description="`Pas encore utilisée, valable ${untilDay(invitation.expires_at)}.`"
        data-test="platform-invitation"
      >
        <IconButton
          icon="trash"
          label="Retirer l’invitation"
          danger
          data-test="invitation-withdraw"
          @click="withdraw(invitation.id)"
        />
      </SettingRow>
    </SettingCard>

    <!-- Les premiers pas (docs/128 §4) : des nombres seulement, jamais un nom ni un contenu. -->
    <SettingCard
      v-if="platform.first_steps"
      class="platform-card"
      data-test="platform-first-steps"
    >
      <SettingRow
        title="Premiers pas"
        :description="platform.first_steps.accounts
          ? 'Les comptes créés depuis 30 jours, en nombres seulement.'
          : 'Aucun compte créé depuis 30 jours.'"
      />
      <template v-if="platform.first_steps.accounts">
        <SettingRow
          title="Première candidature dans les 7 jours"
          description="Les comptes qui ont envoyé une candidature dans leur première semaine."
          data-test="first-steps-rate"
        >
          <strong>{{ platform.first_steps.sent_within_week }} sur {{ platform.first_steps.accounts }}</strong>
        </SettingRow>
        <SettingRow
          v-for="row in stoppedAt"
          :key="row.label"
          :title="row.label"
          description="Les comptes arrêtés à cette étape, pas encore faite."
          data-test="first-steps-stopped"
        >
          <strong>{{ plural(row.count, "compte", "comptes") }}</strong>
        </SettingRow>
      </template>
    </SettingCard>

    <!-- Le test utilisateurs (30.10.2026) : le temps entre l'inscription et chaque première étape.
         Des numéros de compte et des durées, jamais un nom ni un contenu. -->
    <SettingCard
      class="platform-card"
      data-test="platform-milestones"
    >
      <SettingRow
        title="Test utilisateurs"
        :description="!platform.user_test_open
          ? 'Aucun test en cours : rien n’est enregistré.'
          : platform.milestones?.length
            ? 'Le temps entre l’inscription et la première fois de chaque étape. Gardé jusqu’à la fin du test.'
            : 'Aucun compte invité pour l’instant.'"
      >
        <button
          v-if="platform.user_test_open"
          type="button"
          class="secondary small"
          data-test="user-test-end"
          @click="endingTest = true"
        >
          Terminer le test
        </button>
        <button
          v-else
          type="button"
          class="secondary small"
          data-test="user-test-start"
          @click="setUserTest(true)"
        >
          Commencer un test
        </button>
      </SettingRow>
      <InlineConfirm
        v-if="endingTest"
        message="Les dates de tous les comptes sont effacées, et plus rien n’est enregistré."
        confirm-label="Terminer et effacer"
        @confirm="setUserTest(false)"
        @cancel="endingTest = false"
      />
      <table
        v-if="platform.user_test_open && platform.milestones?.length"
        class="runs milestones-table"
        data-test="milestones-table"
      >
        <thead>
          <tr>
            <th scope="col">
              Compte
            </th>
            <th
              v-for="column in MILESTONES"
              :key="column.key"
              scope="col"
            >
              {{ column.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in platform.milestones"
            :key="row.account"
            data-test="milestones-row"
          >
            <th scope="row">
              n° {{ row.account }}<span class="milestones-since">{{ dateInList(row.created_at) }}</span>
            </th>
            <td
              v-for="cell in steps(row)"
              :key="cell.key"
              :class="['milestone-cell', cell.state]"
            >
              <template v-if="cell.state === 'none'">
                <span aria-hidden="true">{{ cell.text }}</span><span class="visually-hidden">pas encore</span>
              </template>
              <template v-else>
                {{ cell.text }}
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </SettingCard>

    <!-- Les sauvegardes (docs/82) : l'état en mots à droite, pas seulement en couleur (WCAG 1.4.1). -->
    <SettingCard
      v-if="platform.backup"
      class="platform-card"
      data-test="platform-backup"
    >
      <SettingRow
        v-if="!platform.backup.configured"
        title="Sauvegardes"
        description="Ajoute JOBBOT_BACKUP_PASSPHRASE dans .env, puis redémarre (docs/82)."
        data-test="backup-not-configured"
      >
        <StatusPill
          tone="todo"
          data-test="backup-state"
        >
          Non réglées
        </StatusPill>
      </SettingRow>
      <template v-else>
        <SettingRow
          v-if="backupLate"
          :title="backupLate.title"
          :description="backupLate.text"
          role="alert"
          data-test="backup-late"
        >
          <StatusPill
            :tone="backupLate.tone"
            data-test="backup-state"
          >
            À vérifier
          </StatusPill>
        </SettingRow>
        <SettingRow
          title="Dernière sauvegarde"
          :description="backupLast"
          data-test="backup-last"
        >
          <StatusPill
            :tone="platform.backup.late ? (platform.backup.last_error ? 'error' : 'todo') : 'ok'"
            data-test="backup-state"
          >
            {{ platform.backup.late ? "En retard" : "À jour" }}
          </StatusPill>
        </SettingRow>
        <SettingRow
          title="Essai de restauration"
          :description="backupTest.text"
          data-test="backup-test"
        >
          <StatusPill
            :tone="backupTest.tone"
            data-test="backup-state"
          >
            {{ backupTest.state }}
          </StatusPill>
        </SettingRow>
      </template>
      <!-- Bug 7 (décision du 2.12, point A) : les totaux du jour, sans donnée de compte ; ligne de « Dépense du mois ». -->
      <SettingRow
        title="Onglets désynchronisés"
        :description="tabsLine"
        data-test="platform-tabs"
      >
        <strong>{{ tabsRefused }}</strong>
      </SettingRow>
    </SettingCard>

    <!-- Les mentions publiques (docs/65 §6) : le responsable du traitement (décision du 2.12.2026, 11 h 50),
         enregistré quand on quitte le champ ; la page en action à droite de sa ligne, jamais en lien dans la phrase.
         Le contact affiché ne se change que depuis l’ordinateur (Administration › Plateforme). -->
    <SettingCard
      class="platform-card platform-mentions"
      data-test="platform-mentions"
    >
      <SettingRow
        v-slot="c"
        title="Responsable du traitement"
        description="Nom et adresse de contact (nLPD art. 19 al. 2). Publics, même sans compte."
        :saved="savedRow === 'mentions'"
        :error="rowErrors.mentions"
        wide
      >
        <textarea
          id="platform-mentions"
          v-model="mentions"
          rows="4"
          maxlength="4000"
          :aria-labelledby="c.labelledby"
          :aria-describedby="c.describedby"
          :aria-invalid="c.invalid"
          data-test="mentions"
          @change="saveMentions"
        />
      </SettingRow>
      <SettingRow
        title="Page « Protection des données »"
        description="Ce que voient les visiteurs, avec tes mentions."
      >
        <RouterLink
          to="/tes-donnees"
          class="button-link"
          data-test="see-privacy"
        >
          Voir la page
        </RouterLink>
      </SettingRow>
    </SettingCard>

    <!-- L'IA de la plateforme : le plafond total s'enregistre au changement (docs/106 §5). -->
    <SettingCard
      class="platform-card"
      data-test="platform-ai"
    >
      <SettingRow
        v-slot="c"
        title="Plafond total de l’IA par mois, tous comptes"
        description="Au-delà, l’IA s’arrête pour tous jusqu’au mois suivant."
        :saved="savedRow === 'total'"
        :error="rowErrors.total"
        stack
      >
        <!-- Comme le plafond d'un compte : « CHF » dans le champ (PR 20, point 6). -->
        <span class="field-suffix">
          <input
            id="platform-total"
            v-model="total"
            class="setting-number"
            type="number"
            inputmode="decimal"
            min="0"
            max="10000"
            step="1"
            :aria-labelledby="c.labelledby"
            :aria-describedby="c.describedby"
            :aria-invalid="c.invalid"
            data-test="platform-total"
            @change="saveTotal"
          >
          <span aria-hidden="true">CHF</span>
        </span>
      </SettingRow>
      <SettingRow
        title="Dépense du mois"
        description="Tous comptes confondus."
        data-test="platform-spend"
      >
        <strong>{{ money(platform.ai_month_spend_chf) }} CHF</strong>
      </SettingRow>
    </SettingCard>
  </template>
  <!-- Le temps du chargement : des blocs gris à la forme des cartes (règles §4). -->
  <LoadingBlocks
    v-else
    :heights="['12rem', '10rem', '6rem']"
  />
</template>

<style>
/* Test utilisateurs (décision de Kevin du 16.12.2026) : « en cours » et le tiret court « pas encore »
   en couleur secondaire. Sous 600 px, rien ne déborde à 320 px : le compte passe sur sa ligne, les
   quatre étapes se partagent la largeur, les titres se coupent à leur trait d'union conditionnel et
   « en cours » finit par « … » s'il ne tient pas (le texte entier reste dans la page, lu en entier). */
.milestones-table td.none, .milestones-table td.current { color: var(--text-secondary); }
@media (max-width: 599px) {
  .milestones-table tr { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .milestones-table thead th:first-child { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .milestones-table tbody th { grid-column: 1 / -1; padding-bottom: 0; border-bottom: 0; }
  .milestones-table .milestones-since { display: inline; margin: 0 0 0 var(--space-2); }
  .milestones-table :is(th, td):not(:first-child):not(:last-child) { padding-inline: var(--space-1); }
  .milestones-table tr > :nth-child(2) { padding-left: var(--space-4); }
  .milestones-table td { overflow: hidden; text-overflow: ellipsis; }
  .milestones-table thead th { white-space: normal; hyphens: manual; text-align: right; }
}
</style>

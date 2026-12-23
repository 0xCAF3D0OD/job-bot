<script setup lang="ts">
import AppIcon from "../components/AppIcon.vue";
import AccountLine from "../components/AccountLine.vue";
import PageHero from "../components/PageHero.vue";
import ProfileImage from "../components/ProfileImage.vue";
import { useCompte } from "../composables/useCompte";

// Prompt du 9 novembre, PR 8 (maquettes Compte et CompteSombre) : une carte par groupe (profil ; Mon parcours ;
// Préférences ; Confidentialité et aide ; Se déconnecter), lignes séparées par un trait fin, comme Réglages ; plus de
// trait entre les groupes, 12 px au-dessus et au-dessous de chacun.
// La page Compte (maquette Compte, docs/139 étape 10a ; décisions de Kevin du 2026-11-05) : le sommaire de tout ce
// qui te concerne (sur ordinateur ; le téléphone a pages/CompteTelephone.vue). La carte du profil, puis Mon parcours, Préférences,
// Recherche et outils (absent de la maquette, C8), Confidentialité et aide. Chaque ligne ouvre sa page ou sa
// rubrique des Réglages.
const {
  me,
  signOut,
  theme,
  list,
  current,
  running,
  collectMessage,
  collectNow,
  name,
  image,
  cvCount,
  initials,
  THEME_LABEL,
  owner,
  planName,
  showDiagnostic,
  operatorEmail,
  rubric,
  trainingsInProgress,
  rightsDays,
  onProfileChange,
  rememberRow,
} = useCompte();
</script>

<template>
  <!-- L'ordinateur seulement : le téléphone a sa page, pages/CompteTelephone.vue (views/CompteSelonEcran.vue). -->
  <PageHero
    title="Compte"
  />
  <!-- LISEZMOI §51 du 17.11 (planches Compte, CompteSombre, CompteImage) : la ligne profil, puis des groupes de lignes
       d’une seule ligne de texte, 56 px, la valeur utile à droite avant le chevron, une couleur par icône de section.
       « Recherche et outils », Connexions, État du service et le choix du profil d’essai ne sont pas dessinés : gardés
       (règle 3 de CLAUDE.md), au même style. -->
  <section
    class="band account-v2"
    @click.capture="rememberRow"
  >
    <div
      class="container account-page"
      data-test="account-page"
    >
      <RouterLink
        to="/profil"
        class="account-profile"
        data-test="account-profile-card"
      >
        <span
          class="account-image"
          data-test="account-image"
        >
          <ProfileImage
            :choice="image.choice.value"
            :initials="initials || image.initials.value"
            :size="48"
          />
        </span>
        <span class="account-profile-text">
          <strong class="account-profile-name">{{ name || "Ton profil" }}</strong>
          <span class="account-profile-line">Mon profil et mon CV</span>
        </span>
        <span
          class="account-line-chevron"
          aria-hidden="true"
        ><AppIcon name="chevron" /></span>
      </RouterLink>

      <!-- Les profils d'essai de l'exploitant (docs/65), venus du menu du compte (C2) : seulement s'il y en a. -->
      <label
        v-if="list && list.items.length > 1"
        class="account-switch"
      >
        <span>Profil affiché</span>
        <select
          class="field-compact"
          :value="current?.id"
          data-test="profile-switcher"
          @change="onProfileChange"
        >
          <option
            v-for="profile in list.items"
            :key="profile.id"
            :value="profile.id"
          >
            {{ profile.name }} {{ profile.is_main ? "(principal)" : "(essai)" }}
          </option>
        </select>
      </label>

      <section
        class="account-block"
        aria-labelledby="account-path"
      >
        <h2
          id="account-path"
          class="account-cap"
        >
          Mon parcours
        </h2>
        <div class="account-group">
          <AccountLine
            title="Tes droits"
            :value="rightsDays === null ? undefined : `${rightsDays} jour${rightsDays > 1 ? 's' : ''} restant${rightsDays > 1 ? 's' : ''}`"
            to="/compte/droits"
            icon="scale"
            tone="peach"
            data-test="account-droits"
          />
          <AccountLine
            title="Formations"
            :value="trainingsInProgress > 0 ? `${trainingsInProgress} en cours` : undefined"
            to="/bilan/formations"
            icon="graduation"
            tone="violet"
            data-test="account-trainings"
          />
          <AccountLine
            title="CV et lettres"
            :value="cvCount === null ? undefined : String(cvCount)"
            :to="{ path: '/profil', query: { onglet: 'parcours' } }"
            icon="file"
            tone="blue"
            data-test="account-cv"
          />
        </div>
      </section>

      <section
        class="account-block"
        aria-labelledby="account-prefs"
      >
        <h2
          id="account-prefs"
          class="account-cap"
        >
          Préférences
        </h2>
        <div class="account-group">
          <AccountLine
            title="Critères de recherche"
            to="/profil"
            icon="search"
            tone="green"
            data-test="account-criteria"
          />
          <AccountLine
            title="Notifications"
            :to="rubric('notifications')"
            icon="bell"
            tone="peach"
            data-test="account-notifications"
          />
          <AccountLine
            title="Apparence"
            :value="THEME_LABEL[theme]"
            :to="rubric('affichage')"
            icon="moon"
            data-test="account-appearance"
          />
        </div>
      </section>

      <section
        class="account-block"
        aria-labelledby="account-tools"
      >
        <h2
          id="account-tools"
          class="account-cap"
        >
          Recherche et outils
        </h2>
        <div class="account-group">
          <AccountLine
            title="Objectif ORP et sites"
            :to="rubric('recherche')"
            icon="flag"
            data-test="account-orp"
          />
          <!-- « Alertes » quitte l'en-tête de Candidatures (paquet listes-80 du 18.12, planche Compte) : la page
               Alertes e-mail, et Alertes reçues dedans, se trouvent ici. -->
          <AccountLine
            title="Alertes e-mail"
            to="/candidatures/alertes"
            icon="mail"
            data-test="account-alerts"
          />
          <AccountLine
            title="Rythme"
            :to="rubric('rythme')"
            icon="clock"
            data-test="account-rhythm"
          />
          <AccountLine
            title="IA"
            :to="rubric('ia')"
            icon="ai"
            data-test="account-ai"
          />
          <AccountLine
            title="Agenda"
            :to="rubric('outils')"
            icon="calendar"
            data-test="account-tools"
          />
          <AccountLine
            title="Formule"
            :value="planName"
            :to="rubric('formule')"
            icon="tag"
            data-test="account-plan"
          />
          <AccountLine
            v-if="owner"
            title="Administration"
            :to="rubric('plateforme')"
            icon="settings"
            data-test="account-admin"
          />
          <!-- Venu du menu du compte (C2). La démo ne collecte rien (docs/72). -->
          <AccountLine
            v-if="me && !me.demo"
            title="Collecter maintenant"
            :value="running ? 'En cours…' : undefined"
            :aria-busy="running || undefined"
            :aria-disabled="running || undefined"
            icon="refresh"
            data-test="account-collect"
            @click="running || collectNow()"
          />
        </div>
      </section>
      <!-- L'état de la collecte, dit aux lecteurs d'écran ; la ligne le montre à l'écran. -->
      <p
        v-if="me && !me.demo"
        class="visually-hidden"
        role="status"
        data-test="account-collect-status"
      >
        {{ running ? "Relève en cours…" : collectMessage }}
      </p>

      <section
        class="account-block"
        aria-labelledby="account-privacy"
      >
        <h2
          id="account-privacy"
          class="account-cap"
        >
          Confidentialité et aide
        </h2>
        <div class="account-group">
          <AccountLine
            title="Mes données"
            :to="rubric('donnees')"
            icon="database"
            data-test="account-data"
          />
          <!-- Les comptes Apple, Google ou Microsoft liés (docs/65, complément du 2026-11-05). -->
          <AccountLine
            v-if="me?.auth_enabled && !me.demo"
            title="Connexions"
            :to="rubric('connexions')"
            icon="plug"
            data-test="account-connections"
          />
          <AccountLine
            title="L’IA et tes données"
            :to="{ path: '/tes-donnees', hash: '#ia' }"
            icon="shield"
            data-test="account-ai-data"
          />
          <!-- Les liens du pied de page, venus dans le menu sur téléphone (Kevin, 02.12, planche Compte). -->
          <AccountLine
            title="Protection des données"
            to="/tes-donnees"
            icon="file-lock"
            data-test="account-privacy-page"
          />
          <AccountLine
            title="À propos de jobA1"
            to="/a-propos"
            icon="info"
            data-test="account-about"
          />
          <!-- « Aide » (§51) : l'e-mail de l'exploitant ; masqué tant qu'il n'est pas renseigné (Kevin, 21.12, N26). -->
          <AccountLine
            v-if="operatorEmail"
            title="Aide"
            :href="`mailto:${operatorEmail}`"
            icon="help"
            data-test="account-help"
          />
          <AccountLine
            v-if="showDiagnostic"
            title="État du service"
            to="/reglages/diagnostic"
            icon="activity"
            data-test="account-diagnostic"
          />
        </div>
      </section>
      <!-- Ordinateur : le lien rouge sous les blocs (MODIFICATIONS_9 ordinateur, §4). -->
      <button
        v-if="me?.auth_enabled"
        type="button"
        class="account-logout account-page-logout"
        data-test="logout"
        @click="signOut"
      >
        <AppIcon name="logout" />Se déconnecter
      </button>
    </div>
  </section>
</template>

<style>
/* La page Compte (LISEZMOI §51 du 17.11 ; planches Compte, CompteSombre). Valeurs de la planche posées sur la grille de
   4 (audit-grille) : 14 px → 16 px d'écart et de marge, titres de groupe 18 px → 20 px au-dessus. */
.account-v2 { --acc-cap: 18px; --acc-cap-lh: 24px; --acc-name: 17px; --acc-name-lh: 24px; --acc-line-lh: 20px; --acc-title-lh: 22px; --acc-value: 15px; --acc-chevron: 24px; --acc-chevron-icon: 20px; }
.account-v2.band { padding: var(--space-3) 0 var(--space-12); border-top: 0; }
.account-v2 > .container { padding: 0 var(--space-5); }
.account-v2 .account-page { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0; max-width: 40rem; }
/* Titres de groupe (planche Compte du 2.12 ; audit du 14.12, n° 39) : 18 px, extra-gras, couleur du texte, sans capitales. */
.account-v2 .account-cap { margin: var(--space-5) var(--space-1) var(--space-2); font-size: var(--acc-cap); line-height: var(--acc-cap-lh); font-weight: var(--weight-heavy); color: var(--text); }
.account-v2 :is(.account-profile, .account-group) { background: var(--surface); border: 1px solid var(--row-sep); border-radius: var(--radius-card); overflow: hidden; }
/* Listes en carte (Kevin 19.11) : 12 px de marge dans la carte, lignes à 100 % en border-box, padding 12px 4px, sans
   marge négative ; la flèche › est à 16 px du bord, comme dans toutes les listes. */
.account-v2 .account-group { padding: 0 var(--space-3); }
.account-v2 .account-profile { display: flex; align-items: center; gap: var(--space-4); padding: var(--space-4); color: var(--text); text-decoration: none; }
.account-v2 .account-image { flex: none; display: inline-flex; }
.account-v2 .account-image .profile-image { color: var(--avatar-initials); box-shadow: none; }
.account-v2 .account-profile-text { display: grid; flex: 1; min-width: 0; }
.account-v2 .account-profile-name { font-size: var(--acc-name); line-height: var(--acc-name-lh); overflow-wrap: anywhere; }
.account-v2 .account-profile-line { font-size: var(--font-small); line-height: var(--acc-line-lh); color: var(--text-secondary); }
.account-line { display: flex; align-items: center; gap: var(--space-4); box-sizing: border-box; width: 100%; min-height: 56px; margin: 0; padding: var(--space-3) var(--space-1); border: 0; background: transparent; font: inherit; text-align: left; color: var(--text); text-decoration: none; cursor: pointer; }
.account-line + .account-line { border-top: 1px solid var(--line-soft); }
.account-line-icon { flex: none; width: 22px; height: 22px; stroke-width: 2; color: var(--row-icon); }
.account-line-icon.violet { color: var(--agency-text); }
.account-line-icon.blue { color: var(--primary-graphic); }
.account-line-icon.green { color: var(--success); }
.account-line-icon.peach { color: var(--icon-peach); }
/* Audit du 14.12, n° 38 : le libellé n'est jamais coupé ; à 320 px, c'est la valeur à droite qui se coupe par « … ». */
.account-line-title { flex: 1 0 auto; max-width: 100%; font-size: var(--font-body); line-height: var(--acc-title-lh); font-weight: var(--weight-semibold); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.account-line-value { flex: 0 1 auto; min-width: 0; font-size: var(--acc-value); color: var(--text-secondary); text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Le chevron des listes (LISEZMOI §49) : 20 px, trait 2,4, --chevron, dans une zone de 24 px. */
.account-v2 .account-line-chevron { flex: none; display: grid; place-items: center end; width: var(--acc-chevron); height: var(--acc-chevron); margin-left: calc(var(--space-2) * -1); color: var(--chevron); }
.account-v2 .account-line-chevron .icon { width: var(--acc-chevron-icon); height: var(--acc-chevron-icon); stroke-width: 2.4; }
.account-line[aria-disabled="true"] { cursor: progress; }
.account-v2 .account-switch { margin-top: var(--space-4); }
.account-v2 .account-page-logout { justify-self: start; margin: var(--space-4) var(--space-4) 0; padding: 0; }
</style>

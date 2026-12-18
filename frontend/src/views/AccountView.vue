<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import AccountLine from "../components/AccountLine.vue";
import BrandMark from "../components/BrandMark.vue";
import PageHero from "../components/PageHero.vue";
import ProfileImage from "../components/ProfileImage.vue";
import { useAuth } from "../composables/useAuth";
import { useCollect } from "../composables/useCollect";
import { usePhone } from "../composables/usePhone";
import { usePlan } from "../composables/usePlan";
import { useProfileImage } from "../composables/useProfileImage";
import { useProfiles } from "../composables/useProfiles";
import { useTheme } from "../composables/useTheme";
import { useReturnRow } from "../composables/useReturnRow";

// Prompt du 9 novembre, PR 8 (maquettes Compte et CompteSombre) : une carte par groupe (profil ; Mon parcours ;
// Préférences ; Confidentialité et aide ; Se déconnecter), lignes séparées par un trait fin, comme Réglages ; plus de
// trait entre les groupes, 12 px au-dessus et au-dessous de chacun.
// La page Compte (maquette Compte, docs/139 étape 10a ; décisions de Kevin du 2026-11-05) : le sommaire de tout ce
// qui te concerne, sur téléphone comme sur ordinateur. La carte du profil, puis Mon parcours, Préférences,
// Recherche et outils (absent de la maquette, C8), Confidentialité et aide. Chaque ligne ouvre sa page ou sa
// rubrique des Réglages.
const { me, logout } = useAuth();
const router = useRouter();

// « Se déconnecter » sous les blocs, en --danger (§10.4, 9 novembre) : comme le pied du panneau du compte.
async function signOut(): Promise<void> {
  await logout();
  await router.push({ name: "news" });
}
const { theme } = useTheme();
const { phone } = usePhone();
const { plan } = usePlan();
const { list, current, load, choose } = useProfiles();
const { running, message: collectMessage, collectNow } = useCollect();

const name = ref("");
const image = useProfileImage();
const cvCount = ref<number | null>(null);
const operatorContact = ref<string | null>(null);

const initials = computed(() =>
  name.value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join(""),
);
// Les valeurs à droite des lignes (§51) : « Auto », « Clair », « Sombre », comme la planche.
const THEME_LABEL = { auto: "Auto", light: "Clair", dark: "Sombre" } as const;
const owner = computed(() => Boolean(me.value?.is_owner));
// L’exploitant n’a pas de formule : « Sans limite », pas « Essentiel » (audit du 17.11, N2).
const planName = computed(() => (plan.value?.unlimited ? "Sans limite" : plan.value?.plan === "plus" ? "Plus" : "Essentiel"));
// Le Diagnostic technique, à l'exploitant seulement (docs/108 §3), jamais dans la démo.
const showDiagnostic = computed(() => owner.value || (me.value?.auth_enabled === false && !me.value?.demo));
// « Aide et contact » : l'e-mail de l'exploitant s'il en a donné un, sinon la page À propos qui montre son contact.
const operatorEmail = computed(() => operatorContact.value?.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? null);

const rubric = (id: string) => ({ path: "/reglages", query: { rubrique: id } });

async function loadName(): Promise<void> {
  try {
    const { data } = await api.GET("/api/identity");
    name.value = data?.name?.trim() ?? "";
  } catch {
    name.value = "";
  }
}

// « CV et lettres » : les CV déposés, pas les certificats de travail (C5), plus les lettres et les CV adaptés préparés,
// une offre comptée une fois (audit du 14.12, n° 40, Kevin Q11) : le nombre dit vrai.
async function loadCvCount(): Promise<void> {
  try {
    const [documents, summary] = await Promise.all([api.GET("/api/documents"), api.GET("/api/account/data")]);
    const uploaded = documents.data ? documents.data.filter((doc) => doc.kind !== "certificate").length : null;
    cvCount.value = uploaded === null ? null : uploaded + (summary.data?.letters ?? 0) + (summary.data?.adapted_cvs ?? 0);
  } catch {
    cvCount.value = null;
  }
}

// « Formations · 2 en cours » (Kevin, 17.11 13 h 40) : un petit appel qui ne retarde pas la page. La ligne s’affiche
// tout de suite, le nombre la rejoint quand il arrive, sans indicateur ; en cas d’échec ou à 0, « Formations › » seul.
const trainingsInProgress = ref(0);
// « Tes droits » (planche Compte du §72r) : la première ligne de Mon parcours, avec les jours restants s'ils sont
// connus (calculés par le serveur depuis Ta situation).
const rightsDays = ref<number | null>(null);
async function loadRights(): Promise<void> {
  try {
    const { data } = await api.GET("/api/droits");
    rightsDays.value = data?.figures.restants ?? null;
  } catch {
    rightsDays.value = null;
  }
}
async function loadTrainings(): Promise<void> {
  try {
    const { data } = await api.GET("/api/trainings/in-progress");
    trainingsInProgress.value = data?.in_progress ?? 0;
  } catch {
    trainingsInProgress.value = 0;
  }
}

async function loadContact(): Promise<void> {
  try {
    const { data } = await api.GET("/api/privacy");
    operatorContact.value = data?.contact ?? null;
  } catch {
    operatorContact.value = null;
  }
}

function onProfileChange(event: Event): void {
  choose(Number((event.target as HTMLSelectElement).value));
}

const { rememberRow, restoreRow } = useReturnRow();

onMounted(() => {
  restoreRow();
  void loadName();
  void loadCvCount();
  void loadContact();
  void loadTrainings();
  void loadRights();
  void load();
  void image.load();
});
</script>

<template>
  <!-- Téléphone (paquet du 18.12, planches Compte et CompteSombre) : la zone sombre de la fiche d’une offre, avec le
       logo et le titre, l’image de profil, le nom, l’adresse e-mail et la pastille « Mon profil et mon CV », qui
       remplace la carte du profil. L’en-tête de l’app se cache sur cette page. Ordinateur : inchangé. -->
  <div
    v-if="phone"
    class="account-hero"
    data-test="account-hero"
  >
    <div class="account-hero-head">
      <BrandMark :size="28" />
      <h1 class="account-hero-title">
        Compte
      </h1>
    </div>
    <div class="account-hero-who">
      <span
        class="account-hero-image"
        data-test="account-image"
      >
        <ProfileImage
          :choice="image.choice.value"
          :initials="initials || image.initials.value"
          :size="64"
        />
      </span>
      <span class="account-hero-text">
        <strong class="account-hero-name">{{ name || "Ton profil" }}</strong>
        <span
          v-if="image.email.value"
          class="account-hero-email"
          data-test="account-email"
        >{{ image.email.value }}</span>
      </span>
    </div>
    <RouterLink
      to="/profil"
      class="account-hero-link"
      data-test="account-profile-card"
    >
      Mon profil et mon CV<AppIcon name="chevron" />
    </RouterLink>
  </div>
  <PageHero
    v-else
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
        v-if="!phone"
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
            :tone="phone ? 'green' : undefined"
            data-test="account-orp"
          />
          <!-- « Alertes » quitte l'en-tête de Candidatures (paquet listes-80 du 18.12, planche Compte) : la page
               Alertes e-mail, et Alertes reçues dedans, se trouvent ici. -->
          <AccountLine
            title="Alertes e-mail"
            to="/candidatures/alertes"
            icon="mail"
            :tone="phone ? 'blue' : undefined"
            data-test="account-alerts"
          />
          <AccountLine
            title="Rythme"
            :to="rubric('rythme')"
            icon="clock"
            :tone="phone ? 'peach' : undefined"
            data-test="account-rhythm"
          />
          <AccountLine
            title="IA"
            :to="rubric('ia')"
            :icon="phone ? 'spark' : 'ai'"
            :tone="phone ? 'peach' : undefined"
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
          <!-- « Aide » (§51) : l'« Aide et contact » d'avant, l'e-mail de l'exploitant ou la page À propos. -->
          <AccountLine
            title="Aide"
            :href="operatorEmail ? `mailto:${operatorEmail}` : undefined"
            :to="operatorEmail ? undefined : '/a-propos'"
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
      <!-- « Se déconnecter » (paquet du 18.12) : la dernière ligne, en --danger, après un trait ; l’adresse e-mail n’y est
           plus, elle est dans la zone sombre. -->
      <div
        v-if="me?.auth_enabled && phone"
        class="account-logout-group"
      >
        <button
          type="button"
          class="account-logout-row"
          data-test="logout"
          @click="signOut"
        >
          <AppIcon name="logout" />
          <span class="account-logout-title">Se déconnecter</span>
        </button>
      </div>
      <!-- Ordinateur : le lien rouge sous les blocs (MODIFICATIONS_9 ordinateur, §4). -->
      <button
        v-else-if="me?.auth_enabled"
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
.account-v2 .account-logout-group { margin-top: var(--space-6); }
/* « Se déconnecter » (planche Compte du 02.12) : la carte des listes, l'icône de 22 px alignée sur celles des lignes. */
.account-logout-row { display: flex; align-items: center; gap: var(--space-4); box-sizing: border-box; width: 100%; min-height: 64px; padding: var(--space-3) var(--space-1); border: 0; background: transparent; font: inherit; text-align: left; cursor: pointer; }
.account-logout-row > .icon { flex: none; width: 22px; height: 22px; stroke-width: 2; color: var(--danger); }
.account-logout-title { font-weight: var(--weight-bold); line-height: var(--acc-title-lh); color: var(--danger); }
.account-v2 .account-page-logout { justify-self: start; margin: var(--space-4) var(--space-4) 0; padding: 0; }
.account-hero { display: none; }
/* Téléphone (paquet du 18.12, planches Compte et CompteSombre ; Kevin, 18.12) : la zone sombre en haut, comme la fiche
   d'une offre, puis la feuille --surface aux coins de 28 px qui remonte de 28 px sur elle et va jusqu'à la barre du bas.
   La zone garde ses couleurs en clair comme en sombre (#1B1F2A en clair, --bg en sombre, comme --hero-bg de la fiche) ;
   l'avatar garde #2445C2 (--action en clair) sous ses initiales blanches. Valeurs de la planche posées sur la grille
   de 4 : écarts de 14 et 10 px → 16 et 8, marge de 2 px → 4. */
@media (max-width: 820px) {
  :root:has(main[data-route="account"]) .topbar { display: none; }
  :root:has(main[data-route="account"]) body { background: var(--surface); }
  :is(.account-hero, .account-v2) { --acc-28: 28px; --acc-18: 18px; }
  .account-hero {
    --acc-hero-bg: #1B1F2A; --acc-hero-text: #FFFFFF; --acc-hero-muted: #ABA398; --acc-hero-tile: rgb(255 255 255 / 10%);
    --acc-avatar: #2445C2; --acc-32: 32px; --acc-36: 36px; --acc-44: 44px; --acc-64: 64px; --acc-24: 24px;
    --acc-hero-name-lh: 32px; --acc-hero-email-lh: 20px; --acc-15: 15px;
    display: block; padding: var(--space-5) var(--space-5) calc(var(--space-4) + var(--acc-28)); background: var(--acc-hero-bg); color: var(--acc-hero-text);
  }
  .account-hero-head { display: flex; align-items: center; gap: var(--space-2); margin: 0 0 var(--space-6); }
  .account-hero-head .brand-logo { flex: none; }
  .account-hero-title { margin: 0; font-size: var(--acc-32); line-height: var(--acc-36); font-weight: var(--weight-heavy); letter-spacing: -0.4px; color: var(--acc-hero-text); }
  .account-hero-who { display: flex; align-items: center; gap: var(--space-4); min-width: 0; }
  .account-hero-image { flex: none; display: inline-flex; }
  .account-hero-image .profile-image { width: var(--acc-64); height: var(--acc-64); background: var(--acc-avatar); color: var(--acc-hero-text); box-shadow: none; font-size: var(--font-section); font-weight: var(--weight-heavy); }
  .account-hero-text { display: grid; gap: var(--space-1); min-width: 0; }
  /* Un nom long se coupe par « … » sur une ligne (LISEZMOI du 18.12, États). */
  .account-hero-name { font-size: var(--acc-24); line-height: var(--acc-hero-name-lh); font-weight: var(--weight-heavy); color: var(--acc-hero-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .account-hero-email { font-size: var(--font-small); line-height: var(--acc-hero-email-lh); color: var(--acc-hero-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* « Mon profil et mon CV › » : la pastille « Compatibilité » de la fiche, 44 px, fond blanc à 10 %. */
  .account-hero-link { display: inline-flex; align-items: center; gap: var(--space-2); min-height: var(--acc-44); margin-top: var(--space-5); padding: 0 var(--space-4); border-radius: var(--radius-pill); background: var(--acc-hero-tile); color: var(--acc-hero-text); font-size: var(--acc-15); font-weight: var(--weight-bold); text-decoration: none; }
  .account-hero-link .icon { width: var(--acc-18); height: var(--acc-18); stroke-width: 2.2; }
  .account-v2.band { position: relative; margin-top: calc(-1 * var(--acc-28)); padding: var(--space-2) 0 0; border-radius: var(--acc-28) var(--acc-28) 0 0; background: var(--surface); }
  .account-v2 > .container { padding: 0 var(--space-5); }
  .account-v2 .account-page { max-width: none; }
  .account-v2 .account-cap { margin: var(--space-6) 0 var(--space-1); }
  .account-v2 .account-group { padding: 0; background: transparent; border: 0; border-radius: 0; overflow: visible; }
  .account-v2 .account-line { min-height: 56px; padding: 0; border-radius: 0; }
  .account-v2 .account-line + .account-line { border-top: 1px solid var(--list-card-line); }
  .account-v2 .account-line-chevron .icon { width: var(--acc-18); height: var(--acc-18); stroke-width: 2.2; }
  .account-v2 .account-logout-group { margin-top: var(--space-6); padding-top: var(--space-2); border-top: 1px solid var(--list-card-line); }
  .account-v2 .account-logout-row { min-height: 56px; padding: var(--space-3) 0; }
}
@media (max-width: 820px) and (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .account-hero { --acc-hero-bg: var(--bg); } }
@media (max-width: 820px) { :root[data-theme="dark"] .account-hero { --acc-hero-bg: var(--bg); } }
</style>

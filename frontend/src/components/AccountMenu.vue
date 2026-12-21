<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, ref, watch } from "vue";

import { alertsDigest } from "../alertsDigest";
import { api } from "../api/client";
import { dateInList } from "../lib/dates/dates";
import { plural } from "../lib/format/format";
import { accountMenuRequest } from "../composables/useAccountMenu";
import { useAuth } from "../composables/useAuth";
import { useDismissLayer } from "../composables/useDismissLayer";
import { useProfileImage } from "../composables/useProfileImage";
import { useProfiles } from "../composables/useProfiles";
import { useTheme, type Theme } from "../composables/useTheme";
import AppIcon from "./AppIcon.vue";
import ProfileImage from "./ProfileImage.vue";
import SidePanel from "./SidePanel.vue";
import { radioKey } from "../radioKey";

// Le sélecteur « Apparence » ne se charge qu’à l’ouverture du panneau : il ne pèse pas sur le premier écran.
// LISEZMOI du lot 2 du 2.12, §3 (décision de Kevin du 2.12, point 3) : « Clair / Sombre / Auto » dans la ligne, le
// composant de ReglagesOrdinateur, appliqué au panneau « Mon compte » ; il remplace le menu.
const SegmentedControl = defineAsyncComponent(() => import("./SegmentedControl.vue"));

// Le panneau du compte (maquette du 8 novembre, docs/143, D24 ; remplace le menu « Compte, Se déconnecter » de
// docs/89) : l'image choisie, en haut à droite de l'ordinateur, ouvre un panneau latéral non modal de 420 px.
// En-tête : l'image (48 px), le nom et l'e-mail. « Mon compte » (profil et CV, alertes e-mail, réglages),
// « Affichage » (le mode sombre, appliqué tout de suite), « Aide », puis « Se déconnecter » en pied.
const { me, logout } = useAuth();
// Le profil affiché est lu dès l'ouverture de l'app (le bandeau « Revenir à … »).
const { load } = useProfiles();
const image = useProfileImage();
const { theme, setTheme } = useTheme();
const layer = useDismissLayer("compte");
const trigger = ref<HTMLButtonElement | null>(null);

const cvDate = ref<string | null>(null);
const searches = ref<number | null>(null);
const operatorEmail = ref<string | null>(null);

const label = computed(() => (image.firstName.value ? `Compte de ${image.firstName.value}` : "Compte"));
const themeModel = computed({ get: () => theme.value, set: (value: string) => setTheme(value as Theme) });
const THEMES = [
  { value: "light", label: "Clair", test: "theme-light" },
  { value: "dark", label: "Sombre", test: "theme-dark" },
  { value: "auto", label: "Auto", test: "theme-auto" },
];

// Les lignes de détail se lisent à l'ouverture : la date du dernier CV et le nombre de recherches suivies.
async function loadDetails(): Promise<void> {
  const [docs, alerts, privacy] = await Promise.all([
    api.GET("/api/documents").catch(() => ({ data: undefined })),
    api.GET("/api/alert-searches").catch(() => ({ data: undefined })),
    api.GET("/api/privacy").catch(() => ({ data: undefined })),
  ]);
  const cvs = (docs.data ?? []).filter((doc) => doc.kind !== "certificate").map((doc) => doc.uploaded_at).sort();
  cvDate.value = cvs.length ? dateInList(cvs[cvs.length - 1]!) : null;
  // Même compte que Candidatures et Mes alertes (alertsDigest) : une recherche dont l'alerte est créée ou reçue, pas les
  // recherches seulement proposées (audit du 1.12.2026, bug 11 : « 4 recherches suivies » sur un compte sans alerte).
  searches.value = alerts.data ? alertsDigest(alerts.data).active : null;
  operatorEmail.value = privacy.data?.contact?.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? null;
}

const accountRows = computed(() => [
  {
    to: "/profil",
    icon: "user" as const,
    title: "Mon profil et mon CV",
    detail: cvDate.value ? `CV mis à jour ${/^\d/.test(cvDate.value) ? "le " : ""}${cvDate.value}` : "CV, compétences, postes recherchés",
    test: "account-profile",
  },
  {
    to: "/candidatures/alertes",
    icon: "mail" as const,
    title: "Mes alertes e-mail",
    detail: searches.value === null ? "" : searches.value ? plural(searches.value, "recherche suivie", "recherches suivies") : "Aucune recherche suivie",
    test: "account-alerts",
  },
  // « Tes droits » (Kevin 19.11 : « Menu du compte sur ordinateur : oui ») : le titre seul, sans sous-texte ni valeur
  // (Kevin 1.12 : les autres entrées n'ont pas de valeur à droite).
  {
    to: "/compte/droits",
    icon: "scale" as const,
    title: "Tes droits",
    detail: "",
    test: "account-droits",
  },
  { to: "/reglages", icon: "settings" as const, title: "Réglages", detail: "Notifications, connexions, données", test: "account-settings" },
]);

function toggle(): void {
  layer.toggle(trigger.value);
  if (layer.open.value) void loadDetails();
}

async function signOut(): Promise<void> {
  layer.hide(false);
  await logout();
}

onMounted(() => {
  void load();
  void image.load();
});

// Un lien vers /compte sur ordinateur (router.ts, PR 20) : le panneau s'ouvre, comme au clic sur l'avatar.
watch(
  accountMenuRequest,
  async (wanted) => {
    if (!wanted) return;
    await nextTick();
    accountMenuRequest.value = false;
    if (!layer.open.value) toggle();
  },
  { immediate: true },
);
</script>

<template>
  <div class="account-menu">
    <!-- L'image choisie (ou les initiales), sans nom ni flèche. La légende reprend le nom accessible (WCAG 1.4.13). -->
    <button
      ref="trigger"
      type="button"
      class="header-round account-trigger"
      :aria-expanded="layer.open.value"
      aria-haspopup="dialog"
      :aria-label="label"
      :data-label="label"
      data-test="account-menu"
      @click="toggle"
    >
      <ProfileImage
        :choice="image.choice.value"
        :initials="image.initials.value"
        :size="44"
      />
    </button>
    <SidePanel
      modeless
      :open="layer.open.value"
      :title="image.name.value || 'Compte'"
      close-label="Fermer le menu"
      @close="layer.hide()"
    >
      <template #head="{ titleId }">
        <ProfileImage
          :choice="image.choice.value"
          :initials="image.initials.value"
          :size="48"
        />
        <div class="account-head-text">
          <h2
            :id="titleId"
            tabindex="-1"
            data-test="account-name"
          >
            {{ image.name.value || "Compte" }}
          </h2>
          <span
            v-if="image.email.value"
            class="account-head-email"
          >{{ image.email.value }}</span>
        </div>
      </template>
      <nav
        aria-label="Compte"
        data-test="account-panel"
      >
        <h3 class="panel-eyebrow">
          Mon compte
        </h3>
        <RouterLink
          v-for="row in accountRows"
          :key="row.to"
          :to="row.to"
          class="panel-row"
          :data-test="row.test"
          @click="layer.hide(false)"
        >
          <AppIcon :name="row.icon" />
          <span class="panel-row-text">
            <span class="panel-row-title">{{ row.title }}</span>
            <span
              v-if="row.detail"
              class="panel-row-detail"
            >{{ row.detail }}</span>
          </span>
          <AppIcon
            name="chevron"
            class="panel-row-chevron"
          />
        </RouterLink>
        <h3 class="panel-eyebrow">
          Affichage
        </h3>
        <!-- Lot 2 du 2.12, §3 : « Apparence » et le sélecteur Clair, Sombre, Auto dans la ligne (radiogroup). -->
        <div class="panel-row panel-row-static">
          <AppIcon name="moon" />
          <span class="panel-row-text panel-row-title">Apparence</span>
          <SegmentedControl
            v-model="themeModel"
            class="appearance-switch"
            label="Apparence"
            :options="THEMES"
            data-test="account-theme"
            @keydown="radioKey"
          />
        </div>
        <!-- « Aide » : masquée tant que l'e-mail de l'exploitant n'est pas renseigné (Kevin, 21.12, N26). -->
        <template v-if="operatorEmail">
          <h3 class="panel-eyebrow">
            Aide
          </h3>
          <a
            :href="`mailto:${operatorEmail}`"
            class="panel-row"
            data-test="account-help"
            @click="layer.hide(false)"
          >
            <AppIcon name="help" />
            <span class="panel-row-text panel-row-title">Aide et contact</span>
            <AppIcon
              name="external"
              class="panel-row-chevron"
            />
          </a>
        </template>
      </nav>
      <template
        v-if="me?.auth_enabled"
        #footer
      >
        <button
          type="button"
          class="account-logout"
          data-test="logout"
          @click="signOut"
        >
          <AppIcon name="logout" />Se déconnecter
        </button>
      </template>
    </SidePanel>
  </div>
</template>

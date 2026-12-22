<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import AppFooter from "./components/AppFooter.vue";
import KeptRouterView from "./components/KeptRouterView.vue";
import { DEMO_REFUSED_EVENT, UNAUTHORIZED_EVENT } from "./api/client";

import AppIcon from "./components/AppIcon.vue";
import AppHeader from "./components/AppHeader.vue";
import DemoBanner from "./components/DemoBanner.vue";
import BottomNav from "./components/BottomNav.vue";
import AssistantLauncher from "./components/AssistantLauncher.vue";
import AppToast from "./components/AppToast.vue";
import UndoToast from "./components/UndoToast.vue";
import DismissLayer from "./components/DismissLayer.vue";
import { closeAllLayers } from "./composables/useDismissLayer";
import MaintenanceOverlay from "./components/MaintenanceOverlay.vue";
import { LOGIN_PATH, leave, useAuth } from "./composables/useAuth";
import { useTabSignal } from "./composables/useTabSignal";
import { useCollect } from "./composables/useCollect";
import { pageToast } from "./composables/useToast";
import { useAutoGrow } from "./composables/useAutoGrow";
import { useFocusMode } from "./composables/useFocusMode";
import { useFileDownloads } from "./composables/useFileDownloads";
import { useMaintenance } from "./composables/useMaintenance";
import { usePhone } from "./composables/usePhone";
import { useProfiles } from "./composables/useProfiles";
import { PUBLIC_ROUTES } from "./router";

// La barre « compte changé » (bug 7) : rare, chargée seulement quand elle s'affiche (poids, issue #797).
const AccountChangedBar = defineAsyncComponent(() => import("./components/AccountChangedBar.vue"));

const { message, failed } = useCollect();
// Maintenance (docs/79) : la page d'attente, et le rappel à l'exploitant qui passe quand même.
const {
  waiting: maintenanceWaiting,
  message: maintenanceMessage,
  bypass: maintenanceBypass,
  reading: maintenanceReading,
  refused: maintenanceRefused,
  nextAt: maintenanceNextAt,
  retry: maintenanceRetry,
} = useMaintenance();

const { current: profile, main: mainProfile, choose } = useProfiles();
const route = useRoute();
const router = useRouter();
// La route de la page, connue avant la fin de la première navigation (l’en-tête est peint pendant qu’elle attend
// /api/auth/me) : l’adresse demandée, résolue sans les gardes. Sert à data-route sur <main>.
const routeName = computed(() => String((route.matched.length ? route.name : router.resolve(window.location.pathname + window.location.search).name) ?? ""));
// Fichiers préparés : le retour sur le lien lui-même (docs/59 §4).
useFileDownloads();
useAutoGrow();
const { me, loggedIn, load, expired } = useAuth();
// Compte changé ou déconnecté dans un autre onglet (bug 7) : la barre reste, les autres messages se taisent.
const { change: tabChange, start: startTabSignal, stop: stopTabSignal } = useTabSignal();
// Le pied de page (docs/126 §4) : ordinateur seulement. Sur téléphone, ses liens sont dans Compte › « Confidentialité
// et aide » et, sans connexion, le lien « Protection des données » en bas des pages (Kevin, 02.12).
const { phone } = usePhone();
// Page introuvable sur ordinateur, connecté (maquette du 8 novembre, PageIntrouvableOrdinateur) : l'en-tête complet.
const { phone: wide } = usePhone("(min-width: 1024px)");
// Le mode concentration (PR 42) cache l'en-tête comme une page nue.
const { focus } = useFocusMode();
// « Tes droits » (planche Droits) : sans en-tête sur téléphone seulement, l'en-tête complet sur ordinateur.
// Une page nue au téléphone peut garder l'en-tête pour une de ses vues (`barePhoneSauf`, Rendez-vous : la feuille
// complète ?feuille= reste la page d'avant, avec son en-tête).
const barePhone = computed(() => !!route.meta.barePhone && !(route.meta.barePhoneSauf && typeof route.query[route.meta.barePhoneSauf as string] === "string"));
const bare = computed(() => focus.value || (barePhone.value && phone.value) || (!!route.meta.bare && !(route.name === "not-found" && wide.value && !phone.value && loggedIn.value)));
const footer = computed(() => !bare.value && !phone.value);
// Un changement de page ferme le panneau ou le menu ouvert (docs/143, D24).
watch(() => route.fullPath, () => closeAllLayers());
function skipToContent(): void {
  document.getElementById("contenu")?.focus();
}
// Une page ouverte par la barre du bas ou le menu de l'en-tête : le focus passe au contenu, le lecteur d'écran
// annonce la nouvelle page (contrôle du 20.12, N28). Une page qui place le focus elle-même garde son choix.
watch(
  () => route.name,
  (now, before) => {
    if (before === undefined || now === before) return;
    void nextTick(() => {
      if (document.activeElement?.closest(".tab-bar, .topbar nav")) document.getElementById("contenu")?.focus({ preventScroll: true });
    });
  },
);

// Session finie (expirée, ou fermée depuis un autre onglet) : la page est rechargée sur la connexion, pour que
// rien du compte ne reste en mémoire ni à l'écran (incident du 2026-11-09).
function onUnauthorized(): void {
  // Déconnecté depuis un autre onglet (bug 7, point C) : la barre « Se reconnecter » le dit, la page reste
  // affichée avec ce qui était tapé (point D).
  if (tabChange.value === "deconnexion") return;
  expired();
  if (!PUBLIC_ROUTES.has(String(route.name))) {
    leave.to(`${LOGIN_PATH}?suite=${encodeURIComponent(route.fullPath)}`);
  }
}

// Le bouton Retour du navigateur peut ressortir la page d'avant la déconnexion de son cache (bfcache), avec les
// données affichées : elle est rechargée, et le routeur demande de nouveau la session.
function onPageShow(event: PageTransitionEvent): void {
  if (event.persisted) window.location.reload();
}


// Démo publique (docs/72) : une action refusée le dit, au lieu d'une erreur.
const demoRefused = ref("");
// Le seul refus de la démo (code demo_lecture_seule) : sa phrase, jamais le texte reçu.
function onDemoRefused(): void {
  demoRefused.value = "Dans la démo, rien n’est enregistré.";
}

onMounted(async () => {
  window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  window.addEventListener(DEMO_REFUSED_EVENT, onDemoRefused);
  window.addEventListener("pageshow", onPageShow);
  startTabSignal();
  await load();
});
onUnmounted(() => {
  window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  window.removeEventListener(DEMO_REFUSED_EVENT, onDemoRefused);
  window.removeEventListener("pageshow", onPageShow);
  stopTabSignal();
});
</script>

<template>
  <!-- Le premier arrêt au clavier saute l'en-tête, le bandeau et le menu (WCAG 2.4.1, audit du
       22.10.2026) ; visible seulement quand il a le focus. -->
  <a
    class="skip-link"
    href="#contenu"
    data-test="skip-link"
    @click.prevent="skipToContent"
  >Aller au contenu</a>
  <AppHeader v-if="!bare" />
  <div
    v-if="loggedIn && profile && !profile.is_main"
    class="profile-banner"
    role="status"
    data-test="profile-banner"
  >
    <strong>Profil d’essai : {{ profile.name }}</strong>
    <span>Seules les Formations suivent ce profil ; les autres pages restent les tiennes.</span>
    <button
      v-if="mainProfile"
      type="button"
      class="link"
      data-test="profile-back"
      @click="choose(mainProfile.id)"
    >
      <span class="with-icon"><AppIcon name="arrow-left" />Revenir à {{ mainProfile.name }}</span>
    </button>
  </div>
  <DemoBanner v-if="me?.demo && !bare" />
  <!-- Le bandeau « Annuler » (docs/108 §1). -->
  <UndoToast v-if="!tabChange" />
  <AppToast
    v-if="demoRefused && !tabChange"
    :message="demoRefused"
    data-test="demo-refused"
    @close="demoRefused = ''"
  />
  <AppToast
    v-if="pageToast && !tabChange"
    :message="pageToast"
    @close="pageToast = ''"
  />
  <AppToast
    v-if="message && !tabChange"
    :message="message"
    :error="failed"
    @close="message = ''"
  />
  <p
    v-if="maintenanceBypass"
    class="maintenance-bypass"
    role="status"
    data-test="maintenance-bypass"
  >
    Maintenance annoncée : la plateforme est fermée aux autres comptes. Pour la rouvrir :
    <code>jobbot maintenance off</code>.
  </p>
  <p
    v-else-if="maintenanceReading"
    class="maintenance-bypass reading"
    role="status"
    data-test="maintenance-reading"
  >
    Maintenance : tu peux consulter, pas encore enregistrer.{{ maintenanceMessage ? ` ${maintenanceMessage}` : "" }}
  </p>
  <AppToast
    v-if="maintenanceRefused && !tabChange"
    :message="maintenanceRefused"
    data-test="maintenance-refused"
    @close="maintenanceRefused = ''"
  />
  <!-- data-route : l’en-tête de l’app se cache sur téléphone dès la route connue, sans attendre la page (bandeau Démo
       qui remontait de 57 px au chargement de Préparer, « À traiter plus tard » de l’audit du 3.12). -->
  <main
    id="contenu"
    tabindex="-1"
    :data-route="routeName"
  >
    <KeptRouterView />
  </main>
  <AppFooter v-if="footer" />
  <!-- Sur téléphone, les deux pages de travail en bas de l'écran (docs/92). -->
  <BottomNav v-if="loggedIn" />
  <MaintenanceOverlay
    :waiting="maintenanceWaiting"
    :message="maintenanceMessage"
    :next-at="maintenanceNextAt"
    @retry="maintenanceRetry"
  />
  <DismissLayer />
  <AssistantLauncher v-if="loggedIn && !bare" />
  <AccountChangedBar
    v-if="tabChange"
    :change="tabChange"
  />
</template>

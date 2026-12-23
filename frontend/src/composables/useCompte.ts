import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import { api } from "../api/client";
import { useAuth } from "./useAuth";
import { useCollect } from "./useCollect";
import { usePhone } from "./usePhone";
import { usePlan } from "./usePlan";
import { useProfileImage } from "./useProfileImage";
import { useProfiles } from "./useProfiles";
import { useTheme } from "./useTheme";
import { useReturnRow } from "./useReturnRow";

// La logique de la page Compte (déplacée telle quelle depuis views/AccountView.vue le 22.12, pour la page neuve du
// téléphone, pages/CompteTelephone.vue, décision de Kevin du 22.12 « cartes à entête ») : le nom, l'image, les valeurs
// à droite des lignes, les profils d'essai, la collecte, la déconnexion.
export function useCompte() {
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

  return {
    me,
    signOut,
    theme,
    phone,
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
  };
}

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";

import AppIcon from "./AppIcon.vue";
import type { IconName } from "../icons";
import { api, type SiteOut } from "../api/client";
import { useAuth } from "../composables/useAuth";
import { useCollect } from "../composables/useCollect";
import { usePlan } from "../composables/usePlan";
import { useProfiles } from "../composables/useProfiles";

// « Recherche et outils » (planche ReglagesOutils du 18.11, §70) : Recherche (Objectif ORP, Sites suivis, Collecter
// maintenant) puis Outils (IA, Agenda, Formule, Administration). Chaque ligne ouvre sa rubrique ; la valeur à droite.
// Icônes seules, bleues, sans cadre (planche ; Kevin, 30.11). La démo ne collecte rien (docs/72) ; l’Administration, à l’exploitant.
// `more` (page Réglages de l'ordinateur, Kevin 30.11) : le même rangement, avec ce que l'ancien bloc « Recherche et
// outils » de l'ordinateur avait en plus : Rythme, État du service (exploitant) et le choix du profil d'essai.
const props = defineProps<{ orpTarget?: number | null; more?: boolean }>();
const emit = defineEmits<{ ready: [] }>();
const { me } = useAuth();
const { plan } = usePlan();
const { running, message, collectNow } = useCollect();
const router = useRouter();

const sites = ref<SiteOut[] | null>(null);
const agendaLinked = ref(false);
const profiles = useProfiles();
onMounted(async () => {
  if (props.more && !profiles.list.value) void profiles.load();
  try {
    const [sitesAnswer, tokens] = await Promise.all([
      api.GET("/api/sites").catch(() => null),
      api.GET("/api/agenda/tokens").catch(() => null),
    ]);
    sites.value = Array.isArray(sitesAnswer?.data) ? sitesAnswer.data : [];
    agendaLinked.value = Array.isArray(tokens?.data) && tokens.data.length > 0;
  } finally {
    emit("ready");
  }
});

const followed = computed(() => (sites.value ?? []).filter((site) => site.active));
const sitesLine = computed(() => {
  const names = followed.value.map((site) => site.name);
  if (!names.length) return "Aucun site suivi";
  return names.length > 3 ? `${names.slice(0, 3).join(", ")} et ${names.length - 3} autre${names.length > 4 ? "s" : ""}` : names.join(", ");
});
// « Sans limite · 42 notes ce mois » : la formule, puis les notes du mois.
const planLine = computed(() => {
  if (!plan.value) return "";
  const name = plan.value.unlimited ? "Sans limite" : plan.value.plan === "plus" ? "Plus" : "Essentiel";
  const used = plan.value.usage.find((usage) => usage.key === "score")?.used;
  return used === undefined ? name : `${name} · ${used} note${used > 1 ? "s" : ""} ce mois`;
});

type Row = { id: string; title: string; sub: string; icon: IconName; value?: string; rubrique: string; svg?: string; to?: string };
// Les deux icônes de la planche absentes du jeu commun (IA en rayons, Formule en carte) : dessinées ici, pour ne pas
// alourdir toutes les pages avec icons.ts.
const RAYS = '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>';
const CARD = '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>';
const research = computed<Row[]>(() => [
  {
    id: "account-orp",
    title: "Objectif ORP",
    sub: "Recherches demandées par mois",
    icon: "target",
    value: props.orpTarget ? String(props.orpTarget) : "",
    rubrique: "recherche",
  },
  {
    id: "account-sites",
    title: "Sites suivis",
    sub: sitesLine.value,
    icon: "globe",
    value: sites.value ? String(followed.value.length) : "",
    rubrique: "recherche",
  },
  ...(props.more ? [{ id: "account-rhythm", title: "Rythme", sub: "", icon: "clock" as const, rubrique: "rythme" }] : []),
]);
const tools = computed<Row[]>(() => [
  { id: "account-ai", title: "IA", sub: "Ce qu’elle lit et ce qu’elle écrit", icon: "spark", rubrique: "ia", svg: RAYS },
  {
    id: "account-tools",
    title: "Agenda",
    sub: "Rendez-vous ORP et entretiens",
    icon: "calendar",
    value: agendaLinked.value ? "Connecté" : "",
    rubrique: "outils",
  },
  { id: "account-plan", title: "Formule", sub: planLine.value, icon: "banknote", rubrique: "formule", svg: CARD },
  ...(me.value?.is_owner
    ? [{ id: "account-admin", title: "Administration", sub: "Comptes invités, état du service", icon: "shield" as const, rubrique: "plateforme" }]
    : []),
  // État du service : à l'exploitant seulement, comme l'Administration (Kevin, 30.11).
  ...(props.more && me.value?.is_owner
    ? [{ id: "account-diagnostic", title: "État du service", sub: "", icon: "activity" as const, rubrique: "", to: "/reglages/diagnostic" }]
    : []),
]);
const go = (row: Row) => void router.push(row.to ?? { path: "/reglages", query: { rubrique: row.rubrique } });
function onProfileChange(event: Event): void {
  profiles.choose(Number((event.target as HTMLSelectElement).value));
}
</script>

<template>
  <section
    id="recherche-outils"
    class="settings-section"
    data-test="section-recherche-outils"
  >
    <h2 class="section-title">
      Recherche
    </h2>
    <div class="rg-list rg-tools">
      <button
        v-for="row in research"
        :key="row.id"
        type="button"
        class="rg-link-row rg-link-two"
        :data-test="row.id"
        @click="go(row)"
      >
        <AppIcon
          :name="row.icon"
          class="rg-lead"
        />
        <span class="rg-label">{{ row.title }}<span
          v-if="row.sub"
          class="rg-sub"
        >{{ row.sub }}</span></span>
        <span
          v-if="row.value"
          class="rg-value"
        >{{ row.value }}</span>
        <AppIcon name="chevron" />
      </button>
      <div
        v-if="me && !me.demo"
        class="rg-link-row rg-link-two"
        data-test="tools-collect"
      >
        <AppIcon
          name="refresh"
          class="rg-lead"
        />
        <span class="rg-label">Collecter maintenant<span
          class="rg-sub"
          role="status"
        >{{ running ? "Relève en cours…" : message || "Relever tout de suite les offres des sites suivis" }}</span></span>
        <button
          type="button"
          class="rg-run"
          :aria-busy="running || undefined"
          :aria-disabled="running || undefined"
          data-test="account-collect"
          @click="running || collectNow()"
        >
          Lancer
        </button>
      </div>
    </div>
  </section>
  <section
    class="settings-section"
    data-test="section-outils-liste"
  >
    <h2 class="section-title">
      Outils
    </h2>
    <div class="rg-list rg-tools">
      <button
        v-for="row in tools"
        :key="row.id"
        type="button"
        class="rg-link-row rg-link-two"
        :data-test="row.id"
        @click="go(row)"
      >
        <!-- eslint-disable vue/no-v-html -- tracé fixe, écrit ici -->
        <svg
          v-if="row.svg"
          class="icon rg-lead"
          viewBox="0 0 24 24"
          aria-hidden="true"
          v-html="row.svg"
        />
        <!-- eslint-enable vue/no-v-html -->
        <AppIcon
          v-else
          :name="row.icon"
          class="rg-lead"
        />
        <span class="rg-label">{{ row.title }}<span
          v-if="row.sub"
          class="rg-sub"
        >{{ row.sub }}</span></span>
        <span
          v-if="row.value"
          class="rg-value"
        >{{ row.value }}</span>
        <AppIcon name="chevron" />
      </button>
    </div>
    <!-- Les profils d'essai de l'exploitant (docs/65) : seulement s'il y en a. -->
    <label
      v-if="more && profiles.list.value && profiles.list.value.items.length > 1"
      class="account-switch"
    >
      <span>Profil affiché</span>
      <select
        class="field-compact"
        :value="profiles.current.value?.id"
        data-test="profile-switcher"
        @change="onProfileChange"
      >
        <option
          v-for="profile in profiles.list.value.items"
          :key="profile.id"
          :value="profile.id"
        >
          {{ profile.name }} {{ profile.is_main ? "(principal)" : "(essai)" }}
        </option>
      </select>
    </label>
  </section>
</template>

<style>
/* §72f (Kevin, 18.11) : un seul bouton plein par écran ; « Lancer » passe du tonal pâle au contour bleu sur fond blanc. */
.rg-run { flex: none; min-height: 44px; padding: 0 var(--space-5); border: 1.5px solid var(--action); border-radius: var(--radius-pill); background: var(--surface); color: var(--primary-text); font: inherit; font-weight: var(--weight-bold); cursor: pointer; }
</style>

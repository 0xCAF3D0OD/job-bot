<script setup lang="ts">
import { computed } from "vue";
import { useRouter, type RouteLocationRaw } from "vue-router";

import type { IconName } from "../icons";
import { useCompte } from "../composables/useCompte";
import GroupCard from "../ui/GroupCard.vue";
import GroupRow from "../ui/GroupRow.vue";
// Gardées telles quelles : l'icône des lignes (les mêmes que l'app, couleurs gardées, Kevin 22.12), le logo, l'image de
// profil et le bandeau Démo.
import AppIcon from "../components/AppIcon.vue";
import BrandMark from "../components/BrandMark.vue";
import DemoBanner from "../components/DemoBanner.vue";
import ProfileImage from "../components/ProfileImage.vue";

// Compte au téléphone, refaite à neuf en cartes à entête (planches Compte et CompteDefilee du 22.12 soir,
// docs/maquette/2026-12-22/compte ; décision de Kevin du 22.12, docs/decisions/archive/2026-12-22-1526-cartes-entete-telephone.md,
// et ses réponses du 22.12 : fond gris, cartes blanches, icônes de couleur gardées, groupes sans repli, barre du bas
// inchangée). L'ordinateur garde views/AccountView.vue ; la logique est la même (composables/useCompte.ts) :
// - la zone bleue du haut : le logo, « Compte », l'image de profil, le nom, « Ton profil et ton CV » ;
// - Ton parcours, Préférences, Recherche et outils, Confidentialité et aide : les lignes de l'app, dans le même ordre, avec
//   leur valeur à droite ; Se déconnecter en --danger, sans chevron, au bas de la dernière carte ;
// - Administration et le choix du profil d'essai, sans planche : gardés, au même style que les autres lignes.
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
const router = useRouter();

type Ton = "violet" | "blue" | "green" | "peach";
type Ligne = {
  cle: string;
  titre: string;
  icone: IconName;
  ton?: Ton;
  valeur?: string;
  vers?: RouteLocationRaw;
  href?: string;
  agir?: () => void;
  occupe?: boolean;
  test: string;
};
type Groupe = { cle: string; titre: string; lignes: Ligne[] };

const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const groupes = computed<Groupe[]>(() => [
  {
    cle: "parcours",
    titre: "Ton parcours",
    lignes: [
      {
        cle: "droits",
        titre: "Tes droits",
        icone: "scale",
        ton: "peach",
        valeur: rightsDays.value === null ? undefined : `${pluriel(rightsDays.value, "jour")} ${rightsDays.value > 1 ? "restants" : "restant"}`,
        vers: "/compte/droits",
        test: "account-droits",
      },
      {
        cle: "formations",
        titre: "Formations",
        icone: "graduation",
        ton: "violet",
        valeur: trainingsInProgress.value > 0 ? `${trainingsInProgress.value} en cours` : undefined,
        vers: "/bilan/formations",
        test: "account-trainings",
      },
      {
        cle: "cv",
        titre: "CV et lettres",
        icone: "file",
        ton: "blue",
        valeur: cvCount.value === null ? undefined : String(cvCount.value),
        vers: { path: "/profil", query: { onglet: "parcours" } },
        test: "account-cv",
      },
    ],
  },
  {
    cle: "preferences",
    titre: "Préférences",
    lignes: [
      { cle: "criteres", titre: "Critères de recherche", icone: "search", ton: "green", vers: "/profil", test: "account-criteria" },
      { cle: "notifications", titre: "Notifications", icone: "bell", ton: "peach", vers: rubric("notifications"), test: "account-notifications" },
      { cle: "apparence", titre: "Apparence", icone: "moon", valeur: THEME_LABEL[theme.value], vers: rubric("affichage"), test: "account-appearance" },
    ],
  },
  {
    cle: "outils",
    titre: "Recherche et outils",
    lignes: [
      { cle: "orp", titre: "Objectif ORP et sites", icone: "flag", ton: "green", vers: rubric("recherche"), test: "account-orp" },
      { cle: "alertes", titre: "Alertes e-mail", icone: "mail", ton: "blue", vers: "/candidatures/alertes", test: "account-alerts" },
      { cle: "rythme", titre: "Rythme", icone: "clock", ton: "peach", vers: rubric("rythme"), test: "account-rhythm" },
      { cle: "ia", titre: "IA", icone: "spark", ton: "peach", vers: rubric("ia"), test: "account-ai" },
      { cle: "agenda", titre: "Agenda", icone: "calendar", vers: rubric("outils"), test: "account-tools" },
      { cle: "formule", titre: "Formule", icone: "tag", valeur: planName.value, vers: rubric("formule"), test: "account-plan" },
      ...(owner.value ? [{ cle: "admin", titre: "Administration", icone: "settings" as IconName, vers: rubric("plateforme"), test: "account-admin" }] : []),
      // La démo ne collecte rien (docs/72) ; une action, pas une page : sans chevron.
      ...(me.value && !me.value.demo
        ? [
            {
              cle: "collecte",
              titre: "Collecter maintenant",
              icone: "refresh" as IconName,
              valeur: running.value ? "En cours…" : undefined,
              agir: () => void (running.value || collectNow()),
              occupe: running.value,
              test: "account-collect",
            },
          ]
        : []),
    ],
  },
  {
    cle: "confidentialite",
    titre: "Confidentialité et aide",
    lignes: [
      { cle: "donnees", titre: "Tes données", icone: "database", vers: rubric("donnees"), test: "account-data" },
      ...(me.value?.auth_enabled && !me.value.demo
        ? [{ cle: "connexions", titre: "Connexions", icone: "plug" as IconName, vers: rubric("connexions"), test: "account-connections" }]
        : []),
      { cle: "ia-donnees", titre: "L’IA et tes données", icone: "shield", vers: { path: "/tes-donnees", hash: "#ia" }, test: "account-ai-data" },
      { cle: "protection", titre: "Protection des données", icone: "file-lock", vers: "/tes-donnees", test: "account-privacy-page" },
      { cle: "a-propos", titre: "À propos de jobA1", icone: "info", vers: "/a-propos", test: "account-about" },
      ...(operatorEmail.value ? [{ cle: "aide", titre: "Aide", icone: "help" as IconName, href: `mailto:${operatorEmail.value}`, test: "account-help" }] : []),
      ...(showDiagnostic.value ? [{ cle: "diagnostic", titre: "État du service", icone: "activity" as IconName, vers: "/reglages/diagnostic", test: "account-diagnostic" }] : []),
    ],
  },
]);

const lien = (ligne: Ligne): string | undefined => (ligne.vers ? router.resolve(ligne.vers).href : ligne.href);
function choisir(ligne: Ligne): void {
  if (ligne.agir) ligne.agir();
  else if (ligne.vers) void router.push(ligne.vers);
  else if (ligne.href) window.location.href = ligne.href;
}
</script>

<template>
  <div
    class="p-compte"
    data-test="compte-telephone"
  >
    <DemoBanner
      v-if="me?.demo"
      under-head
    />
    <div
      class="p-compte-liste"
      data-test="account-page"
      @click.capture="rememberRow"
    >
      <!-- La zone bleue du haut (planche Compte) : la première carte la recouvre de 28 px. -->
      <div
        class="p-compte-haut"
        data-test="account-hero"
      >
        <div class="p-compte-marque">
          <BrandMark :size="28" />
          <h1 class="p-compte-titre">
            Compte
          </h1>
        </div>
        <RouterLink
          to="/profil"
          class="p-compte-profil"
          :aria-label="`${name || 'Ton profil'}, ton profil et ton CV`"
          data-test="account-profile-card"
        >
          <span
            class="p-compte-image"
            data-test="account-image"
          >
            <ProfileImage
              :choice="image.choice.value"
              :initials="initials || image.initials.value"
              :size="64"
            />
          </span>
          <span class="p-compte-qui">
            <strong class="p-compte-nom">{{ name || "Ton profil" }}</strong>
            <span class="p-compte-lien">Ton profil et ton CV</span>
          </span>
          <AppIcon
            name="chevron"
            class="p-compte-chevron"
          />
        </RouterLink>
      </div>

      <GroupCard
        v-for="(groupe, n) in groupes"
        :id="`compte-${groupe.cle}`"
        :key="groupe.cle"
        :titre="groupe.titre"
        teinte="blanc"
        :repliable="false"
        :couche="n + 1"
        :derniere="n === groupes.length - 1"
        :test="`account-${groupe.cle}`"
      >
        <!-- Les profils d'essai de l'exploitant (docs/65), sans planche : en tête du premier groupe, tels qu'avant. -->
        <label
          v-if="n === 0 && list && list.items.length > 1"
          class="p-compte-essai"
        >
          <span>Profil affiché</span>
          <select
            class="field-compact"
            :value="current?.id"
            data-test="profile-switcher"
            @change="onProfileChange"
          >
            <option
              v-for="profil in list.items"
              :key="profil.id"
              :value="profil.id"
            >
              {{ profil.name }} {{ profil.is_main ? "(principal)" : "(essai)" }}
            </option>
          </select>
        </label>
        <ul class="p-compte-lignes">
          <li
            v-for="ligne in groupe.lignes"
            :key="ligne.cle"
          >
            <GroupRow
              :href="lien(ligne)"
              retrait="icone"
              taille="petite"
              :chevron="!ligne.agir"
              :titre="ligne.titre"
              :aria-busy="ligne.occupe || undefined"
              :aria-disabled="ligne.occupe || undefined"
              :test="ligne.test"
              @select="choisir(ligne)"
            >
              <template #debut>
                <AppIcon
                  :name="ligne.icone"
                  :class="['p-compte-icone', ligne.ton]"
                />
              </template>
              <template
                v-if="ligne.valeur"
                #fin
              >
                <span class="p-compte-valeur"><span class="visually-hidden">, </span>{{ ligne.valeur }}</span>
              </template>
            </GroupRow>
          </li>
          <!-- « Se déconnecter » : la dernière ligne, en --danger, après un trait, sans chevron. -->
          <li v-if="n === groupes.length - 1 && me?.auth_enabled">
            <GroupRow
              retrait="icone"
              taille="petite"
              class="p-compte-sortir"
              titre="Se déconnecter"
              test="logout"
              @select="signOut"
            >
              <template #debut>
                <AppIcon
                  name="logout"
                  class="p-compte-icone p-compte-rouge"
                />
              </template>
            </GroupRow>
          </li>
        </ul>
      </GroupCard>
      <!-- L'état de la collecte, dit aux lecteurs d'écran ; la ligne le montre à l'écran. -->
      <p
        v-if="me && !me.demo"
        class="visually-hidden"
        role="status"
        data-test="account-collect-status"
      >
        {{ running ? "Relève en cours…" : collectMessage }}
      </p>
    </div>
  </div>
</template>

<style scoped>
/* La page occupe l'écran au-dessus de la barre du bas : la zone du haut et les cartes défilent ensemble, l'entête de
   chaque carte se colle en haut. Fond gris, cartes blanches (réponse 3 de Kevin du 22.12). */
.p-compte {
  --page-pad: var(--space-5);
  --groupe-page: var(--bg-gris);
  --compte-haut: #1A3496;
  --compte-haut-texte: #FFFFFF;
  --compte-haut-sous: #E8ECFB;
  --compte-ligne: 56px;
  --compte-sortir: 64px;
  --compte-icone: 22px;
  --compte-petit: 18px;
  --compte-titre: 32px;
  /* La planche garde 17 px entre le chevron du profil et le bord droit de la zone bleue. */
  --compte-profil-droite: 17px;
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg-gris); color: var(--text);
}
.p-compte-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; scrollbar-width: none; }
/* La zone bleue : 20 px autour, 52 px en bas pour que la première carte (remontée de 28 px) ne coupe pas l'image. */
.p-compte-haut {
  --logo-line: var(--compte-haut-texte);
  flex: none; padding: var(--space-5) var(--space-5) calc(var(--space-6) + var(--pile-r)); background: var(--compte-haut); color: var(--compte-haut-texte);
}
.p-compte-marque { display: flex; align-items: center; gap: var(--space-2); margin: 0 0 var(--space-6); }
.p-compte-titre { margin: 0; font-size: var(--compte-titre); line-height: var(--title-tab-lh); font-weight: var(--weight-heavy); letter-spacing: -0.4px; color: inherit; }
.p-compte-profil { display: flex; align-items: center; gap: var(--space-4); min-height: var(--compte-sortir); margin-right: var(--compte-profil-droite); color: inherit; text-decoration: none; -webkit-tap-highlight-color: transparent; }
.p-compte-profil:focus-visible { outline: 2px solid var(--compte-haut-texte); outline-offset: 2px; }
/* Toute la carte se colle à 12 px du haut (la marge de la planche CompteDefilee) : la suivante la recouvre en montant. */
.p-compte-liste > .ui-groupe { position: sticky; top: var(--space-3); }
.p-compte-haut + .ui-groupe { margin-top: calc(-1 * var(--groupe-over)); }
.p-compte-image { flex: none; display: inline-flex; }
.p-compte-image :deep(.profile-image) {
  width: var(--compte-sortir); height: var(--compte-sortir); background: var(--compte-haut-texte); color: var(--compte-haut); box-shadow: none;
  font-size: var(--font-section); font-weight: var(--weight-heavy);
}
.p-compte-qui { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--hairline-2); }
.p-compte-nom { font-size: var(--font-section); line-height: var(--title-login); font-weight: var(--weight-heavy); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.p-compte-lien { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--compte-haut-sous); }
.p-compte-chevron { flex: none; width: var(--compte-icone); height: var(--compte-icone); stroke-width: 2.2; }
.p-compte-essai { display: flex; align-items: center; gap: var(--space-3); margin: 0 0 var(--space-2); font-size: var(--font-small); color: var(--text-secondary); }
.p-compte-lignes { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
.p-compte-lignes > li + li > :deep(.ui-ligne)::before {
  content: ""; position: absolute; top: 0; left: var(--ligne-retrait); right: var(--space-5); height: 1px; background: var(--line-muted);
}
/* Les lignes du Compte : 56 px, le titre semi-gras sur une ligne, l'icône de 22 px, 16 px avant le titre. */
.p-compte-lignes :deep(.ui-ligne) { min-height: var(--compte-ligne); gap: var(--space-4); }
.p-compte-lignes :deep(.ui-ligne.retrait-icone .ui-ligne-debut) { width: var(--compte-icone); height: var(--compte-icone); margin: 0; }
.p-compte-lignes :deep(.ui-ligne .ui-ligne-titre) { font-weight: var(--weight-semibold); }
.p-compte-icone { width: var(--compte-icone); height: var(--compte-icone); stroke-width: 2; color: var(--row-icon); }
.p-compte-icone.violet { color: var(--agency-text); }
.p-compte-icone.blue { color: var(--primary-graphic); }
.p-compte-icone.green { color: var(--success); }
.p-compte-icone.peach { color: var(--icon-peach); }
.p-compte-icone.p-compte-rouge { color: var(--danger); }
.p-compte-valeur { min-width: 0; font-weight: var(--weight-regular); font-size: var(--font-label); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.p-compte-lignes :deep(.ui-ligne[aria-disabled="true"]) { cursor: progress; }
.p-compte-sortir { min-height: var(--compte-sortir); }
.p-compte-lignes :deep(.p-compte-sortir) { min-height: var(--compte-sortir); }
.p-compte-lignes :deep(.ui-ligne.p-compte-sortir .ui-ligne-titre) { font-weight: var(--weight-bold); color: var(--danger); }
</style>

<style>
/* Sombre : la zone du haut en bleu nuit (planche CompteSombre), le nom en clair, la ligne du dessous en gris. */
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .p-compte { --compte-haut: #232B45; --compte-haut-sous: var(--text-secondary); }
}
:root[data-theme="dark"] .p-compte { --compte-haut: #232B45; --compte-haut-sous: var(--text-secondary); }
</style>

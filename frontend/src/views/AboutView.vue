<script setup lang="ts">
import { onMounted, ref } from "vue";

import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import PageHero from "../components/PageHero.vue";
import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";

// À propos de jobA1 (docs/126 §4 ; planches APropos et AProposSombre du 02.12, décision de Kevin du 02.12) : en haut
// les liens venus du pied de page (Conditions d'utilisation, Accessibilité) et la version, puis pourquoi jobA1, ce
// qu'il promet, qui est derrière, chacun dans sa carte. La mention GeoNames (licence CC BY 4.0) reste tout en bas.
// Publique, comme Protection des données. Le texte « Pourquoi » est un premier jet, à relire par l'exploitant.
const contact = ref<string | null>(null);
const version = __APP_VERSION__;
const { phone } = usePhone();
const { loggedIn } = useAuth();

onMounted(async () => {
  const { data } = await api.GET("/api/privacy");
  contact.value = data?.contact ?? null;
});
</script>

<template>
  <PageHero
    title="À propos de jobA1"
    class="about-head"
  >
    <!-- Sur téléphone, on arrive du Compte (ligne « À propos de jobA1 ») : la flèche y ramène. -->
    <template
      v-if="phone && loggedIn"
      #back
    >
      <RouterLink
        to="/compte"
        class="about-back"
        aria-label="Retour au compte"
        data-test="about-back"
      >
        <AppIcon name="arrow-left" />
      </RouterLink>
    </template>
  </PageHero>
  <section class="band about-v2">
    <div
      class="container narrow about-page"
      data-test="about"
    >
      <div class="about-card">
        <RouterLink
          to="/conditions"
          class="about-row about-link"
          data-test="about-terms"
        >
          <span class="about-row-title">Conditions d’utilisation</span>
          <span
            class="about-chevron"
            aria-hidden="true"
          ><AppIcon name="chevron" /></span>
        </RouterLink>
        <RouterLink
          to="/accessibilite"
          class="about-row about-link"
          data-test="about-accessibility"
        >
          <span class="about-row-title">Accessibilité</span>
          <span
            class="about-chevron"
            aria-hidden="true"
          ><AppIcon name="chevron" /></span>
        </RouterLink>
        <p
          class="about-row"
          data-test="about-version"
        >
          <span class="about-row-title">Version</span>
          <span class="about-row-value"><span class="visually-hidden">, </span>{{ version }}</span>
        </p>
      </div>

      <h2>Pourquoi jobA1</h2>
      <div class="about-card">
        <p class="about-text">
          Chercher un emploi, c’est trouver les bonnes offres et prouver chaque mois ses recherches. jobA1 s’occupe des justificatifs et t’aide pour les offres.
        </p>
      </div>

      <h2>Ce que jobA1 promet</h2>
      <ul class="about-card about-list">
        <li class="about-text">
          Le suivi de tes candidatures et tes justificatifs ORP restent gratuits, sans limite.
        </li>
        <li class="about-text">
          Tes coordonnées ne partent jamais à l’IA.
        </li>
        <li class="about-text">
          jobA1 ne postule jamais à ta place et ne se connecte pas à tes comptes sur les sites d’emploi.
        </li>
        <li class="about-text">
          <RouterLink
            to="/tes-donnees"
            class="about-inline-link"
          >
            Protection des données
          </RouterLink> : ce qui est gardé, et pour combien de temps.
        </li>
      </ul>

      <h2>Qui est derrière</h2>
      <div class="about-card">
        <p class="about-text">
          jobA1 est conçu et développé par Kevin Di Nocera. Le code est public : chacun peut le lire et vérifier ce qu’il fait.
        </p>
        <!-- Les coordonnées de l'exploitant, quand il les a données (fonction de main absente de la planche). -->
        <p
          v-if="contact"
          class="about-text privacy-contact"
          data-test="about-contact"
        >
          {{ contact }}
        </p>
        <a
          href="https://github.com/0xCAF3D0OD/job-bot"
          target="_blank"
          rel="noopener noreferrer"
          class="about-row about-link"
          data-test="about-code"
        >
          <span class="about-row-title">Voir le code<span class="visually-hidden"> (nouvel onglet)</span></span>
          <span
            class="about-chevron"
            aria-hidden="true"
          ><AppIcon name="external" /></span>
        </a>
      </div>

      <!-- Obligatoire (licence CC BY 4.0) : visible, dans un encart doux tout en bas. -->
      <p
        class="about-credit"
        data-test="about-geonames"
      >
        Distances calculées avec les numéros postaux suisses de <a
          href="https://www.geonames.org/"
          target="_blank"
          rel="noopener noreferrer"
        >GeoNames<span class="visually-hidden"> (geonames.org, nouvel onglet)</span></a>, sous licence <a
          href="https://creativecommons.org/licenses/by/4.0/deed.fr"
          target="_blank"
          rel="noopener noreferrer"
        >CC BY 4.0<span class="visually-hidden"> (nouvel onglet)</span></a>. Copiés une fois dans le code : aucun appel externe.
      </p>
    </div>
  </section>
</template>

<style>
/* À propos de jobA1 (planches APropos et AProposSombre du 02.12). Les cartes et les lignes reprennent celles du Compte
   (bordure --row-sep, arrondi --radius-card, traits --line-soft, lignes de 56 px, chevron de 20 px). */
.about-v2 { --ab-h2: 18px; --ab-row: 56px; --ab-chevron: 24px; --ab-chevron-icon: 20px; --ab-back: 44px; --ab-credit-lh: 19px; --ab-radius: 20px; }
.about-v2.band { padding: var(--space-2) 0 var(--space-12); border-top: 0; }
.about-page { display: grid; max-width: 40rem; }
.about-page h2 { margin: var(--space-5) var(--space-1) var(--space-2); font-size: var(--ab-h2); font-weight: var(--weight-heavy); }
.about-card { margin: 0; padding: 0; list-style: none; background: var(--surface); border: 1px solid var(--row-sep); border-radius: var(--ab-radius); overflow: hidden; }
.about-card > * + * { border-top: 1px solid var(--line-soft); }
.about-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); box-sizing: border-box; min-height: var(--ab-row); margin: 0; padding: var(--space-3) var(--space-4); color: var(--text); text-decoration: none; }
.about-link:hover .about-row-title { text-decoration: underline; }
.about-row-title { font-size: var(--font-body); font-weight: var(--weight-semibold); }
.about-row-value { font-size: var(--font-label); color: var(--text-secondary); }
.about-chevron { flex: none; display: grid; place-items: center; width: var(--ab-chevron); height: var(--ab-chevron); color: var(--chevron); }
.about-chevron .icon { width: var(--ab-chevron-icon); height: var(--ab-chevron-icon); stroke-width: 2.4; }
.about-text { margin: 0; padding: var(--space-3) var(--space-4); font-size: var(--font-label); line-height: var(--leading-normal); }
.about-inline-link { font-weight: var(--weight-bold); text-decoration: none; }
/* Audit du 14.12, n° 53 : « Protection des données » dans le texte, zone de clic de 44 px de haut sur téléphone. */
@media (max-width: 820px) {
  .about-inline-link { position: relative; }
  .about-inline-link::before { content: ""; position: absolute; left: 50%; top: 50%; width: max(100%, 2.75rem); height: max(100%, 2.75rem); transform: translate(-50%, -50%); }
}
.about-credit { margin: var(--space-4) 0 0; padding: var(--space-3) var(--space-4); border-radius: var(--radius-card); background: var(--info-soft-bg); color: var(--info-soft-text); font-size: var(--font-small); line-height: var(--ab-credit-lh); }
.about-credit a { color: inherit; font-weight: var(--weight-bold); }
/* Téléphone (planche APropos) : la flèche et le titre sur la même ligne. */
.about-head:has(.about-back) { display: flex; align-items: center; gap: var(--space-1); }
.about-head:has(.about-back) { --ab-h1: 22px; --ab-back-icon: 24px; }
.about-head:has(.about-back) h1 { margin: 0; font-size: var(--ab-h1); font-weight: var(--weight-heavy); }
.about-back .icon { width: var(--ab-back-icon); height: var(--ab-back-icon); stroke-width: 2.2; }
.about-back { --ab-back: 44px; display: inline-grid; place-items: center; width: var(--ab-back); height: var(--ab-back); margin-left: calc(var(--space-3) * -1); color: var(--text); }
</style>

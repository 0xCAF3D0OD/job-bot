<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";

import { api, type AlertsPage } from "../api/client";
import type { SearchGroup } from "../lib/alerts/alertsState";
import EnTeteSousPage from "../ui/EnTeteSousPage.vue";
import FeuilleBas from "../ui/FeuilleBas.vue";
import { FORMES_NOTIFICATION } from "../ui/formesNotification";
import GroupCard from "../ui/GroupCard.vue";
import GroupRow from "../ui/GroupRow.vue";
import Icone from "../ui/Icone.vue";
import { aConfirmer, etatSite, initiales, resumeSite } from "./alertesLignes";

// La page d'une recherche au téléphone (planches AlertesRecherche, AlertesSite, AlertesRechercheMenu et AlertesSupprimer
// du 22.12 soir ; accord de Kevin du 22.12) : le titre (les mots), les lieux dessous, « ⋯ » ; une carte « Sites », un
// site par ligne avec sa tuile, son état et l'action à faire (« Créer », « Confirmer »). Toucher un site actif ouvre sa
// feuille (voir les offres, modifier sur le site, ne plus suivre) ; « ⋯ » : modifier la recherche, ne plus suivre,
// supprimer (avec confirmation). Les actions passent par la page des alertes, qui garde l'état (composables/useAlertes.ts).
const props = defineProps<{ page: AlertsPage; groupe: SearchGroup }>();
const emit = defineEmits<{
  creer: [site: string, terms: string];
  confirme: [searchId: number];
  nePlusSuivre: [groupe: SearchGroup];
  modifier: [];
  mise: [page: AlertsPage];
}>();
const router = useRouter();

type Site = SearchGroup["sites"][number];
const lieux = computed(() => props.groupe.locations.join(", ") || "Toute la Suisse");
const ouvert = ref(true);
const pluriel = (n: number) => `${n} ${n > 1 ? "sites" : "site"}`;

// Un site : « Créer » lance le pas à pas, « Confirmer » ouvre le lien du site ; sinon sa feuille.
const feuilleSite = ref<Site | null>(null);
function toucherSite(site: Site): void {
  const lien = aConfirmer(props.page, props.groupe, site);
  if (lien && lien !== true) {
    window.open(lien.url, "_blank", "noopener,noreferrer");
    emit("confirme", lien.search_id);
  } else if (lien || site.state.kind === "todo") emit("creer", site.slug, props.groupe.terms);
  else feuilleSite.value = site;
}
function voirOffres(site: Site): void {
  feuilleSite.value = null;
  void router.push({ path: "/candidatures/offres", query: { site: site.slug } });
}
function nePlusSuivre(): void {
  feuilleSite.value = null;
  menu.value = false;
  emit("nePlusSuivre", props.groupe);
}

// « ⋯ » : le menu de la recherche, puis la confirmation avant de supprimer.
const menu = ref(false);
const confirmer = ref(false);
const suppression = ref(false);
const echec = ref("");
function modifier(): void {
  menu.value = false;
  emit("modifier");
}
function demanderSuppression(): void {
  menu.value = false;
  echec.value = "";
  confirmer.value = true;
}
async function supprimer(): Promise<void> {
  if (suppression.value) return;
  suppression.value = true;
  echec.value = "";
  try {
    let derniere: AlertsPage | undefined;
    for (const id of props.groupe.ids) {
      const { data } = await api.DELETE("/api/alert-searches/{search_id}", { params: { path: { search_id: id } } });
      if (!data) throw new Error();
      derniere = data;
    }
    confirmer.value = false;
    if (derniere) emit("mise", derniere);
  } catch {
    echec.value = "Suppression impossible : réessaie dans un instant.";
  } finally {
    suppression.value = false;
  }
}
</script>

<template>
  <div class="p-recherche-tete">
    <EnTeteSousPage
      :title="groupe.terms"
      back="/candidatures/alertes"
      back-label="Retour aux alertes e-mail"
      back-test="alert-search-back"
    >
      <button
        type="button"
        class="p-recherche-plus"
        :aria-label="`Options de la recherche ${groupe.terms}`"
        aria-haspopup="dialog"
        data-test="alert-search-more"
        @click="menu = true"
      >
        <Icone
          :formes="FORMES_NOTIFICATION"
          name="points"
        />
      </button>
    </EnTeteSousPage>
    <p class="p-recherche-lieux">
      {{ lieux }}
    </p>
  </div>
  <div class="p-recherche-liste">
    <GroupCard
      id="alertes-sites"
      titre="Sites"
      :compte="pluriel(groupe.sites.length)"
      :ouvert="ouvert"
      derniere
      test="alert-search-sites"
      @toggle="ouvert = !ouvert"
    >
      <ul class="p-recherche-lignes">
        <li
          v-for="site in groupe.sites"
          :key="site.slug"
        >
          <GroupRow
            retrait="tuile"
            taille="moyenne"
            chevron
            :titre="site.name"
            :label="`${site.name}, ${etatSite(page, groupe, site).texte}${etatSite(page, groupe, site).action ? `, ${etatSite(page, groupe, site).action}` : ''}`"
            :aria-haspopup="etatSite(page, groupe, site).action ? undefined : 'dialog'"
            :test="`alert-site-${site.slug}`"
            @select="toucherSite(site)"
          >
            <template #debut>
              <span
                class="p-recherche-tuile"
                aria-hidden="true"
              >{{ initiales(site.name) }}</span>
            </template>
            <template #sous>
              <span :class="['p-recherche-etat', etatSite(page, groupe, site).ton]">{{ etatSite(page, groupe, site).texte }}</span>
            </template>
            <template
              v-if="etatSite(page, groupe, site).action"
              #fin
            >
              <span class="p-recherche-action">{{ etatSite(page, groupe, site).action }}</span>
            </template>
          </GroupRow>
        </li>
      </ul>
    </GroupCard>
  </div>

  <FeuilleBas
    :open="!!feuilleSite"
    :titre="feuilleSite ? `${groupe.terms} sur ${feuilleSite.name}` : ''"
    :sous="feuilleSite ? resumeSite(page, groupe, feuilleSite) : undefined"
    test="alert-sheet"
    @close="feuilleSite = null"
  >
    <div
      v-if="feuilleSite"
      class="p-recherche-choix"
    >
      <a
        :href="router.resolve({ path: '/candidatures/offres', query: { site: feuilleSite.slug } }).href"
        data-test="alert-offers"
        @click.exact.prevent="voirOffres(feuilleSite)"
      >
        <span class="p-recherche-choix-textes"><b>Voir les offres de cette alerte</b></span>
        <Icone
          name="chevron-droite"
          :size="20"
          class="p-recherche-chevron"
        />
      </a>
      <a
        v-if="feuilleSite.url"
        :href="feuilleSite.url"
        target="_blank"
        rel="noopener noreferrer"
        data-test="alert-edit"
      >
        <span class="p-recherche-choix-textes"><b>Modifier sur {{ feuilleSite.name }}</b><span>Nouvel onglet</span></span>
      </a>
      <button
        type="button"
        data-test="alert-remove"
        @click="nePlusSuivre"
      >
        <span class="p-recherche-choix-textes"><b>Ne plus suivre cette recherche</b><span>Elle reste enregistrée, en pause</span></span>
      </button>
    </div>
  </FeuilleBas>

  <FeuilleBas
    :open="menu"
    :titre="groupe.terms"
    :sous="lieux"
    test="alert-search-menu"
    @close="menu = false"
  >
    <div class="p-recherche-choix">
      <button
        type="button"
        data-test="alert-search-edit"
        @click="modifier"
      >
        <span class="p-recherche-choix-textes"><b>Modifier la recherche</b></span>
        <Icone
          name="chevron-droite"
          :size="20"
          class="p-recherche-chevron"
        />
      </button>
      <button
        type="button"
        data-test="alert-search-pause"
        @click="nePlusSuivre"
      >
        <span class="p-recherche-choix-textes"><b>Ne plus suivre</b><span>Elle reste enregistrée, en pause</span></span>
      </button>
      <button
        type="button"
        data-test="alert-search-delete"
        @click="demanderSuppression"
      >
        <span class="p-recherche-choix-textes"><b class="danger">Supprimer</b><span>Elle disparaît de tes alertes</span></span>
      </button>
    </div>
  </FeuilleBas>

  <FeuilleBas
    :open="confirmer"
    :titre="`Supprimer « ${groupe.terms} » ?`"
    :fermer="false"
    test="alert-search-confirm-delete"
    @close="confirmer = false"
  >
    <p class="p-recherche-phrase">
      Tu ne recevras plus ses offres. Celles déjà reçues restent.
    </p>
    <p
      v-if="echec"
      class="p-recherche-echec"
      role="alert"
    >
      {{ echec }}
    </p>
    <div class="p-recherche-boutons">
      <button
        type="button"
        class="garder"
        data-test="alert-search-keep"
        @click="confirmer = false"
      >
        Garder
      </button>
      <button
        type="button"
        class="supprimer"
        :aria-busy="suppression ? 'true' : undefined"
        data-test="alert-search-delete-confirm"
        @click="supprimer"
      >
        Supprimer
      </button>
    </div>
  </FeuilleBas>
</template>

<style scoped>
.p-recherche-tete { flex: none; }
.p-recherche-plus {
  all: unset; flex: none; box-sizing: border-box; width: var(--btn-tertiary); height: var(--btn-tertiary); display: flex; align-items: center;
  justify-content: center; border-radius: var(--radius-pill); color: var(--text); cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.p-recherche-plus:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
/* Les lieux sous le titre : 15/20, alignés sur le titre (après le retour de 48 px). */
.p-recherche-lieux {
  margin: calc(var(--hairline-2) - var(--space-3)) var(--space-5) var(--space-3) calc(var(--btn-tertiary) + var(--space-1) + var(--space-2));
  font-size: var(--font-label); line-height: var(--pile-sous-lh); color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.p-recherche-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; scrollbar-width: none; }
.p-recherche-lignes { margin: 0; padding: 0 0 var(--groupe-entete); list-style: none; display: flex; flex-direction: column; }
/* Les lignes des Alertes : 72 px (planches du 22.12). */
.p-recherche-lignes :deep(.ui-ligne) { min-height: var(--ligne-texte); }
.p-recherche-lignes > li + li > :deep(.ui-ligne)::before {
  content: ""; position: absolute; top: 0; left: var(--ligne-retrait); right: var(--space-5); height: 1px; background: var(--line-muted);
}
.p-recherche-lignes :deep(.ui-ligne-textes) { gap: var(--hairline-2); }
/* La tuile d'un site : blanche, 44 px, coins de 12 px, ses initiales. */
.p-recherche-tuile {
  flex: none; width: var(--target-min); height: var(--target-min); display: flex; align-items: center; justify-content: center; border-radius: var(--tile-r);
  background: var(--tile-on-card); color: var(--logo-tile-fg); font-size: var(--font-label); font-weight: var(--weight-bold);
}
.p-recherche-etat.alerte { color: var(--todo-text); font-weight: var(--weight-semibold); }
.p-recherche-action { flex: none; font-size: var(--font-small); line-height: var(--pile-sous-lh); font-weight: var(--weight-bold); color: var(--primary-text); white-space: nowrap; }
/* Les choix d'une feuille : 64 px, un trait entre deux, le titre 16/22 gras et sa phrase 14/20. */
.p-recherche-choix { display: flex; flex-direction: column; }
.p-recherche-choix > a, .p-recherche-choix > button {
  all: unset; box-sizing: border-box; display: flex; align-items: center; gap: var(--space-3); min-height: var(--ligne-min); padding: var(--space-2) 0; cursor: pointer;
  color: var(--text); -webkit-tap-highlight-color: transparent;
}
.p-recherche-choix > a + a, .p-recherche-choix > a + button, .p-recherche-choix > button + button { border-top: 1px solid var(--line-muted); }
.p-recherche-choix > a:focus-visible, .p-recherche-choix > button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.p-recherche-choix-textes { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: var(--hairline-2); }
.p-recherche-choix-textes b { font-size: var(--font-body); line-height: var(--pile-titre-lh); font-weight: var(--weight-bold); }
.p-recherche-choix-textes b.danger { color: var(--danger); }
.p-recherche-choix-textes span { font-size: var(--font-small); line-height: var(--pile-sous-lh); color: var(--text-secondary); }
.p-recherche-chevron { flex: none; color: var(--text-secondary); }
.p-recherche-phrase { margin: 0 0 var(--space-6); font-size: var(--font-body); line-height: var(--space-6); color: var(--text-secondary); }
.p-recherche-echec { margin: calc(-1 * var(--space-4)) 0 var(--space-4); font-size: var(--font-small); color: var(--danger); }
.p-recherche-boutons { display: flex; gap: var(--space-3); }
.p-recherche-boutons button {
  all: unset; flex: 1; box-sizing: border-box; height: var(--btn-secondary); padding: 0 var(--space-5); display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-pill); font-size: var(--font-body); font-weight: var(--weight-bold); cursor: pointer; text-align: center;
}
.p-recherche-boutons .garder { color: var(--primary-text); border: var(--outline-w) solid var(--primary-graphic); }
.p-recherche-boutons .supprimer { background: var(--danger); color: var(--on-action); }
.p-recherche-boutons button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>

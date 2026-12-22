<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api } from "../api/client";
import { useAlertes } from "../composables/useAlertes";
import { useAuth } from "../composables/useAuth";
import type { SearchGroup } from "../lib/alerts/alertsState";
import { HOME_SCENE, SCENES, sceneFile } from "../lib/illustrations/troupe";
import EnTeteSousPage from "../ui/EnTeteSousPage.vue";
import GroupCard from "../ui/GroupCard.vue";
import GroupRow from "../ui/GroupRow.vue";
import Icone from "../ui/Icone.vue";
import { useSombre } from "../ui/useSombre";
import AlertesRecherche from "./AlertesRecherche.vue";
import { aFaire, etatRecherche, nomsDeSites } from "./alertesLignes";
// Gardées sans planche (ou avec leur parcours d'avant, accord de Kevin du 22.12), telles quelles.
import AlertsForward from "../components/AlertsForward.vue";
import AlertsPanel from "../components/AlertsPanel.vue";
import AlertsWizard from "../components/AlertsWizard.vue";
import AppIcon from "../components/AppIcon.vue";
import AppToast from "../components/AppToast.vue";
import BottomSheet from "../components/BottomSheet.vue";
import DemoBanner from "../components/DemoBanner.vue";
import FormField from "../components/FormField.vue";
import SidePanel from "../components/SidePanel.vue";
import SiteMail from "../components/SiteMail.vue";
const AlertsSearchPanel = defineAsyncComponent(() => import("../components/AlertsSearchPanel.vue"));

// Alertes e-mail au téléphone, refaite à neuf en cartes à entête (planches du paquet du 22.12 soir,
// docs/maquette/2026-12-22/alertes ; décision de Kevin du 22.12, docs/decisions/archive/2026-12-22-1526-cartes-entete-telephone.md,
// et son accord du 22.12 sur la page d'une recherche). L'ordinateur garde views/AlertsView.vue ; la logique est la même
// (composables/useAlertes.ts) :
// - l'en-tête de sous-page : le retour aux candidatures, « Alertes e-mail », « + » (Ajouter une recherche) ;
// - fond blanc ; « À faire » en pêche (critères changés, alertes à confirmer, alertes à créer), « Ton adresse » (copier,
//   transférer tes alertes), « Recherches » (une ligne par recherche, un seul état, ouvre la page de la recherche),
//   « Mises de côté » (Reprendre), « Reçu par jobA1 » (codes des sites, alertes reçues) ; la dernière carte jusqu'en bas ;
// - rien encore : « Pas encore d'alerte » (planche AlertesVide) ; le pas à pas, la gestion (?gerer=1), « Ajouter une
//   recherche », le transfert et les codes gardent leur parcours d'avant.
const {
  page,
  view,
  focus,
  nothingYet,
  load,
  loadFailed,
  backToSummary,
  updating,
  updateCriteria,
  groups,
  adding,
  form,
  addError,
  addFailed,
  add,
  stillWriting,
  writingMessage,
  mode,
  create,
  confirmed,
  remove,
  editing,
  searchSaved,
} = useAlertes();
const router = useRouter();
const route = useRoute();
const { me } = useAuth();
// Le nuage barré de l'encadré d'erreur (planche AlertesErreur).
const HORS_LIGNE = { "hors-ligne": [{ d: "M3 3l18 18" }, { d: "M8 8a5 5 0 0 0-1 9.9h10.5M21 15.5A4 4 0 0 0 17 10h-.5A7 7 0 0 0 10.6 6.2" }] };
// L'illustration de « Pas encore d'alerte » : la scène de l'Accueil, claire ou sombre.
const sombre = useSombre();
const scene = computed(() => sceneFile(HOME_SCENE, SCENES[HOME_SCENE].phone, sombre.value));

// La page d'une recherche (/candidatures/alertes/:id) : la même page, donc le même état ; une recherche inconnue
// (supprimée entre-temps) ramène à la liste. Le pas à pas lancé depuis elle s'ouvre en pleine page, comme avant.
const recherche = computed(() => {
  const id = Number(route.params.id);
  if (!id || view.value !== "summary") return null;
  return groups.value.find((g) => g.ids.includes(id)) ?? null;
});
// Les anciens liens « ?recherche=… » (recherche globale, e-mails) mènent à la page de cette recherche.
watch(groups, (liste) => {
  const voulue = typeof route.query.recherche === "string" ? route.query.recherche.trim().toLowerCase() : "";
  const groupe = voulue ? liste.find((g) => g.terms.trim().toLowerCase() === voulue) : undefined;
  if (groupe) void router.replace(`/candidatures/alertes/${groupe.ids[0]}`);
});
// « Ne plus suivre » (feuille d'un site ou « ⋯ ») : retour à la liste, la recherche passe dans « Mises de côté »,
// « Annuler » pendant 6 s (planche AlertesNePlusSuivre).
function nePlusSuivre(groupe: SearchGroup): void {
  void router.push("/candidatures/alertes");
  void remove(groupe, `Tu ne suis plus ${groupe.terms}. Elle reste dans Mises de côté.`);
}
// « Supprimer » confirmé : la liste à jour, et le même message qu'avant (gestion des recherches).
const supprimee = ref("");
function apresSuppression(terms: string, mise: NonNullable<typeof page.value>): void {
  page.value = mise;
  supprimee.value = `Alerte « ${terms} » supprimée`;
  void router.push("/candidatures/alertes");
}

// Un groupe replié : seulement à l'écran.
const fermes = ref(new Set<string>());
function basculer(cle: string): void {
  const suivant = new Set(fermes.value);
  if (suivant.has(cle)) suivant.delete(cle);
  else suivant.add(cle);
  fermes.value = suivant;
}

const faire = computed(() => (page.value ? aFaire(page.value, groups.value) : { confirmer: [], creer: [] }));
const suivies = computed(() => groups.value.filter((g) => g.active));
const deCote = computed(() => groups.value.filter((g) => !g.active));
const adresse = computed(() => (page.value?.personal_address && page.value.mailbox ? page.value.mailbox : null));
const avecAFaire = computed(() => !!page.value && (page.value.criteria_changed || faire.value.confirmer.length > 0 || faire.value.creer.length > 0));
const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

// Les cartes de la page, dans l'ordre des planches ; la dernière va jusqu'en bas.
const cartes = computed(() =>
  [
    avecAFaire.value && "faire",
    adresse.value && "adresse",
    suivies.value.length && "recherches",
    deCote.value.length && "cote",
    "recu",
  ].filter((c): c is string => !!c),
);
const couche = (cle: string) => cartes.value.indexOf(cle) + 1;
const derniere = (cle: string) => cartes.value.at(-1) === cle;

const lienRecherche = (groupe: SearchGroup) => `/candidatures/alertes/${groupe.ids[0]}`;
const ouvrir = (chemin: string) => void router.push(chemin);
// « N alertes à confirmer » : la page de la première recherche concernée, où chaque site se confirme.
function confirmerPremiere(): void {
  const premiere = faire.value.confirmer[0];
  if (premiere) ouvrir(lienRecherche(premiere.groupe));
}
// « N alertes à créer » : le pas à pas, site par site (le parcours d'avant).
function creerToutes(): void {
  focus.value = null;
  mode.value = "wizard";
}

// « Copier » : l'adresse dans le presse-papiers, « Copiée » le temps de le voir.
const copiee = ref(false);
async function copier(): Promise<void> {
  if (!adresse.value) return;
  try {
    await navigator.clipboard?.writeText(adresse.value);
    copiee.value = true;
    setTimeout(() => (copiee.value = false), 2000);
  } catch {
    copiee.value = false;
  }
}
const transfert = ref(false);
const codes = ref(false);

// « Reprendre » une recherche mise de côté : elle est de nouveau suivie (comme dans la gestion des recherches).
const reprise = ref<string | null>(null);
async function reprendre(groupe: SearchGroup): Promise<void> {
  if (reprise.value) return;
  reprise.value = groupe.terms;
  try {
    for (const id of groupe.ids) {
      const { data } = await api.PATCH("/api/alert-searches/{search_id}", { params: { path: { search_id: id } }, body: { active: true } });
      if (data) page.value = data;
    }
  } finally {
    reprise.value = null;
  }
}
</script>

<template>
  <div
    class="p-alertes"
    data-test="alertes-telephone"
  >
    <AlertesRecherche
      v-if="recherche && page"
      :page="page"
      :groupe="recherche"
      @creer="create"
      @confirme="confirmed"
      @ne-plus-suivre="nePlusSuivre"
      @modifier="editing = true"
      @mise="(mise) => apresSuppression(recherche!.terms, mise)"
    />
    <template v-else>
      <EnTeteSousPage
        title="Alertes e-mail"
        back="/candidatures"
        back-label="Retour aux candidatures"
        back-test="alerts-back"
      >
        <button
          v-if="view !== 'wizard' || !nothingYet"
          type="button"
          class="p-alertes-plus"
          aria-label="Ajouter une recherche"
          data-test="add-search"
          @click="adding = true"
        >
          <Icone
            name="plus"
            :stroke="2.2"
          />
        </button>
      </EnTeteSousPage>
      <DemoBanner
        v-if="me?.demo"
        under-head
      />

      <div class="p-alertes-liste">
        <template v-if="page">
          <!-- Rien encore (planche AlertesVide) : la scène, le titre, une phrase, puis l'entrée des premiers pas. -->
          <div
            v-if="view === 'wizard' && nothingYet && !focus"
            class="p-alertes-vide"
            data-test="alerts-empty"
          >
            <img
              class="p-alertes-vide-image"
              :src="scene"
              alt=""
              aria-hidden="true"
            >
            <h2 class="p-alertes-vide-titre">
              Pas encore d’alerte
            </h2>
            <p class="p-alertes-vide-phrase">
              Une alerte sur jobup, et les nouvelles offres arrivent toutes seules.
            </p>
            <button
              type="button"
              class="p-alertes-vide-bouton"
              data-test="alerts-empty-create"
              @click="adding = true"
            >
              Ajouter une recherche<Icone
                name="plus"
                :size="20"
                :stroke="2.2"
              />
            </button>
            <span class="p-alertes-vide-duree">Environ 2 minutes</span>
          </div>
          <!-- Le pas à pas et la gestion des recherches : le parcours d'avant, tel quel. -->
          <div
            v-else-if="view === 'wizard' || view === 'manage'"
            class="p-alertes-avant"
          >
            <button
              type="button"
              class="link"
              :data-test="view === 'wizard' ? 'close-wizard' : 'close-manage'"
              @click="backToSummary"
            >
              <span class="with-icon"><AppIcon name="arrow-left" />Retour aux alertes</span>
            </button>
            <AlertsWizard
              v-if="view === 'wizard'"
              :page="page"
              :focus="focus"
              @updated="page = $event"
              @done="backToSummary"
            />
            <AlertsPanel v-else />
          </div>
          <template v-else>
            <GroupCard
              v-if="avecAFaire"
              id="alertes-faire"
              titre="À faire"
              teinte="peche"
              :ouvert="!fermes.has('faire')"
              :couche="couche('faire')"
              :derniere="derniere('faire')"
              test="alerts-todo"
              @toggle="basculer('faire')"
            >
              <ul class="p-alertes-lignes p-alertes-faire">
                <li v-if="page.criteria_changed">
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    titre="Critères changés"
                    sous="Tes alertes cherchent l’ancien poste"
                    label="Critères changés : mettre à jour tes alertes"
                    :aria-busy="updating ? 'true' : undefined"
                    test="alerts-criteria-update"
                    @select="updateCriteria"
                  >
                    <template #fin>
                      <span class="p-alertes-etat action">Mettre à jour</span>
                    </template>
                  </GroupRow>
                </li>
                <li v-if="faire.confirmer.length">
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    :titre="pluriel(faire.confirmer.length, 'alerte à confirmer', 'alertes à confirmer')"
                    :sous="faire.confirmer.map((c) => `${c.groupe.terms} sur ${c.site.name}`).join(', ')"
                    test="alerts-to-confirm"
                    @select="confirmerPremiere"
                  />
                </li>
                <li v-if="faire.creer.length">
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    :titre="pluriel(faire.creer.length, 'alerte à créer', 'alertes à créer')"
                    :sous="nomsDeSites(faire.creer)"
                    test="alerts-to-create"
                    @select="creerToutes"
                  />
                </li>
              </ul>
            </GroupCard>

            <GroupCard
              v-if="adresse"
              id="alertes-adresse"
              titre="Ton adresse"
              :ouvert="!fermes.has('adresse')"
              :couche="couche('adresse')"
              :derniere="derniere('adresse')"
              test="alerts-address"
              @toggle="basculer('adresse')"
            >
              <ul class="p-alertes-lignes">
                <li>
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    :titre="adresse"
                    :label="`Copier ton adresse ${adresse}`"
                    test="alerts-copy"
                    @select="copier"
                  >
                    <template #fin>
                      <span
                        class="p-alertes-etat action"
                        aria-live="polite"
                      >{{ copiee ? "Copiée" : "Copier" }}</span>
                    </template>
                  </GroupRow>
                </li>
                <li>
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    titre="Transférer tes alertes existantes"
                    sous="Depuis Gmail ou Outlook"
                    aria-haspopup="dialog"
                    test="alerts-forward"
                    @select="transfert = true"
                  />
                </li>
              </ul>
            </GroupCard>

            <GroupCard
              v-if="suivies.length"
              id="alertes-recherches"
              titre="Recherches"
              :compte="pluriel(suivies.length, 'recherche', 'recherches')"
              :ouvert="!fermes.has('recherches')"
              :couche="couche('recherches')"
              :derniere="derniere('recherches')"
              test="alert-searches"
              @toggle="basculer('recherches')"
            >
              <ul class="p-alertes-lignes">
                <li
                  v-for="groupe in suivies"
                  :key="groupe.terms"
                >
                  <GroupRow
                    :href="lienRecherche(groupe)"
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    :titre="groupe.terms"
                    :sous="groupe.locations.join(', ') || 'Toute la Suisse'"
                    :test="`alert-search-${groupe.ids[0]}`"
                    @select="ouvrir(lienRecherche(groupe))"
                  >
                    <template #fin>
                      <span :class="['p-alertes-etat', etatRecherche(page, groupe).ton]">{{ etatRecherche(page, groupe).texte }}</span>
                    </template>
                  </GroupRow>
                </li>
              </ul>
            </GroupCard>

            <GroupCard
              v-if="deCote.length"
              id="alertes-cote"
              titre="Mises de côté"
              :compte="pluriel(deCote.length, 'recherche', 'recherches')"
              :ouvert="!fermes.has('cote')"
              :couche="couche('cote')"
              :derniere="derniere('cote')"
              test="alerts-paused"
              @toggle="basculer('cote')"
            >
              <ul class="p-alertes-lignes">
                <li
                  v-for="groupe in deCote"
                  :key="groupe.terms"
                >
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    :titre="groupe.terms"
                    :sous="groupe.locations.join(', ') || 'Toute la Suisse'"
                    :label="`Reprendre ${groupe.terms}`"
                    :aria-busy="reprise === groupe.terms ? 'true' : undefined"
                    :test="`alert-resume-${groupe.ids[0]}`"
                    @select="reprendre(groupe)"
                  >
                    <template #fin>
                      <span class="p-alertes-etat action">Reprendre</span>
                    </template>
                  </GroupRow>
                </li>
              </ul>
            </GroupCard>

            <GroupCard
              id="alertes-recu"
              titre="Reçu par jobA1"
              :ouvert="!fermes.has('recu')"
              :couche="couche('recu')"
              :derniere="derniere('recu')"
              test="alerts-received"
              @toggle="basculer('recu')"
            >
              <ul class="p-alertes-lignes">
                <li>
                  <GroupRow
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    titre="Codes des sites"
                    :sous="page.codes?.length ? pluriel(page.codes.length, 'code reçu', 'codes reçus') : 'J’attends un code'"
                    aria-haspopup="dialog"
                    test="site-codes"
                    @select="codes = true"
                  />
                </li>
                <li>
                  <GroupRow
                    href="/candidatures/alertes/recues"
                    retrait="aucun"
                    taille="moyenne"
                    chevron
                    titre="Alertes reçues"
                    test="received-alerts-link"
                    @select="ouvrir('/candidatures/alertes/recues')"
                  />
                </li>
              </ul>
            </GroupCard>
          </template>
        </template>
        <!-- Pas pu lire la page (planche AlertesErreur) : l'encadré et « Réessayer ». -->
        <div
          v-else-if="loadFailed"
          class="p-alertes-erreur"
          role="alert"
          data-test="alerts-error"
        >
          <Icone
            name="hors-ligne"
            :formes="HORS_LIGNE"
            :size="22"
          />
          <p>Impossible de charger tes alertes. Vérifie ta connexion.</p>
          <button
            type="button"
            data-test="alerts-retry"
            @click="load()"
          >
            Réessayer
          </button>
        </div>
        <!-- Chargement (planche AlertesChargement) : trois cartes grises et leurs lignes en attente. -->
        <div
          v-else
          class="p-alertes-chargement"
          aria-busy="true"
          aria-label="Chargement des alertes"
        >
          <div
            v-for="(lignes, n) in [2, 2, 3]"
            :key="n"
            class="p-alertes-attente"
            :style="{ zIndex: n + 1 }"
          >
            <span class="p-alertes-barre titre" />
            <div
              v-for="l in lignes"
              :key="l"
              class="p-alertes-attente-ligne"
            >
              <span class="p-alertes-barre haut" />
              <span class="p-alertes-barre bas" />
              <span class="p-alertes-barre droite" />
            </div>
          </div>
        </div>
      </div>
    </template>

    <BottomSheet
      :open="transfert"
      title="Transférer tes alertes existantes"
      @close="transfert = false"
    >
      <AlertsForward
        v-if="adresse"
        :address="adresse"
      />
    </BottomSheet>
    <BottomSheet
      :open="codes"
      title="Codes des sites"
      @close="codes = false"
    >
      <SiteMail
        v-if="page"
        :codes="page.codes ?? []"
        :guest-mailbox="!!(page.personal_address && page.guest_mailbox)"
        @refresh="load()"
      />
    </BottomSheet>
    <AlertsSearchPanel
      v-if="editing && page"
      open
      :page="page"
      @close="editing = false"
      @saved="searchSaved"
    />
    <AppToast
      v-if="supprimee"
      :message="supprimee"
      @close="supprimee = ''"
    />
    <AppToast
      v-if="writingMessage"
      :message="writingMessage"
      @close="stillWriting = []"
    >
      <a
        v-for="site in stillWriting.filter((s) => s.url)"
        :key="site.site"
        :href="site.url!"
        target="_blank"
        rel="noopener noreferrer"
        class="toast-link"
        :data-test="`still-writing-${site.site}`"
      >Ouvrir {{ site.name }}<span class="visually-hidden"> (nouvel onglet)</span></a>
    </AppToast>
    <!-- « Ajouter une recherche » : le formulaire d'avant (les mots, le lieu), tel quel. -->
    <SidePanel
      v-if="adding"
      open
      title="Ajouter une recherche"
      @close="adding = false"
    >
      <form
        class="add-search-form"
        data-test="add-search-form"
        novalidate
        @submit.prevent="add"
      >
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Les mots"
          :width="30"
          :error="addError"
        >
          <input
            :id="id"
            v-model="form.terms"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="add-search-terms"
            @blur="addError = form.terms.trim() ? '' : 'Indique au moins un mot.'"
            @input="addError && form.terms.trim() && (addError = '')"
          >
        </FormField>
        <FormField
          v-slot="{ id, describedby, invalid }"
          label="Le lieu"
          optional
          :width="30"
        >
          <input
            :id="id"
            v-model="form.location"
            type="text"
            :aria-describedby="describedby"
            :aria-invalid="invalid"
            data-test="add-search-location"
          >
        </FormField>
        <p
          v-if="addFailed"
          class="notice error"
          role="alert"
        >
          Ajout refusé : réessaie.
        </p>
        <div class="form-actions">
          <button
            type="submit"
            class="primary"
            data-test="add-search-submit"
          >
            Ajouter la recherche
          </button>
          <button
            type="button"
            class="secondary"
            data-test="add-search-cancel"
            @click="adding = false"
          >
            Annuler
          </button>
        </div>
      </form>
    </SidePanel>
  </div>
</template>

<style scoped>
/* La page occupe l'écran au-dessus de la barre du bas : l'en-tête, puis la liste qui défile. Fond blanc, « À faire » en
   pêche, les autres cartes gris clair (points 7 et 11 de la décision du 22.12). */
.p-alertes {
  --page-pad: var(--space-5);
  --groupe-page: var(--bg-liste);
  --vide-scene: 150px;
  --ligne-texte: 72px;
  line-height: normal;
  position: fixed; inset: 0 0 var(--nav-height); z-index: 1; display: flex; flex-direction: column; background: var(--bg-liste); color: var(--text);
}
.p-alertes-plus {
  all: unset; flex: none; box-sizing: border-box; width: var(--btn-tertiary); height: var(--btn-tertiary); display: flex; align-items: center;
  justify-content: center; border-radius: var(--radius-pill); color: var(--text); cursor: pointer; -webkit-tap-highlight-color: transparent;
}
.p-alertes-plus:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: -2px; }
.p-alertes-liste { flex: 1; min-height: 0; overflow-y: auto; display: flex; flex-direction: column; overscroll-behavior: contain; scrollbar-width: none; }
.p-alertes-lignes { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
/* Les lignes des Alertes : 72 px (planches du 22.12). */
.p-alertes-lignes :deep(.ui-ligne) { min-height: var(--ligne-texte); }
.p-alertes-lignes > li + li > :deep(.ui-ligne)::before {
  content: ""; position: absolute; top: 0; left: var(--ligne-retrait); right: var(--space-5); height: 1px; background: var(--line-muted);
}
.p-alertes-lignes :deep(.ui-ligne-textes) { gap: var(--hairline-2); }
/* L'état à droite d'une ligne : 14/20 ; bleu gras pour agir, orange quand rien n'arrive, gris sinon. */
.p-alertes-etat { flex: none; font-size: var(--font-small); line-height: var(--pile-sous-lh); font-weight: var(--weight-semibold); color: var(--text-secondary); white-space: nowrap; }
.p-alertes-etat.action { font-weight: var(--weight-bold); color: var(--primary-text); }
.p-alertes-etat.alerte { color: var(--todo-text); }
/* Le pas à pas et la gestion, tels qu'avant, avec la marge de la page. */
.p-alertes-avant { display: flex; flex-direction: column; gap: var(--space-4); padding: 0 var(--page-pad) var(--space-6); }
/* « Pas encore d'alerte » (planche AlertesVide). */
.p-alertes-vide { display: flex; flex-direction: column; align-items: center; text-align: center; padding: var(--space-10) var(--page-pad) var(--space-6); }
/* L'illustration à 150 px de haut, dans la largeur de la page (planche AlertesVide). */
.p-alertes-vide-image { display: block; height: var(--vide-scene); width: auto; max-width: 100%; }
.p-alertes-vide-titre { margin: var(--pile-r) 0 var(--space-2); font-size: var(--font-section); line-height: var(--title-login); font-weight: var(--weight-heavy); letter-spacing: normal; }
.p-alertes-vide-phrase { margin: 0 0 var(--pile-r); font-size: var(--font-body); line-height: var(--space-6); color: var(--text-secondary); }
.p-alertes-vide-bouton {
  all: unset; box-sizing: border-box; cursor: pointer; align-self: stretch; display: flex; align-items: center; justify-content: center; gap: var(--space-2); height: var(--btn-primary); padding: 0 var(--space-5);
  border-radius: var(--radius-pill); background: var(--action); color: var(--on-action); font-size: var(--font-body); font-weight: var(--weight-bold); text-decoration: none;
}
.p-alertes-vide-bouton:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.p-alertes-vide-duree {
  margin-top: var(--space-3); height: var(--logo-tile-compact); padding: 0 var(--space-3); display: inline-flex; align-items: center; border-radius: var(--space-4);
  background: var(--surface); font-size: var(--font-small); font-weight: var(--weight-semibold); color: var(--text-secondary);
}
/* Erreur (planche AlertesErreur) : un encadré pêche, la phrase et « Réessayer » souligné. */
.p-alertes-erreur {
  display: flex; align-items: center; gap: var(--space-3); min-height: var(--vide-ligne); box-sizing: border-box; margin: 0 var(--space-5); padding: var(--space-1) var(--space-1) var(--space-1) var(--space-4);
  border: 1px solid var(--warning-box-line); border-radius: var(--switch-r); background: var(--warning-box-bg); color: var(--warning-box-text);
}
.p-alertes-erreur p { flex: 1; margin: 0; font-size: var(--font-label); line-height: var(--pile-sous-lh); }
.p-alertes-erreur button {
  all: unset; flex: none; cursor: pointer; height: var(--target-min); padding: 0 var(--space-3); display: flex; align-items: center; font-size: var(--font-label);
  font-weight: var(--weight-bold); text-decoration: underline; text-underline-offset: var(--space-1);
}
.p-alertes-erreur button:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
/* Chargement (planche AlertesChargement) : des cartes grises, leurs lignes en barres. */
.p-alertes-chargement { flex: 1 0 auto; display: flex; flex-direction: column; }
.p-alertes-attente {
  position: relative; display: flex; flex-direction: column; padding: var(--space-5) var(--page-pad) var(--groupe-pied); background: var(--card-muted);
  border-top: 1px solid var(--line-muted); border-radius: var(--band-radius) var(--band-radius) 0 0; box-shadow: var(--card-up-shadow);
}
.p-alertes-attente + .p-alertes-attente { margin-top: calc(-1 * var(--groupe-over)); }
.p-alertes-attente:last-child { flex: 1 0 auto; }
.p-alertes-attente-ligne { position: relative; height: var(--ligne-texte); }
.p-alertes-attente-ligne + .p-alertes-attente-ligne { border-top: 1px solid var(--line-muted); }
.p-alertes-barre { position: absolute; display: block; height: var(--space-3); border-radius: var(--radius-pill); background: var(--rail); }
.p-alertes-barre.titre { position: static; width: 32%; height: var(--space-5); margin-bottom: var(--space-3); }
.p-alertes-barre.haut { top: var(--space-5); left: 0; width: 34%; }
.p-alertes-barre.bas { top: calc(var(--space-5) + var(--space-6)); left: 0; width: 52%; }
.p-alertes-barre.droite { top: calc(var(--space-6) + var(--space-2)); right: 0; width: 20%; }
/* Les sites à confirmer ou à créer passent à la ligne sur un écran étroit plutôt que d'être coupés (audit libellé, 320 px) ;
   à 390 px ils tiennent sur une ligne, comme sur la planche. */
.p-alertes-faire :deep(.ui-ligne-sous) { white-space: normal; }
</style>

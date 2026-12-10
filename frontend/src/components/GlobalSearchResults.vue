<script setup lang="ts">
import { computed } from "vue";
import type { RouteLocationRaw } from "vue-router";

import type { components } from "../api/schema";
import { companyName } from "../lib/format/companyName";
import { companyPlace, scoreWord } from "../lib/format/format";
import { applicationLine, companyLine, followMessage } from "../searchText";
import AppIcon from "./AppIcon.vue";

// Le contenu du panneau de la recherche globale (GlobalSearch.vue) : la confirmation d'une recherche suivie, ou les
// résultats groupés et « Suivre cette recherche ». Chargé à part, à la première ouverture du panneau (allègement du
// 10.12) ; GlobalSearch garde le champ, le clavier (flèches, Entrée, Échap) et les appels au serveur.
const props = defineProps<{
  results: components["schemas"]["GlobalSearchOut"] | null;
  options: { id: string; kind: string }[];
  activeId: string | undefined;
  terms: string;
  followed: components["schemas"]["FollowOut"] | null;
  status: string;
  undoLeft: number;
}>();
const emit = defineEmits<{ choose: [id: string]; go: [to: RouteLocationRaw]; follow: []; cancel: []; close: [] }>();

const now = new Date();
const message = computed(() => (props.followed ? followMessage(props.followed) : null));
const empty = computed(() => !!props.results && !props.results.offers.total && !props.results.applications.total && !props.results.companies.total);
// Les identifiants des entreprises viennent de la liste que parcourent les flèches (GlobalSearch).
const companyIds = computed(() => props.options.filter((option) => option.kind === "company").map((option) => option.id));
</script>

<template>
  <!-- La confirmation à la place des résultats (WCAG 4.1.3). -->
  <div
    v-if="followed && message"
    class="gs-followed"
    role="status"
    data-test="search-followed"
  >
    <span
      class="gs-bubble"
      aria-hidden="true"
    ><AppIcon name="done" /></span>
    <div class="gs-followed-text">
      <p class="gs-followed-title">
        {{ message.title }}
      </p>
      <p
        v-if="message.todo"
        class="gs-todo"
        data-test="search-todo"
      >
        {{ message.todo }}
      </p>
      <div class="gs-actions">
        <button
          v-if="message.todo"
          type="button"
          class="primary"
          data-test="search-create-alerts"
          @click="emit('go', { path: '/candidatures/alertes', query: { recherche: followed.terms } })"
        >
          Créer les alertes
        </button>
        <button
          type="button"
          class="link"
          data-test="search-edit"
          @click="emit('go', { path: '/candidatures/alertes', query: { gerer: '1' } })"
        >
          Modifier
        </button>
        <button
          v-if="undoLeft > 0 && followed.created.length"
          type="button"
          class="link"
          data-test="search-undo"
          @click="emit('cancel')"
        >
          Annuler ({{ undoLeft }} s)
        </button>
      </div>
    </div>
  </div>
  <template v-else>
    <p
      v-if="status"
      class="gs-status"
      role="status"
    >
      {{ status }}
    </p>
    <div
      v-if="results"
      id="global-search-results"
      role="listbox"
      aria-label="Résultats de la recherche"
      data-test="search-results"
    >
      <p
        v-if="empty"
        class="gs-empty"
        data-test="search-empty"
      >
        Aucun résultat pour « {{ terms }} » dans tes offres, candidatures et entreprises.
      </p>
      <div
        v-if="results.offers.items.length"
        class="gs-group"
        role="group"
        aria-labelledby="gs-offers"
      >
        <div class="gs-group-head">
          <span
            id="gs-offers"
            class="gs-group-title"
          >Offres</span>
          <RouterLink
            v-if="results.offers.total > 3"
            :to="{ path: '/candidatures/offres', query: { q: terms, statut: 'all' } }"
            class="link"
            data-test="search-all-offers"
            @click="emit('close')"
          >
            Tout voir ({{ results.offers.total }})
          </RouterLink>
        </div>
        <div
          v-for="o in results.offers.items"
          :id="`gs-offer-${o.id}`"
          :key="o.id"
          role="option"
          :aria-selected="activeId === `gs-offer-${o.id}`"
          :class="['gs-row', { active: activeId === `gs-offer-${o.id}` }]"
          data-test="search-offer"
          @click="emit('choose', `gs-offer-${o.id}`)"
        >
          <span
            class="logo"
            aria-hidden="true"
          >{{ (o.company ?? o.title).charAt(0).toUpperCase() }}</span>
          <span class="gs-text">
            <strong>{{ o.title }}</strong>
            <span>{{ companyPlace(o.company, o.location) }}</span>
          </span>
          <span
            v-if="o.score !== null && o.score !== undefined"
            :class="['gs-verdict', scoreWord(o.score).tone]"
          >{{ scoreWord(o.score).word }}</span>
        </div>
      </div>
      <div
        v-if="results.applications.items.length"
        class="gs-group"
        role="group"
        aria-labelledby="gs-applications"
      >
        <div class="gs-group-head">
          <span
            id="gs-applications"
            class="gs-group-title"
          >Candidatures</span>
          <RouterLink
            v-if="results.applications.total > 3"
            :to="{ path: '/candidatures/suivi', query: { q: terms } }"
            class="link"
            data-test="search-all-applications"
            @click="emit('close')"
          >
            Tout voir ({{ results.applications.total }})
          </RouterLink>
        </div>
        <div
          v-for="a in results.applications.items"
          :id="`gs-app-${a.id}`"
          :key="a.id"
          role="option"
          :aria-selected="activeId === `gs-app-${a.id}`"
          :class="['gs-row', { active: activeId === `gs-app-${a.id}` }]"
          data-test="search-application"
          @click="emit('choose', `gs-app-${a.id}`)"
        >
          <span
            class="logo"
            aria-hidden="true"
          >{{ a.company.charAt(0).toUpperCase() }}</span>
          <span class="gs-text">
            <strong>{{ a.job_title }}</strong>
            <span>{{ applicationLine(a, now) }}</span>
          </span>
        </div>
      </div>
      <div
        v-if="results.companies.items.length"
        class="gs-group"
        role="group"
        aria-labelledby="gs-companies"
      >
        <div class="gs-group-head">
          <span
            id="gs-companies"
            class="gs-group-title"
          >Entreprises</span>
          <RouterLink
            v-if="results.companies.total > 3"
            :to="{ path: '/candidatures/suivi', query: { q: terms } }"
            class="link"
            data-test="search-all-companies"
            @click="emit('close')"
          >
            Tout voir ({{ results.companies.total }})
          </RouterLink>
        </div>
        <div
          v-for="(c, i) in results.companies.items"
          :id="companyIds[i]"
          :key="c.name"
          role="option"
          :aria-selected="activeId === companyIds[i]"
          :class="['gs-row', { active: activeId === companyIds[i] }]"
          data-test="search-company"
          @click="emit('choose', companyIds[i]!)"
        >
          <span
            class="logo"
            aria-hidden="true"
          >{{ c.name.charAt(0).toUpperCase() }}</span>
          <span class="gs-text">
            <strong>{{ companyName(c.name) }}</strong>
            <span>{{ companyLine(c) }}</span>
          </span>
        </div>
      </div>
      <!-- En bas, et aussi sans résultat : suivre ces mots dans les alertes. -->
      <div
        v-if="terms.length >= 2"
        id="gs-follow"
        role="option"
        :aria-selected="activeId === 'gs-follow'"
        :class="['gs-row', 'gs-follow', { active: activeId === 'gs-follow' }]"
        data-test="search-follow"
        @click="emit('follow')"
      >
        <span
          class="gs-bubble"
          aria-hidden="true"
        ><AppIcon name="bell" /></span>
        <span class="gs-text">
          <strong class="gs-follow-title">Suivre cette recherche</strong>
          <span>Ajoute « {{ terms }} » à tes alertes, avec les lieux de ton profil et tes sites suivis.</span>
        </span>
      </div>
    </div>
  </template>
</template>

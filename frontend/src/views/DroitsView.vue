<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

import { api } from "../api/client";
import AppIcon from "../components/AppIcon.vue";
import BottomSheet from "../components/BottomSheet.vue";
import DroitsDetail from "../components/DroitsDetail.vue";
import DroitsExportSheet from "../components/DroitsExportSheet.vue";
import DroitsPreparedSheet from "../components/DroitsPreparedSheet.vue";
import DroitsSituationForm from "../components/DroitsSituationForm.vue";
import EmptyState from "../components/EmptyState.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import { useAssistant } from "../composables/useAssistant";
import { useAuth } from "../composables/useAuth";
import { usePhone } from "../composables/usePhone";
import {
  endLabel,
  holidaysValue,
  meetingIn,
  meetingLine,
  prepared,
  sourcePill,
  TOPIC_ICONS,
  withNumber,
  type Droits,
  type Prepared,
  type TopicKey,
} from "../lib/droits/droits";

// « Tes droits » (planches Droits, DroitsOrdinateur, DroitsSituation et les six détails, §72r, §72t, §72v ; plan validé
// par Kevin le 19.11). Les règles et leurs sources viennent de docs/droits (GET /api/droits) ; les chiffres sont
// calculés par le serveur depuis Ta situation, gardée dans le compte et jamais envoyée à l'IA. Un chiffre qui manque
// s'affiche « À compléter » et mène à Ta situation.
// Téléphone : une page, et chaque détail ou Ta situation en sous-page (/compte/droits/vacances). Ordinateur (Kevin
// 19.11, 13 h 07) : la page reste, le détail ou Ta situation s'ouvre dans l'îlot à droite.
const route = useRoute();
const router = useRouter();
const { phone } = usePhone();
const assistant = useAssistant();

const droits = ref<Droits | null>(null);
const failed = ref(false);
// Sans ORP (Kevin, 1.12, bug 21 de l'audit) : l'état vide commun à la place des droits, sans export.
const { me } = useAuth();
const orpFollowed = computed(() => me.value?.orp_followed !== false);
const advisor = ref<string | null>(null);
const name = ref<string | null>(null);
const question = ref("");
const action = ref<Prepared | null>(null);
const exporting = ref(false);

const subject = computed(() => (typeof route.params.sujet === "string" ? route.params.sujet : ""));
const topic = computed(() => droits.value?.topics.find((item) => item.key === subject.value) ?? null);
const situationOpen = computed(() => subject.value === "situation");
const figures = computed(() => droits.value?.figures ?? null);
const texts = computed(() => droits.value?.texts ?? {});
const missing = computed(() => texts.value["À compléter"] ?? "À compléter");
const RIGHTS = ["vacances", "formation", "gain", "frais", "maladie"];
const rights = computed(() => droits.value?.topics.filter((item) => RIGHTS.includes(item.key)) ?? []);
const opposition = computed(() => droits.value?.topics.find((item) => item.key === "opposition") ?? null);
const vacances = computed(() => droits.value?.topics.find((item) => item.key === "vacances") ?? null);
const progress = computed(() => {
  const f = figures.value;
  return f && f.total && f.restants !== null ? Math.round((f.restants / f.total) * 100) : null;
});
const subTitle = computed(() => (situationOpen.value ? "Ta situation" : (topic.value?.title ?? "")));
const searchesLink = computed(() => (phone.value ? "/bilan/orp" : "/bilan"));

async function load(): Promise<void> {
  if (!orpFollowed.value) return;
  const { data } = await api.GET("/api/droits");
  if (!data) {
    failed.value = true;
    return;
  }
  failed.value = false;
  droits.value = data;
}
onMounted(async () => {
  if (!orpFollowed.value) return;
  // Le nom de la conseillère ou du conseiller (Ton nom sur la feuille, §70) et ton nom, pour les messages préparés ;
  // chargés avec la page, pour qu'une action ouverte depuis l'Assistant les ait déjà.
  const [sheet, who, page] = await Promise.all([
    api.GET("/api/orp-meeting/nom").catch(() => null),
    api.GET("/api/identity").catch(() => null),
    api.GET("/api/droits").catch(() => null),
  ]);
  advisor.value = sheet?.data?.advisor?.trim() || null;
  name.value = sheet?.data?.name?.trim() || who?.data?.name?.trim() || null;
  failed.value = !page?.data;
  if (page?.data) droits.value = page.data;
});
// Un sujet inconnu dans l'adresse : la page. Depuis l'Assistant (« Annoncer mes vacances », `?agir=1`), l'action du
// détail s'ouvre une fois : elle prépare le message, elle n'envoie rien.
watch([subject, droits], () => {
  if (subject.value && droits.value && !situationOpen.value && !topic.value) void router.replace("/compte/droits");
  if (route.query.agir && topic.value) {
    void router.replace({ path: route.path });
    if (topic.value.key !== "gain" && topic.value.key !== "frais") act(topic.value.key);
  }
});

function close(): void {
  if (router.options.history.state?.back) router.back();
  else void router.replace("/compte/droits");
}
function back(): void {
  if (router.options.history.state?.back) router.back();
  else void router.replace(phone.value ? "/compte" : "/profil");
}
async function saved(): Promise<void> {
  await load();
  close();
}

// « Une question » : l'Assistant s'ouvre avec la question écrite, à compléter ; elle part quand la personne l'envoie.
// Sur téléphone, la page est sans en-tête et l'Assistant n'y est pas chargé : la question attend sur la page Assistant,
// où l'on va (le retour ramène ici). Sur ordinateur, l'îlot du détail se ferme, sinon il couvrirait le panneau.
function toAssistant(): void {
  if (phone.value) void router.push("/assistant");
  else if (topic.value || situationOpen.value) close();
}
function askAbout(title: string): void {
  assistant.draftQuestion(`Tes droits, ${title.toLowerCase()} : `);
  toAssistant();
}
function sendQuestion(): void {
  const text = question.value.trim();
  if (!text) return;
  question.value = "";
  assistant.ask(text);
  toAssistant();
}
// « Ajouter un justificatif » (Frais) range le document dans Documents, privé et jamais envoyé à l'IA : il arrive avec
// sa propre PR (le serveur doit d'abord le tenir à l'écart de la lecture du CV et de l'Assistant).
function act(key: string): void {
  action.value = prepared(key as TopicKey, advisor.value, name.value);
}
</script>

<template>
  <!-- Téléphone, une sous-page : un détail ou Ta situation, en page entière. -->
  <section
    v-if="phone && subject && droits && (topic || situationOpen)"
    class="droits droits-sub"
    aria-labelledby="droits-sub-title"
    data-test="droits-sub"
  >
    <header class="droits-head">
      <button
        type="button"
        class="droits-back"
        aria-label="Retour"
        data-test="droits-back"
        @click="close"
      >
        <AppIcon name="arrow-left" />
      </button>
      <h1 id="droits-sub-title">
        {{ subTitle }}
      </h1>
    </header>
    <div class="droits-body">
      <div
        v-if="situationOpen"
        class="droits-situation-page"
      >
        <DroitsSituationForm @saved="saved" />
      </div>
      <DroitsDetail
        v-else-if="topic && figures"
        :topic="topic"
        :figures="figures"
        :missing="missing"
      />
    </div>
    <div class="droits-foot">
      <button
        v-if="situationOpen"
        type="submit"
        form="droits-situation-form"
        class="primary droits-filled"
        data-test="situation-save"
      >
        Enregistrer
      </button>
      <template v-else-if="topic">
        <button
          type="button"
          class="droits-outline"
          data-test="droits-question"
          @click="askAbout(topic.title)"
        >
          Une question
        </button>
        <a
          v-if="topic.key === 'gain' && topic.link_url"
          :href="topic.link_url"
          target="_blank"
          rel="noopener noreferrer"
          class="primary droits-filled"
          data-test="droits-action"
        >{{ topic.action }}<span class="visually-hidden"> (Job-Room, nouvel onglet)</span></a>
        <button
          v-else-if="topic.key !== 'frais'"
          type="button"
          class="primary droits-filled"
          data-test="droits-action"
          @click="act(topic.key)"
        >
          {{ topic.action }}
        </button>
      </template>
    </div>
    <DroitsPreparedSheet
      :open="!!action"
      :prepared="action"
      @close="action = null"
    />
  </section>

  <section
    v-else
    class="droits"
    :class="{ 'droits-wide': !phone }"
    aria-labelledby="droits-title"
    data-test="droits"
  >
    <header
      v-if="phone"
      class="droits-head"
    >
      <button
        type="button"
        class="droits-back"
        aria-label="Retour"
        data-test="droits-back"
        @click="back"
      >
        <AppIcon name="arrow-left" />
      </button>
      <h1 id="droits-title">
        Tes droits
      </h1>
      <button
        v-if="droits"
        type="button"
        class="droits-back droits-export-icon"
        aria-label="Exporter tes droits"
        data-test="droits-export-open"
        @click="exporting = true"
      >
        <AppIcon name="download" />
      </button>
    </header>
    <template v-else>
      <RouterLink
        to="/profil"
        class="droits-backlink"
        data-test="droits-back"
      >
        <AppIcon name="arrow-left" />Mon profil
      </RouterLink>
      <div class="droits-title-row">
        <h1
          id="droits-title"
          class="droits-title"
        >
          Tes droits
        </h1>
        <button
          v-if="droits"
          type="button"
          class="droits-export-button"
          data-test="droits-export-open"
          @click="exporting = true"
        >
          <AppIcon name="download" />Exporter en PDF
        </button>
      </div>
    </template>

    <EmptyState
      v-if="!orpFollowed"
      title="Ces droits concernent les personnes inscrites à l’ORP"
      scene="groupe"
      data-test="droits-sans-orp"
    />
    <p
      v-if="failed"
      class="droits-error"
      role="alert"
    >
      Tes droits ne se sont pas chargés. Réessaie dans un instant.
    </p>

    <div
      v-if="droits && figures"
      class="droits-columns"
    >
      <div class="droits-col">
        <div
          class="droits-card droits-top"
          data-test="droits-top"
        >
          <div class="droits-top-in">
            <p
              v-if="figures.restants !== null"
              class="droits-big"
              data-test="droits-restants"
            >
              {{ withNumber("{n} jours", figures.restants) }}
            </p>
            <RouterLink
              v-else
              to="/compte/droits/situation"
              class="droits-big droits-missing"
              data-test="droits-restants-missing"
            >
              {{ missing }}
            </RouterLink>
            <p
              v-if="figures.total !== null"
              class="droits-big-sub"
            >
              {{ withNumber(texts["Restants"] ?? "", figures.total) }}
            </p>
            <div
              v-if="progress !== null"
              class="droits-bar"
              role="progressbar"
              :aria-valuenow="figures.restants ?? 0"
              aria-valuemin="0"
              :aria-valuemax="figures.total ?? 0"
              :aria-label="`${figures.restants} jours restants sur ${figures.total}`"
            >
              <span :style="{ width: `${progress}%` }" />
            </div>
            <dl class="droits-facts">
              <div>
                <dt>{{ texts["Montant"] }}</dt>
                <dd data-test="droits-taux">
                  <template v-if="figures.taux !== null">
                    {{ withNumber(texts["Montant valeur"] ?? "", figures.taux) }}
                  </template>
                  <RouterLink
                    v-else
                    to="/compte/droits/situation"
                    class="droits-missing"
                  >
                    {{ missing }}
                  </RouterLink>
                </dd>
              </div>
              <div>
                <dt>{{ texts["Fin"] }}</dt>
                <dd data-test="droits-fin">
                  <template v-if="figures.fin">
                    {{ endLabel(figures.fin) }}
                  </template>
                  <RouterLink
                    v-else
                    to="/compte/droits/situation"
                    class="droits-missing"
                  >
                    {{ missing }}
                  </RouterLink>
                </dd>
              </div>
            </dl>
            <p
              v-if="figures.avs"
              class="droits-avs"
              data-test="droits-avs"
            >
              {{ texts["AVS"] }}
            </p>
          </div>
          <RouterLink
            to="/compte/droits/situation"
            class="droits-situation-link"
            data-test="droits-situation-link"
          >
            Ta situation<AppIcon name="chevron" />
          </RouterLink>
        </div>

        <section aria-labelledby="droits-can">
          <h2
            id="droits-can"
            class="droits-h2"
          >
            Ce que tu peux avoir
          </h2>
          <ul class="droits-card droits-list">
            <li
              v-for="item in rights"
              :key="item.key"
            >
              <RouterLink
                :to="`/compte/droits/${item.key}`"
                class="droits-row"
                :data-test="`droits-row-${item.key}`"
              >
                <AppIcon
                  :name="TOPIC_ICONS[item.key as TopicKey]"
                  class="droits-row-icon"
                />
                <span class="droits-row-text">
                  <span class="droits-row-title">{{ item.title }}</span>
                  <span class="droits-row-sub">{{ item.phrase }}</span>
                </span>
                <span
                  v-if="item.key === 'vacances' && holidaysValue(figures)"
                  class="droits-row-value"
                ><span class="visually-hidden">, </span>{{ holidaysValue(figures) }}</span>
                <AppIcon
                  name="chevron"
                  class="droits-row-chevron"
                />
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>

      <div class="droits-col">
        <section aria-labelledby="droits-must">
          <h2
            id="droits-must"
            class="droits-h2"
          >
            Ce que tu dois faire
          </h2>
          <ul class="droits-card droits-list">
            <li>
              <RouterLink
                :to="searchesLink"
                class="droits-row"
                data-test="droits-row-recherches"
              >
                <AppIcon
                  name="search"
                  class="droits-row-icon"
                />
                <span class="droits-row-text">
                  <span class="droits-row-title">{{ droits.duties.searches_title }}</span>
                  <span class="droits-row-sub">{{ droits.duties.searches_phrase }}</span>
                </span>
                <span
                  v-if="droits.duties.searches_target"
                  class="droits-row-value"
                ><span class="visually-hidden">, </span>{{ droits.duties.searches_count }} sur {{ droits.duties.searches_target }}</span>
                <AppIcon
                  name="chevron"
                  class="droits-row-chevron"
                />
              </RouterLink>
            </li>
            <li>
              <RouterLink
                to="/candidatures/rendez-vous-orp"
                class="droits-row"
                data-test="droits-row-rendez-vous"
              >
                <AppIcon
                  name="calendar"
                  class="droits-row-icon"
                />
                <span class="droits-row-text">
                  <span class="droits-row-title">{{ droits.duties.meeting_title }}</span>
                  <span
                    v-if="droits.duties.meeting_at"
                    class="droits-row-sub"
                  >{{ meetingLine(droits.duties.meeting_at) }}</span>
                </span>
                <span
                  v-if="droits.duties.meeting_at"
                  class="droits-row-value"
                ><span class="visually-hidden">, </span>{{ meetingIn(droits.duties.meeting_at) }}</span>
                <AppIcon
                  name="chevron"
                  class="droits-row-chevron"
                />
              </RouterLink>
            </li>
            <li v-if="vacances">
              <RouterLink
                to="/compte/droits/vacances"
                class="droits-row"
                data-test="droits-row-annoncer"
              >
                <AppIcon
                  name="bell"
                  class="droits-row-icon"
                />
                <span class="droits-row-text">
                  <span class="droits-row-title">{{ droits.duties.holidays_title }}</span>
                  <span class="droits-row-sub">{{ droits.duties.holidays_phrase }}</span>
                </span>
                <AppIcon
                  name="chevron"
                  class="droits-row-chevron"
                />
              </RouterLink>
            </li>
          </ul>
        </section>

        <section
          v-if="opposition"
          aria-labelledby="droits-against"
        >
          <h2
            id="droits-against"
            class="droits-h2"
          >
            Pas d’accord avec une décision ?
          </h2>
          <ul class="droits-card droits-list">
            <li>
              <RouterLink
                to="/compte/droits/opposition"
                class="droits-row"
                data-test="droits-row-opposition"
              >
                <AppIcon
                  name="scale"
                  class="droits-row-icon peach"
                />
                <span class="droits-row-text">
                  <span class="droits-row-title">{{ opposition.title }}</span>
                  <span class="droits-row-sub">{{ opposition.phrase }}</span>
                </span>
                <AppIcon
                  name="chevron"
                  class="droits-row-chevron"
                />
              </RouterLink>
            </li>
          </ul>
        </section>

        <section
          v-if="!phone"
          aria-labelledby="droits-ask"
        >
          <h2
            id="droits-ask"
            class="droits-h2"
          >
            Une question ?
          </h2>
          <form
            class="droits-ask"
            @submit.prevent="sendQuestion"
          >
            <label
              for="droits-ask-input"
              class="visually-hidden"
            >Pose ta question sur tes droits</label>
            <input
              id="droits-ask-input"
              v-model="question"
              placeholder="Pose ta question sur tes droits"
              autocomplete="off"
              maxlength="500"
              data-test="droits-ask"
            >
            <button
              type="submit"
              aria-label="Envoyer la question à l’Assistant"
              data-test="droits-ask-send"
            >
              <AppIcon name="arrow-up" />
            </button>
          </form>
        </section>

        <p class="droits-pill-line">
          <span
            class="droits-pill"
            data-test="droits-source"
          >{{ sourcePill(droits.source_label, droits.verified) }}</span>
        </p>
      </div>
    </div>
    <!-- Le temps du chargement (contrôle de conformité du 17.12, CLS) : des blocs à la taille des cartes chargées
         (mesurées en démo : 236 · 381 à gauche, 244 · 107 à droite sur ordinateur), pour que rien ne saute. -->
    <LoadingBlocks
      v-else-if="orpFollowed && !failed"
      class="droits-loading"
      :columns="phone ? 1 : 2"
      :heights="phone ? ['224px', '403px', '266px', '129px'] : ['236px', '244px', '381px', '107px']"
    />

    <div
      v-if="phone && droits"
      class="droits-ask-bar"
    >
      <form
        class="droits-ask"
        @submit.prevent="sendQuestion"
      >
        <label
          for="droits-ask-input"
          class="visually-hidden"
        >Pose ta question sur tes droits</label>
        <input
          id="droits-ask-input"
          v-model="question"
          placeholder="Pose ta question sur tes droits"
          autocomplete="off"
          maxlength="500"
          data-test="droits-ask"
        >
        <button
          type="submit"
          aria-label="Envoyer la question à l’Assistant"
          data-test="droits-ask-send"
        >
          <AppIcon name="arrow-up" />
        </button>
      </form>
    </div>

    <!-- Ordinateur : le détail ou Ta situation dans l'îlot à droite, la page reste derrière. -->
    <BottomSheet
      v-if="!phone"
      :open="!!droits && (!!topic || situationOpen)"
      :title="subTitle"
      @close="close"
    >
      <DroitsSituationForm
        v-if="situationOpen"
        @saved="saved"
      />
      <DroitsDetail
        v-else-if="topic && figures"
        :topic="topic"
        :figures="figures"
        :missing="missing"
      />
      <template #actions>
        <div class="droits-sheet-bar">
          <button
            v-if="situationOpen"
            type="submit"
            form="droits-situation-form"
            class="primary droits-filled"
            data-test="situation-save"
          >
            Enregistrer
          </button>
          <template v-else-if="topic">
            <button
              type="button"
              class="droits-outline"
              data-test="droits-question"
              @click="askAbout(topic.title)"
            >
              Une question
            </button>
            <a
              v-if="topic.key === 'gain' && topic.link_url"
              :href="topic.link_url"
              target="_blank"
              rel="noopener noreferrer"
              class="primary droits-filled"
              data-test="droits-action"
            >{{ topic.action }}<span class="visually-hidden"> (Job-Room, nouvel onglet)</span></a>
            <button
              v-else-if="topic.key !== 'frais'"
              type="button"
              class="primary droits-filled"
              data-test="droits-action"
              @click="act(topic.key)"
            >
              {{ topic.action }}
            </button>
          </template>
        </div>
      </template>
    </BottomSheet>
    <DroitsPreparedSheet
      :open="!!action"
      :prepared="action"
      @close="action = null"
    />
    <DroitsExportSheet
      :open="exporting"
      :droits="droits"
      @close="exporting = false"
    />
  </section>
</template>

<style>
/* Valeurs du HTML des planches Droits et DroitsOrdinateur (§72r, §72v). Téléphone : en-tête de 52 (titre 22/800, retour
   44), cartes à 16 des bords (rayon 20, trait --line), titres de section 18/800 à 22 · 20 · 10, lignes de 64 (icône 24
   bleue, titre 16/600, phrase 13, valeur 15 --text-lead, chevron 20), pastille source 13/600 grise, champ du bas de 52.
   Carte du haut : 34/38 800, phrase 15, barre de 8, libellés 13 et valeurs 16/700, « Ta situation » 15/700 de 44.
   Listes en carte : padding 0 12, ligne 12 · 4 (Kevin 19.11, flèche à 16 px). Ordinateur : 1120 de large, retour
   « Mon profil » 15/600, titre 34/40, deux colonnes à 32, grand chiffre 40/44, cartes au trait 1.5 --card-line, rayon 18.
   Détails : mot-clé 44/48 800, phrase 16 ; barre du bas « Une question » (contour 1.5) et l'action pleine, 48 px. */
.droits { --dr-2: 2px; --dr-4: 4px; --dr-5: 5px; --dr-8: 8px; --dr-10: 10px; --dr-12: 12px; --dr-13: 13px; --dr-14: 14px; --dr-15: 15px; --dr-16: 16px; --dr-18: 18px; --dr-20: 20px; --dr-22: 22px; --dr-24: 24px; --dr-26: 26px; --dr-28: 28px; --dr-32: 32px; --dr-34: 34px; --dr-38: 38px; --dr-40: 40px; --dr-44: 44px; --dr-48: 48px; --dr-52: 52px; --dr-60: 60px; --dr-64: 64px; --dr-ask: 40px; min-height: 100dvh; display: flex; flex-direction: column; background: var(--bg); color: var(--text); }
.droits-head { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; min-height: var(--dr-52); padding: 0 var(--space-1); background: var(--bg); }
.droits-head h1 { flex: 1; margin: 0; font-size: var(--dr-22); font-weight: var(--weight-heavy); }
.droits-back { display: flex; align-items: center; justify-content: center; width: var(--dr-44); height: var(--dr-44); border: 0; background: transparent; color: var(--text); }
.droits-back .icon { width: var(--dr-22); height: var(--dr-22); }
.droits-error { margin: var(--space-4) var(--dr-20); color: var(--danger); }
.droits-col { display: flex; flex-direction: column; min-width: 0; }
.droits-card { margin: 0 var(--space-5); padding: 0 var(--dr-12); background: var(--surface); border: 1px solid var(--line); border-radius: var(--dr-20); overflow: hidden; list-style: none; }
.droits-top { margin-top: var(--dr-8); padding: 0; }
.droits-top-in { padding: var(--dr-18) var(--dr-18) var(--dr-16); }
.droits-big { display: block; margin: 0; font-size: var(--dr-34); line-height: var(--dr-38); font-weight: var(--weight-heavy); color: var(--text); text-decoration: none; }
.droits-big-sub { margin: var(--dr-2) 0 0; font-size: var(--dr-15); color: var(--text-secondary); }
.droits-bar { height: var(--dr-8); margin-top: var(--dr-14); border-radius: var(--dr-4); background: var(--line); overflow: hidden; }
.droits-bar span { display: block; height: 100%; border-radius: var(--dr-4); background: var(--primary-graphic); }
.droits-facts { display: flex; gap: var(--dr-10); margin: var(--dr-16) 0 0; }
.droits-facts div { flex: 1; min-width: 0; }
.droits-facts dt { font-size: var(--dr-13); color: var(--text-secondary); }
.droits-facts dd { margin: 0; font-size: var(--dr-16); font-weight: var(--weight-bold); }
.droits-avs { margin: var(--dr-12) 0 0; font-size: var(--font-small); line-height: var(--space-5); color: var(--text-secondary); }
.droits-missing { color: var(--primary-text); font-weight: var(--weight-bold); text-decoration: underline; text-underline-offset: var(--dr-4); }
.droits-big.droits-missing { font-size: var(--dr-28); line-height: var(--dr-34); text-decoration: none; }
.droits-situation-link { border-radius: 0; display: flex; align-items: center; justify-content: space-between; min-height: var(--dr-44); margin: 0 var(--dr-12); padding: 0 var(--dr-4); border-top: 1px solid var(--line-soft); color: var(--primary-text); font-size: var(--dr-15); font-weight: var(--weight-bold); text-decoration: none; }
.droits-situation-link .icon { width: var(--dr-20); height: var(--dr-20); }
.droits-h2 { margin: var(--space-5) var(--space-5) var(--space-3); font-size: var(--dr-18); font-weight: var(--weight-heavy); }
.droits-list { padding: 0 var(--dr-12); }
.droits-list li + li { border-top: 1px solid var(--line-soft); }
.droits-row { box-sizing: border-box; display: flex; align-items: center; gap: var(--dr-12); width: 100%; min-height: var(--dr-64); padding: var(--dr-12) var(--dr-4); color: var(--text); text-decoration: none; }
.droits-row-icon { flex: none; width: var(--dr-24); height: var(--dr-24); color: var(--primary-graphic); }
.droits-row-icon.peach { color: var(--icon-peach); }
.droits-row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.droits-row-title { font-size: var(--dr-16); font-weight: var(--weight-semibold); }
.droits-row-sub { font-size: var(--dr-13); color: var(--text-secondary); }
.droits-row-value { flex: none; font-size: var(--dr-15); color: var(--text-lead); white-space: nowrap; }
.droits-row-chevron { flex: none; width: var(--dr-20); height: var(--dr-20); color: var(--text-secondary); }
.droits-pill-line { margin: var(--dr-16) var(--space-5) 0; }
.droits-pill { display: inline-flex; align-items: center; padding: var(--dr-5) var(--dr-12); border-radius: var(--dr-15); background: var(--line-soft); color: var(--text-lead); font-size: var(--dr-13); font-weight: var(--weight-semibold); }
.droits-ask { display: flex; align-items: center; gap: var(--dr-8); min-height: var(--dr-52); box-sizing: border-box; padding: 0 var(--dr-5) 0 var(--dr-16); border: 1.5px solid var(--field-border); border-radius: var(--dr-26); background: var(--surface); }
.droits .droits-ask input { flex: 1; min-width: 0; height: var(--dr-ask); min-height: 0; margin: 0; padding: 0; border: 0; border-radius: 0; background: transparent; box-shadow: none; color: var(--text); font: inherit; font-size: var(--font-body); outline: none; }
.droits-ask:focus-within { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.droits-ask button { flex: none; display: flex; align-items: center; justify-content: center; width: var(--dr-ask); height: var(--dr-ask); min-height: var(--dr-ask); border: 0; border-radius: 50%; background: var(--primary-graphic); color: var(--on-primary); }
.droits-ask button .icon { width: var(--dr-20); height: var(--dr-20); }
/* Focus jamais caché (WCAG 2.4.11) : l'élément qui prend le focus au clavier s'arrête sous l'en-tête collé (52) et
   au-dessus de la barre « Pose ta question » (77) ou de la barre d'actions du bas (89). */
.droits :focus { scroll-margin-block: calc(var(--dr-52) + var(--dr-12)) calc(var(--dr-48) * 2); }
.droits-ask-bar { --dr-ask: 44px; position: sticky; bottom: 0; z-index: 2; margin-top: var(--dr-24); padding: var(--dr-12) var(--space-5) calc(var(--dr-12) + env(safe-area-inset-bottom)); background: var(--bg); border-top: 1px solid var(--line); }
/* Les détails (sous-page du téléphone et îlot de l'ordinateur). */
.droits-body { flex: 1; padding-bottom: var(--space-6); }
.droits-detail .droits-keyword { display: block; margin: var(--dr-12) var(--dr-20) 0; font-size: var(--dr-44); line-height: var(--dr-48); font-weight: var(--weight-heavy); color: var(--text); text-decoration: none; }
.droits-detail .droits-keyword.droits-missing { font-size: var(--dr-34); line-height: var(--dr-40); color: var(--primary-text); text-decoration: underline; }
.droits-keyword-sub { margin: var(--dr-2) var(--dr-20) 0; font-size: var(--dr-16); color: var(--text-secondary); }
.droits-lines { padding: 0 var(--dr-12); }
.droits-line { box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; min-height: var(--dr-60); padding: var(--dr-12) var(--dr-4); }
.droits-line + .droits-line { border-top: 1px solid var(--line-soft); }
.droits-line-title { font-size: var(--dr-16); font-weight: var(--weight-semibold); }
.droits-line-sub { font-size: var(--dr-13); color: var(--text-secondary); }
.droits-situation-page { padding: var(--dr-4) var(--space-5) var(--dr-20); }
.droits-foot { position: sticky; bottom: 0; display: flex; gap: var(--dr-12); padding: var(--dr-12) var(--space-5) calc(var(--dr-28) + env(safe-area-inset-bottom)); background: var(--bg); border-top: 1px solid var(--line); }
.droits-sheet-bar { display: flex; gap: var(--space-3); width: 100%; }
.droits-outline { flex: none; display: inline-flex; align-items: center; justify-content: center; min-height: var(--dr-48); padding: 0 var(--dr-18); border: 0; border-radius: var(--radius-pill); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--primary-graphic); color: var(--primary-text); font: inherit; font-size: var(--font-body); font-weight: var(--weight-bold); }
.droits .droits-filled { flex: 1; min-width: 0; padding: var(--space-1) var(--dr-12); white-space: normal; text-align: center; line-height: var(--space-5); display: inline-flex; align-items: center; justify-content: center; min-height: var(--dr-48); border-radius: var(--radius-pill); font-weight: var(--weight-bold); text-decoration: none; }
/* L'îlot de l'ordinateur : le contenu du détail sans les marges de la page. */
.sheet .droits-detail .droits-keyword, .sheet .droits-keyword-sub { margin-left: 0; margin-right: 0; }
.sheet .droits-detail .droits-h2 { margin: var(--dr-28) 0 var(--space-3); }
.sheet .droits-detail .droits-card, .sheet .droits-detail .droits-pill-line { margin-left: 0; margin-right: 0; }
.sheet .droits-detail .droits-keyword { margin-top: 0; }
/* Ordinateur. */
.droits-wide { --dr-1120: 1120px; width: min(var(--dr-1120), calc(100% - 2 * var(--space-6))); margin: 0 auto; padding: var(--dr-24) 0 var(--dr-48); min-height: 0; gap: var(--dr-20); }
.droits-backlink { align-self: flex-start; display: inline-flex; align-items: center; gap: var(--dr-8); min-height: var(--dr-44); color: var(--primary-text); font-size: var(--dr-15); font-weight: var(--weight-semibold); text-decoration: none; }
.droits-backlink .icon { width: var(--dr-18); height: var(--dr-18); }
.droits-title-row { display: flex; align-items: center; gap: var(--dr-12); }
.droits-export-button { display: inline-flex; align-items: center; gap: var(--dr-8); min-height: var(--dr-44); padding: 0 var(--dr-18); border: 0; border-radius: var(--radius-pill); background: var(--surface); box-shadow: inset 0 0 0 1.5px var(--primary-graphic); color: var(--primary-text); font: inherit; font-size: var(--dr-15); font-weight: var(--weight-bold); }
.droits-export-button .icon { width: var(--dr-18); height: var(--dr-18); }
.droits-head .droits-export-icon { color: var(--primary-graphic); }
.droits-title { flex: 1; margin: 0; font-size: var(--dr-34); line-height: var(--dr-40); font-weight: var(--weight-heavy); }
.droits-loading { margin: var(--dr-8) var(--space-5) 0; }
.droits-wide .droits-loading { margin: 0; column-gap: var(--dr-32); }
.droits-wide .droits-columns { display: grid; grid-template-columns: 1fr 1fr; gap: var(--dr-32); align-items: start; }
.droits-wide .droits-col { gap: var(--dr-24); }
.droits-wide .droits-card { margin: 0; border: 1.5px solid var(--card-line); border-radius: var(--dr-18); }
.droits-wide .droits-top { margin: 0; }
.droits-wide .droits-top-in { padding: var(--dr-20); }
.droits-wide .droits-big { font-size: var(--dr-40); line-height: var(--dr-44); }
.droits-wide .droits-h2 { margin: 0 0 var(--dr-10) var(--dr-4); }
.droits-wide .droits-pill-line { margin: 0; }
</style>

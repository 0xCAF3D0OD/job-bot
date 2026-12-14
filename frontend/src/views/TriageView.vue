<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";

import AppIcon from "../components/AppIcon.vue";
import CompanyLogo from "../components/CompanyLogo.vue";
import EmptyState from "../components/EmptyState.vue";
import LoadingBlocks from "../components/LoadingBlocks.vue";
import OfferFan from "../components/OfferFan.vue";
import ScoreTile from "../components/ScoreTile.vue";
import TriageDone from "../components/TriageDone.vue";
import UndoToast from "../components/UndoToast.vue";
import { useArrowKeys } from "../composables/useArrowKeys";
import { useDailyDose } from "../composables/useDailyDose";
import { useFocusMode } from "../composables/useFocusMode";
import { usePhone } from "../composables/usePhone";
import { useTriage } from "../composables/useTriage";
import { useUndo } from "../composables/useUndo";
import { companyPlace, plural, scoreWord, triageTags } from "../lib/format/format";
import { oneLine, skillQuote, triagePoints } from "../lib/offers/offerPassages";
import "../styles/triage.css";

// Trier les offres (lot du 11 novembre au soir, PR 45 ; maquettes TrierOffresV2 et TrierOffresOrdinateurV2). Les
// offres du jour, une par une, la meilleure d'abord : une carte sur téléphone (titre, entreprise, lieu, note,
// étiquettes, extrait, points) ; sur ordinateur, l'éventail de cartes (maquette du 15 novembre, §12, OfferFan).
// « Écarter » et « Garder » sont de vrais boutons (← et →, annoncés par aria-keyshortcuts et écrits dans leur
// infobulle) ; aucun geste n'est nécessaire. « Annuler » pendant 6 secondes : rien ne part au serveur avant. À la fin,
// « C’est trié ! » (TriageDone).
// L'écart du message « Annuler » au bas de la fenêtre, et l'écart gardé au-dessus de lui (12 px, planche).
const TOAST_GAP = 12;
// Les flèches des raccourcis, écrites dans l'infobulle des deux boutons (Kevin, 15.11) : un libellé de touche, pas une
// icône d'action (docs/101).
const KEY_LEFT = "\u2190";
const KEY_RIGHT = "\u2192";
const { phone } = usePhone();
const { focus } = useFocusMode();
const { dose, loaded, load } = useDailyDose();
const { pending, flush } = useUndo();

// La pile et les choix (useTriage, partagé avec l'éventail en petit d'Aujourd'hui).
const { queue, index, total, current, finished, kept, dismissed, decide } = useTriage(dose, () => void focusNext());
const done = computed(() => loaded.value && finished.value);

// Sur téléphone, la page de tri remplace l'en-tête et la barre du bas (maquette) ; la fin du tri aussi.
watch(phone, (now) => (focus.value = now), { immediate: true });
onBeforeUnmount(() => (focus.value = false));

const word = computed(() => (current.value?.score == null ? null : scoreWord(current.value.score)));
// Contrat, taux, puis télétravail : toujours en étiquettes, pour rester lisibles quand le titre est coupé.
const tags = computed(() => (current.value ? triageTags(current.value) : []));
// La citation (Kevin 14.12) : la phrase de l'annonce qui contient le plus de compétences du profil, sinon rien.
const excerpt = computed(() => (current.value ? skillQuote(current.value) : null));
const points = computed(() => (current.value ? triagePoints(current.value) : []));
// « Proche de ton profil » (planche TrierOffresV2) : le mot de l'échelle, suivi de « de ton profil » quand l'offre est proche.
const wordLong = computed(() => (word.value && ["close", "very-close"].includes(word.value.tone) ? `${word.value.word} de ton profil` : word.value?.word ?? ""));
// Les intercalaires des offres suivantes (Kevin 14.12) : un par offre encore à trier, avec son numéro d'origine, de
// gauche à droite ; chacun passe derrière le précédent. Une offre triée retire le sien et les suivants avancent.
const nextTabs = computed(() => Array.from({ length: Math.max(0, total.value - index.value - 1) }, (_, k) => index.value + k + 2));

// Le rond à glisser (planches TrierOffresCurseurGauche et Droite, Kevin 3.12) : il suit le doigt jusqu'au bout de la
// barre (Kevin 14.12 : à 6 px du bord, comme au repos) ; au-delà de 80 % de la course, « Lâche pour écarter / garder » ;
// lâché là, l'offre est triée comme avec le bouton (et « Annuler » reste). Lâché avant, il revient au milieu.
const SLIDE_INSET = 6;
const SLIDE_ARM = 0.8;
const drag = ref({ active: false, start: 0, dx: 0, max: 0 });
const armed = computed<"dismiss" | "keep" | null>(() => {
  const { dx, max } = drag.value;
  if (!max) return null;
  return dx <= -max * SLIDE_ARM ? "dismiss" : dx >= max * SLIDE_ARM ? "keep" : null;
});
function dragStart(event: PointerEvent): void {
  const knob = event.currentTarget as HTMLElement;
  knob.setPointerCapture?.(event.pointerId);
  const bar = knob.parentElement?.getBoundingClientRect().width ?? 0;
  const max = Math.max(0, (bar - knob.getBoundingClientRect().width) / 2 - SLIDE_INSET);
  drag.value = { active: true, start: event.clientX, dx: 0, max };
}
function dragMove(event: PointerEvent): void {
  if (!drag.value.active) return;
  drag.value.dx = Math.max(-drag.value.max, Math.min(drag.value.max, event.clientX - drag.value.start));
}
function dragEnd(): void {
  const choice = armed.value;
  drag.value = { active: false, start: 0, dx: 0, max: 0 };
  if (choice) decide(choice);
}
function dragCancel(): void {
  drag.value = { active: false, start: 0, dx: 0, max: 0 };
}

// Ordinateur : l'éventail montre les offres par groupes de 3, dans l'ordre de la pile. Une offre gardée y reste, avec
// son badge « Gardée » ; une offre écartée en sort. La carte du moment est devant.
const keptIds = computed(() => kept.value.map((o) => o.id));
const fan = computed(() => {
  const start = Math.floor(Math.min(index.value, total.value - 1) / 3) * 3;
  const window = queue.value.slice(start, start + 3).map((offer, k) => ({ offer, at: start + k }));
  const shown = window.filter((w) => w.at >= index.value || keptIds.value.includes(w.offer.id));
  return {
    offers: shown.map((w) => w.offer),
    tones: shown.map((w) => w.at),
    front: Math.max(0, shown.findIndex((w) => w.at === index.value)),
  };
});
// Le titre manuscrit sous l'éventail : « 3 offres pour toi », puis « Encore 2 à trier ».
const handTitle = computed(() =>
  index.value === 0 || phone.value ? plural(total.value, "offre pour toi", "offres pour toi") : `Encore ${total.value - index.value} à trier`,
);

const title = ref<HTMLElement | null>(null);
const group = ref<HTMLElement | null>(null);
const doneScreen = ref<InstanceType<typeof TriageDone> | null>(null);
async function focusNext(): Promise<void> {
  await nextTick();
  if (current.value) (phone.value ? title.value : group.value)?.focus();
  else doneScreen.value?.focus();
}

// Sur ordinateur, le message « Annuler » est fixé en bas de la fenêtre (planche : 12 px du bord) : il reste visible
// pendant ses 6 secondes, quelle que soit la longueur de la page. Dans une fenêtre basse, la page défile juste
// assez pour que les boutons restent au-dessus de lui.
const toast = ref<InstanceType<typeof UndoToast> | null>(null);
const foot = ref<HTMLElement | null>(null);
watch(
  () => pending.value?.id,
  async (id) => {
    if (!id || phone.value) return;
    await nextTick();
    const actions = foot.value?.querySelector(".tri-actions");
    const box = toast.value?.$el as HTMLElement | undefined;
    if (!box || !foot.value || !actions) return;
    // La place du message, calculée et non mesurée : pendant l'entrée de la page, une mesure serait fausse.
    const top = window.innerHeight - box.offsetHeight - 2 * TOAST_GAP;
    // Les boutons toujours ; le compteur aussi, tant que le haut de l'éventail reste sous l'en-tête.
    const buttons = actions.getBoundingClientRect().bottom - top;
    const all = foot.value.getBoundingClientRect().bottom - top;
    const header = document.querySelector("[data-test=app-header]")?.getBoundingClientRect().bottom ?? 0;
    const room = Math.max(0, (foot.value.parentElement?.querySelector(".tri-stage")?.getBoundingClientRect().top ?? 0) - header);
    const by = Math.max(buttons, Math.min(all, room));
    if (by > 0) window.scrollBy({ top: by, behavior: "instant" });
  },
);

useArrowKeys({ left: () => decide("dismiss"), right: () => decide("keep") });

// Quitter la page (« Préparer », « Retour à l’accueil ») envoie d'abord le dernier choix.
// (Une garde du routeur posée ici, pas `onBeforeRouteLeave` : son import détachait un morceau du routeur et ajoutait
// 0,4 Ko au premier écran.)
const leaving = useRouter().beforeEach(async () => {
  await flush();
});
onBeforeUnmount(leaving);

onMounted(load);
</script>

<template>
  <TriageDone
    v-if="done"
    ref="doneScreen"
    :kept="kept"
    :dismissed="dismissed"
  />
  <section
    v-else
    :class="['tri', { 'tri-phone': phone }]"
    data-test="triage"
  >
    <header class="tri-head">
      <RouterLink
        v-if="phone"
        :to="{ name: 'today' }"
        class="tri-back"
        aria-label="Retour"
        data-test="triage-back"
      >
        <AppIcon name="arrow-left" />
      </RouterLink>
      <h1 :class="{ 'visually-hidden': !phone }">
        Trier les offres
      </h1>
    </header>
    <LoadingBlocks
      v-if="!loaded"
      class="tri-wait"
      :heights="['2.5rem', '20rem']"
    />
    <!-- 0 offre à trier (planches TrierRien et TrierOrdinateurRien, §22 du 18.11) : les mascottes sur le banc de « Pas
         encore d’offre » (les confettis de fin de tri disent un tri terminé), « Rien à trier » manuscrit puis « pour
         l’instant », la pastille, deux boutons. Ni éventail vide, ni « Écarter » / « Garder ». Un seul bouton plein
         (§72e, Kevin 18.11) : « Gérer mes alertes » en bouton texte. -->
    <EmptyState
      v-else-if="!total"
      title="Rien à trier pour l’instant"
      pill="Offres collectées chaque jour"
      scene="aucune-offre"
      :width="290"
      :desktop-width="440"
      class="tri-empty"
      data-test="triage-empty"
    >
      <template #title>
        <span class="tri-empty-hand">Rien à trier</span> pour l’instant
      </template>
      <template #actions>
        <RouterLink
          to="/candidatures"
          class="button-link primary-link"
          data-test="triage-empty-jobs"
        >
          Voir mes candidatures
        </RouterLink>
        <RouterLink
          to="/candidatures/alertes"
          class="button-link tri-empty-text"
          data-test="triage-empty-alerts"
        >
          Gérer mes alertes
        </RouterLink>
      </template>
    </EmptyState>
    <template v-else-if="current">
      <p
        v-if="phone"
        class="tri-catch"
      >
        <span
          class="tri-hand"
          data-test="triage-count"
        >{{ handTitle }}</span>
      </p>
      <!-- Téléphone (planche TrierOffresV2 du 1.12, Kevin 3.12) : l’onglet « Offre 1 sur 3 » sur la carte, les onglets
           des offres suivantes (2, 3) sur la pile derrière ; la carte : en-tête, note, étiquettes, extrait, points,
           « Voir l’offre complète ». Ni points de position, ni « Lire toute l’annonce » (Kevin 3.12). -->
      <div
        v-if="phone"
        class="tri-stage"
      >
        <div
          class="tri-deck"
          :style="{ '--tri-steps': Math.max(1, nextTabs.length - 1), '--tri-card-z': nextTabs.length + 1 }"
        >
          <span
            v-for="(n, k) in nextTabs.slice(0, 2)"
            :key="`pile-${n}`"
            :class="['tri-pile', k === 0 ? 'tri-pile-near' : 'tri-pile-far']"
            aria-hidden="true"
          />
          <span
            class="tri-tab tri-tab-front"
            :style="{ zIndex: nextTabs.length + 2 }"
            aria-hidden="true"
            data-test="triage-position"
          >Offre {{ index + 1 }} sur {{ total }}</span>
          <span
            v-for="(n, k) in nextTabs"
            :key="`tab-${n}`"
            :class="['tri-tab', k === 0 ? 'tri-tab-near' : 'tri-tab-far']"
            :style="{ '--k': k, zIndex: nextTabs.length - k }"
            aria-hidden="true"
            data-test="triage-tab"
          >{{ n }}</span>
          <Transition name="tri-fly">
            <section
              :key="current.id"
              class="tri-offer"
              :aria-label="`Offre ${index + 1} sur ${total}`"
              data-test="triage-offer"
            >
              <div class="tri-top">
                <CompanyLogo
                  :offer="current"
                  pair
                  class="tri-logo"
                />
                <div class="tri-names">
                  <h2
                    ref="title"
                    class="tri-title"
                    tabindex="-1"
                    data-test="triage-title"
                  >
                    {{ current.title }}
                  </h2>
                  <p class="tri-sub">
                    {{ companyPlace(current.company || "Entreprise non indiquée", current.location, true) }}
                  </p>
                </div>
              </div>
              <hr class="tri-rule">
              <div class="tri-score">
                <ScoreTile
                  :score="current.score ?? null"
                  :stale="current.score_stale"
                />
                <p
                  v-if="word"
                  class="tri-word-box"
                >
                  <b :class="['tri-word', word.tone]">{{ wordLong }}</b>
                  <span class="tri-why">Selon ton profil et tes préférences</span>
                </p>
              </div>
              <ul
                v-if="tags.length"
                class="tri-tags"
                data-test="triage-tags"
              >
                <li
                  v-for="tag in tags"
                  :key="tag"
                >
                  {{ tag }}
                </li>
              </ul>
              <template v-if="excerpt">
                <hr class="tri-rule">
                <div
                  class="tri-quote"
                  data-test="triage-excerpt"
                >
                  <p>
                    «&nbsp;<template
                      v-for="(part, i) in excerpt.segments"
                      :key="i"
                    >
                      <mark v-if="part.mark">{{ part.text }}</mark><span v-else>{{ part.text }}</span>
                    </template>&nbsp;»
                  </p>
                  <p
                    v-if="excerpt.count"
                    class="visually-hidden"
                    data-test="triage-legend"
                  >
                    {{ plural(excerpt.count, "point retrouvé", "points retrouvés") }}
                  </p>
                </div>
              </template>
              <template v-if="points.length">
                <hr class="tri-rule">
                <ul
                  class="tri-points"
                  data-test="triage-points"
                >
                  <li
                    v-for="point in points"
                    :key="point.text"
                  >
                    <span
                      :class="['tri-dot', point.ok ? 'ok' : 'ask']"
                      aria-hidden="true"
                    ><AppIcon
                      v-if="point.ok"
                      name="tick"
                    /><template v-else>?</template></span>
                    <span class="tri-point-text"><span class="visually-hidden">{{ point.ok ? "Retrouvé : " : "À vérifier : " }}{{ point.text }}</span><span aria-hidden="true">{{ oneLine(point.text) }}</span></span>
                  </li>
                </ul>
              </template>
              <RouterLink
                :to="{ path: '/candidatures/offres', query: { offre: current.id } }"
                class="tri-full"
                data-test="triage-full"
              >
                Voir l’offre complète<AppIcon name="chevron" />
              </RouterLink>
            </section>
          </Transition>
        </div>
      </div>
      <div
        v-else
        ref="group"
        class="tri-stage"
        role="group"
        tabindex="-1"
        :aria-label="`Offre ${index + 1} sur ${total}`"
        data-test="triage-offer"
      >
        <OfferFan
          :offers="fan.offers"
          :front="fan.front"
          :tones="fan.tones"
          :kept="keptIds"
        />
      </div>
      <p
        v-if="!phone"
        class="tri-catch"
      >
        <span
          class="tri-hand"
          data-test="triage-count"
        >{{ handTitle }}</span>
      </p>
      <!-- Téléphone (planches TrierOffresV2 et TrierOffresCurseurGauche / Droite, Kevin 3.12) : la barre en pilule,
           « Écarter » à gauche, « Garder » à droite, le rond au milieu se glisse vers l’un ou l’autre (« Lâche pour
           écarter / garder »). Les deux boutons restent : aucun geste n’est nécessaire (WCAG 2.5.7). Ordinateur : les
           deux boutons, puis le compteur. -->
      <footer
        ref="foot"
        class="tri-foot"
      >
        <UndoToast
          ref="toast"
          bar
        />
        <p
          v-if="!phone"
          class="tri-counter"
          data-test="triage-counter"
        >
          <i
            v-for="n in total"
            :key="n"
            :class="{ on: n === index + 1 }"
            aria-hidden="true"
          />
          <span>{{ index + 1 }} sur {{ total }} · {{ plural(kept.length, "gardée", "gardées") }}</span>
        </p>
        <div
          :class="['tri-actions', { 'tri-slider': phone, 'is-dragging': drag.active, [`is-${armed}`]: armed }]"
          :role="phone ? 'group' : undefined"
          :aria-label="phone ? 'Trier cette offre' : undefined"
          :style="phone ? { '--dx': `${drag.dx}px` } : undefined"
        >
          <button
            type="button"
            class="tri-dismiss"
            aria-keyshortcuts="ArrowLeft"
            :title="`Écarter (${KEY_LEFT})`"
            data-test="triage-dismiss"
            @click="decide('dismiss')"
          >
            <AppIcon name="close" />Écarter
          </button>
          <button
            type="button"
            :class="['tri-keep', { primary: !phone }]"
            aria-keyshortcuts="ArrowRight"
            :title="`Garder (${KEY_RIGHT})`"
            data-test="triage-keep"
            @click="decide('keep')"
          >
            <template v-if="phone">
              Garder<AppIcon name="bookmark" />
            </template>
            <template v-else>
              <AppIcon name="bookmark" />Garder
            </template>
          </button>
          <template v-if="phone">
            <span
              v-if="armed"
              class="tri-fill"
              aria-hidden="true"
            >{{ armed === "dismiss" ? "Lâche pour écarter" : "Lâche pour garder" }}</span>
            <span
              class="tri-knob"
              aria-hidden="true"
              data-test="triage-knob"
              @pointerdown="dragStart"
              @pointermove="dragMove"
              @pointerup="dragEnd"
              @pointercancel="dragCancel"
            ><AppIcon :name="armed === 'dismiss' ? 'close' : armed === 'keep' ? 'bookmark' : 'slide'" /></span>
          </template>
        </div>
      </footer>
    </template>
  </section>
</template>

<style>
/* Le bandeau « Annuler » du tri remplace celui de l'application le temps qu'il est là. */
:root:has(.tri-toast) .undo-toast { display: none; }
/* « Gérer mes alertes » en bouton texte (§72e) : même place et même hauteur, sans fond ni contour, texte bleu. */
.empty-state-actions > .tri-empty-text, .empty-state-actions > .tri-empty-text:hover { border: 0; background: transparent; box-shadow: none; color: var(--primary-text); }
/* « Rien à trier » écrit à la main, 1,45 fois le titre, droit ; « pour l’instant » dans la police du titre. */
.tri-empty .tri-empty-hand { font-family: var(--font-hand); font-weight: var(--weight-regular); font-size: 1.45em; line-height: 0; color: var(--primary-text); }
</style>

<style scoped>
/* Les valeurs des maquettes, écrites avec les échelles ; les tailles hors échelle sont nommées ici. Les marges,
   retraits et écarts hors de la grille de 4 (6, 10, 14, 22, 26, 50) sont ramenés à la grille. */
.tri {
  --t-head: 56px; --t-60: 3.75rem; --t-40: 40px; --t-20: 1.25rem; --t-28: 1.75rem; --t-18: 1.125rem; --t-23: 1.4375rem; --t-14: 0.875rem; --t-15: 0.9375rem; --t-13: 0.8125rem;
  --t-25: 1.5625rem; --t-22: 1.375rem; --t-16: 1rem; --t-card-r: 22px; --t-pad: 16px; --t-quote-r: 14px; --t-tag-h: 28px; --t-tag-r: 14px;
  --t-btn: 52px; --t-toast: 48px; --t-toast-wide: 52px; --t-dot: 8px; --t-dash: 24px; --t-pip: 22px; --t-ring: 48px; --t-logo: 44px;
  --t-actions: 440px; --t-mark-r: 4px; --t-10: 10px; --t-14p: 14px; --t-2: 2px; --t-3: 3px;
  display: flex; flex-direction: column; color: var(--text);
}
.tri-head { display: flex; align-items: center; gap: var(--space-3); }
.tri-head h1 { margin: 0; font-size: var(--t-20); font-weight: var(--weight-heavy); }
.tri-back { display: grid; place-items: center; width: var(--target-min); height: var(--target-min); margin-left: calc(-1 * var(--space-3)); color: var(--text); }
.tri-back :deep(svg) { width: var(--t-22); height: var(--t-22); }
.tri-wait { padding: var(--space-6) var(--space-5); }
.tri-catch { margin: 0; }
.tri-hand { display: inline-block; font-family: var(--font-hand); font-weight: var(--weight-regular); line-height: var(--leading-none); color: var(--primary-text); transform: rotate(-2deg); }

.tri-stage { position: relative; }
.tri-deck { position: relative; }
.tri-offer { position: relative; }
.tri-title { margin: 0; font-weight: var(--weight-bold); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; outline-offset: var(--t-2); }
.tri-sub { margin: 0; color: var(--text-secondary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tri-logo { flex: none; }
.tri-score { display: flex; align-items: center; gap: var(--space-3); }
/* Le carré de la note, 48 px comme l'ancien anneau (score sobre, Kevin le 01.12) ; le mot dans la même couleur. */
.tri-score { --tile: var(--t-ring); }
.tri-word { padding: 0; line-height: var(--t-20); font-size: var(--t-15); font-weight: var(--weight-bold); color: var(--success); }
.tri-word.dig { color: var(--score-dig); }
.tri-word.far { color: var(--text-secondary); }
.tri-tags { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: 0; padding: 0; list-style: none; }
.tri-tags li { display: inline-flex; align-items: center; min-height: var(--t-tag-h); padding: 0 var(--space-2); border-radius: var(--t-tag-r); background: var(--tri-tag); color: var(--tri-tag-text); font-size: var(--t-13); font-weight: var(--weight-semibold); }
.tri-quote p { margin: 0; color: var(--tri-tag-text); }
.tri-quote mark { padding: 0 var(--space-1); border-radius: var(--t-mark-r); background: var(--tri-mark); color: inherit; }
.tri-read { display: inline-flex; align-items: center; min-height: var(--target-min); font-size: var(--t-15); font-weight: var(--weight-bold); color: var(--primary-text); text-decoration: underline; }
.tri-points { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
.tri-points li { display: flex; align-items: flex-start; gap: var(--space-3); font-size: var(--t-15); line-height: var(--t-22); }
.tri-dot { flex: none; display: grid; place-items: center; width: var(--t-pip); height: var(--t-pip); border-radius: 50%; font-size: var(--t-13); font-weight: var(--weight-heavy); }
.tri-dot.ok { background: var(--tri-ok); color: var(--tri-ok-ink); }
.tri-dot.ok :deep(svg) { width: var(--t-13); height: var(--t-13); stroke-width: 3; }
.tri-dot.ask { background: var(--tri-ask); color: var(--tri-ask-ink); }
.tri-signet { position: absolute; z-index: 3; }

.tri-counter { display: flex; justify-content: center; align-items: center; gap: var(--space-2); margin: 0; font-size: var(--t-13); color: var(--text-secondary); }
.tri-counter i { width: var(--t-dot); height: var(--t-dot); border-radius: var(--space-1); background: var(--tri-dot); }
.tri-counter i.on { width: var(--t-dash); background: var(--primary-graphic); }
.tri-counter span { margin-left: var(--space-2); }
.tri-actions { display: flex; gap: var(--space-3); }
.tri-actions button { flex: 1; display: flex; align-items: center; justify-content: center; gap: var(--space-2); min-height: var(--t-btn); border-radius: var(--radius-pill); font-size: var(--t-16); font-weight: var(--weight-bold); }
.tri-actions :deep(svg) { width: var(--t-20); height: var(--t-20); }
.tri-dismiss { border: 1.5px solid var(--tri-outline); background: var(--surface); color: var(--text); }
.tri-keep { border: 0; }
.tri-toast { display: flex; align-items: center; justify-content: space-between; min-height: var(--t-toast); padding: 0 var(--space-2) 0 var(--space-4); border-radius: var(--t-quote-r); background: var(--snackbar-bg); color: var(--snackbar-text); font-size: var(--t-15); }
.tri-toast { position: relative; }
.tri-toast :deep(button) { min-height: var(--target-min); padding: 0 var(--space-3); border: 0; background: none; color: var(--snackbar-action); font-size: var(--t-15); font-weight: var(--weight-bold); }

/* Téléphone (planche TrierOffresV2 du 1.12, Kevin 3.12) : l'onglet de l'offre sur la carte, la pile et ses onglets
   derrière, la barre en pilule collée en bas. Valeurs de la planche ramenées à la grille de 4 : marges de 22 (24), 18
   (16), 14 (16) ; le reste tel quel. La carte grandit avec son contenu ; si l'écran est trop court, la page défile. */
.tri-phone {
  --tp-tab-w: 150px; --tp-tab-h: 40px; --tp-tab-r: 16px; --tp-pile-tab-w: 56px; --tp-pile-tab-h: 34px; --tp-pile-tab-r: 14px;
  --tp-card-r: 20px; --tp-card-min: 580px; --tp-line: 1.5px; --tp-logo-w: 48px; --tp-logo-h: 56px; --tp-21: 1.3125rem; --tp-27: 1.6875rem;
  --tp-tile: 56px; --tp-tag-h: 32px; --tp-tag-r: 16px; --tp-27lh: 27px; --tp-pt: 24px; --tp-bar: 64px; --tp-knob: 52px; --tp-knob-in: 6px;
  --tp-mark-r: 3px; --tp-56: 56px; --tp-28: 28px;
  min-height: 100dvh; background: var(--bg);
}
.tri-phone .tri-head { min-height: var(--t-head); padding: 0 var(--space-4); }
.tri-phone .tri-catch { padding: var(--space-1) var(--space-6) 0; }
.tri-phone .tri-hand { font-size: var(--t-28); }
.tri-phone .tri-stage { flex: 1; margin-top: var(--tp-56); padding-bottom: var(--space-4); overflow-x: clip; }
.tri-phone .tri-deck { margin: 0 var(--space-6); }
/* La pile : deux feuilles derrière la carte (16 et 8 px plus haut, 20 et 10 px plus étroites de chaque côté), chacune
   avec l'onglet de son numéro ; l'onglet de la carte, à gauche, la prolonge sans trait entre les deux. */
.tri-pile { position: absolute; bottom: 0; border: var(--tp-line) solid; border-radius: var(--space-5); box-sizing: border-box; }
.tri-pile-far { left: var(--space-5); right: var(--space-5); top: calc(-1 * var(--space-4)); background: var(--tri-pile-far); border-color: var(--tri-pile-far-line); }
.tri-pile-near { left: var(--t-10); right: var(--t-10); top: calc(-1 * var(--space-2)); background: var(--tri-pile-near); border-color: var(--tri-pile-near-line); }
.tri-tab { position: absolute; display: flex; justify-content: center; box-sizing: border-box; border: var(--tp-line) solid; border-bottom: 0; font-weight: var(--weight-bold); }
.tri-tab-near, .tri-tab-far { width: var(--tp-pile-tab-w); height: calc(var(--tp-pile-tab-h) + var(--space-1)); padding-top: var(--space-1); border-radius: var(--tp-pile-tab-r) var(--tp-pile-tab-r) 0 0; color: var(--tri-tab-ink); font-size: var(--t-14); }
/* Les intercalaires suivants (Kevin 14.12) : le 2 à 10 px de l'onglet de la carte, puis un pas de 66 px au plus (comme la
   planche), réduit pour que le dernier tienne dans la carte ; ils se chevauchent alors, chacun derrière le précédent. */
.tri-tab-near, .tri-tab-far {
  --tri-pas: min(var(--tp-pile-tab-w) + var(--t-10), (100% - var(--tp-tab-w) - var(--t-10) - var(--tp-pile-tab-w)) / var(--tri-steps, 1));
  left: calc(var(--tp-tab-w) + var(--t-10) + var(--k, 0) * var(--tri-pas));
  /* Le numéro au milieu de la partie visible, à droite, quand le précédent recouvre la gauche de l'intercalaire (320 px). */
  --tri-num-pad: round(down, (min(var(--tri-pas), var(--tp-pile-tab-w)) - 1ch) / 2, var(--space-1));
  justify-content: flex-end; padding-inline-end: var(--tri-num-pad);
}
.tri-tab-near { top: calc(-1 * (var(--tp-pile-tab-h) + var(--space-1))); background: var(--tri-pile-near); border-color: var(--tri-pile-near-line); }
.tri-tab-far { top: calc(-1 * (var(--tp-pile-tab-h) + var(--space-3))); background: var(--tri-pile-far); border-color: var(--tri-pile-far-line); }
.tri-tab-front { left: 0; top: calc(-1 * var(--tp-tab-h) + var(--space-2)); z-index: 3; width: var(--tp-tab-w); height: var(--tp-tab-h); padding-top: var(--space-2); border-radius: var(--tp-tab-r) var(--tp-tab-r) 0 0; border-color: var(--tri-edge); background: var(--surface); color: var(--text); font-size: var(--t-15); font-weight: var(--weight-heavy); }
.tri-tab-front::after { content: ""; position: absolute; left: 0; right: 0; bottom: calc(-1 * var(--space-1)); height: var(--space-2); background: var(--surface); }
.tri-phone .tri-offer {
  z-index: var(--tri-card-z, 2); display: flex; flex-direction: column; box-sizing: border-box; min-height: var(--tp-card-min); padding: var(--space-6) var(--space-6) var(--space-2);
  border: var(--tp-line) solid var(--tri-edge); border-radius: 0 var(--tp-card-r) var(--tp-card-r) var(--tp-card-r); background: var(--surface); box-shadow: var(--tri-shadow);
}
.tri-phone .tri-top { display: flex; align-items: center; gap: var(--space-4); }
.tri-phone .tri-logo { width: var(--tp-logo-w); height: var(--tp-logo-h); }
/* Initiales sur la tuile beige, lettres --text en 17 px 800 (planche TrierOffresV2 du 01.12 ; décision de Kevin du
   4.12). Un vrai logo reste sans cadre ni fond (score sobre, point 4). */
.tri-phone .tri-logo:not(.image) { --tri-initials: 17px; border: 0; background: var(--logo-tile-bg); color: var(--text); font-size: var(--tri-initials); font-weight: var(--weight-heavy); }
.tri-phone .tri-logo.image { background: none; border: 0; }
.tri-phone .tri-names { flex: 1; min-width: 0; }
.tri-phone .tri-title { -webkit-line-clamp: 2; font-size: var(--tp-21); line-height: var(--tp-27); font-weight: var(--weight-heavy); }
.tri-phone .tri-sub { margin-top: var(--space-1); font-size: var(--t-15); line-height: var(--t-20); }
.tri-rule { width: 100%; height: 1px; margin: var(--space-4) 0; border: 0; background: var(--tri-hr); }
.tri-phone .tri-score { --tile: var(--tp-tile); gap: var(--space-4); }
.tri-word-box { margin: 0; }
.tri-phone .tri-word { display: block; font-size: var(--t-18); line-height: var(--space-6); }
.tri-why { display: block; margin-top: var(--space-1); font-size: var(--t-14); color: var(--text-secondary); }
.tri-phone .tri-tags { margin-top: var(--space-4); }
.tri-phone .tri-tags li { min-height: var(--tp-tag-h); padding: 0 var(--space-3); border-radius: var(--tp-tag-r); font-size: var(--t-14); }
.tri-phone .tri-quote p { font-size: var(--t-16); line-height: var(--tp-27lh); display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
.tri-phone .tri-quote mark { border-radius: var(--tp-mark-r); }
.tri-phone .tri-points { gap: var(--space-4); }
.tri-phone .tri-points li { align-items: center; font-size: var(--t-16); line-height: var(--t-22); }
/* Une raison sur une ligne (Kevin 14.12) : 40 caractères au plus ; « … » si l'écran est encore trop étroit. */
.tri-phone .tri-point-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
/* Le signet de « Garder » est plein, comme sur la planche. */
.tri-slider :deep(.icon-bookmark path) { fill: currentColor; }
.tri-phone .tri-dot { width: var(--tp-pt); height: var(--tp-pt); font-size: var(--t-14); }
.tri-phone .tri-dot.ok { background: var(--tri-pt-ok); color: var(--tri-pt-ok-ink); }
/* « Voir l'offre complète » en bas de la carte : un vide extensible le pousse (pas de marge auto, hors grille de 4). */
.tri-phone .tri-offer::after { content: ""; flex: 1 0 0; }
.tri-full { order: 1; display: flex; align-items: center; justify-content: center; gap: var(--space-1); min-height: var(--target-min); padding-top: var(--space-3); font-size: var(--t-15); font-weight: var(--weight-bold); color: var(--primary-text); text-decoration: none; }
.tri-full :deep(svg) { width: var(--space-4); height: var(--space-4); }
/* La barre du bas : collée en bas de l'écran, 16 px 20 px, 28 px dessous. */
.tri-phone .tri-foot { position: sticky; bottom: 0; z-index: 4; margin-top: auto; padding: var(--space-4) var(--space-5) calc(var(--tp-28) + env(safe-area-inset-bottom)); background: var(--bg); }
.tri-slider { position: relative; user-select: none; height: var(--tp-bar); border-radius: var(--radius-pill); background: var(--surface); box-shadow: inset 0 0 0 var(--tp-line) var(--tri-edge); overflow: hidden; touch-action: none; }
.tri-slider button { position: absolute; top: 0; bottom: 0; width: 50%; display: flex; align-items: center; gap: var(--space-2); min-height: 0; padding: 0 var(--space-6); border: 0; border-radius: 0; background: transparent; box-shadow: none; font-size: var(--t-16); font-weight: var(--weight-bold); }
.tri-slider .tri-dismiss { left: 0; color: var(--tri-tag-text); }
.tri-slider .tri-keep { right: 0; justify-content: flex-end; color: var(--primary-text); }
.tri-slider button :deep(svg) { width: var(--t-20); height: var(--t-20); }
.tri-slider.is-dismiss .tri-keep, .tri-slider.is-keep .tri-dismiss { color: var(--tri-slide-off); }
/* Armé, le bouton du côté choisi passe sous la bande (planches TrierOffresCurseur*) : il reste dans le groupe. */
.tri-slider.is-dismiss .tri-dismiss, .tri-slider.is-keep .tri-keep { opacity: 0; }
/* Le rond : au milieu, il suit le doigt (--dx) ; armé, il passe en blanc avec l'icône du choix. */
.tri-knob {
  position: absolute; z-index: 2; top: var(--tp-knob-in); left: calc(50% - var(--tp-knob) / 2 + var(--dx, 0px)); display: grid; place-items: center;
  width: var(--tp-knob); height: var(--tp-knob); border-radius: 50%; background: var(--action); color: var(--on-action); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  cursor: grab; touch-action: none; transition: left 0.2s var(--ease-out);
}
.tri-knob :deep(svg) { width: var(--space-6); height: var(--space-6); }
.tri-slider.is-dragging .tri-knob { cursor: grabbing; transition: none; }
.tri-slider.is-dismiss .tri-knob { background: var(--tri-slide-ink); color: var(--tri-slide-dismiss); }
.tri-slider.is-keep .tri-knob { background: var(--tri-slide-ink); color: var(--action); }
/* « Lâche pour … » : la bande pleine, du bord opposé jusque sous le rond. */
.tri-fill { position: absolute; z-index: 1; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; box-sizing: border-box; border-radius: var(--radius-pill); color: var(--tri-slide-ink); font-size: var(--t-16); font-weight: var(--weight-heavy); }
.tri-slider.is-dismiss .tri-fill { right: 0; width: calc(50% + var(--space-8) - var(--dx)); padding-left: calc(var(--tp-knob) - var(--tp-knob-in)); background: var(--tri-slide-dismiss); }
.tri-slider.is-keep .tri-fill { left: 0; width: calc(50% + var(--space-8) + var(--dx)); padding-right: calc(var(--tp-knob) - var(--tp-knob-in)); background: var(--action); }
@media (prefers-reduced-motion: reduce) { .tri-knob { transition: none; } }
.tri-phone .tri-toast { position: absolute; left: var(--space-5); right: var(--space-5); bottom: calc(100% + var(--space-4)); }

/* La carte qui part : 250 ms au plus (§1). */
.tri-fly-leave-active { position: absolute; inset: 0 0 auto; z-index: 2; transition: transform 0.25s ease-in, opacity 0.25s ease-in; transform-origin: 50% 100%; }
.tri-fly-leave-to { transform: translateX(300px) rotate(9deg); opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .tri-fly-leave-active { transition: opacity 0.12s linear; }
  .tri-fly-leave-to { transform: none; opacity: 0; }
}

/* Ordinateur (§12) : l'éventail (OfferFan), le titre manuscrit, les boutons, puis le compteur. Écarts de la
   planche ramenés à la grille : 26 px au-dessus de l'éventail (24), 30 px au-dessus du titre (32), 22 px au-dessus
   des boutons (24). Le groupe reçoit le focus après chaque choix sans être une commande : pas de contour. */
.tri:not(.tri-phone) { align-items: center; padding: var(--space-3) 0 var(--space-12); text-align: center; }
.tri:not(.tri-phone) .tri-stage { align-self: stretch; margin-top: var(--space-6); outline: 0; }
.tri:not(.tri-phone) .tri-catch { margin-top: var(--space-8); }
.tri:not(.tri-phone) .tri-hand { font-size: var(--t-60); }
.tri:not(.tri-phone) .tri-foot { display: flex; flex-direction: column; gap: var(--space-4); width: var(--t-actions); margin-top: var(--space-6); }
.tri:not(.tri-phone) .tri-actions { order: 1; }
.tri:not(.tri-phone) .tri-counter { order: 2; }
/* Le message « Annuler » : fixé en bas de la fenêtre, à 12 px du bord (planche), 440 px de large. La page garde sous
   le compteur la place du message et de ses deux écarts, pour qu'il ne recouvre jamais rien en bas de page. */
.tri:not(.tri-phone) .tri-toast {
  position: fixed; left: 50%; bottom: var(--space-3); z-index: 4; box-sizing: border-box; width: min(var(--t-actions), calc(100vw - var(--space-8)));
  min-height: var(--t-toast-wide); padding-left: var(--space-5); transform: translateX(-50%);
}
.tri:not(.tri-phone) { padding-bottom: calc(var(--t-toast-wide) + var(--space-6)); }
</style>

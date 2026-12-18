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
// La carte à glisser (planches TrierOffresV3, Kevin 17.12, docs/maquette/2026-12-17/trier-telephone) : la carte suit le
// doigt et s’incline (10° au plus, et 16° en 3D) ; une vague grandit du bord, pleine au seuil (35 % de la largeur de
// l’écran). Lâchée après le seuil, ou d’un geste rapide, la carte sort du même côté et l’offre est triée comme avec le
// bouton (« Annuler » reste) ; lâchée avant, elle revient. Les boutons restent : aucun geste n’est nécessaire.
const SWIPE_AT = 0.35;
// Un geste rapide : 0,6 px par milliseconde au lâcher, dans le sens du glissé, sur 24 px au moins.
const SWIPE_FAST = 0.6;
const SWIPE_MIN = 24;
const swipe = ref({ active: false, start: 0, dx: 0, at: 0, speed: 0, width: 0 });
const swipeProgress = computed(() => {
  const { dx, width } = swipe.value;
  return width ? Math.max(-1, Math.min(1, dx / (width * SWIPE_AT))) : 0;
});
// Le côté de la carte qui part, posé sur le paquet : la carte qui sort le lit.
const flyTo = ref<"dismiss" | "keep">("keep");
function choose(choice: "dismiss" | "keep"): void {
  flyTo.value = choice;
  nudge.value = false;
  decide(choice);
}
function swipeStart(event: PointerEvent): void {
  if (event.button > 0 || (event.target as HTMLElement).closest("a, button")) return;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  swipe.value = { active: true, start: event.clientX, dx: 0, at: event.timeStamp, speed: 0, width: window.innerWidth };
  nudge.value = false;
}
function swipeMove(event: PointerEvent): void {
  const now = swipe.value;
  if (!now.active) return;
  const dx = event.clientX - now.start;
  const dt = event.timeStamp - now.at;
  swipe.value = { ...now, dx, at: event.timeStamp, speed: dt > 0 ? (dx - now.dx) / dt : now.speed };
}
function swipeEnd(): void {
  const { active, dx, speed, width } = swipe.value;
  swipe.value = { active: false, start: 0, dx: 0, at: 0, speed: 0, width: 0 };
  if (!active) return;
  const far = Math.abs(dx) >= width * SWIPE_AT;
  const fast = Math.abs(dx) >= SWIPE_MIN && Math.abs(speed) >= SWIPE_FAST && Math.sign(speed) === Math.sign(dx);
  if (far || fast) choose(dx < 0 ? "dismiss" : "keep");
}
function swipeCancel(): void {
  swipe.value = { active: false, start: 0, dx: 0, at: 0, speed: 0, width: 0 };
}

// L’invitation au geste, à la première ouverture du jour : la carte se balance une fois, deux chevrons sur ses côtés.
// Ils partent au premier geste ou au premier choix.
const NUDGE_KEY = "jobbot-tri-geste";
const nudge = ref(false);
function nudgeOnce(): void {
  const today = new Date().toISOString().slice(0, 10);
  if (localStorage.getItem(NUDGE_KEY) === today) return;
  localStorage.setItem(NUDGE_KEY, today);
  nudge.value = true;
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

useArrowKeys({ left: () => choose("dismiss"), right: () => choose("keep") });

// Quitter la page (« Préparer », « Retour à l’accueil ») envoie d'abord le dernier choix.
// (Une garde du routeur posée ici, pas `onBeforeRouteLeave` : son import détachait un morceau du routeur et ajoutait
// 0,4 Ko au premier écran.)
const leaving = useRouter().beforeEach(async () => {
  await flush();
});
onBeforeUnmount(leaving);

onMounted(() => {
  if (phone.value) nudgeOnce();
  void load();
});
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
      <span
        v-if="phone && loaded && current"
        class="tri-pos"
        data-test="triage-position"
      >{{ index + 1 }} sur {{ total }}</span>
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
      <!-- Téléphone (planches TrierOffresV3 du 17.12, Kevin 17.12) : le paquet de cartes sur le fond plein, deux cartes
           tournées derrière ; la carte : entreprise et note, titre, étiquettes, « Pour toi » et ses raisons, la citation,
           « Voir l’offre complète ». Les vagues annoncent l’action pendant le glissé. -->
      <template v-if="phone">
        <span
          class="tri-wave tri-wave-dismiss"
          :style="{ '--wave': Math.max(0, -swipeProgress) }"
          aria-hidden="true"
          data-test="triage-wave-dismiss"
        ><span><AppIcon name="close" />Écarter</span></span>
        <span
          class="tri-wave tri-wave-keep"
          :style="{ '--wave': Math.max(0, swipeProgress) }"
          aria-hidden="true"
          data-test="triage-wave-keep"
        ><span>Garder<AppIcon name="bookmark" /></span></span>
        <div class="tri-stage">
          <div
            :class="['tri-deck', `fly-${flyTo}`, { 'is-dragging': swipe.active }]"
          >
            <span
              v-if="index + 2 < total"
              class="tri-behind tri-behind-far"
              aria-hidden="true"
            />
            <span
              v-if="index + 1 < total"
              class="tri-behind tri-behind-near"
              aria-hidden="true"
            />
            <Transition
              name="tri-fly"
              type="transition"
            >
              <section
                :key="current.id"
                :class="['tri-offer', { 'is-nudging': nudge && index === 0 }]"
                :aria-label="`Offre ${index + 1} sur ${total}`"
                :style="{ '--sx': `${swipe.dx}px`, '--sp': swipeProgress }"
                data-test="triage-offer"
                @pointerdown="swipeStart"
                @pointermove="swipeMove"
                @pointerup="swipeEnd"
                @pointercancel="swipeCancel"
              >
                <div class="tri-top">
                  <CompanyLogo
                    :offer="current"
                    pair
                    class="tri-logo"
                  />
                  <p class="tri-sub">
                    {{ companyPlace(current.company || "Entreprise non indiquée", current.location, true) }}
                  </p>
                  <span
                    class="tri-note"
                    :role="word ? 'img' : undefined"
                    :aria-label="word ? `Note : ${Math.round(current.score ?? 0)} sur 100, ${wordLong.toLowerCase()}` : undefined"
                    data-test="triage-note"
                  >
                    <ScoreTile
                      :score="current.score ?? null"
                      :stale="current.score_stale"
                      :aria-hidden="word ? 'true' : undefined"
                    />
                  </span>
                </div>
                <h2
                  ref="title"
                  class="tri-title"
                  tabindex="-1"
                  data-test="triage-title"
                >
                  {{ current.title }}
                </h2>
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
                <div
                  v-if="points.length"
                  class="tri-for-you"
                >
                  <b class="tri-for-you-title">Pour toi</b>
                  <ul
                    class="tri-points"
                    data-test="triage-points"
                  >
                    <li
                      v-for="point in points"
                      :key="point.text"
                    >
                      <AppIcon
                        v-if="point.ok"
                        name="tick"
                        class="tri-ok"
                      />
                      <span
                        v-else
                        class="tri-ask"
                        aria-hidden="true"
                      >?</span>
                      <span class="tri-point-text"><span class="visually-hidden">{{ point.ok ? "Retrouvé : " : "À vérifier : " }}{{ point.text }}</span><span aria-hidden="true">{{ oneLine(point.text) }}</span></span>
                    </li>
                  </ul>
                </div>
                <blockquote
                  v-if="excerpt"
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
                </blockquote>
                <RouterLink
                  :to="{ path: '/candidatures/offres', query: { offre: current.id } }"
                  class="tri-full"
                  data-test="triage-full"
                >
                  Voir l’offre complète<AppIcon name="chevron" />
                </RouterLink>
              </section>
            </Transition>
            <template v-if="nudge && index === 0">
              <AppIcon
                name="chevron"
                class="tri-hint tri-hint-left"
                data-test="triage-hint"
              />
              <AppIcon
                name="chevron"
                class="tri-hint tri-hint-right"
                data-test="triage-hint"
              />
            </template>
          </div>
        </div>
      </template>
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
      <!-- Téléphone (planches TrierOffresV3, Kevin 17.12) : « Écarter » en contour et « Garder » plein avec le signet,
           toujours là, l’équivalent du geste (WCAG 2.5.7). Ordinateur : les deux boutons, puis le compteur. -->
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
          :class="['tri-actions', { 'tri-actions-phone': phone }]"
          :role="phone ? 'group' : undefined"
          :aria-label="phone ? 'Trier cette offre' : undefined"
        >
          <button
            type="button"
            class="tri-dismiss"
            aria-keyshortcuts="ArrowLeft"
            :title="`Écarter (${KEY_LEFT})`"
            data-test="triage-dismiss"
            @click="choose('dismiss')"
          >
            <AppIcon
              v-if="!phone"
              name="close"
            />Écarter
          </button>
          <button
            type="button"
            :class="['tri-keep', { primary: !phone }]"
            aria-keyshortcuts="ArrowRight"
            :title="`Garder (${KEY_RIGHT})`"
            data-test="triage-keep"
            @click="choose('keep')"
          >
            <AppIcon name="bookmark" />Garder
          </button>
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

/* Téléphone (planches TrierOffresV3 du 17.12, Kevin 17.12) : le fond plein, l'en-tête et le titre manuscrit en blanc,
   le paquet de cartes (la carte à 44 px des bords, 440 px de haut, deux cartes tournées de -3° et +5° derrière), les
   vagues entre le titre et les boutons, les deux boutons en bas. Si l'écran est trop court, la page défile. */
.tri-phone {
  --tp-12: 12px; --tp-13: 0.8125rem; --tp-14: 0.875rem; --tp-15: 0.9375rem; --tp-16: 1rem; --tp-20: 20px; --tp-22: 1.375rem; --tp-28: 28px;
  --tp-34: 2.125rem; --tp-card-x: 44px; --tp-card-h: 440px; --tp-card-r: 24px; --tp-card-top: 60px; --tp-tile: 32px; --tp-tile-r: 8px;
  --tp-score: 48px; --tp-chip-r: 8px; --tp-mark-r: 4px; --tp-btn: 56px; --tp-line: 2px; --tp-quote-line: 3px; --tp-wave-top: 148px;
  --tp-wave-bottom: 104px; --tp-hint: 28px; --tp-hint-x: -36px; --tp-tilt: 10deg; --tp-turn: -16deg; --tp-out: 150vw; --tp-out-tilt: 14deg;
  position: relative; min-height: 100dvh; overflow-x: clip; background: var(--trier-bg); color: var(--tri-on-bg);
}
.tri-phone .tri-head { position: relative; z-index: 1; gap: var(--space-2); min-height: calc(var(--t-head) + var(--tp-12)); padding: var(--tp-12) var(--space-5) 0 var(--space-2); }
.tri-phone .tri-head h1 { flex: 1; line-height: var(--space-6); }
.tri-phone .tri-back { margin-left: 0; color: inherit; }
.tri-pos { font-size: var(--tp-15); font-weight: var(--weight-bold); }
.tri-phone .tri-catch { position: relative; z-index: 1; padding: var(--space-2) var(--space-6) 0; }
.tri-phone .tri-hand { font-size: var(--tp-34); line-height: var(--space-10); color: inherit; transform: none; }
.tri-phone .tri-stage { z-index: 1; flex: 1; padding: var(--tp-card-top) var(--tp-card-x) var(--space-8); }
.tri-deck { position: relative; perspective: 900px; }
/* Les vagues : un cercle qui grandit du bord, plein au seuil (--wave de 0 à 1) ; il se retire en 200 ms. */
.tri-wave {
  position: absolute; left: 0; right: 0; top: var(--tp-wave-top); bottom: var(--tp-wave-bottom); display: flex; align-items: flex-end;
  transition: clip-path 0.2s var(--ease-standard), opacity 0.2s var(--ease-standard); pointer-events: none;
}
.tri-wave > span { display: flex; align-items: center; gap: var(--space-2); font-size: var(--t-28); line-height: var(--space-8); font-weight: var(--weight-heavy); }
.tri-wave :deep(svg) { width: var(--tp-28); height: var(--tp-28); }
.tri-wave-dismiss { padding: 0 0 var(--space-5) var(--space-6); background: var(--swipe-discard); color: var(--swipe-discard-text); clip-path: circle(calc(var(--wave, 0) * 78%) at -10% 50%); }
.tri-wave-keep { justify-content: flex-end; padding: 0 var(--space-6) var(--space-5) 0; background: var(--swipe-keep); color: var(--swipe-keep-text); clip-path: circle(calc(var(--wave, 0) * 78%) at 110% 50%); }
.tri-wave-keep :deep(svg path) { fill: currentColor; }
.tri-phone:has(.is-dragging) .tri-wave { transition: none; }
.tri-behind { position: absolute; inset: 0; border-radius: var(--tp-card-r); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15); }
.tri-behind-near { background: var(--tri-behind-near); transform: rotate(-3deg) translate(-4px, 2px); }
.tri-behind-far { background: var(--tri-behind-far); transform: rotate(5deg) translate(6px, 4px); }
/* La carte suit le doigt (--sx) et s'incline avec la distance (--sp, de -1 à 1). */
.tri-phone .tri-offer {
  position: relative; z-index: 2; display: flex; flex-direction: column; box-sizing: border-box; min-height: var(--tp-card-h); padding: var(--space-5);
  border-radius: var(--tp-card-r); background: var(--tri-card); color: var(--tri-card-text); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
  transform: translateX(var(--sx, 0px)) rotate(calc(var(--sp, 0) * var(--tp-tilt))) rotateY(calc(var(--sp, 0) * var(--tp-turn)));
  transition: transform 0.2s var(--ease-standard); touch-action: pan-y; user-select: none; cursor: grab;
}
.tri-deck.is-dragging .tri-offer { transition: none; cursor: grabbing; }
.tri-offer.is-nudging { animation: tri-nudge 1.6s var(--ease-standard) 0.8s 1 both; }
@keyframes tri-nudge {
  0%, 40%, 80%, 100% { translate: 0; rotate: 0deg; }
  20% { translate: -14px; rotate: -2deg; }
  60% { translate: 14px; rotate: 2deg; }
}
.tri-hint { position: absolute; z-index: 1; top: calc(50% - var(--tp-hint) / 2); width: var(--tp-hint); height: var(--tp-hint); color: var(--tri-on-bg); opacity: 0.7; stroke-width: 2.6; }
.tri-hint-left { left: var(--tp-hint-x); transform: scaleX(-1); }
.tri-hint-right { right: var(--tp-hint-x); }
.tri-phone .tri-top { display: flex; align-items: center; gap: var(--space-3); }
/* Les initiales sur la tuile de 32 px (--logo-tile-compact) ; un vrai logo reste sans cadre ni fond. */
.tri-phone .tri-logo { flex: none; width: var(--tp-tile); height: var(--tp-tile); border: 0; border-radius: var(--tp-tile-r); background: var(--tri-tile); color: var(--tri-tile-text); font-size: var(--tp-13); font-weight: var(--weight-bold); }
.tri-phone .tri-logo.image { background: none; }
.tri-phone .tri-sub { display: block; margin: 0; flex: 1; min-width: 0; font-size: var(--tp-14); line-height: var(--space-5); color: var(--tri-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tri-note { flex: none; --tile: var(--tp-score); }
.tri-phone .tri-title { margin: var(--space-2) 0 0; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; outline-offset: var(--t-2); font-size: var(--tp-22); line-height: var(--tp-28); font-weight: var(--weight-heavy); -webkit-line-clamp: 2; }
.tri-tags { display: flex; flex-wrap: wrap; gap: var(--space-2); margin: var(--space-3) 0 0; padding: 0; list-style: none; }
.tri-tags li { padding: var(--space-1) var(--space-2); border-radius: var(--tp-chip-r); background: var(--tri-chip); color: var(--tri-chip-text); font-size: var(--tp-13); line-height: var(--space-4); font-weight: var(--weight-semibold); white-space: nowrap; }
.tri-for-you { margin-top: var(--space-5); }
.tri-for-you-title { display: block; font-size: var(--tp-13); line-height: var(--space-4); font-weight: var(--weight-bold); color: var(--tri-muted); }
.tri-points { display: flex; flex-direction: column; gap: var(--space-2); margin: var(--space-2) 0 0; padding: 0; list-style: none; font-size: var(--tp-15); line-height: var(--space-5); }
.tri-points li { display: flex; align-items: center; gap: var(--space-3); min-height: var(--space-6); }
.tri-ok { flex: none; width: var(--tp-20); height: var(--tp-20); color: var(--tri-yes); stroke-width: 2.6; }
.tri-ask { flex: none; display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: var(--tp-20); height: var(--tp-20); border: var(--tp-line) solid; border-radius: 50%; color: var(--tri-maybe); font-size: var(--tp-13); font-weight: var(--weight-heavy); }
/* Une raison sur une ligne (Kevin 14.12) : 32 caractères au plus ; « … » en dernier recours à 320 px. */
.tri-point-text { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
/* La citation : trait de 3 px, 3 lignes au plus ; un surlignage ne se coupe jamais en fin de ligne. */
.tri-quote { margin: var(--space-5) 0 0; padding-left: var(--space-3); border-left: var(--tp-quote-line) solid var(--tri-quote-line); }
.tri-quote p:first-child { margin: 0; font-size: var(--tp-15); line-height: var(--tp-22); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.tri-quote mark { padding: 0 var(--space-1); border-radius: var(--tp-mark-r); background: var(--tri-highlight); color: inherit; white-space: nowrap; }
.tri-full { display: inline-flex; align-self: flex-start; align-items: center; gap: var(--space-1); min-height: var(--target-min); margin-top: auto; color: var(--tri-link); font-size: var(--tp-15); font-weight: var(--weight-bold); text-decoration: none; }
.tri-full :deep(svg) { width: var(--t-18); height: var(--t-18); }
/* Les boutons en bas : 24 px des bords, 28 px dessous ; « Écarter » en contour, « Garder » plein avec le signet. */
.tri-phone .tri-foot { position: sticky; bottom: 0; z-index: 2; padding: 0 var(--space-6) calc(var(--tp-28) + env(safe-area-inset-bottom)); }
.tri-actions-phone button { min-height: var(--tp-btn); font-size: var(--tp-16); }
.tri-actions-phone .tri-dismiss { border: var(--tp-line) solid var(--tri-on-bg); background: transparent; color: var(--tri-on-bg); }
.tri-actions-phone .tri-keep { background: var(--tri-keep-bg); color: var(--tri-keep-text); }
.tri-actions-phone :deep(svg) { width: var(--t-18); height: var(--t-18); }
.tri-actions-phone :deep(.icon-bookmark path) { fill: currentColor; }
.tri-phone .tri-toast { position: absolute; left: var(--space-5); right: var(--space-5); bottom: calc(100% + var(--space-4)); }

/* La carte qui part sort du côté choisi, la suivante avance du paquet (300 ms). */
.tri-fly-leave-active { position: absolute; inset: 0 0 auto; z-index: 3; transition: transform 0.3s var(--ease-standard); animation: none; }
.tri-deck.fly-dismiss .tri-offer.tri-fly-leave-to { transform: translateX(calc(-1 * var(--tp-out))) rotate(calc(-1 * var(--tp-out-tilt))); }
.tri-deck.fly-keep .tri-offer.tri-fly-leave-to { transform: translateX(var(--tp-out)) rotate(var(--tp-out-tilt)); }
.tri-fly-enter-active { transition: transform 0.3s var(--ease-standard); }
.tri-phone .tri-offer.tri-fly-enter-from { transform: rotate(-3deg) translate(-4px, 2px); }
/* Mouvement réduit : ni balancement ni inclinaison, la vague en fondu, la carte s'efface. Lâchée sous le seuil, la
   carte reprend sa place d'un coup, sans glisser ; la vague s'efface en 150 ms (règle du 19.11, audit du 18.12). */
@media (prefers-reduced-motion: reduce) {
  .tri-phone .tri-offer { transform: translateX(var(--sx, 0px)); transition: none; }
  .tri-wave { transition: opacity var(--motion-exit); }
  .tri-offer.is-nudging { animation: none; }
  .tri-wave-dismiss, .tri-wave-keep { clip-path: none; opacity: var(--wave, 0); }
  .tri-fly-leave-active { transition: opacity var(--motion-exit); }
  .tri-deck.fly-dismiss .tri-offer.tri-fly-leave-to, .tri-deck.fly-keep .tri-offer.tri-fly-leave-to { transform: translateX(var(--sx, 0px)); opacity: 0; }
  .tri-fly-enter-active { transition: none; }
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

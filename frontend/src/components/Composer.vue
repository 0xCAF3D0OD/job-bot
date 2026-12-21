<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";

import AppIcon from "./AppIcon.vue";
import { useDismissLayer } from "../composables/useDismissLayer";
import { acceptDictation, dictationAccepted, DICTATION_ALLOWED, type ComposerAttachment, type ComposerItem } from "../composer";

// La zone de saisie unique (maquette du 8 novembre, docs/143, D25) : pour tout message libre envoyé tel quel
// (Assistant, retouche de la lettre, ajout d'une offre, texte d'une annonce). Une ligne : une pilule avec +, le
// champ, le micro et Envoyer. Plusieurs lignes : le texte en haut, + et Envoyer sur la barre du bas. Entrée envoie,
// Maj + Entrée passe à la ligne ; le champ grandit jusqu'à 6 lignes (field-sizing, ou useAutoGrow), puis défile.
// Les champs de formulaire restent des champs de formulaire (FormField).

const props = withDefaults(
  defineProps<{
    modelValue: string;
    placeholder: string;
    rows?: number;
    mic?: boolean;
    sendLabel?: string;
    plusItems?: ComposerItem[];
    plusDirection?: "up" | "down";
    minChars?: number;
    // L’id d’un texte d’aide lié au champ (AjouterOffreTel, §17 du 15 novembre).
    describedby?: string;
    attachments?: ComposerAttachment[];
    // Les fichiers acceptés au glisser-déposer (« application/pdf,image/png ») ; vide : aucun.
    accept?: string;
    busy?: boolean;
    // Un bouton à texte à la place de la flèche seule (« Refaire la note », maquette OffreProvisoire du 10 novembre au
    // soir, PR 25) : il reste visible et `aria-disabled` sous `minChars`. `enough` : la fin du compteur une fois le
    // minimum atteint (« assez pour noter »), en vert. Pendant `busy`, une roue tourne devant le texte (Kevin, 16.11 :
    // on voit que jobA1 traite l'annonce).
    sendText?: string;
    enough?: string;
    // La boîte de l'Assistant (prompt du 10 novembre, PR 19 ; maquettes Assistant et AssistantOrdinateur, comme la
    // zone de saisie de Claude) : le texte en haut, dès une ligne ; + à gauche, micro et Envoyer à droite en dessous.
    // Envoyer reste visible, gris et `aria-disabled` tant qu'il n'y a rien à envoyer.
    stacked?: boolean;
  }>(),
  { rows: 1, mic: false, sendLabel: "Envoyer", plusItems: () => [], plusDirection: "up", minChars: 0, attachments: () => [], accept: "", busy: false, sendText: "", enough: "", stacked: false, describedby: "" },
);
const emit = defineEmits<{
  "update:modelValue": [value: string];
  send: [text: string];
  attach: [item: string | File];
  remove: [id: string];
}>();

const area = ref<HTMLTextAreaElement | null>(null);
const plusButton = ref<HTMLButtonElement | null>(null);
const menuId = useId();
const counterId = useId();
// Le compteur ne parle qu'une fois le texte changé : rien n'est annoncé à l'ouverture de la fiche (contrôle du 20.12, N18).
const counterLive = ref(false);
watch(() => props.modelValue, () => (counterLive.value = true));
const menu = useDismissLayer("composer", undefined, { nested: true });
const dragging = ref(false);
const multi = computed(() => props.rows > 1 && !props.stacked);
const length = computed(() => props.modelValue.trim().length);
const canSend = computed(() => {
  if (props.busy) return false;
  if (props.minChars > 0) return length.value >= props.minChars;
  return length.value > 0 || props.attachments.length > 0;
});
const showMic = computed(() => props.mic && DICTATION_ALLOWED && speech() !== null);

function speech(): (new () => { lang: string; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; start: () => void }) | null {
  const w = globalThis as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as ReturnType<typeof speech>;
}

// Le premier appui demande l'accord (O-4) : la phrase dit où part la voix ; « Annuler » ne dicte rien.
const asking = ref(false);
const listening = ref(false);
// Le focus va sur « Annuler » quand l'encart s'ouvre : Entrée ne lance pas la dictée par mégarde.
const consentCancel = ref<HTMLButtonElement | null>(null);
watch(asking, async (open) => {
  if (!open) return;
  await nextTick();
  consentCancel.value?.focus({ preventScroll: true });
});
function dictate(): void {
  if (!dictationAccepted()) {
    asking.value = true;
    return;
  }
  const Recognition = speech();
  if (!Recognition) return;
  const recognition = new Recognition();
  recognition.lang = "fr-CH";
  recognition.onresult = (event) => {
    const text = Array.from(event.results).map((result) => result[0]?.transcript ?? "").join(" ");
    emit("update:modelValue", `${props.modelValue}${props.modelValue ? " " : ""}${text}`.trim());
  };
  recognition.onend = () => (listening.value = false);
  listening.value = true;
  recognition.start();
}
function acceptAndDictate(): void {
  acceptDictation();
  asking.value = false;
  dictate();
}

// « 3 482 » : les milliers séparés par une espace fine insécable.
const count = computed(() => String(length.value).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202F"));
const short = computed(() => props.minChars > 0 && length.value < props.minChars);

function send(): void {
  if (!canSend.value) return;
  emit("send", props.modelValue.trim());
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
  event.preventDefault();
  send();
}

function pick(item: ComposerItem): void {
  menu.hide(true);
  emit("attach", item.id);
}

async function toggleMenu(): Promise<void> {
  menu.toggle(plusButton.value);
  if (menu.open.value) {
    await nextTick();
    const opened = document.getElementById(menuId);
    opened?.querySelector<HTMLElement>("[role=menuitem]")?.focus({ preventScroll: true });
    // Le menu entier en vue, même dans une feuille qui défile (« Refaire la note », 17.11) : rien de caché.
    opened?.scrollIntoView?.({ block: "nearest" });
  }
}

// Flèches entre les entrées du menu (règles « Panneaux et menus »).
function onMenuKeydown(event: KeyboardEvent): void {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  event.preventDefault();
  const items = [...(document.getElementById(menuId)?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = (at + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
  items[next]?.focus();
}

function accepts(file: File): boolean {
  if (!props.accept) return false;
  return props.accept.split(",").some((type) => {
    const wanted = type.trim();
    return wanted.endsWith("/*") ? file.type.startsWith(wanted.slice(0, -1)) : file.type === wanted;
  });
}
function onDragOver(event: DragEvent): void {
  if (!props.accept || !event.dataTransfer?.types.includes("Files")) return;
  event.preventDefault();
  dragging.value = true;
}
function onDrop(event: DragEvent): void {
  dragging.value = false;
  if (!props.accept) return;
  event.preventDefault();
  for (const file of Array.from(event.dataTransfer?.files ?? [])) if (accepts(file)) emit("attach", file);
}

// Un clic dans la fenêtre hors du menu le ferme (la couche commune est sous les fenêtres modales).
function onDocumentClick(event: MouseEvent): void {
  if (!menu.open.value) return;
  const target = event.target as Node;
  if (document.getElementById(menuId)?.contains(target) || plusButton.value?.contains(target)) return;
  menu.hide(false);
}
onMounted(() => document.addEventListener("click", onDocumentClick, true));
onBeforeUnmount(() => document.removeEventListener("click", onDocumentClick, true));

defineExpose({ focus: () => area.value?.focus() });
</script>

<template>
  <div
    :class="['composer', stacked ? 'composer-stacked' : multi ? 'composer-multi' : 'composer-pill', { 'composer-drag': dragging }]"
    data-test="composer"
    @dragover="onDragOver"
    @dragleave="dragging = false"
    @drop="onDrop"
  >
    <div
      v-if="menu.open.value"
      :id="menuId"
      role="menu"
      :aria-label="plusItems.length ? 'Joindre' : undefined"
      :class="['composer-menu', `composer-menu-${plusDirection}`]"
      data-test="composer-menu"
      @keydown="onMenuKeydown"
    >
      <button
        v-for="item in plusItems"
        :key="item.id"
        type="button"
        role="menuitem"
        class="composer-menu-item"
        :data-test="`composer-item-${item.id}`"
        @click="pick(item)"
      >
        <AppIcon :name="item.icon" />
        <span>
          <span class="composer-menu-label">{{ item.label }}</span>
          <span
            v-if="item.hint"
            class="composer-menu-hint"
          >{{ item.hint }}</span>
        </span>
      </button>
    </div>
    <ul
      v-if="attachments.length"
      class="composer-files"
      aria-label="Pièces jointes"
    >
      <li
        v-for="file in attachments"
        :key="file.id"
        class="composer-file"
      >
        <AppIcon name="file" />
        <span>{{ file.label }}</span>
        <button
          type="button"
          class="composer-file-remove"
          :aria-label="`Retirer ${file.label}`"
          :data-test="`composer-remove-${file.id}`"
          @click="emit('remove', file.id)"
        >
          <AppIcon name="close" />
        </button>
      </li>
    </ul>
    <!-- Accord avant la première dictée (planches AssistantDictee, AssistantDicteeSombre, AssistantOrdinateurDictee du
         2.12, décision de Kevin du 2.12) : un encart doux dans la zone de saisie, jamais une carte dans la carte ; le
         micro et la phrase, puis « Annuler » (contour) et « Dicter » (plein), dans l’ordre de la demande du navigateur
         qui suit (« Bloquer », « Autoriser »). Affiché seulement avant la première dictée. -->
    <div
      v-if="asking"
      class="composer-consent"
      role="group"
      aria-label="Avant la première dictée"
      data-test="composer-mic-consent"
      @keydown.esc="asking = false"
    >
      <p class="composer-consent-text">
        <AppIcon name="mic" />
        <span>La dictée passe par ton navigateur : Chrome envoie ta voix à Google, Safari à Apple, pour l’écrire. jobA1 ne reçoit que le texte.</span>
      </p>
      <div class="composer-consent-actions">
        <button
          ref="consentCancel"
          type="button"
          class="composer-consent-cancel cible"
          data-test="inline-confirm-no"
          @click="asking = false"
        >
          Annuler
        </button>
        <button
          type="button"
          class="composer-consent-ok cible"
          data-test="inline-confirm-yes"
          @click="acceptAndDictate"
        >
          Dicter
        </button>
      </div>
    </div>
    <div class="composer-row">
      <button
        v-if="plusItems.length && !multi && !stacked"
        ref="plusButton"
        type="button"
        class="composer-icon"
        aria-label="Joindre un fichier"
        aria-haspopup="menu"
        :aria-expanded="menu.open.value"
        :aria-controls="menu.open.value ? menuId : undefined"
        data-test="composer-plus"
        @click="toggleMenu"
      >
        <AppIcon name="plus" />
      </button>
      <textarea
        ref="area"
        class="composer-input"
        :rows="rows"
        :value="modelValue"
        :placeholder="placeholder"
        :aria-label="placeholder"
        :aria-describedby="[minChars > 0 ? counterId : '', describedby].filter(Boolean).join(' ') || undefined"
        data-test="composer-input"
        @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onKeydown"
      />
      <template v-if="!multi && !stacked">
        <button
          v-if="showMic"
          type="button"
          class="composer-icon"
          aria-label="Dicter"
          :aria-pressed="listening"
          data-test="composer-mic"
          @click="dictate"
        >
          <AppIcon name="mic" />
        </button>
        <button
          type="button"
          class="composer-send"
          :aria-label="sendLabel"
          :aria-disabled="canSend ? undefined : 'true'"
          data-test="composer-send"
          @click="send"
        >
          <AppIcon name="arrow-up" />
        </button>
      </template>
    </div>
    <div
      v-if="multi"
      class="composer-bar"
    >
      <button
        v-if="plusItems.length"
        ref="plusButton"
        type="button"
        class="composer-icon"
        aria-label="Joindre un fichier"
        aria-haspopup="menu"
        :aria-expanded="menu.open.value"
        :aria-controls="menu.open.value ? menuId : undefined"
        data-test="composer-plus"
        @click="toggleMenu"
      >
        <AppIcon name="plus" />
      </button>
      <span class="composer-spacer" />
      <!-- Des boutons de la page, à gauche de l'envoi (« Coller », « Capture ou PDF » : AjouterOffreTel, §72d). -->
      <slot name="tools" />
      <button
        v-if="sendText"
        type="button"
        class="composer-send composer-send-text"
        :aria-disabled="canSend ? undefined : 'true'"
        :aria-busy="busy ? 'true' : undefined"
        data-test="composer-send"
        @click="send"
      >
        <svg
          v-if="busy"
          class="offer-reading-spinner"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.6"
          stroke-linecap="round"
          aria-hidden="true"
          data-test="composer-busy"
        ><circle
          cx="12"
          cy="12"
          r="9"
          opacity="0.35"
        /><path d="M12 3a9 9 0 0 1 9 9" /></svg>{{ sendText }}
      </button>
      <button
        v-else
        type="button"
        class="composer-send"
        :aria-label="sendLabel"
        :aria-disabled="canSend ? undefined : 'true'"
        data-test="composer-send"
        @click="send"
      >
        <AppIcon name="arrow-up" />
      </button>
    </div>
    <div
      v-if="stacked"
      class="composer-bar composer-stacked-bar"
    >
      <button
        v-if="plusItems.length"
        ref="plusButton"
        type="button"
        class="composer-icon"
        aria-label="Joindre un fichier"
        aria-haspopup="menu"
        :aria-expanded="menu.open.value"
        :aria-controls="menu.open.value ? menuId : undefined"
        data-test="composer-plus"
        @click="toggleMenu"
      >
        <AppIcon name="plus" />
      </button>
      <span class="composer-spacer" />
      <button
        v-if="showMic"
        type="button"
        class="composer-icon"
        aria-label="Dicter"
        :aria-pressed="listening"
        data-test="composer-mic"
        @click="dictate"
      >
        <AppIcon name="mic" />
      </button>
      <button
        type="button"
        class="composer-send composer-send-round"
        :aria-label="sendLabel"
        :aria-disabled="canSend ? undefined : 'true'"
        data-test="composer-send"
        @click="send"
      >
        <span class="composer-send-dot"><AppIcon name="arrow-up" /></span>
      </button>
    </div>
    <p
      v-if="minChars > 0"
      :id="counterId"
      class="composer-counter"
      :class="{ 'composer-counter-ok': !short && enough }"
      :aria-live="counterLive ? 'polite' : 'off'"
      data-test="composer-counter"
    >
      {{ short ? `${count} caractères · il en faut au moins ${minChars}` : `${count} caractères${enough ? ` · ${enough}` : ""}` }}
    </p>
  </div>
</template>

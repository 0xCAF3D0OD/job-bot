<script setup lang="ts">
import FormField from "./FormField.vue";
import { computed, nextTick, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";

import {
  api,
  type Chunk,
  type ChunkIn,
  type ChunkKind,
  type DocumentOut,
  type DocumentText,
} from "../api/client";
import CvStateBlock from "./CvStateBlock.vue";
import SidePanel from "./SidePanel.vue";
import TagInput from "./TagInput.vue";
import { dateInList } from "../lib/dates/dates";
import { plural } from "../lib/format/format";

import AppIcon from "./AppIcon.vue";
import BusyButton from "./BusyButton.vue";
import IconButton from "./IconButton.vue";
import MoreMenu, { type MoreMenuItem } from "./MoreMenu.vue";
import CertificatesSection from "./CertificatesSection.vue";
import { useCvReading } from "../composables/useCvReading";
import AppToast from "./AppToast.vue";
import InlineConfirm from "./InlineConfirm.vue";
import SegmentedControl, { type SegmentOption } from "./SegmentedControl.vue";
import LoadingBlocks from "./LoadingBlocks.vue";
// Les exemples de mots-clés parlent à tous les métiers, pas seulement à l'informatique (test du 10 novembre :
// « infra, linux… » ne disait rien à une employée de commerce).
const KINDS: { value: ChunkKind; label: string; hint: string; tags: string }[] = [
  { value: "experience", label: "Expérience", hint: "Un poste, une mission, avec dates et réalisations.", tags: "vente, accueil, stock…" },
  { value: "competence", label: "Compétence", hint: "Un savoir-faire, un outil, un niveau.", tags: "caisse, Excel, permis B…" },
  { value: "formation", label: "Formation", hint: "Diplôme, certification, cours.", tags: "CFC, brevet, premiers secours…" },
  { value: "preference", label: "Préférence", hint: "Ce que tu recherches : équipe, rythme, télétravail…", tags: "temps partiel, horaires de jour…" },
  { value: "redhibitoire", label: "Rédhibitoire", hint: "Ce que tu refuses.", tags: "travail de nuit…" },
  { value: "ton", label: "Ton", hint: "Comment tes lettres doivent sonner.", tags: "simple, chaleureux…" },
];
const kindLabel = Object.fromEntries(KINDS.map((k) => [k.value, k.label])) as Record<ChunkKind, string>;
// Plus de « bloc » à l'écran (PR 17, point 6) : le nom de ce qu'on regarde, « élément » quand les types sont mêlés.
type Noun = { one: string; many: string; a: string; the: string; none: string };
const NOUNS: Record<ChunkKind | "all", Noun> = {
  experience: { one: "expérience", many: "expériences", a: "une expérience", the: "cette expérience", none: "Aucune expérience" },
  competence: { one: "compétence", many: "compétences", a: "une compétence", the: "cette compétence", none: "Aucune compétence" },
  formation: { one: "formation", many: "formations", a: "une formation", the: "cette formation", none: "Aucune formation" },
  preference: { one: "préférence", many: "préférences", a: "une préférence", the: "cette préférence", none: "Aucune préférence" },
  redhibitoire: { one: "refus", many: "refus", a: "un refus", the: "ce refus", none: "Aucun refus" },
  ton: { one: "consigne de ton", many: "consignes de ton", a: "une consigne de ton", the: "cette consigne", none: "Aucune consigne de ton" },
  all: { one: "élément", many: "éléments", a: "un élément", the: "cet élément", none: "Aucun élément" },
};
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

type ChunkForm = Required<ChunkIn>;
const EMPTY_CHUNK: ChunkForm = {
  kind: "experience",
  title: "",
  content: "",
  tags: [],
  active: true,
  document_id: null,
};

// Profil ordinateur en page unique (PR 9b, décision de Kevin du 10 novembre) : chaque ligne de « Mon parcours » ouvre une
// partie de cette page. `part` : les documents seuls, les blocs seuls, ou tout (téléphone et anciens liens) ;
// `startKind` : le filtre des blocs au départ ; `create` : un nouveau bloc de ce type ; `openChunk` : ce bloc ouvert.
const props = withDefaults(
  defineProps<{ part?: "all" | "documents" | "blocks"; startKind?: ChunkKind | null; create?: ChunkKind | null; openChunk?: number | null }>(),
  { part: "all", startKind: null, create: null, openChunk: null },
);
const showDocuments = computed(() => props.part !== "blocks");
const showBlocks = computed(() => props.part !== "documents");

const documents = ref<DocumentOut[]>([]);
// Les certificats de travail (docs/87) : la section se recharge quand un document change.
const certificatesVersion = ref(0);

async function setCertificate(doc: DocumentOut, certificate: boolean): Promise<void> {
  await api.PUT("/api/documents/{document_id}/kind", {
    params: { path: { document_id: doc.id } },
    body: { kind: certificate ? "certificate" : null },
  });
  openText.value = null;
  await loadDocuments();
  certificatesVersion.value += 1;
}
const chunks = ref<Chunk[]>([]);
// Un seul bouton plein (docs/29 §1.3) : tant qu'il n'y a aucun bloc, « Proposer des blocs » sur
// le premier document lisible ; ensuite, aucun d'office.
const firstReadable = computed(() =>
  chunks.value.length ? null : (documents.value.find((d) => d.text_status === "ok")?.id ?? null),
);
const openText = ref<DocumentText | null>(null);
const openDocument = computed(() => documents.value.find((d) => d.id === openText.value?.id) ?? null);
const textBox = ref<HTMLElement | null>(null);
const filter = ref<ChunkKind | "all">(props.startKind ?? "all");
const editing = ref<{ id: number | null; form: ChunkForm } | null>(null);
const uploading = ref(false);
// « Proposer à partir du CV » lance la même lecture que la carte « Mon CV » (PR 21) : sur le serveur, suivie par la
// cloche, avec les mêmes états sous la ligne du document.
const reading = useCvReading();
const fileInput = ref<HTMLInputElement | null>(null);
function readState(doc: DocumentOut): DocumentOut {
  return reading.documents.value?.find((d) => d.id === doc.id) ?? doc;
}
const message = ref("");

const noun = computed(() => NOUNS[filter.value]);
const formNoun = computed(() => (editing.value ? NOUNS[editing.value.form.kind] : NOUNS.all));
const visibleChunks = computed(() =>
  filter.value === "all" ? chunks.value : chunks.value.filter((c) => c.kind === filter.value),
);

function kindCount(kind: ChunkKind): number {
  return chunks.value.filter((c) => c.kind === kind).length;
}
// Filtres (docs/49 §3) : seulement les types qui ont des blocs (et celui choisi).
const usedKinds = computed(() => KINDS.filter((k) => kindCount(k.value) || filter.value === k.value));
const kindSegments = computed<SegmentOption[]>(() => [
  { value: "all", label: "Tous", count: chunks.value.length, test: "kind-all" },
  ...usedKinds.value.map((k) => ({ value: k.value, label: k.label, count: kindCount(k.value), test: `kind-${k.value}` })),
]);

function sizeText(size: number): string {
  return size < 1024 * 1024 ? `${Math.max(1, Math.round(size / 1024))} Ko` : `${(size / 1024 / 1024).toFixed(1)} Mo`;
}

async function loadDocuments(): Promise<void> {
  const { data } = await api.GET("/api/documents");
  documents.value = data ?? [];
}

async function loadChunks(): Promise<void> {
  const { data } = await api.GET("/api/profile-chunks");
  chunks.value = data ?? [];
}

async function onFile(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  uploading.value = true;
  message.value = "";
  try {
    const { data, error, response } = await api.POST("/api/documents", {
      body: { file: "" },
      bodySerializer: () => {
        const form = new FormData();
        form.append("file", file);
        return form;
      },
    });
    if (data) {
      await loadDocuments();
      await showText(data.id);
      message.value = data.text_status === "ok" ? "" : "Document déposé, mais son texte n’est pas lisible (PDF scanné ?).";
    } else {
      const detail = (error as { detail?: unknown } | undefined)?.detail;
      message.value = typeof detail === "string" ? `Refusé : ${detail}.` : `Refusé (HTTP ${response.status}).`;
    }
  } catch {
    message.value = "API injoignable.";
  } finally {
    uploading.value = false;
  }
}

async function showText(id: number): Promise<void> {
  const { data } = await api.GET("/api/documents/{document_id}/text", {
    params: { path: { document_id: id } },
  });
  openText.value = data ?? null;
}

async function propose(doc: DocumentOut): Promise<void> {
  message.value = "";
  if (!(await reading.read(doc.id))) message.value = "La lecture n’a pas pu partir : vérifie ta connexion et réessaie.";
}

async function onReadChosen(): Promise<void> {
  await Promise.all([loadChunks(), loadDocuments()]);
}

// Suppression d'un document ou d'un élément (paquet « confirmations » du 18.12, planches ParcoursConfirmer) : une
// confirmation à la place de la ligne du document (le panneau se ferme) ou du bouton du formulaire, puis un toast de
// 5 s au passé, sans « Annuler ». Les éléments créés à partir d'un document restent.
const confirmingDoc = ref<number | null>(null);
const confirmingChunk = ref(false);
const removing = ref(false);
const toast = ref("");
function askRemoveDocument(doc: DocumentOut): void {
  if (openText.value?.id === doc.id) openText.value = null;
  confirmingDoc.value = doc.id;
}
async function removeDocument(doc: DocumentOut): Promise<void> {
  if (removing.value) return;
  removing.value = true;
  message.value = "";
  try {
    const { error } = await api.DELETE("/api/documents/{document_id}", { params: { path: { document_id: doc.id } } });
    if (error !== undefined) {
      message.value = "Suppression impossible : réessaie dans un instant.";
      return;
    }
    confirmingDoc.value = null;
    toast.value = `« ${doc.filename} » supprimé`;
    await Promise.all([loadDocuments(), loadChunks()]);
  } catch {
    message.value = "Suppression impossible : réessaie dans un instant.";
  } finally {
    removing.value = false;
  }
}

function newChunk(content = "", documentId: number | null = null, kind: ChunkKind = EMPTY_CHUNK.kind): void {
  editing.value = { id: null, form: { ...EMPTY_CHUNK, kind, content, document_id: documentId } };
}

function chunkFromSelection(): void {
  const selection = window.getSelection();
  const selected = selection?.toString().trim() ?? "";
  const inside = selection?.anchorNode && textBox.value?.contains(selection.anchorNode);
  if (!selected || !inside) {
    message.value = "Sélectionne d’abord un passage dans le texte du document.";
    return;
  }
  message.value = "";
  newChunk(selected, openText.value?.id ?? null);
}

function editChunk(chunk: Chunk): void {
  confirmingChunk.value = false;
  editing.value = {
    id: chunk.id,
    form: {
      kind: chunk.kind,
      title: chunk.title,
      content: chunk.content,
      tags: [...(chunk.tags ?? [])],
      active: chunk.active ?? true,
      document_id: chunk.document_id ?? null,
    },
  };
}

// Fermer le bloc (croix, Échap, clic à côté, après l'enregistrement ; audit du 17.11, N26, WCAG 2.4.3) : ouvert depuis
// le Profil (?bloc=, ?nouveau=), le bouton qui l'a ouvert n'est plus dans la page. Le focus va alors sur la carte du
// bloc, ou sur « Ajouter », jamais sur le corps de la page ; l'adresse perd ?bloc= pour qu'un rechargement ne le
// rouvre pas.
// Sans routeur (composant monté seul, tests) : rien à retirer de l'adresse.
const route = useRoute() as ReturnType<typeof useRoute> | undefined;
const router = useRouter() as ReturnType<typeof useRouter> | undefined;
function closeEditor(): void {
  const id = editing.value?.id ?? null;
  editing.value = null;
  if (route && router && (route.query.bloc !== undefined || route.query.nouveau !== undefined)) {
    const query = { ...route.query };
    delete query.bloc;
    delete query.nouveau;
    void router.replace({ query });
  }
  void nextTick(() => {
    const active = document.activeElement;
    // Le panneau peut encore être là le temps de sa sortie animée : son bouton ne compte pas.
    if (active && active !== document.body && active.isConnected && !active.closest("[data-test=side-panel]")) return;
    const target = (id !== null && document.querySelector<HTMLElement>(`[data-test=open-chunk-${id}]`)) || document.querySelector<HTMLElement>("[data-test=new-chunk]");
    target?.focus();
  });
}

async function saveChunk(): Promise<void> {
  if (!editing.value) return;
  const { id, form } = editing.value;
  const result = id === null
    ? await api.POST("/api/profile-chunks", { body: form })
    : await api.PUT("/api/profile-chunks/{chunk_id}", { params: { path: { chunk_id: id } }, body: form });
  if (result.data) {
    closeEditor();
    await Promise.all([loadChunks(), loadDocuments()]);
  } else {
    message.value = "Refusé : le titre et le contenu sont obligatoires.";
  }
}

async function removeChunk(chunk: Chunk): Promise<void> {
  if (removing.value) return;
  removing.value = true;
  message.value = "";
  try {
    const { error } = await api.DELETE("/api/profile-chunks/{chunk_id}", { params: { path: { chunk_id: chunk.id } } });
    if (error !== undefined) {
      message.value = "Suppression impossible : réessaie dans un instant.";
      return;
    }
    confirmingChunk.value = false;
    editing.value = null;
    toast.value = `« ${chunk.title} » supprimé`;
    await Promise.all([loadChunks(), loadDocuments()]);
  } catch {
    message.value = "Suppression impossible : réessaie dans un instant.";
  } finally {
    removing.value = false;
  }
}

const editedChunk = computed(() => chunks.value.find((c) => c.id === editing.value?.id) ?? null);
function chunkFoot(chunk: Chunk): string {
  const tags = chunk.tags?.length ? plural(chunk.tags.length, "mot-clé", "mots-clés") : "";
  // Ajouté en corrigeant une note (docs/114) : la personne voit d'où il vient.
  const origin = chunk.origin === "correction" ? "ajouté en corrigeant une note" : "";
  return [kindLabel[chunk.kind], tags, origin].filter(Boolean).join(" · ");
}

// Ce qui manque à l'IA pour noter et rédiger (docs/21 §6), affiché en premier.
const ready = ref(false);
const missingProfile = computed(() => {
  if (!ready.value) return "";
  // Sans document, l'encart de dépôt le dit déjà (docs/49 §2).
  if (!documents.value.length) return "";
  if (!chunks.value.some((c) => c.active)) {
    // « Proposer des blocs » n'est à l'écran qu'avec la liste des documents, et sur un document lisible.
    const proposable = showDocuments.value && firstReadable.value !== null;
    const yourself = showBlocks.value ? `« Ajouter ${noun.value.a} »` : "« Ajouter une expérience », dans Expériences";
    return proposable
      ? `Il manque tes expériences : « Proposer à partir du CV », à côté de ton CV, les prépare. Tu peux aussi les écrire toi-même avec ${yourself}.`
      : `Il manque tes expériences : sans elles, les offres ne sont pas notées et les lettres ne peuvent pas être écrites. Ajoute ton dernier poste avec ${yourself}.`;
  }
  return "";
});

// Les certificats se chargent en même temps que le reste, dans une section encore cachée : la page s'affiche d'un coup,
// sans que les certificats arrivent ensuite et poussent le parcours vers le bas (saut mesuré à 0,07 ; lot 4 de l'audit).
let certificatesShown: () => void = () => undefined;
const certificatesLoaded = new Promise<void>((resolve) => (certificatesShown = resolve));

onMounted(() => {
  // Le temps du chargement : des blocs gris à la forme des documents et des blocs (règles §4).
  void Promise.all([loadDocuments(), loadChunks(), reading.load(), showDocuments.value ? certificatesLoaded : null])
    .catch(() => undefined)
    .finally(() => {
      ready.value = true;
      // Ouvert depuis le Profil (« + Ajouter », une compétence touchée) : le formulaire du bloc tout de suite.
      const asked = props.openChunk === null ? null : chunks.value.find((c) => c.id === props.openChunk);
      if (asked) editChunk(asked);
      else if (props.create) newChunk("", null, props.create);
    });
});

// Le document ouvert : « Créer un bloc » visible, le reste dans « ⋯ » (docs/74).
const documentItems = computed<MoreMenuItem[]>(() => {
  const doc = openDocument.value;
  if (!doc) return [];
  const certificate = doc.kind === "certificate";
  return [
    { label: "Ouvrir le fichier", test: "open-document-file", icon: "external", href: `/api/documents/${doc.id}/file` },
    {
      label: certificate ? "Ce n’est pas un certificat de travail" : "C’est un certificat de travail",
      test: "toggle-certificate",
      icon: "file",
      run: () => void setCertificate(doc, !certificate),
    },
    { label: "Supprimer ce document", test: "remove-document", icon: "trash", danger: true, run: () => askRemoveDocument(doc) },
  ];
});
</script>

<template>
  <!-- Pendant le chargement, la page garde la hauteur de l'écran : le pied de page n'apparaît pas au-dessus des blocs
       gris pour redescendre ensuite (saut mesuré à 0,035). -->
  <div :class="['panel', { 'parcours-wait': !ready && showDocuments }]">
    <p
      v-if="missingProfile"
      class="notice"
      data-test="profile-missing"
    >
      {{ missingProfile }}
    </p>
    <p
      v-if="message"
      class="notice"
      role="status"
    >
      {{ message }}
    </p>

    <template v-if="showDocuments">
      <h2 class="section-title first">
        Documents
      </h2>
      <!-- Une seule zone « Chargement… » (règles §4) : la liste, le dépôt et les blocs. -->
      <LoadingBlocks
        v-if="!ready"
        :heights="['4rem', '7rem', '12rem']"
      />
      <!-- Lignes calmes (docs/49 §2) : une action, le texte et « Supprimer » dans le panneau. -->
      <ul
        v-if="ready && documents.length"
        class="calm-list doc-list"
      >
        <li
          v-for="doc in documents"
          :key="doc.id"
          data-test="document"
        >
          <InlineConfirm
            v-if="confirmingDoc === doc.id"
            class="parcours-confirm"
            :message="`Supprimer « ${doc.filename} » ?`"
            detail="jobA1 ne s’en servira plus pour tes lettres."
            :busy="removing"
            @confirm="removeDocument(doc)"
            @cancel="confirmingDoc = null"
          />
          <template v-else>
            <button
              type="button"
              class="calm-row"
              :data-test="`open-document-${doc.id}`"
              @click="showText(doc.id)"
            >
              <strong
                class="file-name"
                :title="doc.filename"
              >{{ doc.filename }}</strong>
              <span class="hint">
                {{ sizeText(doc.size) }} · {{ dateInList(doc.uploaded_at) }} · {{ doc.kind === "certificate" ? "certificat de travail" : plural(doc.chunk_count, "élément repris", "éléments repris") }}<template v-if="doc.text_status !== 'ok'">
                  · <span class="danger">{{ doc.text_status === "empty" ? "aucun texte" : "texte non lisible" }}</span>
                </template>
              </span>
            </button>
            <BusyButton
              v-if="doc.text_status === 'ok' && doc.kind !== 'certificate'"
              :class="[doc.id === firstReadable ? 'primary' : 'secondary', 'small']"
              :busy="readState(doc).read_state === 'reading'"
              busy-label="L’IA lit le document… (≈ 30 s)"
              :data-test="`propose-${doc.id}`"
              @click="propose(doc)"
            >
              <span class="with-icon"><AppIcon name="ai" />Proposer à partir du CV</span>
            </BusyButton>
            <div
              v-if="readState(doc).read_state"
              class="doc-read-state"
            >
              <CvStateBlock
                :doc="readState(doc)"
                @replace="fileInput?.click()"
                @changed="onReadChosen"
              />
            </div>
          </template>
        </li>
      </ul>
      <label
        v-if="ready"
        :class="['drop-zone', { busy: uploading, 'drop-zone-first': !documents.length }]"
        data-test="drop-zone"
      >
        <input
          ref="fileInput"
          type="file"
          accept=".pdf,.docx,.txt,.md"
          data-test="file-input"
          @change="onFile"
        >
        <span class="drop-title with-icon"><AppIcon name="upload" />{{ uploading ? "Envoi…" : documents.length ? "Déposer un document" : "Dépose ton CV" }}</span>
        <span class="detail">
          PDF, DOCX, TXT ou MD · 10 Mo au plus{{ documents.length ? "" : " : l’IA en tire tes premières expériences et compétences." }}
        </span>
      </label>

      <div
        v-show="ready"
        class="certificates-slot"
      >
        <CertificatesSection
          :version="certificatesVersion"
          :documents="documents.length"
          @loaded="certificatesShown()"
        />
      </div>
    </template>

    <SidePanel
      v-if="openText"
      open
      :title="openDocument?.filename ?? 'Document'"
      @close="openText = null"
    >
      <div
        class="calm-panel"
        data-test="document-text"
      >
        <p class="panel-section-links doc-actions">
          <button
            type="button"
            class="link"
            :disabled="openText.text_status !== 'ok'"
            data-test="chunk-from-selection"
            @click="chunkFromSelection"
          >
            <span class="with-icon"><AppIcon name="plus" />Ajouter la sélection au profil</span>
          </button>
          <MoreMenu
            v-if="documentItems.length"
            class="section-more"
            :items="documentItems"
            label="Plus d’actions sur le document"
            test-id="document-more"
          />
        </p>
        <div
          ref="textBox"
          class="doc-text"
        >
          {{ openText.text || "Aucun texte n’a pu être extrait de ce document." }}
        </div>
      </div>
    </SidePanel>

    <LoadingBlocks
      v-if="!ready && !showDocuments"
      :heights="['4rem', '12rem']"
    />
    <template v-if="ready && showBlocks">
      <div class="chunks-head">
        <h2 class="section-title">
          {{ filter === "all" ? "Parcours" : capital(noun.many) }}
        </h2>
        <button
          type="button"
          class="pill"
          data-test="new-chunk"
          @click="newChunk('', null, filter === 'all' ? undefined : filter)"
        >
          <span class="with-icon"><AppIcon name="plus" />Ajouter {{ noun.a }}</span>
        </button>
      </div>
      <!-- Le type de bloc en contrôle segmenté (D4, 2026-11-03), avec le nombre de chaque type. -->
      <SegmentedControl
        v-if="chunks.length"
        :model-value="filter"
        :options="kindSegments"
        label="Types"
        class="kind-tabs"
        @update:model-value="filter = $event as ChunkKind | 'all'"
      />

      <!-- Cartes calmes (docs/49 §3) : 3 lignes, le type en bas, toute la carte ouvre le bloc, avec
         survol ; 3 colonnes au plus, sans crayon (docs/130 §C). -->
      <ul class="chunk-grid">
        <li
          v-for="chunk in visibleChunks"
          :key="chunk.id"
          :class="{ inactive: !chunk.active }"
          data-test="chunk"
        >
          <button
            type="button"
            class="chunk-card"
            :data-test="`open-chunk-${chunk.id}`"
            @click="editChunk(chunk)"
          >
            <span class="job-title">{{ chunk.title }}</span>
            <span class="chunk-content">{{ chunk.content }}</span>
            <span class="chunk-foot">
              <span>{{ chunkFoot(chunk) }}<template v-if="!chunk.active"> · inactif</template></span>
            </span>
          </button>
        </li>
      </ul>
      <p
        v-if="!visibleChunks.length"
        class="muted empty"
      >
        {{ noun.none }} pour l’instant : « Ajouter {{ noun.a }} », ou sélectionne un passage dans un document.
      </p>
    </template>
  </div>


  <!-- Le bloc dans le panneau latéral (docs/49 §3), comme le reste de l'application. -->
  <SidePanel
    v-if="editing"
    open
    :title="editing.id === null ? capital(`Ajouter ${formNoun.a}`) : (editedChunk?.title ?? capital(formNoun.one))"
    @close="closeEditor"
  >
    <form
      class="calm-panel chunk-form"
      data-test="chunk-form"
      @submit.prevent="saveChunk"
    >
      <!-- La description toujours visible, comme les CFF (docs/110). -->
      <FormField
        v-slot="f"
        field-id="chunk-kind"
        label="Type"
        :hint="KINDS.find((k) => k.value === editing?.form.kind)?.hint ?? ''"
      >
        <select
          :id="f.id"
          v-model="editing.form.kind"
          :aria-describedby="f.describedby"
        >
          <option
            v-for="kind in KINDS"
            :key="kind.value"
            :value="kind.value"
          >
            {{ kind.label }}
          </option>
        </select>
      </FormField>
      <FormField
        v-slot="f"
        field-id="chunk-title"
        label="Titre"
      >
        <input
          :id="f.id"
          v-model="editing.form.title"
          type="text"
          maxlength="200"
          required
        >
      </FormField>
      <FormField
        v-slot="f"
        field-id="chunk-content"
        label="Contenu"
      >
        <textarea
          :id="f.id"
          v-model="editing.form.content"
          rows="8"
          required
        />
      </FormField>
      <div class="chunk-tags">
        <span class="muted">Mots-clés</span>
        <TagInput
          id="chunk-tags"
          v-model="editing.form.tags"
          :placeholder="KINDS.find((k) => k.value === editing?.form.kind)?.tags ?? ''"
        />
      </div>
      <label class="check calm-panel-switch">
        <input
          v-model="editing.form.active"
          type="checkbox"
        >
        <span>Utilisé par l’IA</span>
      </label>
      <div class="form-actions">
        <button
          type="submit"
          class="primary"
          data-test="save-chunk"
        >
          Enregistrer
        </button>
      </div>
      <InlineConfirm
        v-if="editedChunk && confirmingChunk"
        class="parcours-confirm"
        :message="`Supprimer « ${editedChunk.title} » ?`"
        detail="jobA1 ne s’en servira plus pour tes lettres."
        :busy="removing"
        @confirm="removeChunk(editedChunk)"
        @cancel="confirmingChunk = false"
      />
      <p
        v-else-if="editedChunk"
        class="calm-panel-foot"
      >
        <IconButton
          icon="trash"
          :label="`Supprimer ${formNoun.the}`"
          danger
          data-test="remove-chunk"
          @click="confirmingChunk = true"
        />
      </p>
    </form>
  </SidePanel>
  <AppToast
    v-if="toast"
    :message="toast"
    @close="toast = ''"
  />
</template>

<style>
/* Le bloc d'état de la lecture passe sous la ligne du document, sur toute la largeur (PR 21). La ligne garde sa
   marge droite et aucun écart sous le bouton : tous les « Proposer à partir du CV » alignés et centrés. */
.doc-list li:has(> .doc-read-state) { flex-wrap: wrap; row-gap: 0; }
.doc-list .doc-read-state { flex-basis: calc(100% + var(--space-4)); margin-right: calc(-1 * var(--space-4)); }
/* Sur un écran tactile, le survol reste collé à la ligne touchée : son nom restait bleu et les deux documents ne se
   ressemblaient plus (N14 de l'audit). Le bleu du survol reste pour la souris. */
.panel.parcours-wait { min-height: 100vh; }
/* La confirmation à la place de la ligne du document : alignée sur le nom des autres lignes (planche ParcoursConfirmer). */
.doc-list .parcours-confirm { flex: 1; padding: var(--space-4) 0 var(--space-4) var(--space-4); }
@media (max-width: 599px) { .doc-list .parcours-confirm { align-self: stretch; padding: var(--space-4) 0 var(--space-1); } }
.certificates-slot { display: contents; }
@media (hover: none) { .doc-list .calm-row:hover strong { color: var(--text); } }
</style>

<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";

import { api, type Contact, type ContactIn, type ContactsPage } from "../api/client";
import { CHANNELS, contactName, isoDay, ROLES, toFollowUp } from "../contactLabels";
import { dateInSentence } from "../lib/dates/dates";
import AppIcon from "./AppIcon.vue";
import BusyButton from "./BusyButton.vue";
import CopyButton from "./CopyButton.vue";
import ChoiceField from "./ChoiceField.vue";
import FormField from "./FormField.vue";
import DateField from "./DateField.vue";
import MoreMenu, { type MoreMenuItem } from "./MoreMenu.vue";
import HoverNote from "./HoverNote.vue";
import AppToast from "./AppToast.vue";
import InlineConfirm from "./InlineConfirm.vue";
import { usePhone } from "../composables/usePhone";
import { usePlan } from "../composables/usePlan";

const { aiNote } = usePlan();

// Contacts dans l'entreprise (docs/31) : recherches LinkedIn déjà remplies, ouvertes dans
// un nouvel onglet, et suivi des prises de contact. Rien n'est lu sur LinkedIn. Affiché dans
// le panneau latéral (docs/32 §2.2) .
// `part` (MODIFICATIONS du 8 novembre au soir, lot 12) : sur ordinateur, le détail d'une candidature envoyée range
// « Trouver quelqu'un » dans la colonne d'appui (`find`), le premier message et les prises de contact dans la colonne
// principale (`follow`). Ailleurs, et sur téléphone, tout reste ensemble (`all`).
const props = withDefaults(
  defineProps<{ offerId?: number | null; applicationId?: number | null; part?: "all" | "find" | "follow" }>(),
  { offerId: null, applicationId: null, part: "all" },
);
const columns = props.part !== "all";
// « L'équipe du poste (DevOps Engineer) » devient « L'équipe du poste » dans la colonne d'appui.
function searchLabel(label: string): string {
  return columns ? label.replace(/\s*\([^)]*\)$/, "") : label;
}
const emit = defineEmits<{ changed: []; count: [count: number] }>();

const page = ref<ContactsPage | null>(null);
const failed = ref(false);
// Ajout ou retrait refusé, ou API injoignable : dit dans le panneau plutôt que rien ne bouge.
const actionError = ref("");
const adding = ref(false);
const busy = ref(false);
const answering = ref<number | null>(null);
const note = ref("");
const draft = reactive({ name: "", role: "recruiter" as Contact["role"], channel: "linkedin_invite" as Contact["channel"], contacted_on: isoDay() });
// Premier message rédigé par l'IA (docs/31 §3) : jamais de nom envoyé.
type MessageChannel = "linkedin_invite" | "linkedin_message" | "email";
const MESSAGE_CHANNELS: Record<MessageChannel, string> = {
  linkedin_invite: "Invitation LinkedIn",
  linkedin_message: "Message LinkedIn",
  email: "E-mail",
};
const writing = ref(false);
const writer = reactive({ role: "recruiter" as Contact["role"], channel: "linkedin_invite" as MessageChannel });
const written = ref("");
const limit = ref<number | null>(null);
const writeError = ref("");

async function write(): Promise<void> {
  if (writing.value) return;
  writing.value = true;
  writeError.value = "";
  try {
    const { data, error } = await api.POST("/api/contacts/message", {
      body: { offer_id: props.offerId, application_id: props.applicationId, ...writer },
    });
    if (!data) {
      const detail = (error as { detail?: unknown } | undefined)?.detail;
      writeError.value = typeof detail === "string" ? `Rédaction impossible : ${detail}.` : "Rédaction impossible.";
      return;
    }
    written.value = data.text;
    limit.value = data.limit ?? null;
    // « J'ai contacté quelqu'un » reprend le rôle et le canal du message.
    draft.role = writer.role;
    draft.channel = writer.channel;
  } finally {
    writing.value = false;
  }
}

// « le 12 octobre » : la date de phrase (dates.ts), avec son « le ».
function day(value: string): string {
  return dateInSentence(`${value}T12:00:00`);
}

async function load(): Promise<void> {
  failed.value = false;
  try {
    const result = props.applicationId
      ? await api.GET("/api/applications/{application_id}/contacts", {
        params: { path: { application_id: props.applicationId } },
      })
      : await api.GET("/api/offers/{offer_id}/contacts", { params: { path: { offer_id: props.offerId ?? 0 } } });
    page.value = result.data ?? null;
    failed.value = !result.data;
    if (result.data) emit("count", result.data.contacts.length);
  } catch {
    // API injoignable (réseau) : même message qu'une réponse en erreur.
    page.value = null;
    failed.value = true;
  }
}

function body(contact: Contact, changes: Partial<ContactIn>): ContactIn {
  const { offer_id, application_id, name, role, channel, contacted_on, answered_on, note: text } = contact;
  return { offer_id, application_id, name, role, channel, contacted_on, answered_on, note: text, ...changes };
}

async function add(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  actionError.value = "";
  try {
    const { data } = await api.POST("/api/contacts", {
      body: {
        offer_id: props.offerId,
        application_id: props.applicationId,
        name: draft.name || null,
        role: draft.role,
        channel: draft.channel,
        contacted_on: draft.contacted_on || isoDay(),
      },
    });
    if (!data) {
      actionError.value = "Enregistrement impossible : réessaie dans un instant.";
      return;
    }
    adding.value = false;
    draft.name = "";
    draft.contacted_on = isoDay();
    await load();
    emit("changed");
  } catch {
    actionError.value = "Enregistrement impossible : réessaie dans un instant.";
  } finally {
    busy.value = false;
  }
}

// « A répondu » visible tant qu'il n'a pas répondu ; le reste dans « ⋯ » (docs/74).
function contactItems(contact: Contact): MoreMenuItem[] {
  return [
    ...(contact.answered_on
      ? [{ label: "Modifier la note", test: "contact-answered", icon: "pencil" as const, run: () => startAnswer(contact) }]
      : []),
    { label: "Retirer", test: "contact-remove", icon: "trash", danger: true, run: () => (confirming.value = contact.id) },
  ];
}

function startAnswer(contact: Contact): void {
  answering.value = contact.id;
  note.value = contact.note ?? "";
}

async function saveAnswer(contact: Contact): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  try {
    await api.PUT("/api/contacts/{contact_id}", {
      params: { path: { contact_id: contact.id } },
      body: body(contact, { answered_on: contact.answered_on ?? isoDay(), note: note.value || null }),
    });
    answering.value = null;
    await load();
    emit("changed");
  } finally {
    busy.value = false;
  }
}

// Retrait d'un contact (paquet « confirmations » du 18.12, planches ContactsConfirmer) : une confirmation à la place
// de la ligne, puis un toast de 5 s au passé, sans « Annuler ».
const confirming = ref<number | null>(null);
const toast = ref("");

function who(contact: Contact): string {
  return contact.name || ROLES[contact.role];
}

async function remove(contact: Contact): Promise<void> {
  if (busy.value) return;
  actionError.value = "";
  busy.value = true;
  try {
    const { error } = await api.DELETE("/api/contacts/{contact_id}", { params: { path: { contact_id: contact.id } } });
    if (error !== undefined) {
      actionError.value = "Retrait impossible : réessaie dans un instant.";
      return;
    }
    confirming.value = null;
    toast.value = `${who(contact)} retiré des contacts`;
    await load();
    emit("changed");
  } catch {
    actionError.value = "Retrait impossible : réessaie dans un instant.";
  } finally {
    busy.value = false;
  }
}

onMounted(() => void load());
// Ordinateur : les choix comme sur la planche CandidaturesOrdinateurAjouter (libellé au-dessus), dans la fiche à une ou
// deux colonnes ; téléphone : le libellé sur le trait, comme les autres champs.
const { phone } = usePhone();
</script>

<template>
  <div
    :class="['contacts-section', { 'contacts-columns': columns }]"
    data-test="contacts"
  >
    <p
      v-if="failed"
      class="notice error"
      role="alert"
      data-test="contacts-error"
    >
      Impossible de charger les contacts.
    </p>
    <template v-else-if="page">
      <section
        v-if="part !== 'follow'"
        class="contacts-block"
      >
        <p
          v-if="columns"
          class="detail-overline"
        >
          Trouver quelqu’un
        </p>
        <h3 v-else>
          Trouver quelqu’un
        </h3>
        <ul :class="columns ? 'detail-links' : 'contacts-searches'">
          <li
            v-for="search in page.searches"
            :key="search.kind"
          >
            <a
              :class="columns ? 'detail-link' : 'link'"
              :href="search.url"
              target="_blank"
              rel="noopener noreferrer"
              data-test="contact-search"
            ><span class="with-icon">{{ searchLabel(search.label) }}<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></span></a>
          </li>
          <li v-if="page.website">
            <a
              :class="columns ? 'detail-link' : 'link'"
              :href="page.website"
              target="_blank"
              rel="noopener noreferrer"
              data-test="contact-website"
            ><span class="with-icon">Site de l’employeur<AppIcon name="external" /><span class="visually-hidden"> (nouvel onglet)</span></span></a>
          </li>
        </ul>
      </section>

      <section
        v-if="part !== 'find'"
        :class="['contacts-block', 'contact-writer', { 'detail-section': columns }]"
        data-test="contact-writer"
      >
        <p
          v-if="columns"
          class="detail-overline"
        >
          Premier message
        </p>
        <h3 v-else>
          Premier message
        </h3>
        <form
          :class="['contact-writer-form', { 'contact-writer-stacked': columns }]"
          @submit.prevent="write"
        >
          <ChoiceField
            v-model="writer.role"
            label="Écrire à"
            :choices="ROLES"
            :stacked="columns || !phone"
            test-id="contact-write-role"
          />
          <ChoiceField
            v-model="writer.channel"
            label="Canal"
            :choices="MESSAGE_CHANNELS"
            :stacked="columns || !phone"
            test-id="contact-write-channel"
          />
          <div class="contact-writer-actions">
            <BusyButton
              type="submit"
              :class="columns ? 'secondary action-2 contact-write-wide' : 'secondary small'"
              :busy="writing"
              busy-label="Rédaction…"
              data-test="contact-write"
            >
              <HoverNote :text="writing ? '' : aiNote('Environ 0,002 $.')">
                <span class="with-icon"><AppIcon :name="columns ? 'pencil' : 'ai'" />{{ written ? "Rédiger à nouveau" : "Rédiger un message" }}</span>
              </HoverNote>
            </BusyButton>
          </div>
        </form>
        <p
          v-if="writeError"
          class="notice error"
          role="alert"
        >
          {{ writeError }}
        </p>
        <template v-if="written">
          <textarea
            v-model="written"
            class="contact-message"
            rows="5"
            aria-label="Message à envoyer"
            data-test="contact-message"
          />
          <p class="contact-message-foot">
            <span
              v-if="limit"
              :class="['hint', { 'over-limit': written.length > limit }]"
              data-test="contact-count"
            >{{ written.length }} / {{ limit }} caractères{{ written.length > limit ? " : trop long pour une invitation" : "" }}</span>
            <CopyButton
              :value="written"
              label="Copier le message"
              test-id="contact-copy"
            />
          </p>
        </template>
      </section>

      <section
        v-if="part !== 'find'"
        :class="['contacts-block', { 'detail-section': columns }]"
      >
        <p
          v-if="columns"
          class="detail-overline"
        >
          Prises de contact
        </p>
        <h3 v-else>
          Prises de contact
        </h3>
        <p
          v-if="actionError"
          class="notice error"
          role="alert"
          data-test="contact-error"
        >
          {{ actionError }}
        </p>
        <ul
          v-if="page.contacts.length"
          class="contacts-list"
        >
          <li
            v-for="contact in page.contacts"
            :key="contact.id"
            data-test="contact"
          >
            <InlineConfirm
              v-if="confirming === contact.id"
              class="contact-confirm"
              :message="`Retirer ${who(contact)} des contacts ?`"
              detail="Ta note sur ce contact part avec lui."
              confirm-label="Retirer"
              :busy="busy"
              @confirm="remove(contact)"
              @cancel="confirming = null"
            />
            <template v-else>
              <span>
                <strong>{{ contact.name || ROLES[contact.role] }}</strong>
                <span class="muted">
                  {{ contact.name ? `${ROLES[contact.role]} · ` : "" }}{{ CHANNELS[contact.channel] }} {{ day(contact.contacted_on) }}
                </span>
              </span>
              <span
                v-if="contact.answered_on"
                class="contact-state answered"
              >A répondu {{ day(contact.answered_on) }}{{ contact.note ? ` : ${contact.note}` : "" }}</span>
              <span
                v-else-if="toFollowUp(contact)"
                class="contact-state due"
                data-test="contact-due"
              >Sans réponse : relancer {{ contactName(contact) }} ?</span>
              <span
                v-else
                class="contact-state muted"
              >En attente de réponse</span>
              <span class="contact-actions">
                <button
                  v-if="!contact.answered_on"
                  type="button"
                  class="link"
                  data-test="contact-answered"
                  @click="startAnswer(contact)"
                >
                  A répondu
                </button>
                <MoreMenu
                  :items="contactItems(contact)"
                  :label="`Plus d’actions sur le contact ${contactName(contact)}`"
                  test-id="contact-more"
                />
              </span>
              <form
                v-if="answering === contact.id"
                class="contact-form"
                @submit.prevent="saveAnswer(contact)"
              >
                <FormField
                  v-slot="{ id, describedby, invalid }"
                  label="Note"
                  optional
                  hint="Ce qui a été dit, la suite."
                >
                  <input
                    :id="id"
                    v-model="note"
                    type="text"
                    maxlength="1000"
                    :aria-describedby="describedby"
                    :aria-invalid="invalid"
                    data-test="contact-note"
                  >
                </FormField>
                <div class="contact-writer-actions">
                  <BusyButton
                    type="submit"
                    class="primary small"
                    :busy="busy"
                    busy-label="Enregistrement…"
                    data-test="contact-save-answer"
                  >
                    Enregistrer la réponse
                  </BusyButton>
                  <button
                    type="button"
                    class="secondary small"
                    @click="answering = null"
                  >
                    Annuler
                  </button>
                </div>
              </form>
            </template>
          </li>
        </ul>

        <p
          v-if="!page.contacts.length && !adding"
          class="muted contacts-empty"
        >
          Aucun contact pour l’instant.
        </p>
        <button
          v-if="!adding"
          type="button"
          :class="columns ? 'link detail-link strong' : 'link'"
          data-test="contact-add"
          @click="adding = true"
        >
          J’ai contacté quelqu’un<AppIcon
            v-if="columns"
            name="chevron"
          />
        </button>
        <form
          v-else
          class="contact-writer-form"
          data-test="contact-form"
          @submit.prevent="add"
        >
          <FormField
            v-slot="{ id, describedby, invalid }"
            label="Nom"
            optional
            :width="20"
          >
            <input
              :id="id"
              v-model="draft.name"
              type="text"
              maxlength="120"
              autocomplete="off"
              :aria-describedby="describedby"
              :aria-invalid="invalid"
              data-test="contact-name"
            >
          </FormField>
          <ChoiceField
            v-model="draft.role"
            label="Rôle"
            :choices="ROLES"
            :stacked="columns || !phone"
            test-id="contact-role"
          />
          <ChoiceField
            v-model="draft.channel"
            label="Canal"
            :choices="CHANNELS"
            :stacked="columns || !phone"
            test-id="contact-channel"
          />
          <DateField
            :model-value="draft.contacted_on"
            label="Date"
            title="Date du contact"
            :min="null"
            :max="isoDay()"
            data-test="contacted-on"
            @update:model-value="draft.contacted_on = $event ?? isoDay()"
          />
          <div class="contact-writer-actions">
            <BusyButton
              type="submit"
              class="primary small"
              :busy="busy"
              busy-label="Enregistrement…"
              data-test="contact-save"
            >
              Enregistrer le contact
            </BusyButton>
            <button
              type="button"
              class="secondary small"
              @click="adding = false"
            >
              Annuler
            </button>
          </div>
        </form>
      </section>
    </template>
    <AppToast
      v-if="toast"
      :message="toast"
      @close="toast = ''"
    />
  </div>
</template>

<style>
/* Sorti de style.css (allègement du 16.11, issue #797) : ces règles ne servent qu'ici, chargées avec ce composant. */
.contacts-list > li > span:first-child { grid-column: 1; grid-row: 1; }
.contacts-list .contact-confirm { grid-column: 1 / -1; padding: var(--space-4) 0; }
/* Détail en deux colonnes (MODIFICATIONS du 8 novembre au soir, lot 12) : sections de 32/36 séparées par un trait,
   « Écrire à » puis « Canal » l’un sous l’autre (20 entre les deux, 8 entre libellé et champ), « Rédiger un message »
   à contour de 48, rond, 24 au-dessus ; « Prises de contact » finit à 8. */
.contacts-columns.contacts-section { --contacts-20: 20px; --contacts-22: 22px; --contacts-48: 48px; display: block; }
.contacts-columns.contacts-section > .contacts-block { display: block; }
.contacts-columns.contacts-section > .contacts-block.detail-section { padding: var(--cols-pad-top) 0 var(--cols-pad-bottom); border-top: 1px solid var(--line-soft); }
.contacts-columns.contacts-section > .contacts-block.detail-section:last-child { padding-bottom: var(--space-2); }
.contacts-columns.contacts-section > .contacts-block:not(.detail-section) { padding: 0; border: 0; }
.contacts-columns .contact-writer-stacked { grid-template-columns: minmax(0, 1fr); gap: var(--contacts-20); --label-gap: var(--space-2); }
.contacts-columns .contact-writer-stacked .form-field-label { font-weight: var(--weight-bold); }
.contacts-columns .contact-write-wide { min-height: var(--contacts-48); margin-top: var(--space-1); padding: 0 var(--contacts-22); border-radius: var(--radius-pill); font-size: var(--font-label); font-weight: var(--weight-bold); }
.contacts-columns .contact-write-wide .icon { width: 18px; height: 18px; }
.contacts-columns .contacts-empty { margin: 0 0 var(--space-3); font-size: var(--font-label); color: var(--text-secondary); }
.contacts-columns .contacts-list { margin-bottom: var(--space-3); }
/* Le message rédigé (audit du 17.11, K11) : une zone de texte, pas une pilule. La règle commune des champs (rayon 999,
   sans marge en hauteur) l’emportait hors d’un formulaire et coupait le texte dans les arrondis. Planche
   CandidaturesOrdinateurAjouter : rayon 12, 16 px en haut et en bas, 14,5 sur les côtés, texte 16/24. */
/* Téléphone (audit du 17.11) : « Écrire à » et « Canal » l’un sous l’autre, comme sur la planche ; côte à côte, « Invitation
   LinkedIn » était coupé dans 84 px à 390 px de large. */
@media (max-width: 820px) {
  .contacts-section .contact-writer-form { grid-template-columns: minmax(0, 1fr); row-gap: var(--space-5); }
}
.contact-writer textarea.contact-message { padding: var(--space-4) var(--ff-pad-x); border-radius: var(--ff-radius); font-size: var(--font-body); line-height: var(--space-6); }
</style>

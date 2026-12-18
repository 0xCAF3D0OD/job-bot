<script setup lang="ts">
import { defineAsyncComponent, ref } from "vue";

// Chargée seulement quand elle s'ouvre (poids des Rendez-vous).
const InlineConfirm = defineAsyncComponent(() => import("./InlineConfirm.vue"));

// « Supprimer » une question d'entretien (décision du 18.12, planches QuestionsEntretienConfirmer et
// …Ordinateur) : demandé sur place, à la place de la ligne, puis envoyé tout de suite, sans bandeau « Annuler ».
// Partagé par le téléphone et l'ordinateur. « remove » envoie la liste et, si c'est fait, ferme
// la confirmation et montre le toast : la ligne disparaît avec ce composant, un événement arriverait trop tard.
const props = defineProps<{ text: string; remove: () => Promise<boolean> }>();
const emit = defineEmits<{ cancel: [] }>();
const busy = ref(false);
const error = ref("");
async function confirm(): Promise<void> {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  const ok = await props.remove();
  busy.value = false;
  if (!ok) error.value = "Suppression impossible : réessaie dans un instant.";
}
</script>

<template>
  <InlineConfirm
    :message="`Supprimer la question « ${text} » ?`"
    :busy="busy"
    @confirm="confirm"
    @cancel="emit('cancel')"
  />
  <p
    v-if="error"
    class="field-error"
    role="alert"
    data-test="question-remove-error"
  >
    {{ error }}
  </p>
</template>

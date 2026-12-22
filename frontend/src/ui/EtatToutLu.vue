<script setup lang="ts">
import { FORMES_NOTIFICATION } from "./formesNotification";
import Icone from "./Icone.vue";
import { useSombre } from "./useSombre";

// « Tout est lu » (planche NotificationsVide du 22.12) : au centre, le Sourire de 140 px et son ombre (liseré clair en
// sombre), le titre 22 px très gras, la pastille à cloche, puis le bouton à contour de 52 px « Voir toutes les
// notifications ».
defineProps<{ title: string; chip: string; action: string; actionTest?: string }>();
defineEmits<{ action: [] }>();
const sombre = useSombre();
</script>

<template>
  <div
    class="ui-tout-lu"
    role="status"
    data-test="notifications-empty"
  >
    <div class="ui-tout-lu-perso">
      <img
        class="ui-tout-lu-image"
        :class="{ sombre }"
        src="/illustrations/sourire-pouce-140.webp"
        srcset="/illustrations/sourire-pouce-140.webp 1x, /illustrations/sourire-pouce-280.webp 2x"
        width="148"
        height="140"
        alt=""
        decoding="async"
        data-test="notifications-sourire"
      >
      <span
        class="ui-tout-lu-ombre"
        aria-hidden="true"
      />
    </div>
    <h2 class="ui-tout-lu-titre">
      {{ title }}
    </h2>
    <p class="ui-tout-lu-puce">
      <Icone
        :formes="FORMES_NOTIFICATION"
        name="cloche"
        :size="16"
      />{{ chip }}
    </p>
    <button
      type="button"
      class="ui-tout-lu-action"
      :data-test="actionTest"
      @click="$emit('action')"
    >
      {{ action }}
    </button>
  </div>
</template>

<style scoped>
.ui-tout-lu {
  flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: var(--space-3);
  padding: var(--vide-pad) var(--space-6); text-align: center;
}
.ui-tout-lu-perso { display: flex; flex-direction: column; align-items: center; }
.ui-tout-lu-image { display: block; width: auto; height: var(--vide-sourire-h); }
.ui-tout-lu-image.sombre { filter: drop-shadow(0 0 1px var(--text)) drop-shadow(0 0 1px var(--text)); }
.ui-tout-lu-ombre { width: var(--vide-ombre-w); height: var(--space-3); margin-top: calc(-1 * var(--notif-6)); border-radius: 50%; background: var(--vide-ombre); }
.ui-tout-lu-titre { margin: var(--notif-6) 0 0; font-size: var(--font-section); line-height: normal; font-weight: var(--weight-heavy); letter-spacing: normal; color: var(--text); }
.ui-tout-lu-puce {
  display: inline-flex; align-items: center; gap: var(--notif-6); margin: 0; padding: var(--notif-6) var(--space-3); border-radius: var(--radius-pill);
  background: var(--primary-soft); color: var(--puce-info-texte); font-size: var(--font-small); line-height: var(--space-5); font-weight: var(--weight-semibold);
}
.ui-tout-lu-action {
  all: unset; box-sizing: border-box; margin-top: var(--notif-6); height: var(--btn-secondary); padding: 0 var(--bouton-grand-pad);
  border: var(--outline-w) solid var(--primary-graphic); border-radius: var(--btn-secondary-r); background: var(--surface); color: var(--primary-text);
  font-family: inherit; font-size: var(--font-label); font-weight: var(--weight-bold); cursor: pointer;
}
.ui-tout-lu-action:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
</style>

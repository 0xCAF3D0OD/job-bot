<script setup lang="ts">
import { computed } from "vue";

import BoutonEtape from "../ui/BoutonEtape.vue";
import CompteurEtapes from "../ui/CompteurEtapes.vue";
import EnTetePremiersPas from "../ui/EnTetePremiersPas.vue";
import { FORMES_PREMIERS_PAS } from "../ui/formesPremiersPas";
import Icone from "../ui/Icone.vue";

// Étape 2 des premiers pas, « Ton CV » (planches OnboardingCVAFaire, …EnCours, …Lu, …Erreur du 29.12) : la page bleue
// d'avant devient l'en-tête (même titre « Moins chercher, plus vivre. », même phrase), la carte « Ton CV » dessous avec
// son état écrit ; la phrase sur la vie privée est dans la carte. Pendant l'import, « Import en cours » est écrit dans le
// bouton. La lecture garde l'écran ChargementCV (le parent).
const props = defineProps<{
  cvName: string;
  uploading: boolean;
  // Le CV envoyé est lu (le nombre de compétences trouvées), ou n'a pas pu l'être.
  lu: boolean;
  competences: number;
  erreur: string;
  assistant: boolean;
}>();
const emit = defineEmits<{ fichier: [event: Event]; continuer: []; passer: []; assistant: [] }>();

type EtatCv = "a-faire" | "en-cours" | "lu" | "erreur";
const etat = computed<EtatCv>(() => (props.uploading ? "en-cours" : !props.cvName ? "a-faire" : props.lu ? "lu" : "erreur"));
const LIBELLES: Record<EtatCv, string> = { "a-faire": "À faire", "en-cours": "En cours", lu: "Lu", erreur: "Erreur" };
const luTexte = computed(() => `Lu : ${props.competences} ${props.competences > 1 ? "compétences" : "compétence"}`);
</script>

<template>
  <div
    class="pp-cv"
    data-test="welcome-step-2"
  >
    <div class="pp-cv-bleu">
      <EnTetePremiersPas
        inverse
        passer
        @passer="emit('passer')"
      />
      <CompteurEtapes
        :etape="2"
        inverse
      />
      <h1
        class="pp-cv-titre"
        tabindex="-1"
      >
        Moins <span class="pp-cv-barre">chercher<svg
          viewBox="0 0 200 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        ><path
          d="M4 24 C 40 14, 80 30, 120 18 S 180 22, 196 16"
          vector-effect="non-scaling-stroke"
        /></svg></span>,<br>
        <span class="pp-cv-main">plus vivre.</span>
      </h1>
      <p class="pp-cv-phrase">
        jobA1 trie tes offres et tient ton suivi ORP. Ton CV suffit pour commencer.
      </p>
    </div>

    <div class="pp-cv-carte">
      <div class="pp-cv-carte-tete">
        <span class="pp-cv-carte-titre">Ton CV</span>
        <span
          class="pp-cv-etat"
          :class="etat"
          data-test="cv-state"
        >{{ LIBELLES[etat] }}</span>
      </div>

      <label
        v-if="etat === 'a-faire'"
        class="pp-cv-depot"
        data-test="cv-upload"
      >
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="document"
          :size="28"
          :stroke="2"
          class="pp-cv-doc"
        />
        <b>Importer mon CV</b>
        <span class="pp-cv-depot-aide">PDF ou Word, 10 Mo maximum</span>
        <span class="pp-cv-choisir">Choisir un fichier</span>
        <input
          type="file"
          accept=".pdf,.docx"
          class="visually-hidden"
          @change="emit('fichier', $event)"
        >
      </label>
      <div
        v-else
        class="pp-cv-fichier"
        data-test="cv-done"
      >
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="document"
          :stroke="2"
          class="pp-cv-doc"
        />
        <span class="pp-cv-fichier-texte">
          <b>{{ cvName }}</b>
          <span
            v-if="etat === 'en-cours'"
            class="pp-cv-fichier-etat"
          >Import en cours</span>
          <span
            v-else
            class="pp-cv-fichier-etat"
          ><span
            :class="etat === 'lu' ? 'pp-cv-vert' : 'pp-cv-rouge'"
            data-test="cv-reading"
          >{{ etat === "lu" ? luTexte : "Pas pu être lu" }}</span></span>
        </span>
        <span
          v-if="etat === 'en-cours'"
          class="pp-cv-tourne"
          aria-hidden="true"
        />
        <label
          v-else
          class="pp-cv-changer"
        >
          Changer
          <input
            type="file"
            accept=".pdf,.docx"
            class="visually-hidden"
            @change="emit('fichier', $event)"
          >
        </label>
      </div>
      <p
        v-if="etat === 'erreur'"
        role="status"
        class="pp-cv-erreur"
      >
        Ton CV n’a pas pu être lu. Tu complètes à l’étape suivante.
      </p>
      <p
        v-else-if="etat === 'lu'"
        role="status"
        class="visually-hidden"
      >
        Ton CV est lu : {{ luTexte.slice(5) }}.
      </p>
      <p
        v-if="erreur"
        class="notice"
        role="alert"
      >
        {{ erreur }}
      </p>

      <button
        v-if="etat === 'a-faire' && assistant"
        type="button"
        class="pp-cv-assistant"
        data-test="cv-assistant"
        @click="emit('assistant')"
      >
        <span class="pp-cv-assistant-texte"><b>Pas de CV à jour ?</b><span>L’Assistant t’aide à en créer un</span></span>
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="chevron"
          :size="18"
          class="pp-cv-chevron"
        />
      </button>
      <p
        class="pp-cv-prive"
        data-test="cv-privacy"
      >
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="cadenas"
          :size="16"
          :stroke="2"
        />
        <span>Ton CV reste privé. L’IA ne voit jamais tes coordonnées. <RouterLink to="/tes-donnees#ia">En savoir plus</RouterLink></span>
      </p>
    </div>

    <div class="pp-cv-bas">
      <BoutonEtape
        v-if="etat === 'en-cours'"
        occupe
      >
        Import en cours
      </BoutonEtape>
      <BoutonEtape
        v-else
        data-test="welcome-continue"
        @click="emit('continuer')"
      >
        {{ etat === "a-faire" ? "Continuer sans CV" : "Continuer" }}<Icone
          :formes="FORMES_PREMIERS_PAS"
          name="fleche-droite"
          :size="20"
        />
      </BoutonEtape>
    </div>
  </div>
</template>

<style scoped>
.pp-cv { --pp-cv-18: 18px; --pp-cv-22: 22px; --pp-cv-24: 24px; --pp-cv-28: 28px; --pp-cv-32: 32px; --pp-cv-38: 38px; --pp-cv-44: 44px; display: flex; flex-direction: column; min-height: 100dvh; background: var(--bg); color: var(--text); }
.pp-cv-bleu { background: var(--primary); color: var(--on-primary); border-radius: 0 0 var(--radius-block) var(--radius-block); padding-bottom: var(--space-6); }
.pp-cv-titre { margin: var(--space-3) var(--space-6) 0; font-size: var(--font-page); line-height: var(--pp-cv-38); font-weight: var(--weight-heavy); letter-spacing: -0.5px; }
.pp-cv-titre:focus { outline: none; }
.pp-cv-barre { position: relative; display: inline-block; white-space: nowrap; margin-left: var(--space-1); }
.pp-cv-barre svg { position: absolute; left: -4px; top: 50%; width: calc(100% + 8px); height: 1.05em; margin-top: -0.48em; overflow: visible; }
.pp-cv-barre path { fill: none; stroke: var(--spark); stroke-width: 9; stroke-linecap: round; }
.pp-cv-main { font-family: var(--font-hand); font-weight: var(--weight-regular); color: var(--spark); font-size: var(--pp-cv-44); line-height: var(--pp-cv-32); }
.pp-cv-phrase { margin: var(--space-3) var(--space-6) 0; font-size: var(--encart-q); line-height: var(--pp-cv-24); color: var(--on-primary); }

.pp-cv-carte {
  margin: var(--space-4) var(--space-5) 0; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-card);
  padding: var(--space-4) var(--space-5);
}
.pp-cv-carte-tete { display: flex; align-items: center; gap: var(--space-3); min-height: 28px; }
.pp-cv-carte-titre { flex: 1; font-size: var(--font-title); line-height: var(--pp-cv-24); font-weight: var(--weight-heavy); }
.pp-cv-etat { font-size: var(--font-small); font-weight: var(--weight-bold); color: var(--text-secondary); }
.pp-cv-etat.en-cours { color: var(--primary-text); }
.pp-cv-etat.lu { color: var(--success); }
.pp-cv-etat.erreur { color: var(--danger); }
.pp-cv-doc { color: var(--primary-graphic); flex: none; }

.pp-cv-depot {
  margin-top: var(--space-3); display: flex; flex-direction: column; align-items: center; gap: var(--space-1); padding: var(--space-5) var(--space-4);
  border: var(--outline-w) dashed var(--field-border); border-radius: var(--radius-card); text-align: center; cursor: pointer;
}
.pp-cv-depot b { margin-top: var(--space-1); font-size: var(--font-body); line-height: normal; }
.pp-cv-depot-aide { font-size: var(--font-small); line-height: normal; color: var(--text-secondary); }
.pp-cv-choisir {
  margin-top: var(--space-2); display: inline-flex; align-items: center; height: var(--target-min); padding: 0 var(--space-5); border-radius: var(--radius-pill);
  border: var(--outline-w) solid var(--primary-graphic); color: var(--primary-text); font-weight: var(--weight-bold); font-size: var(--font-label);
}
.pp-cv-depot:focus-within .pp-cv-choisir { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }

.pp-cv-fichier {
  margin-top: var(--space-3); display: flex; align-items: center; gap: var(--space-3); min-height: var(--ligne-min); box-sizing: content-box;
  padding: var(--space-2) var(--space-3) var(--space-2) var(--space-4); border-radius: var(--radius-sm); background: var(--statut-neutre-bg);
}
.pp-cv-fichier-texte { flex: 1; min-width: 0; line-height: normal; }
.pp-cv-fichier-texte b { display: block; font-size: var(--font-label); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pp-cv-fichier-etat { font-size: var(--font-small); }
.pp-cv-vert { color: var(--success); font-weight: var(--weight-semibold); }
.pp-cv-rouge { color: var(--danger); font-weight: var(--weight-semibold); }
.pp-cv-tourne {
  flex: none; box-sizing: border-box; width: var(--case); height: var(--case); border-radius: var(--radius-pill); border: 3px solid var(--primary-soft);
  border-top-color: var(--primary-graphic); animation: pp-cv-tourne 1s linear infinite;
}
@keyframes pp-cv-tourne { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .pp-cv-tourne { animation: none; } }
.pp-cv-changer {
  font-size: var(--font-label); font-weight: var(--weight-bold); color: var(--primary-text); min-height: var(--target-min); display: flex; align-items: center; cursor: pointer;
}
.pp-cv-changer:focus-within { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.pp-cv-erreur { margin: var(--space-3) 0 0; font-size: var(--font-label); line-height: var(--pp-cv-22); color: var(--text-tertiary); }

.pp-cv-assistant {
  all: unset; box-sizing: border-box; width: 100%; margin-top: var(--space-2); display: flex; align-items: center; gap: var(--space-3);
  min-height: var(--sq-bloc); border-top: 1px solid var(--line); color: var(--text); cursor: pointer;
}
.pp-cv-assistant:focus-visible { outline: 2px solid var(--primary-graphic); outline-offset: 2px; }
.pp-cv-assistant-texte { flex: 1; line-height: normal; }
.pp-cv-assistant-texte b { display: block; font-size: var(--font-label); }
.pp-cv-assistant-texte span { font-size: var(--font-small); color: var(--text-secondary); }
.pp-cv-chevron { color: var(--chevron); }
.pp-cv-prive {
  margin: var(--space-3) 0 0; padding-top: var(--space-3); border-top: 1px solid var(--line); display: flex; gap: var(--space-2);
  font-size: var(--label-caps); line-height: var(--pp-cv-18); color: var(--text-secondary);
}
.pp-cv-prive a { color: var(--primary-text); font-weight: var(--weight-bold); text-decoration: underline; }
.pp-cv-bas { margin-top: auto; padding: var(--space-3) var(--space-5) var(--pp-cv-28); }
</style>

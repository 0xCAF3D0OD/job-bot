<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";

import { useJobupCode } from "../composables/useJobupCode";
import { ATTENTE_ERREUR_MS } from "../lib/delaisCodeJobup";
import BoutonEtape from "../ui/BoutonEtape.vue";
import ChampCopie from "../ui/ChampCopie.vue";
import CodeCases from "../ui/CodeCases.vue";
import EncartOrange from "../ui/EncartOrange.vue";
import FeuilleEtape from "../ui/FeuilleEtape.vue";
import { FORMES_PREMIERS_PAS } from "../ui/formesPremiersPas";
import Icone from "../ui/Icone.vue";
import ListeEtapes from "../ui/ListeEtapes.vue";
import PartieEtape, { type EtatPartie } from "../ui/PartieEtape.vue";

// Étape 4 des premiers pas, « Ton alerte jobup » en 3 parties visibles d'un coup (planches OnboardingAlerte4* du 29.12 ;
// Kevin, 29.12.2026). La personne fait tout sur jobup elle-même : jobA1 copie l'adresse, montre le code reçu dans la
// boîte jobA1 et n'ouvre jamais un lien de jobup à sa place (section 7 des conditions JobCloud, règle I-6).
// - Partie 1 « Ouvre jobup » : « Copier l'adresse et ouvrir jobup » (l'adresse copiée, jobup dans un nouvel onglet).
// - Partie 2 « Le code de jobup » : l'attente (« Depuis 40 s »), « Toujours rien ? » à ATTENTE_LONGUE_MS (useJobupCode),
//   l'erreur à ATTENTE_ERREUR_MS ; le code reçu dans 6 cases, « Copier le code » ; un code expiré, la boîte muette ;
//   jobup qui demande de confirmer : « Ouvrir sur jobup », le lien ouvert par la personne.
// - Partie 3 « Valide sur jobup » : « C'est validé sur jobup » (le parent le note et passe à « C'est prêt »).
// La partie la plus avancée remonte au parent (`reached`), qui la garde sur le serveur.
type AConfirmer = { searchId: number; url: string };
const props = defineProps<{ url: string | null; mailbox: string | null; start?: number | null; busy?: boolean; aConfirmer?: AConfirmer | null }>();
const emit = defineEmits<{ reached: [partie: number]; validated: []; later: []; relire: []; confirme: [searchId: number] }>();

const { state, code, down, late, restart, copy } = useJobupCode({ relisten: true, resumeExpired: (props.start ?? 1) >= 2 });
// Reprise : au plus la partie 2 ; le code, s'il est là, se montre de nouveau à copier (planche OnboardingAlerte4Recu).
const partie = ref(Math.min(Math.max(props.start ?? 1, 1), 2));
const depuis = ref(Date.now());
const maintenant = ref(Date.now());
const adresseCopiee = ref(false);
const codeCopie = ref(false);
const confirme = ref(false);
const annonce = ref("");
let horloge = 0;
let relecture = 0;
onMounted(() => {
  horloge = window.setInterval(() => (maintenant.value = Date.now()), 1000);
  relecture = window.setInterval(() => partie.value === 2 && emit("relire"), 15_000);
});
onBeforeUnmount(() => {
  clearInterval(horloge);
  clearInterval(relecture);
});

const recu = computed(() => state.value === "received" && !!code.value);
const expire = computed(() => state.value === "expired");
const attente = computed(() => maintenant.value - depuis.value);
const erreur = computed(() => partie.value === 2 && !recu.value && !props.aConfirmer && attente.value >= ATTENTE_ERREUR_MS);
const aConfirmer = computed(() => partie.value >= 2 && !confirme.value && !!props.aConfirmer);
const depuisTexte = computed(() => {
  const s = Math.max(0, Math.floor(attente.value / 1000));
  return s < 60 ? `Depuis ${s} s` : `Depuis ${Math.floor(s / 60)} min`;
});
const chiffres = computed(() => (recu.value ? code.value!.code.replace(/\D/g, "").slice(0, 6) : ""));

function avancer(n: number): void {
  partie.value = n;
  emit("reached", n);
}
watch(recu, (oui) => {
  if (!oui) return;
  if (partie.value < 2) avancer(2);
  annonce.value = `Code de jobup reçu : ${chiffres.value.split("").join(" ")}.`;
});
watch(late, (oui) => oui && (annonce.value = "Toujours rien ? Vérifie l’adresse collée sur jobup."));
watch(down, (oui) => oui && (annonce.value = "La boîte jobA1 ne répond pas. On réessaie dans 1 minute."));
watch(expire, (oui) => oui && (annonce.value = "Ce code a expiré."));
watch(erreur, (oui) => oui && (annonce.value = "Le code de jobup n’est pas arrivé."));
watch(aConfirmer, (oui) => oui && (annonce.value = "jobup demande de confirmer l’alerte."));

function copierAdresse(): void {
  if (!props.mailbox) return;
  void navigator.clipboard?.writeText(props.mailbox).catch(() => undefined);
}
// « Copier l'adresse et ouvrir jobup » : le lien ouvre jobup lui-même ; le bouton dit « Adresse copiée ✓ » 2 s, puis
// la partie 2 attend le code.
function ouvrirJobup(): void {
  copierAdresse();
  adresseCopiee.value = true;
  annonce.value = "Adresse copiée. En attente du code de jobup.";
  if (state.value !== "received") restart();
  depuis.value = Date.now();
  window.setTimeout(() => {
    adresseCopiee.value = false;
    avancer(2);
  }, 2000);
}
function recommencer(): void {
  depuis.value = Date.now();
  partie.value = 1;
  annonce.value = "";
}
function copierCode(): void {
  copy();
  codeCopie.value = true;
  annonce.value = "Code copié.";
  avancer(3);
}
function confirmer(): void {
  if (!props.aConfirmer) return;
  confirme.value = true;
  emit("confirme", props.aConfirmer.searchId);
  avancer(3);
}

// L'état écrit de chaque partie (le mot et l'icône, jamais la couleur seule).
const parties = computed<{ titre: string; etat: EtatPartie; libelle: string }[]>(() => {
  const p = partie.value;
  const deux: { etat: EtatPartie; libelle: string } =
    p < 2 ? { etat: "a-faire", libelle: "À faire" }
    : recu.value || aConfirmer.value || confirme.value ? { etat: "recu", libelle: "Reçu" }
    : erreur.value ? { etat: "erreur", libelle: "Erreur" }
    : { etat: "attente", libelle: "En attente de jobup" };
  return [
    { titre: "Ouvre jobup", etat: p > 1 ? "fait" : "courant", libelle: p > 1 ? "Fait" : "À faire" },
    { titre: "Le code de jobup", ...deux },
    { titre: "Valide sur jobup", etat: p === 3 ? "courant" : "a-faire", libelle: "À faire" },
  ];
});
// Les parties ouvertes : celle en cours, et la 2 qui garde le code copié sous les yeux (planche RecuCopie).
const ouverte = (n: number): boolean => n === partie.value || (n === 2 && recu.value && codeCopie.value);
</script>

<template>
  <FeuilleEtape data-test="welcome-alert">
    <p class="pp-alerte-intro">
      Une alerte jobup, et tes offres arrivent toutes seules. Environ 2 minutes. Tu peux aussi la faire plus tard.
    </p>
    <ListeEtapes
      class="pp-alerte-liste"
      label="Ton alerte jobup, 3 parties"
    >
      <PartieEtape
        v-for="(item, i) in parties"
        :key="item.titre"
        :numero="i + 1"
        :titre="item.titre"
        :etat="item.etat"
        :libelle="item.libelle"
        :ouverte="ouverte(i + 1)"
        :data-test="`welcome-alert-part-${i + 1}`"
      >
        <template v-if="i === 0">
          <p class="pp-alerte-texte">
            Sur jobup : touche « Créer une alerte », colle cette adresse dans « E-mail », valide.
          </p>
          <ChampCopie
            v-if="mailbox"
            :valeur="mailbox"
          />
        </template>
        <template v-else-if="i === 1 && aConfirmer">
          <p class="pp-alerte-texte">
            jobup demande de confirmer l’alerte. Ouvre le lien de confirmation sur jobup, puis reviens ici.
          </p>
        </template>
        <template v-else-if="i === 1 && recu">
          <p
            v-if="!codeCopie"
            class="pp-alerte-texte"
          >
            Le voici. Copie-le, puis colle-le sur jobup.
          </p>
          <CodeCases :code="chiffres" />
          <BoutonEtape
            v-if="codeCopie"
            genre="petit"
            data-test="welcome-alert-copied"
            @click="copierCode"
          >
            <Icone
              :formes="FORMES_PREMIERS_PAS"
              name="coche"
              :size="18"
              :stroke="2"
            />Copié
          </BoutonEtape>
        </template>
        <template v-else-if="i === 1 && erreur">
          <p class="pp-alerte-texte">
            Le code de jobup n’est pas arrivé. Recommence la partie 1 : jobup renverra un code.
          </p>
        </template>
        <template v-else-if="i === 1 && expire">
          <CodeCases />
          <EncartOrange titre="Ce code a expiré.">
            Sur jobup, demande un nouveau code : il s’affichera ici tout seul.
          </EncartOrange>
        </template>
        <template v-else-if="i === 1">
          <p class="pp-alerte-texte">
            jobup t’envoie un code. Il s’affiche ici tout seul, d’habitude en moins d’une minute.
          </p>
          <p class="pp-alerte-depuis">
            {{ depuisTexte }}
          </p>
          <EncartOrange
            v-if="down"
            titre="La boîte jobA1 ne répond pas."
          >
            On réessaie dans 1 minute.
          </EncartOrange>
          <template v-else-if="late">
            <EncartOrange titre="Toujours rien ?">
              Vérifie sur jobup que l’adresse collée est bien celle-ci.
            </EncartOrange>
            <ChampCopie
              v-if="mailbox"
              :valeur="mailbox"
              copier
              @copie="copierAdresse"
            />
          </template>
        </template>
        <template v-else-if="i === 2">
          <p class="pp-alerte-texte">
            Colle le code sur jobup, puis valide l’alerte.
          </p>
        </template>
      </PartieEtape>
    </ListeEtapes>
    <p
      role="status"
      class="visually-hidden"
      data-test="welcome-alert-status"
    >
      {{ annonce }}
    </p>
    <template #actions>
      <BoutonEtape
        v-if="partie === 1"
        :href="url"
        data-test="welcome-alert-open"
        @click="ouvrirJobup"
      >
        <template v-if="adresseCopiee">
          Adresse copiée<Icone
            :formes="FORMES_PREMIERS_PAS"
            name="coche"
            :size="20"
          />
        </template>
        <template v-else>
          Copier l’adresse et ouvrir jobup<Icone
            :formes="FORMES_PREMIERS_PAS"
            name="ouvrir"
            :size="20"
          />
        </template>
      </BoutonEtape>
      <BoutonEtape
        v-else-if="aConfirmer"
        :href="aConfirmer ? props.aConfirmer!.url : null"
        data-test="welcome-alert-confirm"
        @click="confirmer"
      >
        Ouvrir sur jobup<Icone
          :formes="FORMES_PREMIERS_PAS"
          name="ouvrir"
          :size="20"
        />
      </BoutonEtape>
      <BoutonEtape
        v-else-if="partie === 3"
        data-test="welcome-alert-validated"
        @click="!busy && emit('validated')"
      >
        C’est validé sur jobup
      </BoutonEtape>
      <BoutonEtape
        v-else-if="recu"
        data-test="welcome-alert-copy"
        @click="copierCode"
      >
        Copier le code<Icone
          :formes="FORMES_PREMIERS_PAS"
          name="copier"
          :size="20"
        />
      </BoutonEtape>
      <BoutonEtape
        v-else-if="erreur"
        data-test="welcome-alert-restart"
        @click="recommencer"
      >
        Recommencer<Icone
          :formes="FORMES_PREMIERS_PAS"
          name="recommencer"
          :size="20"
        />
      </BoutonEtape>
      <BoutonEtape
        v-else
        genre="contour"
        :href="url"
        data-test="welcome-alert-reopen"
      >
        <Icone
          :formes="FORMES_PREMIERS_PAS"
          name="ouvrir"
          :size="18"
          :stroke="2"
        />Rouvrir jobup
      </BoutonEtape>
      <BoutonEtape
        genre="lien"
        data-test="welcome-alert-later"
        @click="emit('later')"
      >
        Passer pour l’instant
      </BoutonEtape>
    </template>
  </FeuilleEtape>
</template>

<style scoped>
.pp-alerte-intro { --ppa-22: 22px; margin: 0; font-size: var(--font-label); line-height: var(--ppa-22); color: var(--text-tertiary); }
.pp-alerte-liste { margin-top: var(--space-1); }
.pp-alerte-texte { --ppa-22: 22px; margin: 0; font-size: var(--font-label); line-height: var(--ppa-22); color: var(--text-tertiary); }
.pp-alerte-depuis { --ppa-20: 20px; margin: var(--space-2) 0 0; font-size: var(--font-small); line-height: var(--ppa-20); font-weight: var(--weight-semibold); color: var(--text-secondary); }
</style>

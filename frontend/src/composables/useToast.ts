import { ref } from "vue";

// Le toast de 5 s qui survit à un changement de page (paquet « confirmations » du 18.12) : une action confirmée sur
// place, puis la page se ferme (« Supprimer cet entraînement »). App l'affiche ; une page qui reste ouverte garde son
// propre AppToast.
export const pageToast = ref("");

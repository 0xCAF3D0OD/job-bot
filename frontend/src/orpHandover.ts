import { ref } from "vue";

// La remise ORP en pile (Kevin, 02.12.2026, docs/decisions/2026-12-02-1215-remise-orp-pile.md) : le mois que l'écran
// « Remettre … » vient d'enregistrer. De retour au Bilan, la carte de ce mois le reprend une fois pour montrer
// « … est remis ! » et son compte à rebours (OrpRemisV2), puis l'efface.
export const handedMonth = ref<string | null>(null);

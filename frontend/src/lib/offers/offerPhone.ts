// La fiche du téléphone, style « zone sombre et feuille » (paquet du 17.12) : la zone sombre, la barre compacte et le
// haut de la feuille, chargés ensemble à part de Candidatures (poids de la page).
// Les offres en pile du téléphone (listes-pile du 18.12) : leurs styles arrivent avec ce module.
import "./offerPile.css";

export { default as OfferPhoneBrief } from "../../components/OfferPhoneBrief.vue";
export { default as OfferCompact } from "../../components/OfferCompact.vue";
export { default as OfferHero } from "../../components/OfferHero.vue";
export { default as OfferPileEnd } from "../../components/offers/OfferPileEnd.vue";
export { default as OfferPileLoading } from "../../components/offers/OfferPileLoading.vue";
export { default as PileTab } from "../../components/offers/PileTab.vue";
export { pileSwipe, pileHint } from "./pileSwipe";
export { default as UnreadableAlerts } from "../../components/offers/UnreadableAlerts.vue";

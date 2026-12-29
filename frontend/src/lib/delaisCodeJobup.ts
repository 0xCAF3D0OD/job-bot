// Les délais de l'attente du code de jobup (étape 4 des premiers pas, planches OnboardingAlerte4AttenteLongue et
// …Erreur du 29.12). Kevin, 29.12.2026 : 2 minutes pour « Toujours rien ? », 5 minutes pour l'erreur, en attendant les
// chiffres réels de la requête delai-codes-jobup.sql (au-delà de 2 minutes de p90 : le p90 et 2 fois le p90).
export const ATTENTE_LONGUE_MS = 2 * 60_000;
export const ATTENTE_ERREUR_MS = 5 * 60_000;

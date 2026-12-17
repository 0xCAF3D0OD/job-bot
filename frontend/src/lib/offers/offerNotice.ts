// Cartes fines du téléphone (Kevin, 14.12 et 17.12) : une seule information à la place du lieu, la première de cet
// ordre : Arnaque possible, Retirée, Déjà postulé, Écartée, À vérifier, Hors de tes filtres, la raison d'un filtre,
// Profil à compléter, Spontanée ; sinon le lieu (null). « Arnaque possible » et « Retirée » en --warning avec l'icône.
export interface OfferNotice {
  text: string;
  warn?: boolean;
}

export interface NoticeState {
  scam: boolean;
  expired: boolean;
  /** En mode sélection, « Retirée » se dit « Offre expirée » (planche CandidaturesSelection, §72q). */
  selecting: boolean;
  appliedBefore: boolean;
  setAside: boolean;
  doubt: boolean;
  outside: boolean;
  filterReason: string | null;
  profileToComplete: boolean;
  spontaneous: boolean;
}

export function offerNotice(s: NoticeState): OfferNotice | null {
  const order: (OfferNotice | false)[] = [
    s.scam && { text: "Arnaque possible", warn: true },
    s.expired && { text: s.selecting ? "Offre expirée" : "Retirée", warn: true },
    s.appliedBefore && { text: "Déjà postulé" },
    s.setAside && { text: "Écartée" },
    s.doubt && { text: "À vérifier" },
    s.outside && { text: "Hors de tes filtres" },
    !!s.filterReason && { text: s.filterReason },
    s.profileToComplete && { text: "Profil à compléter" },
    s.spontaneous && { text: "Spontanée" },
  ];
  return order.find((n): n is OfferNotice => !!n) ?? null;
}

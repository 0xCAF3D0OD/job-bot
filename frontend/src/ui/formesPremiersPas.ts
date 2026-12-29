import type { Formes } from "./formes";

// Les icônes des premiers pas (planches OnboardingAlerte4* du 29.12) : les tracés exacts des planches, au trait.
export const FORMES_PREMIERS_PAS: Formes = {
  "fleche-gauche": [{ d: "M19 12H5M11 6l-6 6 6 6" }],
  coche: [{ d: "M5 12.5l4.5 4.5L19 7.5" }],
  copier: [{ rect: [8, 8, 12, 12, 2] }, { d: "M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" }],
  ouvrir: [{ d: "M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" }],
  "fleche-droite": [{ d: "M5 12h14M13 6l6 6-6 6" }],
  chevron: [{ d: "m9 6 6 6-6 6" }],
  document: [{ d: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" }, { d: "M14 3v5h5M9 13h6M9 17h4" }],
  cadenas: [{ rect: [5, 11, 14, 10, 2] }, { d: "M8 11V8a4 4 0 0 1 8 0v3" }],
  recommencer: [{ d: "M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4" }],
};

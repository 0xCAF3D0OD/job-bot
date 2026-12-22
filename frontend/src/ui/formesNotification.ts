import type { Formes } from "./formes";

// Les icônes des Notifications (planches du 22.12) : les tracés exacts des planches, à part de ui/Icone.vue pour que
// les autres pages ne les chargent pas. Leur nom vient de iconeNotification().
export const FORMES_NOTIFICATION: Formes = {
  // Retour, valise, envoi, document, alerte, enveloppe, tendance, archive, « ⋯ ».
  "fleche-gauche": [{ d: "M19 12H5M11 6l-6 6 6 6" }],
  valise: [{ rect: [3, 7, 18, 13, 2] }, { d: "M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" }],
  envoi: [{ d: "M21 3 10 14" }, { d: "M21 3l-7 18-4-7-7-4z" }],
  document: [{ d: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8Z" }, { d: "M14 3v5h5M8 13h8M8 17h5" }],
  attention: [{ circle: [12, 12, 9] }, { d: "M12 7v6M12 16.5v.5" }],
  enveloppe: [{ rect: [3, 5, 18, 14, 2] }, { d: "m3 7 9 6 9-6" }],
  tendance: [{ d: "M3 17l6-6 4 4 8-8" }, { d: "M15 7h6v6" }],
  archive: [{ rect: [3, 4, 18, 5, 1] }, { d: "M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" }],
  points: [{ circle: [5, 12, 2], plein: true }, { circle: [12, 12, 2], plein: true }, { circle: [19, 12, 2], plein: true }],
  // Sans planche au 22.12 (rendez-vous et formation dans les notifications) : le tracé des icônes de l'app.
  calendrier: [{ rect: [4, 5, 16, 15, 2] }, { d: "M8 3v4M16 3v4M4 10h16" }],
  livre: [{ d: "M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" }, { d: "M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" }],
  // La cloche de la pastille « Tout est lu ».
  cloche: [{ d: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" }, { d: "M10 20a2 2 0 0 0 4 0" }],
};

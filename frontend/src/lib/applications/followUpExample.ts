// Le message de relance d'exemple de la démo (Kevin, 14.12, écart n° 20 de l'audit) : la démo n'enregistre rien et
// refuse le brouillon de relance ; l'écran ne le demande donc pas et montre ce message, le même que le modèle simple
// du serveur quand l'IA n'est pas branchée (backend/src/jobbot/followups/service.py, SUBJECTS et TEMPLATES["fr"]).
// Signé du nom de la personne fictive de la démo (backend/src/jobbot/demo/data.py), jamais d'un texte entre crochets
// (Kevin, 17.12 ; docs/regles-lettre.md, règle 19).
export const DEMO_NAME = "Camille Exemple";
type FollowUpExample = { subject: string; text: string };

export function followUpExample(application: { job_title: string; sent_at: string }): FollowUpExample {
  const sent = new Intl.DateTimeFormat("fr-CH", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${application.sent_at.slice(0, 10)}T12:00:00`));
  const title = application.job_title;
  return {
    subject: `Relance\u00a0: candidature ${title}`,
    text:
      `Madame, Monsieur,\n\nLe ${sent}, je vous ai adressé ma candidature pour le poste de ${title}. ` +
      "Ce poste m’intéresse toujours vivement et je reste à votre disposition.\n\n" +
      "Pourriez-vous me dire où en est le processus de recrutement, et s’il manque un élément à mon dossier ?\n\n" +
      DEMO_NAME,
  };
}

import type { AlertsPage } from "../api/client";
import type { SearchGroup } from "../lib/alerts/alertsState";

// Ce que disent les lignes des Alertes e-mail au téléphone (planches Alertes et AlertesRecherche du 22.12 soir,
// décision de Kevin du 22.12 « cartes à entête ») : un seul état par recherche, un état par site. Lu dans les données
// que la page a déjà (lib/alerts/alertsState.ts), sans rien calculer de nouveau côté serveur.

type Site = SearchGroup["sites"][number];
/** `action` : bleu et gras (« À créer », « À confirmer ») ; `alerte` : orange (rien reçu depuis longtemps). */
type Ton = "action" | "alerte" | "neutre";

const majuscule = (texte: string): string => texte.charAt(0).toUpperCase() + texte.slice(1);

/** Les deux lettres de la tuile d'un site : « jobup » → JU, « jobs.ch » → JC, « LinkedIn » → LI. */
export function initiales(nom: string): string {
  const mots = nom.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const mot = mots[0] ?? nom;
  // Un seul mot : ses deux premières lettres, sauf « job… » qui se lit « job » + la suite (« jobup » → JU).
  const seul = /^job./i.test(mot) ? `${mot[0]}${mot[3]}` : mot.slice(0, 2);
  const lettres = mots.length > 1 ? `${mots[0]![0]}${mots[1]![0]}` : seul;
  return lettres.toUpperCase();
}

/** Le site demande de confirmer l'alerte (un lien reçu) ou l'alerte est déclarée créée sans preuve (« pending »). */
export function aConfirmer(page: AlertsPage, groupe: SearchGroup, site: Site): { url: string; search_id: number } | true | null {
  const lien = page.to_confirm?.find((c) => c.site === site.slug && groupe.ids.includes(c.search_id));
  if (lien) return lien;
  return site.state.kind === "pending" ? true : null;
}

/** Les alertes à confirmer et à créer des recherches suivies (groupe « À faire »). */
export function aFaire(page: AlertsPage, groupes: SearchGroup[]) {
  const suivies = groupes.filter((g) => g.active);
  const confirmer = suivies.flatMap((groupe) => groupe.sites.filter((site) => aConfirmer(page, groupe, site)).map((site) => ({ groupe, site })));
  const creer = suivies.flatMap((groupe) =>
    groupe.sites.filter((site) => site.state.kind === "todo" && !aConfirmer(page, groupe, site)).map((site) => ({ groupe, site })),
  );
  return { confirmer, creer };
}

/** Les noms des sites, une fois chacun, dans l'ordre alphabétique (« Indeed, jobs.ch, jobup, LinkedIn »). */
export const nomsDeSites = (liste: { site: Site }[]): string =>
  [...new Set(liste.map((l) => l.site.name))].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" })).join(", ");

/** L'état d'une recherche, à droite de sa ligne : à confirmer, à créer, rien depuis longtemps, puis la dernière reçue. */
export function etatRecherche(page: AlertsPage, groupe: SearchGroup): { texte: string; ton: Ton } {
  if (groupe.sites.some((site) => aConfirmer(page, groupe, site))) return { texte: "À confirmer", ton: "action" };
  if (groupe.sites.every((site) => site.state.kind === "todo")) return { texte: "À créer", ton: "action" };
  const silence = groupe.sites.find((site) => site.state.kind === "quiet" || site.state.kind === "silent");
  if (silence) return { texte: majuscule(silence.state.label), ton: "alerte" };
  const recue = groupe.sites.find((site) => site.state.kind === "received");
  if (recue) return { texte: recue.state.label, ton: "neutre" };
  return { texte: "En attente", ton: "neutre" };
}

/** L'état d'un site, sous son nom (page d'une recherche), et l'action à droite. */
export function etatSite(page: AlertsPage, groupe: SearchGroup, site: Site): { texte: string; ton: Ton; action: string | null } {
  if (aConfirmer(page, groupe, site)) return { texte: "À confirmer", ton: "neutre", action: "Confirmer" };
  switch (site.state.kind) {
    case "todo":
      return { texte: "Pas encore créée", ton: "neutre", action: "Créer" };
    case "quiet":
    case "silent":
      return { texte: majuscule(site.state.label), ton: "alerte", action: null };
    default:
      return { texte: site.state.label, ton: "neutre", action: null };
  }
}

/** La 2e ligne de la feuille d'un site : « Active, reçue aujourd'hui ». */
export function resumeSite(page: AlertsPage, groupe: SearchGroup, site: Site): string {
  const etat = etatSite(page, groupe, site);
  if (etat.action === "Créer") return "Pas encore créée";
  if (etat.action === "Confirmer") return "À confirmer";
  return `Active, ${etat.texte.charAt(0).toLowerCase()}${etat.texte.slice(1)}`;
}

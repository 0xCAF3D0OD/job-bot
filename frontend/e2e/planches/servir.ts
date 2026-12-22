// Les réponses du serveur pour un état de planche : seules les adresses données ici sont servies par le test, les autres
// partent à la démo. Aucune donnée de personne : les offres des planches (entreprises inventées) et, s'il en faut une,
// Camille Exemple (camille.exemple@exemple.ch).
import type { Page } from "@playwright/test";

export type Donnees = Record<string, unknown | ((url: URL) => unknown)>;

/** Une réponse de la démo, dont quelques champs sont remplacés (les nombres des onglets, par exemple). */
export class Fusion {
  constructor(readonly champs: Record<string, unknown>) {}
}

/** `donnees` : chemin de l'API (« /api/offers », « /api/offers/12/logo ») vers la réponse JSON, ou vers une chaîne SVG. */
export async function servir(page: Page, donnees: Donnees): Promise<void> {
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const cle = Object.keys(donnees).find((k) =>
      k.endsWith("*")
        ? url.pathname.startsWith(k.slice(0, -1))
        : url.pathname === k,
    );
    if (!cle || route.request().method() !== "GET") return route.fallback();
    const valeur = donnees[cle];
    if (valeur instanceof Fusion) {
      const reponse = await route.fetch();
      return route.fulfill({
        response: reponse,
        json: { ...((await reponse.json()) as object), ...valeur.champs },
      });
    }
    const corps =
      typeof valeur === "function"
        ? (valeur as (u: URL) => unknown)(url)
        : valeur;
    if (typeof corps === "string" && corps.startsWith("<svg"))
      return route.fulfill({ contentType: "image/svg+xml", body: corps });
    if (corps instanceof Promise) return route.fulfill({ json: await corps });
    return route.fulfill({ json: corps });
  });
}

// Ouvrir une planche du paquet de maquette (docs/maquette/<date>/...) seule, à 390 × 844, et la capturer. La police de
// la planche (Figtree, chargée chez Google) est servie depuis le fichier de l'app (@fontsource-variable/figtree) : la
// planche et l'app dessinent leurs lettres avec le même fichier.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Browser, Page } from "@playwright/test";

const MAQUETTE = fileURLToPath(
  new URL("../../../docs/maquette/2026-12-22/", import.meta.url),
);
const POLICES = fileURLToPath(
  new URL("../../node_modules/@fontsource-variable/figtree/", import.meta.url),
);
// Caveat Brush (les titres manuscrits des premiers pas, planches du 29.12) : le fichier de l'app aussi.
const MANUSCRITE = fileURLToPath(new URL("../../src/assets/fonts/caveat-brush-titres.woff2", import.meta.url));
const CSS =
  readFileSync(`${POLICES}index.css`, "utf8")
    .replaceAll("'Figtree Variable'", "Figtree")
    .replaceAll("./files/", "https://police.planche/") +
  '@font-face { font-family: "Caveat Brush"; src: url("https://police.planche/manuscrite.woff2") format("woff2"); }';

export async function capturePlanche(
  browser: Browser,
  fichier: string,
  prete?: (page: Page) => Promise<void>,
  /** Ne capturer qu'un élément de la planche (l'encart de confirmation des Notifications). */
  element?: string,
): Promise<Buffer> {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    isMobile: false,
    hasTouch: false,
    colorScheme: "light",
  });
  const page = await context.newPage();
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ contentType: "text/css", body: CSS }),
  );
  await page.route("https://police.planche/**", (route) =>
    route.fulfill({
      contentType: "font/woff2",
      body: route.request().url().endsWith("/manuscrite.woff2")
        ? readFileSync(MANUSCRITE)
        : readFileSync(`${POLICES}files/${new URL(route.request().url()).pathname.slice(1)}`),
    }),
  );
  await page.goto(`file://${MAQUETTE}${fichier}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  // Un bloc conditionnel que la planche dessine faute de son moteur (« Retour en haut » sur Vide, par exemple) : il
  // est caché quand sa valeur d'aperçu est fausse, comme sur les captures du paquet.
  await page.evaluate(() =>
    document
      .querySelectorAll('sc-if[hint-placeholder-val="{{ false }}"]')
      .forEach((e) => e.remove()),
  );
  // Le moteur des planches ne dessine pas la balise d'un bloc conditionnel (sc-if) : sans lui, elle coupe la colonne
  // flexible de l'écran (planche RendezVousVide : l'écran tombait à 573 px). Elle ne compte plus dans la mise en page.
  await page.addStyleTag({ content: "sc-if { display: contents; }" });
  if (prete) await prete(page);
  const options = { animations: "disabled" as const, caret: "hide" as const };
  const image = element
    ? await page.locator(element).first().screenshot(options)
    : await page.screenshot(options);
  await context.close();
  return image;
}

/// <reference types="vitest/config" />
import vue from "@vitejs/plugin-vue";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// Le frontend appelle l'API en chemin relatif (/api/...). En développement, Vite
// relaie ces appels vers le backend ; en production, c'est le reverse proxy ou l'Ingress.
const apiTarget = process.env.JOBBOT_DEV_API_URL ?? "http://127.0.0.1:8000";

// La version de l'app, pour la ligne « Version » de À propos (planche APropos du 02.12) : le dernier numéro de
// CHANGELOG.md et le mois de la compilation, connus au build, sans appel au serveur. CHANGELOG.md n'est pas dans git
// (décision du 8.12) : images.yml et make demo-image l'assemblent avant le build ; en local, make changelog.
function appVersion(): string {
  let changelog = "";
  try {
    changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  } catch {
    // Construit sans l'historique (copie partielle du dépôt) : « dev ».
  }
  const versions = [...changelog.matchAll(/^\| (\d+\.\d+\.\d+) \|/gm)];
  const month = new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "Europe/Zurich" }).format(new Date());
  return `${versions.at(-1)?.[1] ?? "dev"} · ${month}`;
}

// Figtree, la police de l'app, est servie par l'app (@fontsource-variable/figtree, font-display: swap). Son fichier
// latin est préchargé dans index.html : le texte s'affiche tout de suite dans la bonne police, au lieu d'une police
// de secours plus large qui décale les libellés (audit téléphone du 18.12, T5 ; Kevin, 18.12).
function preloadFigtree(): Plugin {
  return {
    name: "precharger-figtree",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(_html, ctx) {
        const file = Object.keys(ctx.bundle ?? {}).find((name) => /figtree-latin-wght-normal-[\w-]+\.woff2$/.test(name));
        if (!file) return [];
        return [{ tag: "link", attrs: { rel: "preload", href: `/${file}`, as: "font", type: "font/woff2", crossorigin: "" }, injectTo: "head-prepend" }];
      },
    },
  };
}

export default defineConfig({
  plugins: [vue(), preloadFigtree()],
  // L'« Options API » de Vue (data(), methods, computed: dans un export default {}) coupée au build : aucun composant
  // de l'app ni des bibliothèques chargées ne s'en sert, tous sont écrits avec setup (vérifié le 16.11, PR « Vue sans
  // Options API »). Gain : 1,65 Ko de JS gzip (Kevin, 16.11 : alléger avant de dépasser). Un composant écrit à
  // l'ancienne ne s'afficherait plus : écrire les composants en <script setup>. Les tests (vitest) n'en dépendent pas.
  define: { __VUE_OPTIONS_API__: "false", __APP_VERSION__: JSON.stringify(appVersion()) },
  // Le manifeste dit quels fichiers chaque page charge : le budget de poids le lit (docs/117 §3).
  build: {
    manifest: true,
    rolldownOptions: {
      output: {
        // Un seul fichier pour ce que toute page charge avec l'application (#664) : Vue, vue-router, openapi-fetch,
        // et nos modules que l'entrée importe toujours (client de l'API, icônes, dates, langue, logo). Séparés, ils
        // faisaient autant de fichiers compressés chacun à part et une ligne d'import longue dans chaque page.
        // Le budget (scripts/poids.mjs) compte tous les fichiers : regrouper ce qui se charge ensemble l'allège,
        // découper l'alourdirait. Rien ne change dans ce que chaque page télécharge.
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              name: "commun",
              test: /node_modules[\\/].*\.m?js$|src[\\/](api[\\/]client\.ts|icons\.ts|lib[\\/]dates[\\/]dates\.ts|lang\.ts|brandPaths\.ts|components[\\/]AppIcon\.vue)/,
            },
            // Les pièces des pages neuves du téléphone que les quatre listes chargent toutes (22.12) : un seul fichier au
            // lieu de trois ou quatre petits, découpés dès que la page des Notifications les partage aussi. GroupHeader en
            // est sorti avec les cartes à entête (22.12 soir), puis a été supprimé avec la page des Notifications.
            {
              name: "ui-telephone",
              test: /src[\\/]ui[\\/](Icone|Onglets|Pastille|LienTexte)\.vue/,
            },
            // Les cartes à entête (GroupCard, GroupRow) et useSombre, que les pages du téléphone chargent ensemble : un
            // seul fichier. Sans ce groupe, la page Compte, qui n'a pas besoin de useSombre, sortait GroupRow dans un
            // fichier à part, et la liste des Candidatures chargeait un fichier de plus (22.12 soir).
            {
              name: "cartes-entete",
              test: /src[\\/]ui[\\/](Group(Card|Row)\.vue|useSombre\.ts)/,
            },
            // Pas de groupe « partage » (retiré le 16.11 après #795) : réunir les petits composants partagés allégeait
            // js-total de 2,7 Ko, mais chaque page qui en chargeait un les recevait tous (Trier, Alertes, Relances,
            // Résultats, Formations et État du service : de + 5,6 à + 12,9 Ko). Les limites portent sur les pages.
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": apiTarget,
    },
  },
  test: {
    environment: "jsdom",
    // Deux processus : sous charge, davantage de processus ne démarraient pas tous à temps.
    maxWorkers: 2,
    // Un fichier de test qui ne démarre pas fait échouer la suite (vitest.total.ts).
    reporters: ["default", "./vitest.total.ts"],
  },
});

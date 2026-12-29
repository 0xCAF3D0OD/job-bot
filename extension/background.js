// Fond de l'extension (docs/71) : l'onglet « Relier jobA1 » juste après l'installation, et la
// liaison en un clic. Le panneau demande l'accès à l'adresse de la plateforme, puis ce fond
// ouvre sa page « Relier ce navigateur » et retient l'onglet. Quand la page annonce le jeton
// (« ?etat=pret »), il le lit dans cet onglet seulement, sur cette adresse seulement, puis
// l'efface de la page. Le jeton ne passe jamais dans une adresse.
// Firefox (page de fond) et Chrome (service worker) : même code, API `chrome.*` à promesses.

const LINK_PATH = "/extension/relier";

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?accueil=1") });
  // Le script de la page jobA1, enregistré de nouveau à chaque mise à jour.
  registerPage().catch(() => undefined);
});

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message?.type !== "link" || typeof message.base !== "string") return false;
  startLink(message.base).then(
    () => reply({ ok: true }),
    () => reply({ ok: false }),
  );
  return true;
});

async function startLink(base) {
  const origin = new URL(base).origin;
  const tab = await chrome.tabs.create({ url: origin + LINK_PATH });
  await chrome.storage.session.set({ linking: { tabId: tab.id, base: origin } });
}

chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (!change.url && change.status !== "complete") return;
  const { linking } = await chrome.storage.session.get("linking");
  // Une page pas encore autorisée ou fermée entre-temps : on attend la suivante, sans erreur.
  if (linking?.tabId === tabId) await collect(linking).catch(() => undefined);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { linking } = await chrome.storage.session.get("linking");
  if (linking?.tabId === tabId) await chrome.storage.session.remove("linking");
});

// Lit le jeton posé par la page de la plateforme, et seulement par elle.
async function collect({ tabId, base }) {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab?.url || new URL(tab.url).origin !== base || !new URL(tab.url).pathname.startsWith(LINK_PATH)) return;
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const el = document.getElementById("jobbot-extension-token");
      const token = el?.dataset.token || null;
      // Effacé de la page : la page le voit et affiche « C'est relié ».
      if (token) el.removeAttribute("data-token");
      return token;
    },
  });
  const token = results?.[0]?.result;
  if (typeof token !== "string" || !token.startsWith("jbx_")) return;
  await chrome.storage.local.set({ base, token });
  await chrome.storage.session.remove("linking");
  await registerPage().catch(() => undefined);
}

// Plus de codes ni de suivi d'alerte sur jobup ou jobs.ch : l'extension ne remplit rien et ne
// clique rien sur les pages JobCloud (Kevin, 29.12.2026, section 7 des conditions JobCloud ;
// règle I-6 de docs/regles-securite-donnees.md).

// --- La page jobA1 (contrat de la page) ------------------------------------------------------
// Sur l'adresse de la plateforme reliée, et seulement si l'accès est donné (docs/71) : un script
// qui dit à la page que l'extension est là.

const PAGE_SCRIPT = "joba1-page";

async function registerPage() {
  if (!chrome.scripting.registerContentScripts) return false;
  const { base } = await chrome.storage.local.get(["base"]);
  await chrome.scripting.unregisterContentScripts({ ids: [PAGE_SCRIPT] }).catch(() => undefined);
  if (!base) return false;
  const url = new URL(base);
  const pattern = `${url.protocol}//${url.hostname}/*`;
  if (!(await chrome.permissions.contains({ origins: [pattern] }))) return false;
  await chrome.scripting.registerContentScripts([
    { id: PAGE_SCRIPT, matches: [pattern], js: ["page-joba1.js"], runAt: "document_start", persistAcrossSessions: true },
  ]);
  return true;
}

chrome.runtime.onStartup?.addListener(() => void registerPage().catch(() => undefined));
chrome.permissions.onAdded?.addListener(() => void registerPage().catch(() => undefined));
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area === "local" && changes.base) registerPage().catch(() => undefined);
});

globalThis.jobA1Page = { registerPage };

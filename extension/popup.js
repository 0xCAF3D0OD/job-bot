// Panneau de l'extension (docs/25, docs/71, docs/142). La fenêtre de la maquette du 6.11.2026
// (360 × 480, boards Ext*) : un en-tête, la pastille du site de l'onglet ouvert, un état à la fois.
// États : non connectée (ExtNonConnecte), rien à faire (ExtAutreSite), réglages (roue dentée), et
// ceux d'avant la maquette : formulaire de l'employeur (docs/25), Job-Room (docs/70), codes
// (docs/112). Le jeton reste dans le stockage local du navigateur.
// Chrome, Edge, Brave et Firefox (140 et plus) : même code, API `chrome.*` à promesses.

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => ($(id).hidden = !on);

let config = { base: "", token: "" };
// Réglage : remplir aussi le formulaire d'alerte de LinkedIn (sinon l'adresse est copiée).
let fillLinkedIn = false;
let tab = null;
let offerId = null;
let frameQuestions = []; // { frameId, key, label }
// Ouvert dans un onglet à l'installation (docs/71 §3) plutôt que depuis l'icône.
const welcomeTab = new URLSearchParams(location.search).has("accueil");

function say(id, text) {
  $(id).textContent = text || "";
  show(id, Boolean(text));
}

// --- Les états de la fenêtre ------------------------------------------------------------

const STATES = ["signin", "linked", "authorize-state", "idle", "annonce", "alerte", "alerte-jobup", "gmail", "settings", "main", "job-room", "codes"];
// Sans pastille : ces états ne parlent pas de la page ouverte.
const NO_SITE = new Set(["signin", "linked", "authorize-state", "settings"]);
let current = null;
let beforeSettings = null;

function view(id) {
  for (const state of STATES) show(state, state === id);
  if (id !== "settings") beforeSettings = null;
  current = id;
  $("gear").setAttribute("aria-expanded", String(id === "settings"));
  show("site", !NO_SITE.has(id) && Boolean($("site-name").textContent));
}

// La pastille : l'hôte de l'onglet ouvert (« www.google.ch »), ou un libellé donné.
function setSite(url, label) {
  let host = "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") host = parsed.hostname;
  } catch {
    host = "";
  }
  $("site-name").textContent = label || host;
}

// La roue dentée : les réglages, et retour à l'état d'avant au second clic.
function toggleSettings() {
  if (current === "settings") {
    view(beforeSettings || (config.token ? "idle" : "signin"));
    return;
  }
  const back = current;
  openSettings();
  beforeSettings = back;
}

function openSettings() {
  const linked = Boolean(config.token);
  $("base").value = config.base;
  $("token").value = "";
  say("setup-error", "");
  say("setup-message", "");
  show("fields", !linked);
  show("link", !linked);
  show("unlink", linked);
  show("linkedin-row", linked);
  show("gmail-row", linked);
  $("linkedin-fill").checked = fillLinkedIn;
  say("linked-to", linked ? `Reliée à ${config.base}.` : "");
  view("settings");
}

function origin(value) {
  const url = new URL(value.trim().includes("://") ? value.trim() : `https://${value.trim()}`);
  return url.origin;
}

// Les erreurs de la plateforme arrivent en codes (règle du 20.12 : aucune erreur technique à l'écran) ; l'extension
// les dit avec les phrases de l'application (frontend/src/lib/erreursPhrases.ts, vérifié par extensionPopup.test.ts).
// Un code inconnu ou une panne dit GENERIC, jamais le texte reçu.
const GENERIC = "Une erreur est survenue. Réessaie dans un moment.";
const PHRASES = {
  ia_indisponible: "Ce service est indisponible pour le moment. Réessaie plus tard.",
  ia_plafond: "Le plafond de l’IA de ce mois est atteint. Réessaie le mois prochain.",
  lien_refuse: "Ce lien n’est pas accepté. Colle le texte de l’annonce.",
  site_bloque: "Ce site ne se laisse pas lire par un robot. Colle le texte de l’annonce.",
  robots_refuse: "Ce site interdit la lecture par un robot. Colle le texte de l’annonce.",
  page_injoignable: "La page ne répond pas. Colle le texte de l’annonce.",
  page_sans_annonce: "Cette page ne montre pas d’annonce lisible. Colle le texte de l’annonce.",
  annonce_absente: "Je ne trouve pas d’annonce ici. Ouvre l’annonce elle-même, ou remplis la fiche à la main.",
  lecture_manuelle: "L’annonce n’a pas pu être lue. Remplis la fiche à la main.",
  offre_introuvable: "Cette offre n’existe plus. Recharge la page.",
  offre_changee: "Ce n’est plus la même offre. Renvoie l’annonce.",
  candidature_introuvable: "Cette candidature n’existe plus. Recharge la page.",
  cv_absent: "Aucun CV pour cette offre.",
  lettre_absente: "Aucune lettre pour cette offre.",
  site_introuvable: "Ce site n’existe plus. Recharge la page.",
  demo_lecture_seule: "Dans la démo, rien n’est enregistré.",
  maintenance: "jobA1 se met à jour, ça revient dans un instant.",
  maintenance_lecture: "Maintenance en cours : tu peux consulter, pas encore enregistrer.",
  trop_essais: "Trop d’essais. Réessaie dans un moment.",
  offres_limite: "Tu as ajouté le maximum d’offres pour aujourd’hui. Réessaie demain.",
  limite_formule: "Tu as utilisé ce que ta formule permet ce mois-ci.",
};

// La phrase d'une réponse refusée : son code, et le nombre qui l'accompagne.
function phrase(body) {
  const limit = Number.isInteger(body?.limite) ? body.limite : 30;
  if (body?.detail === "annonces_limite") return `${limit} annonces envoyées aujourd’hui : c’est le maximum. Réessaie demain.`;
  return Object.hasOwn(PHRASES, body?.detail ?? "") ? PHRASES[body.detail] : GENERIC;
}

// Une erreur dont le texte est écrit pour la personne : la seule montrée telle quelle.
class Said extends Error {}

function shown(error, offlineText = "Plateforme injoignable.") {
  if (error instanceof Said) return error.message;
  return offline(error) ? offlineText : GENERIC;
}

async function call(path, options = {}) {
  const response = await fetch(config.base + path, {
    ...options,
    headers: { Authorization: `Bearer ${config.token}`, ...(options.body ? { "Content-Type": "application/json" } : {}) },
  });
  if (response.status === 401) throw new Said("Jeton refusé : relie à nouveau l'extension.");
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const error = new Said(phrase(body));
    error.status = response.status;
    throw error;
  }
  return response;
}

async function base64(path) {
  const buffer = await (await call(path)).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

function offline(error) {
  return error.message === "Failed to fetch" || error.name === "TypeError";
}

// --- Relier ------------------------------------------------------------------------------

// « Se connecter à jobA1 » : l'adresse connue, on relie par la page de la plateforme ; sinon
// les réglages, pour la donner.
function signIn() {
  say("signin-error", "");
  say("signin-message", "");
  if (!config.base) {
    openSettings();
    beforeSettings = "signin";
    say("setup-message", "Indique l'adresse de ta plateforme jobA1, puis « Relier ».");
    $("base").focus();
    return;
  }
  link(config.base, "", "signin");
}

// « Relier » (réglages) : par la page de la plateforme (docs/71 §4), ou avec un jeton collé.
function linkFromSettings() {
  say("setup-error", "");
  say("setup-message", "");
  link($("base").value, $("token").value.trim(), "setup");
}

// La demande d'accès part dans le geste même du clic (Firefox l'exige) : pas d'attente avant.
async function link(baseValue, token, where) {
  try {
    const base = origin(baseValue);
    if (token && !token.startsWith("jbx_")) throw new Said("Le jeton commence par « jbx_ ».");
    config = { base, token };
    // Enregistré en même temps que la demande d'autorisation : Firefox ferme souvent le
    // panneau pendant cette demande, et on reprend à la réouverture (« Autoriser l'accès »).
    const saving = token ? chrome.storage.local.set(config) : chrome.storage.local.set({ base }).then(() => chrome.storage.local.remove("token"));
    const asking = requestAccess();
    await saving;
    const granted = await asking;
    if (token) await connect(granted);
    else await linkByPage(granted, where);
  } catch (error) {
    say(`${where}-error`, shown(error, "Plateforme injoignable à cette adresse."));
  }
}

// La page « Relier ce navigateur » de la plateforme s'ouvre ; le fond y lit le jeton.
async function linkByPage(granted, where) {
  if (!granted) throw new Said("Autorisation refusée : l'extension ne peut pas joindre ta plateforme.");
  const answer = await chrome.runtime.sendMessage({ type: "link", base: config.base });
  if (!answer?.ok) throw new Said("La page de ta plateforme ne s'est pas ouverte.");
  say(
    `${where}-message`,
    "Ta plateforme s'est ouverte dans un nouvel onglet : clique sur « Relier ce navigateur ».",
  );
}

// Autorisation par hôte, sans le port : Firefox refuse un port dans le motif demandé, et un
// motif sans port couvre tous les ports, dans Firefox comme dans Chrome.
function accessPattern() {
  const url = new URL(config.base);
  return `${url.protocol}//${url.hostname}/*`;
}

function requestAccess() {
  return chrome.permissions.request({ origins: [accessPattern()] });
}

async function connect(granted) {
  if (!granted) throw new Said("Autorisation refusée : l'extension ne peut pas joindre ta plateforme.");
  await call("/api/extension/me");
  await start();
}

async function authorize() {
  say("authorize-error", "");
  try {
    const granted = await requestAccess();
    if (config.token) await connect(granted);
    else await linkByPage(granted, "signin").then(() => view("signin"));
  } catch (error) {
    say("authorize-error", shown(error, "Plateforme injoignable à cette adresse."));
  }
}

async function permitted() {
  return chrome.permissions.contains({ origins: [accessPattern()] });
}

// Délier : le jeton est oublié ici ; il se révoque dans Réglages › Connexions de jobA1.
async function unlink() {
  await chrome.storage.local.remove("token");
  config = { base: config.base, token: "" };
  view("signin");
}

function openApp(event) {
  event.preventDefault();
  if (config.base) chrome.tabs.create({ url: config.base });
  window.close();
}

// --- La page ouverte ----------------------------------------------------------------------

// Un formulaire à remplir ? Seulement le nombre de champs, dans chaque cadre ; rien d'autre
// n'est lu, et rien ne part (docs/142 §2).
function countFields() {
  return document.querySelectorAll("input:not([type=hidden]):not([type=search]), textarea, select").length;
}

async function hasForm() {
  try {
    const results = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: countFields });
    return results.some(({ result }) => Number(result) >= 3);
  } catch {
    // Page interdite aux extensions (boutique, réglages du navigateur).
    return false;
  }
}

async function start() {
  if (!config.token) {
    view("signin");
    return;
  }
  if (!(await permitted())) {
    view("authorize-state");
    return;
  }
  tab = await targetTab();
  setSite(tab?.url);
  // L'onglet d'une alerte jobup suivie, même sur la page du code (section 42).
  if (tab && (await showJobupFlow())) return;
  if (isCodePage(tab?.url)) {
    await startCodes();
    return;
  }
  if (isJobRoom(tab?.url)) {
    await startJobRoom();
    return;
  }
  if (!tab?.url?.startsWith("http")) {
    view("idle");
    return;
  }
  if (isGmail(tab.url)) {
    await startGmail();
    return;
  }
  const alertSite = alertSiteOf(tab.url);
  if (alertSite && (await startAlert(alertSite))) return;
  let found;
  try {
    found = await (await call(`/api/extension/match?url=${encodeURIComponent(tab.url)}`)).json();
  } catch (error) {
    view("idle");
    say("idle-error", shown(error, "Plateforme injoignable."));
    return;
  }
  const ad = await probeAnnonce();
  const form = (found.offer || found.choices.length) && (await hasForm());
  // Le formulaire de candidature d'une offre connue l'emporte ; sinon l'annonce de la page.
  if (found.offer && (form || !ad)) {
    offerId = found.offer.id;
    renderOffer(found.offer);
    $("fill").disabled = false;
    view("main");
    return;
  }
  if (ad) {
    showAnnonce(ad);
    return;
  }
  if (found.choices.length && form) {
    renderChoices(found.choices);
    view("main");
    return;
  }
  view("idle");
}

// --- Le formulaire « Créer une alerte » (docs/142 §4) -------------------------------------

let alertSlug = null;
let alertAddress = null;
// Le libellé de la pastille : « jobup.ch · Créer une alerte ».
const ALERT_PILL = { jobup: "jobup.ch", jobsch: "jobs.ch", linkedin: "linkedin.com" };

function alertSiteOf(url) {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol !== "https:") return null;
    const rules = globalThis.jobA1AlertSelectors || {};
    return Object.keys(rules).find((slug) => rules[slug].hosts.includes(hostname)) ?? null;
  } catch {
    return null;
  }
}

async function alertForm(rules, address) {
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: globalThis.jobA1AlertForm, args: [rules, address] });
    return { form: result?.form === true, filled: result?.filled === true };
  } catch {
    return { form: false, filled: false };
  }
}

async function copyAddress() {
  try {
    await navigator.clipboard.writeText(alertAddress);
    $("al-copy").textContent = "Copiée";
    return true;
  } catch {
    return false;
  }
}

function alertText(title, text) {
  $("al-title").textContent = title;
  $("al-text").textContent = text;
}

// Le formulaire est ouvert : l'adresse jobA1 dans son champ e-mail (sauf LinkedIn, par défaut),
// sinon le repli « Copier ». Faux : pas de formulaire d'alerte, on continue.
async function startAlert(slug) {
  const rules = globalThis.jobA1AlertSelectors[slug];
  if (!(await alertForm(rules, null)).form) return false;
  if (slug === "jobup") return startJobupAlert(rules);
  alertSlug = slug;
  setSite(tab.url, `${ALERT_PILL[slug]} · Créer une alerte`);
  show("al-todo");
  show("al-done", false);
  $("al-copy").textContent = "Copier";
  view("alerte");
  try {
    ({ address: alertAddress } = await (await call("/api/extension/alerts")).json());
  } catch (error) {
    if (error.status === 404) say("al-error", "Mets ta plateforme jobA1 à jour pour remplir les alertes.");
    else say("al-error", shown(error, "Plateforme injoignable."));
    alertText("Adresse jobA1", "");
    show("al-mark", false);
    show("al-row", false);
    show("al-hint", false);
    return true;
  }
  if (!alertAddress) {
    alertText("Pas encore d’adresse jobA1", "Ouvre Alertes dans jobA1 : ton adresse y est créée.");
    show("al-mark", false);
    show("al-row", false);
    show("al-hint", false);
    return true;
  }
  $("al-address").textContent = alertAddress;
  show("al-row");
  const allowed = slug !== "linkedin" || fillLinkedIn;
  const { filled } = allowed ? await alertForm(rules, alertAddress) : { filled: false };
  // La coche seulement quand c'est fait (rempli ou copié).
  show("al-mark", filled);
  if (filled) {
    alertText("Adresse jobA1 remplie", `Vérifie le formulaire sur ${rules.name}, puis valide-le toi-même.`);
    show("al-hint");
  } else if (!allowed) {
    // LinkedIn, par défaut : l'adresse copiée, à coller.
    const copied = await copyAddress();
    show("al-mark", copied);
    alertText(
      copied ? "Adresse jobA1 copiée" : "Copie ton adresse jobA1",
      `Colle-la dans le champ e-mail du formulaire ${rules.name}, puis valide-le toi-même.`,
    );
    show("al-hint", false);
  } else {
    alertText("Copie ton adresse jobA1", `Le champ e-mail du formulaire ${rules.name} n’a pas été trouvé.`);
    show("al-hint");
  }
  return true;
}

// --- L'alerte jobup suivie (section 42, ExtAlerte*) -----------------------------------------
// La liste en 4 étapes : formulaire rempli, « Créer l'alerte » à cliquer, code, « Confirmer » à
// cliquer. jobA1 remplit et colle ; la personne clique sur jobup. Le fond suit l'onglet (le
// panneau se ferme dès qu'on clique dans la page) ; l'étape revient ici à chaque ouverture.
// Le code n'est jamais gardé : lu sur la plateforme quand il faut l'afficher, oublié avec le
// panneau.

let jobupCode = "";

// La recherche, lue dans l'adresse de la page ouverte par jobA1 (« ?term=DevOps&location=Lausanne »).
function searchSummary(url) {
  try {
    const params = new URL(url).searchParams;
    const words = (params.get("term") || "").trim();
    const place = (params.get("location") || "").trim();
    const radius = (params.get("radius") || "").trim();
    // Sans lieu, jobup cherche dans tout le pays (option B du 17.11).
    const where = !place ? "Toute la Suisse" : /^\d+$/.test(radius) ? `${place} et ${radius} km` : place;
    return `${[words, where].filter(Boolean).join(" · ")}, adresse jobA1`;
  } catch {
    return "Adresse jobA1";
  }
}

async function flowState() {
  try {
    const flow = await chrome.runtime.sendMessage({ type: "alert-flow", tabId: tab.id });
    return typeof flow?.step === "string" ? flow : null;
  } catch {
    return null;
  }
}

async function showJobupFlow() {
  const flow = await flowState();
  if (!flow || flow.step === "filled") return false;
  await renderJobup(flow);
  return true;
}

async function startJobupAlert(rules) {
  setSite(tab.url, "jobup.ch · Créer une alerte");
  view("alerte-jobup");
  say("aj-error", "");
  try {
    ({ address: alertAddress } = await (await call("/api/extension/alerts")).json());
  } catch (error) {
    alertAddress = null;
    if (error.status === 404) say("aj-error", "Mets ta plateforme jobA1 à jour pour remplir les alertes.");
    else say("aj-error", shown(error, "Plateforme injoignable."));
  }
  if (!alertAddress && !$("aj-error").textContent) say("aj-error", "Pas encore d’adresse jobA1 : ouvre Alertes dans jobA1, ton adresse y est créée.");
  const { filled } = alertAddress ? await alertForm(rules, alertAddress) : { filled: false };
  const summary = searchSummary(tab.url);
  const flow = (await chrome.runtime.sendMessage({ type: "alert-track", tabId: tab.id, summary, emailEmpty: !filled }).catch(() => null)) ?? {};
  await renderJobup({ step: "filled", summary, emailEmpty: !filled, ...(typeof flow.step === "string" ? flow : {}) });
  return true;
}

function stepRow(n, state) {
  const row = $(`aj-${n}`);
  row.classList.toggle("done", state === "done");
  if (state === "current") row.setAttribute("aria-current", "step");
  else row.removeAttribute("aria-current");
}

function showJobupCode(code) {
  const box = $("aj-code");
  box.replaceChildren(...[...code].map((digit) => Object.assign(document.createElement("span"), { textContent: digit })));
  box.setAttribute("aria-label", `Code ${code.split("").join(" ")}`);
  show("aj-code", Boolean(code));
}

async function readCode() {
  try {
    const { code } = await (await call("/api/extension/codes?site=jobup")).json();
    return typeof code?.code === "string" ? code.code : "";
  } catch {
    return "";
  }
}

async function renderJobup(flow) {
  setSite(tab.url, "jobup.ch · Créer une alerte");
  view("alerte-jobup");
  const step = flow.step;
  const created = step === "created";
  show("aj-steps", !created);
  show("aj-done", created);
  show("aj-open", created);
  $("aj-summary").textContent = flow.summary || "Adresse jobA1";
  stepRow(1, "done");
  stepRow(2, step === "filled" ? "current" : "done");
  stepRow(3, step === "filled" ? "todo" : step === "code-pasted" ? "done" : "current");
  stepRow(4, step === "code-pasted" ? "current" : "todo");
  $("aj-2-title").textContent = step === "filled" ? "Clique sur « Créer l’alerte » sur jobup" : "Alerte envoyée à jobup";
  show("aj-2-sub", step === "filled");
  $("aj-3-title").textContent =
    step === "code-pasted" ? "Code collé dans jobup" : step === "fallback" ? "Code reçu, à coller toi-même" : "Code de confirmation";
  show("aj-3-sub", step === "filled");
  show("aj-wait", step === "sent");
  show("aj-warn", step === "fallback");
  show("aj-copy-code", step === "fallback");
  show("aj-4-sub", step === "code-pasted");
  show("aj-copy-address", step === "filled" && Boolean(alertAddress));
  jobupCode = step === "code-pasted" || step === "fallback" ? await readCode() : "";
  showJobupCode(jobupCode);
}

async function copyJobupCode() {
  if (!jobupCode) return;
  try {
    await navigator.clipboard.writeText(jobupCode);
    $("aj-copy-label").textContent = "Code copié";
  } catch {
    say("aj-error", "Copie impossible : recopie le code à la main.");
  }
}

async function copyJobupAddress() {
  try {
    await navigator.clipboard.writeText(alertAddress);
    $("aj-copy-address").textContent = "Adresse copiée";
  } catch {
    say("aj-error", "Copie impossible.");
  }
}

// Le fond annonce une nouvelle étape pendant que le panneau est ouvert.
chrome.runtime.onMessage?.addListener((message) => {
  if (message?.type !== "alert-changed" || message.tabId !== tab?.id || current !== "alerte-jobup") return;
  flowState().then((flow) => flow && renderJobup(flow));
});

// « J'ai créé l'alerte » : comme le bouton de l'assistant des alertes.
async function alertCreated() {
  say("al-error", "");
  $("al-created").disabled = true;
  try {
    await call(`/api/extension/alerts/${alertSlug}`, { method: "PUT" });
    $("al-done-title").textContent = `Alerte ${globalThis.jobA1AlertSelectors[alertSlug].name} enregistrée`;
    show("al-todo", false);
    show("al-done");
  } catch (error) {
    say("al-error", shown(error, "Plateforme injoignable."));
  } finally {
    $("al-created").disabled = false;
  }
}

// --- Transfert Gmail (docs/142 §5) ---------------------------------------------------------
// Un parcours guidé : l'adresse de transfert, le code de Gmail, puis un filtre pour les seules
// alertes des trois sites. Jamais de transfert de tout le courrier. L'extension ne lit rien dans
// Gmail : elle ouvre ses réglages dans un onglet, la personne fait elle-même chaque étape.

const GMAIL_STEPS = ["gm-start", "gm-address", "gm-code", "gm-filter", "gm-ready", "gm-warning"];
const CODE_POLL_MS = 5000;
const CODE_WAIT_MS = 2 * 60 * 1000;
let gmailAddress = null;
let codeTimer = null;

function isGmail(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && hostname === "mail.google.com";
  } catch {
    return false;
  }
}

function gmailStep(id) {
  for (const step of GMAIL_STEPS) show(step, step === id);
  clearTimeout(codeTimer);
  if (["gm-address", "gm-code", "gm-filter", "gm-ready"].includes(id)) chrome.storage.local.set({ gmailStep: id });
  if (id === "gm-code") waitForCode();
}

async function copyText(value, button, done = "Copié") {
  try {
    await navigator.clipboard.writeText(value);
    $(button).textContent = done;
  } catch {
    // Le presse-papiers refusé : le texte reste affiché, à sélectionner.
  }
}

// L'adresse jobA1 et un éventuel « Vérifie ton filtre Gmail » encore non vu.
async function startGmail() {
  setSite(tab?.url || "https://mail.google.com/", "mail.google.com · Transfert");
  view("gmail");
  say("gm-error", "");
  $("gm-copy-address").textContent = "Copier";
  $("gm-copy-query").textContent = "Copier";
  const { gmailStep: saved, gmailWarningSeen } = await chrome.storage.local.get(["gmailStep", "gmailWarningSeen"]);
  let warning = null;
  try {
    const body = await (await call("/api/extension/alerts")).json();
    gmailAddress = body.address;
    warning = body.filter_warning_at;
  } catch (error) {
    gmailAddress = null;
    say("gm-error", error.status === 404 ? "Mets ta plateforme jobA1 à jour pour transférer tes alertes." : shown(error, "Plateforme injoignable."));
  }
  $("gm-address-value").textContent = gmailAddress || "";
  $("gm-forward-to").textContent = gmailAddress || "ton adresse jobA1";
  $("gm-added").disabled = !gmailAddress;
  if (warning && (!gmailWarningSeen || warning > gmailWarningSeen)) {
    chrome.storage.local.set({ gmailWarningSeen: warning });
    gmailStep("gm-warning");
    return;
  }
  if (!gmailAddress) {
    gmailStep("gm-address");
    return;
  }
  gmailStep(GMAIL_STEPS.includes(saved) ? saved : "gm-start");
}

function showCode(code) {
  $("gm-code-title").textContent = "Colle ce code dans Gmail";
  $("gm-code-text").textContent = "Gmail l’a envoyé à ton adresse jobA1. jobA1 ne lit rien d’autre de cet e-mail.";
  $("gm-code-value").textContent = code.replace(/(\d{3})(?=\d)/g, "$1 ");
  $("gm-code-note").textContent = "Dans Gmail, colle-le sous « Transfert », puis clique sur « Valider ».";
  show("gm-wait", false);
  show("gm-code-row");
  $("gm-validated").disabled = false;
}

// Le code arrive dans la boîte jobA1 : le relevé rapide, puis une question toutes les 5 s.
async function waitForCode() {
  $("gm-code-title").textContent = "Le code de Gmail";
  $("gm-code-text").textContent = "Gmail envoie un code de confirmation à ton adresse jobA1. Il s’affichera ici.";
  $("gm-code-note").textContent = "Rien après deux minutes ? Vérifie l’adresse collée à l’étape 1.";
  $("gm-copy-code").textContent = "Copier";
  show("gm-wait");
  show("gm-code-row", false);
  $("gm-validated").disabled = true;
  const until = Date.now() + CODE_WAIT_MS;
  try {
    await call("/api/extension/codes/expect", { method: "POST" });
  } catch {
    // Le relevé rapide refusé (trop souvent) : la collecte habituelle le trouvera.
  }
  const poll = async () => {
    if (current !== "gmail" || $("gm-code").hidden) return;
    try {
      const { code } = await (await call("/api/extension/codes?site=gmail")).json();
      if (code) {
        showCode(code.code);
        return;
      }
    } catch {
      // Injoignable un instant : on redemande.
    }
    // Passé deux minutes, la personne peut continuer (code déjà validé, ou recopié ailleurs).
    if (Date.now() > until) $("gm-validated").disabled = false;
    codeTimer = setTimeout(poll, CODE_POLL_MS);
  };
  await poll();
}

function gmailReady() {
  chrome.storage.local.set({ gmailStep: "gm-ready" });
  gmailStep("gm-ready");
}

// --- Envoyer une annonce (docs/142 §3) ---------------------------------------------------

let annonce = null; // l'annonce lue au clic sur « Envoyer », gardée pour « C'est bien cette offre ? »
let knownId = null;

// À l'ouverture : le titre, l'entreprise et le lieu seulement, pour la carte. Rien ne part.
async function probeAnnonce() {
  try {
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: globalThis.jobA1Annonce, args: [false] });
    return result && typeof result.title === "string" ? result : null;
  } catch {
    return null;
  }
}

function showAnnonce(ad) {
  annonce = null;
  knownId = null;
  $("an-title").textContent = ad.title || tab.title || "";
  $("an-meta").textContent = [ad.company, ad.location].filter(Boolean).join(" · ");
  show("an-meta", Boolean($("an-meta").textContent));
  show("an-idle");
  show("an-confirm", false);
  show("an-done", false);
  view("annonce");
}

const text300 = (v) => (typeof v === "string" ? v.slice(0, 300) : "");

// « Envoyer à jobA1 » : seulement maintenant, le texte de l'annonce est lu, puis envoyé.
async function readAnnonce() {
  const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: globalThis.jobA1Annonce, args: [true] });
  if (!result || typeof result.text !== "string" || !result.text.trim()) {
    throw new Said("Je ne trouve pas le texte de l'annonce : ouvre l'annonce elle-même, puis réessaie.");
  }
  const page = { url: String(result.url || tab.url).slice(0, 2000), text: result.text.slice(0, 40000) };
  // Sans balisage, le titre et l'entreprise sont lus par jobA1 dans le texte.
  if (result.kind !== "text") Object.assign(page, { title: text300(result.title), company: text300(result.company), location: text300(result.location) });
  return page;
}

function frenchDay(iso) {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("fr-CH", { day: "numeric", month: "long", ...(sameYear ? {} : { year: "numeric" }) });
}

function noteText(answer) {
  return answer.score == null ? null : `${answer.score}, ${answer.label}`;
}

function showDone(answer) {
  const note = noteText(answer);
  let title;
  let text;
  if (answer.outcome === "added") {
    title = "Offre ajoutée";
    text = note
      ? `Note : ${note}. Elle t’attend dans Candidatures › Nouvelles.`
      : "Elle t’attend dans Candidatures › Nouvelles. Sa note arrive dans un moment.";
  } else if (answer.filled.includes("description")) {
    title = "Annonce ajoutée à ton offre";
    text = note ? `Note refaite sur l’annonce complète : ${note}.` : "Sa note sera refaite dans un moment.";
  } else {
    title = "Offre déjà complète";
    text = note ? `Ton offre avait déjà le texte de l’annonce. Note : ${note}.` : "Ton offre avait déjà le texte de l’annonce.";
  }
  $("an-done-title").textContent = title;
  $("an-done-text").textContent = text;
  $("an-open").href = `${config.base}/candidatures/offres?offre=${answer.offer_id}`;
  show("an-idle", false);
  show("an-confirm", false);
  show("an-done");
}

function showConfirm(known) {
  knownId = known.id;
  const who = known.company ? `${known.title} chez ${known.company}` : known.title;
  const from = known.site ? ` par une alerte ${known.site}` : "";
  $("an-known").textContent = `${who}, reçue le ${frenchDay(known.received_at)}${from}.`;
  show("an-idle", false);
  show("an-confirm");
}

async function sendAnnonce(choice = null) {
  const button = choice === null ? $("an-send") : choice === "fill" ? $("an-yes") : $("an-new");
  const errorId = choice === null ? "an-error" : "an-confirm-error";
  const label = button.textContent;
  say(errorId, "");
  for (const b of ["an-send", "an-yes", "an-new"]) $(b).disabled = true;
  button.textContent = "Envoi…";
  try {
    annonce ??= await readAnnonce();
    const body = { ...annonce, ...(choice ? { choice, offer_id: choice === "fill" ? knownId : null } : {}) };
    const answer = await (await call("/api/extension/announce", { method: "POST", body: JSON.stringify(body) })).json();
    if (answer.outcome === "confirm") showConfirm(answer.known);
    else showDone(answer);
  } catch (error) {
    // Plateforme d'avant la 0.60 (docs/71 §5).
    if (error.status === 404) say(errorId, "Mets ta plateforme jobA1 à jour pour envoyer une annonce.");
    else say(errorId, shown(error, "Plateforme injoignable."));
  } finally {
    for (const b of ["an-send", "an-yes", "an-new"]) $(b).disabled = false;
    button.textContent = label;
  }
}

// --- Candidature -------------------------------------------------------------------------

function renderOffer(offer) {
  const box = $("offer");
  box.replaceChildren();
  if (!offer) return;
  const title = document.createElement("div");
  title.className = "offer-title";
  title.textContent = offer.title;
  const company = document.createElement("div");
  company.className = "offer-company";
  company.textContent = offer.company || "";
  box.append(title, company);
  if (offer.applied) {
    const note = document.createElement("div");
    note.className = "applied";
    note.textContent = "Candidature déjà enregistrée dans ton Suivi.";
    box.append(note);
  }
}



function renderChoices(choices) {
  const select = $("choices");
  select.replaceChildren();
  const hint = document.createElement("option");
  hint.textContent = "Quelle candidature ?";
  hint.value = "";
  select.append(hint);
  for (const choice of choices) {
    const option = document.createElement("option");
    option.value = String(choice.id);
    option.textContent = `${choice.title} · ${choice.company || "?"}`;
    select.append(option);
  }
  show("choices");
  $("fill").disabled = true;
}

// Onglet à remplir : celui d'où le panneau est ouvert. `?onglet=<début de l'adresse>` désigne
// un autre onglet quand popup.html est ouvert dans un onglet (tests automatiques, dépannage).
async function targetTab() {
  const wanted = new URLSearchParams(location.search).get("onglet");
  if (wanted) {
    const tabs = await chrome.tabs.query({});
    const found = tabs.find((t) => t.url?.startsWith(wanted));
    if (found) return found;
  }
  const [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  return active;
}


// --- Remplir -----------------------------------------------------------------------------

function line(text, className) {
  const p = document.createElement("p");
  p.textContent = text;
  if (className) p.className = className;
  return p;
}

async function fill() {
  say("error", "");
  $("fill").disabled = true;
  $("fill").textContent = "Remplissage…";
  try {
    const data = await (await call(`/api/extension/offers/${offerId}`)).json();
    const files = {};
    if (data.has_cv) files.cv = { name: data.cv_filename, base64: await base64(`/api/extension/offers/${offerId}/cv.pdf`) };
    if (data.has_letter) {
      files.letter = { name: data.letter_filename, base64: await base64(`/api/extension/offers/${offerId}/letter.pdf`) };
    }
    const payload = { identity: data.identity, letterText: data.letter_text, files };
    const target = { tabId: tab.id, allFrames: true };
    await chrome.scripting.executeScript({ target, files: ["fill.js"] });
    const results = await chrome.scripting.executeScript({
      target,
      func: (input) => globalThis.jobbotFill.fill(input),
      args: [payload],
    });
    const filled = [];
    const todo = [];
    const frames = [];
    frameQuestions = [];
    for (const { frameId, result } of results) {
      if (!result) continue;
      filled.push(...result.filled);
      todo.push(...result.todo);
      frames.push(...result.frames);
      for (const q of result.questions) frameQuestions.push({ frameId, ...q });
    }
    renderReport([...new Set(filled)], [...new Set(todo)], [...new Set(frames)]);
    show("sent");
  } catch (error) {
    say("error", shown(error));
  } finally {
    $("fill").disabled = false;
    $("fill").textContent = "Remplir à nouveau";
  }
}

function renderReport(filled, todo, frames) {
  const report = $("report");
  report.replaceChildren();
  report.append(
    line(filled.length ? `${filled.length} champ(s) rempli(s), encadrés en violet : ${filled.join(", ")}.` : "Aucun champ reconnu sur cette page.", filled.length ? "ok" : ""),
  );
  if (todo.length) report.append(line(`À remplir toi-même (en orange) : ${todo.join(", ")}.`, "todo"));
  report.append(line("Vérifie tout, puis envoie depuis le site."));
  show("report");

  const box = $("questions");
  box.replaceChildren();
  for (const q of frameQuestions) {
    const item = document.createElement("div");
    item.className = "question";
    const label = document.createElement("span");
    label.textContent = q.label;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = "Proposer une réponse";
    button.addEventListener("click", () => propose(q, button));
    item.append(label, button);
    box.append(item);
  }
  show("questions", frameQuestions.length > 0);

  const framesBox = $("frames");
  framesBox.replaceChildren();
  for (const url of frames.slice(0, 2)) {
    const p = line("Le formulaire est peut-être dans un cadre d'un autre site : ");
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "l'ouvrir dans un onglet";
    p.append(a, document.createTextNode(", puis clique à nouveau sur l'icône."));
    p.className = "hint";
    framesBox.append(p);
  }
  show("frames", frames.length > 0);
}

async function propose(question, button) {
  button.disabled = true;
  button.textContent = "Rédaction…";
  try {
    const { text, missing = [] } = await (
      await call("/api/extension/answer", {
        method: "POST",
        body: JSON.stringify({ offer_id: offerId, question: question.label }),
      })
    ).json();
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [question.frameId] },
      func: (key, value) => globalThis.jobbotFill.setAnswer(key, value),
      args: [question.key, text],
    });
    // Ce que la personne doit ajouter elle-même (une information absente de son profil) : dit sur
    // le bouton, sans nouvel élément dans la fenêtre (signes d'écriture IA, 16.12.2026).
    button.textContent = missing.length
      ? `Réponse insérée, à compléter : ${missing.join(", ")}`
      : "Réponse insérée : relis-la";
  } catch (error) {
    button.disabled = false;
    button.textContent = "Proposer une réponse";
    say("error", shown(error));
  }
}

async function sent() {
  say("error", "");
  try {
    const result = await (
      await call(`/api/extension/offers/${offerId}/sent`, { method: "POST", body: JSON.stringify({ url: tab.url }) })
    ).json();
    say("message", `Candidature enregistrée dans ton Suivi (${result.orp_month}).`);
    show("sent", false);
  } catch (error) {
    say("error", shown(error));
  }
}

// --- Les codes des sites (docs/112) --------------------------------------------------------

// Les pages de connexion où un site demande le code envoyé à l'adresse jobA1.
const CODE_HOSTS = ["auth.jobup.ch", "auth.jobs.ch"];
const codeOrigins = () => CODE_HOSTS.map((host) => `https://${host}/*`);

function isCodePage(url) {
  try {
    const parsed = new URL(url);
    return CODE_HOSTS.includes(parsed.hostname) && /challenge|verif|code/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

async function watchCode() {
  // jobup : le code est rempli, la personne clique elle-même (section 42, règle 1).
  const jobup = new URL(tab.url).hostname === "auth.jobup.ch";
  say("codes-message", `J'attends le code : il sera rempli ici dès qu'il arrive${jobup ? ". Clique ensuite toi-même sur « Continuer »." : ", puis « Continuer »."}`);
  show("codes-allow", false);
  const filled = await chrome.runtime.sendMessage({ type: "watch-code", tabId: tab.id, url: tab.url });
  say("codes-message", filled ? "Code rempli." : "Pas de code arrivé : recopie-le depuis la page Alertes de jobA1.");
}

async function startCodes() {
  view("codes");
  if (await chrome.permissions.contains({ origins: codeOrigins() })) await watchCode();
}

// L'accès aux pages du code, une fois : ensuite le code est rempli sans ouvrir le panneau.
async function allowCodes() {
  say("codes-error", "");
  const granted = await chrome.permissions.request({ origins: codeOrigins() });
  if (!granted) {
    say("codes-error", "Accès refusé : recopie le code depuis la page Alertes de jobA1.");
    return;
  }
  await watchCode();
}

function isJobRoom(url) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === "https:" && (hostname === "job-room.ch" || hostname.endsWith(".job-room.ch"));
  } catch {
    return false;
  }
}

// La fenêtre de Job-Room (maquette du 1.12, ExtJobRoom et ExtJobRoomFin) : le mois le plus ancien
// qui a des recherches à remplir, « N sur M », la liste dans une carte, puis « Remplir la suivante ».
// « Remplie » n'est pas « déclarée » : jobA1 ne sait pas si tu as sauvegardé sur Job-Room. Les
// recherches remplies (leurs seuls identifiants) restent dans ce navigateur ; la déclaration se
// marque dans jobA1. La ligne en cours est retenue par onglet, le temps de la session : la fenêtre
// se ferme dès que tu cliques dans Job-Room.
const MONTH_NAMES = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
let jrMonths = [];
let jrMonth = null;
let jrCurrent = null;
let jrFilled = new Set();
let jrOpen = false;
let jrTodo = [];

const monthName = (month) => MONTH_NAMES[Number(month.slice(5, 7)) - 1] || month;
const shortDay = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-CH", { day: "numeric", month: "short" });
const jrDone = (item) => item.declared || jrFilled.has(item.id);
const currentKey = () => `jobRoomCurrent-${tab?.id}`;

async function loadJobRoomMemory() {
  const { jobRoomFilled } = await chrome.storage.local.get(["jobRoomFilled"]);
  jrFilled = new Set(Array.isArray(jobRoomFilled) ? jobRoomFilled.filter(Number.isInteger) : []);
  try {
    const saved = (await chrome.storage.session.get(currentKey()))[currentKey()];
    jrCurrent = Number.isInteger(saved) ? saved : null;
  } catch {
    jrCurrent = null;
  }
}

// Seuls les identifiants des mois encore ouverts sont gardés : la liste ne grandit pas.
function saveJobRoomMemory() {
  const known = new Set(jrMonths.flatMap((m) => m.items.map((i) => i.id)));
  chrome.storage.local.set({ jobRoomFilled: [...jrFilled].filter((id) => known.has(id)) });
  try {
    chrome.storage.session.set({ [currentKey()]: jrCurrent }).catch(() => {});
  } catch {
    // Sans stockage de session : la ligne en cours n'est pas retrouvée à la réouverture.
  }
}

function badge(content, kind) {
  const span = document.createElement("span");
  span.className = `jr-num ${kind}`;
  span.setAttribute("aria-hidden", "true");
  if (kind === "done") span.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  else span.textContent = String(content);
  return span;
}

function itemText(item, dated) {
  const box = document.createElement("div");
  box.className = "jr-text";
  const title = document.createElement("span");
  title.className = "jr-title";
  title.textContent = `${item.company} · ${item.job_title}`;
  box.append(title);
  if (dated) {
    const date = document.createElement("span");
    date.className = "jr-date";
    date.textContent = shortDay(item.sent_at);
    box.append(date);
  }
  return box;
}

function copyRow(label, value) {
  const row = document.createElement("div");
  row.className = "copy-row todo";
  const text = document.createElement("span");
  text.textContent = value ? `${label} : ${value}` : label;
  row.append(text);
  if (value) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "link";
    button.textContent = "Copier";
    button.addEventListener("click", async () => {
      await navigator.clipboard.writeText(value);
      button.textContent = "Copié";
    });
    row.append(button);
  }
  return row;
}

function renderJobRoom() {
  const items = jrMonth.items;
  const total = items.length;
  const doneCount = items.filter(jrDone).length;
  const next = items.find((i) => !jrDone(i) && i.id !== jrCurrent);
  if (!next && doneCount === total) {
    showJobRoomEnd();
    return;
  }
  show("jr-run");
  show("jr-end", false);
  show("jr-bilan", false);
  $("jr-month").textContent = monthName(jrMonth.month);
  $("jr-ratio").textContent = `${doneCount} sur ${total}`;
  const bar = $("jr-bar");
  bar.setAttribute("aria-valuenow", String(doneCount));
  bar.setAttribute("aria-valuemax", String(total));
  $("jr-bar-fill").style.width = `${total ? Math.round((doneCount / total) * 100) : 0}%`;

  const list = $("jr-list");
  list.replaceChildren();
  const filled = items.filter((i) => jrDone(i) && i.id !== jrCurrent);
  if (filled.length) {
    const li = document.createElement("li");
    li.className = "jr-group";
    const label = document.createElement("b");
    label.textContent = `${filled.length} ${filled.length > 1 ? "remplies" : "remplie"}`;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "jr-see";
    toggle.textContent = jrOpen ? "Masquer" : "Voir";
    toggle.setAttribute("aria-expanded", String(jrOpen));
    toggle.setAttribute("aria-controls", "jr-list");
    toggle.addEventListener("click", () => {
      jrOpen = !jrOpen;
      renderJobRoom();
      $("jr-list").querySelector(".jr-see")?.focus();
    });
    li.append(badge("", "done"), label, toggle);
    list.append(li);
    // Toucher une recherche remplie la rouvre et la remplit de nouveau.
    if (jrOpen) {
      for (const item of filled) {
        const row = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "jr-row jr-again";
        button.setAttribute("aria-label", `Remplir de nouveau : ${item.company} · ${item.job_title}`);
        button.append(badge("", "done"), itemText(item, true));
        button.addEventListener("click", () => fillJobRoom(item.id));
        row.append(button);
        list.append(row);
      }
    }
  }
  items.forEach((item, index) => {
    if (item.id === jrCurrent) {
      const li = document.createElement("li");
      li.className = "jr-current";
      li.setAttribute("aria-current", "step");
      const text = itemText(item, false);
      const sub = document.createElement("span");
      sub.className = "jr-sub";
      sub.textContent = "Remplie. Vérifie puis clique « Sauvegarder » sur Job-Room.";
      text.append(sub);
      // Ce que jobA1 n'a pas pu remplir, à faire toi-même (docs/70 §5) : en orange sur la page.
      if (jrTodo.length) {
        text.append(line("À faire toi-même (en orange) :", "jr-sub"));
        for (const todo of jrTodo) text.append(copyRow(todo.label, todo.value));
      }
      li.append(badge(index + 1, "current"), text);
      list.append(li);
    } else if (!jrDone(item)) {
      const li = document.createElement("li");
      li.className = "jr-row";
      li.append(badge(index + 1, "todo"), itemText(item, true));
      list.append(li);
    }
  });
  const fillButton = $("jr-fill");
  fillButton.textContent = `Remplir la suivante · ${next.company}`;
  fillButton.dataset.id = String(next.id);
  fillButton.disabled = false;
}

function showJobRoomEnd() {
  const total = jrMonth.items.length;
  show("jr-run", false);
  show("jr-end");
  show("jr-bilan");
  $("jr-end-title").textContent = `${total} sur ${total} remplies`;
}

async function startJobRoom() {
  setSite(tab?.url, "job-room.ch · Recherches d’emploi");
  view("job-room");
  for (const id of ["jr-run", "jr-end", "jr-bilan", "jr-empty"]) show(id, false);
  try {
    const body = await (await call("/api/extension/job-room")).json();
    jrMonths = Array.isArray(body.months) ? body.months : [];
    await loadJobRoomMemory();
    if (!jrMonths.length) {
      say("jr-empty", "Tout est déclaré pour ce mois et le précédent.");
      return;
    }
    // Le plus ancien mois qui a encore des recherches à remplir ; sinon, le dernier (fin).
    jrMonth = jrMonths.find((m) => m.items.some((i) => !jrDone(i))) ?? jrMonths[jrMonths.length - 1];
    if (!jrMonth.items.some((i) => i.id === jrCurrent)) jrCurrent = null;
    renderJobRoom();
    $("jr-list").querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" });
  } catch (error) {
    // Extension mise à jour par la boutique, plateforme d'avant la 0.57 (docs/71 §5).
    if (error.status === 404) say("jr-empty", "Mets ta plateforme jobA1 à jour (0.57 ou plus) pour remplir Job-Room.");
    else say("jr-empty", shown(error));
  }
}

async function fillJobRoom(id) {
  say("jr-error", "");
  say("jr-message", "");
  const button = $("jr-fill");
  button.disabled = true;
  const label = button.textContent;
  button.textContent = "Remplissage…";
  try {
    const data = await (await call(`/api/extension/applications/${id}/job-room`)).json();
    // Dans la page elle-même (« MAIN ») : depuis l'espace isolé de l'extension, Firefox ne
    // laisse pas Job-Room (Angular) voir la saisie ; les champs restaient vides (docs/70,
    // complément 0.57.1). Le script ne reçoit que la candidature à saisir.
    const [{ result: raw }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: globalThis.jobbotFillJobRoom,
      args: [data],
    });
    // Le rapport vient de la page : seulement des textes, en nombre borné.
    const text = (v) => (typeof v === "string" ? v.slice(0, 200) : "");
    if (raw?.form !== true) {
      say("jr-message", "Ouvre dans Job-Room le formulaire pour saisir une recherche d'emploi, puis clique à nouveau.");
      button.textContent = label;
      button.disabled = false;
      return;
    }
    jrTodo = (Array.isArray(raw.todo) ? raw.todo : []).slice(0, 40).map((t) => ({ label: text(t?.label), value: text(t?.value) }));
    jrFilled.add(id);
    jrCurrent = id;
    jrOpen = false;
    saveJobRoomMemory();
    renderJobRoom();
    $("jr-list").querySelector('[aria-current="step"]')?.scrollIntoView({ block: "nearest" });
  } catch (error) {
    say("jr-error", shown(error));
    button.textContent = label;
    button.disabled = false;
  }
}

$("jr-fill").addEventListener("click", (event) => {
  const id = Number(event.currentTarget.dataset.id);
  if (id) fillJobRoom(id);
});
$("jr-bilan").addEventListener("click", () => {
  if (config.base) chrome.tabs.create({ url: `${config.base}/bilan/orp?mois=${encodeURIComponent(jrMonth?.month ?? "")}` });
});


$("gear").addEventListener("click", toggleSettings);
$("an-send").addEventListener("click", () => sendAnnonce());
$("al-copy").addEventListener("click", copyAddress);
$("al-created").addEventListener("click", alertCreated);
$("aj-copy-code").addEventListener("click", copyJobupCode);
$("aj-copy-address").addEventListener("click", copyJobupAddress);
$("gm-begin").addEventListener("click", () => gmailStep("gm-address"));
$("gm-added").addEventListener("click", () => gmailStep("gm-code"));
$("gm-validated").addEventListener("click", () => gmailStep("gm-filter"));
$("gm-filtered").addEventListener("click", gmailReady);
$("gm-review").addEventListener("click", () => gmailStep("gm-filter"));
$("gm-copy-address").addEventListener("click", () => copyText(gmailAddress, "gm-copy-address", "Copiée"));
$("gm-copy-code").addEventListener("click", () => copyText($("gm-code-value").textContent.replace(/\s/g, ""), "gm-copy-code"));
$("gm-copy-query").addEventListener("click", () => copyText($("gm-query").textContent, "gm-copy-query"));
$("gmail-row").addEventListener("click", () => startGmail());
$("linkedin-fill").addEventListener("change", (event) => {
  fillLinkedIn = event.target.checked;
  chrome.storage.local.set({ fillLinkedIn });
});
$("an-yes").addEventListener("click", () => sendAnnonce("fill"));
$("an-new").addEventListener("click", () => sendAnnonce("new"));
$("signin-go").addEventListener("click", signIn);
$("codes-allow").addEventListener("click", allowCodes);
$("link").addEventListener("click", linkFromSettings);
$("authorize").addEventListener("click", authorize);
$("unlink").addEventListener("click", unlink);
$("fill").addEventListener("click", fill);
$("sent").addEventListener("click", sent);
for (const a of document.querySelectorAll(".open-app")) a.addEventListener("click", openApp);
$("choices").addEventListener("change", (event) => {
  offerId = Number(event.target.value) || null;
  $("fill").disabled = !offerId;
});

// Le jeton arrive par le fond (liaison par la page de la plateforme).
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local" || !changes.token?.newValue) return;
  config = { base: changes.base?.newValue ?? config.base, token: changes.token.newValue };
  say("signin-message", "");
  say("setup-message", "");
  if (welcomeTab) view("linked");
  else await start();
});

if (welcomeTab) document.documentElement.classList.add("accueil");

export const ready = chrome.storage.local.get(["base", "token", "fillLinkedIn"]).then(async (stored) => {
  config = { base: stored.base || "", token: stored.token || "" };
  fillLinkedIn = stored.fillLinkedIn === true;
  if (welcomeTab) view(config.token ? "linked" : "signin");
  else await start();
});

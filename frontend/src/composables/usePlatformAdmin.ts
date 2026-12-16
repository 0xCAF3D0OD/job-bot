import { computed, type InjectionKey, onMounted, ref } from "vue";

import { api, type AccountOut, type PlatformOut } from "../api/client";
import type { MoreMenuItem } from "../components/MoreMenu.vue";
import { dateInList, dateWithTime } from "../lib/dates/dates";
import { onDay, plural, untilDay } from "../lib/format/format";

// L'administration de la plateforme (docs/65 §2, §4, §5), réservée à l'exploitant : l'état et les actions,
// partagés par la rubrique Administration des Réglages sur téléphone (PlatformPanel) et la page à onglets
// /administration sur ordinateur (décision de Kevin du 02.12.2026). Le contenu de PlatformPanel.vue avant la page.
export function usePlatformAdmin() {
  // Plateforme (docs/65 §2, §4, §5) : les comptes, réservé à l'exploitant. De chaque compte,
  // l'usage seulement (connexion, dépense de l'IA, offres reçues), jamais ses données.
  type Platform = PlatformOut;
  type Account = AccountOut;

  const platform = ref<Platform | null>(null);

  // Les étapes datées du test utilisateurs (30.10.2026) : pour chaque compte, le temps entre son
  // inscription et la première fois de chaque étape. Une étape et une date, aucun contenu.
  // Un trait d'union conditionnel dans les titres longs : sur téléphone, ils se coupent là plutôt que
  // de déborder (16.12.2026).
  const MILESTONES = [
    { key: "first_alert", label: "Alerte" },
    { key: "first_offer", label: "Offre" },
    { key: "first_prepared", label: "Candi\u00addature" },
    { key: "first_export", label: "Justifi\u00adcatifs" },
  ] as const;
  // Gardées jusqu'à la fin du test (décision de Kevin) : « Terminer le test » efface les dates de
  // tous les comptes et arrête l'enregistrement ; un nouveau test le rouvre.
  const endingTest = ref(false);
  async function setUserTest(open: boolean): Promise<void> {
    endingTest.value = false;
    const { data } = await api.PUT("/api/platform/user-test", { body: { open } });
    if (data) show(data);
  }
  function elapsed(from: string, to: string): string {
    const minutes = Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.round(minutes / 60);
    if (hours < 48) return `${hours} h`;
    return `${Math.round(hours / 24)} j`;
  }
  // Une case par étape (décision de Kevin du 16.12.2026) : le temps si l'étape est atteinte ;
  // « en cours » si elle a commencé sans être terminée, c'est-à-dire si l'étape d'avant est atteinte ;
  // sinon un tiret court, lu « pas encore ». La première étape n'a pas d'étape d'avant : sans date,
  // rien ne dit qu'elle a commencé, elle reste « pas encore ».
  type Milestone = NonNullable<Platform["milestones"]>[number];
  type StepCell = { key: string; state: "done" | "current" | "none"; text: string };
  function steps(row: Milestone): StepCell[] {
    return MILESTONES.map((column, index) => {
      const at = row[column.key];
      if (at) return { key: column.key, state: "done", text: elapsed(row.created_at, at) };
      const before = index > 0 && row[MILESTONES[index - 1]!.key];
      return before
        ? { key: column.key, state: "current", text: "en cours" }
        : { key: column.key, state: "none", text: "\u2013" };
    });
  }
  // Où s'arrêtent les comptes qui n'ont pas fini (docs/128 §4) : l'étape à faire, et combien.
  const STEP_TITLES = ["Critères et CV", "Alertes sur les sites d’emploi", "Première offre gardée", "Lettre et CV pour l’offre", "Candidature envoyée"];
  const stoppedAt = computed(() =>
    (platform.value?.first_steps?.stopped_at ?? [])
      .map((count, index) => ({ label: `Étape ${index + 1} · ${STEP_TITLES[index]}`, count }))
      .filter((row) => row.count > 0),
  );
  const failed = ref(false);
  // Le dernier lien créé, montré une seule fois, à transmettre soi-même.
  const link = ref<{ kind: "invite" | "reset"; username: string | null; url: string; expires: string } | null>(null);
  // Les champs chiffrés : ce qui est saisi (un nombre, ou un texte tant que le champ est vide).
  const total = ref<string | number>("");
  const caps = ref<Record<number, string | number>>({});
  // Les demandes de compte (docs/102) : l'interrupteur.
  const signupOpen = ref(false);

  function money(value: string): string {
    return Number(value).toLocaleString("fr-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function show(data: Platform | undefined): void {
    if (!data) return;
    platform.value = data;
    total.value = String(Number(data.ai_total_budget_chf));
    signupOpen.value = data.signup_open;
    caps.value = Object.fromEntries(data.accounts.map((a) => [a.id, String(Number(a.ai_budget_chf))]));
  }

  async function load(): Promise<void> {
    const { data } = await api.GET("/api/platform");
    failed.value = !data;
    show(data);
  }

  function address(token: string): string {
    return `${window.location.origin}/acces/${token}`;
  }

  async function invite(): Promise<void> {
    const { data } = await api.POST("/api/platform/invitations");
    if (!data) return;
    link.value = { kind: "invite", username: null, url: address(data.token), expires: data.expires_at };
    await load();
  }

  // Le plafond reste visible ; les actions sur le compte dans son « ⋯ » (docs/74).
  function accountItems(account: Account): MoreMenuItem[] {
    const u = account.username;
    return [
      { label: "Lien de nouveau mot de passe", test: `reset-${u}`, icon: "lock", run: () => void reset(account) },
      { label: account.suspended ? "Réactiver" : "Suspendre", test: `suspend-${u}`, icon: account.suspended ? "refresh" : "lock", run: () => void suspend(account) },
      { label: "Supprimer", test: `delete-${u}`, icon: "trash", danger: true, run: () => void remove(account) },
    ];
  }

  async function reset(account: Account): Promise<void> {
    const { data } = await api.POST("/api/platform/accounts/{account_id}/reset", {
      params: { path: { account_id: account.id } },
    });
    if (!data) return;
    link.value = { kind: "reset", username: account.username, url: address(data.token), expires: data.expires_at };
  }

  async function withdraw(id: number): Promise<void> {
    await api.DELETE("/api/platform/invitations/{link_id}", { params: { path: { link_id: id } } });
    await load();
  }

  // Suspendre, supprimer ou refuser se confirme dans la page, sous le compte (docs/108 §1).
  type Pending = { kind: "suspend" | "delete" | "refuse"; id: number; name: string };
  const confirming = ref<Pending | null>(null);
  const typedName = ref("");
  function ask(kind: Pending["kind"], id: number, name: string): void {
    confirming.value = { kind, id, name };
    typedName.value = "";
  }
  async function confirmPending(): Promise<void> {
    const pending = confirming.value;
    if (!pending) return;
    if (pending.kind === "delete" && typedName.value.trim() !== pending.name) return;
    confirming.value = null;
    const account = platform.value?.accounts.find((a) => a.id === pending.id);
    if (pending.kind === "suspend" && account) await suspend(account, true);
    else if (pending.kind === "delete" && account) await remove(account, true);
    else if (pending.kind === "refuse") await refuse(pending.id, pending.name, true);
  }
  const confirmMessage = computed(() => {
    const pending = confirming.value;
    if (!pending) return "";
    if (pending.kind === "suspend") return `Suspendre ${pending.name} ? Il ne pourra plus se connecter ; ses données restent.`;
    if (pending.kind === "refuse") return `Refuser la demande de ${pending.name} ? Elle sera effacée, avec le compte.`;
    return `Supprimer ${pending.name} et toutes ses données (offres, candidatures, documents) ? Rien ne sera gardé. Écris son identifiant pour confirmer.`;
  });

  async function suspend(account: Account, confirmed = false): Promise<void> {
    if (!account.suspended && !confirmed) return ask("suspend", account.id, account.username);
    const { data } = await api.PATCH("/api/platform/accounts/{account_id}", {
      params: { path: { account_id: account.id } },
      body: { suspended: !account.suspended },
    });
    show(data);
  }

  async function remove(account: Account, confirmed = false): Promise<void> {
    if (!confirmed) return ask("delete", account.id, account.username);
    const { data } = await api.DELETE("/api/platform/accounts/{account_id}", {
      params: { path: { account_id: account.id } },
    });
    show(data);
  }

  // L'enregistrement ligne par ligne (1.6.67, planche « 5. Réglages ») : un interrupteur ou un choix
  // s'applique tout de suite, un champ chiffré quand on le quitte. « Enregistré » sur la ligne
  // quelques secondes (message d'état, WCAG 4.1.3) ; une erreur sous le champ (WCAG 3.3.1).
  const savedRow = ref<string | null>(null);
  const rowErrors = ref<Record<string, string>>({});
  let savedTimer: ReturnType<typeof setTimeout> | null = null;

  function clearError(row: string): void {
    rowErrors.value = Object.fromEntries(Object.entries(rowErrors.value).filter(([key]) => key !== row));
  }

  function refusal(error: unknown): string {
    const detail = (error as { detail?: unknown } | undefined)?.detail;
    if (typeof detail === "string") return `${detail.charAt(0).toUpperCase()}${detail.slice(1)}.`;
    return "Refusé : vérifie la valeur.";
  }

  async function persist<T>(row: string, call: () => Promise<{ data?: T; error?: unknown }>, apply: (data: T) => void): Promise<boolean> {
    if (savedTimer) clearTimeout(savedTimer);
    savedRow.value = null;
    try {
      const { data, error } = await call();
      if (!data) {
        rowErrors.value = { ...rowErrors.value, [row]: refusal(error) };
        return false;
      }
      apply(data);
      clearError(row);
      savedRow.value = row;
      savedTimer = setTimeout(() => (savedRow.value = null), 3000);
      return true;
    } catch {
      rowErrors.value = { ...rowErrors.value, [row]: "API injoignable." };
      return false;
    }
  }

  // Un montant saisi (Vue rend un nombre pour un champ type="number") : null s'il est vide ou illisible.
  function amount(raw: unknown): number | null {
    if (raw === null || raw === undefined || String(raw).trim() === "") return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }

  // Une valeur impossible n'est pas envoyée : l'ancienne reste enregistrée, la saisie reste dans le champ.
  // Les bornes sont celles du serveur (routes/platform.py : AccountChange, PlatformSettingsIn).
  function outOfRange(row: string, value: number | null, max: number, old: string): boolean {
    if (value !== null && value >= 0 && value <= max) return false;
    savedRow.value = null;
    rowErrors.value = { ...rowErrors.value, [row]: `Entre 0 et ${max} CHF. Le ${Number(old)} reste enregistré.` };
    return true;
  }

  async function saveCap(account: Account): Promise<void> {
    const row = `account-${account.id}`;
    const value = amount(caps.value[account.id]);
    if (outOfRange(row, value, 1000, account.ai_budget_chf)) return;
    if (value === Number(account.ai_budget_chf)) return clearError(row);
    await persist(
      row,
      () => api.PATCH("/api/platform/accounts/{account_id}", {
        params: { path: { account_id: account.id } },
        body: { ai_budget_chf: value },
      }),
      show,
    );
  }

  // La formule du compte (docs/125 §5) : Plus sans paiement, tant que le paiement n'existe pas.
  async function savePlan(account: Account, plan: "essentiel" | "plus"): Promise<void> {
    await persist(
      `account-${account.id}`,
      () => api.PATCH("/api/platform/accounts/{account_id}", {
        params: { path: { account_id: account.id } },
        body: { plan },
      }),
      show,
    );
  }

  async function saveTotal(): Promise<void> {
    const stored = platform.value?.ai_total_budget_chf ?? "0";
    const value = amount(total.value);
    if (outOfRange("total", value, 10000, stored)) return;
    if (value === Number(stored)) return clearError("total");
    await persist("total", () => api.PUT("/api/platform/settings", { body: { ai_total_budget_chf: value } }), show);
  }

  // Une demande de compte (docs/102) : accepter l'active, refuser l'efface avec le compte.
  async function approve(id: number): Promise<void> {
    const { data } = await api.POST("/api/platform/accounts/{account_id}/approve", {
      params: { path: { account_id: id } },
    });
    show(data);
  }

  async function refuse(id: number, name: string, confirmed = false): Promise<void> {
    if (!confirmed) return ask("refuse", id, name);
    const { data } = await api.DELETE("/api/platform/accounts/{account_id}", {
      params: { path: { account_id: id } },
    });
    show(data);
  }

  // L'interrupteur s'applique tout de suite ; refusé, il revient où il était.
  async function saveSignup(): Promise<void> {
    const wanted = !signupOpen.value;
    signupOpen.value = wanted;
    const ok = await persist("signup", () => api.PUT("/api/platform/settings", { body: { signup_open: wanted } }), show);
    if (!ok) signupOpen.value = !wanted;
  }

  // Les mentions de la page « Protection des données » (décision de Kevin du 2.12.2026, 11 h 50) : le responsable
  // du traitement (nLPD art. 19 al. 2, obligatoire) et le contact affiché dans l'aide (facultatif : sinon le
  // responsable). Le téléphone garde un seul champ, celui du responsable, enregistré quand on le quitte.
  const responsable = ref("");
  const contactAffiche = ref("");
  const mentions = ref("");

  function showPrivacy(data: { responsable_traitement?: string | null; contact_affiche?: string | null }): void {
    responsable.value = data.responsable_traitement ?? "";
    contactAffiche.value = data.contact_affiche ?? "";
    mentions.value = responsable.value;
  }

  async function loadMentions(): Promise<void> {
    const { data } = await api.GET("/api/privacy");
    if (data) showPrivacy(data);
  }

  // Enregistre un des deux champs, l'autre gardant sa valeur. Le responsable vide ne part pas (le serveur le refuse
  // aussi) : à l'écran de le dire.
  async function savePrivacy(row: string, field: "responsable" | "contact", value: string): Promise<boolean> {
    const body = {
      responsable_traitement: field === "responsable" ? value.trim() : responsable.value,
      contact_affiche: field === "contact" ? value.trim() : contactAffiche.value,
    };
    if (!body.responsable_traitement) return false;
    return persist(row, () => api.PUT("/api/privacy", { body }), showPrivacy);
  }

  async function saveMentions(): Promise<void> {
    if (mentions.value.trim() === responsable.value.trim()) return clearError("mentions");
    if (!mentions.value.trim()) {
      rowErrors.value = { ...rowErrors.value, mentions: "Obligatoire." };
      return;
    }
    await savePrivacy("mentions", "responsable", mentions.value);
  }

  onMounted(async () => {
    await load();
    await loadMentions();
  });

  // La phrase d'un compte : son état, sa connexion, son usage du mois ; jamais ses données.
  function accountLine(account: Account): string {
    const state = [account.suspended ? "Suspendu" : "", account.has_password ? "" : "Sans mot de passe"].filter(Boolean);
    const login = account.last_login_at ? `connecté ${onDay(account.last_login_at)}` : "jamais connecté";
    // Prompt du 10 novembre (PR 20, point 6) : la dépense seule, le plafond est dans son champ juste dessous.
    const usage = `IA ${money(account.month_spend_chf)} CHF utilisés ce mois`;
    const offers = plural(account.month_offers, "offre reçue", "offres reçues", "aucune offre reçue");
    return [...state, `Créé ${onDay(account.created_at)}`, login, usage, offers].join(" · ");
  }

  function requestLine(request: Platform["signup_requests"][number]): string {
    const asked = `Demandé ${onDay(request.created_at)}`;
    return request.note ? `${asked} · « ${request.note.trim()} »` : asked;
  }

  function linkLine(value: NonNullable<typeof link.value>): string {
    return `${value.url} · valable une fois, ${untilDay(value.expires)}. Montré une seule fois : transmets-le toi-même.`;
  }

  // Les sauvegardes (docs/82) : la dernière et l'essai de restauration, dits en mots.
  const backupLate = computed(() => {
    const backup = platform.value?.backup;
    if (!backup?.configured || !backup.late) return null;
    return backup.last_error
      ? { title: "Sauvegarde en échec", text: `La dernière sauvegarde a échoué : ${backup.last_error}.`, tone: "error" as const }
      : { title: "Sauvegarde en retard", text: "Aucune sauvegarde depuis plus de 36 heures.", tone: "todo" as const };
  });
  const backupLast = computed(() => {
    const backup = platform.value?.backup;
    if (!backup) return "";
    const kept = `${plural(backup.count, "sauvegarde gardée", "sauvegardes gardées")} dans ${backup.folder}.`;
    return backup.last_at
      ? `Faite ${dateWithTime(backup.last_at)}, ${size(backup.last_size)} · ${kept}`
      : `Pas encore de sauvegarde : la première se fait dans l’heure. ${kept}`;
  });
  // « Onglets désynchronisés » (bug 7, décision du 2.12, point A) : les totaux du jour, sans donnée de compte.
  const tabsLine = computed(() => {
    const missing = platform.value?.tabs?.missing ?? 0;
    return `Aujourd’hui, tous comptes confondus : ${plural(missing, "écriture sans identifiant d’onglet", "écritures sans identifiant d’onglet", "aucune écriture sans identifiant d’onglet")}.`;
  });
  const tabsRefused = computed(() => plural(platform.value?.tabs?.refused ?? 0, "refus", "refus"));
  const backupTest = computed(() => {
    const backup = platform.value?.backup;
    if (!backup?.test_at) return { text: "Pas encore d’essai : il se fait chaque dimanche.", state: "À venir", tone: "neutral" } as const;
    return backup.test_ok
      ? ({ text: `Dernier essai ${dateInList(backup.test_at)}.`, state: "Réussi", tone: "ok" } as const)
      : ({ text: `Dernier essai ${dateInList(backup.test_at)} : ${backup.test_error}.`, state: "Échec", tone: "error" } as const);
  });

  // Taille d'une sauvegarde (docs/82) : en Mo, ou en Ko sous le Mo.
  function size(bytes: number | null | undefined): string {
    if (!bytes) return "taille inconnue";
    if (bytes < 1_000_000) return `${Math.max(1, Math.round(bytes / 1000))} Ko`;
    return `${(bytes / 1_000_000).toLocaleString("fr-CH", { maximumFractionDigits: 1 })} Mo`;
  }

  return {
    platform,
    MILESTONES,
    endingTest,
    setUserTest,
    steps,
    stoppedAt,
    failed,
    link,
    total,
    caps,
    signupOpen,
    money,
    show,
    load,
    invite,
    accountItems,
    reset,
    withdraw,
    confirming,
    typedName,
    ask,
    confirmPending,
    confirmMessage,
    suspend,
    remove,
    savedRow,
    rowErrors,
    saveCap,
    savePlan,
    saveTotal,
    approve,
    refuse,
    saveSignup,
    mentions,
    saveMentions,
    responsable,
    contactAffiche,
    savePrivacy,
    accountLine,
    requestLine,
    linkLine,
    backupLate,
    backupLast,
    backupTest,
    tabsLine,
    tabsRefused,
  };
}

type PlatformAdmin = ReturnType<typeof usePlatformAdmin>;

// La page /administration donne le même état à ses quatre onglets.
export const PLATFORM_ADMIN: InjectionKey<PlatformAdmin> = Symbol("platform-admin");

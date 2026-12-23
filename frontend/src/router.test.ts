import { afterEach, describe, expect, it, vi } from "vitest";

import { useAuth } from "./composables/useAuth";

const GET = vi.fn();
vi.mock("./api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a), POST: vi.fn(), use: vi.fn() } }));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  useAuth().me.value = null;
});

describe("routes réservées (docs/18 §1)", () => {
  it("sans connexion : la présentation de la plateforme, le reste mène à la connexion", async () => {
    GET.mockResolvedValue({ data: { authenticated: false, username: null, setup_needed: false, auth_enabled: true } });
    const { router } = await import("./router");
    await router.push("/la-plateforme");
    expect(router.currentRoute.value.name).toBe("discover");
    // Les Actualités sont retirées (1.6.25) : leur ancienne adresse mène au Bilan, qui demande la connexion.
    await router.push("/actualites");
    expect(router.currentRoute.value.name).toBe("login");
    // Ancienne adresse : redirigée vers l'onglet, puis vers la connexion.
    await router.push("/candidatures?vue=orp&mois=2026-09");
    expect(router.currentRoute.value.name).toBe("login");
    expect(router.currentRoute.value.query.suite).toBe("/bilan/orp?mois=2026-09");
    await router.push("/formations");
    expect(router.currentRoute.value.name).toBe("login");
  });

  it("connecté : la page de connexion renvoie vers l’application", async () => {
    useAuth().me.value = { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: true, demo: false };
    // Sur téléphone : la page Compte existe (sur ordinateur, voir le test suivant).
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { router } = await import("./router");
    await router.push("/formations");
    expect(router.currentRoute.value.name).toBe("trainings");
    // Le Bilan (docs/126 §1) : les anciennes adresses, Progresser compris, mènent au bon onglet,
    // avec leurs paramètres.
    await router.push("/formations?onglet=miennes");
    expect(router.currentRoute.value.fullPath).toBe("/bilan/formations?onglet=miennes");
    // Les Actualités sont retirées (1.6.25) : leurs anciennes adresses mènent au Bilan.
    await router.push("/actualites?rubrique=videos");
    expect(router.currentRoute.value.path).toBe("/bilan");
    await router.push("/bilan/actualites");
    expect(router.currentRoute.value.path).toBe("/bilan");
    await router.push("/progresser/formations?onglet=miennes");
    expect(router.currentRoute.value.fullPath).toBe("/bilan/formations?onglet=miennes");
    await router.push("/progresser");
    expect(router.currentRoute.value.path).toBe("/bilan");
    await router.push("/candidatures/bilan?mois=2026-10");
    expect(router.currentRoute.value.fullPath).toBe("/bilan/resultats?mois=2026-10");
    expect(router.currentRoute.value.name).toBe("insights");
    await router.push("/bilan?mois=2026-09");
    expect(router.currentRoute.value.fullPath).toBe("/bilan/resultats?mois=2026-09");
    await router.push("/bilan");
    expect(router.currentRoute.value.name).toBe("bilan-orp");
    await router.push("/connexion?suite=/offres");
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/offres");
    // Rubrique Candidatures (docs/19 §2) : /candidatures ouvre les Offres, anciens liens redirigés.
    await router.push("/candidatures");
    expect(router.currentRoute.value.name).toBe("offers");
    // Plus de page « Suivi ORP » (Kevin, 01.12.2026) : Bilan › ORP, le mois demandé déplié.
    await router.push("/orp?mois=2026-09");
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp&orp=2026-09&tout=1");
    await router.push("/offres/12/preparer");
    expect(router.currentRoute.value.name).toBe("preparation");
    await router.push("/candidatures?mois=2026-08");
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp&orp=2026-08&tout=1");
    // Envoyées : un mois ou un jour mène à Bilan › ORP ; une candidature ou une recherche reste (B9).
    await router.push("/candidatures/suivi?mois=2026-07&jour=2026-07-02");
    expect(router.currentRoute.value.name).toBe("bilan-orp");
    expect(router.currentRoute.value.query).toEqual({ vue: "orp", orp: "2026-07", tout: "1" });
    // L'ancienne adresse du Suivi ORP : une candidature et « Ajouter une recherche » s'ouvrent dans Envoyées.
    await router.push("/bilan/orp?mois=2026-07&candidature=4");
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/suivi?candidature=4");
    await router.push("/bilan/orp?ajouter=1");
    expect(router.currentRoute.value.fullPath).toBe("/candidatures/suivi?ajouter=1");
    await router.push("/bilan/orp");
    expect(router.currentRoute.value.fullPath).toBe("/bilan?vue=orp");
    await router.push("/candidatures/suivi?candidature=4&mois=2026-07");
    expect(router.currentRoute.value.name).toBe("applications");
    // Journal des recherches devenu l'onglet Alertes (docs/20 §1).
    await router.push("/journal");
    expect(router.currentRoute.value.name).toBe("alerts");
    await router.push("/candidatures/journal");
    expect(router.currentRoute.value.name).toBe("alerts");
    // État technique devenu la page Diagnostic (docs/21 §6), à l'exploitant seulement
    // (docs/108 §3) : un invité revient à la page Compte.
    await router.push("/etat");
    expect(router.currentRoute.value.path).toBe("/compte");
    // Les Réglages (étape 10b, C10) : plus de liste, la page Compte la remplace ; les anciens liens
    // ouvrent la bonne rubrique.
    await router.push("/reglages");
    expect(router.currentRoute.value.path).toBe("/compte");
    await router.push("/reglages#agenda");
    expect(router.currentRoute.value.fullPath).toBe("/reglages?rubrique=outils");
    await router.push("/reglages?rubrique=compte&fermer=1");
    expect(router.currentRoute.value.query).toEqual({ rubrique: "donnees", fermer: "1" });
    await router.push("/reglages?rubrique=compte&paiement=ok");
    expect(router.currentRoute.value.query).toEqual({ rubrique: "formule", paiement: "ok" });
    await router.push("/reglages?rubrique=notifications");
    expect(router.currentRoute.value.query.rubrique).toBe("notifications");
    useAuth().me.value = { ...useAuth().me.value!, is_owner: true };
    await router.push("/etat");
    expect(router.currentRoute.value.name).toBe("diagnostic");
  });

  it("ordinateur : pas de page Compte, /compte ouvre le panneau « Mon compte » (prompt du 10 novembre, PR 20)", async () => {
    useAuth().me.value = { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: true, demo: false };
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    const { router } = await import("./router");
    const { accountMenuRequest } = await import("./composables/useAccountMenu");
    await router.push("/candidatures/alertes");
    accountMenuRequest.value = false;
    await router.push("/compte");
    // On reste sur la page, le panneau s'ouvre une fois la navigation finie.
    expect(router.currentRoute.value.path).toBe("/candidatures/alertes");
    expect(accountMenuRequest.value).toBe(true);
    // Les Réglages sans rubrique : la page des notifications, plus la page Compte.
    await router.push("/reglages");
    expect(router.currentRoute.value.fullPath).toBe("/reglages?rubrique=notifications");
    vi.unstubAllGlobals();
  });
});

describe("accueil d’un nouveau compte (docs/66 §4)", () => {
  it("à faire : chaque page mène à l’accueil ; remis à plus tard : on circule", async () => {
    useAuth().me.value = {
      authenticated: true,
      username: "camille",
      setup_needed: false,
      auth_enabled: true,
      is_owner: false,
      welcome: "pending", orp_followed: true,
      demo: false,
    };
    const { router } = await import("./router");
    await router.push("/formations");
    expect(router.currentRoute.value.name).toBe("welcome");
    await router.push("/tes-donnees");
    expect(router.currentRoute.value.name).toBe("privacy");
    useAuth().me.value = { ...useAuth().me.value!, welcome: "postponed" };
    await router.push("/formations");
    expect(router.currentRoute.value.name).toBe("trainings");
  });
});

describe("demander un compte (docs/102)", () => {
  it("ouvert sans connexion ; connecté, renvoie vers l’application", async () => {
    GET.mockResolvedValue({ data: { authenticated: false, username: null, setup_needed: false, auth_enabled: true } });
    const { router } = await import("./router");
    await router.push("/inscription");
    expect(router.currentRoute.value.name).toBe("signup");
    await router.push("/la-plateforme");
    useAuth().me.value = { authenticated: true, username: "camille", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: true, demo: false };
    await router.push("/inscription");
    expect(router.currentRoute.value.fullPath).toBe("/aujourdhui");
  });
});

describe("Mon profil sur téléphone (Kevin, 14.12)", () => {
  it("est une sous-page : sa barre « ← Mon profil » seule, sans l’en-tête de l’app", async () => {
    const { router } = await import("./router");
    const profile = router.getRoutes().find((route) => route.name === "profile");
    expect(profile?.meta.barePhone).toBe(true);
    // Le Compte aussi depuis les cartes à entête (22.12 soir) : sa zone bleue tient lieu d'en-tête (planche Compte).
    expect(router.getRoutes().find((route) => route.name === "account")?.meta.barePhone).toBe(true);
  });
});

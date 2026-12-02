import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import AdminView from "./AdminView.vue";

const GET = vi.fn();
const POST = vi.fn();
const PATCH = vi.fn();
const DELETE = vi.fn();
const PUT = vi.fn();
vi.mock("../api/client", () => ({
  api: {
    GET: (...a: unknown[]) => GET(...a),
    POST: (...a: unknown[]) => POST(...a),
    PATCH: (...a: unknown[]) => PATCH(...a),
    DELETE: (...a: unknown[]) => DELETE(...a),
    PUT: (...a: unknown[]) => PUT(...a),
  },
}));
const query = ref<Record<string, string>>({});
const replace = vi.fn((to: { query: Record<string, string | undefined> }) => {
  query.value = Object.fromEntries(Object.entries(to.query).filter(([, v]) => v !== undefined)) as Record<string, string>;
});
vi.mock("vue-router", () => ({
  useRoute: () => ({ get query() { return query.value; } }),
  useRouter: () => ({ replace, resolve: (to: string) => ({ href: to }) }),
}));
// Les profils d'essai ont leurs propres appels : hors de ce test.
vi.mock("../components/ProfilesPanel.vue", () => ({ default: { template: "<div data-test='profiles' />" } }));
afterEach(() => {
  vi.resetAllMocks();
  query.value = {};
});

function account(id: number, extra: Record<string, unknown> = {}) {
  return {
    id,
    username: `compte-${String(id).padStart(3, "0")}`,
    is_owner: false,
    created_at: "2026-10-01T10:00:00Z",
    last_login_at: new Date(Date.UTC(2026, 10, 1) + id * 3600_000).toISOString(),
    suspended: false,
    has_password: true,
    ai_budget_chf: "5",
    month_spend_chf: "0.00",
    month_offers: 0,
    plan: "essentiel",
    ...extra,
  };
}
const ACCOUNTS = [
  account(1, { username: "kevin", is_owner: true, plan: "plus", ai_budget_chf: "0", last_login_at: "2026-12-02T08:00:00Z" }),
  account(2, { username: "marc", month_spend_chf: "4.60", last_login_at: "2026-12-01T08:00:00Z" }),
  account(3, { username: "nadia", suspended: true }),
  account(4, { username: "camille", plan: "plus", ai_budget_chf: "10", month_spend_chf: "3.95", last_login_at: "2026-12-01T09:00:00Z" }),
  ...Array.from({ length: 30 }, (_, i) => account(10 + i)),
];
const PLATFORM = {
  accounts: ACCOUNTS,
  invitations: [{ id: 7, created_at: "2026-12-02T08:00:00Z", expires_at: "2026-12-09T08:00:00Z" }],
  signup_requests: [{ id: 50, username: "julien", created_at: "2026-12-01T09:00:00Z", note: "Ancien collègue" }],
  signup_open: true,
  ai_total_budget_chf: "200",
  ai_month_spend_chf: "46.20",
  auth_enabled: true,
  database_admin: false,
  backup: null,
  first_steps: { accounts: 42, sent_within_week: 18, stopped_at: [5, 3, 0, 0, 0] },
  milestones: [],
  user_test_open: true,
};

const PRIVACY = {
  responsable_traitement: "Kevin Di Nocera, Avenue du Temple 8, 1020 Renens",
  contact_affiche: "contact@joba1.ch",
  contact: "contact@joba1.ch",
  guest_mailbox: false,
  billing: false,
  getemall: false,
};

async function page(data: Record<string, unknown> = {}) {
  GET.mockImplementation((path: string) =>
    Promise.resolve({ data: path === "/api/privacy" ? { ...PRIVACY } : { ...PLATFORM, ...data } }),
  );
  const wrapper = mount(AdminView, {
    attachTo: document.body,
    global: { stubs: { RouterLink: { template: "<a><slot /></a>" } } },
  });
  await flushPromises();
  return wrapper;
}

describe("Administration sur ordinateur (planches AdministrationOrdinateur, 02.12.2026)", () => {
  it("quatre onglets, le nombre de comptes et d’invitations à côté ; l’onglet suit l’adresse", async () => {
    const wrapper = await page();
    const tabs = wrapper.findAll("[role=tab]");
    expect(tabs.map((tab) => tab.text())).toEqual([`Comptes${ACCOUNTS.length}`, "Invitations1", "Suivi", "Plateforme"]);
    expect(tabs[0]!.attributes("aria-selected")).toBe("true");
    await tabs[2]!.trigger("click");
    expect(replace).toHaveBeenCalledWith({ query: { onglet: "suivi" } });
    await flushPromises();
    expect(wrapper.find("[data-test=first-steps-rate]").text()).toContain("18 sur 42");
    expect(wrapper.find("[data-test=profiles]").exists()).toBe(true);
  });

  it("Comptes : la demande avec le mot pour l’exploitant, pages de 25, filtres et recherche", async () => {
    const wrapper = await page();
    expect(wrapper.find("[data-test=request-julien]").text()).toContain("1er déc. · « Ancien collègue »");
    expect(wrapper.findAll(".adm-account")).toHaveLength(25);
    expect(wrapper.find(".adm-pages").text()).toContain(`1 à 25 sur ${ACCOUNTS.length}`);
    await wrapper.find("[data-test=admin-next]").trigger("click");
    expect(wrapper.findAll(".adm-account")).toHaveLength(ACCOUNTS.length - 25);
    await wrapper.find("[data-test=admin-filter-suspendus]").trigger("click");
    expect(wrapper.findAll(".adm-account").map((row) => row.attributes("data-test"))).toEqual(["account-nadia"]);
    expect(wrapper.find("[data-test=suspended-nadia]").text()).toBe("Suspendu");
    await wrapper.find("[data-test=admin-filter-tous]").trigger("click");
    await wrapper.find("[data-test=admin-search]").setValue("cami");
    expect(wrapper.findAll(".adm-account").map((row) => row.attributes("data-test"))).toEqual(["account-camille"]);
  });

  it("l’IA du mois en orange au-delà de 80 % du plafond ; le propriétaire sans formule ni plafond", async () => {
    const wrapper = await page();
    expect(wrapper.find("[data-test=account-marc] .adm-spend").classes()).toContain("near");
    expect(wrapper.find("[data-test=account-camille] .adm-spend").classes()).not.toContain("near");
    const owner = wrapper.find("[data-test=account-kevin]");
    expect(owner.text()).toContain("(toi)");
    expect(owner.text()).toContain("Propriétaire");
    expect(owner.text()).toContain("Sans plafond");
    expect(owner.find("select").exists()).toBe(false);
  });

  it("« Connexion désactivée » entre le titre et les onglets, sur chaque onglet", async () => {
    query.value = { onglet: "plateforme" };
    const wrapper = await page({ auth_enabled: false, database_admin: true });
    expect(wrapper.find("[data-test=platform-auth-disabled]").text()).toContain("Connexion désactivée.");
    expect(wrapper.find("[data-test=platform-database-admin]").exists()).toBe(true);
  });

  it("Invitations : l’interrupteur, le lien créé une fois, les invitations en cours", async () => {
    query.value = { onglet: "invitations" };
    POST.mockResolvedValue({ data: { id: 8, token: "abc", expires_at: "2026-12-09T08:00:00Z" } });
    const wrapper = await page();
    expect(wrapper.find("[data-test=platform-invitation]").text()).toContain("Invitation du 2 déc.");
    expect(wrapper.find("[data-test=platform-invitation]").text()).toContain("Valable jusqu’au 9 déc.");
    await wrapper.find("[data-test=invite]").trigger("click");
    await flushPromises();
    expect(wrapper.find("[data-test=platform-link]").text()).toContain("/acces/abc");
  });

  it("Plateforme : « Modifier » ouvre un seul champ ; Entrée enregistre, le focus revient sur « Modifier »", async () => {
    query.value = { onglet: "plateforme" };
    PUT.mockImplementation((_path: string, { body }: { body: Record<string, string> }) =>
      Promise.resolve({ data: { ...PRIVACY, ...body, contact: body.contact_affiche || body.responsable_traitement } }),
    );
    const wrapper = await page();
    const row = (key: string) => wrapper.find(`[data-test=privacy-${key}]`);
    expect(row("contact").find("[data-test=mention-value]").text()).toBe("contact@joba1.ch");
    const see = wrapper.find("[data-test=see-privacy]");
    expect(see.attributes()).toMatchObject({ href: "/tes-donnees", target: "_blank", rel: "noopener" });
    expect(see.attributes("aria-label")).toContain("nouvel onglet");
    await row("contact").find("[data-test=mention-modify]").trigger("click");
    await flushPromises();
    // Ouvrir l'autre ligne annule la première.
    await row("responsable").find("[data-test=mention-modify]").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("[data-test=mention-input]")).toHaveLength(1);
    expect(row("contact").find("[data-test=mention-value]").exists()).toBe(true);
    const input = row("responsable").find("input");
    expect(document.activeElement).toBe(input.element);
    expect((input.element as HTMLInputElement).value).toBe(PRIVACY.responsable_traitement);
    await input.setValue("Kevin Di Nocera, Rue du Lac 1, 1020 Renens");
    await input.trigger("keydown", { key: "Enter" });
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/privacy", {
      body: { responsable_traitement: "Kevin Di Nocera, Rue du Lac 1, 1020 Renens", contact_affiche: "contact@joba1.ch" },
    });
    expect(row("responsable").find("[data-test=mention-value]").text()).toBe("Kevin Di Nocera, Rue du Lac 1, 1020 Renens");
    expect(document.activeElement).toBe(row("responsable").find("[data-test=mention-modify]").element);
    wrapper.unmount();
  });

  it("Plateforme : responsable vide, « Obligatoire » et rien ne part ; contact vide accepté ; Échap annule", async () => {
    query.value = { onglet: "plateforme" };
    PUT.mockImplementation((_path: string, { body }: { body: Record<string, string> }) =>
      Promise.resolve({ data: { ...PRIVACY, ...body, contact_affiche: body.contact_affiche || null } }),
    );
    const wrapper = await page();
    const row = (key: string) => wrapper.find(`[data-test=privacy-${key}]`);
    await row("responsable").find("[data-test=mention-modify]").trigger("click");
    await flushPromises();
    await row("responsable").find("input").setValue("  ");
    await row("responsable").find("[data-test=mention-save]").trigger("click");
    await flushPromises();
    expect(PUT).not.toHaveBeenCalled();
    expect(row("responsable").find("[data-test=mention-required]").text()).toBe("Obligatoire");
    await row("responsable").find("input").trigger("keydown", { key: "Escape" });
    await flushPromises();
    expect(row("responsable").find("[data-test=mention-value]").text()).toBe(PRIVACY.responsable_traitement);
    expect(document.activeElement).toBe(row("responsable").find("[data-test=mention-modify]").element);

    await row("contact").find("[data-test=mention-modify]").trigger("click");
    await flushPromises();
    await row("contact").find("input").setValue("");
    await row("contact").find("input").trigger("keydown", { key: "Enter" });
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/privacy", {
      body: { responsable_traitement: PRIVACY.responsable_traitement, contact_affiche: "" },
    });
    expect(row("contact").find("[data-test=mention-value]").text()).toBe("Non renseigné");
    wrapper.unmount();
  });
});

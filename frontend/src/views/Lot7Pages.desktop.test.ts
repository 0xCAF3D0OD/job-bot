import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import AlertsView from "./AlertsView.vue";
import NotificationsView from "./NotificationsView.vue";
import NotificationsGroupView from "./NotificationsGroupView.vue";
import SettingsView from "./SettingsView.vue";

// Ordinateur : la requête de 1 024 px répond oui, celle du téléphone non (maquette du 8 novembre, lot 7).
vi.mock("../composables/usePhone", () => ({
  PHONE_QUERY: "",
  usePhone: (query?: string) => ({ phone: ref(query === "(min-width: 1024px)") }),
  useNarrow: () => ({ phone: ref(false) }),
}));
const GET = vi.fn();
const POST = vi.fn();
vi.mock("../api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a), PUT: vi.fn(), DELETE: vi.fn(), PATCH: vi.fn() },
}));
enableAutoUnmount(afterEach);
afterEach(() => vi.resetAllMocks());

const router = () => createRouter({ history: createMemoryHistory(), routes: [{ path: "/:any(.*)*", component: { template: "<div />" } }] });

describe("Notifications sur ordinateur (NotificationsOrdinateur)", () => {
  it("le titre, les onglets Toutes / Non lues et leur pastille, « Tout marquer lu », des lignes sans icône, non lue en bleu", async () => {
    const now = new Date().toISOString();
    GET.mockResolvedValue({
      data: {
        unread: 1,
        items: [
          { id: 1, kind: "offers", title: "3 nouvelles offres", message: "La meilleure.", link: "/candidatures/offres", created_at: now, read_at: null },
          { id: 2, kind: "orp_due", title: "Preuves", message: "Deux lignes.", link: "/bilan/orp", created_at: now, read_at: now },
        ],
      },
    });
    const r = router();
    await r.push("/notifications");
    const wrapper = mount(NotificationsView, { global: { plugins: [r] } });
    await flushPromises();
    expect(wrapper.find(".notifications-wide").exists()).toBe(true);
    expect(wrapper.find("[data-test=notifications-back]").exists()).toBe(false);
    // Planches du 21.12 : la barre d'onglets de l'app, la pastille du nombre de non lues.
    expect(wrapper.find(".notifications-head-wide [role=tablist]").exists()).toBe(true);
    expect(wrapper.get("[data-test=filter-unread]").attributes("href")).toBe("/notifications?filtre=non-lues");
    expect(wrapper.get("[data-test=filter-unread] .tab-count").text()).toBe("1");
    expect(wrapper.find("[data-test=read-all]").text()).toBe("Tout marquer lu");
    // Pas d'icône à fond (D23) ; la non lue porte la classe du bord bleu et « Non lue » pour le lecteur d'écran.
    expect(wrapper.find(".notif-icon").exists()).toBe(false);
    const rows = wrapper.findAll("[data-test=notification]");
    expect(rows[0]!.classes()).toContain("unread");
    expect(rows[0]!.find("[data-test=unread-label]").text()).toBe("Non lue,");
    expect(rows[1]!.find("[data-test=unread-label]").exists()).toBe(false);
    expect(rows[0]!.find("[data-test=notification-action] .icon").exists()).toBe(true);
  });
});

describe("Groupes de notifications sur ordinateur (planches ordinateur-4 du 22.12)", () => {
  const old = (days: number, extra: Record<string, unknown> = {}) => ({
    kind: "follow_up",
    title: "Candidatures sans réponse",
    message: "Sans réponse depuis 10 jours",
    link: "/candidatures/envoyees",
    created_at: new Date(Date.now() - days * 86_400_000).toISOString(),
    read_at: new Date().toISOString(),
    ...extra,
  });

  it("dès 2 Relances du même jour, une seule ligne avec le nombre qui ouvre la page du groupe ; une seule reste seule", async () => {
    GET.mockResolvedValue({ data: { unread: 1, items: [{ id: 1, ...old(20, { read_at: null }) }, { id: 2, ...old(21) }, { id: 3, ...old(1) }] } });
    const r = router();
    await r.push("/notifications");
    const wrapper = mount(NotificationsView, { global: { plugins: [r] } });
    await flushPromises();
    const group = wrapper.get("[data-test=notification-group]");
    expect(group.attributes("href")).toBe("/notifications/relances?jour=plus-tot");
    expect(group.get(".notif-row-count").text()).toBe("2");
    expect(group.classes()).toContain("unread");
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(1);
    expect(wrapper.get("[data-test=notifications-settings]").text()).toBe("Choisir tes notifications");
  });

  it("la page du groupe : le lien « Notifications », le titre, une ligne par notification du jour", async () => {
    GET.mockResolvedValue({ data: { unread: 0, items: [{ id: 1, ...old(20) }, { id: 2, ...old(21) }, { id: 3, ...old(3) }] } });
    const r = router();
    await r.push("/notifications/relances?jour=plus-tot");
    const wrapper = mount(NotificationsGroupView, { props: { groupe: "relances" }, global: { plugins: [r] } });
    await flushPromises();
    expect(wrapper.find(".notif-group-wide").exists()).toBe(true);
    expect(wrapper.get("[data-test=notifications-back]").text()).toBe("Notifications");
    expect(wrapper.get("h1").text()).toBe("Relances");
    // « Plus tôt » sur ordinateur : la notification d'il y a 3 jours est dans « Cette semaine ».
    expect(wrapper.findAll("[data-test=notification]")).toHaveLength(2);
    expect(wrapper.findAll("[data-test=notification-more]")).toHaveLength(2);
  });
});

describe("Mes alertes e-mail sur ordinateur (AlertesOrdinateur du 9 novembre, §2.8)", () => {
  it("le titre sans résumé, les familles, une carte par alerte ; plus de bandeau ni de menu « … »", async () => {
    const today = new Date().toISOString();
    GET.mockResolvedValue({
      data: {
        mailbox: "moi@exemple.ch",
        folder: "job-bot",
        sites: [
          { slug: "jobup", name: "jobup", senders: [], prefilled: true },
          { slug: "linkedin", name: "LinkedIn", senders: [], prefilled: true },
        ],
        searches: [
          {
            id: 1,
            terms: "DevOps",
            location: "Lausanne",
            active: true,
            cells: [
              { site: "jobup", url: null, status: "received", received_at: today, created_at: null },
              { site: "linkedin", url: null, status: "todo", received_at: null, created_at: null },
            ],
          },
        ],
        to_confirm: [{ search_id: 1, site: "jobup", subject: "Confirmez", received_at: today, url: "https://jobup.example/ok" }],
      },
    });
    const wrapper = mount(AlertsView, { global: { stubs: { teleport: true } } });
    await flushPromises();
    expect(wrapper.find("h1").text()).toBe("Mes alertes e-mail");
    // Aucun résumé des recherches, ni pastille ni phrase (Kevin, 8.12, docs/decisions/2026-12-08-audit-9-questions.md, point 3).
    expect(wrapper.find("[data-test=alerts-sentence]").exists()).toBe(false);
    expect(wrapper.find("[data-test=add-search]").text()).toBe("+ Ajouter une recherche");
    expect(wrapper.find("[data-test=action-band]").exists()).toBe(false);
    expect(wrapper.find("[data-test=alerts-banner]").exists()).toBe(false);
    expect(wrapper.find(".more-button").exists()).toBe(false);
    expect(wrapper.findAll(".alerts-family-title").map((h) => h.text())).toEqual(["À confirmer · 1", "À créer · 1"]);
    const confirm = wrapper.find("[data-test=alert-card-1-jobup]");
    expect(confirm.text()).toContain("Lausanne · jobup");
    expect(confirm.find(".block-row-aside").classes()).toContain("todo");
    // Le panneau « cf » : le bouton plein « Confirmer sur jobup ».
    await confirm.trigger("click");
    expect(wrapper.find("[data-test=alert-confirm]").text()).toContain("Confirmer sur jobup");
  });
});

describe("Réglages sur ordinateur (ReglagesOrdinateur)", () => {
  it("une page « Réglages » : Notifications, Affichage, Connexions et Mes données à la suite", async () => {
    GET.mockImplementation((path: string) =>
      Promise.resolve({
        data:
          path === "/api/notifications"
            ? { configured: false, server: "https://ntfy.sh" }
            : { orp_monthly_target: null, notify_score_threshold: 75, llm_monthly_budget_chf: 10, rhythm_days: [0, 1, 2, 3, 4] },
      }),
    );
    const r = router();
    await r.push({ path: "/reglages", query: { rubrique: "notifications" } });
    const wrapper = mount(SettingsView, {
      global: {
        plugins: [r],
        stubs: { StatusPanel: true, SitesPanel: true, PlatformPanel: true, ConnectionsPanel: true, ExtensionPanel: true, GetemallPanel: true, SessionPanel: true, AccountDataPanel: true, AppearancePanel: true },
      },
    });
    await flushPromises();
    expect(wrapper.find("[data-test=settings-title]").text()).toBe("Réglages");
    expect(wrapper.find("[data-test=settings-back]").exists()).toBe(false);
    for (const id of ["notifications", "affichage", "connexions", "donnees"]) {
      expect(wrapper.find(`[data-test=section-${id}]`).exists()).toBe(true);
    }
    expect(wrapper.find("[data-test=section-recherche]").exists()).toBe(false);
  });
});

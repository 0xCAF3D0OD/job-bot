// « Tes droits » (planches Droits, DroitsSituation et détails, §72r, §72t, §72v ; plan validé par Kevin le 19.11).
import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import DroitsView from "./DroitsView.vue";
import { useAssistant } from "../composables/useAssistant";
import { useAuth } from "../composables/useAuth";

const phone = ref(true);
vi.mock("../composables/usePhone", () => ({ usePhone: () => ({ phone }) }));
const GET = vi.fn();
const PUT = vi.fn();
vi.mock("../api/client", () => ({ api: { GET: (...a: unknown[]) => GET(...a), PUT: (...a: unknown[]) => PUT(...a) } }));
afterEach(() => {
  GET.mockReset();
  PUT.mockReset();
  phone.value = true;
});

const line = (title: string) => ({ title, detail: `${title}, précision`, source: "art. 1 LACI" });
const topic = (key: string, title: string, extra: object = {}) => ({
  key,
  title,
  phrase: `${title} en une phrase`,
  keyword: "Payée",
  keyword_sub: "par l’assurance",
  keyword_missing: null,
  keyword_sub_missing: null,
  source_label: "Selon la LACI et travail.swiss",
  verified: "2026-11-19",
  action: `Agir ${key}`,
  lines: [line("Une"), line("Deux"), line("Trois")],
  link_url: null,
  link_label: null,
  attestation_url: null,
  attestation_label: null,
  ...extra,
});
const FIGURES = { total: 400, restants: 312, taux: 70, fin: "2028-03-31", vacances_acquis: 10, vacances_disponibles: 10, avs: false };
function page(figures: object = FIGURES) {
  return {
    source_label: "Selon la LACI et travail.swiss",
    verified: "2026-11-19",
    texts: {
      Restants: "d’indemnités restants sur {n}",
      Montant: "Montant",
      "Montant valeur": "{n} % du gain assuré",
      Fin: "Fin estimée",
      AVS: "Quelques années avant l’âge AVS, tu peux avoir droit à plus d’indemnités. Demande à ton ORP.",
      "À compléter": "À compléter",
    },
    figures,
    situation_complete: true,
    topics: [
      topic("vacances", "Vacances", {
        keyword: "{n} jours",
        keyword_sub: "disponibles maintenant",
        keyword_missing: "{n} jours acquis",
        keyword_sub_missing: "Complète Ta situation pour le solde exact",
        action: "Annoncer mes vacances",
      }),
      topic("formation", "Formation payée"),
      topic("gain", "Gain intermédiaire", { action: "Déclarer un gain", link_url: "https://www.job-room.ch/home/job-seeker" }),
      topic("frais", "Frais de déplacement"),
      topic("maladie", "Maladie"),
      topic("opposition", "Faire opposition", { keyword: "30 jours", action: "Préparer ma lettre", source_label: "Selon l’art. 52 LPGA" }),
    ],
    duties: {
      searches_title: "Recherches du mois",
      searches_phrase: "Pour garder tes indemnités",
      searches_count: 7,
      searches_target: 10,
      month: "2026-11",
      meeting_title: "Rendez-vous ORP",
      meeting_at: null,
      holidays_title: "Annoncer tes vacances",
      holidays_phrase: "14 jours avant, à ta conseillère",
    },
    sources: [],
  };
}

async function mountView(path = "/compte/droits", data: object = page(), advisor: string | null = "Mme Rochat") {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/compte/droits/:sujet?", component: DroitsView },
      { path: "/:any(.*)*", component: { template: "<div />" } },
    ],
  });
  await router.push(path);
  GET.mockImplementation((url: string) => {
    if (url === "/api/droits") return Promise.resolve({ data });
    if (url === "/api/orp-meeting/nom") return Promise.resolve({ data: { name: "Camille Exemple", advisor, office: null } });
    if (url === "/api/droits/situation") return Promise.resolve({ data: { inscription: "2026-04-01", mois: "18_21", age: "25_54", enfants: false, gain: 6850, touchees: 88, vacances_prises: null } });
    return Promise.resolve({ data: undefined });
  });
  const wrapper = mount(DroitsView, { global: { plugins: [router] }, attachTo: document.body });
  await flushPromises();
  return { wrapper, router };
}

describe("DroitsView", () => {
  it("sans ORP (bug 21 de l’audit du 1.12) : l’état vide commun, sans export ni appel", async () => {
    useAuth().me.value = { authenticated: true, username: "marc", setup_needed: false, auth_enabled: true, is_owner: false, welcome: "done", orp_followed: false, demo: false };
    GET.mockClear();
    const { wrapper } = await mountView();
    expect(wrapper.get("[data-test=droits-sans-orp]").text()).toContain("Ces droits concernent les personnes inscrites à l’ORP");
    expect(wrapper.find("[data-test=droits-export-open]").exists()).toBe(false);
    expect(GET).not.toHaveBeenCalledWith("/api/droits");
    wrapper.unmount();
    useAuth().me.value = null;
  });

  it("la carte du haut, ce que tu peux avoir, ce que tu dois faire, l'opposition et la source", async () => {
    const { wrapper } = await mountView();
    expect(wrapper.find("h1").text()).toBe("Tes droits");
    expect(wrapper.find("[data-test=droits-restants]").text()).toBe("312 jours");
    expect(wrapper.find("[data-test=droits-top]").text()).toContain("d’indemnités restants sur 400");
    expect(wrapper.find("[data-test=droits-taux]").text()).toBe("70 % du gain assuré");
    expect(wrapper.find("[data-test=droits-fin]").text()).toBe("31 mars 2028");
    expect(wrapper.find("[role=progressbar]").attributes("aria-valuenow")).toBe("312");
    expect(wrapper.find("[data-test=droits-situation-link]").attributes("href")).toBe("/compte/droits/situation");
    expect(wrapper.findAll(".droits-list").at(0)!.findAll(".droits-row-title").map((t) => t.text())).toEqual([
      "Vacances",
      "Formation payée",
      "Gain intermédiaire",
      "Frais de déplacement",
      "Maladie",
    ]);
    expect(wrapper.find("[data-test=droits-row-vacances]").text()).toContain("10 jours");
    expect(wrapper.find("[data-test=droits-row-recherches]").text()).toContain("7 sur 10");
    expect(wrapper.find("[data-test=droits-row-opposition]").text()).toContain("Faire opposition");
    expect(wrapper.find("[data-test=droits-source]").text()).toBe("Selon la LACI et travail.swiss · vérifié le 19 nov. 2026");
    wrapper.unmount();
  });

  it("un chiffre qui manque : « À compléter », qui mène à Ta situation ; jamais deviné", async () => {
    const { wrapper } = await mountView("/compte/droits", page({ total: 400, restants: null, taux: null, fin: null, vacances_acquis: null, vacances_disponibles: null, avs: true }));
    const missing = wrapper.find("[data-test=droits-restants-missing]");
    expect(missing.text()).toBe("À compléter");
    expect(missing.attributes("href")).toBe("/compte/droits/situation");
    expect(wrapper.find("[data-test=droits-taux]").text()).toBe("À compléter");
    expect(wrapper.find("[role=progressbar]").exists()).toBe(false);
    expect(wrapper.find("[data-test=droits-row-vacances]").text()).not.toMatch(/\d+ jours/);
    expect(wrapper.find("[data-test=droits-avs]").text()).toContain("Demande à ton ORP");
    wrapper.unmount();
  });

  it("un détail en sous-page : mot-clé, lignes, source, « Une question » et l'action", async () => {
    const { wrapper } = await mountView("/compte/droits/vacances", page({ ...FIGURES, vacances_disponibles: null }));
    expect(wrapper.find("h1").text()).toBe("Vacances");
    expect(wrapper.find("[data-test=droits-keyword]").text()).toBe("10 jours acquis");
    expect(wrapper.text()).toContain("Complète Ta situation pour le solde exact");
    expect(wrapper.findAll(".droits-line")).toHaveLength(3);
    expect(wrapper.find("[data-test=droits-question]").text()).toBe("Une question");
    expect(wrapper.find("[data-test=droits-action]").text()).toBe("Annoncer mes vacances");
    wrapper.unmount();
  });

  it("Message prêt : à la conseillère du profil, dates surlignées, « Copier » plein ; rien n'est envoyé", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const { wrapper } = await mountView("/compte/droits/vacances");
    await wrapper.find("[data-test=droits-action]").trigger("click");
    await flushPromises();
    const sheet = document.querySelector("[data-test=droits-prepared]")!;
    expect(sheet.querySelector("[data-test=droits-prepared-to]")!.textContent).toContain("Mme Rochat");
    expect([...sheet.querySelectorAll("mark")].map((m) => m.textContent)).toEqual(["[date de début]", "[date de fin]"]);
    (document.querySelector("[data-test=droits-prepared-copy]") as HTMLButtonElement).click();
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Bonjour Mme Rochat,"));
    expect(PUT).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it("sans conseiller dans le profil : « ta conseillère ou ton conseiller » ; la lettre d'opposition à signer", async () => {
    const { wrapper } = await mountView("/compte/droits/opposition", page(), null);
    await wrapper.find("[data-test=droits-action]").trigger("click");
    await flushPromises();
    expect(document.querySelector("[data-test=droits-prepared-to]")).toBeNull();
    expect(document.querySelector("[data-test=droits-prepared-pill]")!.textContent).toBe("À signer, dans les 30 jours");
    expect(document.querySelector("[data-test=droits-prepared-text]")!.textContent).toContain("Je fais opposition à votre décision");
    wrapper.unmount();
    const other = await mountView("/compte/droits/formation", page(), null);
    await other.wrapper.find("[data-test=droits-action]").trigger("click");
    await flushPromises();
    expect(document.querySelector("[data-test=droits-prepared-to]")!.textContent).toContain("ta conseillère ou ton conseiller");
    other.wrapper.unmount();
  });

  it("Déclarer un gain ouvre le formulaire IPA sur Job-Room, vérifié dans docs/droits", async () => {
    const { wrapper } = await mountView("/compte/droits/gain");
    const link = wrapper.find("[data-test=droits-action]");
    expect(link.attributes("href")).toBe("https://www.job-room.ch/home/job-seeker");
    expect(link.attributes("rel")).toBe("noopener noreferrer");
    wrapper.unmount();
  });

  it("« Une question » écrit la question dans l'Assistant sans l'envoyer ; le champ du bas la pose ; sur téléphone, la page Assistant s'ouvre", async () => {
    const assistant = useAssistant();
    const { wrapper, router } = await mountView("/compte/droits/maladie");
    await wrapper.find("[data-test=droits-question]").trigger("click");
    await flushPromises();
    expect(assistant.prefill.value).toBe("Tes droits, maladie : ");
    expect(assistant.pending.value).toBeNull();
    // La page est sans en-tête sur téléphone, l'Assistant n'y est pas chargé : la question attend sur sa page.
    expect(router.currentRoute.value.path).toBe("/assistant");
    assistant.prefill.value = null;
    wrapper.unmount();
    const home = await mountView();
    await home.wrapper.find("[data-test=droits-ask]").setValue("J’ai droit à des vacances ?");
    await home.wrapper.find(".droits-ask").trigger("submit");
    await flushPromises();
    expect(assistant.pending.value).toBe("J’ai droit à des vacances ?");
    expect(home.router.currentRoute.value.path).toBe("/assistant");
    assistant.pending.value = null;
    home.wrapper.unmount();
  });

  it("sur ordinateur, « Une question » ferme l'îlot du détail et ouvre le panneau de l'Assistant sur la page", async () => {
    phone.value = false;
    const assistant = useAssistant();
    const { wrapper, router } = await mountView("/compte/droits/maladie");
    await wrapper.find("[data-test=droits-question]").trigger("click");
    await flushPromises();
    expect(assistant.prefill.value).toBe("Tes droits, maladie : ");
    expect(assistant.open.value).toBe(true);
    expect(router.currentRoute.value.path).toBe("/compte/droits");
    assistant.prefill.value = null;
    assistant.open.value = false;
    wrapper.unmount();
  });

  it("Exporter tes droits : le PDF est fait sur l'appareil, aucune requête pendant l'export, puis le seul compteur sans cookie", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchSpy);
    const xhr = vi.spyOn(XMLHttpRequest.prototype, "open");
    const created: Blob[] = [];
    Object.assign(URL, { createObjectURL: (blob: Blob) => (created.push(blob), "blob:pdf"), revokeObjectURL: () => undefined });
    const order: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      order.push(`download ${this.download}`);
    });
    fetchSpy.mockImplementation((url: string) => (order.push(`fetch ${url}`), Promise.resolve(new Response(null, { status: 204 }))));
    const { wrapper } = await mountView();
    GET.mockClear();
    await wrapper.find("[data-test=droits-export-open]").trigger("click");
    await flushPromises();
    const sheet = document.querySelector("[data-test=droits-export]")!;
    const checked = (key: string) => (sheet.querySelector(`[data-test=droits-export-${key}]`) as HTMLInputElement).checked;
    expect([checked("summary"), checked("duties"), checked("sources"), checked("hide")]).toEqual([true, true, false, true]);
    expect(sheet.textContent).toContain("Créé sur ton appareil · jamais envoyé");
    (document.querySelector("[data-test=droits-export-go]") as HTMLButtonElement).click();
    await flushPromises();
    expect(order).toEqual(["download mes-droits-au-chomage.pdf", "fetch /api/droits/export"]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith("/api/droits/export", { method: "POST", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true });
    expect(GET).not.toHaveBeenCalled();
    expect(PUT).not.toHaveBeenCalled();
    expect(xhr).not.toHaveBeenCalled();
    expect(created).toHaveLength(1);
    expect(created[0]!.type).toBe("application/pdf");
    const text = new TextDecoder("latin1").decode(await created[0]!.arrayBuffer());
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).not.toContain("(312");
    click.mockRestore();
    xhr.mockRestore();
    vi.unstubAllGlobals();
    wrapper.unmount();
  });

  it("ordinateur : « Exporter en PDF » à droite du titre ; la lettre d'opposition se télécharge aussi, sans compteur", async () => {
    phone.value = false;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    Object.assign(URL, { createObjectURL: () => "blob:pdf", revokeObjectURL: () => undefined });
    const names: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    const { wrapper } = await mountView();
    expect(wrapper.find(".droits-title-row [data-test=droits-export-open]").text()).toBe("Exporter en PDF");
    wrapper.unmount();
    phone.value = true;
    const letter = await mountView("/compte/droits/opposition");
    await letter.wrapper.find("[data-test=droits-action]").trigger("click");
    await flushPromises();
    (document.querySelector("[data-test=droits-prepared-pdf]") as HTMLButtonElement).click();
    await flushPromises();
    expect(names).toEqual(["lettre-opposition.pdf"]);
    expect(fetchSpy).not.toHaveBeenCalled();
    click.mockRestore();
    vi.unstubAllGlobals();
    letter.wrapper.unmount();
  });

  it("Ta situation : les choix enregistrés tels quels, un champ vide retiré", async () => {
    PUT.mockResolvedValue({ data: {} });
    const { wrapper } = await mountView("/compte/droits/situation");
    expect(wrapper.find("h1").text()).toBe("Ta situation");
    expect(wrapper.text()).toContain("Gardé dans ton compte · jamais envoyé à l’IA");
    expect(wrapper.find("[data-test=situation-mois-18_21]").attributes("aria-pressed")).toBe("true");
    expect((wrapper.find("[data-test=situation-gain]").element as HTMLInputElement).value).toBe("6 850 CHF par mois");
    await wrapper.find("[data-test=situation-enfants-oui]").trigger("click");
    await wrapper.find("[data-test=situation-touchees]").setValue("");
    await wrapper.find("form").trigger("submit");
    await flushPromises();
    expect(PUT).toHaveBeenCalledWith("/api/droits/situation", {
      body: { inscription: "2026-04-01", mois: "18_21", age: "25_54", enfants: true, gain: 6850, touchees: null, vacances_prises: null },
    });
    wrapper.unmount();
  });
});

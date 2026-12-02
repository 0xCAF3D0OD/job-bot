import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { defineComponent, h } from "vue";

import { useJobA1Extension } from "../composables/useJobA1Extension";
import WelcomeAlertExtension from "./WelcomeAlertExtension.vue";

const PROPS = { searchLabel: "DevOps · Lausanne", url: "https://www.jobup.ch/fr/emplois/?term=DevOps" };
const marks = (w: ReturnType<typeof mount>) =>
  w.get("[data-test=welcome-ext-track]").findAll("li").map((li) => li.classes().find((c) => ["done", "now", "next"].includes(c)));

describe("L’alerte avec l’extension, en pile (planches OnboardingOrdinateurAlerteExtPile*, 2.12.2026)", () => {
  it("extension absente : « 1 sur 3 », installer l’extension mène à la boutique", () => {
    const wrapper = mount(WelcomeAlertExtension, { props: { ...PROPS, installed: false, progress: null } });
    expect(wrapper.get("[data-test=welcome-ext-count]").text()).toBe("1 sur 3");
    expect(wrapper.get("h2").text()).toBe("Installe l’extension jobA1");
    const install = wrapper.get("[data-test=welcome-ext-install]");
    expect(install.text()).toContain("Installer l’extension");
    expect(install.attributes("target")).toBe("_blank");
    expect(wrapper.find("[data-test=welcome-ext-open]").exists()).toBe(false);
  });

  it("extension installée : « 1 sur 2 », ouvrir jobup lance le suivi en direct « 2 sur 2 »", async () => {
    const wrapper = mount(WelcomeAlertExtension, { props: { ...PROPS, installed: true, progress: null } });
    expect(wrapper.get("[data-test=welcome-ext-count]").text()).toBe("1 sur 2");
    expect(wrapper.find("[data-test=welcome-ext-track]").exists()).toBe(false);
    await wrapper.get("[data-test=welcome-ext-open]").trigger("click");
    expect(wrapper.get("[data-test=welcome-ext-count]").text()).toBe("2 sur 2");
    expect(wrapper.get("[data-test=welcome-ext-band]").text()).toContain("Ouvre jobup");
    expect(wrapper.find("[data-test=welcome-ext-reopen]").exists()).toBe(true);
    expect(wrapper.find("[data-test=welcome-ext-open]").exists()).toBe(false);
    expect(wrapper.get("[data-test=welcome-ext-track]").attributes("role")).toBe("status");
    expect(marks(wrapper)).toEqual(["now", "next", "next", "next"]);
    await wrapper.setProps({ progress: "code-pasted" });
    expect(marks(wrapper)).toEqual(["done", "done", "done", "now"]);
    expect(wrapper.get("[data-test=welcome-ext-track]").findAll("li")[3]!.text()).toContain("Confirme sur jobup");
    await wrapper.setProps({ progress: "fallback" });
    expect(wrapper.get("[data-test=welcome-ext-track]").text()).toContain("Le code est dans la fenêtre de l’extension");
    await wrapper.get("[data-test=welcome-back]").trigger("click");
    await wrapper.get("[data-test=welcome-alert-later]").trigger("click");
    expect(wrapper.emitted("back")).toHaveLength(1);
    expect(wrapper.emitted("later")).toHaveLength(1);
  });
});

describe("useJobA1Extension : la détection sans requête au serveur", () => {
  afterEach(() => delete document.documentElement.dataset.joba1Extension);
  const Probe = defineComponent({
    setup() {
      const { version, step } = useJobA1Extension();
      return () => h("p", `${version.value ?? "-"} ${step.value ?? "-"}`);
    },
  });
  const send = (data: unknown, source: MessageEventSource | null = window) =>
    window.dispatchEvent(new MessageEvent("message", { data, source, origin: window.location.origin }));

  it("l’attribut sur <html>, puis le message ready et les étapes ; les autres messages sont ignorés", async () => {
    const wrapper = mount(Probe);
    expect(wrapper.text()).toBe("- -");
    send({ source: "joba1-extension", type: "ready", version: "0.64.0" });
    await flushPromises();
    expect(wrapper.text()).toBe("0.64.0 -");
    send({ source: "autre", type: "alert-progress", site: "jobup", step: "sent" });
    send({ source: "joba1-extension", type: "alert-progress", site: "indeed", step: "sent" });
    send({ source: "joba1-extension", type: "alert-progress", site: "jobup", step: "code: 482913" });
    await flushPromises();
    expect(wrapper.text()).toBe("0.64.0 -");
    send({ source: "joba1-extension", type: "alert-progress", site: "jobup", step: "sent" });
    await flushPromises();
    expect(wrapper.text()).toBe("0.64.0 sent");
  });

  it("l’attribut posé avant le chargement de la page suffit", () => {
    document.documentElement.dataset.joba1Extension = "0.64.0";
    expect(mount(Probe).text()).toBe("0.64.0 -");
  });
});

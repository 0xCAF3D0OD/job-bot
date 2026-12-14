import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

const assistant = { available: ref(false) };
vi.mock("../composables/useAssistant", () => ({ useAssistant: () => assistant }));
const auth = { me: ref<{ demo: boolean } | null>({ demo: true }) };
vi.mock("../composables/useAuth", () => ({ useAuth: () => auth }));

import AssistantDemoView from "./AssistantDemoView.vue";

beforeEach(() => {
  assistant.available.value = false;
  auth.me.value = { demo: true };
});

describe("L’onglet Assistant de la démo (Kevin, 14.12, écart n° 5)", () => {
  it("dans la démo sans IA, la page le dit en un titre", () => {
    const wrapper = mount(AssistantDemoView, { global: { stubs: { TroupeScene: true } } });
    expect(wrapper.find("[data-test=assistant-demo] h1").text()).toBe("L’assistant n’est pas disponible dans la démo.");
  });

  it("avec l’IA branchée, ou hors de la démo, rien : le panneau de l’Assistant occupe la page", () => {
    assistant.available.value = true;
    expect(mount(AssistantDemoView).find("[data-test=assistant-demo]").exists()).toBe(false);
    assistant.available.value = false;
    auth.me.value = { demo: false };
    expect(mount(AssistantDemoView).find("[data-test=assistant-demo]").exists()).toBe(false);
  });
});

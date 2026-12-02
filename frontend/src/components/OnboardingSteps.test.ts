import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";

import OnboardingSteps from "./OnboardingSteps.vue";

// L'en-tête des premiers pas sur ordinateur (décision de Kevin du 02.12.2026) : des points reliés par des traits.
describe("OnboardingSteps", () => {
  it("étape 2 sur 4 : un point fait, le point en cours, deux à venir ; un trait coloré", () => {
    const w = mount(OnboardingSteps, { props: { step: 2 } });
    const dots = w.findAll(".onb-steps-dot");
    expect(dots.map((d) => d.classes().filter((c) => c !== "onb-steps-dot").join(" "))).toEqual(["on", "current", "", ""]);
    expect(w.findAll(".onb-steps-line").map((l) => l.classes().includes("on"))).toEqual([true, false, false]);
    expect(w.get("[data-test=welcome-dots]").attributes("aria-label")).toBe("Étape 2 sur 4");
  });

  it("étape 4 sur 4 : trois points faits, tous les traits colorés, le dernier en cours", () => {
    const w = mount(OnboardingSteps, { props: { step: 4 } });
    expect(w.findAll(".onb-steps-dot.on")).toHaveLength(3);
    expect(w.findAll(".onb-steps-dot")[3]!.classes()).toContain("current");
    expect(w.findAll(".onb-steps-line.on")).toHaveLength(3);
  });
});

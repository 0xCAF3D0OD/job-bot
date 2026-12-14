import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import ListCard from "./ListCard.vue";

const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/:p(.*)*", component: { template: "<div />" } }] });

function sub(props: { company: string | null; lead?: string | null }): string {
  const wrapper = mount(ListCard, { props: { title: "Monteur", location: "Lausanne, VD", to: "/offres", ...props }, global: { plugins: [router] } });
  return wrapper.get(".list-card-sub").text();
}

describe("ListCard, deuxième ligne d'une offre d'agence (Kevin, 11.12)", () => {
  it("« Agence » devant le nom, la ville ensuite", () => {
    expect(sub({ company: "Adecco", lead: "Agence" })).toBe("Agence Adecco · Lausanne");
    expect(sub({ company: "ADECCO", lead: "Agence" })).toBe("Agence Adecco · Lausanne");
  });

  it("ni nom en double, ni nom absent", () => {
    expect(sub({ company: "Agence Interim SA", lead: "Agence" })).toBe("Agence Interim SA · Lausanne");
    expect(sub({ company: null, lead: "Agence" })).toBe("Agence · Lausanne");
  });

  it("sans agence, l'entreprise seule", () => {
    expect(sub({ company: "Coop" })).toBe("Coop · Lausanne");
  });
});

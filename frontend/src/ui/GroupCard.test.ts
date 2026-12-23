import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import GroupCard from "./GroupCard.vue";
import GroupRow from "./GroupRow.vue";

const sfc = (name: string) => readFileSync(resolve(process.cwd(), "src/ui", name), "utf8");

// Les cartes à entête du téléphone (décision de Kevin du 22.12, docs/decisions/archive/2026-12-22-1526-cartes-entete-telephone.md).
describe("GroupCard (points 1 à 3, 7 et 11)", () => {
  it("un h2 avec un bouton : titre, nombre, chevron ; aria-expanded et aria-controls lisent le corps", () => {
    const wrapper = mount(GroupCard, {
      props: { titre: "À relancer", id: "envoyees-relancer", compte: "2 candidatures", teinte: "peche" },
      slots: { default: "<p data-test='ligne'>Une ligne</p>" },
    });
    const section = wrapper.get("section");
    expect(section.attributes("aria-label")).toBe("À relancer");
    expect(section.attributes("data-teinte")).toBe("peche");
    expect(sfc("GroupCard.vue")).toContain('.ui-groupe[data-teinte="peche"] { --carte-fond: var(--card-peach)');
    const button = wrapper.get("h2 button");
    expect(button.text()).toContain("À relancer");
    expect(button.text()).toContain("2 candidatures");
    expect(button.attributes("aria-expanded")).toBe("true");
    expect(button.attributes("aria-controls")).toBe("envoyees-relancer");
    expect(wrapper.get("#envoyees-relancer").attributes("hidden")).toBeUndefined();
    expect(wrapper.find("[data-test=ligne]").exists()).toBe(true);
  });

  it("replié : le corps est hidden, le chevron tourne, le bouton dit fermé ; un clic demande le changement", async () => {
    const wrapper = mount(GroupCard, { props: { titre: "Passés", id: "rdv-passes", ouvert: false } });
    const button = wrapper.get("h2 button");
    expect(button.attributes("aria-expanded")).toBe("false");
    expect(wrapper.get("#rdv-passes").attributes("hidden")).toBeDefined();
    expect(wrapper.get(".ui-groupe-chevron-icone").classes()).toContain("ferme");
    await button.trigger("click");
    expect(wrapper.emitted("toggle")).toHaveLength(1);
  });

  it("sans repli (Compte) : ni bouton ni chevron, le corps n'est jamais caché", () => {
    const wrapper = mount(GroupCard, { props: { titre: "Préférences", id: "compte-pref", repliable: false, ouvert: false } });
    expect(wrapper.find("h2 button").exists()).toBe(false);
    expect(wrapper.find(".ui-groupe-chevron").exists()).toBe(false);
    expect(wrapper.get("h2").text()).toBe("Préférences");
    expect(wrapper.get("#compte-pref").attributes("hidden")).toBeUndefined();
  });

  it("la dernière carte prend la hauteur restante ; la couche passe au-dessus de la précédente ; le blanc d'Offres", () => {
    const wrapper = mount(GroupCard, { props: { titre: "Autres offres", id: "o", derniere: true, couche: 3, teinte: "blanc" } });
    expect(wrapper.get("section").classes()).toContain("derniere");
    expect(wrapper.get("section").attributes("style")).toContain("z-index: 3");
    expect(wrapper.get("section").attributes("data-teinte")).toBe("blanc");
    expect(sfc("GroupCard.vue")).toContain('.ui-groupe[data-teinte="blanc"] { --carte-fond: var(--surface); --tuile-fond: var(--tile-muted); }');
  });
});

describe("GroupRow (points 4 à 6)", () => {
  it("un lien qui ouvre une page : chevron à droite, titre et sous-titre, clic simple rendu à la page", async () => {
    const wrapper = mount(GroupRow, {
      props: { href: "/candidatures/suivi?candidature=1", chevron: true, titre: "DevOps Engineer", sous: "Alpstack, 12 nov.", label: "DevOps Engineer, Alpstack" },
    });
    const a = wrapper.get("a");
    expect(a.attributes("href")).toBe("/candidatures/suivi?candidature=1");
    expect(a.attributes("aria-label")).toBe("DevOps Engineer, Alpstack");
    expect(wrapper.get(".ui-ligne-titre").text()).toBe("DevOps Engineer");
    expect(wrapper.get(".ui-ligne-sous").text()).toBe("Alpstack, 12 nov.");
    expect(wrapper.find(".ui-ligne-chevron").exists()).toBe(true);
    await a.trigger("click", { button: 0 });
    expect(wrapper.emitted("select")).toHaveLength(1);
  });

  it("une ligne qui ne mène nulle part n'a pas de chevron (action, ligne statique)", () => {
    const action = mount(GroupRow, { props: { titre: "Collecter maintenant", retrait: "icone", taille: "petite" } });
    expect(action.get("button").attributes("type")).toBe("button");
    expect(action.find(".ui-ligne-chevron").exists()).toBe(false);
    const fixe = mount(GroupRow, { props: { statique: true, titre: "camille.exemple@exemple.ch" } });
    expect(fixe.find("a, button").exists()).toBe(false);
    expect(fixe.find(".ui-ligne-chevron").exists()).toBe(false);
  });

  it("le voile d'appui : en CSS (:active), après 80 ms, retiré dès que le doigt bouge ; un écouteur touchstart pour Safari", () => {
    // jsdom ne connaît pas :active : le rendu est vérifié par Playwright (captures « appui » de la PR), ici la règle.
    const css = sfc("GroupRow.vue");
    expect(css).toContain(".ui-ligne:not(.statique):active { box-shadow: inset 0 0 0 100vmax var(--pressed); transition: box-shadow 0s 80ms; }");
    expect(css).toMatch(/@media \(hover: hover\) \{ \.ui-ligne:not\(\.statique\):hover/);
    const touches: string[] = [];
    const add = vi.spyOn(HTMLElement.prototype, "addEventListener").mockImplementation(function (type: string) {
      touches.push(type);
    });
    mount(GroupRow, { props: { href: "#", chevron: true, titre: "Ligne" } });
    add.mockRestore();
    expect(touches).toContain("touchstart");
  });

  it("le trait en retrait suit la tuile, l'icône ou le bord ; il peut être forcé ou retiré", () => {
    expect(mount(GroupRow, { props: { titre: "a" } }).classes()).toContain("retrait-tuile");
    expect(mount(GroupRow, { props: { titre: "a", retrait: "icone" } }).classes()).toContain("retrait-icone");
    expect(mount(GroupRow, { props: { titre: "a", trait: true } }).classes()).toContain("avec-trait");
    expect(mount(GroupRow, { props: { titre: "a", trait: false } }).classes()).toContain("sans-trait");
  });
});

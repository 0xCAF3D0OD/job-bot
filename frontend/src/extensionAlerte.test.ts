// Le formulaire « Créer une alerte » de LinkedIn (extension/alertes.js, alert-selectors.js,
// docs/142 §4), sur une page type (extension/fixtures/alertes/) : l'adresse dans le champ e-mail,
// avec les événements input et change ; jamais le bouton d'envoi ; le repli quand les sélecteurs
// ne trouvent plus le champ. Jamais jobup ni jobs.ch : l'extension ne touche plus aux pages
// JobCloud (Kevin, 29.12.2026, règle I-6).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { beforeAll, describe, expect, it } from "vitest";

type Rules = { name: string; hosts: string[]; forms: string[]; email: string[]; marker: string; opener: string };
type Result = { form: boolean; filled: boolean };
let fillForm: (rules: Rules, address: string | null) => Result;
let rules: Record<string, Rules>;

const ADDRESS = "kevin.k3x@alertes.joba1.ch";
const dir = resolve(__dirname, "../../extension/fixtures/alertes");
const manifest = JSON.parse(readFileSync(resolve(__dirname, "../../extension/manifest.json"), "utf-8"));

function open(file: string): { events: string[]; submitted: () => boolean } {
  document.body.innerHTML = readFileSync(resolve(dir, file), "utf-8");
  const events: string[] = [];
  for (const input of document.querySelectorAll("input")) {
    for (const type of ["input", "change"]) input.addEventListener(type, () => events.push(`${input.name}:${type}`));
  }
  let submitted = false;
  document.addEventListener("submit", (event) => {
    submitted = true;
    event.preventDefault();
  });
  for (const button of document.querySelectorAll("button")) button.addEventListener("click", () => (submitted = true));
  return { events, submitted: () => submitted };
}

const value = (selector: string) => document.querySelector<HTMLInputElement>(selector)!.value;

beforeAll(async () => {
  // @ts-expect-error script de l'extension, sans types
  await import("../../extension/alert-selectors.js");
  // @ts-expect-error script de l'extension, sans types (passé tel quel à la page)
  await import("../../extension/alertes.js");
  const g = globalThis as unknown as {
    jobA1AlertForm: typeof fillForm;
    jobA1AlertSelectors: typeof rules;
  };
  fillForm = g.jobA1AlertForm;
  rules = g.jobA1AlertSelectors;
});

describe("remplir le formulaire d’alerte de LinkedIn", () => {
  it("le champ de la fenêtre d’alerte seulement, input et change, sans envoyer", () => {
    const page = open("linkedin.html");
    expect(fillForm(rules.linkedin!, ADDRESS)).toEqual({ form: true, filled: true });
    expect(value("#job-alert-email")).toBe(ADDRESS);
    expect(page.events).toEqual(["email:input", "email:change"]);
    expect(page.submitted()).toBe(false);
  });

  it("à l’ouverture, sans adresse : le formulaire est reconnu, rien n’est rempli", () => {
    open("linkedin.html");
    expect(fillForm(rules.linkedin!, null)).toEqual({ form: true, filled: false });
    expect(value("#job-alert-email")).toBe("");
  });

  it("sélecteurs cassés : le formulaire est là, le champ pas trouvé → repli « Copier »", () => {
    const page = open("linkedin-casse.html");
    expect(fillForm(rules.linkedin!, ADDRESS)).toEqual({ form: true, filled: false });
    expect(value("input[name=x1]")).toBe("");
    expect(page.events).toEqual([]);
  });

  it("fenêtre d’alerte fermée : pas de formulaire, ni la recherche ni la newsletter remplies", () => {
    open("linkedin-sans-fenetre.html");
    expect(fillForm(rules.linkedin!, ADDRESS)).toEqual({ form: false, filled: false });
    expect(value("input[name=newsletter]")).toBe("");
  });
});

describe("les sites et leurs accès", () => {
  it("host_permissions : linkedin.com seulement, jamais une page JobCloud (règle I-6)", () => {
    const hosts = Object.values(rules).flatMap((r) => r.hosts.map((h) => `https://${h}/*`));
    expect([...manifest.host_permissions].sort()).toEqual(hosts.sort());
    expect(Object.keys(rules)).toEqual(["linkedin"]);
    expect(JSON.stringify(manifest)).not.toMatch(/jobup|jobs\.ch/);
    expect(manifest.host_permissions.join(" ")).not.toMatch(/all_urls|\*\.|auth\./);
    expect(manifest.permissions).not.toContain("<all_urls>");
  });

  it("plus aucune fonction qui lit ou colle un code dans une page", () => {
    const g = globalThis as Record<string, unknown>;
    expect(g.jobA1AlertProbe).toBeUndefined();
    expect(g.jobA1PasteCode).toBeUndefined();
  });
});

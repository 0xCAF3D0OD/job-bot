import { describe, expect, it } from "vitest";

import { buildExcerpt, markSegments, matchedPassages, oneLine, skillQuote } from "./offerPassages";

describe("passages de l'annonce retrouvés dans le profil", () => {
  it("lit les passages vérifiés par le serveur, rien pour une note plus ancienne", () => {
    expect(matchedPassages({ passages: ["clusters Kubernetes"] })).toEqual(["clusters Kubernetes"]);
    expect(matchedPassages({} as { passages: string[] })).toEqual([]);
  });

  it("retrouve un passage malgré un retour à la ligne, une insécable, la casse ou l'apostrophe", () => {
    const text = "Vous faites évoluer l’infrastructure avec Terraform et Ansible.";
    const marks = markSegments(text, ["l'infrastructure avec\nTerraform", "terraform et\u00a0ansible"]).filter((s) => s.mark);
    // Le texte affiché reste celui de l'annonce.
    expect(marks.map((m) => m.text)).toEqual(["l’infrastructure avec Terraform"]);
    expect(markSegments(text, ["Terraform et\u00a0Ansible"]).filter((s) => s.mark)[0]!.text).toBe("Terraform et Ansible");
  });

  it("garde un texte court en entier", () => {
    const excerpt = buildExcerpt("Vous gérez Kubernetes et Terraform.", ["Kubernetes", "Terraform"]);
    expect(excerpt.built).toBe(false);
    expect(excerpt.count).toBe(2);
    expect(excerpt.segments.map((s) => s.text).join("")).toBe("Vous gérez Kubernetes et Terraform.");
  });

  it("construit l'extrait d'un texte long autour des passages, reliés par (…)", () => {
    const filler = "Notre entreprise familiale existe depuis cinquante ans et grandit chaque année. ";
    const text = `${filler}Vous exploitez nos clusters Kubernetes multi-régions. ${filler}${filler}Vous écrivez l’infrastructure avec Terraform et Ansible. ${filler}`;
    const excerpt = buildExcerpt(text, ["Kubernetes", "Terraform", "Ansible"], 150);
    const shown = excerpt.segments.map((s) => s.text).join("");
    expect(excerpt.built).toBe(true);
    expect(shown.startsWith("(…) ")).toBe(true);
    expect(shown).toContain(" (…) ");
    expect(excerpt.count).toBe(3);
    expect(shown.length).toBeLessThanOrEqual(170);
  });

  it("retire en entier un fragment qui ne tient pas, sans couper un passage surligné", () => {
    const filler = "Un long paragraphe sans rapport avec le profil, qui parle de la cantine et du parking. ";
    const text = `Kubernetes au quotidien. ${filler}${filler}Terraform aussi. ${filler}${filler}Et enfin Ansible.`;
    const excerpt = buildExcerpt(text, ["Kubernetes", "Terraform", "Ansible"], 70);
    const marks = excerpt.segments.filter((s) => s.mark).map((s) => s.text);
    expect(marks.length).toBeLessThan(3);
    for (const mark of marks) expect(["Kubernetes", "Terraform", "Ansible"]).toContain(mark);
  });

  it("sans passage retrouvé, donne le début de l'annonce, que la page coupe", () => {
    const text = "Vous rejoignez une petite équipe. ".repeat(30).trim();
    const excerpt = buildExcerpt(text, []);
    expect(excerpt.count).toBe(0);
    expect(excerpt.built).toBe(true);
    expect(excerpt.segments).toHaveLength(1);
    expect(text.startsWith(excerpt.segments[0]!.text)).toBe(true);
    expect(excerpt.segments[0]!.text.length).toBeGreaterThan(300);
  });
});

describe("skillQuote (Kevin 14.12)", () => {
  const asks = (...words: string[]) => words.map((text) => ({ text, covered: true }));
  it("prend la phrase qui contient le plus de compétences, pas la première", () => {
    const quote = skillQuote({
      description: "Python est un plus. Vous travaillez avec Kubernetes, Terraform et Python.\nAvantages : vélo.",
      snippet: null,
      keywords_asks: asks("Kubernetes", "Terraform", "Python"),
    });
    expect(quote!.segments.map((s) => s.text).join("")).toBe("Vous travaillez avec Kubernetes, Terraform et Python.");
    expect(quote!.segments.filter((s) => s.mark).map((s) => s.text)).toEqual(["Kubernetes", "Terraform", "Python"]);
    expect(quote!.count).toBe(3);
  });
  it("ne surligne qu'un mot entier et ignore les compétences non couvertes", () => {
    const quote = skillQuote({
      description: "Google Cloud demandé. Go et Rust en production.",
      snippet: null,
      keywords_asks: [{ text: "Go", covered: true }, { text: "Rust", covered: false }],
    });
    expect(quote!.segments.map((s) => s.text).join("")).toBe("Go et Rust en production.");
    expect(quote!.segments.filter((s) => s.mark).map((s) => s.text)).toEqual(["Go"]);
  });
  it("aucune phrase ou aucune compétence couverte : pas de citation", () => {
    expect(skillQuote({ description: "Une belle équipe.", snippet: null, keywords_asks: asks("Kubernetes") })).toBeNull();
    expect(skillQuote({ description: "Kubernetes.", snippet: null, keywords_asks: [] })).toBeNull();
  });
  it("200 caractères au plus, coupée entre deux mots, la compétence gardée", () => {
    const long = `${"Notre équipe ".repeat(20)}travaille avec Kubernetes ${"tous les jours ".repeat(20)}`;
    const quote = skillQuote({ description: long, snippet: null, keywords_asks: asks("Kubernetes") });
    const text = quote!.segments.map((s) => s.text).join("");
    expect(text.length).toBeLessThanOrEqual(200);
    expect(text.startsWith("(…) ")).toBe(true);
    expect(text.endsWith(" (…)")).toBe(true);
    expect(quote!.segments.some((s) => s.mark && s.text === "Kubernetes")).toBe(true);
  });
});

describe("oneLine (Kevin 14.12 : 32 caractères)", () => {
  it("garde un texte court, coupe un texte long entre deux mots avec « … »", () => {
    expect(oneLine("Terraform : Azure et AWS.")).toBe("Terraform : Azure et AWS.");
    expect(oneLine("Python : scripts et services en production.")).toBe("Python : scripts et services en…");
    expect(oneLine("Python : scripts et services en production.").length).toBeLessThanOrEqual(32);
    expect(oneLine("Terraform : infrastructure sur Azure et AWS.")).toBe("Terraform : infrastructure sur…");
  });
});

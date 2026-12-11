import { describe, expect, it } from "vitest";
import { companyName } from "./companyName";

describe("companyName (règle des noms d'entreprise, 9.12)", () => {
  it.each([
    ["COOP", "Coop"],
    ["LIDL", "Lidl"],
    ["UBS", "UBS"],
    ["HÔPITAL DE LA RIVIERA", "Hôpital de la Riviera"],
    ["SAINT-GOBAIN", "Saint-Gobain"],
    ["L'ORÉAL", "L'Oréal"],
    ["CAFÉ D'ORIENT", "Café d'Orient"],
    ["INFOMANIAK NETWORK SA", "Infomaniak Network SA"],
    ["kDrive", "kDrive"],
  ])("%s → %s", (raw, shown) => {
    expect(companyName(raw)).toBe(shown);
  });

  it("garde l'écriture des formes juridiques", () => {
    expect(companyName("DUPONT SARL")).toBe("Dupont Sàrl");
    expect(companyName("ROSSI SAGL")).toBe("Rossi Sagl");
    expect(companyName("MÜLLER GMBH")).toBe("Müller GmbH");
    expect(companyName("MARTIN & CIE")).toBe("Martin & Cie");
    expect(companyName("ACME LTD")).toBe("Acme Ltd");
  });

  it("garde les sigles de la liste, même dans un trait d'union", () => {
    expect(companyName("EPFL")).toBe("EPFL");
    expect(companyName("HES-SO VALAIS")).toBe("HES-SO Valais");
    expect(companyName("CHUV CENTRE HOSPITALIER")).toBe("CHUV Centre Hospitalier");
  });

  it("garde les sigles ajoutés le 11.12", () => {
    for (const sigle of ["UBP", "API", "LTM", "MSD", "SIX", "RUAG", "NVIDIA"]) {
      expect(companyName(sigle)).toBe(sigle);
      expect(companyName(`${sigle} SA`)).toBe(`${sigle} SA`);
    }
  });

  it("met les petits mots en minuscules seulement à l'intérieur du nom", () => {
    expect(companyName("LA POSTE")).toBe("La Poste");
    expect(companyName("ÉTAT DE VAUD")).toBe("État de Vaud");
    expect(companyName("LES BOULANGERS ET FILS")).toBe("Les Boulangers et Fils");
  });

  it("laisse les mots avec un chiffre et les noms vides", () => {
    expect(companyName("3M SUISSE")).toBe("3M Suisse");
    expect(companyName(null)).toBeNull();
    expect(companyName("")).toBe("");
  });

  it("garde l'apostrophe typographique", () => {
    expect(companyName("L’ORÉAL SUISSE SA")).toBe("L’Oréal Suisse SA");
  });
});

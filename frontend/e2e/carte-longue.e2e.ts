// Jamais de retour à la ligne dans une carte de liste (décision de Kevin du 01.12.2026, point 6 ;
// docs/decisions/2026-12-01-1515-score-sobre.md) : le titre, « entreprise · lieu » et la rangée de pastilles tiennent
// chacun sur une ligne, coupés par « … » ; ce qui ne tient pas dans la rangée est coupé. La hauteur d'une carte ne
// dépend donc pas du texte.
//
// Le test copie une carte d'offre de la liste, lui donne un titre de 80 caractères, une entreprise de 60 caractères et
// 6 pastilles (et « +2 »), la pose sous l'originale, et compare les deux hauteurs, en 390 et en 1440 (clair et sombre).
import { expect, test } from "@playwright/test";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

const TITRE = "Responsable administratif et financier de la coordination régionale des projets RH et formation".slice(0, 80);
const ENTREPRISE = "Fondation intercommunale pour l'accueil et l'insertion professionnelle".slice(0, 60);
const PASTILLES = ["Agence", "Gardée", "Provisoire", "80 à 100 %", "Contrat à durée indéterminée", "Télétravail partiel"];

test("une carte au texte très long garde la hauteur d'une carte courte", async ({ page }) => {
  expect(TITRE.length).toBe(80);
  expect(ENTREPRISE.length).toBe(60);
  await page.clock.setFixedTime(new Date(HEURE));
  await page.goto("/candidatures/offres");
  await page.waitForLoadState("networkidle");
  const carte = page.locator("a.list-card").first();
  await carte.waitFor();
  await page.evaluate(() => document.fonts.ready);

  const { courte, longue, debordements } = await carte.evaluate(
    (el, { titre, entreprise, pastilles }) => {
      const copie = el.cloneNode(true) as HTMLElement;
      copie.removeAttribute("aria-current");
      copie.setAttribute("data-e2e-copie", "");
      copie.querySelector(".list-card-title")!.textContent = titre;
      const sous = copie.querySelector(".list-card-sub");
      if (sous) sous.textContent = `${entreprise} · Lausanne`;
      let rangee = copie.querySelector(".list-card-chips");
      if (!rangee) {
        rangee = document.createElement("span");
        rangee.className = "list-card-chips";
        copie.append(rangee);
      }
      const modele = rangee.firstElementChild;
      // Les 6 pastilles, puis le compteur « +2 » de ce qui ne tient pas (classe .more, comme OfferCard).
      rangee.replaceChildren(
        ...[...pastilles, "+2"].map((texte, i) => {
          const p = (modele?.cloneNode(false) as HTMLElement | undefined) ?? document.createElement("span");
          p.className = i === pastilles.length ? "more" : "";
          p.textContent = texte;
          return p;
        }),
      );
      el.after(copie);
      const coupe = (e: Element | null) => !!e && getComputedStyle(e).whiteSpace === "nowrap" && e.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(e).lineHeight || "0") + 1;
      const debordements = [
        ...[copie.querySelector(".list-card-title"), copie.querySelector(".list-card-sub")].filter((e) => e && !coupe(e)).map((e) => e!.className),
        ...(rangee.getBoundingClientRect().height > (rangee.lastElementChild?.getBoundingClientRect().height ?? 0) + 1 ? ["rangée de pastilles plus haute qu'une pastille"] : []),
        ...(copie.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5 ? ["la carte dépasse de l'écran"] : []),
      ];
      return { courte: el.getBoundingClientRect().height, longue: copie.getBoundingClientRect().height, debordements };
    },
    { titre: TITRE, entreprise: ENTREPRISE, pastilles: PASTILLES },
  );

  expect(debordements, "titre, entreprise et pastilles sur une ligne chacun").toEqual([]);
  expect(longue, "la carte longue a la hauteur de la carte courte").toBeCloseTo(courte, 0);
});

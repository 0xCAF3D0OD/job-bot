// Une notification fait exactement deux lignes, à hauteur fixe (décision de Kevin du 01.12.2026, partie D, points 1
// et 5) : le titre sur une ligne, coupé par « … », le sous-titre sur une ligne qui finit par « , heure » ou
// « , date » (« · » sur ordinateur), l’heure jamais coupée.
//
// Le test copie la première notification de la page, lui donne un titre et un sous-titre de 120 caractères, la pose
// sous l'originale (sur ordinateur, avec sa ligne .notif-line), et compare les deux hauteurs, en 390 (carte) et en 1440 (ligne), clair et sombre.
import { expect, test } from "@playwright/test";

const HEURE = process.env.E2E_TIME ?? "2026-11-18T10:00:00+01:00";

const LONG = "Justificatifs de novembre à remettre avant le 7 décembre, avec cinq lignes à compléter et trois recherches à déclarer";
const TITRE = LONG.padEnd(120, " x").slice(0, 120);
const SOUS_TITRE = `Avant le 7 déc. · ${LONG}`.padEnd(120, " x").slice(0, 120);

test("une notification au texte très long garde la hauteur d'une notification courte", async ({ page }) => {
  expect(TITRE.length).toBe(120);
  expect(SOUS_TITRE.length).toBe(120);
  await page.clock.setFixedTime(new Date(HEURE));
  await page.goto("/notifications");
  await page.waitForLoadState("networkidle");
  const notification = page.locator("[data-test=notification]").first();
  await notification.waitFor();
  await page.evaluate(() => document.fonts.ready);

  const { courte, longue, defauts } = await notification.evaluate(
    (el, { titre, sousTitre }) => {
      // Sur ordinateur, la ligne et son « ··· » vont ensemble (.notif-line) : on copie la ligne entière.
      const ligne = el.closest(".notif-line") ?? el;
      const copieLigne = ligne.cloneNode(true) as HTMLElement;
      copieLigne.setAttribute("data-e2e-copie", "");
      const copie = (copieLigne.matches("[data-test=notification]") ? copieLigne : copieLigne.querySelector("[data-test=notification]")!) as HTMLElement;
      const titreEl = copie.querySelector(".ui-ligne-titre, .ui-ligne-notif-titre, .notif-row-title")!;
      titreEl.textContent = titre;
      const texteEl = copie.querySelector(".ui-carte-notif-phrase, .ui-ligne-notif-phrase, .notif-row-text");
      if (texteEl) texteEl.textContent = sousTitre;
      const heureEl = copie.querySelector(".ui-carte-notif-heure, .ui-ligne-notif-heure, .notif-row-time")!;
      ligne.after(copieLigne);
      const uneLigne = (e: Element | null) =>
        !!e && e.getBoundingClientRect().height < 2 * parseFloat(getComputedStyle(e).lineHeight || "0") - 1;
      const coupe = (e: Element | null) => !!e && e.scrollWidth > e.clientWidth && getComputedStyle(e).textOverflow === "ellipsis";
      const sous = heureEl.parentElement!;
      const boite = copie.getBoundingClientRect();
      const heure = heureEl.getBoundingClientRect();
      const defauts = [
        ...(uneLigne(titreEl) ? [] : ["le titre passe sur deux lignes"]),
        ...(coupe(titreEl) ? [] : ["le titre n'est pas coupé par « … »"]),
        ...(uneLigne(sous) ? [] : ["le sous-titre passe sur deux lignes"]),
        ...(texteEl && !coupe(texteEl) ? ["le sous-titre n'est pas coupé par « … »"] : []),
        ...(heure.width > 0 && heure.right <= boite.right + 0.5 && /\d/.test(heureEl.textContent ?? "") ? [] : ["l'heure est cachée"]),
        ...(boite.right > document.documentElement.clientWidth + 0.5 ? ["la notification dépasse de l'écran"] : []),
      ];
      return { courte: el.getBoundingClientRect().height, longue: boite.height, defauts };
    },
    { titre: TITRE, sousTitre: SOUS_TITRE },
  );

  expect(defauts, "titre et sous-titre sur une ligne chacun, l'heure visible").toEqual([]);
  expect(longue, "la notification longue a la hauteur de la courte").toBeCloseTo(courte, 0);
});

"""Test de l'audit des règles (1.6.3) : la mesure « texte à moins de 1,25 rem du bord » ignore la
partie cachée d'un texte coupé par « … » (1.6.2), mais trouve toujours un vrai texte collé au bord.

    make test-audit
"""

import os
import sys
from pathlib import Path

import pytest
from playwright.sync_api import Page, sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from regles import AUDIT, MAX_WORDS, hand_titles, missing_glyphs

LONG = "Pour les formulaires de candidature, facultatif, quatre sur cinq"
BASE = """
<style>
  body { margin: 0; font: 16px/1.5 sans-serif; }
  .form-card { width: 320px; border: 1px solid #ccc; box-sizing: border-box; }
  .cut { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
</style>
<main>%s</main>
"""


@pytest.fixture(scope="module")
def page():
    with sync_playwright() as p:
        # CHROME si donné ; sinon le Chrome installé ; sinon le Chromium de Playwright (la CI).
        chrome = os.environ.get("CHROME")
        if chrome:
            browser = p.chromium.launch(executable_path=chrome)
        else:
            try:
                browser = p.chromium.launch(channel="chrome")
            except Exception:
                browser = p.chromium.launch()
        yield browser.new_page(viewport={"width": 400, "height": 400})
        browser.close()


def faults(page: Page, body: str, setup: str = "") -> list[str]:
    page.set_content(BASE % body)
    if setup:
        page.evaluate(setup)
    return [f for f in page.evaluate(AUDIT, MAX_WORDS) if "du bord" in f]


# Le bord se mesure depuis l'extérieur de la carte : 4 px de marge et 1 px de bordure font 5 px.


def test_un_vrai_texte_colle_au_bord_est_trouve(page: Page) -> None:
    found = faults(
        page, '<div class="form-card" style="padding: 24px 4px"><p>Texte collé</p></div>'
    )
    assert found and "texte à 5 px du bord" in found[0]


def test_la_partie_cachee_d_un_texte_coupe_ne_compte_pas(page: Page) -> None:
    # La carte est taillée pour que le texte entier finisse à 4 px de son bord droit : avant la
    # 1.6.2, l'audit le comptait. Coupé à 200 px, sa partie visible en est loin.
    body = (
        '<div class="form-card" style="padding: 24px 0 24px 24px">'
        f'<span class="cut" style="width: 200px">{LONG}</span></div>'
    )
    setup = """() => {
      const span = document.querySelector('.cut');
      const range = document.createRange();
      range.selectNodeContents(span.firstChild);
      const full = range.getBoundingClientRect().width;
      document.querySelector('.form-card').style.width = `${1 + 24 + full + 4 + 1}px`;
    }"""
    assert faults(page, body, setup) == []


def test_un_texte_coupe_mais_visible_pres_du_bord_est_trouve(page: Page) -> None:
    # Coupé par « … », mais sa partie visible touche le bord : c'est un vrai défaut.
    body = f'<div class="form-card" style="padding: 24px 4px"><span class="cut">{LONG}</span></div>'
    found = faults(page, body)
    assert found and "texte à 5 px du bord" in found[0]


def stuck(page: Page, body: str) -> list[str]:
    page.set_content(BASE % body)
    return [f for f in page.evaluate(AUDIT, MAX_WORDS) if "texte collé" in f]


def test_un_vrai_texte_colle_a_celui_du_dessus_est_trouve(page: Page) -> None:
    line = '<p style="margin: 0; line-height: 1.2">%s</p>'
    body = line % "Premier texte" + line % "Second texte"
    assert stuck(page, body)


def test_un_texte_rogne_par_une_fiche_qui_defile_ne_compte_pas(page: Page) -> None:
    # 1.6.19 : sur téléphone, le détail d'une offre est une fiche fixée qui défile en elle-même ;
    # sa suite, rognée sous l'écran, n'est pas visible et ne colle à rien.
    body = (
        '<div style="position: fixed; inset: 0; overflow: auto; background: #fff">'
        '<div style="height: 430px"></div>'
        '<p style="margin: 0; line-height: 1">Suite rognée de la fiche</p></div>'
        '<div style="height: 448px"></div>'
        '<p style="margin: 0; line-height: 1">Il te manque : Spark, SQL</p>'
    )
    assert stuck(page, body) == []


def curved(page: Page, body: str) -> list[str]:
    page.set_content(BASE % body)
    return [f for f in page.evaluate(AUDIT, MAX_WORDS) if "remonte" in f]


def test_un_trait_qui_remonte_au_bout_est_trouve_et_un_trait_droit_non(page: Page) -> None:
    # L'onglet souligné avec un coin arrondi : le trait remonte sur les côtés (capture de Kevin, 2026-11-05).
    tab = '<a class="%s" style="display: inline-block; border-bottom: 3px solid blue; border-radius: %s">Catalogue</a>'
    assert len(curved(page, tab % ("tab", "8px"))) == 1
    assert curved(page, tab % ("tab", "0")) == []
    # Un cadre complet arrondi, ou un trait transparent (l'onglet inactif), n'est pas un trait qui remonte.
    assert curved(page, '<div style="border: 1px solid #ccc; border-radius: 8px">Carte</div>') == []
    assert curved(page, '<a style="display: inline-block; border-bottom: 3px solid transparent; border-radius: 8px">Suivies</a>') == []


def test_un_tiret_cadratin_visible_est_trouve_et_un_cache_non(page: Page) -> None:
    """Signes d'écriture IA (16.12.2026) : aucun U+2014 dans le texte visible des pages."""
    page.set_content(
        BASE
        % (
            "<p>Ingénieur \u2014 Exemple SA</p><p>Ingénieur \u00b7 Exemple SA</p>"
            '<p style="display: none">caché \u2014 ici</p><p>Alerte \u2013</p>'
        )
    )
    found = [f for f in page.evaluate(AUDIT, MAX_WORDS) if "tiret cadratin" in f]
    assert found == ["tiret cadratin : « Ingénieur \u2014 Exemple SA »"]


def test_police_manuscrite_contient_chaque_caractere_des_titres():
    """Caveat Brush (11b) : chaque caractère des 4 fins de titre du téléphone (« Recevoir. » de l'étape Alerte, 13.11 au soir ;
    « En trier 3. » retiré avec le tri du téléphone, 17.12), de « fait ! », de « te revoir. » (connexion,
    2026-11-05), des fins du titre d’Aujourd’hui (sans point final, 14.12) et de « envoyée. » (maquette du 8 novembre) est dans la table cmap du sous-ensemble ; un caractère absent est bien signalé."""
    titles = hand_titles()
    assert titles == [
        "plus vivre.", "Ton CV suffit.", "Juste les tiennes.", "Recevoir.", "fait !", "te revoir.",
        "1 justificatif en retard,", "1 justificatif en retard", "pause", "Jour de repos", "à envoyer", "à jour",
        "puis 0123456789 candidatures", "envoyée.",
    ]
    assert missing_glyphs() == []
    # Les titres manuscrits composés à l'écran (lot du 11 novembre au soir : « 3 offres pour toi », « octobre est
    # remis ! », « 1 justificatif en retard, ») : les minuscules, les chiffres et les accents des mois sont là.
    assert missing_glyphs(texts=["abcdefghijklmnopqrstuvwxyz 0123456789 .,!?’:- àâçéèêîôû"]) == []
    # Les notes des cartes de l'éventail (§20 du 15 novembre) : toutes les majuscules, « · » et les accents. « ↗ » n'existe
    # pas dans Caveat Brush ; « ñ » n'est pas dans le sous-ensemble.
    assert missing_glyphs(texts=["ABCDEFGHIJKLMNOPQRSTUVWXYZ · ÀÉÈÇ ëïüùœ"]) == []
    assert missing_glyphs(texts=["Año ↗"]) == ["ñ", "↗"]

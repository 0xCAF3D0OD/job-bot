"""Trier les offres (lot du 11 novembre au soir, PR 45) : sur la démo, à 390 et à 1440 px, trier les 3 offres du
jour (garder, écarter, garder) mène à « C’est trié ! » et à « 2 offres gardées, 1 écartée. », avec les deux offres
gardées et leur lien « Préparer ». « Écarter » et « Garder » sont de vrais boutons atteints au clavier ; ← et →
trient sur ordinateur ; « Annuler » remet l'offre sans rien envoyer ; le focus suit l'offre. Sur ordinateur, à
1440 × 900 et à 1024 × 700, le message « Annuler » reste dans la fenêtre sans recouvrir les deux boutons.

La démo refuse d'écrire : les changements d'état sont interceptés et vérifiés (« later » pour gardée, « ignored »
pour écartée), dans l'ordre.

Le week-end, la démo est en « Jour de repos » et le tri ne s'affiche pas : la réponse de /api/today est reprise
avec « research_today » à vrai, pour que l'audit donne le même résultat tous les jours de la semaine.

La dose dépend aussi du rythme ORP : la démo a six candidatures sur dix ce mois, ce qui est « dans les temps » au
début du mois et « en retard » vers la fin (dès le 15e jour ouvrable environ), et la dose passe alors de 3 à 5 offres
(useDailyDose, DOSE_CATCH_UP). La même réponse est donc reprise avec l'objectif du mois atteint, pour que l'audit
trie toujours la dose normale de 3, quel que soit le jour du mois.

    make audit-tri DEMO_URL=http://localhost:5200
"""

import asyncio
import json
import os
import sys

from playwright.async_api import BrowserContext, Route, async_playwright

from formats import checked

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5200").rstrip("/")
KEEP, DISMISS = "[data-test=triage-keep]", "[data-test=triage-dismiss]"
TITLE = "[data-test=triage-title]"
# Sur ordinateur (§12), l'éventail : le titre de la carte du moment, et le groupe qui reçoit le focus après un choix.
FRONT = "[data-test=triage-offer] .fan-front .fan-names b"
GROUP = "[data-test=triage-offer]"


def title_of(width: int) -> str:
    return TITLE if width < 821 else FRONT


def focus_of(width: int) -> str:
    return TITLE if width < 821 else GROUP


async def research_day(route: Route) -> None:
    """Un jour de recherche, quel que soit le jour où l'audit tourne : sans cela, le samedi et le dimanche, la page
    affiche « Jour de repos » et l'audit attend des boutons qui ne viennent pas. L'objectif ORP du mois est aussi
    donné pour atteint : sans cela, en fin de mois, la démo est « en retard » et la dose passe à 5 offres."""
    response = await route.fetch()
    body = await response.json()
    if isinstance(body.get("rhythm"), dict):
        body["rhythm"]["research_today"] = True
    if body.get("month_target"):
        body["month_count"] = body["month_target"]
    await route.fulfill(response=response, json=body)


async def run(context: BrowserContext, width: int) -> list[str]:
    faults: list[str] = []
    sent: list[str] = []
    page = await context.new_page()

    async def status(route: Route) -> None:
        if route.request.method != "PATCH":
            await route.continue_()
            return
        sent.append(json.loads(route.request.post_data or "{}").get("status", ""))
        await route.fulfill(json={})

    await page.route("**/api/offers/*/status", status)
    await page.route("**/api/today", research_day)
    await page.goto(f"{BASE}/candidatures/trier")
    await page.wait_for_selector(KEEP, timeout=15000)

    def check(ok: bool, what: str) -> None:
        if not ok:
            faults.append(f"{width} px : {what}")

    check((await page.locator("h1").first.text_content() or "").strip() == "Trier les offres", "le titre n'est pas « Trier les offres »")
    count = (await page.locator("[data-test=triage-count]").text_content() or "").strip()
    check(count == "3 offres pour toi", f"l'accroche est « {count} »")
    check(await page.locator("[data-test=triage-offer]").get_attribute("aria-label") == "Offre 1 sur 3", "la région n'est pas nommée « Offre 1 sur 3 »")
    for selector, name in ((DISMISS, "Écarter"), (KEEP, "Garder")):
        button = page.locator(selector)
        check(await button.evaluate("(e) => e.tagName") == "BUTTON", f"« {name} » n'est pas un bouton")
        check((await button.text_content() or "").strip() == name, f"le bouton ne dit pas « {name} »")
        box = await button.bounding_box()
        check(bool(box and box["height"] >= 44 and box["width"] >= 44), f"« {name} » fait moins de 44 px")

    # Au clavier : la tabulation atteint « Écarter » puis « Garder », dans cet ordre.
    await page.locator(focus_of(width)).focus()
    reached: list[str] = []
    for _ in range(12):
        await page.keyboard.press("Tab")
        test = await page.evaluate("() => document.activeElement?.getAttribute('data-test') ?? ''")
        if test in ("triage-dismiss", "triage-keep"):
            reached.append(test)
    check(reached[:2] == ["triage-dismiss", "triage-keep"], f"ordre de tabulation : {reached}")

    # « Annuler » : l'offre revient, rien n'est envoyé.
    first = (await page.locator(title_of(width)).text_content() or "").strip()
    await page.locator(KEEP).click()
    toast = page.locator("[data-test=triage-toast]")
    await toast.wait_for(timeout=3000)
    check(await toast.get_attribute("role") == "status", "le message n'a pas le rôle « status »")
    check("Offre gardée dans tes candidatures" in (await toast.text_content() or ""), "le message ne dit pas « Offre gardée dans tes candidatures »")
    bar = await toast.locator(".toast-bar").bounding_box()
    check(bool(bar and round(bar["height"]) == 3), "le message n'a pas son trait de 3 px qui se vide")
    await page.wait_for_timeout(500)  # la carte précédente a fini de partir
    check(await page.evaluate("(s) => document.activeElement === document.querySelector(s)", focus_of(width)), "le focus ne va pas à l'offre suivante")
    await toast.locator("[data-test=undo]").click()
    await page.wait_for_timeout(500)
    check((await page.locator(title_of(width)).text_content() or "").strip() == first, "« Annuler » ne remet pas l'offre")
    check(not sent, "« Annuler » a envoyé un changement d'état")

    # Garder, écarter, garder : au clic sur téléphone, aux flèches sur ordinateur.
    kept: list[str] = []
    for choice in ("keep", "dismiss", "keep"):
        if choice == "keep":
            kept.append((await page.locator(title_of(width)).text_content() or "").strip())
        if width >= 1024:
            await page.locator(GROUP).focus()
            await page.keyboard.press("ArrowRight" if choice == "keep" else "ArrowLeft")
        else:
            await page.locator(KEEP if choice == "keep" else DISMISS).click()
        await page.wait_for_timeout(500)

    done = page.locator("[data-test=triage-done]")
    try:
        # Sur téléphone, la fin du tri est un écran poussé (position fixe) : c'est son titre qu'on attend.
        await done.locator("h1").wait_for(timeout=3000)
    except Exception:
        return [*faults, f"{width} px : « C’est trié ! » n'apparaît pas après 3 choix"]
    heading = " ".join((await done.locator("h1").text_content() or "").split())
    check(heading == "C’est trié !", f"le titre de fin est « {heading} »")
    summary = (await done.locator("[data-test=triage-summary]").text_content() or "").strip()
    check(summary.startswith("2 offres gardées, 1 écartée."), f"le compte est « {summary} »")
    names = [(t or "").strip() for t in await done.locator("[data-test=triage-kept] li b").all_text_contents()]
    check(names == kept, f"les offres gardées affichées sont {names}, attendu {kept}")
    check(await done.locator("[data-test=triage-kept] a").count() == 2, "il n'y a pas un lien « Préparer » par offre gardée")
    check(await page.evaluate("() => document.activeElement === document.querySelector('[data-test=triage-done]')"), "le focus ne va pas à la fin du tri")

    # Quitter la page envoie le dernier choix : trois états, dans l'ordre.
    await done.locator("[data-test=triage-home]").click()
    await page.wait_for_timeout(1000)
    check(sent == ["later", "ignored", "later"], f"états envoyés : {sent}")
    await page.close()
    return faults


async def message_in_window(context: BrowserContext, width: int, height: int) -> list[str]:
    """Sur ordinateur, après un choix à la flèche : le message « Annuler » est dans la fenêtre, à 12 px du bas, sans
    recouvrir « Écarter » ni « Garder » ; au clavier, « Annuler » est à trois tabulations au plus et Entrée remet
    l'offre ; les raccourcis se lisent sur les boutons (aria-keyshortcuts et infobulle, Kevin 15.11)."""
    faults: list[str] = []
    size = f"{width} × {height}"
    page = await context.new_page()

    async def status(route: Route) -> None:
        if route.request.method != "PATCH":
            await route.continue_()
            return
        await route.fulfill(json={})

    await page.route("**/api/offers/*/status", status)
    await page.route("**/api/today", research_day)
    await page.goto(f"{BASE}/candidatures/trier")
    await page.locator(KEEP).wait_for(timeout=15000)
    for selector, shortcut, tip in ((DISMISS, "ArrowLeft", "Écarter (←)"), (KEEP, "ArrowRight", "Garder (→)")):
        button = page.locator(selector)
        if await button.get_attribute("aria-keyshortcuts") != shortcut or await button.get_attribute("title") != tip:
            faults.append(f"{size} : le bouton n'annonce pas son raccourci « {tip} »")
    first = (await page.locator(FRONT).text_content() or "").strip()
    await page.keyboard.press("ArrowLeft")
    toast = page.locator("[data-test=triage-toast]")
    await toast.wait_for(timeout=3000)
    await page.wait_for_timeout(600)
    box = await toast.bounding_box() or {"x": 0, "y": 0, "width": 0, "height": 0}
    if box["y"] < 0 or abs(box["y"] + box["height"] - (height - 12)) > 1:
        faults.append(f"{size} : le message n'est pas à 12 px du bas de la fenêtre (bas à {box['y'] + box['height']} px)")
    for name, selector in (("Écarter", DISMISS), ("Garder", KEEP)):
        button = await page.locator(selector).bounding_box() or {"y": 0, "height": 0}
        if button["y"] + button["height"] > box["y"] or button["y"] < 0:
            faults.append(f"{size} : « {name} » est recouvert par le message ou hors de la fenêtre (de {button['y']} à {button['y'] + button['height']} px, message à {box['y']} px)")
    for presses in range(1, 4):
        await page.keyboard.press("Tab")
        if await page.evaluate("() => document.activeElement?.getAttribute('data-test')") == "undo":
            break
    else:
        faults.append(f"{size} : « Annuler » n'est pas atteint en trois tabulations après un choix à la flèche")
    await page.keyboard.press("Enter")
    await page.wait_for_timeout(500)
    if (await page.locator(FRONT).text_content() or "").strip() != first:
        faults.append(f"{size} : Entrée sur « Annuler » ne remet pas l'offre")
    await page.close()
    return faults


async def main() -> int:
    faults: list[str] = []
    async with async_playwright() as p:
        chrome = os.environ.get("CHROME")
        browser = await p.chromium.launch(**({"executable_path": chrome} if chrome else {}))
        for width, height in (s for s in ((390, 844), (1440, 900)) if checked(s[0])):
            phone = width < 821
            context = await browser.new_context(viewport={"width": width, "height": height}, has_touch=phone, is_mobile=phone)
            faults += await run(context, width)
            await context.close()
        for width, height in (s for s in ((1440, 900), (1024, 700)) if checked(s[0])):
            context = await browser.new_context(viewport={"width": width, "height": height})
            faults += await message_in_window(context, width, height)
            await context.close()
        await browser.close()
    for fault in faults:
        print(fault)
    print(json.dumps({"défauts": len(faults)}, ensure_ascii=False))
    return 1 if faults else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))

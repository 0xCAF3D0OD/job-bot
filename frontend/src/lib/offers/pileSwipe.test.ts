import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HINT_KEY, pileHint, pileSwipe } from "./pileSwipe";

// Glisser pour écarter et indice du premier passage (planches CandidaturesGlisser et CandidaturesIndice du 18.12).
function pile(): HTMLElement {
  const list = document.createElement("ul");
  list.innerHTML = [1, 2].map((id) => `<li data-offer-row="${id}"><a class="list-card list-card-offer" href="#">Offre ${id}</a></li>`).join("");
  document.body.append(list);
  for (const card of list.querySelectorAll<HTMLElement>(".list-card-offer")) card.getBoundingClientRect = () => ({ width: 400 }) as DOMRect;
  return list;
}
function pointer(target: Element, type: string, x: number, y = 10): void {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0 });
  Object.defineProperty(event, "isPrimary", { value: true });
  Object.defineProperty(event, "pointerId", { value: 1 });
  target.dispatchEvent(event);
}
function swipe(card: Element, to: number, from = 380, y = 10): void {
  pointer(card, "pointerdown", from);
  for (let i = 1; i <= 5; i++) pointer(card, "pointermove", from + ((to - from) * i) / 5, y);
  pointer(card, "pointerup", to, y);
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("glisser pour écarter", () => {
  it("écarte l'offre lâchée après le seuil de 35 %", async () => {
    const list = pile();
    const discard = vi.fn().mockResolvedValue(true);
    pileSwipe(list, { canSwipe: () => true, discard });
    const card = list.querySelectorAll(".list-card-offer")[1]!;
    swipe(card, 200);
    expect(card.closest("li")!.classList.contains("is-armed")).toBe(true);
    await vi.advanceTimersByTimeAsync(700);
    expect(discard).toHaveBeenCalledWith(2);
    expect(localStorage.getItem(HINT_KEY)).toBe("1");
  });

  it("ramène la feuille lâchée avant le seuil, sans écarter", async () => {
    const list = pile();
    const discard = vi.fn().mockResolvedValue(true);
    pileSwipe(list, { canSwipe: () => true, discard });
    const card = list.querySelector<HTMLElement>(".list-card-offer")!;
    swipe(card, 300);
    await vi.advanceTimersByTimeAsync(700);
    expect(discard).not.toHaveBeenCalled();
    expect(card.style.translate).toBe("");
    expect(list.querySelector(".pile-swipe-under")).toBeNull();
  });

  it("laisse défiler un geste vertical et ne touche pas une offre qu'on ne peut écarter", async () => {
    const list = pile();
    const discard = vi.fn().mockResolvedValue(true);
    pileSwipe(list, { canSwipe: (id) => id !== 2, discard });
    const [first, second] = [...list.querySelectorAll(".list-card-offer")] as [Element, Element];
    pointer(first, "pointerdown", 380, 10);
    pointer(first, "pointermove", 370, 80);
    pointer(first, "pointermove", 100, 90);
    pointer(first, "pointerup", 100, 90);
    swipe(second, 100);
    await vi.advanceTimersByTimeAsync(700);
    expect(discard).not.toHaveBeenCalled();
  });

  it("remet la ligne à sa place si l'écart est refusé", async () => {
    const list = pile();
    pileSwipe(list, { canSwipe: () => true, discard: () => Promise.resolve(false) });
    const card = list.querySelector<HTMLElement>(".list-card-offer")!;
    swipe(card, 100);
    await vi.advanceTimersByTimeAsync(700);
    expect(card.closest("li")!.style.height).toBe("");
    expect(card.style.translate).toBe("");
  });
});

describe("indice du premier passage", () => {
  it("joue une seule fois", () => {
    const list = pile();
    expect(pileHint(list, () => true)).toBe(true);
    expect(pileHint(list, () => true)).toBe(false);
  });

  it("ne joue jamais en mouvement réduit", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    expect(pileHint(pile(), () => true)).toBe(false);
    expect(localStorage.getItem(HINT_KEY)).toBeNull();
  });
});

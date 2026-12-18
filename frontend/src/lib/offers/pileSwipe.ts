// Glisser pour écarter une offre de la pile du téléphone, et l'indice du premier passage (paquet listes-pile du 18.12,
// planches CandidaturesGlisser et CandidaturesIndice ; décisions de Kevin du 17.12 soir et du 18.12). Le mode
// « Sélectionner » en est l'équivalent permanent (Kevin, 18.12 18 h 22) : le geste ne sort jamais sans lui.
// - La feuille suit le doigt vers la gauche et découvre « ✕ Écarter » (--swipe-discard). Seuil : 35 % de la largeur,
//   comme le tri du jour ; au seuil, le libellé passe à 108 %. Propriété `translate` : l'appui sur un lien, qui pose
//   `transform`, ne la remet pas à zéro.
// - Lâchée après le seuil : la feuille sort en 300 ms, la pile se resserre en 350 ms, puis l'offre est écartée (bandeau
//   « Offre écartée · Annuler »). Lâchée avant : elle revient en 200 ms.
// - Indice : une seule fois, la feuille du haut glisse de 112 px puis revient avec un petit rebond. Jamais après le
//   premier vrai glisser, jamais si le téléphone demande moins d'animations.

const THRESHOLD = 0.35;
const SLOP = 8;
const OUT_MS = 300;
const CLOSE_MS = 350;
const BACK_MS = 200;
const HINT_PX = 112;
const HINT_DELAY = 700;
const HINT_OUT = 400;
const HINT_HOLD = 350;
const HINT_BACK = 450;
const REBOUND = "cubic-bezier(.34, 1.56, .64, 1)";
export const HINT_KEY = "jobbot-offres-indice";

export type PileSwipeOptions = {
  /** L'offre de cette ligne peut-elle être écartée (pas en mode sélection, pas déjà envoyée ni écartée) ? */
  canSwipe: (id: number) => boolean;
  /** Écarte l'offre : la ligne a déjà quitté l'écran. false : refusé, la feuille revient à sa place. */
  discard: (id: number) => Promise<boolean>;
};

function ease(): string {
  return getComputedStyle(document.documentElement).getPropertyValue("--ease-soft").trim() || "cubic-bezier(.2, 0, 0, 1)";
}
function reduced(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
function markSeen(): void {
  try {
    localStorage.setItem(HINT_KEY, "1");
  } catch {
    // Stockage refusé : l'indice pourra revenir, sans gêner.
  }
}
function seen(): boolean {
  try {
    return localStorage.getItem(HINT_KEY) === "1";
  } catch {
    return true;
  }
}

const CROSS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';

/** La zone découverte sous la feuille : « ✕ Écarter » à droite. */
function under(row: HTMLElement): HTMLElement {
  let el = row.querySelector<HTMLElement>(":scope > .pile-swipe-under");
  if (!el) {
    el = document.createElement("div");
    el.className = "pile-swipe-under";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="pile-swipe-label">${CROSS}Écarter</span>`;
    row.prepend(el);
  }
  row.classList.add("is-swiping");
  return el;
}
function clear(row: HTMLElement, card: HTMLElement): void {
  row.querySelector(":scope > .pile-swipe-under")?.remove();
  row.classList.remove("is-swiping", "is-armed");
  card.style.transition = "";
  card.style.translate = "";
}
function show(row: HTMLElement, card: HTMLElement, dx: number, width: number): void {
  const label = under(row).firstElementChild as HTMLElement;
  card.style.translate = `${dx}px 0`;
  label.style.opacity = String(Math.min(1, Math.abs(dx) / (width * THRESHOLD)));
  row.classList.toggle("is-armed", Math.abs(dx) >= width * THRESHOLD);
}

function rowOf(target: EventTarget | null): { row: HTMLElement; card: HTMLElement; id: number } | null {
  const card = (target as HTMLElement | null)?.closest?.<HTMLElement>(".list-card-offer");
  const row = card?.closest<HTMLElement>("li[data-offer-row]");
  const id = Number(row?.dataset.offerRow);
  return card && row && Number.isFinite(id) ? { row, card, id } : null;
}

/** Branche le geste sur la pile ; renvoie la fonction qui le retire. */
export function pileSwipe(list: HTMLElement, options: PileSwipeOptions): () => void {
  let start: { x: number; y: number; row: HTMLElement; card: HTMLElement; id: number; width: number } | null = null;
  let horizontal = false;
  let dx = 0;
  let swallow = false;
  let busy = false;

  function down(event: PointerEvent): void {
    if (busy || !event.isPrimary || event.button !== 0) return;
    const hit = rowOf(event.target);
    if (!hit || !options.canSwipe(hit.id)) return;
    start = { x: event.clientX, y: event.clientY, ...hit, width: hit.card.getBoundingClientRect().width || window.innerWidth };
    horizontal = false;
    dx = 0;
  }
  function move(event: PointerEvent): void {
    if (!start) return;
    const mx = event.clientX - start.x;
    const my = event.clientY - start.y;
    if (!horizontal) {
      if (Math.abs(mx) < SLOP && Math.abs(my) < SLOP) return;
      // Un geste vertical fait défiler la liste ; vers la droite, rien ne se passe.
      if (Math.abs(my) >= Math.abs(mx) || mx > 0) {
        start = null;
        return;
      }
      horizontal = true;
      markSeen();
      start.card.setPointerCapture?.(event.pointerId);
    }
    dx = Math.min(0, mx);
    show(start.row, start.card, dx, start.width);
  }
  function up(): void {
    const s = start;
    start = null;
    if (!s || !horizontal) return;
    horizontal = false;
    swallow = true;
    const { row, card, id, width } = s;
    const curve = ease();
    if (Math.abs(dx) < width * THRESHOLD) {
      card.style.transition = `translate ${BACK_MS}ms ${curve}`;
      card.style.translate = "";
      window.setTimeout(() => clear(row, card), BACK_MS);
      return;
    }
    busy = true;
    const quick = reduced();
    card.style.transition = quick ? "none" : `translate ${OUT_MS}ms ${curve}`;
    card.style.translate = `${-width - 24}px 0`;
    // La pile se resserre : la ligne descend à la hauteur que la suivante recouvre déjà.
    window.setTimeout(() => {
      row.style.height = `${row.offsetHeight}px`;
      row.style.overflow = "hidden";
      void row.offsetHeight;
      row.style.transition = quick ? "none" : `height ${CLOSE_MS}ms ${curve}`;
      row.style.height = "var(--pile-over)";
      window.setTimeout(() => {
        busy = false;
        void options.discard(id).then((done) => {
          if (done || !row.isConnected) return;
          row.style.height = "";
          row.style.overflow = "";
          row.style.transition = "";
          clear(row, card);
        });
      }, quick ? 0 : CLOSE_MS);
    }, quick ? 0 : OUT_MS);
  }
  // Le système reprend le geste (défilement, appel) : la feuille revient, rien n'est écarté.
  function cancel(): void {
    dx = 0;
    up();
  }
  // Une feuille est un lien : le glisser natif du lien prendrait le geste à la souris.
  function drag(event: DragEvent): void {
    if (rowOf(event.target)) event.preventDefault();
  }
  // Après un geste, le clic qui suit n'ouvre pas l'offre.
  function click(event: MouseEvent): void {
    if (!swallow) return;
    swallow = false;
    event.preventDefault();
    event.stopPropagation();
  }

  list.addEventListener("pointerdown", down);
  list.addEventListener("pointermove", move);
  list.addEventListener("pointerup", up);
  list.addEventListener("pointercancel", cancel);
  list.addEventListener("dragstart", drag);
  list.addEventListener("click", click, true);
  return () => {
    list.removeEventListener("pointerdown", down);
    list.removeEventListener("pointermove", move);
    list.removeEventListener("pointerup", up);
    list.removeEventListener("pointercancel", cancel);
    list.removeEventListener("dragstart", drag);
    list.removeEventListener("click", click, true);
  };
}

/** L'indice du premier passage, sur la première offre qu'on peut écarter. Renvoie false s'il n'a pas lieu. */
export function pileHint(list: HTMLElement, canSwipe: (id: number) => boolean): boolean {
  if (seen() || reduced()) return false;
  const card = [...list.querySelectorAll<HTMLElement>("li[data-offer-row] .list-card-offer")].find((c) =>
    canSwipe(Number(c.closest<HTMLElement>("li[data-offer-row]")?.dataset.offerRow)),
  );
  const row = card?.closest<HTMLElement>("li[data-offer-row]");
  if (!card || !row) return false;
  markSeen();
  window.setTimeout(() => {
    if (!row.isConnected) return;
    const label = under(row).firstElementChild as HTMLElement;
    // Le doigt fantôme (planche CandidaturesIndice) : il se pose sur la feuille et glisse avec elle.
    const finger = document.createElement("div");
    finger.className = "pile-swipe-finger";
    finger.setAttribute("aria-hidden", "true");
    row.append(finger);
    const moving = [card, finger];
    label.style.transition = `opacity ${HINT_OUT}ms ${ease()}`;
    for (const el of moving) el.style.transition = `translate ${HINT_OUT}ms ${ease()}, opacity ${HINT_OUT}ms ${ease()}`;
    void card.offsetWidth;
    for (const el of moving) el.style.translate = `${-HINT_PX}px 0`;
    finger.style.opacity = "1";
    label.style.opacity = "0.9";
    window.setTimeout(() => {
      for (const el of moving) {
        el.style.transition = `translate ${HINT_BACK}ms ${REBOUND}, opacity ${HINT_BACK}ms ${ease()}`;
        el.style.translate = "";
      }
      finger.style.opacity = "0";
      label.style.opacity = "0";
      window.setTimeout(() => {
        finger.remove();
        clear(row, card);
      }, HINT_BACK);
    }, HINT_OUT + HINT_HOLD);
  }, HINT_DELAY);
  return true;
}

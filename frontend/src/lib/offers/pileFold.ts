// Replier et déplier une section des listes du téléphone (paquet listes-onglets du 18.12, script de fin des planches ;
// décision de Kevin du 18.12). Tout est déplié à l'ouverture de l'écran ; rien n'est enregistré.
// - Replier, --motion-close (350 ms) : la hauteur se réduit jusqu'au contour de l'intercalaire ; les cartes remontent de
//   12 px et s'effacent en 200 ms, de la dernière à la première, 30 ms d'écart (5 cartes au plus).
// - Déplier, --motion-open (500 ms) : la hauteur s'ouvre ; les cartes descendent de 12 px et apparaissent en 320 ms à
//   partir de 80 ms, 40 ms d'écart (5 cartes au plus).
// - Courbe --ease-soft dans les deux sens. Mouvement réduit : un fondu seul de 150 ms, la hauteur change d'un coup.
// - Un toucher pendant le mouvement est ignoré (`busy`).

const FADE_OUT = 200;
const FADE_IN = 320;
const IN_DELAY = 80;
const STEP_OUT = 30;
const STEP_IN = 40;
const MAX_STEPS = 4;
const SHIFT = "translateY(-12px)";
const REDUCED = 150;

function token(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
function ms(name: string, fallback: number): number {
  const value = Number.parseFloat(token(name, ""));
  return Number.isFinite(value) ? value : fallback;
}
function reduced(): boolean {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}
function items(body: HTMLElement): HTMLElement[] {
  return [...body.children].filter((el): el is HTMLElement => el instanceof HTMLElement);
}

const busy = new WeakSet<HTMLElement>();

/** Le corps replié : il ne reste que le contour (classe `is-folded`, hauteur posée par le CSS). */
function settleFolded(body: HTMLElement): void {
  body.style.height = "";
  body.style.transition = "";
  body.classList.add("is-folded");
  for (const item of items(body)) {
    item.style.transition = "";
    item.style.transform = "";
    item.style.opacity = "";
  }
}

/** Replie la section ; `done` est appelé à la fin du mouvement. Renvoie false si un mouvement est en cours. */
export function fold(body: HTMLElement, done: () => void = () => {}): boolean {
  if (busy.has(body)) return false;
  busy.add(body);
  const finish = (): void => {
    settleFolded(body);
    busy.delete(body);
    done();
  };
  const list = items(body);
  if (reduced()) {
    for (const item of list) {
      item.style.transition = `opacity ${REDUCED}ms linear`;
      item.style.opacity = "0";
    }
    window.setTimeout(finish, REDUCED);
    return true;
  }
  const ease = token("--ease-soft", "cubic-bezier(.2, 0, 0, 1)");
  const close = ms("--motion-close", 350);
  body.style.height = `${body.getBoundingClientRect().height}px`;
  body.classList.add("is-moving", "is-folding");
  void body.offsetHeight;
  body.style.transition = `height ${close}ms ${ease}, background-color ${close}ms ${ease}, border-color ${close}ms ${ease}`;
  list.forEach((item, k) => {
    const delay = Math.min(list.length - 1 - k, MAX_STEPS) * STEP_OUT;
    item.style.transition = `opacity ${FADE_OUT}ms ${ease} ${delay}ms, transform ${close}ms ${ease}`;
    item.style.opacity = "0";
    item.style.transform = SHIFT;
  });
  body.style.height = "var(--fold-h)";
  window.setTimeout(() => {
    body.classList.remove("is-moving", "is-folding");
    finish();
  }, close + 40);
  return true;
}

/** Rouvre la section ; `done` est appelé à la fin du mouvement. Renvoie false si un mouvement est en cours. */
export function unfold(body: HTMLElement, done: () => void = () => {}): boolean {
  if (busy.has(body)) return false;
  busy.add(body);
  const list = items(body);
  if (reduced()) {
    body.classList.remove("is-folded");
    for (const item of list) {
      item.style.opacity = "0";
      void item.offsetHeight;
      item.style.transition = `opacity ${REDUCED}ms linear`;
      item.style.opacity = "1";
    }
    window.setTimeout(() => {
      for (const item of list) {
        item.style.transition = "";
        item.style.opacity = "";
      }
      busy.delete(body);
      done();
    }, REDUCED + 10);
    return true;
  }
  const ease = token("--ease-soft", "cubic-bezier(.2, 0, 0, 1)");
  const open = ms("--motion-open", 500);
  const from = body.getBoundingClientRect().height;
  body.classList.remove("is-folded");
  const to = body.getBoundingClientRect().height;
  body.classList.add("is-moving");
  body.style.height = `${from}px`;
  for (const item of list) {
    item.style.transition = "none";
    item.style.opacity = "0";
    item.style.transform = SHIFT;
  }
  void body.offsetHeight;
  body.style.transition = `height ${open}ms ${ease}, background-color ${open}ms ${ease}, border-color ${FADE_OUT}ms ${ease}`;
  list.forEach((item, k) => {
    const delay = IN_DELAY + Math.min(k, MAX_STEPS) * STEP_IN;
    item.style.transition = `opacity ${FADE_IN}ms ${ease} ${delay}ms, transform ${FADE_IN}ms ${ease} ${delay}ms`;
    item.style.opacity = "1";
    item.style.transform = "none";
  });
  body.style.height = `${to}px`;
  window.setTimeout(() => {
    body.style.transition = "";
    body.style.height = "";
    body.classList.remove("is-moving");
    for (const item of list) {
      item.style.transition = "";
      item.style.transform = "";
      item.style.opacity = "";
    }
    busy.delete(body);
    done();
  }, open + 300);
  return true;
}

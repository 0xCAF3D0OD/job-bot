import { ref } from "vue";

// La poignée d'une pile d'étapes au doigt (téléphone) : la pile de l'alerte des premiers pas (WelcomeAlertSteps) et la
// remise ORP (OrpRemisePile). Glisser vers le bas d'au moins 80 px, ou d'un geste rapide, ramène à l'étape
// précédente ; plus court, la carte revient en place. Pendant le glissement, la page ne défile pas. Un glissement ne
// vaut pas un clic ; un toucher ou le clavier, si.
const DRAG_MIN = 80;
const FLICK = 0.6; // px/ms

export function usePileDrag(previous: () => void, canDrag: () => boolean = () => true) {
  const drag = ref(0);
  let from: { y: number; t: number; id: number } | null = null;
  let moved = false;
  function onDown(event: PointerEvent): void {
    if (!canDrag()) return;
    from = { y: event.clientY, t: event.timeStamp, id: event.pointerId };
    moved = false;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }
  function onMove(event: PointerEvent): void {
    if (!from || event.pointerId !== from.id) return;
    const dy = event.clientY - from.y;
    if (Math.abs(dy) > 4) moved = true;
    drag.value = Math.max(0, dy);
    event.preventDefault();
  }
  function onUp(event: PointerEvent): void {
    if (!from || event.pointerId !== from.id) return;
    const dy = event.clientY - from.y;
    const speed = dy / Math.max(1, event.timeStamp - from.t);
    from = null;
    drag.value = 0;
    if (dy >= DRAG_MIN || (dy > 16 && speed >= FLICK)) previous();
  }
  function onCancel(): void {
    from = null;
    drag.value = 0;
  }
  function onHandleClick(): void {
    if (moved) {
      moved = false;
      return;
    }
    previous();
  }
  return { drag, onDown, onMove, onUp, onCancel, onHandleClick };
}

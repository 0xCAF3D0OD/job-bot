import { inject, onActivated, ref, type InjectionKey, type Ref } from "vue";

/** Au retour sur une page gardée (KeptRouterView) : pas à la première ouverture, seulement quand on y revient.
 *  La page y met à jour ses données sans vider l'écran (Kevin, 30.11.2026 : mise à jour silencieuse). */
export function onReturn(refresh: () => unknown): void {
  let first = true;
  onActivated(() => {
    if (first) {
      first = false;
      return;
    }
    void refresh();
  });
}

// Ouverte ou partie (cachée par KeepAlive). Un Teleport vers l'en-tête ou #jobs-tools se coupe quand la page part,
// sinon la recherche des Offres ou le lien « Alertes » de Candidatures resteraient sur la page suivante.
export const KEPT_HERE: InjectionKey<Ref<boolean>> = Symbol("kept-here");
export function useHere(): Ref<boolean> {
  return inject(KEPT_HERE, ref(true));
}

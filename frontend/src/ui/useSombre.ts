import { onBeforeUnmount, ref, type Ref } from "vue";

// Le mode sombre affiché (Compte › Apparence force data-theme sur <html> ; sinon le réglage du téléphone) : pour choisir
// une image, la seule chose que le CSS ne peut pas faire.
export function useSombre(): Ref<boolean> {
  const query = window.matchMedia?.("(prefers-color-scheme: dark)");
  const read = () => {
    const forced = document.documentElement.dataset.theme;
    return forced === "dark" || (forced !== "light" && !!query?.matches);
  };
  const sombre = ref(read());
  const update = () => (sombre.value = read());
  query?.addEventListener?.("change", update);
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  onBeforeUnmount(() => {
    query?.removeEventListener?.("change", update);
    observer.disconnect();
  });
  return sombre;
}

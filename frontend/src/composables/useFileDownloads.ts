import { onMounted, onUnmounted } from "vue";

// Fichiers préparés par la plateforme (docs/59 §4) : un seul écouteur prend les clics sur les liens
// `<a download href="/api/…">` et les télécharge lui-même (lib/fileDownload.ts, chargé au premier clic,
// pour ne pas peser sur chaque page). Si ce chargement échoue (coupure), le lien passe en échec.
export function useFileDownloads(): void {
  function onClick(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest?.("a[download]");
    if (!(link instanceof HTMLAnchorElement)) return;
    if (!(link.getAttribute("href") ?? "").startsWith("/api/") || link.dataset.file === "preparing") return;
    event.preventDefault();
    link.dataset.file = "preparing";
    import("../lib/fileDownload").then(({ download }) => download(link), () => {
      link.dataset.file = "failed";
      setTimeout(() => delete link.dataset.file, 4000);
    });
  }
  onMounted(() => document.addEventListener("click", onClick));
  onUnmounted(() => document.removeEventListener("click", onClick));
}

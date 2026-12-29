// Sur la page jobA1 seulement (l'adresse de la plateforme reliée, docs/71) : le contrat de la
// page (docs/decisions/2026-11-16-2130-extension-contrat-page.md) réduit à une chose depuis le
// 29.12.2026 : l'extension est là (data-joba1-extension sur <html>, et un message « ready »).
// Plus de suivi de l'alerte jobup : l'extension ne touche plus aux pages JobCloud (règle I-6).
// Aucune requête au serveur, rien n'est lu dans la page.

(() => {
  const version = chrome.runtime.getManifest().version;
  const post = (data) => window.postMessage({ source: "joba1-extension", ...data }, location.origin);
  // À document_start, <html> peut ne pas exister encore (Firefox surtout) : on l'attend.
  const mark = () => {
    document.documentElement.dataset.joba1Extension = version;
    post({ type: "ready", version });
  };
  if (document.documentElement) mark();
  else {
    const watch = new MutationObserver(() => {
      if (!document.documentElement) return;
      watch.disconnect();
      mark();
    });
    watch.observe(document, { childList: true });
  }
})();

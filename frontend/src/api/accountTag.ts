// Le compte que cet onglet affiche (bug 7 de l'audit du 1.12 ; décision du 2.12, point A) : son identifiant opaque,
// lu dans /api/auth/me, part avec chaque écriture. Si un autre compte s'est connecté entre-temps dans un autre
// onglet, le serveur refuse (409 « compte_change ») et l'onglet montre sa barre « Recharger ».
// Module à part du client : useAuth et useTabSignal le lisent même quand un test remplace le client.
export const ACCOUNT_HEADER = "X-JobA1-Compte";
export const ACCOUNT_CHANGED_EVENT = "jobbot:account-changed";
let accountTag: string | null = null;
export function setAccountTag(tag: string | null | undefined): void {
  accountTag = tag ?? null;
}
export function shownAccountTag(): string | null {
  return accountTag;
}
// Les en-têtes d'une écriture faite sans le client (l'Assistant, en flux).
export function accountHeaders(): Record<string, string> {
  return accountTag ? { [ACCOUNT_HEADER]: accountTag } : {};
}

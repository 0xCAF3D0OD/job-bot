## Adresse d'alerte sans « + », pour tous les sites (Kevin, 02.12.2026, 11 h 55)

Constat : Indeed retire tout ce qui suit le « + ». Sur sa page d'inscription, l'adresse collée
`alertes+leam-93ad0ekx@joba1.ch` devient `alertes@joba1.ch` (capture du 19.11, 15 h 57). Son code
n'était rangé chez personne, et le compte Indeed créé était le même pour tous.

Option B, pour tous les sites :

1. Les nouveaux invités reçoivent `nom-code@joba1.ch`, pour tous les sites. Les adresses
   `alertes+nom-code@joba1.ch` déjà données restent acceptées.
2. Planches mises à jour, l'adresse affichée devient `kevin-0mwdr89t@joba1.ch` :
   OnboardingAlertePile2, OnboardingOrdinateurAlertePile2 et AlertesOrdinateurSite, avec leur
   version Sombre.
3. Catch-all :
   - n'accepte que les adresses qui correspondent à un code existant (format `nom-code` et
     ancien format `alertes+nom-code`) ;
   - tout autre e-mail est rejeté sans être enregistré ni journalisé en clair : ni expéditeur, ni
     objet, ni contenu. Seul un compteur journalier est gardé (docs/regles-securite-donnees.md,
     J-1, V-4) ;
   - le code reste assez long et aléatoire pour qu'on ne puisse pas le deviner (au moins 8
     caractères, comme aujourd'hui).
4. Tests : `nom-code` reçu et rangé sur le bon compte ; `alertes+nom-code` toujours rangé sur le
   bon compte ; adresse inconnue rejetée, sans aucune donnée gardée ; code Indeed reçu sur le bon
   compte.
5. Kevin vérifie que joba1.ch a un Service Mail chez Infomaniak (pas l'offre Starter) et crée le
   catch-all vers `alertes@`. Rien n'est activé en production avant sa confirmation.

Mise en œuvre : le catch-all lui-même accepte tout (Infomaniak ne filtre pas) ; le rejet se fait à
la collecte. Un e-mail de la boîte des invités dont l'adresse ne correspond à aucun code est retiré
de la boîte dans la même collecte (plus d'attente de 7 jours), sans ligne en base ni copie. Le
compteur est `guest_rejected_daily` dans les réglages de la plateforme : une date et un nombre,
30 jours. Activation : `JOBBOT_ALERT_DOMAIN=joba1.ch` (le domaine seul) au lieu de
`alertes@joba1.ch`.

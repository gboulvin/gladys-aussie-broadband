# Aussie Broadband

Internet Aussie Broadband : consommation de données et quota

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Aussie Broadband** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez votre identifiant et mot de passe **My Aussie** (ceux de my.aussiebroadband.com.au), puis enregistrez. Le bouton **Tester la connexion** vérifie l'accès. L'intervalle de rafraîchissement est de 15 minutes par défaut. Votre mot de passe reste dans Gladys et n'est envoyé qu'à Aussie Broadband. Le service n'existe qu'en Australie.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque service internet de votre compte (NBN, fibre...) est proposé comme appareil. Ajoutez-le pour obtenir les capteurs : données utilisées, téléchargées, envoyées, restantes, quota utilisé (%) et jours avant le reset. Les lignes mobiles et téléphoniques ne sont pas gérées. La consommation est celle du portail My Aussie, pas en temps réel. Les forfaits illimités n'ont pas de quota restant.

## Scènes et tableaux de bord

- **Déclencheur** _Seuil de quota de données atteint_ : se déclenche quand un service franchit 80, 90 ou 100 % de son quota (filtre par service et seuil ; variables : seuil, pourcentage utilisé, Go restants).
- **Déclencheur** _Nouvelle période de consommation_ : se déclenche quand le compteur repart pour une nouvelle période.
- **Action** _Actualiser la consommation_ : lit la consommation maintenant et renvoie les Go utilisés, restants et le pourcentage utilisé.
- **Widget** _Consommation de données_ : jauge de quota, données utilisées et restantes, jours avant le reset et bouton d'actualisation. Choisissez le service dans les réglages du widget.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-aussie-broadband/issues).

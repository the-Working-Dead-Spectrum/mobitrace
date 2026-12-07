# MobiTrace Abidjan : cahier des charges fonctionnel

Localisation collaborative des bus SOTRA

*Version révisée, décembre 2026. Document de travail*

## Sommaire

- [1. Contexte et problème](#1-contexte-et-problème)
- [2. Hypothèses à valider et contraintes réelles](#2-hypothèses-à-valider-et-contraintes-réelles)
- [3. Objectifs et publics](#3-objectifs-et-publics)
- [4. Périmètre](#4-périmètre)
- [5. Fonctionnalités du pilote](#5-fonctionnalités-du-pilote)
- [6. Fiabilité des informations](#6-fiabilité-des-informations)
- [7. Données personnelles et sécurité](#7-données-personnelles-et-sécurité)
- [8. Format et expérience](#8-format-et-expérience)
- [9. Démarrage de la communauté](#9-démarrage-de-la-communauté)
- [10. Déroulement et décisions](#10-déroulement-et-décisions)
- [11. Critères d’acceptation du MVP](#11-critères-dacceptation-du-mvp)
- [12. Points à décider](#12-points-à-décider)

## 1. Contexte et problème

À Abidjan, un voyageur à l’arrêt ne sait généralement pas où se trouve le bus SOTRA qu’il attend. La SOTRA propose l’application SOTRA Mobile, et le suivi en temps réel est évoqué dans la presse. Selon le constat du porteur du projet, ce temps réel n’est pas effectivement fourni sur les itinéraires. Ce constat sera documenté pendant la phase 0 et revérifié avant chaque extension.

MobiTrace est un projet indépendant et citoyen, sans lien officiel avec la SOTRA. Il repose sur les positions partagées volontairement par des passagers. Il ne garantit ni la présence ni l’exactitude d’une information.

### 1.1 Question à laquelle répond le produit

« Où a été vu pour la dernière fois le bus de ma ligne, dans mon sens, et il y a combien de temps ? »

## 2. Hypothèses à valider et contraintes réelles

| **Hypothèse ou contrainte**             | **Risque**                                                          | **Réponse prévue**                                           |
|-----------------------------------------|---------------------------------------------------------------------|--------------------------------------------------------------|
| Des passagers acceptent de partager     | Carte vide                                                          | Enquête, puis ambassadeurs sur les lignes pilotes            |
| Le GPS reste actif pendant le trajet    | Un navigateur peut le suspendre écran verrouillé ou en arrière-plan | Test en phase 0 avant de choisir le format                   |
| Le véhicule est identifiable            | Numéro illisible ou mal saisi                                       | Numéro facultatif, confiance réduite                         |
| Le réseau mobile est disponible         | Positions retardées ou perdues                                      | Afficher l’âge réel de la position, mesurée sur le téléphone |
| Batterie et données restent acceptables | Abandon du partage                                                  | Mesure sur des trajets réels                                 |
| Les lignes et arrêts sont connus        | Données absentes ou périmées                                        | Relevé et vérification manuelle des lignes pilotes           |
| Les contributions sont sincères         | Fausses positions                                                   | Contrôles automatiques et modération                         |

## 3. Objectifs et publics

- Consulter sans compte les lignes pilotes et les dernières positions connues.
- Permettre à un passager de partager sa position en peu d’étapes.
- Toujours indiquer la fraîcheur et la confiance d’une information.
- Mesurer si le service est réellement utile avant de l’étendre.

| **Public**            | **Besoin**                                                                   |
|-----------------------|------------------------------------------------------------------------------|
| Voyageur en attente   | Savoir si un bus a été vu récemment et où                                    |
| Passager contributeur | Partager vite, sans exposer son identité, et arrêter quand il veut           |
| Modérateur            | Retirer les informations fausses ou abusives et gérer les données des lignes |

## 4. Périmètre

Exclusivement les bus SOTRA à Abidjan. Le pilote porte sur 1 à 3 lignes, choisies après vérification sur le terrain.

| **Pilote (MVP)**                            | **Après validation**                  | **Exclu**                               |
|---------------------------------------------|---------------------------------------|-----------------------------------------|
| Carte et fiches des lignes pilotes          | Extension à d’autres lignes           | Gbaka, wôrô-wôrô, taxis, bateaux-bus    |
| Partage volontaire et anonyme               | Comptes facultatifs                   | Paiement, billetterie, réservation      |
| Dernière position et fraîcheur              | Recoupement automatique avancé        | Horaires officiels ou gestion de flotte |
| Arrêt manuel et expiration automatique      | Détection de descente et de déviation | Messagerie et réseau social             |
| Signalements simples et modération minimale | Notifications                         | Heure d’arrivée prédite                 |

## 5. Fonctionnalités du pilote

### 5.1 Carte et lignes

- Carte d’Abidjan avec tracés, arrêts vérifiés et bus récemment signalés.
- Recherche d’une ligne et choix du sens.
- Fiche d’un bus : ligne, sens, numéro s’il est connu, âge de la position, niveau de confiance.
- En l’absence de bus : « Aucune position récente », avec une invitation à contribuer.

### 5.2 Partage de position

- Action « Je suis dans le bus ».
- Choix de la ligne et du sens ; numéro du véhicule saisi si visible, distinct du numéro de ligne.
- Consentement explicite, puis autorisation de localisation.
- Écran de partage avec état réel (actif, interrompu, hors réseau) et bouton « Arrêter ».
- Arrêt automatique si aucune position valide n’arrive pendant 10 minutes, ou après une durée maximale de 2 heures (valeurs à tester).

Tant que le test de la phase 0 n’a pas prouvé le contraire, l’utilisateur est informé que le partage peut s’interrompre si l’écran se verrouille ou s’il change d’application.

### 5.3 Signalements

Choix parmi une liste courte (bus plein, bus en panne, déviation, arrêt non desservi), ligne obligatoire, texte facultatif. Chaque signalement est daté, expire après 2 heures (valeur à tester) et peut être contesté.

### 5.4 Administration

- Accès protégé et réservé.
- Gestion des lignes, sens, arrêts et tracés pilotes.
- Masquage d’une contribution et blocage temporaire d’une source abusive.
- Suivi des indicateurs du pilote.

## 6. Fiabilité des informations

La fraîcheur et la confiance sont deux notions distinctes. Les seuils ci-dessous sont des valeurs de départ, à ajuster pendant le pilote.

| **Fraîcheur** | **Âge de la position** | **Affichage**                       |
|---------------|------------------------|-------------------------------------|
| Récente       | Moins de 1 minute      | Marqueur plein                      |
| Ancienne      | De 1 à 5 minutes       | Marqueur atténué avec l’âge indiqué |
| Expirée       | Plus de 5 minutes      | Retirée de la carte                 |

| **Confiance** | **Règle de départ**                                                              |
|---------------|----------------------------------------------------------------------------------|
| À vérifier    | Numéro absent, trace incohérente avec la ligne, ou contributions contradictoires |
| Déclarée      | Un seul contributeur, trace cohérente avec la ligne et le sens                   |
| Recoupée      | Au moins deux contributeurs distincts, proches et allant dans le même sens       |

Les positions de précision insuffisante, de vitesse impossible ou éloignées durablement du tracé sont écartées ou classées « À vérifier ». Une déviation réelle ne doit pas être supprimée automatiquement. Aucun contrôle n’élimine totalement la falsification GPS.

## 7. Données personnelles et sécurité

- Aucune identité ni identifiant du contributeur affiché au public.
- Collecte uniquement pendant un partage actif.
- Identifiant technique temporaire pour limiter les abus.
- Traces du pilote pseudonymisées, accès restreint, suppression après 30 jours (proposition à valider) ; seuls des indicateurs agrégés sont conservés.
- Politique de confidentialité et contact pour exercer ses droits.

La loi ivoirienne n° 2013-450 du 19 juin 2013 encadre les données personnelles, sous le contrôle de l’ARTCI. Un traitement est soumis à une formalité préalable (déclaration ou autorisation). La formalité applicable à la géolocalisation de MobiTrace doit être confirmée avant la collecte de données, y compris l’hébergement éventuel hors de Côte d’Ivoire.

## 8. Format et expérience

- PWA mobile pour la consultation, utilisable sans installation ni compte.
- Partage dans la PWA si la phase 0 le montre suffisamment fiable ; sinon application Android pour les contributeurs, iOS étant étudié ensuite.
- Interface en français, lisible en plein soleil, légère en données.
- États compréhensibles sans dépendre de la seule couleur.
- Identité visuelle distincte de celle de la SOTRA.

### Écrans du pilote

Carte, liste des lignes, fiche ligne, détail d’un bus, démarrage du partage, partage en cours, signalement, confidentialité, administration.

## 9. Démarrage de la communauté

- Recruter des contributeurs réguliers sur les lignes pilotes (étudiants, travailleurs).
- Concentrer le lancement sur des créneaux précis, par exemple les heures de pointe.
- Montrer au contributeur son utilité (nombre de consultations), sans récompense financière.
- Diffuser un lien ou un QR code, sans affichage non autorisé dans les bus ou aux arrêts.

## 10. Déroulement et décisions

| **Phase**        | **Contenu**                                                              | **Condition de passage**                    |
|------------------|--------------------------------------------------------------------------|---------------------------------------------|
| 0. Terrain      | Test de SOTRA Mobile, prototype GPS, enquête auprès de 20 à 30 voyageurs | Format choisi et intérêt confirmé           |
| 1. Construction | MVP sur les lignes retenues, formalités de données                       | Critères d’acceptation satisfaits           |
| 2. Pilote       | 4 à 6 semaines en usage réel                                             | Indicateurs atteints                        |
| 3. Extension    | Nouvelles lignes, une à une                                              | Nombre suffisant de contributeurs par ligne |

### Indicateurs et seuils proposés

| **Indicateur**                                      | **Objectif de départ** |
|-----------------------------------------------------|------------------------|
| Part du trajet couverte par des positions reçues    | Au moins 80 %          |
| Voyageurs interrogés prêts à essayer                | Au moins 25 %          |
| Créneaux pilotes avec au moins une position récente | Au moins 50 %          |
| Trajets rattachés à la bonne ligne et au bon sens   | Au moins 90 %          |
| Utilisateurs interrogés jugeant l’information utile | Au moins 60 %          |

Si les objectifs ne sont pas atteints, on corrige ou l’on arrête avant toute extension.

## 11. Critères d’acceptation du MVP

- La carte et les lignes pilotes se consultent sans compte.
- Le partage exige un consentement et s’arrête en une action.
- Le numéro de véhicule est facultatif et distinct du numéro de ligne.
- L’interruption du partage est signalée dès que l’application peut la détecter.
- Chaque position affiche son âge et sa confiance ; les positions expirées disparaissent.
- Aucune donnée identifiante n’est publiée.
- Un modérateur peut masquer une contribution.
- La consultation fonctionne sur téléphone et ordinateur.

## 12. Points à décider

- Lignes pilotes et créneaux.
- Responsable du traitement des données et de la modération.
- Budget d’hébergement, de tuiles cartographiques et de lancement.
- Calendrier et équipe.
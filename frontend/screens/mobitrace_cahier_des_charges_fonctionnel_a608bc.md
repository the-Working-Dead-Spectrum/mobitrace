# MobiTrace Abidjan — Cahier des charges fonctionnel

**Version de cadrage produit — Décembre 2026**

## 1. Présentation du projet

### 1.1 Contexte
À Abidjan, les voyageurs qui utilisent les bus SOTRA ont besoin de mieux savoir où se trouvent les véhicules qu’ils souhaitent emprunter. Connaître une ligne, un itinéraire ou un horaire théorique ne répond pas toujours à la question pratique : « Où est actuellement le bus que j’attends ? »

MobiTrace part de ce besoin précis. Le projet vise à rendre visibles les positions des bus SOTRA grâce aux voyageurs qui choisissent volontairement de partager la position de leur téléphone pendant leur trajet.

### 1.2 Vision
Faire de MobiTrace un service indépendant d’information sur les déplacements en bus SOTRA à Abidjan, alimenté par les voyageurs et utile aussi bien à ceux qui attendent un bus qu’à ceux qui sont déjà à bord.

La vision à terme est de constituer une représentation vivante du réseau de bus : les lignes et leurs arrêts, les bus signalés comme étant en circulation, leur dernière position connue et les informations utiles remontées par les voyageurs.

### 1.3 Mission
Permettre à chacun de consulter librement les informations disponibles sur les lignes de bus SOTRA et de contribuer, s’il le souhaite, à la localisation des véhicules en partageant la position de son téléphone depuis le bus dans lequel il se trouve.

### 1.4 Positionnement et indépendance
- MobiTrace est un projet indépendant et citoyen.
- Le service n’est pas présenté comme une application officielle de la SOTRA et ne doit pas laisser entendre qu’un partenariat existe.
- Le périmètre porte exclusivement sur les bus et les lignes SOTRA à Abidjan.
- Les gbaka, wôrô-wôrô, taxis, bateaux et autres modes de transport sont hors périmètre.
- MobiTrace complète les informations existantes par une approche collaborative ; il ne prétend pas remplacer les services de l’opérateur.

## 2. Objectifs du produit
- Permettre à un voyageur de consulter les lignes et les arrêts SOTRA disponibles dans MobiTrace.
- Afficher sur une carte les bus dont la position a été partagée récemment par un voyageur.
- Permettre à un passager de déclarer le bus dans lequel il se trouve, puis de partager volontairement sa position.
- Distinguer clairement le numéro de ligne du numéro propre au véhicule.
- Indiquer la fraîcheur et le niveau de fiabilité des positions affichées.
- Permettre aux voyageurs de signaler des informations utiles concernant une ligne ou un trajet.
- Rendre la consultation accessible sans imposer la création d’un compte.

## 3. Publics concernés
- **Voyageur en attente :** voir si un bus de la ligne recherchée a été localisé récemment et où il se trouve.
- **Passager à bord :** partager facilement la position du bus dans lequel il voyage.
- **Voyageur qui prépare son déplacement :** consulter les lignes, les arrêts et les informations disponibles.
- **Équipe de modération :** contrôler les contributions problématiques et la qualité des informations publiées.

## 4. Périmètre fonctionnel

### 4.1 Inclus dans la première version
- Consultation d’une carte centrée sur Abidjan.
- Consultation des lignes SOTRA et de leurs arrêts lorsque les données sont disponibles et vérifiées.
- Recherche et consultation d’une ligne.
- Affichage des bus signalés par les contributeurs, avec leur dernière position connue.
- Fonction « Je partage ma position dans le bus ».
- Sélection de la ligne, du numéro du véhicule et de la direction avant le démarrage du partage.
- Arrêt volontaire du partage à tout moment.
- Affichage de la date ou du délai depuis la dernière position reçue.
- Signalements simples liés aux lignes et aux trajets.
- Consultation libre, sans compte obligatoire.
- Possibilité de contribuer avec un compte ou sous une forme anonyme, selon les règles retenues pour le lancement.

### 4.2 Hors périmètre de la première version
- Les autres moyens de transport que les bus SOTRA.
- La vente de titres de transport, le paiement ou la réservation de trajets.
- La gestion officielle du réseau, des horaires ou de la flotte SOTRA.
- La garantie d’une position GPS officielle ou fournie directement par la SOTRA.
- Les fonctions sociales complexes, la messagerie privée et les récompenses financières.
- La couverture immédiate de toutes les lignes : le lancement peut se faire sur un nombre limité de lignes pilotes.

## 5. Description des fonctionnalités

### 5.1 Accueil et carte
L’accueil doit permettre de comprendre immédiatement l’utilité de MobiTrace et d’accéder à la carte des bus SOTRA.
- La carte présente les lignes et arrêts connus ainsi que les bus dont une position récente est disponible.
- Chaque bus visible doit être associé à sa ligne et, lorsque l’information est disponible, à son numéro de véhicule et à sa direction.
- La sélection d’un bus ouvre une fiche synthétique : ligne, numéro du véhicule, direction, dernière position reçue et fraîcheur de l’information.
- L’absence de bus visible ne doit pas être interprétée comme une absence de circulation : l’interface doit préciser qu’aucune position récente n’est actuellement disponible.

### 5.2 Consultation des lignes
- L’utilisateur peut rechercher une ligne par son code ou son nom.
- La fiche d’une ligne présente les informations connues : parcours, direction(s), arrêts et bus récemment signalés.
- Les informations inconnues ou non vérifiées ne doivent pas être inventées ni présentées comme certaines.

### 5.3 Fonction centrale : « Je partage ma position dans le bus »
Cette fonctionnalité est le cœur de MobiTrace. Elle transforme les passagers volontaires en contributeurs à la localisation collaborative des bus.

Parcours attendu :
1. Le passager appuie sur « Je partage ma position dans le bus ».
2. Il choisit la ligne SOTRA dans laquelle il voyage.
3. Il renseigne ou sélectionne le numéro propre au véhicule. Ce numéro ne doit pas être confondu avec le numéro de ligne.
4. Il indique la direction du bus afin d’éviter de mélanger deux véhicules qui circulent sur la même ligne en sens opposés.
5. MobiTrace explique que sa position sera partagée pendant le trajet et demande son accord explicite.
6. Après autorisation, le partage commence et l’utilisateur voit clairement qu’il est actif.
7. Le passager peut arrêter le partage à tout moment, notamment lorsqu’il descend du bus.

Si le numéro du véhicule est absent, illisible ou impossible à identifier, une solution de contribution moins précise peut être proposée : ligne et direction uniquement. Dans ce cas, l’information doit être présentée avec un niveau de confiance inférieur et ne doit pas être fusionnée sans précaution avec un véhicule précisément identifié.

L’écran de partage doit afficher au minimum la ligne, le numéro du véhicule choisi, la direction, l’état du partage et une action très visible pour arrêter le partage.

### 5.4 Consultation des positions partagées
- Les autres utilisateurs peuvent voir les positions partagées sans connaître l’identité du contributeur.
- Chaque position doit être accompagnée de son heure de dernière actualisation ou d’une indication équivalente.
- Une position récente, une position ancienne et une position expirée doivent être visuellement différenciées.
- Une position trop ancienne ne doit plus être présentée comme un bus actuellement localisé.
- Lorsque plusieurs contributions cohérentes concernent le même bus, MobiTrace peut signaler que l’information est recoupée.

### 5.5 Signalements des voyageurs
Les voyageurs peuvent transmettre des observations simples utiles aux autres usagers :
- Perturbation ou interruption observée sur une ligne.
- Difficulté particulière à un arrêt.
- Information ponctuelle sur le passage ou le trajet d’un bus.
- Correction ou confirmation d’une observation déjà publiée.

Les signalements doivent être datés, associés à une ligne lorsque cela est possible et soumis à des règles de modération. Ils ne doivent pas être confondus avec une information officielle.

### 5.6 Comptes et contribution
- La consultation des informations publiques reste libre et ne nécessite pas de compte.
- La contribution peut être proposée avec un compte ou, si le parcours le permet, de manière anonyme.
- L’identité du contributeur n’est jamais affichée publiquement avec la position du bus.
- La création d’un compte ne doit pas être un obstacle à la consultation de la carte.

## 6. Fiabilité et transparence des informations
La confiance est une exigence centrale. MobiTrace doit toujours indiquer ce qu’il sait, la source de l’information et si celle-ci est encore suffisamment récente.

| État affiché | Signification |
|---|---|
| Récent | Une position a été reçue récemment. |
| Recoupé | Plusieurs contributions cohérentes confirment l’information. |
| À vérifier | L’information existe, mais son exactitude n’est pas suffisamment confirmée. |
| Ancien | La dernière position connue date d’un certain temps ; le bus peut avoir changé de place. |
| Expiré | La position n’est plus considérée comme exploitable pour localiser actuellement le bus. |

Une position partagée par un téléphone ne constitue pas, à elle seule, une preuve absolue de l’identité du bus. Le choix de la ligne, du numéro de véhicule et de la direction doit être traité comme une déclaration du contributeur, susceptible d’être confirmée ou contredite.

Les seuils de fraîcheur et les règles de recoupement devront être définis et testés pendant le pilote. Aucun délai arbitraire ne doit être présenté comme une garantie de précision.

## 7. Protection des utilisateurs et règles de confiance
- Le partage de position est volontaire, explicite et désactivable à tout moment.
- L’application doit expliquer simplement ce qui est partagé et dans quel but.
- La position publique du bus ne doit pas révéler le nom, le profil ou les coordonnées personnelles du contributeur.
- Les données de localisation doivent être conservées uniquement pendant la durée nécessaire au service et à la prévention des abus, selon une politique de conservation clairement définie.
- Les utilisateurs doivent pouvoir signaler une information manifestement fausse ou abusive.
- MobiTrace doit éviter toute formulation laissant croire que les positions sont certifiées par la SOTRA.

**Limite d’usage à communiquer :** le partage continu de position peut être interrompu si le navigateur est fermé, si le téléphone suspend la PWA ou si l’autorisation de localisation est retirée. L’utilisateur doit être informé que le partage doit rester actif à l’écran ou dans les conditions compatibles avec son appareil.

## 8. Administration et modération
Une interface réservée à l’équipe responsable doit permettre de maintenir la qualité des informations publiées :
- Consulter les lignes, arrêts et informations de référence enregistrés.
- Examiner les signalements des voyageurs.
- Masquer ou retirer une contribution abusive ou manifestement erronée.
- Consulter les contributions récentes et les informations signalées comme contradictoires.
- Corriger les données descriptives après vérification.

## 9. Expérience produit et direction de conception

### 9.1 Format du produit
MobiTrace sera une **Progressive Web App (PWA)**. Le produit sera conçu d’abord pour les téléphones, tout en restant utilisable sur tablette et ordinateur. Il devra pouvoir être ouvert depuis un navigateur et proposé à l’installation sur l’écran d’accueil, sans imposer le téléchargement depuis un magasin d’applications.

Le présent cahier des charges décrit le produit et les écrans attendus. Il ne prescrit pas de langage, de framework, de base de données ni d’architecture logicielle.

### 9.2 Principes d’interface
- Mobile-first : les actions principales doivent être immédiatement accessibles sur un écran de téléphone.
- Clarté : la carte, les lignes, les bus localisés et la fraîcheur des positions doivent être faciles à comprendre.
- Simplicité : le partage de position doit demander le minimum d’étapes sans supprimer les informations indispensables à l’identification du bus.
- Confiance : ne jamais afficher une position ancienne comme si elle était actuelle.
- Accessibilité : textes lisibles, contrastes suffisants et boutons faciles à toucher.
- Identité indépendante : ne pas reprendre les codes laissant penser à une application officielle de la SOTRA.

### 9.3 Écrans à concevoir pour la maquette
| Écran | Contenu attendu |
|---|---|
| Accueil / carte | Carte d’Abidjan, accès à la recherche des lignes, bus récemment localisés, bouton principal de contribution. |
| Recherche et liste des lignes | Recherche, résultats, choix d’une ligne et accès à sa fiche. |
| Fiche d’une ligne | Parcours, directions, arrêts connus et bus récemment signalés. |
| Détail d’un bus | Ligne, numéro du véhicule, direction, position sur la carte, dernière actualisation et niveau de fiabilité. |
| Démarrage du partage | Sélection de la ligne, numéro du véhicule, direction, explication du partage et consentement. |
| Partage en cours | Confirmation visible du partage actif, informations du bus déclaré et bouton « Arrêter le partage ». |
| Signalement | Choix de la ligne, type d’observation, description facultative et confirmation. |
| Compte / préférences | Connexion facultative, préférences et informations de confidentialité. |
| Administration | Vue de contrôle des contributions, signalements et données à vérifier. |

## 10. Lancement progressif et validation
Le projet ne doit pas chercher à couvrir tout le réseau dès le premier jour. La première mise en service doit être une expérimentation sur un petit nombre de lignes SOTRA sélectionnées après vérification des données disponibles.
- Vérifier les lignes, directions et arrêts retenus pour le pilote.
- Observer si les passagers comprennent comment sélectionner le bon bus et son numéro.
- Mesurer le nombre de contributions et leur régularité selon les périodes de la journée.
- Comparer les positions déclarées avec les trajets réellement observables afin d’évaluer les erreurs d’identification.
- Vérifier si les voyageurs qui consultent la carte trouvent l’information suffisamment récente pour leur être utile.
- Ajuster le parcours de partage et les indicateurs de fiabilité avant d’élargir à d’autres lignes.

La réussite du pilote ne se mesure pas au nombre de fonctionnalités développées, mais à la capacité à afficher régulièrement des positions compréhensibles, suffisamment fraîches et utiles aux voyageurs.

## 11. Critères d’acceptation du MVP
- Un utilisateur peut consulter la carte et les lignes disponibles sans créer de compte.
- Un utilisateur peut retrouver une ligne et consulter les informations disponibles sur ses arrêts et directions.
- Un passager peut sélectionner une ligne, un numéro de véhicule et une direction avant de partager sa position.
- Le consentement au partage est explicite et l’arrêt du partage est accessible à tout moment.
- Les autres utilisateurs peuvent consulter la position partagée sans voir l’identité du contributeur.
- Chaque position affichée présente clairement sa fraîcheur et son état de fiabilité.
- Les positions trop anciennes ne sont plus présentées comme des localisations actuelles.
- Les signalements peuvent être consultés et faire l’objet d’une modération.
- L’interface fonctionne sur téléphone et ordinateur en tant que PWA.

## 12. Résumé de la vision
**MobiTrace veut répondre à une question simple : « Où se trouve le bus SOTRA que j’attends ? »** Sa réponse repose sur une carte alimentée par les voyageurs eux-mêmes. Un passager choisit le numéro du bus dans lequel il se trouve, indique sa ligne et sa direction, puis partage volontairement sa position. Les autres voyageurs consultent cette information avec son heure de mise à jour et un indicateur de fiabilité. MobiTrace est une PWA indépendante, centrée exclusivement sur les bus SOTRA à Abidjan, qui privilégie la transparence plutôt que la promesse d’une précision qu’elle ne peut pas garantir.

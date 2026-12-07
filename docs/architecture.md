Je reprends l'architecture de ton document, en conservant le périmètre MobiTrace : **uniquement les bus et lignes SOTRA à Abidjan**, le partage GPS volontaire, la détection de fin de trajet et la PWA.

Je remplace Laravel par **NestJS**, et donc Laravel Reverb par un système WebSocket intégré à NestJS. Je conserve Vue 3 pour le frontend, car le changement de backend ne nécessite pas de refaire ce choix.

L'architecture reste un **monolithe modulaire**, sans Docker ni Kubernetes, avec un déploiement initial sur un VPS.

# **Architecture technique MobiTrace**

Version révisée — MVP SOTRA Abidjan

## **1. Stack technologique retenue**

| Couche                     | Technologie                                |
| -------------------------- | ------------------------------------------ |
| PWA                        | Vue 3 + TypeScript + Vite                  |
| Gestion de l'état frontend | Pinia                                      |
| Carte                      | MapLibre GL JS                             |
| API backend                | NestJS + TypeScript                        |
| Temps réel                 | NestJS WebSocket Gateway + Socket.IO       |
| Base de données            | PostgreSQL + PostGIS                       |
| Cache et positions actives | Redis                                      |
| Traitements asynchrones    | BullMQ + Redis                             |
| Cartographie               | OpenStreetMap via fournisseur de tuiles    |
| Serveur                    | Ubuntu Linux + Nginx                       |
| Gestion des processus      | systemd                                    |
| Déploiement                | VPS, installation directe, sans conteneurs |

Pourquoi cette combinaison ? Elle permet d'utiliser TypeScript sur le frontend et le backend, tout en conservant une base relationnelle solide pour les lignes SOTRA et les données géographiques.

## **2. Architecture générale**

Les composants peuvent être installés sur un seul VPS au lancement, même s'ils sont séparés logiquement.

\#chatgpt-mermaid-\_r_2ha\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_2ha\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2ha\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2ha\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2ha\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_2ha\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_2ha\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_2ha\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_2ha\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_2ha\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2ha\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2ha\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_2ha\_ p{margin:0;}#chatgpt-mermaid-\_r_2ha\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_2ha\_ .label text,#chatgpt-mermaid-\_r_2ha\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .node rect,#chatgpt-mermaid-\_r_2ha\_ .node circle,#chatgpt-mermaid-\_r_2ha\_ .node ellipse,#chatgpt-mermaid-\_r_2ha\_ .node polygon,#chatgpt-mermaid-\_r_2ha\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .rough-node .label text,#chatgpt-mermaid-\_r_2ha\_ .node .label text,#chatgpt-mermaid-\_r_2ha\_ .image-shape .label,#chatgpt-mermaid-\_r_2ha\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_2ha\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .rough-node .label,#chatgpt-mermaid-\_r_2ha\_ .node .label,#chatgpt-mermaid-\_r_2ha\_ .image-shape .label,#chatgpt-mermaid-\_r_2ha\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_2ha\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_2ha\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2ha\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2ha\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_2ha\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_2ha\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2ha\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2ha\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_2ha\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_2ha\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2ha\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_2ha\_ .icon-shape,#chatgpt-mermaid-\_r_2ha\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_2ha\_ .icon-shape p,#chatgpt-mermaid-\_r_2ha\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_2ha\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_2ha\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2ha\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_2ha\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_2ha\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_2ha\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_2ha\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_2ha\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_2ha\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2ha\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_2ha\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2ha\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_2ha\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_2ha\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_2ha\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_2ha\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .node rect,#chatgpt-mermaid-\_r_2ha\_ .node circle,#chatgpt-mermaid-\_r_2ha\_ .node ellipse,#chatgpt-mermaid-\_r_2ha\_ .node polygon,#chatgpt-mermaid-\_r_2ha\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_2ha\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_2ha\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_2ha\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_2ha\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2ha\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}Backend NestJSAPI RESTWebSocket GatewayTrip MonitoringPosition ProcessingSessions et permissionsPassagers et contributeursPWA Vue 3 + TypeScriptMapLibre GL JSNginx HTTPSRedisBullMQ WorkersPostgreSQL + PostGISFournisseur de tuiles

## **3. Rôle des composants**

### **PWA — Vue 3 + TypeScript**

L'application mobile-first permet à l'utilisateur de :

- Consulter la carte des bus SOTRA.
- Rechercher une ligne et un sens de circulation.
- Voir la dernière position connue d'un bus.
- Démarrer volontairement un partage GPS.
- Sélectionner une ligne, un véhicule et une direction.
- Recevoir des alertes de fin de trajet.
- Arrêter le partage à tout moment.

La PWA ne doit pas demander de compte obligatoire pour consulter la carte. Pour contribuer, une session temporaire peut être créée afin d'éviter une inscription trop contraignante.

### **NestJS — Backend principal**

Le backend gère toute la logique métier :

- Lignes et tracés SOTRA.
- Véhicules et sessions de partage.
- Validation des positions GPS.
- Gestion de la fraîcheur des positions.
- Détection de fin de trajet.
- Détection de déviation.
- Gestion des contributeurs et de leur consentement.
- Diffusion des positions aux utilisateurs.

Je ne créerais pas plusieurs microservices. Les fonctionnalités seront organisées en modules NestJS dans une seule application.

### **PostgreSQL + PostGIS**

La base persistante stocke les données qui doivent être conservées :

- Lignes SOTRA.
- Tracés géographiques des lignes.
- Terminus et points de départ.
- Véhicules et identifiants de véhicules.
- Paramètres de détection.
- Sessions de partage et leur état.
- Données de qualité agrégées, si nécessaire.

PostGIS permet de comparer une position GPS au tracé d'une ligne, de calculer des distances et de détecter les écarts géographiques.

### **Redis**

Redis sert aux données temporaires et fréquemment mises à jour :

- Dernière position connue d'un bus.
- État des partages actifs.
- Dernière activité GPS d'un contributeur.
- Données temporaires de détection.
- Cache de données fréquemment consultées.
- Gestion des files de tâches.

Les positions actives doivent avoir une durée de vie limitée. Une position qui n'est plus actualisée doit expirer et ne plus être présentée comme actuelle.

### **NestJS WebSocket Gateway**

Le Gateway diffuse les positions validées aux utilisateurs qui consultent la ligne ou le bus concerné.

Je choisirais Socket.IO pour le MVP, car les salles permettent de regrouper les utilisateurs par ligne ou par bus.

Exemple de logique :

- Un utilisateur consulte la ligne 1.
- Il rejoint la salle temps réel de cette ligne.
- Une nouvelle position est validée pour un bus de cette ligne.
- Le Gateway diffuse l'événement aux utilisateurs abonnés.

Il ne faut pas diffuser chaque position GPS brute à tous les utilisateurs. Le backend doit d'abord la valider, puis transmettre une position filtrée et utile.

## **4. Organisation des modules NestJS**

```

src/
├── app.module.ts
│
├── modules/
│   ├── lines/
│   │   ├── lines.controller.ts
│   │   ├── lines.service.ts
│   │   └── lines.module.ts
│   │
│   ├── vehicles/
│   │   ├── vehicles.controller.ts
│   │   ├── vehicles.service.ts
│   │   └── vehicles.module.ts
│   │
│   ├── sharing/
│   │   ├── sharing.controller.ts
│   │   ├── sharing.service.ts
│   │   └── sharing.module.ts
│   │
│   ├── positions/
│   │   ├── positions.controller.ts
│   │   ├── positions.service.ts
│   │   └── positions.module.ts
│   │
│   ├── trip-monitoring/
│   │   ├── trip-monitoring.service.ts
│   │   ├── trip-monitoring.processor.ts
│   │   └── trip-monitoring.module.ts
│   │
│   ├── realtime/
│   │   ├── realtime.gateway.ts
│   │   └── realtime.module.ts
│   │
│   └── notifications/
│       ├── notifications.service.ts
│       └── notifications.module.ts
│
├── common/
│   ├── guards/
│   ├── filters/
│   ├── interceptors/
│   └── validators/
│
└── infrastructure/
    ├── database/
    ├── redis/
    └── queues/

```

Cette organisation permet de faire évoluer un module sans transformer le projet en une architecture distribuée difficile à maintenir.

## **5. Flux de partage GPS**

UtilisateursWebSocket GatewayPostgreSQLBullMQRedisNestJS APIPWAContributeurUtilisateursWebSocket GatewayPostgreSQLBullMQRedisNestJS APIPWAContributeur#chatgpt-mermaid-\_r_2hl\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_2hl\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2hl\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2hl\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2hl\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2hl\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_2hl\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_2hl\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_2hl\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_2hl\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_2hl\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_2hl\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2hl\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2hl\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_2hl\_ p{margin:0;}#chatgpt-mermaid-\_r_2hl\_ .actor{stroke:rgb(31, 78, 148);fill:rgb(9, 23, 44);stroke-width:1;}#chatgpt-mermaid-\_r_2hl\_ rect.actor.outer-path[data-look="neo"]{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ rect.note[data-look="neo"]{stroke:rgb(58, 132, 63);fill:rgb(48, 48, 48);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ text.actor>tspan{fill:rgb(237, 237, 237);stroke:none;}#chatgpt-mermaid-\_r_2hl\_ .actor-line{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2hl\_ .innerArc{stroke-width:1.5;stroke-dasharray:none;}#chatgpt-mermaid-\_r_2hl\_ .messageLine0{stroke-width:1.5;stroke-dasharray:none;stroke:rgb(154, 154, 154);}#chatgpt-mermaid-\_r_2hl\_ .messageLine1{stroke-width:1.5;stroke-dasharray:2,2;stroke:rgb(154, 154, 154);}#chatgpt-mermaid-\_r_2hl\_ [id$="-arrowhead"] path{fill:rgb(154, 154, 154);stroke:rgb(154, 154, 154);}#chatgpt-mermaid-\_r_2hl\_ .sequenceNumber{fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2hl\_ [id$="-sequencenumber"]{fill:rgb(154, 154, 154);}#chatgpt-mermaid-\_r_2hl\_ [id$="-crosshead"] path{fill:rgb(154, 154, 154);stroke:rgb(154, 154, 154);}#chatgpt-mermaid-\_r_2hl\_ .messageText{fill:rgb(237, 237, 237);stroke:none;}#chatgpt-mermaid-\_r_2hl\_ .labelBox{stroke:rgba(255, 255, 255, 0.15);fill:rgb(0, 0, 0);filter:none;}#chatgpt-mermaid-\_r_2hl\_ .labelText,#chatgpt-mermaid-\_r_2hl\_ .labelText>tspan{fill:rgb(237, 237, 237);stroke:none;}#chatgpt-mermaid-\_r_2hl\_ .loopText,#chatgpt-mermaid-\_r_2hl\_ .loopText>tspan{fill:rgb(237, 237, 237);stroke:none;}#chatgpt-mermaid-\_r_2hl\_ .sectionTitle,#chatgpt-mermaid-\_r_2hl\_ .sectionTitle>tspan{fill:rgb(237, 237, 237);stroke:none;}#chatgpt-mermaid-\_r_2hl\_ .loopLine{stroke-width:2px;stroke-dasharray:2,2;stroke:rgba(255, 255, 255, 0.15);fill:rgba(255, 255, 255, 0.15);}#chatgpt-mermaid-\_r_2hl\_ .note{stroke:rgb(58, 132, 63);fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2hl\_ .noteText,#chatgpt-mermaid-\_r_2hl\_ .noteText>tspan{fill:rgb(237, 237, 237);stroke:none;font-weight:normal;}#chatgpt-mermaid-\_r_2hl\_ .activation0{fill:rgb(48, 48, 48);stroke:hsl(0, 0%, 8.8235294118%);}#chatgpt-mermaid-\_r_2hl\_ .activation1{fill:rgb(48, 48, 48);stroke:hsl(0, 0%, 8.8235294118%);}#chatgpt-mermaid-\_r_2hl\_ .activation2{fill:rgb(48, 48, 48);stroke:hsl(0, 0%, 8.8235294118%);}#chatgpt-mermaid-\_r_2hl\_ .actorPopupMenu{position:absolute;}#chatgpt-mermaid-\_r_2hl\_ .actorPopupMenuPanel{position:absolute;fill:rgb(9, 23, 44);box-shadow:0px 8px 16px 0px rgba(0,0,0,0.2);filter:drop-shadow(3px 5px 2px rgb(0 0 0 / 0.4));}#chatgpt-mermaid-\_r_2hl\_ .actor-man circle,#chatgpt-mermaid-\_r_2hl\_ line{fill:rgb(9, 23, 44);stroke-width:2px;}#chatgpt-mermaid-\_r_2hl\_ g rect.rect{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2hl\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_2hl\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_2hl\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_2hl\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_2hl\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_2hl\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2hl\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}loop[Pendant le trajet]Démarre le partageCrée une sessionSession activePosition GPSValidation et plausibilitéActualise position activeEnvoie analyse de trajetPosition validéeDiffusion temps réelActualise état de détectionEnregistre données utilesFin de trajet suspectéeNotification de confirmationConfirme l'arrêtArrête la sessionSupprime position activeRetire le bus de la diffusion active

## **6. Gestion optimisée des positions GPS**

Je ne ferais pas une écriture permanente en base de données à chaque position reçue.

Le fonctionnement recommandé :

1. Le téléphone récupère sa position GPS.
2. La PWA vérifie la précision et la cohérence élémentaire.
3. Elle transmet la position au backend.
4. NestJS valide la session et la plausibilité de la position.
5. Redis actualise la dernière position active.
6. BullMQ traite les règles de détection de trajet.
7. Le Gateway diffuse la position filtrée.

### **Fréquence indicative**

| Situation        | Fréquence de départ                 |
| ---------------- | ----------------------------------- |
| Bus en mouvement | 5 à 10 secondes                     |
| Bus immobilisé   | Fréquence réduite                   |
| GPS imprécis     | Position ignorée ou mise en attente |
| Partage arrêté   | Aucune transmission                 |

Ces valeurs devront être testées sur des téléphones réels et des réseaux mobiles en Côte d'Ivoire. Elles ne sont pas des seuils définitifs.

## **7. Détection automatique de fin de trajet**

Le module `Trip Monitoring` combine plusieurs critères :

- Distance au tracé de la ligne.
- Vitesse et direction du téléphone.
- Durée de l'immobilisation.
- Progression vers le terminus.
- Cohérence avec les autres contributeurs du même bus.

### **États du partage**

\#chatgpt-mermaid-\_r_2i0\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_2i0\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2i0\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_2i0\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2i0\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_2i0\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_2i0\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_2i0\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_2i0\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_2i0\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_2i0\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_2i0\_ p{margin:0;}#chatgpt-mermaid-\_r_2i0\_ defs [id$="-barbEnd"]{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ g.stateGroup text{fill:rgb(31, 78, 148);stroke:none;font-size:10px;}#chatgpt-mermaid-\_r_2i0\_ g.stateGroup text{fill:rgb(237, 237, 237);stroke:none;font-size:10px;}#chatgpt-mermaid-\_r_2i0\_ g.stateGroup .state-title{font-weight:bolder;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ g.stateGroup rect{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2i0\_ g.stateGroup line{stroke:rgb(175, 175, 175);stroke-width:1;}#chatgpt-mermaid-\_r_2i0\_ .transition{stroke:rgb(175, 175, 175);stroke-width:1;fill:none;}#chatgpt-mermaid-\_r_2i0\_ .stateGroup .composit{fill:transparent;border-bottom:1px;}#chatgpt-mermaid-\_r_2i0\_ .stateGroup .alt-composit{fill:#e0e0e0;border-bottom:1px;}#chatgpt-mermaid-\_r_2i0\_ .state-note{stroke:rgb(58, 132, 63);fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2i0\_ .state-note text{fill:rgb(237, 237, 237);stroke:none;font-size:10px;}#chatgpt-mermaid-\_r_2i0\_ .stateLabel .box{stroke:none;stroke-width:0;fill:rgb(9, 23, 44);opacity:0.5;}#chatgpt-mermaid-\_r_2i0\_ .edgeLabel .label rect{fill:rgb(9, 23, 44);opacity:0.5;}#chatgpt-mermaid-\_r_2i0\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_2i0\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2i0\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_2i0\_ .edgeLabel .label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .label div .edgeLabel{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .stateLabel text{fill:rgb(237, 237, 237);font-size:10px;font-weight:bold;}#chatgpt-mermaid-\_r_2i0\_ .node circle.state-start{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ .node .fork-join{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ .node circle.state-end{fill:rgb(31, 78, 148);stroke:transparent;stroke-width:1.5;}#chatgpt-mermaid-\_r_2i0\_ .end-state-inner{fill:transparent;stroke-width:1.5;}#chatgpt-mermaid-\_r_2i0\_ .node rect{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_2i0\_ .node polygon{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_2i0\_ [id$="-barbEnd"]{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_2i0\_ .statediagram-cluster rect{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_2i0\_ .cluster-label,#chatgpt-mermaid-\_r_2i0\_ .nodeLabel{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .statediagram-cluster rect.outer{rx:5px;ry:5px;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-state .divider{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2i0\_ .statediagram-state .title-state{rx:5px;ry:5px;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-cluster.statediagram-cluster .inner{fill:transparent;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-cluster.statediagram-cluster-alt .inner{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2i0\_ .statediagram-cluster .inner{rx:0;ry:0;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-state rect.basic{rx:5px;ry:5px;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-state rect.divider{stroke-dasharray:10,10;fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_2i0\_ .note-edge{stroke-dasharray:5;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-note rect{fill:rgb(48, 48, 48);stroke:rgb(58, 132, 63);stroke-width:1px;rx:0;ry:0;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-note rect{fill:rgb(48, 48, 48);stroke:rgb(58, 132, 63);stroke-width:1px;rx:0;ry:0;}#chatgpt-mermaid-\_r_2i0\_ .statediagram-note text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .statediagram-note .nodeLabel{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ .statediagram .edgeLabel{color:red;}#chatgpt-mermaid-\_r_2i0\_ [id$="-dependencyStart"],#chatgpt-mermaid-\_r_2i0\_ [id$="-dependencyEnd"]{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);stroke-width:1;}#chatgpt-mermaid-\_r_2i0\_ .statediagramTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].statediagram-cluster rect{fill:rgb(9, 23, 44);stroke:url(#chatgpt-mermaid-\_r_2i0\_-gradient);stroke-width:1;}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].statediagram-cluster rect.outer{rx:5px;ry:5px;filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_2i0\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_2i0\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_2i0\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_2i0\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_2i0\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_2i0\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}ActiveSuspectedExitTerminusReachedConfirmationRequestedStoppedSuspendedÉcart ou fin de trajetsuspectéeTerminus atteintPassager confirmeArrêt confirméPas de réponseArrêt manuelReprise du partage

Une variation de vitesse ne doit jamais suffire à arrêter le partage. Un bus peut ralentir, s'immobiliser dans un embouteillage ou être dévié.

Si plusieurs contributeurs d'un même bus suivent la même déviation, MobiTrace peut considérer qu'il s'agit probablement d'une déviation réelle plutôt que d'une descente individuelle.

## **8. API REST et événements temps réel**

### **API REST indicative**

| Endpoint                              | Fonction                 |
| ------------------------------------- | ------------------------ |
| `GET /lines`                          | Liste des lignes SOTRA   |
| `GET /lines/:id/route`                | Tracé de la ligne        |
| `GET /vehicles/:id/position`          | Dernière position connue |
| `POST /sharing/sessions`              | Démarrer le partage      |
| `POST /sharing/sessions/:id/position` | Envoyer une position     |
| `POST /sharing/sessions/:id/stop`     | Arrêter le partage       |
| `GET /sharing/sessions/:id`           | État du partage          |

### **Événements WebSocket indicatifs**

| Événement                       | Utilité                   |
| ------------------------------- | ------------------------- |
| `bus.position.updated`          | Nouvelle position validée |
| `bus.position.expired`          | Position devenue périmée  |
| `sharing.trip.suspected_end`    | Fin de trajet suspectée   |
| `sharing.trip.terminus_reached` | Terminus atteint          |
| `sharing.session.stopped`       | Partage arrêté            |

Les noms sont indicatifs : ils serviront de contrat entre la PWA et le backend.

## **9. Déploiement sans Docker ni Kubernetes**

## **VPS Ubuntu — environnement pilote**

Installation directe des services sur le système

- Nginx : HTTPS et reverse proxy
- Node.js : application NestJS
- Processus NestJS : API et WebSocket Gateway
- Worker NestJS : traitement BullMQ
- Redis : cache et files de tâches
- PostgreSQL + PostGIS : données persistantes
- systemd : redémarrage et supervision des processus

Pour le pilote, je commencerais avec un VPS de **2 à 4 vCPU et 4 Go de RAM**, à ajuster après les tests de charge. PostgreSQL et Redis peuvent être installés sur la même machine au départ, mais il faut prévoir des sauvegardes externes.

Je ne séparerais pas les services sur plusieurs serveurs avant d'avoir des métriques qui le justifient.

## **10. Ce que je ne mettrais pas dans le MVP**

- Pas de microservices.
- Pas de Kafka.
- Pas d'Elasticsearch.
- Pas de Docker ni Kubernetes.
- Pas de moteur d'IA pour détecter les descentes.
- Pas de stockage permanent de toutes les positions GPS.
- Pas de compte obligatoire pour consulter la carte.
- Pas de service GPS officiel SOTRA supposé disponible.

## **Architecture finale retenue**

MobiTrace — MVP SOTRA Abidjan

- Frontend : Vue 3 + TypeScript + Vite + Pinia
- PWA : Vite PWA / Workbox
- Carte : MapLibre GL JS
- Backend : NestJS
- Temps réel : NestJS Gateway + Socket.IO
- Base : PostgreSQL + PostGIS
- Cache et files : Redis + BullMQ
- Serveur : Ubuntu + Nginx
- Processus : systemd
- Déploiement : VPS, sans Docker ni Kubernetes

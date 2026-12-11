---
name: "MobiTrace Abidjan"
description: "Système de design urbain, sobre et fonctionnel pour la PWA collaborative de suivi des bus SOTRA à Abidjan."
---

## Overview

MobiTrace est une Progressive Web App citoyenne et indépendante dédiée au suivi collaboratif des bus SOTRA à Abidjan. L'interface adopte une direction **Corporate / Modern** épurée, urbaine et pragmatique : elle privilégie la lisibilité immédiate sur smartphone en situation de mobilité (arrêt de bus, lumière du jour, connexion variable), sans effets artificiels, sans dégradés décoratifs ni esthétique futuriste.

La hiérarchie visuelle repose sur un contraste net entre le bleu profond identitaire, les surfaces claires neutres et le turquoise réservé aux actions principales de contribution.

## Colors

L'interface utilise exclusivement la palette définie pour MobiTrace :

- **Primary (`#123C43`) :** Bleu profond identitaire. Utilisé pour l'en-tête, les repères structurels, les titres forts et les éléments de navigation actifs.
- **Secondary (`#16A6A0`) :** Turquoise d'action. Met en évidence les actions principales, en particulier le bouton « Je partage ma position dans le bus ».
- **Success (`#269B62`) :** Indique un partage actif ou une position récente / recoupée.
- **Warning (`#F0A43A`) :** Signale une position ancienne, à vérifier ou une perturbation modérée.
- **Danger (`#D94B4B`) :** Indique l'arrêt du partage, une position expirée ou une interruption de ligne.
- **Background (`#F5F7F7`) :** Fond général de l'application et des zones de carte.
- **Surface / White (`#FFFFFF`) :** Cartes, panneaux d'information, champs de recherche et barres de navigation.
- **Text (`#202D30`) :** Couleur principale du texte sur fond clair.

```yaml
colors:
  primary: "#123C43"
  on-primary: "#FFFFFF"
  secondary: "#16A6A0"
  on-secondary: "#202D30"
  success: "#269B62"
  on-success: "#192326"
  warning: "#F0A43A"
  on-warning: "#202D30"
  danger: "#D94B4B"
  on-danger: "#121212"
  background: "#F5F7F7"
  on-background: "#202D30"
  surface: "#FFFFFF"
  on-surface: "#202D30"
  outline: "#123C43"
```

## Typography

La typographie associe **Wix Madefor Display** pour les titres et numéros de ligne (géométrique, lisible d'un coup d'œil) à **Instrument Sans** pour les libellés d'interface, arrêts et messages d'état, complétée par **Spline Sans Mono** pour les numéros de véhicule, horaires et délais de fraîcheur (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Approche **Mobile-first** (`390px`) avec grille fluide à 4 colonnes sur téléphone (marges latérales `16px`, gouttières `12px`) et adaptation **Fixed-Max-Width** (`1200px`) sur tablette et ordinateur. L'échelle d'espacement repose sur un pas de `4px` / `8px`. Les zones tactiles des boutons principaux respectent une hauteur minimale de `48px` pour une utilisation aisée en mouvement.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
```

## Elevation & Depth

La hiérarchie repose sur la séparation nette entre le fond `#F5F7F7` et les cartes `#FFFFFF`, renforcée par des bordures fines discrètes (`1px solid` avec faible opacité de `#123C43`) et des ombres ambiantes très légères uniquement sur les panneaux flottants au-dessus de la carte (barre de recherche, fiche bus sélectionnée, bouton d'action principal). Aucun flou d'arrière-plan (`backdrop-blur`) ni effet de transparence complexe n'est utilisé afin de préserver la lisibilité en plein soleil.

## Shapes

Rayons de courbure sobres et fonctionnels : `8px` pour les champs et badges, `12px` pour les boutons principaux et cartes, `16px` pour les panneaux flottants sur carte, et `9999px` pour les pastilles d'état et marqueurs de ligne.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Les transitions sont brèves et réactives, sans animation décorative ni boucle inutile. Les retours d'appui et changements d'état se font en `100ms`, l'ouverture des fiches et tiroirs en `200ms`. Respect strict de `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Ton :** Direct, factuel, rassurant et transparent. MobiTrace informe sans survendre la précision des données collaboratives.
- **Casse :** Phrase simple (capitale initiale uniquement) pour les titres, boutons et étiquettes.
- **Terminologie :** Utiliser systématiquement « Ligne », « Véhicule n° », « Direction », « Dernière position », « Récent », « Recoupé », « À vérifier », « Ancien », « Expiré ». Ne jamais présenter MobiTrace comme un service officiel de la SOTRA.
- **Boutons :** Verbes d'action explicites (« Je partage ma position dans le bus », « Arrêter le partage », « Rechercher une ligne », « Signaler »).
- **Horodatage :** Délais relatifs clairs et sobres (« il y a 2 min », « il y a 14 min ») en police monospace `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

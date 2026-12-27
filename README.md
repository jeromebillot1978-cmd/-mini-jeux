# Nova Party — 6 jeux d'action et 12 jeux de logique

Site statique (HTML, CSS, JavaScript, sans dépendance ni compilation), jouable sur téléphone et ordinateur.

## Jeux d'action

| Jeu | Principe | Genre |
|---|---|---|
| Bagarre de rue | Cinq quartiers, voyous et chefs, enchaînements et coup spécial | Bagarre |
| Ring | Duels en deux manches contre huit adversaires | Bagarre |
| Zone robots | Vagues de robots, une amélioration à choisir après chaque vague | Tir |
| Chars | Vingt niveaux, les obus rebondissent sur les murs | Tir |
| Saloon | Bandits aux fenêtres, innocents à épargner | Tir |
| Escadrille | Avions, formations et forteresses volantes | Tir |

Commandes : manettes tactiles sur téléphone ; ZQSD ou flèches, souris, J/K/L et Espace sur ordinateur. Échap met en pause.

## Jeux de logique

| Jeu | Principe | Genre |
|---|---|---|
| Couronnes | Une par ligne, colonne et couleur, sans contact | Queens |
| Fils | Relier les paires en remplissant la grille | Numberlink |
| Sudoku | 6×6 puis 9×9, avec notes | Sudoku |
| Coffre-fort | Déduire un code à partir d'essais ratés | Code à déduire |
| Image cachée | Des nombres au bord, un dessin à révéler | Nonogramme |
| Parking | Dégager la voiture rouge | Blocs coulissants |
| Circuit | Tourner les câbles pour tout alimenter | Rotation de tuyaux |
| Jour et nuit | Soleils et lunes, jamais trois à la suite | Binairo |
| Démineur | Toujours résoluble sans deviner | Démineur |
| Ponts | Relier les îles en un seul réseau | Hashi |
| Tubes | Trier les couleurs | Tri de liquides |
| Lampes | Éclairer sans éblouir | Akari |

- **720 niveaux** (60 par jeu), difficulté croissante, trois niveaux d'avance toujours ouverts.
- **Défi du jour** : trois grilles, les mêmes pour tout le monde, avec une série de jours. 480 grilles à part, sans répétition pendant 160 jours.
- **Indices**, annulation illimitée, reprise automatique de la partie en cours (sauvegarde locale).
- **Étoiles** : 3 sans aide ni erreur, 2 jusqu'à deux aides, 1 au-delà. Le temps n'est jamais éliminatoire.

## Lancer en local

`python3 -m http.server`, puis ouvrir `http://localhost:8000`.

## Fichiers

```
js/app.js            écrans, sauvegarde, défi du jour, victoire
js/board.js          plateau canvas, gestes, animations
js/games/            règles et dessin des 12 jeux
js/action/           les 6 jeux d'action (engine.js : boucle, manettes, particules ; fighter.js : combattants)
js/solvers.js        solveurs Tubes et Parking (indices et création)
data/levels.js       les 1 200 grilles (généré)
tools/gen.mjs        crée les grilles : node tools/gen.mjs [jeu]
tools/verify.mjs     contrôle les grilles : node tools/verify.mjs
```

Les grilles de Couronnes, Sudoku, Coffre-fort, Image cachée, Jour et nuit, Ponts et Lampes ont une solution unique. Fils et Circuit acceptent toute solution valable.

Icônes et images cachées : [Phosphor](https://phosphoricons.com) (MIT). Polices : Bricolage Grotesque et Instrument Sans (OFL).

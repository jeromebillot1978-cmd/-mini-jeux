# Nova Party — action, simulation, culture générale et logique

Site statique (HTML, CSS, JavaScript, sans compilation), jouable sur téléphone et ordinateur.

## Jeux d'action

| Jeu | Principe | Genre |
|---|---|---|
| Bagarre de rue | Cinq quartiers, voyous et chefs, enchaînements et coup spécial | Bagarre |
| Ring | Duels en deux manches contre huit adversaires | Bagarre |
| Zone robots | Vagues de robots, une amélioration à choisir après chaque vague | Tir |
| Chars | Vingt niveaux, les obus rebondissent sur les murs | Tir |
| Saloon | Bandits aux fenêtres, innocents à épargner | Tir |
| Escadrille | Avions, formations et forteresses volantes | Tir |

Commandes : manettes tactiles sur téléphone ; ZQSD ou flèches, souris, J/K/L et Espace sur ordinateur. Le bouton pause arrête la partie.

Les 40 jeux sont en 3D (Three.js, chargé seulement à l'ouverture d'un jeu).

## Simulation (3D)

| Jeu | Principe |
|---|---|
| Petite ville | Construire, équilibrer emplois, énergie et bonheur ; ville sauvegardée |
| Food truck | Cuisiner et servir, une amélioration après chaque journée |
| Taxi | Déposer les clients contre la montre |
| Tour de contrôle | Tracer la route des avions jusqu'à leur piste |
| L'île sauvage | Garder l'herbe, les lapins et les renards en équilibre |
| Alunissage | Douze missions, atterrir en douceur |

## Culture générale

| Jeu | Principe |
|---|---|
| Grand Quiz | Dix questions, huit thèmes, une explication après chaque réponse |
| Tour du monde | Trouver les pays sur la carte |
| Drapeaux, Capitales | Par continent ou monde entier |
| Vrai ou faux | Soixante secondes |
| L'Échelle | Douze marches, trois jokers, deux paliers |
| Chronologie | Placer les événements sur une frise |
| Duel | Plus haut, plus lourd, plus rapide, plus peuplé… |

Pour ajouter des questions : une ligne dans `tools/culture/questions.txt` (`thème|niveau|question|bonne réponse|3 mauvaises|explication`), puis relancer `tools/culture/build.mjs`.

Données : carte [Natural Earth](https://www.naturalearthdata.com) (domaine public) ; drapeaux [flag-icons](https://github.com/lipis/flag-icons) (MIT) ; noms et superficies [world-countries](https://github.com/mledoze/countries) (ODbL). Territoires : le Sahara occidental, le Groenland, Taïwan et le Kosovo apparaissent sur la carte mais ne sont pas demandés.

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

## Jeux à succès (`js/hits/`)

Course folle, Fruits en folie, Blocs en ligne, Traverse !, Bulles, Serpents, Gemmes, Gratte-ciel. Chaque jeu est un fichier chargé à son ouverture ; les outils communs (glissés, cadrage, étoile) sont dans `kit.js`.

## Progression commune

Le Tour (`js/meta.js`) enchaîne des étapes prises dans tous les jeux : 6 chapitres de 10, puis sans fin. Pièces, niveau de joueur, trois quêtes par jour, cadeau sur 7 jours, boutique de tenues et de peintures (`js/shop.js`, `js/skin.js`).

## Version Playgama

`npm install`, puis `npm run playgama` crée `dist/nova-party-playgama.zip` : 32 jeux (sans la culture), anglais et français, sauvegarde et pubs par Playgama Bridge.

- `tools/playgama/en.tsv` : traductions. La création s'arrête si un texte n'est pas traduit.
- `tools/playgama/platform.js` : remplace `js/platform.js` (le site garde la sauvegarde locale, sans pub).
- Bandeau de pub en bas des menus, de la logique, des pauses et des fins de partie, jamais pendant l'action : `plat.banner`, place réservée par la classe `ad`.
- `tools/playgama/fiche.md` et `covers/` : textes et images de la fiche.

## Lancer en local

`python3 -m http.server`, puis ouvrir `http://localhost:8000`.

## Fichiers

```
js/app.js            écrans, sauvegarde, défi du jour, victoire
js/board.js          gestes, animations, dessin à plat de secours (sans WebGL)
js/logic3d.js        les 12 jeux de logique en 3D (pièces, caméra)
js/games/            règles des 12 jeux de logique
js/action/           les 6 jeux d'action (engine.js : boucle, manettes, particules ; fighter.js : combattants)
js/sim/              les 6 jeux de simulation en 3D (g3.js : rendu, modèles, caméra ; index.js : fiches)
vendor/              Three.js r170 (MIT), chargé seulement à l'ouverture d'une simulation
js/culture/          les 8 jeux de culture (scene.js : décors 3D ; globe.js et terre.js : le globe)
data/culture.js      questions, dates, pays (généré)
data/carte.js        carte du monde (généré)
js/solvers.js        solveurs Tubes et Parking (indices et création)
data/levels.js       les 1 200 grilles (généré)
tools/gen.mjs        crée les grilles : node tools/gen.mjs [jeu]
tools/verify.mjs     contrôle les grilles : node tools/verify.mjs
```

Les grilles de Couronnes, Sudoku, Coffre-fort, Image cachée, Jour et nuit, Ponts et Lampes ont une solution unique. Fils et Circuit acceptent toute solution valable.

Icônes et images cachées : [Phosphor](https://phosphoricons.com) (MIT). Polices : Bricolage Grotesque et Instrument Sans (OFL).

Sons (`snd/`) : bruitages CC0 (`game-sound-effects`, Kenney) ; musiques originales, jouées avec la banque d'instruments GeneralUser GS.

# Nova Party — 28 mini-jeux 3D

Jeu web 3D (Three.js) à l'univers néon cyberpunk, jouable sur mobile et ordinateur : **28 mini-jeux**, une **campagne**, des **parties rapides**, des **records**, des **rangs S/A/B/C**, des **androïdes à débloquer** et des **trophées**.

Aucune compilation : c'est un site statique. Ouvre `index.html` via un serveur web (GitHub Pages, Vercel, Netlify, ou `python3 -m http.server`).

## Contenu

| Catégorie | Jeux |
|---|---|
| Action | Dodge Cubes · Tir sur cibles · Sniper · Défense de base · Arène de survie · Laser Escape |
| Course | Sprint · Course d'obstacles · Checkpoints |
| Adresse | Plateformes mouvantes · Sauts de précision · Parcours d'équilibre |
| Puzzle | Block Puzzle · Labyrinthe 3D · Mémoire · Rotation de formes · Alignement |
| Réflexe | Click Challenge · Réaction instantanée · Séquences lumineuses |
| Collecte | Rush de crédits · Chasse aux gemmes · Mine de cristaux |
| Arcade | Ball Blast · Sol piégé · Pluie de météores · Ring Clash · Empilement |

Chaque partie est générée au hasard : thème et couleurs du décor, positions, obstacles, bonus, ordre des jeux en campagne.

## Modes

- **Campagne** : 8 épreuves tirées au hasard, difficulté croissante, 3 cœurs, score global, un bonus à choisir toutes les 2 manches, bilan final.
- **Partie rapide** : un jeu au hasard (les moins joués sortent plus souvent), puis « Encore un jeu ! ».
- **Les 28 épreuves** : choix libre ; la difficulté monte avec le rang déjà obtenu.
- **Garage** : 9 androïdes à débloquer avec les pièces gagnées, 11 trophées.

## Difficulté

Pensé pour ados et adultes : rythme accéléré (+15 %), une vie de moins par épreuve (minimum 2), difficulté de départ relevée, campagne de plus en plus dure.

## Commandes

- Mobile : joystick flottant à gauche, bouton d'action à droite, toucher l'écran pour les jeux de visée.
- Ordinateur : ZQSD / WASD / flèches, Espace pour l'action, clic souris.

## Architecture

```
index.html            écrans (HTML) + importmap
css/style.css         interface verre dépoli / néons
js/main.js            application : menus, hub, campagne, garage, résultats
js/engine/
  engine.js           rendu, éclairage 4 points, ombres douces, post-traitement
                      (MSAA, bloom, GTAO, étalonnage, vignette), caméra cinématique,
                      qualité adaptative (Éco / Haute / Ultra)
  particles.js        particules en pool (1 draw call par couche)
  world.js            7 thèmes + décors procéduraux instanciés
  models.js           robot, cible, pièces, gemmes, cristaux, ennemis, plateformes
  runtime.js          moteur de partie commun : chrono, vies, combo, multiplicateur
  input.js            clavier, souris, joystick virtuel, bouton d'action
  audio.js            sons et musique synthétisés (WebAudio)
  ui.js               HUD animé, textes flottants, toasts
  util.js             aléatoire à graine, bruit, sauvegarde locale
js/games/*.js         les 25 mini-jeux, par catégorie
vendor/three/         Three.js r170 (local, aucune dépendance réseau)
```

### Ajouter un mini-jeu

Créer un objet `{ id, name, cat, icon, desc, controls, time, lives, par, goal, setup(ctx) }` dans un fichier de `js/games/`, puis l'ajouter à `js/games/index.js`. `setup(ctx)` reçoit l'API commune (`ctx.player()`, `ctx.score()`, `ctx.combo()`, `ctx.hurt()`, `ctx.end()`, `ctx.fx`, `ctx.cam`, `ctx.rng`…) et renvoie `{ update(dt), tap(t) }`.

# Lancer un combat (outil du MJ)

Un seul bouton lance tout: **panneau de combat → « Outils du MJ » → « Lancer un combat »**.

![Dialogue](captures/lancer-un-combat/dialogue.png)

## Le dialogue

- **Difficulté**: Facile, Normal, Difficile, Mortel. Elle décide des ennemis (voir plus bas) et de la densité d'astéroïdes.
- **Taille de la carte**: petite (16×10 cases), moyenne (22×14), grande (30×18).
- **Graine** et bouton 🎲: la même graine donne toujours la même carte et les mêmes ennemis. Change la graine (ou clique 🎲) jusqu'à ce que l'aperçu te plaise.
- **Aperçu**: la carte avec ses obstacles, les départs des joueurs (points bleus, à gauche) et des ennemis (points rouges, à droite), la légende des obstacles et la liste des ennemis choisis.

Clique **Lancer**. L'outil, dans l'ordre:

1. crée une scène « Combat · difficulté · graine » (grille de 100 px, fond sombre) avec les obstacles dessinés;
2. crée les ennemis du catalogue (niveaux Mk tirés selon leur difficulté, comme la case « Niveaux aléatoires ») et les nomme « … 2 », « … 3 » s'ils sont plusieurs du même modèle;
3. remet à zéro tous les vaisseaux (recharges, déplacement, actions de l'ingénieur, bonus), range les drones dans leur hangar et **repasse au tour 1**;
4. place les jetons: les vaisseaux joueurs à gauche, les ennemis à droite;
5. **active la scène pour tout le monde** (les joueurs la voient tout de suite), poste un message de chat et ouvre le panneau de combat.

Les vaisseaux joueurs engagés sont ceux du côté « joueur » qui ne sont pas des drones et ont encore de la coque. Il en faut au moins un.

## Composition des ennemis

Chaque ennemi coûte des points; la difficulté donne un budget **par vaisseau joueur** et une difficulté maximale (★) d'ennemi. On tire au sort des ennemis permis qui tiennent dans le budget (les plus gros sont plus probables), jusqu'à 2 + nombre de joueurs ennemis (8 au plus).

| Difficulté | Budget par joueur | Ennemis permis | Densité d'obstacles |
|---|---|---|---|
| Facile | 3 | jusqu'à ★★ | 6 % |
| Normal | 5 | jusqu'à ★★★ | 9 % |
| Difficile | 7 | jusqu'à ★★★★ | 12 % |
| Mortel | 10 | jusqu'à ★★★★ | 14 % |

Coûts: drone d'essaim 1, chasseur éclaireur 2, cargo armé 3, chasseur d'assaut 4, frégate de bouclier 5, croiseur lourd torpilleur 7. Exemple: 3 joueurs en Normal = 15 points, par exemple une frégate, un chasseur d'assaut et un cargo. Tout est dans `module/logic/encounter.mjs` (`DIFFICULTIES`, `ENEMY_COST`, `MAP_SIZES`).

## Les obstacles

![Carte](captures/lancer-un-combat/carte.png)

Quatre obstacles, quatre effets. Un jeton de vaisseau occupe une case; le déplacement et la ligne de tir sont une ligne droite de case en case.

| Obstacle | Aspect | Déplacement | Tirs |
|---|---|---|---|
| **Astéroïde** | disque brun | **bloqué**: on ne le traverse pas et on ne s'y arrête pas | **bloqué**: un astéroïde sur la ligne de tir empêche le tir (laser, missile et torpille) |
| **Épave** | rectangle orange | **bloqué** | pas gêné |
| **Débris** | disque gris clair | libre, mais **chaque case de débris traversée coûte 1 case de déplacement en plus** | pas gêné |
| **Nébuleuse** | rectangle violet | libre | un vaisseau **dans la nébuleuse** ne peut tirer ou être visé qu'à **4 cases ou moins** |

- Le panneau de combat grise le bouton « Tirer » et affiche la raison (« Un astéroïde bloque la ligne de tir »).
- Un joueur dont le déplacement est refusé reçoit un message; le MJ déplace sans limite, comme avant.
- Les zones de départ (3 cases de chaque côté) n'ont jamais d'obstacle, et il existe toujours un chemin libre d'un camp à l'autre.
- Les règles lisent les obstacles dans la scène (`flags.prazan.battle.obstacles`): hors d'un combat lancé par cet outil, rien ne change.

![Panneau](captures/lancer-un-combat/panneau-tir-bloque.png)

## Terminer le combat

Le bouton **« Terminer le combat »** (même endroit) remet la scène d'avant le combat. Deux cases, cochées par défaut, proposent de supprimer les ennemis générés et la scène de combat. Seuls les ennemis créés par l'outil sont supprimés.

![Fin](captures/lancer-un-combat/terminer.png)

## Pour le développement

- Logique pure et testée: `module/logic/encounter.mjs` (graine, carte, ennemis, déplacement, tirs), `tests/encounter.test.mjs`.
- Foundry: `module/combat/encounter.mjs` (lancement et fin), `module/apps/launch-dialog.mjs` (dialogue). État du combat en cours: réglage du monde `prazan.battle`.

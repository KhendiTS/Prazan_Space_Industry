# Tutoriel: les types d'armes

Chaque salle d'arme a un **type** (fiche de la salle, bloc « Arme », liste « Type d'arme »). Le type décide comment le tir touche, comment il traverse les boucliers et ce qu'il détruit. Le type est affiché sur chaque arme du panneau de combat (pastille bleue, orange ou jaune); passe la souris dessus pour le rappel des règles.

| | Laser | Torpille | Missile |
|---|---|---|---|
| Touche | **toujours** (100 %), pas de jet | selon le jet de l'artificier | selon le jet de l'artificier |
| Bouclier | **arrêté normalement**: le bouclier de la salle absorbe en entier | arrêté normalement | **la moitié du bouclier est ignorée** (arrondi au supérieur pour le bouclier restant) |
| Dégâts | base + **1 par point d'énergie alloué** (max +3) | lourds (8 pour la torpille de départ) | moyens (5) |
| Zone | une salle | **la salle visée + ses voisines** (moitié des dégâts, arrondie au supérieur) | une salle |
| Réaction de la cible | aucune | **esquive possible**: 1 point de mouvement du vaisseau, évasion +20 contre ce tir | aucune |
| Recharge | 0 (tire à chaque tour) | 3 tours | 1 tour |

## Laser: tir rapide, dégâts selon l'énergie

1. Ouvre le panneau de combat (bouton « Combat » du vaisseau).
2. Sur la ligne du laser, clique **+** pour allouer 1 point d'énergie en plus (et **−** pour le retirer). Chaque point coûte 1 énergie du réacteur (visible dans « Énergie ») et donne +1 dégât. Maximum +3.
3. S'il n'y a plus d'énergie libre, le **+** est grisé. Éteindre le laser, ou le voir tomber en panne, libère son énergie supplémentaire.
4. Clique **Tirer**. Le message de chat indique « touche toujours », sans d100. L'énergie allouée reste d'un tour à l'autre.

Un laser n'utilise pas la compétence de tir ni le bonus de visée de l'ingénieur, puisqu'il ne lance pas de dé. Un laser ne fait pas de critique.

## Torpille: dégâts de zone et esquive

1. Choisis la salle visée du vaisseau cible et clique **Tirer**.
2. Si la cible a un pilote au pont et au moins 1 point de mouvement restant ce tour, **une fenêtre « Torpille en approche ! » s'ouvre chez son propriétaire** (le joueur connecté qui possède le vaisseau, sinon le MJ). Sans réponse en 30 secondes, la torpille est encaissée.
   - **Esquiver**: le vaisseau dépense 1 point de mouvement (visible dans « Déplacement ») et son évasion monte de 20 pour ce tir.
   - **Encaisser**: rien ne change.
3. Le jet de l'artificier est ensuite fait comme pour une arme classique (compétence + précision − évasion, critique = dégâts doublés).
4. Touchée, la torpille inflige ses dégâts à la salle visée, puis **la moitié (arrondie au supérieur)** à chaque salle qui la touche par un côté (pas en diagonale). Chaque salle touchée applique son propre bouclier.

## Missile: il passe une partie du bouclier

Même jet que la torpille (pas d'esquive), une seule salle touchée, mais **la moitié du bouclier de la salle est ignorée**. Exemple: bouclier 4, missile de 5 dégâts: seuls 2 points sont absorbés, la salle perd 3 PV (un laser de 5 dégâts n'en ferait perdre qu'1).

## Régler les armes

- **Type**: fiche de la salle, bloc « Arme ». Une arme sans type reconnu se comporte comme un laser.
- **Vaisseaux prêts à l'emploi** (panneau de combat, MJ): *Prazan I* a un canon laser, un lance-torpilles et un lance-missiles (réacteur à 8 d'énergie pour pouvoir alimenter le laser); le croiseur pirate a un lance-missiles, un laser et un torpilleur; le chasseur et le drone ont un laser.
- Les valeurs (+1 par énergie, max +3, moitié du bouclier ignorée, moitié des dégâts en zone, esquive +20 pour 1 mouvement) sont des constantes en tête de `module/logic/weapons.mjs`.

# Tutoriel: catalogue de salles et améliorations (moteurs, canons, générateurs, ponts, boucliers)

Le compendium **« Catalogue Prazan »** (onglet Compendiums, objets) contient 84 objets « Salle » prêts à l'emploi: 28 lignes (5 moteurs, 5 générateurs, 5 ponts, 5 boucliers et 8 canons), chacune en 3 niveaux (**Mk I, II, III**), rangées en dossiers (Moteurs, Générateurs, Ponts, Boucliers, Canons laser, Lance-missiles, Lance-torpilles). Glisse un objet du compendium sur la fiche d'un vaisseau, comme n'importe quelle salle, puis place-le dans la grille (mode « Construire »).

## Quel objet pour quel vaisseau

La fiche de chaque objet (bloc « Catalogue ») indique la classe de vaisseau pour laquelle il est conçu. La **forme** change avec la classe: un petit vaisseau reçoit des salles d'une case, un gros des salles de 2 à 4 cases (plus de PV, mais plus de place).

| Objet | Cases | Classes | Mk I → Mk III |
|---|---|---|---|
| Micro-propulseur | 1 | drone | évasion 6 → 12, déplacement +1 → +2 |
| Moteur de chasse | 1 | chasseur | évasion 10 → 18, déplacement +2 → +4 |
| Propulseur de frégate | 2 | frégate | évasion 8 → 14, déplacement +2 → +3 |
| Tuyère de croiseur | 4 (L) | croiseur | évasion 5 → 9, déplacement +2 → +4 |
| Réacteur de manœuvre cargo | 4 (carré) | cargo | évasion 2 → 4, déplacement +2 → +3, 8 à 12 PV |
| Noyau compact | 1 | drone | énergie produite 2 → 4 |
| Réacteur de chasse | 1 | chasseur | énergie produite 3 → 5 |
| Réacteur de frégate | 2 | frégate | énergie produite 5 → 8 |
| Cœur de croiseur | 4 (carré) | croiseur | énergie produite 7 → 11, 6 à 10 PV |
| Centrale de cargo | 3 (ligne) | cargo | énergie produite 6 → 10, 8 à 12 PV |
| Module de pilotage | 1 | drone | évasion +0 → +4 |
| Cockpit | 1 | chasseur | évasion +0 → +5 |
| Passerelle de frégate | 2 | frégate | évasion +0 → +4 |
| Pont de commandement | 4 (T) | croiseur | évasion +0 → +2, 5 à 8 PV |
| Cabine de cargo | 2 | cargo | évasion +0 → +2, 5 à 8 PV |
| Micro-bouclier | 1 | drone | bouclier voisin 1 → 2 |
| Bouclier de chasse | 1 | chasseur | bouclier voisin 1 → 2 |
| Générateur de bouclier | 3 (L) | frégate | bouclier voisin 2 → 3, 1 à 2 d'énergie |
| Dôme de croiseur | 5 (croix) | croiseur | bouclier voisin 2 → 4, 2 à 3 d'énergie |
| Écran de cargo | 4 (carré) | cargo | bouclier voisin 1 → 3 |
| Laser léger | 1 | drone, chasseur, cargo | dégâts 2 → 4, portée 4 → 6 |
| Canon laser | 2 | frégate, croiseur | dégâts 3 → 5, portée 8 → 10 |
| Laser lourd | 4 (carré) | croiseur, cargo | dégâts 5 → 8, 2 à 3 d'énergie |
| Lance-missiles léger | 1 | drone, chasseur | dégâts 3 → 5, portée 8 → 10 |
| Lance-missiles | 2 | frégate, cargo | dégâts 5 → 7, portée 12 |
| Rack de missiles | 3 (L) | croiseur | dégâts 4 → 6, précision +5 → +15 |
| Lance-torpilles | 2 | frégate, cargo | dégâts 8 → 12, recharge 3 → 2 tours |
| Torpilleur lourd | 4 (carré) | croiseur | dégâts 10 → 15, portée 10 → 14 |

## Générateurs, ponts et boucliers

- **Générateurs** (rôle Réacteur): produisent l'**énergie** du vaisseau tant qu'ils sont en état « ok » et ne consomment rien. L'amélioration augmente l'énergie produite et les PV. Un réacteur détruit ou en panne coupe l'énergie, comme avant.
- **Ponts** (rôle Pont): le poste de **pilotage**; il faut toujours quelqu'un au pont pour piloter, déplacer le vaisseau ou esquiver (règle inchangée). Les ponts du catalogue ajoutent en plus un petit **bonus d'évasion** au vaisseau tant que le pont est en état: 0 au Mk I, puis +1 à +5 aux niveaux suivants selon la classe (champ « Bonus d'évasion » de la fiche).
- **Boucliers** (rôle Bouclier): consomment de l'énergie (1 à 3) et donnent un **bouclier** à chaque salle voisine par un côté (effet de voisinage, pas en diagonale; les effets se cumulent). Plus la forme a de côtés libres, plus elle protège de salles: la croix du croiseur couvre jusqu'à 8 cases voisines. L'amélioration augmente la valeur donnée (cases « Bouclier voisin » de la fiche, bloc Effet de voisinage).

Les règles de chaque type d'arme (laser, torpille, missile) restent celles du tutoriel précédent: un canon du catalogue n'est qu'une salle avec des chiffres déjà réglés.

## Monter une salle de niveau en fusionnant 3 salles

Règle des joueurs: **3 salles du même nom et du même niveau donnent 1 salle du niveau suivant** (3 Mk I → 1 Mk II, 3 Mk II → 1 Mk III). Pas de fusion au-delà du Mk III.

1. Dans la fiche du vaisseau, mode « Construire », la liste **« Salles à placer »** montre, sur chaque salle du catalogue, un bouton `fusion x/3` (ex. `2/3`). Il s'allume quand 3 salles identiques sont disponibles.
2. Clique-le (ou le bouton **« Fusionner ×3 »** de la fiche de la salle): la salle cliquée passe au niveau suivant avec les chiffres du catalogue, son nom devient Mk II ou III, et les deux autres salles sont supprimées.
3. **Seules les salles non posées comptent.** Une salle déjà dans la grille ne fusionne pas ni ne sert de matière: retire-la d'abord de la grille (croix de la salle), puis fusionne. Les salles viennent du même vaisseau (ou du même monde si la salle est un objet hors vaisseau).

## Améliorer une salle directement (MJ)

1. Dans la fiche du vaisseau, mode « Construire », clique l'engrenage de la salle pour ouvrir sa fiche.
2. Le bloc **Catalogue** montre le niveau (ex. 1/3) et, sous le bouton **« Améliorer au niveau suivant »**, les chiffres qui vont changer (ex. `Dégâts 3 → 4 · Précision 0 → 5`).
3. Clique le bouton: la salle prend les chiffres du niveau suivant et son nom passe à Mk II. Sa forme et sa place dans la grille ne changent pas. Ses PV actuels montent du gain de PV maximum.

Ce bouton **« Améliorer au niveau suivant »** reste réservé au **MJ** (récompense, correction); les joueurs montent de niveau par la fusion ci-dessus. Il n'y a **pas de coût en ressources** (le système n'a pas d'économie): c'est au MJ de décider quand une amélioration est accordée (récompense de mission, atelier, etc.). Une salle sur mesure (hors catalogue) n'a pas de bloc « Catalogue » et reste modifiable à la main.

## Le déplacement des moteurs

Un nouveau champ **« Déplacement (moteur, cases) »** de la fiche de salle donne les cases de déplacement ajoutées par ce moteur quand il est actif (en marche, alimenté). La valeur par défaut est 2, comme avant le catalogue, donc les anciens vaisseaux n'ont rien à changer. Un moteur en panne, en feu ou éteint ne compte plus. Les valeurs du catalogue sont dans `module/logic/catalog.mjs`; après un changement, `npm install` puis `npm run build:packs` régénère le compendium.


## Ennemis construits avec le catalogue

Six vaisseaux ennemis (drone d'essaim, chasseur éclaireur, cargo armé, chasseur d'assaut, frégate de bouclier, croiseur lourd torpilleur) sont faits uniquement d'objets du catalogue, de Mk I à Mk III. Le MJ les crée depuis le panneau de combat (Outils du MJ, groupe « Ennemis du catalogue ») ou depuis le compendium d'acteurs « Ennemis Prazan ». Leurs fiches (rôle, menace, conseils) sont dans `docs/ENNEMIS.md`.

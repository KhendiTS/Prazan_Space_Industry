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

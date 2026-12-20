# Tutoriel — Prazan Space Industry (Foundry VTT v14)

Ce guide décrit tout ce que le système fait aujourd'hui (phases 1 à 6), d'abord pour le MJ, puis pour un joueur. Les valeurs entre parenthèses sont les valeurs par défaut; presque toutes se changent sur les fiches.

## 1. Les notions de base

- **Personnage** (acteur « character ») : PV (10), compétence de **tir** (40), compétence d'**ingénierie** (40), **vitesse** dans le vaisseau (3 cases/tour).
- **Vaisseau** (acteur « ship ») : coque (20 PV), évasion (10), vitesse sur la carte (4 cases/tour), camp (joueurs ou ennemis), une **grille** (6×4) sur laquelle on place des salles. Il garde aussi son équipage et le bonus de l'ingénieur du tour.
- **Salle** (objet « room ») : PV (4), énergie consommée, énergie produite (réacteur), bonus d'évasion (moteur), arme (dégâts 3, précision 0, portée 6, recharge 0), **rôle** (arme, bouclier, moteur, réacteur, pont, atelier, hangar à drone, autre), **forme** libre et effet sur les salles voisines.
- **Jet de dés** : tout se résout au **d100, « roll-under »** : on gagne si le dé est **inférieur ou égal** au score. **1 à 10** = réussite critique (si le dé est aussi ≤ score), **90 à 100** = échec critique (toujours raté).
- **Tour par équipe** : tous les joueurs agissent dans l'ordre qu'ils veulent, puis le MJ clique « Fin de tour » et les ennemis ripostent.

## 2. Préparer une partie (MJ)

1. **Créer un monde** Foundry avec le système *Prazan Space Industry*.
2. **Créer les personnages** (onglet Acteurs → type personnage), régler les compétences et la vitesse, donner la propriété au joueur. Associer le personnage au joueur (profil utilisateur) pour qu'il soit choisi par défaut dans le panneau.
3. **Créer les vaisseaux**, deux façons :
   - **Prêts à l'emploi** : ouvrir le panneau de combat (bouton « Combat » sur la fiche d'un vaisseau), section « Vaisseaux prêts à l'emploi », choisir et cliquer « + ». Il y a : *Prazan I* (vaisseau de départ des joueurs), *Drone d'attaque*, *Chasseur pirate*, *Croiseur pirate*. Les acteurs créés sont modifiables ensuite.
   - **À la main** : créer un acteur « ship », puis créer ou glisser des objets « Salle » sur sa fiche.
4. **Créer une scène** avec une grille (ex. 100 px) puis, dans le panneau de combat, cliquer **« Placer les vaisseaux sur la carte »** : les vaisseaux des joueurs vont à gauche, les ennemis à droite. Un drone n'a de jeton que lorsqu'il est lancé.

## 3. Construire un vaisseau

### La fiche de vaisseau

- **Grille** : largeur et hauteur modifiables. On ne peut pas la réduire si une salle sort de la grille.
- **Placer une salle** : glisser une salle de la liste « Salles à placer » sur la grille, ou cliquer la salle puis une case. Si l'emplacement est invalide (bords, chevauchement), un message le dit; une salle posée au mauvais endroit est décalée vers la case valide la plus proche quand c'est possible.
- **Tourner** : l'icône de rotation (90° à chaque clic) sur une salle posée, ou sur la salle sélectionnée avant la pose.
- **Retirer** une salle : la croix. L'engrenage ouvre la fiche de la salle.
- **Allumer / éteindre** une salle : l'éclair. On ne peut allumer que ce que l'énergie permet.
- **Statut d'une salle** (par le MJ) : ok, panne ou feu.

### Formes de salles

Sur la fiche d'une salle, la zone **Forme** (6×6) se dessine en cliquant les cases : L, T, ligne, bloc… Les salles multi-cases se placent et tournent comme un ensemble.

### Créateur de coque

Bouton **« Créateur de coque »** sur la fiche du vaisseau : cliquer une case de la grille l'ajoute ou la retire de la coque, ce qui permet des vaisseaux non rectangulaires (excroissances, ailes…). Impossible de retirer une case occupée par une salle. Une coque vide = rectangle plein. « Terminer la coque » quitte le mode.

### Effets de voisinage

Une salle avec « effet sur les voisines » (ex. générateur de bouclier : +2 bouclier) l'applique à **toutes les salles qui la touchent par un côté** (pas en diagonale). Les effets se cumulent. Une salle source en **panne, en feu ou éteinte ne donne plus rien**. La fiche et le panneau affichent d'où vient chaque bonus.

### Énergie et évasion

- Les **réacteurs en état ok** produisent l'énergie. Les salles allumées en consomment. Quand l'énergie manque, on ne peut plus rien allumer.
- **Évasion totale** = évasion de base + moteurs actifs (+5 si l'ingénieur a donné le bonus d'évasion ce tour).
- Une salle est **active** si elle est en état ok et allumée (ou ne consomme rien).

## 4. Le combat

Ouvrir le panneau avec le bouton **« Combat »** de la fiche du vaisseau. À gauche : votre vaisseau; à droite : la cible choisie (liste déroulante, uniquement les vaisseaux de l'autre camp encore en jeu).

### Tirer

1. **Choisir le personnage** en haut du panneau (son tir et son ingénierie sont affichés).
2. Cliquer une **salle de la cible** sur son plan : c'est la cible du tir. Le plan montre les PV, les boucliers reçus et l'état de chaque salle.
3. Cliquer **Tirer** sur une arme prête.
   - **Score** = compétence de tir du personnage + précision de l'arme − évasion de la cible.
   - Dégâts : réussite = dégâts de l'arme, **critique = ×2**, raté / échec critique = 0.
   - Les **boucliers** de la salle visée absorbent d'abord; puis la salle perd des PV. Une salle à 0 PV tombe en **panne**; l'excédent va à la **coque**. Coque à 0 = vaisseau détruit.
   - Une arme avec **recharge** n reste inutilisable pendant n tours après son tir (0 = elle tire à chaque tour).
   - **Portée** : l'arme ne tire que si la cible est à portée en cases (distance en carré, la diagonale compte 1). Sans jetons sur la carte, la portée n'est pas appliquée.

### Pannes et incendies

- Un tir touché a **10 %** de mettre le feu à la salle (**40 %** en critique).
- En fin de tour, une salle **en feu perd 1 PV** (à 0 : panne) et chaque salle voisine en état ok a **30 %** de s'enflammer.

### L'ingénieur (2 actions par tour)

Section « Ingénieur » du panneau (compétence d'ingénierie du personnage choisi) :
- **Réparer** une salle : jet sous l'ingénierie; réussite = +3 PV (+6 en critique) et sort de la panne.
- **Éteindre** un feu : une réussite l'éteint.
- **Bonus de visée** : le prochain tir a **−10 au jet** (donc meilleur, car le dé doit être bas).
- **Bonus d'évasion** : +5 jusqu'à la fin du tour.
Les actions se remettent à 2 au changement de tour.

### Drones

Un drone est un petit vaisseau **indépendant**, lié à un porteur.
- Il faut un **hangar à drone actif** sur un porteur intact.
- Section « Drones » du panneau : **Lancer / Rappeler**; la manette **pilote** le drone (le panneau passe sur lui). Il a son propre jeton, ses armes et sa coque, et peut être ciblé tant qu'il est déployé. Il se pilote à distance, sans poste.

### Carte et déplacement

- Les jetons de vaisseaux sont liés à leur acteur et affichent leur nom.
- **Budget de déplacement** par tour = vitesse du vaisseau (4) + **2 cases par moteur actif**. Un joueur qui dépasse son budget est bloqué (avertissement); le MJ n'a pas de limite. Le budget est remis à zéro en fin de tour.
- **Un vaisseau ne bouge que si quelqu'un est au pont** (si le vaisseau en possède un).

### Fin de tour (MJ)

Bouton **« Fin de tour »** : les incendies brûlent et se propagent, les recharges baissent, les actions d'ingénieur, bonus et déplacements sont remis à zéro, le compteur de tour augmente, puis chaque vaisseau ennemi tire avec ses armes prêtes sur une salle au hasard d'un vaisseau joueur.

## 5. L'équipage et l'abordage (phase 6)

### Se placer et se déplacer

Dans le panneau, la section **Équipage** montre la grille de votre vaisseau avec les jetons (bleu = équipage, rouge = abordeur). Le personnage choisi **embarque en cliquant une case** (placement libre), puis se déplace en cliquant une autre case : **4 directions, une seule personne par case, uniquement sur la coque**, dans la limite de sa vitesse (3 cases/tour, remis à zéro en fin de tour). Cliquer un jeton bleu choisit ce personnage.

### Postes obligatoires

| Action | Condition |
| --- | --- |
| Tirer avec une arme | le tireur est **dans la salle de l'arme** |
| Déplacer le vaisseau sur la carte | quelqu'un du vaisseau est **au pont** |
| Réparer / éteindre | l'ingénieur est **dans la salle ou juste à côté** (sans diagonale) |
| Bonus de l'ingénieur | l'ingénieur est à bord |
| Piloter un drone | aucune condition (pilotage à distance) |

L'ennemi automatique n'a pas de postes à respecter. Quand une action est refusée, le joueur reçoit l'avertissement.

### Abordage

- **Aborder la cible** : le personnage passe sur le vaisseau ciblé si les deux vaisseaux sont à **1 case ou moins** sur la carte. Il arrive sur la première case libre du bord de la coque, et son déplacement du tour est épuisé.
- **MJ : « Envoyer un abordeur »** (depuis un vaisseau ennemi vers une cible) crée un abordeur PNJ rouge.
- En fin de tour, **chaque abordeur inflige 2 dégâts à la salle où il se trouve** (0 PV = panne), et un abordeur PNJ **avance de 3 cases** vers la salle encore debout la plus proche.
- **Repousser** : cliquer un abordeur rouge avec un défenseur à **1 case ou moins** (diagonale comprise) : jet d100 sous la compétence de tir; réussite = l'abordeur est éjecté. Une tentative par personnage et par tour.

## 6. Déroulé type d'une manche

1. Le MJ place les vaisseaux et ouvre le panneau pour tout le monde.
2. Chaque joueur embarque son personnage à son poste (artilleur dans sa tourelle, pilote au pont, ingénieur près des salles à soigner).
3. Le pilote déplace le jeton; les artilleurs choisissent une salle ennemie et tirent; l'ingénieur répare, éteint ou donne un bonus (−10 sur le prochain tir : à utiliser **avant** de tirer); le pilote de drone lance ou pilote le drone.
4. Le MJ clique « Fin de tour ». Les ennemis ripostent; on regarde les incendies, les pannes et les abordeurs.

## 7. Limites connues

- **Pas de mêlée complète** : les abordeurs sabotent et peuvent être repoussés, mais ils n'attaquent pas les personnages et n'ont pas de PV; les PV du personnage ne servent pas encore.
- Les **jetons d'équipage** vivent dans le panneau (grille du vaisseau), pas sur la scène Foundry.
- Un joueur peut en théorie demander l'embarquement de **son** personnage sur n'importe quel vaisseau; c'est au MJ de surveiller.
- Pas de **portes, couloirs fermés ou gravité** : tout le pont est praticable.
- L'IA ennemie est **simple** : tir au hasard sur les vaisseaux joueurs, aucun déplacement de vaisseau, abordeurs qui avancent seuls.
- Aucun **butin, expérience, progression** ni gestion de ressources (carburant, argent, réparations hors combat).
- Les tests automatiques couvrent la logique pure (69 tests); l'interface Foundry est vérifiée à la main avec un MJ et un joueur.
- Textes et interface en **français et anglais**.

## 8. Suites possibles

1. **Corps à corps** : PV des personnages, attaque des abordeurs sur l'équipage, armes de poing, blessures.
2. **IA ennemie** : déplacements, choix de cibles (viser les armes ou les réacteurs), abordages automatiques.
3. **Jetons d'équipage sur la scène** avec le plan du vaisseau, et portes / cloisons.
4. **Campagne** : atelier hors combat, argent, achat et amélioration de salles, bibliothèque de salles et de vaisseaux.
5. **Confort de jeu** : macros, hotbar, sons et effets d'explosion, journal de combat plus détaillé.
6. **Équilibrage** : une session de test complète avec vos joueurs pour ajuster dégâts, portées, chances de feu et vitesses.

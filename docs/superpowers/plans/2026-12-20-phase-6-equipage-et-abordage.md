# Phase 6 — Équipage en jetons dans le vaisseau et abordage

Décisions par défaut (modifiables par Joris) :

- Chaque vaisseau a une liste `crew` : les personnages (ou abordeurs PNJ) présents dans sa grille, avec une case (x, y), les cases déjà parcourues ce tour et leur vaisseau d'origine (`home`).
- Déplacement : 4 directions, uniquement sur les cases de la coque, une seule personne par case, limité par la vitesse du personnage (`speed`, 3 cases/tour par défaut). Remis à zéro en fin de tour.
- Postes obligatoires : tir = le tireur est dans la salle de l'arme ; déplacer le vaisseau sur la carte = quelqu'un au Pont (si le vaisseau en a un) ; réparer/éteindre = ingénieur dans la salle ou juste à côté (distance 1, sans diagonale) ; boosts = ingénieur à bord. Un drone se pilote à distance : pas de poste.
- Abordage : un membre d'équipage dont le vaisseau est à ≤ 1 case d'un autre vaisseau peut passer à bord ; il arrive sur la première case libre du bord de la coque et a ensuite utilisé tout son déplacement. Le MJ peut envoyer un abordeur PNJ.
- Les abordeurs sabotent : en fin de tour chaque abordeur inflige 2 dégâts à la salle où il se trouve. Un défenseur à ≤ 1 case (diagonale comprise) peut le repousser : jet d100 sous la compétence de tir, réussite = l'abordeur est éjecté (consomme l'action de tir ? non : une action par tour et par personnage, voir `acted`).
- Les abordeurs ennemis avancent vers la salle la plus proche en fin de tour (3 cases).

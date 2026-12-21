# Prazan Space Industry: tutoriel illustré

Combat spatial pour Foundry VTT v14, inspiré de *Faster Than Light*. Ce tutoriel explique pas à pas comment **jouer** (partie 1) et comment **préparer la partie** en tant que MJ (partie 2). Les images sont annotées: les **numéros orange** renvoient aux explications sous chaque image.

> **À propos des captures.** Elles viennent de la vraie interface du système, lancé dans Foundry VTT 14.371, avec un monde de démonstration (vaisseau *Prazan I* et son équipage Aria, Bram, Cléo, Dax et Eli; ennemi *Croiseur pirate*) et deux comptes connectés en même temps, un MJ et un joueur. Les dés des captures ont été truqués pour montrer un résultat précis (un tir qui touche, une torpille esquivée…), donc ne tirez pas de conclusion sur les probabilités. Foundry n'a pas de traduction française de son propre menu dans le monde de démo: les boutons du cœur de Foundry (« Create Actor »…) restent en anglais sur les captures, mais tout ce que fait ce système est en français.

**Sommaire**

- [Partie 1: pour les joueurs](#partie-1-pour-les-joueurs)
  1. [Ce que tu vois à l'écran](#1-ce-que-tu-vois-à-lécran)
  2. [Le panneau de combat](#2-le-panneau-de-combat)
  3. [Tirer](#3-tirer)
  4. [Laser: plus d'énergie, plus de dégâts](#4-laser-plus-dénergie-plus-de-dégâts)
  5. [Déplacer le vaisseau](#5-déplacer-le-vaisseau)
  6. [Bouger l'équipage: la carte du vaisseau](#6-bouger-léquipage-la-carte-du-vaisseau)
  7. [Esquiver une torpille](#7-esquiver-une-torpille)
  8. [L'ingénieur: réparer, éteindre, bonus](#8-lingénieur-réparer-éteindre-bonus)
  9. [Le drone](#9-le-drone)
  10. [Abordage](#10-abordage)
  11. [Les trois types d'armes](#11-les-trois-types-darmes)
  12. [Aide-mémoire du joueur](#12-aide-mémoire-du-joueur)
- [Partie 2: pour le MJ](#partie-2-pour-le-mj)
  1. [Créer un vaisseau](#1-créer-un-vaisseau)
  2. [Construire: grille, salles, coque](#2-construire-grille-salles-coque)
  3. [Régler une salle](#3-régler-une-salle)
  4. [Vaisseaux prêts à l'emploi et scène](#4-vaisseaux-prêts-à-lemploi-et-scène)
  5. [Mener le combat: fin du tour](#5-mener-le-combat-fin-du-tour)
  6. [Aide-mémoire du MJ](#6-aide-mémoire-du-mj)

---

# Partie 1: pour les joueurs

## 1. Ce que tu vois à l'écran

### La scène

![La scène de combat: les jetons des deux vaisseaux](images/01-scene-joueur.png)

1. **Ton vaisseau** (*Prazan I*). Son jeton est entouré quand il t'appartient.
2. **Le vaisseau ennemi**. La distance en cases entre les deux jetons compte: chaque arme a une **portée** et ne peut tirer qu'à l'intérieur.
3. **Le chat**: tous les résultats de tir, de réparation ou d'abordage y apparaissent (et en bulle en haut à droite).

Chaque vaisseau est un jeton sur la carte. Une case de la carte égale une case de déplacement.

### La fiche du vaisseau

Double-clique sur ton jeton (ou ouvre l'acteur dans l'onglet *Actors*) pour ouvrir la fiche.

![La fiche d'un vaisseau](images/02-fiche-vaisseau.png)

1. **Coque, énergie, évasion.** La coque est la vie du vaisseau (à 0, il est détruit). L'énergie se lit « utilisée / disponible » (ici 6 / 8). L'évasion rend le vaisseau plus difficile à toucher.
2. **Combat**: ouvre le panneau de combat (section suivante).
3. **Carte du vaisseau**: l'intérieur, avec l'équipage (section 6).
4. **La grille des salles.** Chaque case colorée est une salle avec ses PV (ex. « 4/4 »). Une pastille verte « Bouclier +2 » signifie qu'une salle voisine (par un côté, pas en diagonale) lui donne un bonus. Les armes affichent leurs dégâts et leur état (« Prête » ou le nombre de tours de recharge).
5. **L'éclair ⚡** allume ou éteint une salle. Une salle éteinte ne sert à rien mais ne consomme plus d'énergie. Tu ne peux allumer une salle que s'il reste de l'énergie disponible.

Une salle à 0 PV tombe **en panne**, et elle peut **prendre feu** après un tir (l'ingénieur s'en occupe, section 8). Une salle en panne ou en feu n'est plus active et ne donne plus son bonus aux voisines.

## 2. Le panneau de combat

C'est ton poste de pilotage: il sert à tirer, à régler les lasers, à lancer les drones et à passer l'ingénieur à l'action. Ouvre-le avec le bouton **Combat** de la fiche.

![Le panneau de combat](images/03-panneau-combat.png)

1. **Personnage.** Choisis qui agit (tireur, ingénieur…). Les compétences s'affichent à droite (« Tir: 60 · Ingénierie: 25 »). Tu ne vois que les personnages qui t'appartiennent.
2. **Ton vaisseau**: coque, énergie, évasion, puis **Déplacement** (cases déjà faites / cases possibles ce tour) et **Distance** jusqu'à la cible.
3. **Armes.** Une ligne par arme: nom, type (pastille bleue, orange ou jaune, section 11), dégâts, portée, état et bouton **Tirer**.
4. **Cible.** La liste des vaisseaux ennemis visibles.
5. **Le plan de la cible**, en lecture seule: clique une salle pour la viser.
6. **Ingénieur** (section repliable): réparer, éteindre, bonus.

Le numéro du **tour** est en haut à gauche. Le MJ le fait avancer (section 5 de la partie 2).

## 3. Tirer

Pour tirer, il faut trois choses: **une arme prête**, **un tireur à son poste** et **une cible à portée**.

1. Choisis comme **Personnage** celui qui tire. **Il doit se trouver dans la salle de l'arme** (voir section 6 pour le placer). Sinon tu reçois l'avertissement « Le tireur doit être dans la salle de l'arme ».
2. Choisis la **cible**, puis **clique la salle** à viser sur son plan. Le texte sous le plan rappelle ce que fait cette salle (ici, le générateur de bouclier donne du bouclier aux voisines).
3. Clique **Tirer** sur la ligne de l'arme.

![Viser une salle et tirer](images/04-viser-et-tirer.png)

1. Le tireur (ici Bram, dans la salle du lance-missiles).
2. La salle visée apparaît en surbrillance orange.
3. Le bouton **Tirer** de l'arme choisie.
4. Le rappel de la visée: salle ciblée et effet qu'elle donne aux voisines.

Voici le résultat:

![Résultat d'un tir dans le chat](images/05-resultat-du-tir.png)

1. **Le message de chat** donne le jet (d100 contre un score), le résultat, les dégâts, le bouclier qui a absorbé et la perte de PV de la salle. Ici le générateur de bouclier est détruit: « En panne », et la coque de l'ennemi perd 1 PV.
2. **La salle touchée** montre ses nouveaux PV et son état.
3. **L'arme** est en recharge (⏳ 2): elle sera prête dans 2 tours.

### Comment le tir est calculé

- **Score** = compétence de **Tir** du tireur + précision de l'arme − évasion de la cible. On lance un d100: **jet ≤ score = touché**. Dans l'exemple, 70 − 9 = 61 et le jet est 30, donc touché.
- Un jet de **1 à 10** (et ≤ score) est une **réussite critique**: dégâts doublés. Un jet de **90 à 100** est un **échec critique**, toujours raté.
- Les **dégâts** vont d'abord dans le **bouclier** de la salle (le bonus « Bouclier +N » de ses voisines), le reste en **PV de la salle**. À 0 PV, la salle tombe en **panne** et l'excédent va à la **coque**.
- Un tir touché peut mettre **le feu** (10 % si touché, 40 % si critique).
- Une arme a un **temps de recharge**: tant qu'il reste ⏳, elle ne tire pas. Hors de portée, le bouton est grisé (« Hors de portée »).
- Le **laser** fait exception: il ne lance pas de dé (section suivante).

## 4. Laser: plus d'énergie, plus de dégâts

Le laser **touche toujours** et se recharge tout de suite. En contrepartie, ses dégâts de base sont faibles. Tu peux lui **allouer de l'énergie** pour cogner plus fort.

![Régler l'énergie d'un laser](images/06-laser-energie.png)

1. Les boutons **−** et **+** de la ligne du laser: chaque clic sur **+** ajoute 1 énergie (**+1 dégât**, maximum +3). Ici le laser est à ⚡ +2 et passe de 3 à **5 dégâts**.
2. L'**énergie du vaisseau** monte en conséquence (8 / 8): chaque point alloué est pris sur le réacteur. Quand il n'y a plus d'énergie libre, le **+** est grisé.
3. L'énergie allouée **reste d'un tour à l'autre**. Éteindre le laser, ou le voir tomber en panne, la libère.

Le tir au laser ne demande ni jet ni bonus de visée: le chat indique « touche toujours: 5 dégâts (énergie +2) ».

## 5. Déplacer le vaisseau

Déplace le **jeton du vaisseau** sur la carte, comme n'importe quel jeton Foundry (glisser-déposer). Quelques règles:

- **Il faut quelqu'un au pont** (la salle « Pont »). Sans pilote, le jeton refuse de bouger (« Il faut quelqu'un au pont pour piloter le vaisseau »).
- Chaque vaisseau a un **budget de déplacement par tour**: sa vitesse de base + **2 cases par moteur actif**. Ici 4 + 2 = 6 cases. La diagonale compte pour 1.
- Le budget est remis à zéro à chaque fin de tour. Un mouvement qui dépasse le budget est refusé.

![Après un déplacement de 2 cases](images/07-deplacer-vaisseau.png)

1. Le jeton a avancé de 2 cases.
2. Le panneau de combat affiche **Déplacement 2 / 6** et la nouvelle **Distance** (4 cases): c'est ce qui décide si une arme est à portée.

Se rapprocher met plus d'armes à portée (et rend l'abordage possible), s'éloigner protège. Garde aussi un point de mouvement pour l'esquive (section 7).

## 6. Bouger l'équipage: la carte du vaisseau

Chaque personnage est un **jeton dans la grille du vaisseau**. Sa position décide de ce qu'il peut faire:

- un **tireur** doit être **dans la salle de l'arme**;
- un **pilote** doit être **au pont**;
- l'**ingénieur** doit être **dans la salle à réparer ou juste à côté** (par un côté).

Ouvre la **Carte du vaisseau** (bouton de la fiche ou du panneau de combat).

![La carte du vaisseau](images/08-carte-vaisseau.png)

1. **Pilote**: qui est au pont. S'il est écrit « Aucun pilote au pont », le vaisseau ne peut ni bouger ni esquiver.
2. **Un jeton d'équipage** (portrait, barre de PV, nom). Clique-le pour le sélectionner (anneau doré): la bannière en haut indique ses cases de déplacement restantes (ex. « Cléo: 0/3 »).
3. **L'icône de poste** du jeton montre ce qu'il fait dans la salle (viseur = arme, éclair = réacteur, tour = pont…).
4. **Les cases vertes** sont celles où le personnage sélectionné peut aller ce tour.

Pour déplacer un personnage, **clique son jeton puis une case verte**, ou **glisse-le** sur la case. Chaque personnage a une vitesse en cases par tour (3 par défaut, réglable sur sa fiche). Un seul personnage par case, on ne traverse pas les autres, et on se déplace par les côtés (pas en diagonale).

Un personnage qui n'est pas encore à bord apparaît dans la liste du bas: glisse-le sur une case du vaisseau pour l'embarquer. Un personnage ne peut être que dans un seul vaisseau à la fois.

## 7. Esquiver une torpille

Quand un ennemi tire une **torpille** sur ton vaisseau, une fenêtre s'ouvre **chez le propriétaire du vaisseau** (ou chez le MJ si aucun joueur ne le possède).

![La fenêtre d'esquive](images/09-esquive.png)

1. Le rappel: qui tire, quelle arme, sur quel vaisseau, et le bonus d'esquive (+20 d'évasion contre ce tir).
2. **Esquiver (−1 mouvement)**: le vaisseau dépense 1 point de mouvement du tour et son évasion monte de 20 pour ce tir.
3. **Encaisser**: rien ne change.

Tu as **30 secondes** pour répondre; sans réponse, la torpille est encaissée. On ne peut esquiver que s'il y a **un pilote au pont** et **au moins 1 point de mouvement** restant ce tour.

![Résultat d'une esquive réussie](images/09b-esquive-resultat.png)

1. Le chat raconte la manœuvre puis le tir: « Prazan I manœuvre pour esquiver » et le jet (ici 30 contre un score de 2): **Raté**. Sans esquive, ce même jet aurait touché.
2. Le déplacement du vaisseau est amputé de 1 point.

## 8. L'ingénieur: réparer, éteindre, bonus

L'ingénieur a **2 actions par tour**. Il agit depuis la section **Ingénieur** du panneau de combat; choisis d'abord le bon **Personnage** (celui qui a la compétence d'**Ingénierie**) et assure-toi qu'il est **à bord, dans la salle visée ou à côté** (carte du vaisseau).

![La section Ingénieur du panneau de combat](images/10-ingenieur.png)

1. **Ingénieur (Actions 2/2)**: actions restantes ce tour. Le triangle ⚠ prévient qu'il y a quelque chose à soigner.
2. **Bonus de tir (−10)**: le **prochain tir** de ce vaisseau se fait avec un jet à −10 (un jet plus bas réussit plus souvent). Valable pour un tir à jet de dé.
3. **Bonus d'évasion (+5)**: évasion du vaisseau +5 jusqu'à la fin du tour.
4. **La clé 🔧** (**Réparer**): sur une salle endommagée ou en panne. Jet d100 sous l'**Ingénierie** de l'ingénieur: une réussite rend **3 PV** (6 en critique) et sort la salle de la panne.
5. **L'extincteur** (**Éteindre**): sur une salle en feu. Une réussite éteint le feu.

Un feu qui continue brûle **1 PV de la salle à chaque fin de tour** (à 0 PV elle tombe en panne) et peut gagner une salle voisine (30 % de chance). Éteindre vite coûte moins cher que réparer plus tard.

## 9. Le drone

Un drone est un **petit vaisseau à part** rangé dans le **hangar à drone** du vaisseau porteur. Il se lance, tire comme un vaisseau, et se rappelle.

![Les drones dans le panneau de combat](images/11-drone-hangar.png)

1. La section **Drones**: liste des drones rattachés à ce vaisseau (nom, coque, « Au hangar » ou « Déployé »).
2. **Lancer** / **Rappeler**: demande un **hangar actif** sur un vaisseau intact. Si le hangar est en panne, impossible de lancer ni de rappeler.
3. **La manette 🎮** **pilote** le drone: le panneau passe sur le drone.

![Piloter le drone](images/12-piloter-drone.png)

1. Le panneau porte désormais le nom du drone: tu vois ses propres coque, énergie, évasion et déplacement.
2. Ses armes: ici un petit laser (2 dégâts, portée 4), réglable comme les autres. Choisis une cible, une salle et tire.

Un drone **déployé** apparaît sur la carte à côté de son porteur et **peut être visé** par les ennemis; au hangar, il est à l'abri. Pour revenir à ton vaisseau, rouvre le panneau depuis la fiche du vaisseau.

## 10. Abordage

Quand les deux vaisseaux sont à **1 case ou moins** (diagonale comprise), tu peux envoyer un personnage dans le vaisseau ennemi.

![Le bouton Aborder la cible](images/13-aborder.png)

1. **Aborder la cible**: le personnage choisi (liste « Personnage ») quitte son vaisseau pour le vaisseau cible. Il y entre par la première case libre du bord de la coque.
2. La **Distance** doit valoir 1 (ici elle est à 1). Au-delà: « Les vaisseaux doivent être à 1 case ou moins pour l'abordage ».

![Une personne a abordé le vaisseau ennemi](images/13b-abordage-fait.png)

1. Le personnage (la pastille **D**, pour Dax) apparaît sur le plan du vaisseau ennemi.
2. Le chat annonce le passage: « Dax passe de Prazan I à Croiseur pirate ».

**Que fait un abordeur?** À chaque **fin de tour**, il **sabote** la salle où il se trouve: **−2 PV** (à 0 PV, la salle tombe en panne). Un abordeur peut aussi être **repoussé**.

### Repousser un abordeur

Quand un ennemi aborde ton vaisseau, il est affiché en **rouge** sur la carte du vaisseau.

![Un abordeur ennemi sur la carte du vaisseau](images/14-abordeur-sur-le-vaisseau.png)

1. L'**abordeur**: anneau rouge et crâne.
2. Ton **défenseur** (sélectionné): il doit se tenir **sur une case voisine** de l'abordeur.

**Clique l'abordeur rouge** avec un défenseur sélectionné: d100 sous sa compétence de **Tir**. Réussi, l'abordeur est **repoussé** (il disparaît); raté, il reste. Un défenseur ne peut le tenter **qu'une fois par tour**.

![Abordeur repoussé](images/15-abordeur-repousse.png)

1. Le chat donne le jet et son résultat: « Bram → Abordeur: d100 = 20 / 70, **Touché** » puis « Abordeur est repoussé ».

## 11. Les trois types d'armes

Chaque salle d'arme a un **type** qui décide comment le tir touche, comment il traverse les boucliers et ce qu'il détruit. Le type s'affiche sur chaque ligne d'arme du panneau de combat (pastille bleue = laser, orange = torpille, jaune = missile). Passe la souris dessus pour le rappel des règles.

| | Laser | Torpille | Missile |
|---|---|---|---|
| Touche | **toujours** (100 %), pas de jet | selon le jet de l'artificier | selon le jet de l'artificier |
| Bouclier | **arrêté normalement**: le bouclier de la salle absorbe en entier | arrêté normalement | **la moitié du bouclier est ignorée** (arrondi au supérieur pour le bouclier restant) |
| Dégâts | base + **1 par point d'énergie alloué** (max +3) | lourds (8 pour la torpille de départ) | moyens (5) |
| Zone | une salle | **la salle visée + ses voisines** (moitié des dégâts, arrondie au supérieur) | une salle |
| Réaction de la cible | aucune | **esquive possible**: 1 point de mouvement du vaisseau, évasion +20 contre ce tir | aucune |
| Recharge | 0 (tire à chaque tour) | 3 tours | 1 tour |

### Laser: tir rapide, dégâts selon l'énergie

Voir la [section 4](#4-laser-plus-dénergie-plus-de-dégâts). Un laser n'utilise pas la compétence de tir ni le bonus de visée de l'ingénieur, puisqu'il ne lance pas de dé. Un laser ne fait pas de critique.

### Torpille: dégâts de zone et esquive

1. Choisis la salle visée du vaisseau cible et clique **Tirer**.
2. Si la cible a un pilote au pont et au moins 1 point de mouvement restant, **une fenêtre « Torpille en approche ! » s'ouvre chez son propriétaire** (section 7). Sans réponse en 30 secondes, la torpille est encaissée.
3. Le jet de l'artificier est ensuite fait comme pour une arme classique (compétence + précision − évasion, critique = dégâts doublés).
4. Touchée, la torpille inflige ses dégâts à la salle visée, puis **la moitié (arrondie au supérieur)** à chaque salle qui la touche par un côté (pas en diagonale). Chaque salle touchée applique son propre bouclier.

### Missile: il passe une partie du bouclier

Même jet que la torpille (pas d'esquive), une seule salle touchée, mais **la moitié du bouclier de la salle est ignorée**. Exemple: bouclier 4, missile de 5 dégâts: seuls 2 points sont absorbés, la salle perd 3 PV (un laser de 5 dégâts n'en ferait perdre qu'1).

## 12. Aide-mémoire du joueur

| Je veux… | Je fais… |
|---|---|
| Tirer | Panneau **Combat** → bon **Personnage** (dans la salle de l'arme) → cible → clic sur la salle → **Tirer** |
| Frapper plus fort au laser | **+** sur la ligne du laser (max +3, coûte de l'énergie) |
| Avancer | Glisser le **jeton du vaisseau** (pilote au pont, budget = vitesse + 2 par moteur) |
| Placer un tireur / pilote / ingénieur | **Carte du vaisseau**: jeton → case verte |
| Esquiver une torpille | Cliquer **Esquiver** dans la fenêtre (1 mouvement + pilote au pont) |
| Réparer / éteindre | **Ingénieur** → 🔧 ou extincteur (2 actions par tour, ingénieur à côté de la salle) |
| Éteindre une salle pour économiser de l'énergie | ⚡ sur la salle (fiche du vaisseau) |
| Lancer un drone | **Drones** → **Lancer**, puis 🎮 pour le piloter |
| Aborder | Vaisseaux à 1 case → **Aborder la cible** |
| Repousser un abordeur | Carte du vaisseau → défenseur voisin → clic sur l'abordeur rouge |

---

# Partie 2: pour le MJ

Le MJ voit les mêmes fenêtres que les joueurs, plus des **outils de construction** et le bouton **Fin du tour**. Un joueur ne peut agir qu'avec un vaisseau et des personnages qu'il possède; le MJ peut tout faire. Pour que les tirs des joueurs soient résolus, **le MJ doit être connecté**.

> Pour un combat rapide, passe directement à la [section 4](#4-vaisseaux-prêts-à-lemploi-et-scène): trois vaisseaux sont déjà construits.

## 1. Créer un vaisseau

Dans l'onglet **Actors** (acteurs) de Foundry, clique **Create Actor** et choisis le type **Vaisseau** (les personnages jouables sont de type **Personnage**).

![Créer un acteur de type Vaisseau](images/g1-creer-vaisseau.png)

1. **Name**: le nom du vaisseau.
2. **Type**: choisis **Vaisseau**.
3. **Create Actor**: la fiche s'ouvre avec une grille vide de 6 × 4, 20 de coque et 10 d'évasion.

Un vaisseau est un acteur **lié à son jeton**: on peut le glisser sur la scène, ou utiliser le bouton « Placer les vaisseaux sur la carte » (section 4).

## 2. Construire: grille, salles, coque

Les salles sont des **objets** (type **Salle**) que tu crées dans le vaisseau. Le MJ voit sur la fiche un bouton **Construction** qui ouvre les outils de construction.

![Les outils de construction](images/g2-construction.png)

1. **Construction / Terminer la construction**: affiche ou masque les outils. Les joueurs ne voient jamais ces outils.
2. **Grille**: largeur × hauteur en cases. Impossible de la réduire sous une salle déjà posée. Règle aussi la **coque** (PV et PV max) en haut.
3. **Créateur de coque**: dessiner une coque qui n'est pas un rectangle (ailes, excroissances).
4. **Camp** (Joueurs ou Ennemi, l'ennemi riposte tout seul en fin de tour), **Vitesse** de base, et la case **Drone** (un drone choisit son **Porteur** et s'il est **Déployé**).
5. **Salles à placer**: la liste des salles pas encore sur la grille (avec le nombre de cases de leur forme). La corbeille 🗑 **supprime définitivement** la salle après confirmation.

### Poser des salles

Deux façons: **glisser** une salle de la liste sur la grille, ou **cliquer la salle puis la case**. Une salle en L ou en T se tourne avant la pose: sélectionne-la puis clique l'icône ↻ (90° par clic).

![Sélection d'une salle en L, rotation de 90°](images/g3-poser-une-salle.png)

1. La salle choisie est surlignée dans la liste.
2. **↻ 90°**: tourne la salle avant de la poser. Clique ensuite une case de la grille.

Une salle ne peut pas déborder de la grille, ni se poser sur une autre salle ou sur une case retirée de la coque.

![Salles posées et leurs boutons](images/g4-salles-posees.png)

1. **Menu d'état** (MJ seulement): OK, En panne, En feu. Pratique pour simuler des dégâts ou réparer d'un clic.
2. **⚡** allume ou éteint la salle (comme pour les joueurs).
3. **↻** tourne la salle posée.
4. **⚙** ouvre la fiche de la salle (section 3).
5. **✕** retire la salle de la grille (elle revient dans « Salles à placer »).

Un **réacteur** produit l'énergie; sans lui, rien ne s'allume. Une salle avec un effet de voisinage (le générateur de bouclier par exemple) l'applique à ses voisines par les côtés.

### Dessiner la coque

![Le créateur de coque](images/g5-createur-coque.png)

1. **Créateur de coque / Terminer la coque**: active le mode. **Clique une case** pour l'ajouter à la coque ou l'en retirer.
2. Les cases retirées (ici les coins et le haut) ne peuvent pas recevoir de salle ni de jeton d'équipage: elles forment le contour du vaisseau.
3. L'aide rappelle la règle. Si une case est occupée par une salle, retire d'abord la salle.

Clique **Terminer la coque** pour quitter le mode: les cases retirées disparaissent et la silhouette du vaisseau apparaît.

![La coque terminée](images/g5b-coque-terminee.png)

1. La grille ne montre plus que les cases de la coque: ici un vaisseau au contour arrondi, avec le pont qui dépasse à l'avant.

## 3. Régler une salle

Ouvre la fiche d'une salle avec **⚙**, ou depuis l'onglet **Items**.

![La fiche d'une salle](images/g6-fiche-de-salle.png)

1. **Forme**: clique les cases pour dessiner la salle (une case, un L, un T, une ligne…).
2. **PV de la salle**: sa solidité. À 0, elle tombe en panne.
3. **Énergie consommée / produite**, **Bonus d'évasion**: un réacteur produit de l'énergie; les autres salles en consomment. L'évasion s'ajoute à celle du vaisseau tant que la salle est active.
4. **Arme** (pour une salle d'arme): **Type** (laser, torpille, missile), **Dégâts**, **Précision**, **Portée** en cases, **Recharge** en tours. Un type non reconnu se comporte comme un laser.
5. **Rôle**: arme, bouclier, moteur, réacteur, pont, atelier, hangar à drone, autre. Le rôle décide du poste de l'équipage (le pont sert à piloter) et du comportement (un moteur actif ajoute 2 cases de déplacement, un hangar actif permet de lancer un drone).
6. **Effet de voisinage**: la salle donne une statistique (Bouclier, Évasion ou Réparation) à ses voisines, tant qu'elle est active. Coche **Actif**, choisis la statistique et la valeur.

## 4. Vaisseaux prêts à l'emploi et scène

Pas besoin de tout construire: le panneau de combat sait créer des vaisseaux complets.

![Les outils du MJ dans le panneau de combat](images/g7-outils-mj.png)

1. **Fin du tour** (section 5).
2. **Outils du MJ** (section repliable, visible seulement par le MJ).
3. **Placer les vaisseaux sur la carte**: pose sur la scène active les vaisseaux qui n'ont pas de jeton (joueurs à gauche, ennemis à droite). Il faut une **scène active**.
4. **Vaisseaux prêts à l'emploi**: *Prazan I* (vaisseau de départ des joueurs), *Drone d'attaque*, *Chasseur pirate* et *Croiseur pirate*.
5. **+** crée le vaisseau choisi, avec toutes ses salles déjà posées. Un drone créé ainsi est rattaché au vaisseau dont le panneau est ouvert.

*Prazan I* a un canon laser, un lance-torpilles et un lance-missiles (réacteur à 8 d'énergie pour pouvoir alimenter le laser); le croiseur pirate a un lance-missiles, un laser et un torpilleur; le chasseur et le drone ont un laser. Tu peux modifier chacun d'eux comme un vaisseau normal.

### Préparer la scène

1. **Crée une scène** pour l'espace (une image de fond spatiale, une grille carrée: la case de la carte est l'unité de portée et de déplacement), puis **active-la**.
2. Crée ou prépare les **vaisseaux** (section 1 à 4).
3. Donne la **propriété** aux joueurs: un vaisseau de joueurs est créé avec un accès propriétaire pour tous, tu peux le restreindre. Les personnages (type **Personnage**) doivent appartenir à leurs joueurs.
4. Clique **Placer les vaisseaux sur la carte**, ajuste les distances en déplaçant les jetons (le MJ n'a pas de limite de déplacement).
5. Ouvre la **Carte du vaisseau** et **embarque l'équipage**: glisse chaque personnage de la liste du bas sur une case de la grille. N'oublie pas **quelqu'un au pont**.

## 5. Mener le combat: fin du tour

Les joueurs jouent dans l'ordre qu'ils veulent pendant un tour. Quand tout le monde a fini, **clique Fin du tour**.

Ce qui se passe:

- les **incendies** font leurs dégâts (−1 PV par salle en feu) et se propagent (30 %);
- les **armes** reculent d'un cran dans leur recharge;
- les **abordeurs** sabotent la salle où ils se trouvent (−2 PV) et les abordeurs PNJ avancent;
- les **déplacements, actions d'ingénieur et bonus** sont remis à zéro;
- le **tour** augmente, puis **chaque vaisseau ennemi riposte** avec toutes ses armes prêtes, sur un vaisseau joueur et une salle au hasard.

![Fin du tour: le chat montre la riposte](images/g8-fin-du-tour.png)

1. Le message « **Tour 2** » annonce le nouveau tour, avec les incendies et sabotages éventuels.
2. **La riposte ennemie**: un message par tir. Si une torpille est lancée sur un vaisseau, la fenêtre d'esquive s'ouvre chez le propriétaire (section 7 de la partie 1).
3. **Tour 2** en haut du panneau: le MJ a fait avancer le tour (les recharges ont avancé d'un cran, les déplacements sont remis à zéro).

Pour **envoyer un abordeur ennemi**, ouvre le panneau de combat sur le vaisseau ennemi, choisis un vaisseau joueur à 1 case et clique **Envoyer un abordeur**.

## 6. Aide-mémoire du MJ

| Je veux… | Je fais… |
|---|---|
| Créer un vaisseau à la main | **Create Actor** → type **Vaisseau** → **Construction** |
| Créer un ennemi tout fait | Panneau **Combat** → **Outils du MJ** → liste → **+** |
| Mettre les vaisseaux sur la carte | **Outils du MJ** → **Placer les vaisseaux sur la carte** |
| Changer l'état d'une salle | Menu d'état sur la salle (**OK**, **En panne**, **En feu**) |
| Faire une salle en L | Fiche de la salle → **Forme**, puis ↻ à la pose |
| Faire un vaisseau non rectangulaire | **Construction** → **Créateur de coque** |
| Terminer le tour | Panneau **Combat** → **Fin du tour** |
| Lancer un abordage ennemi | Panneau du vaisseau ennemi → **Envoyer un abordeur** |
| Changer les valeurs (+1 par énergie, moitié du bouclier ignorée…) | Constantes en tête de `module/logic/weapons.mjs` (et `combat.mjs`, `map.mjs`, `crew.mjs`) |

---

*Les anciennes captures de développement (`docs/captures/`) ne servent plus au tutoriel: les images de ce document sont dans `docs/images/`.*

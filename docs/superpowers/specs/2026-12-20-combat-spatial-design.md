# Combat spatial Prazan: conception

Statut: **à relire par Joris** (non approuvée). Aucune ligne de code produit n'est écrite tant qu'elle n'est pas approuvée.

## Intention

Faire jouer à la table, dans Foundry VTT v14, des combats de vaisseaux inspirés de *Faster Than Light*: un équipage où chaque joueur tient un poste, et un vaisseau découpé en salles qu'on peut viser, endommager, mettre en panne ou en feu. Le plaisir recherché: la coopération entre postes, la gestion de l'énergie, et le choix tactique de la salle à viser.

État actuel du dépôt: un système Foundry v14 minimal (`system.json`, acteur `character` avec des PV, une fiche, FR/EN). Rien d'autre.

## Objectifs

- Un vaisseau = grille de salles, placées par les joueurs hors combat, préfabriquées par le MJ pour les ennemis.
- Voisinage: une salle peut donner un effet (ex. bouclier) à ses salles adjacentes.
- Visée par salle, avec pannes et incendies.
- Temps de recharge possible sur certaines tourelles (compté en tours d'équipe).
- Jetons de joueurs qui se déplacent de salle en salle dans le vaisseau.
- Abordage: des équipages ennemis peuvent entrer dans un vaisseau.
- Salles de formes libres (L, T, ligne...) et coques de vaisseau non rectangulaires (ailes, excroissances, trous), avec un créateur de vaisseau (éditeur de forme).
- Rotation des salles par pas de 90° à la pose.
- Quatre postes: Pilote, Artilleur(s), Ingénieur, Pilote de drone.
- Tour par équipe.
- Résolution au d100.
- Deux affichages: un plan du vaisseau ciblé (clic sur une salle pour l'attaquer ou lire son rôle) et, plus tard, la carte Foundry avec jetons.

## Non-objectifs (première version)

- Pas de temps réel à la FTL (le combat reste au tour par équipe).
- Pas de boutique ni d'économie de ferraille.
- Pas de campagne ni de carte de galaxie.

## Anti-objectifs

- Un système qu'on ne peut animer qu'avec le code ouvert: le MJ doit pouvoir créer un ennemi sans coder.
- Un poste où le joueur n'a rien à décider pendant le tour.

## Contraintes

- Foundry VTT v14, build 371. API: `ApplicationV2`, `TypeDataModel`, hooks `init`/`ready`.
- Fichiers de langue FR et EN tenus à jour ensemble.
- Les données de combat vivent dans les documents Foundry (acteur, objets) pour être sauvegardées et partagées entre joueurs sans code serveur.

## Approches envisagées

| Approche | Avantages | Limites |
|---|---|---|
| A. Vaisseau = acteur, salles = simples données dans sa fiche | Simple, rapide | Ajouter un type de salle touche au code |
| B. Salles = objets (Items) sur l'acteur | Modulable, MJ sans code | Plus de fichiers |
| C. Plan du vaisseau = scène Foundry | Joli | Lourd, multi-vaisseaux pénible |

**Choix de Joris**: un mélange A et B. L'acteur vaisseau porte la grille et l'état de combat; chaque type de salle est un objet (Item) qui définit ses effets. Le placement en grille alimente le calcul du voisinage.

## Conception

### Modèle de données

- **Acteur `ship`** (vaisseau, aussi utilisé pour le drone avec une petite grille): PV de coque, énergie produite, grille (largeur, hauteur), liste de placements `{ salleId, x, y }`, état de chaque salle (`ok`, `panne`, `feu`, PV de salle).
- **Item `room`** (type de salle): taille en cases, PV, consommation d'énergie, rôle (arme, bouclier, moteur, réacteur, pont, atelier, hangar à drone, etc.), et **règle de voisinage** (effet donné aux salles adjacentes, valeur, condition).
- **Acteur `character`** (existant): reçoit un **poste** (pilote, artilleur, ingénieur, pilote de drone), le vaisseau auquel il est assigné, et ses compétences de poste.

### Formes libres et créateur de vaisseau (phase 1b, demande de Joris)

- Une **salle** n'est plus un rectangle `width × height` mais une liste de cases `shape: [[dx, dy], ...]`, relatives à son coin supérieur gauche (le rectangle devient un cas particulier). Un éditeur dans la fiche de salle permet de cliquer les cases.
- Un **placement** gagne une rotation `rotation: 0 | 90 | 180 | 270`; les cases occupées sont celles de la forme tournée. Un bouton ou une touche tourne la salle avant et pendant la pose.
- La **coque** devient un masque: la grille garde une taille (largeur × hauteur) mais seules les cases `hull.cells` sont utilisables. Un éditeur (créateur de vaisseau) permet de dessiner la forme en cliquant les cases.
- Les règles de pose (dans la coque, sans chevauchement) et de voisinage (par un côté) ne changent pas: elles raisonnent sur des ensembles de cases.
- Migration: les vaisseaux et salles de la phase 1 sont convertis (rectangle vers liste de cases, coque pleine, rotation 0).

### Voisinage

Deux salles sont voisines si elles partagent un côté de case (pas de diagonale). Une salle multi-cases est voisine de toute salle qui touche l'une de ses cases. L'effet de voisinage est recalculé quand le placement ou l'état d'une salle change. Une salle en panne ne donne plus son effet.

### Tour par équipe

1. Phase équipage: chaque joueur agit une fois avec son poste, dans l'ordre qu'il veut.
2. Phase ennemie: les vaisseaux du MJ agissent.
3. Fin de tour: les incendies infligent leurs dégâts et se propagent, l'énergie se redistribue.

### Postes

- **Pilote**: répartit l'énergie entre armes, boucliers et moteurs; esquive (augmente l'évasion); déplacement; tir simple.
- **Artilleur**: un par tourelle; choisit la salle visée.
- **Ingénieur**: répare une salle, éteint un feu, donne un boost à un autre poste.
- **Pilote de drone**: contrôle un acteur `ship` indépendant, avec son propre tour.

### Résolution au d100 (choix de Claude, à valider)

Test **sous le score**: on lance un d100, la réussite est un résultat inférieur ou égal au score.

- Score de tir = compétence de l'artilleur + bonus de la tourelle − évasion de la cible (moteur et pilote).
- Résultat de 1 à 10: réussite critique (dégâts majorés et chance accrue de panne ou d'incendie). Résultat de 90 à 100: échec critique (la tourelle s'enraye). Ces seuils (choisis par Joris) sont réglables.
- Touche: les boucliers de la salle visée absorbent d'abord, puis la salle perd des PV.
- Salle à 0 PV: panne. Un coup fort ou critique peut déclencher un incendie (jet de d100 sous une chance de base).
- Réparation et extinction: test de l'ingénieur au d100, de même forme.

### Équipage en jetons (décisions de Joris)

- Chaque membre d'équipage a un jeton placé dans une salle de la grille et une **vitesse de déplacement** (nombre de cases par tour), affichée pour qu'il sache jusqu'où il peut aller.
- **Position obligatoire**: l'artilleur doit être dans la salle de sa tourelle, le pilote dans le pont, l'ingénieur dans la salle qu'il répare (ou voisine, à confirmer) pour agir.
- Abordage: des ennemis peuvent entrer dans le vaisseau par une salle d'accès et se déplacer avec les mêmes règles (phase 6).
- Détails à fixer par le réalisateur: le déplacement coûte-t-il une action ou est-il gratuit (proposition de Claude: gratuit, limité par la vitesse), portée de l'ingénieur.

### Interfaces

- **Éditeur de placement** (hors combat): grille avec glisser-déposer de salles sur la fiche du vaisseau.
- **Plan du vaisseau ciblé** (combat): fenêtre `ApplicationV2` affichant la grille, l'état de chaque salle; clic = viser; survol = infobulle du rôle de la salle.
- **Tableau de poste**: boutons des actions du joueur selon son poste.
- **Carte** (phase 5): jetons des vaisseaux et du drone sur le canvas, portée.

### Phases

1. Vaisseau, salles, grille, voisinage, éditeur de placement. **Faite.**
1b. Formes libres des salles, rotation, coques non rectangulaires, éditeurs de forme (créateur de vaisseau). Avant la phase 2.
2. Combat de base: tour d'équipe, énergie, tourelles, visée, dégâts et boucliers; ennemis préfabriqués du MJ.
3. Pannes, incendies, ingénieur.
4. Drone.
5. Carte et jetons.
6. Équipage en jetons dans le vaisseau et abordage (salles à rejoindre, déplacement, combat à bord).

Les temps de recharge des tourelles sont inclus dans la phase 2.

Chaque phase est livrable et testable séparément dans Foundry.

## Laissé au réalisateur

- Valeurs d'équilibrage (PV, scores, chances) et noms définitifs des types de salles.
- Disposition visuelle exacte et style graphique.
- Format des préfabriqués du MJ (compendium de vaisseaux recommandé).
- Découpage des fichiers de code.

## Choix de Claude à confirmer

- Voisinage par côté uniquement, sans diagonale.
- Résolution au d100 sous le score (critiques fixés par Joris: réussite 1-10, échec 90-100).
- Le plan du vaisseau est une fenêtre partagée; chaque joueur voit les actions de son poste.
- Les phases sont livrées dans l'ordre ci-dessus; la carte vient en dernier.

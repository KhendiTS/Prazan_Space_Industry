# Ennemis du catalogue: fiches pour le MJ

Six vaisseaux ennemis prêts à l'emploi, **construits uniquement avec les objets du compendium « Catalogue Prazan »** (moteurs, canons, générateurs, ponts, boucliers, niveaux Mk I à III). Chaque salle est donc un vrai objet du catalogue: elle peut être améliorée par le MJ, fusionnée, et ses chiffres sont ceux de `module/logic/catalog.mjs`.

## Les créer

- **Depuis le panneau de combat** (MJ): ouvre « Outils du MJ » (liste repliée), choisis dans **« Ennemis du catalogue »** (le nombre d'étoiles ★ est la difficulté, de 1 à 4; passe la souris sur un nom pour voir son rôle), puis clique `+`. Le vaisseau est créé côté ennemi, salles déjà placées, jeton lié. « Placer les jetons » le pose sur la scène. Crée-en plusieurs pour une flotte (l'essaim s'y prête bien).
- **Depuis le compendium d'acteurs « Ennemis Prazan »** (onglet Compendiums, acteurs): glisse un ennemi sur la scène ou dans la liste des acteurs. Même contenu, et tu peux le modifier librement ensuite.

> Pour lancer un combat complet (scène, obstacles, ennemis choisis selon la difficulté et le nombre de joueurs), voir `docs/LANCER-UN-COMBAT.md`.

## Niveaux aléatoires

À la création depuis le panneau, la case **« Niveaux aléatoires »** (cochée par défaut) tire au hasard le niveau Mk I, II ou III de **chaque salle**, selon la difficulté de l'ennemi:

| Difficulté | Mk I | Mk II | Mk III |
|---|---|---|---|
| ★ | 1/3 | 1/3 | 1/3 |
| ★★ | 2/7 | 3/7 | 2/7 |
| ★★★ | 1/9 | 3/9 | 5/9 |
| ★★★★ | 0 | 1/5 | 4/5 |

Un ennemi facile mélange donc des salles de niveau 1 à 3; un ennemi difficile a presque que du Mk III. Pour que le vaisseau reste jouable, le générateur est monté au besoin pour couvrir l'énergie consommée (et, en dernier recours, la plus gourmande des salles baisse d'un niveau). Les chiffres des fiches ci-dessous et du compendium sont les **niveaux de référence**; avec la case décochée, tu obtiens exactement ceux-là. Les valeurs de ce tableau sont dans `LEVEL_WEIGHTS` (`module/logic/enemies.mjs`).

Si tu modifies `module/logic/enemies.mjs`, lance `npm install` puis `npm run build:packs` pour régénérer les compendiums.

## Tableau récapitulatif

Évasion = base du vaisseau + moteur + pont (valeur totale affichée dans le panneau). Énergie = utilisée / produite. Dégâts/tour = somme des dégâts des armes, divisée par leur cycle de tir (recharge comprise), sans bouclier ni jet de dé: une idée de la menace, pas un chiffre exact.

| Ennemi | Classe | ★ | Coque | Évasion | Déplacement | Énergie | Dégâts/tour | Portée |
|---|---|---|---|---|---|---|---|---|
| Drone d'essaim | drone | 1 | 4 | 31 | 5 | 2/2 | 2 | 4 |
| Chasseur éclaireur | chasseur | 1 | 8 | 30 | 8 | 2/3 | 3 | 5 |
| Cargo armé | cargo | 2 | 22 | 2 | 4 | 6/6 | 4,5 | 4 à 12 |
| Chasseur d'assaut | chasseur | 3 | 12 | 29 | 8 | 4/4 | 5 | 5 à 9 |
| Frégate de bouclier | frégate | 3 | 18 | 18 | 6 | 5/6 | 7 | 9 à 12 |
| Croiseur lourd torpilleur | croiseur | 4 | 28 | 6 | 4 | 10/11 | 9,25 | 8 à 14 |

Tous ont **un pont** (quelqu'un doit y être pour piloter, comme pour tout vaisseau), **un moteur** et **au moins une arme**; l'énergie produite couvre toujours ce qui est allumé. À la fin du tour, l'IA ennemie tire avec toutes les armes prêtes sur une salle d'un vaisseau joueur à portée (règle existante).

---

## Drone d'essaim ★

*Classe drone · coque 4 · 4 salles d'une case, toutes Mk I.*
**Contenu:** module de pilotage, noyau compact, micro-propulseur, laser léger (2 dégâts, portée 4).
**Rôle:** harcèlement. Minuscule, très esquivant (31), il touche toujours (laser) mais fait peu de dégâts.
**Menace:** faible seul, pénible en nombre: 3 drones font 6 dégâts par tour que le bouclier d'une salle absorbe en grande partie.
**Conseil au MJ:** lâche-les par trois à cinq pour occuper l'ingénieur et les tireurs. Leur portée de 4 oblige à fermer la distance: les joueurs qui restent à distance les ignorent. Chaque salle n'a que 2 PV: un tir qui touche en met une hors service, et le drone n'a que 4 points de coque.

## Chasseur éclaireur ★

*Classe chasseur · coque 8 · 4 salles d'une case (laser léger Mk II, le reste Mk I).*
**Contenu:** cockpit, réacteur de chasse, moteur de chasse, laser léger (3 dégâts, portée 5).
**Rôle:** éclaireur rapide, 8 cases de déplacement, évasion 30.
**Menace:** faible; un point d'énergie en réserve (2/3) laisse pourtant au MJ le choix de pousser son laser de +1 dégât.
**Conseil au MJ:** idéal pour un premier combat ou pour ouvrir une rencontre. Il fuit facilement: fais-le reculer hors de portée pour forcer les joueurs à le poursuivre. Un missile le rate souvent (évasion 30): préfère le laser contre lui.

## Cargo armé ★★

*Classe cargo · coque 22 · 6 salles, de 2 à 4 cases (Mk I, écran de cargo Mk II).*
**Contenu:** cabine de cargo, centrale de cargo (3 cases), réacteur de manœuvre, écran de cargo (carré, bouclier 2), lance-missiles (5 dégâts, portée 12), laser léger (2, portée 4).
**Rôle:** cible lente et encaissante, évasion 2, qui défend sa cargaison de loin.
**Menace:** modérée à distance (missile de 12 cases de portée), presque nulle au corps à corps.
**Conseil au MJ:** parfait pour une mission d'interception ou de pillage. Les joueurs le touchent presque à coup sûr, mais son bouclier (2) protège le réacteur et le moteur: un laser léger de 2 ne passe pas. Les missiles ignorent la moitié du bouclier, c'est donc l'arme à conseiller. Pour l'alourdir, passe son bouclier au Mk III via l'amélioration directe.

## Chasseur d'assaut ★★★

*Classe chasseur · coque 12 · 6 salles d'une case, toutes Mk II.*
**Contenu:** cockpit, réacteur de chasse, moteur de chasse, bouclier de chasse, laser léger (3, portée 5), lance-missiles léger (4, portée 9, recharge 1).
**Rôle:** attaquant polyvalent, évasion 29, 8 cases de déplacement.
**Menace:** moyenne: 5 dégâts par tour, avec un petit bouclier (2) sur son réacteur et son missile.
**Conseil au MJ:** joue-le en paire. Son énergie est à 4/4: pas de marge pour pousser le laser, et s'il perd son réacteur il s'éteint entièrement. Les joueurs doivent viser le réacteur (voisin du bouclier) ou les armes de l'autre côté du vaisseau.

## Frégate de bouclier ★★★

*Classe frégate · coque 18 · 7 salles de 2 à 3 cases, toutes Mk II.*
**Contenu:** passerelle, réacteur, propulseur, **deux** générateurs de bouclier en L (bouclier 3 à chaque salle voisine), canon laser (4, portée 9), lance-missiles (6, portée 12).
**Rôle:** vaisseau de soutien et de blocage: ses boucliers couvrent presque toutes ses salles.
**Menace:** moyenne par les dégâts (7/tour), forte par la durée: les petits canons ne passent plus.
**Conseil au MJ:** les boucliers sont ses points faibles: un générateur détruit ou en panne (feu) retire 3 de bouclier aux salles voisines. Les joueurs doivent d'abord le casser, ou tirer des missiles (moitié du bouclier ignorée) et des torpilles.

## Croiseur lourd torpilleur ★★★★

*Classe croiseur · coque 28 · 7 salles de 2 à 5 cases, niveaux mélangés (de Mk I à Mk III).*
**Contenu:** pont de commandement Mk II, cœur de croiseur Mk III (11 d'énergie), tuyère Mk I, dôme de croiseur Mk I (bouclier 2), **torpilleur lourd Mk III** (15 dégâts, portée 14, recharge 3), rack de missiles Mk II (5, portée 10), canon laser Mk I (3, portée 8).
**Rôle:** boss de rencontre. Lent (4 cases), évasion 6, mais sa torpille frappe fort de très loin.
**Menace:** forte: la torpille fait 15 dégâts à la salle visée plus 8 à chacune de ses voisines, tous les 4 tours (elle tire le premier tour, puis recharge).
**Conseil au MJ:** annonce la torpille à l'avance (« les tubes chargent »): les joueurs peuvent l'**esquiver** (+20 d'évasion pour 1 point de mouvement du vaisseau), donc garde un pilote prêt. Sa faille est son cœur de croiseur: s'il tombe en panne ou brûle, il n'y a plus d'énergie, donc plus de torpille ni de missiles. Pour un combat plus doux, descends la torpille au Mk II avec l'amélioration directe; pour un duel final, ajoute un chasseur d'assaut en escorte.

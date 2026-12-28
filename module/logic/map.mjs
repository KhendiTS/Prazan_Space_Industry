/** Cases gagnées par moteur actif en plus de la vitesse de base du vaisseau. */
export const MOVE_PER_ENGINE = 2;

/** Distance en cases entre deux positions de grille: la diagonale compte comme 1. */
export function squareDistance(a, b) {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/** Cases de déplacement par tour: vitesse de base plus les moteurs actifs. */
export function moveBudget(speed, activeEngines) {
  return speed + MOVE_PER_ENGINE * activeEngines;
}

/** Déplacement par tour avec le bonus propre à chaque moteur actif (`speeds`: un nombre par moteur). */
export function moveBudgetFrom(speed, speeds) {
  return speed + speeds.reduce((sum, s) => sum + s, 0);
}

export function inRange(distance, range) {
  return distance <= range;
}

/** Vrai si le déplacement déjà fait plus ce pas tient dans le budget. */
export function canMove({ budget, used, step }) {
  return used + step <= budget;
}

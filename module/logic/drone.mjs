/** Lancer ou rappeler un drone demande un hangar actif sur un porteur encore à flot. */
export function canToggleDrone({ hangarActive, carrierHull }) {
  return hangarActive && carrierHull > 0;
}

/** Un vaisseau se vise s'il n'est pas détruit; un drone seulement s'il est déployé. */
export function isTargetable({ hull, isDrone, deployed }) {
  return hull > 0 && (!isDrone || deployed);
}

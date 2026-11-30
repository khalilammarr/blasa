/**
 * Position (à partir de 1) d'un louage dans la file du tour de rôle,
 * ou null s'il n'y est pas. La file est triée par heure d'arrivée.
 */
export function positionDansLaFile(
  fileOrdonnee: readonly number[],
  louageId: number,
): number | null {
  const index = fileOrdonnee.indexOf(louageId);
  return index === -1 ? null : index + 1;
}

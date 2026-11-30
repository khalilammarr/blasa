/**
 * Numéro tunisien : 8 chiffres, avec ou sans indicatif +216 / 00216.
 * Renvoie le format international (+216XXXXXXXX) ou null si le numéro est invalide.
 */
export function normaliserTelephone(saisie: string): string | null {
  const chiffres = saisie.replace(/[\s.-]/g, '').replace(/^(\+216|00216)/, '');
  return /^[2-9]\d{7}$/.test(chiffres) ? `+216${chiffres}` : null;
}

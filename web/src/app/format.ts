/** 12500 millimes → « 12,500 DT » (le dinar compte 1000 millimes). */
export function formatDinars(millimes: number): string {
  const dinars = Math.trunc(millimes / 1000);
  const reste = Math.abs(millimes % 1000);
  return `${dinars},${String(reste).padStart(3, '0')} DT`;
}

/** 272 secondes → « 04:32 » ; jamais négatif. */
export function formatCompteARebours(secondes: number): string {
  const s = Math.max(0, Math.floor(secondes));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

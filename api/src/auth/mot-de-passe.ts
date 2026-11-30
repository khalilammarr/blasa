import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt) as (
  mdp: string,
  sel: Buffer,
  longueur: number,
) => Promise<Buffer>;
const LONGUEUR = 64;

/** Format stocké : scrypt$<sel hex>$<empreinte hex>. */
export async function hacherMotDePasse(motDePasse: string): Promise<string> {
  const sel = randomBytes(16);
  const empreinte = await scryptAsync(motDePasse, sel, LONGUEUR);
  return `scrypt$${sel.toString('hex')}$${empreinte.toString('hex')}`;
}

export async function verifierMotDePasse(motDePasse: string, stocke: string): Promise<boolean> {
  const [algo, selHex, empreinteHex] = stocke.split('$');
  if (algo !== 'scrypt' || !selHex || !empreinteHex) {
    return false;
  }
  const attendue = Buffer.from(empreinteHex, 'hex');
  const calculee = await scryptAsync(motDePasse, Buffer.from(selHex, 'hex'), attendue.length);
  return timingSafeEqual(attendue, calculee);
}

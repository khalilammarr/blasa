import { hacherMotDePasse, verifierMotDePasse } from './mot-de-passe.js';

describe('mot de passe', () => {
  it("n'enregistre jamais le mot de passe en clair et le vérifie", async () => {
    const stocke = await hacherMotDePasse('louage-2026');
    expect(stocke).not.toContain('louage-2026');
    expect(await verifierMotDePasse('louage-2026', stocke)).toBe(true);
    expect(await verifierMotDePasse('louage-2027', stocke)).toBe(false);
  });

  it('salage : deux empreintes du même mot de passe diffèrent', async () => {
    expect(await hacherMotDePasse('abc')).not.toBe(await hacherMotDePasse('abc'));
  });

  it('refuse une empreinte mal formée', async () => {
    expect(await verifierMotDePasse('abc', 'md5$xyz')).toBe(false);
  });
});

import { normaliserTelephone } from './telephone.js';

describe('normaliserTelephone', () => {
  it.each([
    ['22 100 001', '+21622100001'],
    ['+216 98-765-432', '+21698765432'],
    ['0021655123456', '+21655123456'],
  ])('%s devient %s', (saisie, attendu) => {
    expect(normaliserTelephone(saisie)).toBe(attendu);
  });

  it.each(['1234567', '123456789', '01234567', '+33612345678', 'abcdefgh'])(
    'refuse %s',
    (saisie) => {
      expect(normaliserTelephone(saisie)).toBeNull();
    },
  );
});

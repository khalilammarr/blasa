import { formatCompteARebours, formatDinars } from './format';

describe('formatDinars', () => {
  it('affiche les millimes sur trois chiffres', () => {
    expect(formatDinars(12500)).toBe('12,500 DT');
    expect(formatDinars(25000)).toBe('25,000 DT');
    expect(formatDinars(1005)).toBe('1,005 DT');
  });
});

describe('formatCompteARebours', () => {
  it('formate en minutes:secondes', () => {
    expect(formatCompteARebours(300)).toBe('05:00');
    expect(formatCompteARebours(272)).toBe('04:32');
    expect(formatCompteARebours(9.7)).toBe('00:09');
  });

  it('ne descend pas sous zéro', () => {
    expect(formatCompteARebours(-3)).toBe('00:00');
  });
});

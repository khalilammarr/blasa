import { positionDansLaFile } from './file-attente.js';

describe('positionDansLaFile', () => {
  it('donne la position à partir de 1', () => {
    expect(positionDansLaFile([7, 3, 9], 7)).toBe(1);
    expect(positionDansLaFile([7, 3, 9], 9)).toBe(3);
  });

  it('renvoie null pour un louage absent de la file', () => {
    expect(positionDansLaFile([7, 3], 4)).toBeNull();
    expect(positionDansLaFile([], 4)).toBeNull();
  });
});

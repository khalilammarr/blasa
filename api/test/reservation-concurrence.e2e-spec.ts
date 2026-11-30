// US05, critère 2 : « 50 demandes d'une place arrivent au même instant sur la dernière place :
// exactement une réussit, les 49 autres reçoivent « complet » (HTTP 409). »
// C'est ce test qui a trouvé BUG1 (2 succès sur 50) au Sprint 1.
import type { Contexte } from './outils.js';
import {
  creerChauffeur,
  creerDepart,
  creerLigne,
  demarrer,
  jetonVoyageur,
  placesEnBase,
  reserver,
  viderTables,
} from './outils.js';

describe('UC2 · réservations simultanées (ET1 : zéro survente)', () => {
  let ctx: Contexte;
  let departId: number;

  beforeAll(async () => {
    ctx = await demarrer();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(async () => {
    await viderTables(ctx.ds);
    const ligneId = await creerLigne(ctx.ds);
    const { louageId } = await creerChauffeur(ctx.ds, ligneId, { telephone: '+21622000001' });
    departId = await creerDepart(ctx.ds, ligneId, louageId);
  });

  it('50 demandes simultanées sur la dernière place : une seule réussit', async () => {
    // 7 places sur 8 déjà tenues.
    await reserver(ctx, await jetonVoyageur(ctx, 1), departId, 4).expect(201);
    await reserver(ctx, await jetonVoyageur(ctx, 2), departId, 3).expect(201);
    const jetons = await Promise.all(
      Array.from({ length: 50 }, (_, i) => jetonVoyageur(ctx, 100 + i)),
    );

    const reponses = await Promise.all(jetons.map((j) => reserver(ctx, j, departId, 1)));

    const statuts = reponses.map((r) => r.status);
    expect(statuts.filter((s) => s === 201)).toHaveLength(1);
    expect(statuts.filter((s) => s === 409)).toHaveLength(49);
    expect(await placesEnBase(ctx.ds, departId)).toEqual({
      places_occupees: 8,
      statut: 'COMPLET',
      places_reservees: 8,
    });
  });

  it('50 demandes simultanées de 2 places sur un départ vide : exactement 4 réussissent', async () => {
    const jetons = await Promise.all(
      Array.from({ length: 50 }, (_, i) => jetonVoyageur(ctx, 200 + i)),
    );

    const reponses = await Promise.all(jetons.map((j) => reserver(ctx, j, departId, 2)));

    expect(reponses.filter((r) => r.status === 201)).toHaveLength(4);
    expect(reponses.filter((r) => r.status === 409)).toHaveLength(46);
    expect(await placesEnBase(ctx.ds, departId)).toMatchObject({
      places_occupees: 8,
      places_reservees: 8,
    });
  });

  it('la base refuse un compteur hors de [0, capacité] (contrainte CHECK)', async () => {
    await expect(
      ctx.ds.query('UPDATE depart SET places_occupees = 9 WHERE id = $1', [departId]),
    ).rejects.toThrow(/depart_places_check/);
    await expect(
      ctx.ds.query('UPDATE depart SET places_occupees = -1 WHERE id = $1', [departId]),
    ).rejects.toThrow(/depart_places_check/);
  });
});

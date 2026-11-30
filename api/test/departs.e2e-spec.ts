// US08 : ouvrir un départ quand son louage arrive en tête du tour de rôle.
import request from 'supertest';
import type { Contexte } from './outils.js';
import { creerChauffeur, creerLigne, demarrer, jetonChauffeur, viderTables } from './outils.js';

describe('US08 · ouvrir un départ', () => {
  let ctx: Contexte;
  let ligneId: number;

  const ouvrir = (jeton: string) =>
    request(ctx.http).post('/api/departs').set('Authorization', `Bearer ${jeton}`);

  beforeAll(async () => {
    ctx = await demarrer();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(async () => {
    await viderTables(ctx.ds);
    ligneId = await creerLigne(ctx.ds);
    // File : A (arrivé il y a 30 min), puis B (20 min), puis C (10 min).
    await creerChauffeur(ctx.ds, ligneId, { telephone: '+21622000001', arriveIlYaMin: 30 });
    await creerChauffeur(ctx.ds, ligneId, { telephone: '+21622000002', arriveIlYaMin: 20 });
    await creerChauffeur(ctx.ds, ligneId, { telephone: '+21622000003', arriveIlYaMin: 10 });
  });

  it('le louage en tête ouvre un départ qui apparaît avec 8 places libres', async () => {
    const jeton = await jetonChauffeur(ctx, '+21622000001');

    const r = await ouvrir(jeton).expect(201);

    expect(r.body).toMatchObject({
      ligne: 'Tunis → Sousse',
      capacite: 8,
      placesLibres: 8,
      statut: 'EN_CHARGEMENT',
      rangDansLeTour: 1,
      tarifMillimes: 12500,
    });
    const public_ = await request(ctx.http).get(`/api/departs/${r.body.id}`).expect(200);
    expect(public_.body.placesLibres).toBe(8);
  });

  it('refuse un second départ ouvert pour le même chauffeur', async () => {
    const jeton = await jetonChauffeur(ctx, '+21622000001');
    const premier = await ouvrir(jeton).expect(201);

    const r = await ouvrir(jeton).expect(409);

    expect(r.body).toMatchObject({
      message: 'Vous avez déjà un départ ouvert.',
      departId: premier.body.id,
    });
  });

  it("indique sa position au chauffeur qui n'est pas en tête", async () => {
    const r = await ouvrir(await jetonChauffeur(ctx, '+21622000003')).expect(409);
    expect(r.body).toMatchObject({ position: 3 });
    expect(r.body.message).toContain('position 3');
  });

  it('le suivant passe en tête quand le premier a ouvert son départ', async () => {
    await ouvrir(await jetonChauffeur(ctx, '+21622000001')).expect(201);
    const jetonB = await jetonChauffeur(ctx, '+21622000002');

    const moi = await request(ctx.http)
      .get('/api/chauffeurs/moi')
      .set('Authorization', `Bearer ${jetonB}`);
    expect(moi.body.positionDansLaFile).toBe(1);
    const r = await ouvrir(jetonB).expect(201);
    expect(r.body.rangDansLeTour).toBe(2);
  });

  it("refuse l'ouverture à un louage hors de la file", async () => {
    await creerChauffeur(ctx.ds, ligneId, { telephone: '+21622000004', arriveIlYaMin: null });
    const r = await ouvrir(await jetonChauffeur(ctx, '+21622000004')).expect(409);
    expect(r.body.position).toBeNull();
  });

  it('exige une session chauffeur (401)', async () => {
    await request(ctx.http).post('/api/departs').expect(401);
  });
});

// US02 : connexion du chauffeur.
import request from 'supertest';
import type { Contexte } from './outils.js';
import { creerChauffeur, creerLigne, demarrer, jetonVoyageur, viderTables } from './outils.js';

const TEL = '+21622000001';

describe('US02 · connexion du chauffeur', () => {
  let ctx: Contexte;

  const connexion = (motDePasse: string, telephone = TEL) =>
    request(ctx.http).post('/api/auth/chauffeurs/connexion').send({ telephone, motDePasse });

  beforeAll(async () => {
    ctx = await demarrer();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(async () => {
    await viderTables(ctx.ds);
    const ligneId = await creerLigne(ctx.ds);
    await creerChauffeur(ctx.ds, ligneId, {
      telephone: TEL,
      motDePasse: 'bon-mot-de-passe',
      arriveIlYaMin: 5,
    });
  });

  it('un chauffeur connecté arrive sur la situation de son louage', async () => {
    const r = await connexion('bon-mot-de-passe').expect(200);
    const moi = await request(ctx.http)
      .get('/api/chauffeurs/moi')
      .set('Authorization', `Bearer ${r.body.jeton}`)
      .expect(200);
    expect(moi.body).toMatchObject({
      ligne: 'Tunis → Sousse',
      positionDansLaFile: 1,
      depart: null,
    });
  });

  it('accepte le numéro saisi sans indicatif', async () => {
    await connexion('bon-mot-de-passe', '22 000 001').expect(200);
  });

  it('même réponse pour un numéro inconnu et un mauvais mot de passe', async () => {
    const inconnu = await connexion('bon-mot-de-passe', '+21699999999').expect(401);
    const mauvais = await connexion('mauvais').expect(401);
    expect(inconnu.body.message).toBe(mauvais.body.message);
  });

  it('cinq échecs consécutifs bloquent le compte pendant 15 minutes', async () => {
    for (let i = 0; i < 4; i++) {
      await connexion('mauvais').expect(401);
    }
    const blocage = await connexion('mauvais').expect(429);
    const jusqua = new Date(blocage.body.bloqueJusqua).getTime();
    expect(jusqua - Date.now()).toBeGreaterThan(14 * 60 * 1000);
    expect(jusqua - Date.now()).toBeLessThanOrEqual(15 * 60 * 1000);

    // Même avec le bon mot de passe, le compte reste bloqué...
    await connexion('bon-mot-de-passe').expect(429);
    // ... jusqu'à la fin des 15 minutes.
    await ctx.ds.query(`UPDATE chauffeur SET bloque_jusqua = now() - interval '1 second'`);
    await connexion('bon-mot-de-passe').expect(200);
  });

  it("une connexion réussie remet le compteur d'échecs à zéro", async () => {
    for (let i = 0; i < 4; i++) {
      await connexion('mauvais').expect(401);
    }
    await connexion('bon-mot-de-passe').expect(200);
    for (let i = 0; i < 4; i++) {
      await connexion('mauvais').expect(401);
    }
  });

  it('un voyageur connecté qui appelle une route chauffeur reçoit 403', async () => {
    const jeton = await jetonVoyageur(ctx, 1);
    await request(ctx.http)
      .post('/api/departs')
      .set('Authorization', `Bearer ${jeton}`)
      .expect(403);
    await request(ctx.http)
      .get('/api/chauffeurs/moi')
      .set('Authorization', `Bearer ${jeton}`)
      .expect(403);
  });

  it('refuse un jeton falsifié (401)', async () => {
    await request(ctx.http)
      .get('/api/chauffeurs/moi')
      .set('Authorization', 'Bearer abc.def.ghi')
      .expect(401);
  });
});

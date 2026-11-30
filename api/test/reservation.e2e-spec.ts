// US05 : réserver de 1 à 4 places, tenue de 5 minutes, expiration.
import request from 'supertest';
import { DUREE_TENUE_MS, ReservationService } from '../src/reservations/reservation.service.js';
import type { Contexte } from './outils.js';
import {
  creerChauffeur,
  creerDepart,
  creerLigne,
  demarrer,
  jetonChauffeur,
  jetonVoyageur,
  placesEnBase,
  reserver,
  viderTables,
} from './outils.js';

describe('US05 · réserver des places', () => {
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

  it('2 places sur 3 libres : tenues 5 minutes à mon nom, 1 place libre affichée', async () => {
    await reserver(ctx, await jetonVoyageur(ctx, 1), departId, 4).expect(201);
    await reserver(ctx, await jetonVoyageur(ctx, 2), departId, 1).expect(201);
    const avant = Date.now();

    const r = await reserver(ctx, await jetonVoyageur(ctx, 3), departId, 2).expect(201);

    expect(r.body).toMatchObject({
      departId,
      nbPlaces: 2,
      montantMillimes: 25000,
      placesLibres: 1,
    });
    const expire = new Date(r.body.expireA).getTime();
    expect(expire).toBeGreaterThanOrEqual(avant + DUREE_TENUE_MS - 1000);
    expect(expire).toBeLessThanOrEqual(Date.now() + DUREE_TENUE_MS);
    const vue = await request(ctx.http).get(`/api/departs/${departId}`).expect(200);
    expect(vue.body).toMatchObject({
      placesLibres: 1,
      statut: 'EN_CHARGEMENT',
      ligne: 'Tunis → Sousse',
    });
  });

  it('une tenue non payée expire après 5 minutes et rend ses places', async () => {
    const r = await reserver(ctx, await jetonVoyageur(ctx, 1), departId, 2).expect(201);
    const expireA = new Date(r.body.expireA);
    const service = ctx.app.get(ReservationService);

    expect(await service.expirerTenues(new Date(expireA.getTime() - 1000))).toEqual({
      reservations: 0,
      departs: 0,
    });
    expect(await service.expirerTenues(expireA)).toEqual({ reservations: 1, departs: 1 });

    expect(await placesEnBase(ctx.ds, departId)).toEqual({
      places_occupees: 0,
      statut: 'EN_CHARGEMENT',
      places_reservees: 0,
    });
    const [{ statut }] = await ctx.ds.query('SELECT statut FROM reservation WHERE id = $1', [
      r.body.reservationId,
    ]);
    expect(statut).toBe('EXPIREE');
    // Les places libérées sont de nouveau réservables.
    await reserver(ctx, await jetonVoyageur(ctx, 2), departId, 4).expect(201);
  });

  it('un départ complet redevient réservable quand une tenue expire', async () => {
    await reserver(ctx, await jetonVoyageur(ctx, 1), departId, 4).expect(201);
    const r = await reserver(ctx, await jetonVoyageur(ctx, 2), departId, 4).expect(201);
    expect((await placesEnBase(ctx.ds, departId)).statut).toBe('COMPLET');

    await ctx.app.get(ReservationService).expirerTenues(new Date(r.body.expireA));

    expect(await placesEnBase(ctx.ds, departId)).toMatchObject({
      statut: 'EN_CHARGEMENT',
      places_occupees: 0,
    });
  });

  it.each([0, 5, 2.5, '2'])('refuse %s place(s) (HTTP 400)', async (n) => {
    const jeton = await jetonVoyageur(ctx, 1);
    await request(ctx.http)
      .post(`/api/departs/${departId}/reservations`)
      .set('Authorization', `Bearer ${jeton}`)
      .send({ nbPlaces: n })
      .expect(400);
  });

  it('refuse la réservation sur un départ parti (HTTP 409)', async () => {
    await ctx.ds.query(`UPDATE depart SET statut = 'PARTI', parti_a = now() WHERE id = $1`, [
      departId,
    ]);
    await reserver(ctx, await jetonVoyageur(ctx, 1), departId, 1).expect(409);
  });

  it('répond 404 pour un départ inconnu', async () => {
    await reserver(ctx, await jetonVoyageur(ctx, 1), 9999, 1).expect(404);
  });

  it('exige une session voyageur : 401 sans jeton, 403 avec un jeton chauffeur', async () => {
    await request(ctx.http)
      .post(`/api/departs/${departId}/reservations`)
      .send({ nbPlaces: 1 })
      .expect(401);
    const jeton = await jetonChauffeur(ctx, '+21622000001');
    await reserver(ctx, jeton, departId, 1).expect(403);
  });
});

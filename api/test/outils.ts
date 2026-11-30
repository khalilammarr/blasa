import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configurerApp } from '../src/app.setup.js';
import { hacherMotDePasse } from '../src/auth/mot-de-passe.js';

export interface Contexte {
  app: INestApplication;
  ds: DataSource;
  http: ReturnType<INestApplication['getHttpServer']>;
}

/** Schéma vierge, migrations rejouées au démarrage de l'application. */
export async function demarrer(): Promise<Contexte> {
  const brut = new DataSource({ type: 'postgres', url: process.env.DATABASE_URL });
  await brut.initialize();
  await brut.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await brut.destroy();

  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = configurerApp(module.createNestApplication());
  // Serveur réellement à l'écoute : les requêtes simultanées des tests le sont vraiment.
  await app.listen(0);
  return { app, ds: app.get(DataSource), http: app.getHttpServer() };
}

export async function viderTables(ds: DataSource): Promise<void> {
  await ds.query(
    'TRUNCATE reservation, depart, voyageur, chauffeur, louage, ligne, station RESTART IDENTITY CASCADE',
  );
}

export async function creerLigne(ds: DataSource, tarifMillimes = 12500): Promise<number> {
  const [station] = await ds.query(
    `INSERT INTO station (nom, ville) VALUES ('Station Moncef Bey', 'Tunis') RETURNING id`,
  );
  const [ligne] = await ds.query(
    `INSERT INTO ligne (station_id, ville_arrivee, tarif_millimes) VALUES ($1, 'Sousse', $2) RETURNING id`,
    [station.id, tarifMillimes],
  );
  return ligne.id;
}

let compteurLouages = 0;

/**
 * Louage et son chauffeur. arriveIlYaMin : minutes depuis l'entrée dans la file
 * (la plus grande valeur est en tête) ; null : hors file.
 */
export async function creerChauffeur(
  ds: DataSource,
  ligneId: number,
  options: { telephone: string; motDePasse?: string; arriveIlYaMin?: number | null },
): Promise<{ chauffeurId: number; louageId: number }> {
  compteurLouages += 1;
  const arrive = options.arriveIlYaMin ?? null;
  const [louage] = await ds.query(
    `INSERT INTO louage (immatriculation, ligne_id, arrive_a)
     VALUES ($1, $2, CASE WHEN $3::int IS NULL THEN NULL ELSE now() - make_interval(mins => $3::int) END)
     RETURNING id`,
    [`${100 + compteurLouages} TU ${1000 + compteurLouages}`, ligneId, arrive],
  );
  const [chauffeur] = await ds.query(
    `INSERT INTO chauffeur (nom, telephone, mot_de_passe_hash, louage_id)
     VALUES ('Chauffeur de test', $1, $2, $3) RETURNING id`,
    [
      options.telephone,
      await hacherMotDePasse(options.motDePasse ?? 'secret-chauffeur'),
      louage.id,
    ],
  );
  return { chauffeurId: chauffeur.id, louageId: louage.id };
}

/** Départ en chargement créé directement en base (l'ouverture est testée à part). */
export async function creerDepart(
  ds: DataSource,
  ligneId: number,
  louageId: number,
): Promise<number> {
  const [depart] = await ds.query(
    `INSERT INTO depart (ligne_id, louage_id, capacite, rang_dans_le_tour) VALUES ($1, $2, 8, 1) RETURNING id`,
    [ligneId, louageId],
  );
  return depart.id;
}

/** Numéro de test valide et unique : +2162XXXXXXX. */
export function telephone(n: number): string {
  return `+2162${String(n).padStart(7, '0')}`;
}

export async function jetonVoyageur(ctx: Contexte, n: number): Promise<string> {
  const r = await request(ctx.http)
    .post('/api/auth/voyageurs/session')
    .send({ telephone: telephone(n) })
    .expect(200);
  return r.body.jeton;
}

export async function jetonChauffeur(ctx: Contexte, tel: string, motDePasse = 'secret-chauffeur') {
  const r = await request(ctx.http)
    .post('/api/auth/chauffeurs/connexion')
    .send({ telephone: tel, motDePasse })
    .expect(200);
  return r.body.jeton as string;
}

export function reserver(ctx: Contexte, jeton: string, departId: number, nbPlaces: number) {
  return request(ctx.http)
    .post(`/api/departs/${departId}/reservations`)
    .set('Authorization', `Bearer ${jeton}`)
    .send({ nbPlaces });
}

export async function placesEnBase(ds: DataSource, departId: number) {
  const [d] = await ds.query(
    `SELECT d.places_occupees, d.statut,
            (SELECT COALESCE(SUM(nb_places), 0)::int FROM reservation r
              WHERE r.depart_id = d.id AND r.statut IN ('TENUE', 'CONFIRMEE', 'EMBARQUEE')) AS places_reservees
       FROM depart d WHERE d.id = $1`,
    [departId],
  );
  return d as { places_occupees: number; statut: string; places_reservees: number };
}

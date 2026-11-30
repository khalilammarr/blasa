import { MigrationInterface, QueryRunner } from 'typeorm';

export class Initialisation1764460800000 implements MigrationInterface {
  name = 'Initialisation1764460800000';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE station (
        id    serial PRIMARY KEY,
        nom   varchar(100) NOT NULL,
        ville varchar(100) NOT NULL
      )`);
    await q.query(`
      CREATE TABLE ligne (
        id             serial PRIMARY KEY,
        station_id     int NOT NULL REFERENCES station(id),
        ville_arrivee  varchar(100) NOT NULL,
        tarif_millimes int NOT NULL CHECK (tarif_millimes > 0)
      )`);
    await q.query(`
      CREATE TABLE louage (
        id              serial PRIMARY KEY,
        immatriculation varchar(20) NOT NULL UNIQUE,
        capacite        int NOT NULL DEFAULT 8 CHECK (capacite BETWEEN 1 AND 9),
        ligne_id        int NOT NULL REFERENCES ligne(id),
        arrive_a        timestamptz NULL
      )`);
    await q.query(`
      CREATE TABLE chauffeur (
        id                serial PRIMARY KEY,
        nom               varchar(100) NOT NULL,
        telephone         varchar(20) NOT NULL UNIQUE,
        mot_de_passe_hash varchar(200) NOT NULL,
        echecs_connexion  int NOT NULL DEFAULT 0,
        bloque_jusqua     timestamptz NULL,
        louage_id         int NOT NULL UNIQUE REFERENCES louage(id)
      )`);
    await q.query(`
      CREATE TABLE voyageur (
        id        serial PRIMARY KEY,
        telephone varchar(20) NOT NULL UNIQUE
      )`);
    await q.query(`
      CREATE TABLE depart (
        id                serial PRIMARY KEY,
        ligne_id          int NOT NULL REFERENCES ligne(id),
        louage_id         int NOT NULL REFERENCES louage(id),
        capacite          int NOT NULL,
        places_occupees   int NOT NULL DEFAULT 0,
        statut            varchar(20) NOT NULL DEFAULT 'EN_CHARGEMENT',
        rang_dans_le_tour int NOT NULL,
        ouvert_a          timestamptz NOT NULL DEFAULT now(),
        parti_a           timestamptz NULL,
        CONSTRAINT depart_places_check CHECK (places_occupees BETWEEN 0 AND capacite),
        CONSTRAINT depart_statut_check CHECK (statut IN ('EN_CHARGEMENT', 'COMPLET', 'PARTI'))
      )`);
    // Un louage n'a jamais deux départs ouverts : la règle de US08 est aussi garantie en base.
    await q.query(`
      CREATE UNIQUE INDEX depart_un_seul_ouvert_par_louage
        ON depart (louage_id) WHERE statut <> 'PARTI'`);
    await q.query(`
      CREATE TABLE reservation (
        id               serial PRIMARY KEY,
        depart_id        int NOT NULL REFERENCES depart(id),
        voyageur_id      int NOT NULL REFERENCES voyageur(id),
        nb_places        int NOT NULL CHECK (nb_places BETWEEN 1 AND 4),
        statut           varchar(20) NOT NULL DEFAULT 'TENUE'
                         CHECK (statut IN ('TENUE', 'CONFIRMEE', 'EMBARQUEE', 'ANNULEE', 'EXPIREE', 'ABSENTE')),
        montant_millimes int NOT NULL CHECK (montant_millimes > 0),
        expire_a         timestamptz NOT NULL,
        cree_a           timestamptz NOT NULL DEFAULT now()
      )`);
    await q.query(`
      CREATE INDEX reservation_tenues_a_expirer
        ON reservation (expire_a) WHERE statut = 'TENUE'`);
  }

  async down(q: QueryRunner): Promise<void> {
    for (const table of [
      'reservation',
      'depart',
      'voyageur',
      'chauffeur',
      'louage',
      'ligne',
      'station',
    ]) {
      await q.query(`DROP TABLE ${table}`);
    }
  }
}

// Données de démonstration : ligne Tunis → Sousse, trois louages dans la file, leurs chauffeurs.
// Usage : npm run db:seed (efface les données existantes).
import { DataSource } from 'typeorm';
import { hacherMotDePasse } from '../auth/mot-de-passe.js';
import { lireConfiguration } from '../config.js';
import { optionsBase } from './options.js';

const MOT_DE_PASSE_DEMO = 'blasa-demo';

const LOUAGES = [
  { immatriculation: '186 TU 2741', chauffeur: 'Hedi Trabelsi', telephone: '+21622100001' },
  { immatriculation: '203 TU 518', chauffeur: 'Mounir Gharbi', telephone: '+21622100002' },
  { immatriculation: '177 TU 9032', chauffeur: 'Nejib Ayari', telephone: '+21622100003' },
];

async function main(): Promise<void> {
  const ds = new DataSource(optionsBase(lireConfiguration().databaseUrl));
  await ds.initialize();
  await ds.runMigrations();
  await ds.transaction(async (m) => {
    await m.query(
      'TRUNCATE reservation, depart, voyageur, chauffeur, louage, ligne, station RESTART IDENTITY CASCADE',
    );
    const [station] = await m.query(
      `INSERT INTO station (nom, ville) VALUES ('Station Moncef Bey', 'Tunis') RETURNING id`,
    );
    const [ligne] = await m.query(
      `INSERT INTO ligne (station_id, ville_arrivee, tarif_millimes) VALUES ($1, 'Sousse', 12500) RETURNING id`,
      [station.id],
    );
    const hash = await hacherMotDePasse(MOT_DE_PASSE_DEMO);
    for (const [i, l] of LOUAGES.entries()) {
      const [louage] = await m.query(
        `INSERT INTO louage (immatriculation, ligne_id, arrive_a)
         VALUES ($1, $2, now() - make_interval(mins => $3)) RETURNING id`,
        [l.immatriculation, ligne.id, 30 - 10 * i],
      );
      await m.query(
        `INSERT INTO chauffeur (nom, telephone, mot_de_passe_hash, louage_id) VALUES ($1, $2, $3, $4)`,
        [l.chauffeur, l.telephone, hash, louage.id],
      );
    }
  });
  await ds.destroy();
  console.log(
    `Données de démonstration chargées. Chauffeurs : ${LOUAGES.map((l) => l.telephone).join(', ')} ; mot de passe : ${MOT_DE_PASSE_DEMO}`,
  );
}

await main();

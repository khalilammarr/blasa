import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Reservation } from '../domaine/index.js';

@Injectable()
export class ReservationRepository {
  constructor(private readonly ds: DataSource) {}

  creer(m: EntityManager, r: Omit<Reservation, 'id' | 'creeA' | 'depart' | 'voyageur'>) {
    return m.save(m.create(Reservation, r));
  }

  /**
   * Passe à EXPIREE les tenues dépassées et rend leurs places, en une seule instruction :
   * une tenue ne peut pas être expirée sans que ses places reviennent au départ.
   */
  async expirerTenues(maintenant: Date): Promise<{ reservations: number; departs: number }> {
    const [resultat] = (await this.ds.query(
      `WITH expirees AS (
         UPDATE reservation SET statut = 'EXPIREE'
          WHERE statut = 'TENUE' AND expire_a <= $1
      RETURNING depart_id, nb_places
       ), liberees AS (
         UPDATE depart d
            SET places_occupees = d.places_occupees - e.n,
                statut = CASE WHEN d.statut = 'COMPLET' THEN 'EN_CHARGEMENT' ELSE d.statut END
           FROM (SELECT depart_id, SUM(nb_places)::int AS n FROM expirees GROUP BY depart_id) e
          WHERE d.id = e.depart_id
      RETURNING d.id
       )
       SELECT (SELECT count(*) FROM expirees)::int AS reservations,
              (SELECT count(*) FROM liberees)::int AS departs`,
      [maintenant],
    )) as { reservations: number; departs: number }[];
    return resultat;
  }
}

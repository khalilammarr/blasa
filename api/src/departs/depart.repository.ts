import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Depart } from '../domaine/index.js';

@Injectable()
export class DepartRepository {
  /**
   * Prend n places en une seule requête. PostgreSQL verrouille la ligne et réévalue
   * la condition après toute écriture concurrente : deux demandes ne peuvent pas
   * obtenir la même place (correctif de BUG1, qui lisait puis écrivait le compteur).
   * Renvoie false si le départ est complet, parti ou inexistant.
   */
  async prendrePlaces(m: EntityManager, departId: number, n: number): Promise<boolean> {
    const resultat = await m
      .createQueryBuilder()
      .update(Depart)
      .set({
        placesOccupees: () => 'places_occupees + :n',
        statut: () => `CASE WHEN places_occupees + :n = capacite THEN 'COMPLET' ELSE statut END`,
      })
      .where('id = :departId', { departId })
      .andWhere(`statut = 'EN_CHARGEMENT'`)
      .andWhere('places_occupees + :n <= capacite', { n })
      .execute();
    return resultat.affected === 1;
  }
}

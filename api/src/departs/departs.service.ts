import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, IsNull, Not } from 'typeorm';
import { Chauffeur, Depart, Louage } from '../domaine/index.js';
import { positionDansLaFile } from './file-attente.js';

export interface VueDepart {
  id: number;
  ligne: string;
  louage: string;
  capacite: number;
  placesLibres: number;
  statut: Depart['statut'];
  rangDansLeTour: number;
  tarifMillimes: number;
}

export interface SituationChauffeur {
  nom: string;
  louage: string;
  ligne: string;
  positionDansLaFile: number | null;
  depart: VueDepart | null;
}

@Injectable()
export class DepartsService {
  constructor(private readonly ds: DataSource) {}

  /** US08 : seul le louage en tête du tour de rôle ouvre un départ, et jamais deux à la fois. */
  async ouvrir(chauffeurId: number): Promise<VueDepart> {
    const departId = await this.ds.transaction(async (m) => {
      const chauffeur = await this.chauffeur(m, chauffeurId);
      const louage = chauffeur.louage;
      // Les ouvertures d'une même ligne passent l'une après l'autre.
      await m.query('SELECT id FROM ligne WHERE id = $1 FOR UPDATE', [louage.ligneId]);

      const ouvert = await m.findOneBy(Depart, { louageId: louage.id, statut: Not('PARTI') });
      if (ouvert) {
        throw new ConflictException({
          message: 'Vous avez déjà un départ ouvert.',
          departId: ouvert.id,
        });
      }
      const position = positionDansLaFile(await this.file(m, louage.ligneId), louage.id);
      if (position === null) {
        throw new ConflictException({
          message: "Votre louage n'est pas dans la file du tour de rôle.",
          position: null,
        });
      }
      if (position > 1) {
        throw new ConflictException({
          message: `Votre louage est en position ${position} dans la file : attendez votre tour.`,
          position,
        });
      }
      const [{ rang }] = (await m.query(
        `SELECT COALESCE(MAX(rang_dans_le_tour), 0) + 1 AS rang
           FROM depart
          WHERE ligne_id = $1 AND ouvert_a >= date_trunc('day', now() AT TIME ZONE 'Africa/Tunis') AT TIME ZONE 'Africa/Tunis'`,
        [louage.ligneId],
      )) as { rang: number }[];
      await m.update(Louage, louage.id, { arriveA: null });
      const depart = await m.save(
        m.create(Depart, {
          ligneId: louage.ligneId,
          louageId: louage.id,
          capacite: louage.capacite,
          placesOccupees: 0,
          statut: 'EN_CHARGEMENT',
          rangDansLeTour: Number(rang),
        }),
      );
      return depart.id;
    });
    return this.consulter(departId);
  }

  async consulter(departId: number): Promise<VueDepart> {
    const depart = await this.ds.getRepository(Depart).findOne({
      where: { id: departId },
      relations: { ligne: { station: true }, louage: true },
    });
    if (!depart) {
      throw new NotFoundException('Départ introuvable.');
    }
    return vueDepart(depart);
  }

  async situation(chauffeurId: number): Promise<SituationChauffeur> {
    const chauffeur = await this.chauffeur(this.ds.manager, chauffeurId);
    const ouvert = await this.ds.getRepository(Depart).findOne({
      where: { louageId: chauffeur.louageId, statut: Not('PARTI') },
      relations: { ligne: { station: true }, louage: true },
    });
    return {
      nom: chauffeur.nom,
      louage: chauffeur.louage.immatriculation,
      ligne: nomLigne(chauffeur.louage.ligne),
      positionDansLaFile: positionDansLaFile(
        await this.file(this.ds.manager, chauffeur.louage.ligneId),
        chauffeur.louageId,
      ),
      depart: ouvert ? vueDepart(ouvert) : null,
    };
  }

  private async chauffeur(m: EntityManager, id: number): Promise<Chauffeur> {
    const chauffeur = await m.findOne(Chauffeur, {
      where: { id },
      relations: { louage: { ligne: { station: true } } },
    });
    if (!chauffeur) {
      throw new NotFoundException('Chauffeur introuvable.');
    }
    return chauffeur;
  }

  private async file(m: EntityManager, ligneId: number): Promise<number[]> {
    const louages = await m.find(Louage, {
      select: { id: true },
      where: { ligneId, arriveA: Not(IsNull()) },
      order: { arriveA: 'ASC', id: 'ASC' },
    });
    return louages.map((l) => l.id);
  }
}

function nomLigne(ligne: { station: { ville: string }; villeArrivee: string }): string {
  return `${ligne.station.ville} → ${ligne.villeArrivee}`;
}

function vueDepart(d: Depart): VueDepart {
  return {
    id: d.id,
    ligne: nomLigne(d.ligne),
    louage: d.louage.immatriculation,
    capacite: d.capacite,
    placesLibres: d.capacite - d.placesOccupees,
    statut: d.statut,
    rangDansLeTour: d.rangDansLeTour,
    tarifMillimes: d.ligne.tarifMillimes,
  };
}

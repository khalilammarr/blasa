import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DepartRepository } from '../departs/depart.repository.js';
import { Depart } from '../domaine/index.js';
import { ReservationRepository } from './reservation.repository.js';

export const DUREE_TENUE_MS = 5 * 60 * 1000;
export const PLACES_MAX_PAR_RESERVATION = 4;

export interface ReservationCreee {
  reservationId: number;
  departId: number;
  nbPlaces: number;
  montantMillimes: number;
  expireA: Date;
  placesLibres: number;
}

@Injectable()
export class ReservationService {
  constructor(
    private readonly ds: DataSource,
    private readonly departs: DepartRepository,
    private readonly reservations: ReservationRepository,
  ) {}

  /** UC2, première partie : tenir les places pendant 5 minutes (le paiement arrive avec US06). */
  async reserver(
    departId: number,
    nbPlaces: number,
    voyageurId: number,
    maintenant = new Date(),
  ): Promise<ReservationCreee> {
    if (!Number.isInteger(nbPlaces) || nbPlaces < 1 || nbPlaces > PLACES_MAX_PAR_RESERVATION) {
      throw new BadRequestException(
        `On réserve de 1 à ${PLACES_MAX_PAR_RESERVATION} places à la fois.`,
      );
    }
    return this.ds.transaction(async (m) => {
      // La prise de places et la création de la tenue sont validées ensemble, ou pas du tout.
      if (!(await this.departs.prendrePlaces(m, departId, nbPlaces))) {
        if (!(await m.existsBy(Depart, { id: departId }))) {
          throw new NotFoundException('Départ introuvable.');
        }
        throw new ConflictException('Complet : plus assez de places sur ce départ.');
      }
      const depart = await m.findOneOrFail(Depart, {
        where: { id: departId },
        relations: { ligne: true },
      });
      const reservation = await this.reservations.creer(m, {
        departId,
        voyageurId,
        nbPlaces,
        statut: 'TENUE',
        montantMillimes: nbPlaces * depart.ligne.tarifMillimes,
        expireA: new Date(maintenant.getTime() + DUREE_TENUE_MS),
      });
      return {
        reservationId: reservation.id,
        departId,
        nbPlaces,
        montantMillimes: reservation.montantMillimes,
        expireA: reservation.expireA,
        placesLibres: depart.capacite - depart.placesOccupees,
      };
    });
  }

  expirerTenues(maintenant: Date) {
    return this.reservations.expirerTenues(maintenant);
  }
}

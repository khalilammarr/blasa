import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { ReservationService } from './reservation.service.js';

@Injectable()
export class ExpirationTenuesTask {
  private readonly logger = new Logger(ExpirationTenuesTask.name);

  constructor(private readonly reservations: ReservationService) {}

  @Interval('expiration-tenues', 30_000)
  async executer(): Promise<void> {
    try {
      const { reservations, departs } = await this.reservations.expirerTenues(new Date());
      if (reservations > 0) {
        this.logger.log(
          `${reservations} tenue(s) expirée(s), places rendues sur ${departs} départ(s).`,
        );
      }
    } catch (erreur) {
      this.logger.error("Échec de l'expiration des tenues", erreur as Error);
    }
  }
}

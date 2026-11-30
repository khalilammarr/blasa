import { Module } from '@nestjs/common';
import { DepartsModule } from '../departs/departs.module.js';
import { ExpirationTenuesTask } from './expiration-tenues.task.js';
import { ReservationController } from './reservation.controller.js';
import { ReservationRepository } from './reservation.repository.js';
import { ReservationService } from './reservation.service.js';

@Module({
  imports: [DepartsModule],
  controllers: [ReservationController],
  providers: [ReservationService, ReservationRepository, ExpirationTenuesTask],
})
export class ReservationsModule {}

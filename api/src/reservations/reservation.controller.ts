import { Body, Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { Roles, UtilisateurCourant, type Utilisateur } from '../auth/roles.js';
import { ReserverDto } from './dto/reserver.dto.js';
import { ReservationService } from './reservation.service.js';

@Controller('departs/:departId/reservations')
export class ReservationController {
  constructor(private readonly service: ReservationService) {}

  /** 201 : places tenues ; 409 : complet ou départ parti ; 404 : départ inconnu. */
  @Post()
  @Roles('voyageur')
  reserver(
    @Param('departId', ParseIntPipe) departId: number,
    @Body() dto: ReserverDto,
    @UtilisateurCourant() u: Utilisateur,
  ) {
    return this.service.reserver(departId, dto.nbPlaces, u.id);
  }
}

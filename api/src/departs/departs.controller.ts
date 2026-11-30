import { Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { Roles, UtilisateurCourant, type Utilisateur } from '../auth/roles.js';
import { DepartsService } from './departs.service.js';

@Controller()
export class DepartsController {
  constructor(private readonly departs: DepartsService) {}

  @Post('departs')
  @Roles('chauffeur')
  ouvrir(@UtilisateurCourant() u: Utilisateur) {
    return this.departs.ouvrir(u.id);
  }

  @Get('departs/:id')
  consulter(@Param('id', ParseIntPipe) id: number) {
    return this.departs.consulter(id);
  }

  @Get('chauffeurs/moi')
  @Roles('chauffeur')
  situation(@UtilisateurCourant() u: Utilisateur) {
    return this.departs.situation(u.id);
  }
}

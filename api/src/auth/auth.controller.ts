import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { ConnexionChauffeurDto, SessionVoyageurDto } from './dto/connexion.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('chauffeurs/connexion')
  @HttpCode(200)
  connecterChauffeur(@Body() dto: ConnexionChauffeurDto) {
    return this.auth.connecterChauffeur(dto.telephone, dto.motDePasse);
  }

  @Post('voyageurs/session')
  @HttpCode(200)
  ouvrirSessionVoyageur(@Body() dto: SessionVoyageurDto) {
    return this.auth.ouvrirSessionVoyageur(dto.telephone);
  }
}

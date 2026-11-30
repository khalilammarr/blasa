import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { CLE_ROLES, Role, Utilisateur } from './roles.js';

interface Requete {
  headers: Record<string, string | undefined>;
  utilisateur?: Utilisateur;
}

@Injectable()
export class JetonGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(CLE_ROLES, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (!roles) {
      return true;
    }
    const requete = ctx.switchToHttp().getRequest<Requete>();
    const [type, jeton] = (requete.headers.authorization ?? '').split(' ');
    if (type !== 'Bearer' || !jeton) {
      throw new UnauthorizedException('Connexion requise.');
    }
    let charge: { sub: number; role: Role };
    try {
      charge = await this.jwt.verifyAsync(jeton);
    } catch {
      throw new UnauthorizedException('Session expirée ou invalide.');
    }
    if (!roles.includes(charge.role)) {
      throw new ForbiddenException('Action réservée à un autre profil.');
    }
    requete.utilisateur = { id: charge.sub, role: charge.role };
    return true;
  }
}

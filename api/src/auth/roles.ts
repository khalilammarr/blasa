import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

export type Role = 'chauffeur' | 'voyageur';

export interface Utilisateur {
  id: number;
  role: Role;
}

export const CLE_ROLES = 'roles';

/** Route réservée à ces rôles : 401 sans jeton valide, 403 avec un jeton d'un autre rôle. */
export const Roles = (...roles: Role[]) => SetMetadata(CLE_ROLES, roles);

export const UtilisateurCourant = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Utilisateur =>
    ctx.switchToHttp().getRequest<{ utilisateur: Utilisateur }>().utilisateur,
);

export interface Configuration {
  databaseUrl: string;
  jwtSecret: string;
  port: number;
  tachesPlanifiees: boolean;
}

export function lireConfiguration(env: NodeJS.ProcessEnv = process.env): Configuration {
  const production = env.NODE_ENV === 'production';
  const jwtSecret = env.JWT_SECRET ?? (production ? undefined : 'secret-de-developpement');
  if (!jwtSecret) {
    throw new Error('JWT_SECRET est obligatoire en production.');
  }
  return {
    databaseUrl: env.DATABASE_URL ?? 'postgres://blasa:blasa@localhost:5432/blasa',
    jwtSecret,
    port: Number(env.PORT ?? 3000),
    // Les tests déclenchent eux-mêmes l'expiration des tenues, avec une horloge choisie.
    tachesPlanifiees: env.NODE_ENV !== 'test',
  };
}

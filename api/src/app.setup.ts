import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Réglages communs à l'application et aux tests d'intégration. */
export function configurerApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableShutdownHooks();
  return app;
}

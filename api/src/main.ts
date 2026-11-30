import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurerApp } from './app.setup.js';
import { lireConfiguration } from './config.js';

async function bootstrap() {
  const app = configurerApp(await NestFactory.create(AppModule));
  await app.listen(lireConfiguration().port);
}
await bootstrap();

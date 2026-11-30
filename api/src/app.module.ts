import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { lireConfiguration } from './config.js';
import { optionsBase } from './database/options.js';
import { DepartsModule } from './departs/departs.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';
import { SanteController } from './sante.controller.js';

const config = lireConfiguration();

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...optionsBase(config.databaseUrl), migrationsRun: true }),
    ...(config.tachesPlanifiees ? [ScheduleModule.forRoot()] : []),
    AuthModule,
    DepartsModule,
    ReservationsModule,
  ],
  controllers: [SanteController],
})
export class AppModule {}

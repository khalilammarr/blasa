import { Module } from '@nestjs/common';
import { DepartRepository } from './depart.repository.js';
import { DepartsController } from './departs.controller.js';
import { DepartsService } from './departs.service.js';

@Module({
  controllers: [DepartsController],
  providers: [DepartsService, DepartRepository],
  exports: [DepartRepository],
})
export class DepartsModule {}

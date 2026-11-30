import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Controller('sante')
export class SanteController {
  constructor(private readonly ds: DataSource) {}

  @Get()
  async verifier() {
    await this.ds.query('SELECT 1');
    return { statut: 'ok' };
  }
}

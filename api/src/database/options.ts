import type { DataSourceOptions } from 'typeorm';
import { ENTITES } from '../domaine/index.js';
import { Initialisation1764460800000 } from './migrations/1764460800000-initialisation.js';

export function optionsBase(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITES,
    migrations: [Initialisation1764460800000],
    // Le schéma ne vient que des migrations : jamais de synchronisation automatique.
    synchronize: false,
  };
}

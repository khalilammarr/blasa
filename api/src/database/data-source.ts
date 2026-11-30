// Source de données de la CLI TypeORM : npx typeorm migration:run -d dist/database/data-source.js
import { DataSource } from 'typeorm';
import { lireConfiguration } from '../config.js';
import { optionsBase } from './options.js';

export default new DataSource(optionsBase(lireConfiguration().databaseUrl));

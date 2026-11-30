import { Chauffeur } from './chauffeur.entity.js';
import { Depart } from './depart.entity.js';
import { Ligne } from './ligne.entity.js';
import { Louage } from './louage.entity.js';
import { Reservation } from './reservation.entity.js';
import { Station } from './station.entity.js';
import { Voyageur } from './voyageur.entity.js';

export { Chauffeur, Depart, Ligne, Louage, Reservation, Station, Voyageur };

export const ENTITES = [Station, Ligne, Louage, Chauffeur, Voyageur, Depart, Reservation];

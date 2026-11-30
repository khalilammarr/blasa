import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Station } from './station.entity.js';

@Entity('ligne')
export class Ligne {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'station_id', type: 'int' })
  stationId: number;

  @ManyToOne(() => Station)
  @JoinColumn({ name: 'station_id' })
  station: Station;

  @Column({ name: 'ville_arrivee', type: 'varchar', length: 100 })
  villeArrivee: string;

  /** Tarif réglementé par place, en millimes (1 DT = 1000 millimes). */
  @Column({ name: 'tarif_millimes', type: 'int' })
  tarifMillimes: number;
}

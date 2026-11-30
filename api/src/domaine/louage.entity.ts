import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Ligne } from './ligne.entity.js';

@Entity('louage')
export class Louage {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  immatriculation: string;

  @Column({ type: 'int', default: 8 })
  capacite: number;

  @Column({ name: 'ligne_id', type: 'int' })
  ligneId: number;

  @ManyToOne(() => Ligne)
  @JoinColumn({ name: 'ligne_id' })
  ligne: Ligne;

  /** Heure d'entrée dans la file du tour de rôle ; null quand le louage n'attend pas. */
  @Column({ name: 'arrive_a', type: 'timestamptz', nullable: true })
  arriveA: Date | null;
}

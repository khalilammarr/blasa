import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Louage } from './louage.entity.js';

@Entity('chauffeur')
export class Chauffeur {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nom: string;

  @Column({ type: 'varchar', length: 20, unique: true })
  telephone: string;

  @Column({ name: 'mot_de_passe_hash', type: 'varchar', length: 200 })
  motDePasseHash: string;

  @Column({ name: 'echecs_connexion', type: 'int', default: 0 })
  echecsConnexion: number;

  @Column({ name: 'bloque_jusqua', type: 'timestamptz', nullable: true })
  bloqueJusqua: Date | null;

  @Column({ name: 'louage_id', type: 'int', unique: true })
  louageId: number;

  @OneToOne(() => Louage)
  @JoinColumn({ name: 'louage_id' })
  louage: Louage;
}

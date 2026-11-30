import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Ligne } from './ligne.entity.js';
import { Louage } from './louage.entity.js';

export type StatutDepart = 'EN_CHARGEMENT' | 'COMPLET' | 'PARTI';

/**
 * Invariant : places_occupees = places des réservations TENUE, CONFIRMEE, EMBARQUEE
 * (+ ventes à la station à partir du Sprint 3), et 0 <= places_occupees <= capacite.
 * La base le garantit : UPDATE conditionnel (DepartRepository) et contrainte CHECK.
 */
@Entity('depart')
export class Depart {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'ligne_id', type: 'int' })
  ligneId: number;

  @ManyToOne(() => Ligne)
  @JoinColumn({ name: 'ligne_id' })
  ligne: Ligne;

  @Column({ name: 'louage_id', type: 'int' })
  louageId: number;

  @ManyToOne(() => Louage)
  @JoinColumn({ name: 'louage_id' })
  louage: Louage;

  @Column({ type: 'int' })
  capacite: number;

  @Column({ name: 'places_occupees', type: 'int', default: 0 })
  placesOccupees: number;

  @Column({ type: 'varchar', length: 20, default: 'EN_CHARGEMENT' })
  statut: StatutDepart;

  @Column({ name: 'rang_dans_le_tour', type: 'int' })
  rangDansLeTour: number;

  @Column({ name: 'ouvert_a', type: 'timestamptz', default: () => 'now()' })
  ouvertA: Date;

  @Column({ name: 'parti_a', type: 'timestamptz', nullable: true })
  partiA: Date | null;
}

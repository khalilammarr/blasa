import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Depart } from './depart.entity.js';
import { Voyageur } from './voyageur.entity.js';

export type StatutReservation =
  'TENUE' | 'CONFIRMEE' | 'EMBARQUEE' | 'ANNULEE' | 'EXPIREE' | 'ABSENTE';

/** Statuts qui occupent des places dans le départ. */
export const STATUTS_OCCUPANT: StatutReservation[] = ['TENUE', 'CONFIRMEE', 'EMBARQUEE'];

@Entity('reservation')
export class Reservation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'depart_id', type: 'int' })
  departId: number;

  @ManyToOne(() => Depart)
  @JoinColumn({ name: 'depart_id' })
  depart: Depart;

  @Column({ name: 'voyageur_id', type: 'int' })
  voyageurId: number;

  @ManyToOne(() => Voyageur)
  @JoinColumn({ name: 'voyageur_id' })
  voyageur: Voyageur;

  @Column({ name: 'nb_places', type: 'int' })
  nbPlaces: number;

  @Column({ type: 'varchar', length: 20, default: 'TENUE' })
  statut: StatutReservation;

  @Column({ name: 'montant_millimes', type: 'int' })
  montantMillimes: number;

  @Column({ name: 'expire_a', type: 'timestamptz' })
  expireA: Date;

  @Column({ name: 'cree_a', type: 'timestamptz', default: () => 'now()' })
  creeA: Date;
}

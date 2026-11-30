import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('station')
export class Station {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nom: string;

  @Column({ type: 'varchar', length: 100 })
  ville: string;
}

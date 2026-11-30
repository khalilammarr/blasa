import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('voyageur')
export class Voyageur {
  @PrimaryGeneratedColumn()
  id: number;

  /** Numéro au format international (+216XXXXXXXX). */
  @Column({ type: 'varchar', length: 20, unique: true })
  telephone: string;
}

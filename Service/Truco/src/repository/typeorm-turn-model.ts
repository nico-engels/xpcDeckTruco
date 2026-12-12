import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';

// Uses import type to avoid circular references
import type { roundsModel } from '@app/repository/typeorm-round-model';

@Entity({
  name: 'turns',
})
export class turnsModel {
  @PrimaryGeneratedColumn()
  id?: number;

  @ManyToOne('rounds', 'turns')
  round?: roundsModel;

  @Column({
    type: 'int',
  })
  seq?: number;

  @Column({
    type: 'varchar',
  })
  player?: string;

  @Column({
    type: 'varchar',
  })
  cardOrAction?: string;

  @Column({
    type: 'datetime',
  })
  when?: Date;
}
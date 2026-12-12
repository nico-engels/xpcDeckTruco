import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

// Uses import type to avoid circular references
import type { roundsModel } from '@app/repository/typeorm-round-model';

@Entity({
  name: 'games',
})
export class gamesModel {
  @PrimaryGeneratedColumn()
  id?: number;

  @Column({
    type: 'varchar',
  })
  player1?: string;

  @Column({
    type: 'varchar',
  })
  player2?: string;

  @Column({
    type: 'int',
  })
  player1Score?: number;

  @Column({
    type: 'int',
  })
  player2Score?: number;

  @CreateDateColumn()
  startPlay?: Date;

  @UpdateDateColumn()
  lastPlay?: Date;

  @Column({
    nullable: true,
    type: 'datetime',
  })
  endPlay?: Date;

  @OneToMany('rounds', 'game')
  rounds?: roundsModel[];

  @Column({
    nullable: true,
    type: 'varchar',
  })
  winnerPlayer?: string;
}

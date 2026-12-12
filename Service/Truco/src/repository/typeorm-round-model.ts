import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';

// Uses import type to avoid circular references
import type { gamesModel } from '@app/repository/typeorm-game-model';
import type { turnsModel } from '@app/repository/typeorm-turn-model';

@Entity({
  name: 'rounds',
})
export class roundsModel {
  @PrimaryGeneratedColumn()
  id?: number;

  @ManyToOne('games', 'rounds')
  game?: gamesModel;

  @Column({
    type: 'int',
  })
  seq?: number;

  @Column({
    type: 'varchar',
  })
  player1Cards?: string;

  @Column({
    type: 'varchar',
  })
  player2Cards?: string;

  @Column({
    type: 'varchar',
  })
  trumpCard?: string;

  @Column({
    type: 'varchar',
  })
  starterPlayer?: string;

  @Column({
    type: 'boolean',
    nullable: true,
  })
  finished?: boolean;

  @Column({
    nullable: true,
    type: 'varchar',
  })
  winnerPlayer?: string;

  @Column({
    nullable: true,
    type: 'int',
  })
  score?: number;

  @OneToMany('turns', 'round')
  turns?: turnsModel[];
}
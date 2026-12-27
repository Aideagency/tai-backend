import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { UserEntity } from './user.entity';

export enum LifeStage {
  YOUNG_ADULT = 'YOUNG_ADULT',
  SINGLE_OR_DATING = 'SINGLE_OR_DATING',
  ENGAGED = 'ENGAGED',
  MARRIED = 'MARRIED',
  SINGLE_PARENT = 'SINGLE_PARENT',
}

export enum RelationshipStage {
  SINGLE = 'SINGLE',
  DATING = 'DATING',
  ENGAGED = 'ENGAGED',
}

export enum GrowthGoal {
  GROW = 'GROW',
  RECONNECT = 'RECONNECT',
  REPAIR = 'REPAIR',
}

export type YoungAdultAnswers = { age: number; stage?: string };
export type RelationshipAnswers = {
  relationshipStage: RelationshipStage;
  relationshipGoals: string;
  values: string;
  expectations: string;
};
export type MarriedAnswers = {
  yearsMarried: number;
  childrenCount: number;
  stage?: string;
  goal: GrowthGoal;
};
export type SingleParentAnswers = {
  childrenCount: number;
  stage?: string;
  goal: GrowthGoal;
};
export type OnboardingAnswers =
  | YoungAdultAnswers
  | RelationshipAnswers
  | MarriedAnswers
  | SingleParentAnswers;

@Entity({ name: 'user_onboarding' })
export class UserOnboardingEntity extends CustomEntity {
  @Column({ name: 'user_id' })
  userId: number;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'enum', enum: LifeStage })
  lifeStage: LifeStage;

  @Column({ type: 'jsonb' })
  answers: OnboardingAnswers;

  @Column({ type: 'boolean', default: false })
  shareAnswersWithPartner: boolean;

  @Column({ type: 'timestamp' })
  completedAt: Date;
}

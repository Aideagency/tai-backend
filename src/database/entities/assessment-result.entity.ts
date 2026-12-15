import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { UserEntity } from './user.entity';
import { AssessmentEntity } from './assessment.entity';
import {
  AssessmentAnswers,
  DimensionScore,
} from 'src/assessments/assessment-scoring';

@Entity({ name: 'assessment_results' })
@Index(['userId', 'assessmentId'])
export class AssessmentResultEntity extends CustomEntity {
  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'assessment_id' })
  assessmentId: number;

  @ManyToOne(() => AssessmentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment: AssessmentEntity;

  @Column({ type: 'jsonb' })
  answers: AssessmentAnswers;

  @Column({ type: 'jsonb' })
  scores: DimensionScore[];
}

import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { CourseEntity, PublishStatus } from './course.entity';
import { LifeStage } from './user-onboarding.entity';
import {
  AssessmentDimension,
  AssessmentQuestion,
} from 'src/assessments/assessment-scoring';

@Entity({ name: 'assessments' })
@Index(['status', 'lifeStage'])
export class AssessmentEntity extends CustomEntity {
  @Column({ type: 'varchar', length: 180 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'enum', enum: LifeStage, nullable: true })
  lifeStage: LifeStage | null;

  @Column({ name: 'course_id', type: 'int', nullable: true })
  courseId: number | null;

  @ManyToOne(() => CourseEntity, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: CourseEntity | null;

  @Column({ type: 'enum', enum: PublishStatus, default: PublishStatus.DRAFT })
  status: PublishStatus;

  @Column({ type: 'jsonb' })
  dimensions: AssessmentDimension[];

  @Column({ type: 'jsonb' })
  questions: AssessmentQuestion[];
}

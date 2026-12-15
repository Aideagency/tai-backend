import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { CourseEntity } from './course.entity';
import { LifeStage } from './user-onboarding.entity';

@Entity({ name: 'learning_path_courses' })
@Index(['lifeStage', 'courseId'], { unique: true })
export class LearningPathCourseEntity extends CustomEntity {
  @Column({ type: 'enum', enum: LifeStage })
  lifeStage: LifeStage;

  @Column({ name: 'course_id' })
  courseId: number;

  @ManyToOne(() => CourseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: CourseEntity;

  @Column({ type: 'int' })
  position: number;
}

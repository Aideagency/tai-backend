import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { CourseEntity } from './course.entity';
import { UserEntity } from './user.entity';

@Entity({ name: 'course_certificates' })
@Unique('UQ_course_certificates_user_course', ['userId', 'courseId'])
export class CourseCertificateEntity extends CustomEntity {
  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ name: 'course_id' })
  courseId: number;

  @ManyToOne(() => CourseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: CourseEntity;

  @Column({ type: 'uuid', unique: true })
  code: string;
}

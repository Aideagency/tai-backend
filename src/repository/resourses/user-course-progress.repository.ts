// src/repository/courses/user-course-progress.repository.ts
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import {
  UserCourseProgressEntity,
  CourseStatus,
} from 'src/database/entities/user-course-progress.entity';
import {
  CourseEntity,
  PublishStatus,
} from 'src/database/entities/course.entity';
import {
  LessonProgressStatus,
  UserLessonProgressEntity,
} from 'src/database/entities/user-lesson-progress.entity';

@Injectable()
export class UserCourseProgressRepository extends BaseRepository<
  UserCourseProgressEntity,
  Repository<UserCourseProgressEntity>
> {
  protected logger = new Logger(UserCourseProgressRepository.name);

  constructor(
    @InjectRepository(UserCourseProgressEntity)
    repo: Repository<UserCourseProgressEntity>,
    @InjectRepository(CourseEntity)
    private readonly courseRepo: Repository<CourseEntity>,
    private readonly dataSource: DataSource,
  ) {
    super(repo);
  }

  async enrollIfNotExists(userId: number, courseId: number) {
    const course = await this.courseRepo.findOne({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');

    // optional: only allow enroll if published
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not available');
    }

    const existing = await this.repository.findOne({
      where: { userId, courseId },
    });
    if (existing) return existing;

    return this.dataSource.transaction(async (manager) => {
      const now = new Date();

      const row = manager.create(UserCourseProgressEntity, {
        user: { id: userId } as any,
        userId,
        course: { id: courseId } as any,
        courseId,
        status: CourseStatus.IN_PROGRESS,
        progressPercent: 0,
        startedAt: now,
        lastAccessedAt: now,
      });

      return manager.save(UserCourseProgressEntity, row);
    });
  }

  async touchLastAccess(userId: number, courseId: number) {
    await this.repository.update(
      { userId, courseId },
      { lastAccessedAt: new Date() },
    );
  }

  async findRow(
    userId: number,
    courseId: number,
  ): Promise<UserCourseProgressEntity | null> {
    return this.repository.findOne({ where: { userId, courseId } });
  }

  async completedLessonIds(courseProgressId: number): Promise<number[]> {
    const rows = await this.dataSource
      .getRepository(UserLessonProgressEntity)
      .createQueryBuilder('lp')
      .select('lp.lesson_id', 'lessonId')
      .where('lp.course_progress_id = :courseProgressId', { courseProgressId })
      .andWhere('lp.status = :status', {
        status: LessonProgressStatus.COMPLETED,
      })
      .getRawMany<{ lessonId: number }>();

    return rows.map((row) => Number(row.lessonId));
  }

  async recordLesson(
    userId: number,
    courseId: number,
    lessonId: number,
    completed: boolean,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const now = new Date();

      const row =
        (await manager.findOne(UserCourseProgressEntity, {
          where: { userId, courseId },
        })) ??
        manager.create(UserCourseProgressEntity, {
          user: { id: userId },
          userId,
          courseId,
          status: CourseStatus.IN_PROGRESS,
          progressPercent: 0,
          startedAt: now,
        });

      if (row.status === CourseStatus.NOT_STARTED) {
        row.status = CourseStatus.IN_PROGRESS;
        row.startedAt = row.startedAt ?? now;
      }
      row.lastLessonId = lessonId;
      row.lastAccessedAt = now;
      const saved = await manager.save(UserCourseProgressEntity, row);

      if (!completed) return;

      const where = {
        courseProgressId: String(saved.id),
        lessonId: String(lessonId),
      };
      const existing = await manager.findOne(UserLessonProgressEntity, {
        where,
      });

      await manager.save(
        UserLessonProgressEntity,
        existing
          ? manager.merge(UserLessonProgressEntity, existing, {
              status: LessonProgressStatus.COMPLETED,
              progressPercent: 100,
              lastAccessedAt: now,
              completedAt: existing.completedAt ?? now,
            })
          : manager.create(UserLessonProgressEntity, {
              ...where,
              userId: String(userId),
              user: { id: userId },
              userCourseProgress: { id: saved.id },
              lesson: { id: lessonId },
              status: LessonProgressStatus.COMPLETED,
              progressPercent: 100,
              startedAt: now,
              lastAccessedAt: now,
              completedAt: now,
            }),
      );
    });
  }

  async updateSummary(
    userId: number,
    courseId: number,
    progressPercent: number,
    isComplete: boolean,
  ): Promise<void> {
    const row = await this.findRow(userId, courseId);
    if (!row) throw new NotFoundException('Course progress not found');

    row.progressPercent = progressPercent;
    row.status = isComplete ? CourseStatus.COMPLETED : CourseStatus.IN_PROGRESS;
    row.completedAt = isComplete ? (row.completedAt ?? new Date()) : null;
    await this.repository.save(row);
  }
}

import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CourseStatus } from 'src/database/entities/user-course-progress.entity';
import { CourseRepository } from 'src/repository/resourses/course.repository';
import { UserCourseProgressRepository } from 'src/repository/resourses/user-course-progress.repository';
import { CourseProgressView, toCourseProgress } from './course-progress';

@Injectable()
export class CourseProgressService {
  constructor(
    private readonly courseRepo: CourseRepository,
    private readonly progressRepo: UserCourseProgressRepository,
  ) {}

  async get(
    userId: number,
    courseId: number,
  ): Promise<{ progress: CourseProgressView }> {
    const lessonIds = await this.accessibleLessonIds(userId, courseId);
    return { progress: await this.progressFor(userId, courseId, lessonIds) };
  }

  async openLesson(
    userId: number,
    courseId: number,
    lessonId: number,
  ): Promise<{ progress: CourseProgressView }> {
    const lessonIds = await this.accessibleLessonIds(
      userId,
      courseId,
      lessonId,
    );
    await this.progressRepo.recordLesson(userId, courseId, lessonId, false);
    return { progress: await this.progressFor(userId, courseId, lessonIds) };
  }

  async completeLesson(
    userId: number,
    courseId: number,
    lessonId: number,
  ): Promise<{ progress: CourseProgressView }> {
    const lessonIds = await this.accessibleLessonIds(
      userId,
      courseId,
      lessonId,
    );
    await this.progressRepo.recordLesson(userId, courseId, lessonId, true);

    const progress = await this.progressFor(userId, courseId, lessonIds);
    await this.progressRepo.updateSummary(
      userId,
      courseId,
      progress.progressPercent,
      progress.status === CourseStatus.COMPLETED,
    );
    return { progress };
  }

  async progressFor(
    userId: number,
    courseId: number,
    orderedLessonIds: number[],
  ): Promise<CourseProgressView> {
    const row = await this.progressRepo.findRow(userId, courseId);
    const completed = row
      ? await this.progressRepo.completedLessonIds(row.id)
      : [];
    return toCourseProgress(orderedLessonIds, row, completed);
  }

  private async accessibleLessonIds(
    userId: number,
    courseId: number,
    lessonId?: number,
  ): Promise<number[]> {
    const { course, isActive } = await this.courseRepo.getFullCourseForUser(
      courseId,
      userId,
    );
    if (!isActive) {
      throw new ForbiddenException(
        'You need to enroll in this course to access its content',
      );
    }

    const lessonIds = (course.lessons ?? []).map((lesson) => lesson.id);
    if (lessonId !== undefined && !lessonIds.includes(lessonId)) {
      throw new NotFoundException('Lesson not found in this course');
    }
    return lessonIds;
  }
}

import { Injectable } from '@nestjs/common';
import { CourseStatus } from 'src/database/entities/user-course-progress.entity';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';
import { CourseProgressService } from 'src/courses/course-progress.service';
import { CourseProgressView } from 'src/courses/course-progress';
import { CourseAccessRepository } from 'src/repository/resourses/course-access.repository';
import { LearningPathRepository } from 'src/repository/resourses/learning-path.repository';
import { LessonRepository } from 'src/repository/resourses/lesson.repository';
import { OnboardingRepository } from 'src/repository/onboarding/onboarding.repository';

type PathCourse = {
  position: number;
  course: {
    id: number;
    title: string;
    thumbnailUrl: string | null;
    isFree: boolean;
    price: string | null;
    currency: string;
    lessonCount: number;
  };
  isEnrolled: boolean;
  isActive: boolean;
  progress: CourseProgressView;
};

@Injectable()
export class LearningPathService {
  constructor(
    private readonly onboardingRepo: OnboardingRepository,
    private readonly pathRepo: LearningPathRepository,
    private readonly lessonRepo: LessonRepository,
    private readonly accessRepo: CourseAccessRepository,
    private readonly progressService: CourseProgressService,
  ) {}

  async getMine(userId: number): Promise<{
    lifeStage: LifeStage | null;
    courses: PathCourse[];
    next: PathCourse | null;
  }> {
    const onboarding = await this.onboardingRepo.findForUser(userId);
    if (!onboarding) return { lifeStage: null, courses: [], next: null };

    const entries = await this.pathRepo.listPublishedForStage(
      onboarding.lifeStage,
    );
    const lessonsByCourse = await this.lessonRepo.orderedLessonIdsByCourse(
      entries.map((entry) => entry.courseId),
    );

    const courses = await Promise.all(
      entries.map(async ({ position, course }): Promise<PathCourse> => {
        const lessonIds = lessonsByCourse.get(course.id);
        const access = await this.accessRepo.findByUserAndCourse(
          userId,
          course.id,
        );
        return {
          position,
          course: {
            id: course.id,
            title: course.title,
            thumbnailUrl: course.thumbnailUrl ?? null,
            isFree: course.isFree,
            price: course.price === null ? null : String(course.price),
            currency: course.currency,
            lessonCount: lessonIds.length,
          },
          isEnrolled: Boolean(access),
          isActive: await this.accessRepo.hasActiveAccess(userId, course.id),
          progress: await this.progressService.progressFor(
            userId,
            course.id,
            lessonIds,
          ),
        };
      }),
    );

    return {
      lifeStage: onboarding.lifeStage,
      courses,
      next:
        courses.find(
          (entry) => entry.progress.status !== CourseStatus.COMPLETED,
        ) ?? null,
    };
  }
}

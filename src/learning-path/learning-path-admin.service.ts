import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PublishStatus } from 'src/database/entities/course.entity';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';
import { CourseRepository } from 'src/repository/resourses/course.repository';
import { LearningPathRepository } from 'src/repository/resourses/learning-path.repository';

export const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
  [LifeStage.YOUNG_ADULT]: 'Young Adults',
  [LifeStage.SINGLE_OR_DATING]: 'Single or Dating',
  [LifeStage.ENGAGED]: 'Engaged',
  [LifeStage.MARRIED]: 'Married',
  [LifeStage.SINGLE_PARENT]: 'Single Parents',
};

type PathEntryView = {
  id: number;
  position: number;
  course: { id: number; title: string; status: PublishStatus };
};

@Injectable()
export class LearningPathAdminService {
  constructor(
    private readonly pathRepo: LearningPathRepository,
    private readonly courseRepo: CourseRepository,
  ) {}

  async overview(): Promise<{
    paths: { lifeStage: LifeStage; label: string; entries: PathEntryView[] }[];
    publishedCourses: { id: number; title: string }[];
  }> {
    const entries = await this.pathRepo.listAll();
    const published = await this.courseRepo.list({
      status: PublishStatus.PUBLISHED,
      pageSize: 1000,
      orderBy: 'title',
      orderDir: 'ASC',
    });

    return {
      paths: Object.values(LifeStage).map((lifeStage) => ({
        lifeStage,
        label: LIFE_STAGE_LABELS[lifeStage],
        entries: entries
          .filter((entry) => entry.lifeStage === lifeStage)
          .map((entry) => ({
            id: entry.id,
            position: entry.position,
            course: {
              id: entry.course.id,
              title: entry.course.title,
              status: entry.course.status,
            },
          })),
      })),
      publishedCourses: published.items
        .filter((course) => !course.deleted)
        .map((course) => ({ id: course.id, title: course.title })),
    };
  }

  async add(lifeStage: LifeStage, courseId: number) {
    const course = await this.courseRepo.findOne({ id: courseId });
    if (!course || course.deleted)
      throw new NotFoundException('Course not found');
    if (course.status !== PublishStatus.PUBLISHED) {
      throw new BadRequestException(
        'Only published courses can be added to a path',
      );
    }
    if (await this.pathRepo.exists(lifeStage, courseId)) {
      throw new ConflictException('This course is already in that path');
    }

    const entry = await this.pathRepo.append(lifeStage, courseId);
    return {
      entry: { id: entry.id, lifeStage, courseId, position: entry.position },
    };
  }

  async remove(entryId: number) {
    const entry = await this.pathRepo.findEntry(entryId);
    if (!entry) throw new NotFoundException('Path entry not found');
    await this.pathRepo.removeAndCompact(entry);
    return { message: 'Removed from path' };
  }

  async move(entryId: number, direction: 'up' | 'down') {
    const entry = await this.pathRepo.findEntry(entryId);
    if (!entry) throw new NotFoundException('Path entry not found');
    if (!(await this.pathRepo.swapWithNeighbour(entry, direction))) {
      throw new BadRequestException(
        `Course is already at the ${direction === 'up' ? 'top' : 'bottom'}`,
      );
    }
    return { message: 'Moved' };
  }
}

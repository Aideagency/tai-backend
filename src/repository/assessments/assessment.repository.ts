import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { AssessmentEntity } from 'src/database/entities/assessment.entity';
import { PublishStatus } from 'src/database/entities/course.entity';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';

@Injectable()
export class AssessmentRepository extends BaseRepository<
  AssessmentEntity,
  Repository<AssessmentEntity>
> {
  protected logger = new Logger(AssessmentRepository.name);

  constructor(
    @InjectRepository(AssessmentEntity) repo: Repository<AssessmentEntity>,
  ) {
    super(repo);
  }

  async findPublished(id: number): Promise<AssessmentEntity | null> {
    return this.repository.findOne({
      where: { id, status: PublishStatus.PUBLISHED },
    });
  }

  async listPublishedForCourse(courseId: number): Promise<AssessmentEntity[]> {
    return this.repository.find({
      where: { courseId, status: PublishStatus.PUBLISHED },
      order: { id: 'ASC' },
    });
  }

  async listPublishedForLifeStage(
    lifeStage: LifeStage | null,
  ): Promise<AssessmentEntity[]> {
    const general = { courseId: IsNull(), status: PublishStatus.PUBLISHED };
    return this.repository.find({
      where: lifeStage
        ? [
            { ...general, lifeStage: IsNull() },
            { ...general, lifeStage },
          ]
        : { ...general, lifeStage: IsNull() },
      order: { id: 'ASC' },
    });
  }
}

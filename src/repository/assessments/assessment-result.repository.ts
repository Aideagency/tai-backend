import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { AssessmentResultEntity } from 'src/database/entities/assessment-result.entity';

@Injectable()
export class AssessmentResultRepository extends BaseRepository<
  AssessmentResultEntity,
  Repository<AssessmentResultEntity>
> {
  protected logger = new Logger(AssessmentResultRepository.name);

  constructor(
    @InjectRepository(AssessmentResultEntity)
    repo: Repository<AssessmentResultEntity>,
  ) {
    super(repo);
  }

  async latestForUser(
    userId: number,
    assessmentIds: number[],
  ): Promise<Map<number, AssessmentResultEntity>> {
    if (assessmentIds.length === 0) return new Map();
    const rows = await this.repository.find({
      where: { userId, assessmentId: In(assessmentIds) },
      order: { createdAt: 'DESC' },
    });
    const latest = new Map<number, AssessmentResultEntity>();
    rows.forEach((row) => {
      if (!latest.has(row.assessmentId)) latest.set(row.assessmentId, row);
    });
    return latest;
  }

  async record(
    result: Pick<
      AssessmentResultEntity,
      'userId' | 'assessmentId' | 'answers' | 'scores'
    >,
  ): Promise<AssessmentResultEntity> {
    return this.repository.save(this.repository.create(result));
  }
}

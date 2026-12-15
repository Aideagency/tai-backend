import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { LearningPathCourseEntity } from 'src/database/entities/learning-path-course.entity';
import { LifeStage } from 'src/database/entities/user-onboarding.entity';
import { PublishStatus } from 'src/database/entities/course.entity';

@Injectable()
export class LearningPathRepository extends BaseRepository<
  LearningPathCourseEntity,
  Repository<LearningPathCourseEntity>
> {
  protected logger = new Logger(LearningPathRepository.name);

  constructor(
    @InjectRepository(LearningPathCourseEntity)
    repo: Repository<LearningPathCourseEntity>,
    private readonly dataSource: DataSource,
  ) {
    super(repo);
  }

  async listAll(): Promise<LearningPathCourseEntity[]> {
    return this.repository.find({
      relations: { course: true },
      order: { lifeStage: 'ASC', position: 'ASC' },
    });
  }

  async listPublishedForStage(
    lifeStage: LifeStage,
  ): Promise<LearningPathCourseEntity[]> {
    return this.repository
      .createQueryBuilder('p')
      .innerJoinAndSelect('p.course', 'c')
      .where('p.lifeStage = :lifeStage', { lifeStage })
      .andWhere('c.status = :published', { published: PublishStatus.PUBLISHED })
      .andWhere('c.deleted = false')
      .orderBy('p.position', 'ASC')
      .getMany();
  }

  async findEntry(id: number): Promise<LearningPathCourseEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async exists(lifeStage: LifeStage, courseId: number): Promise<boolean> {
    return this.repository.exists({ where: { lifeStage, courseId } });
  }

  async append(
    lifeStage: LifeStage,
    courseId: number,
  ): Promise<LearningPathCourseEntity> {
    const last = await this.repository.findOne({
      where: { lifeStage },
      order: { position: 'DESC' },
    });

    return this.repository.save(
      this.repository.create({
        lifeStage,
        courseId,
        position: (last?.position ?? 0) + 1,
      }),
    );
  }

  async removeAndCompact(entry: LearningPathCourseEntity): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(LearningPathCourseEntity, { id: entry.id });
      await manager
        .createQueryBuilder()
        .update(LearningPathCourseEntity)
        .set({ position: () => 'position - 1' })
        .where('lifeStage = :lifeStage', { lifeStage: entry.lifeStage })
        .andWhere('position > :position', { position: entry.position })
        .execute();
    });
  }

  async swapWithNeighbour(
    entry: LearningPathCourseEntity,
    direction: 'up' | 'down',
  ): Promise<boolean> {
    const neighbour = await this.repository.findOne({
      where: {
        lifeStage: entry.lifeStage,
        position: entry.position + (direction === 'up' ? -1 : 1),
      },
    });
    if (!neighbour) return false;

    await this.dataSource.transaction(async (manager) => {
      await manager.update(
        LearningPathCourseEntity,
        { id: entry.id },
        { position: neighbour.position },
      );
      await manager.update(
        LearningPathCourseEntity,
        { id: neighbour.id },
        { position: entry.position },
      );
    });
    return true;
  }
}

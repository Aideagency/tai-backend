import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { AppContentEntity } from 'src/database/entities/app-content.entity';

@Injectable()
export class AppContentRepository extends BaseRepository<
  AppContentEntity,
  Repository<AppContentEntity>
> {
  protected logger = new Logger(AppContentRepository.name);

  constructor(
    @InjectRepository(AppContentEntity)
    repo: Repository<AppContentEntity>,
  ) {
    super(repo);
  }

  async findByKeys(keys: string[]): Promise<AppContentEntity[]> {
    return this.repository.find({ where: { key: In(keys) } });
  }

  async updateValues(values: Record<string, string>): Promise<void> {
    await this.repository.manager.transaction(async (manager) => {
      for (const [key, value] of Object.entries(values)) {
        const result = await manager.update(
          AppContentEntity,
          { key },
          { value },
        );
        if (result.affected !== 1) {
          throw new Error(
            `app_content row "${key}" is missing; run the migrations`,
          );
        }
      }
    });
  }
}

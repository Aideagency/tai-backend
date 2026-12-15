import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { UserPreferencesEntity } from 'src/database/entities/user-preferences.entity';

@Injectable()
export class UserPreferencesRepository extends BaseRepository<
  UserPreferencesEntity,
  Repository<UserPreferencesEntity>
> {
  protected logger = new Logger(UserPreferencesRepository.name);

  constructor(
    @InjectRepository(UserPreferencesEntity)
    repo: Repository<UserPreferencesEntity>,
  ) {
    super(repo);
  }

  async findForUser(userId: number): Promise<UserPreferencesEntity | null> {
    return this.repository.findOne({ where: { userId } });
  }

  async findForUsers(userIds: number[]): Promise<UserPreferencesEntity[]> {
    if (userIds.length === 0) return [];
    return this.repository.find({ where: { userId: In(userIds) } });
  }

  async upsertForUser(
    values: Pick<
      UserPreferencesEntity,
      | 'userId'
      | 'referralSource'
      | 'referralSourceOther'
      | 'optOutHubs'
      | 'optOutPrayerWall'
      | 'optOutChallenges'
    >,
  ): Promise<UserPreferencesEntity> {
    await this.repository.upsert(values, ['userId']);
    return this.repository.findOneOrFail({ where: { userId: values.userId } });
  }
}

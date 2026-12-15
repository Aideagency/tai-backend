import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepository } from '../base.repository';
import { UserOnboardingEntity } from 'src/database/entities/user-onboarding.entity';

@Injectable()
export class OnboardingRepository extends BaseRepository<
  UserOnboardingEntity,
  Repository<UserOnboardingEntity>
> {
  protected logger = new Logger(OnboardingRepository.name);

  constructor(
    @InjectRepository(UserOnboardingEntity)
    repo: Repository<UserOnboardingEntity>,
  ) {
    super(repo);
  }

  async findForUser(userId: number): Promise<UserOnboardingEntity | null> {
    return this.repository.findOne({ where: { userId } });
  }

  async persist(entity: UserOnboardingEntity): Promise<UserOnboardingEntity> {
    return this.repository.save(entity);
  }

  build(values: Partial<UserOnboardingEntity>): UserOnboardingEntity {
    return this.repository.create(values);
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  LifeStage,
  OnboardingAnswers,
  UserOnboardingEntity,
} from 'src/database/entities/user-onboarding.entity';
import { OnboardingRepository } from 'src/repository/onboarding/onboarding.repository';
import {
  UpdateOnboardingPrivacyDto,
  UpsertOnboardingDto,
} from './dtos/onboarding.dto';
import { validateOnboardingAnswers } from './onboarding-answers';

export type OnboardingView = {
  lifeStage: LifeStage;
  answers: OnboardingAnswers;
  shareAnswersWithPartner: boolean;
  completedAt: Date;
  updatedAt: Date;
};

export const toOnboardingView = (
  entity: UserOnboardingEntity,
): OnboardingView => ({
  lifeStage: entity.lifeStage,
  answers: entity.answers,
  shareAnswersWithPartner: entity.shareAnswersWithPartner,
  completedAt: entity.completedAt,
  updatedAt: entity.updatedAt,
});

@Injectable()
export class OnboardingService {
  constructor(private readonly onboardingRepo: OnboardingRepository) {}

  async getMine(
    userId: number,
  ): Promise<{ onboarding: OnboardingView | null }> {
    const entity = await this.onboardingRepo.findForUser(userId);
    return { onboarding: entity ? toOnboardingView(entity) : null };
  }

  async upsertMine(
    userId: number,
    dto: UpsertOnboardingDto,
  ): Promise<{ onboarding: OnboardingView }> {
    const result = validateOnboardingAnswers(dto.lifeStage, dto.answers);
    if (!('answers' in result)) throw new BadRequestException(result.errors);

    const entity =
      (await this.onboardingRepo.findForUser(userId)) ??
      this.onboardingRepo.build({ userId, completedAt: new Date() });

    entity.lifeStage = dto.lifeStage;
    entity.answers = result.answers;
    entity.shareAnswersWithPartner = dto.shareAnswersWithPartner;

    const saved = await this.onboardingRepo.persist(entity);
    return { onboarding: toOnboardingView(saved) };
  }

  async updatePrivacy(
    userId: number,
    dto: UpdateOnboardingPrivacyDto,
  ): Promise<{ onboarding: OnboardingView }> {
    const entity = await this.onboardingRepo.findForUser(userId);
    if (!entity) throw new NotFoundException('Complete onboarding first');

    entity.shareAnswersWithPartner = dto.shareAnswersWithPartner;
    const saved = await this.onboardingRepo.persist(entity);
    return { onboarding: toOnboardingView(saved) };
  }
}

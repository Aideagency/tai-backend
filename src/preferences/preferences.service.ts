import { Injectable } from '@nestjs/common';
import {
  REFERRAL_SOURCE_LABELS,
  ReferralSource,
  UserPreferencesEntity,
} from 'src/database/entities/user-preferences.entity';
import { UserPreferencesRepository } from 'src/repository/preferences/user-preferences.repository';
import { UpdatePreferencesDto } from './dtos/update-preferences.dto';
import { resolveReferral } from './referral';

export type PreferencesView = {
  referralSource: ReferralSource | null;
  referralSourceOther: string | null;
  optOutHubs: boolean;
  optOutPrayerWall: boolean;
  optOutChallenges: boolean;
};

const NEVER_SET: PreferencesView = {
  referralSource: null,
  referralSourceOther: null,
  optOutHubs: false,
  optOutPrayerWall: false,
  optOutChallenges: false,
};

const toView = (entity: UserPreferencesEntity): PreferencesView => ({
  referralSource: entity.referralSource,
  referralSourceOther: entity.referralSourceOther,
  optOutHubs: entity.optOutHubs,
  optOutPrayerWall: entity.optOutPrayerWall,
  optOutChallenges: entity.optOutChallenges,
});

@Injectable()
export class PreferencesService {
  constructor(private readonly preferencesRepo: UserPreferencesRepository) {}

  async getMine(userId: number): Promise<{ preferences: PreferencesView }> {
    const entity = await this.preferencesRepo.findForUser(userId);
    return { preferences: entity ? toView(entity) : NEVER_SET };
  }

  async updateMine(
    userId: number,
    dto: UpdatePreferencesDto,
  ): Promise<{ preferences: PreferencesView }> {
    const { preferences: current } = await this.getMine(userId);
    const saved = await this.preferencesRepo.upsertForUser({
      userId,
      ...resolveReferral(current, dto),
      optOutHubs: dto.optOutHubs ?? current.optOutHubs,
      optOutPrayerWall: dto.optOutPrayerWall ?? current.optOutPrayerWall,
      optOutChallenges: dto.optOutChallenges ?? current.optOutChallenges,
    });
    return { preferences: toView(saved) };
  }

  async referralAnswersFor(userIds: number[]): Promise<Map<number, string>> {
    const rows = await this.preferencesRepo.findForUsers(userIds);
    const answers = new Map<number, string>();
    for (const row of rows) {
      if (row.referralSource === null) continue;
      answers.set(
        row.userId,
        row.referralSource === ReferralSource.OTHER
          ? `Other: ${row.referralSourceOther}`
          : REFERRAL_SOURCE_LABELS[row.referralSource],
      );
    }
    return answers;
  }
}

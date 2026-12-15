import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { CustomEntity } from './custom.entity';
import { UserEntity } from './user.entity';

export enum ReferralSource {
  SOCIAL_MEDIA = 'SOCIAL_MEDIA',
  FRIEND_OR_FAMILY = 'FRIEND_OR_FAMILY',
  CHURCH_OR_EVENT = 'CHURCH_OR_EVENT',
  SEARCH_ENGINE = 'SEARCH_ENGINE',
  OTHER = 'OTHER',
}

export const REFERRAL_SOURCE_LABELS: Record<ReferralSource, string> = {
  [ReferralSource.SOCIAL_MEDIA]: 'Social media',
  [ReferralSource.FRIEND_OR_FAMILY]: 'Friend or family',
  [ReferralSource.CHURCH_OR_EVENT]: 'Church or event',
  [ReferralSource.SEARCH_ENGINE]: 'Search engine',
  [ReferralSource.OTHER]: 'Other',
};

@Entity({ name: 'user_preferences' })
export class UserPreferencesEntity extends CustomEntity {
  @Column({ name: 'user_id', unique: true })
  userId: number;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'enum', enum: ReferralSource, nullable: true })
  referralSource: ReferralSource | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  referralSourceOther: string | null;

  @Column({ type: 'boolean', default: false })
  optOutHubs: boolean;

  @Column({ type: 'boolean', default: false })
  optOutPrayerWall: boolean;

  @Column({ type: 'boolean', default: false })
  optOutChallenges: boolean;
}

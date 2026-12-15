import { CommunityTag } from 'src/database/entities/user.entity';

/** Admin-facing names for each challenge community. */
export const COMMUNITY_LABELS: Record<CommunityTag, string> = {
  [CommunityTag.SINGLE]: 'Single',
  [CommunityTag.MARRIED]: 'Married',
  [CommunityTag.PARENT]: 'Parent',
};

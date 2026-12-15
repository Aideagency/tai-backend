import { BadRequestException } from '@nestjs/common';
import { ReferralSource } from '../database/entities/user-preferences.entity';

export type ReferralAnswer = {
  referralSource: ReferralSource | null;
  referralSourceOther: string | null;
};

export const resolveReferral = (
  current: ReferralAnswer,
  dto: {
    referralSource?: ReferralSource;
    referralSourceOther?: string | null;
  },
): ReferralAnswer => {
  if (
    dto.referralSource === undefined &&
    dto.referralSourceOther === undefined
  ) {
    return current;
  }
  const referralSource = dto.referralSource ?? current.referralSource;
  const referralSourceOther =
    dto.referralSourceOther !== undefined
      ? dto.referralSourceOther
      : dto.referralSource !== undefined
        ? null
        : current.referralSourceOther;

  if (referralSource === null) {
    throw new BadRequestException(
      'referralSourceOther can only be sent with a referralSource',
    );
  }
  if (referralSource === ReferralSource.OTHER && !referralSourceOther) {
    throw new BadRequestException(
      'referralSourceOther is required when referralSource is OTHER',
    );
  }
  if (referralSource !== ReferralSource.OTHER && referralSourceOther !== null) {
    throw new BadRequestException(
      'referralSourceOther is only allowed when referralSource is OTHER',
    );
  }
  return { referralSource, referralSourceOther };
};

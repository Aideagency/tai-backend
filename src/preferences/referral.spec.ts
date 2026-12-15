import { BadRequestException } from '@nestjs/common';
import { ReferralSource } from '../database/entities/user-preferences.entity';
import { resolveReferral } from './referral';

// Requirement: one referral answer, with free text only for "Other".
describe('resolveReferral', () => {
  const unset = { referralSource: null, referralSourceOther: null };
  const other = {
    referralSource: ReferralSource.OTHER,
    referralSourceOther: 'A podcast',
  };

  it('keeps the current answer when the update does not touch it', () => {
    expect(resolveReferral(other, {})).toEqual(other);
  });

  it('stores a plain source with no free text', () => {
    expect(
      resolveReferral(unset, { referralSource: ReferralSource.SEARCH_ENGINE }),
    ).toEqual({
      referralSource: ReferralSource.SEARCH_ENGINE,
      referralSourceOther: null,
    });
  });

  it('clears the free text when switching away from Other', () => {
    expect(
      resolveReferral(other, { referralSource: ReferralSource.SOCIAL_MEDIA }),
    ).toEqual({
      referralSource: ReferralSource.SOCIAL_MEDIA,
      referralSourceOther: null,
    });
  });

  it('rejects Other without free text', () => {
    expect(() =>
      resolveReferral(unset, { referralSource: ReferralSource.OTHER }),
    ).toThrow(BadRequestException);
  });

  it('rejects free text with a source other than Other', () => {
    expect(() =>
      resolveReferral(unset, {
        referralSource: ReferralSource.CHURCH_OR_EVENT,
        referralSourceOther: 'Sunday service',
      }),
    ).toThrow(BadRequestException);
  });

  it('rejects free text when no source has been chosen', () => {
    expect(() =>
      resolveReferral(unset, { referralSourceOther: 'A podcast' }),
    ).toThrow(BadRequestException);
  });
});

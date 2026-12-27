import { LifeStage } from '../database/entities/user-onboarding.entity';
import { validateOnboardingAnswers } from './onboarding-answers';

// Requirement: answers are validated per life stage — unknown keys rejected,
// strings trimmed, numbers range-checked, enums restricted to the stage's options.
describe('validateOnboardingAnswers', () => {
  it('accepts and trims a valid married answer set', () => {
    const result = validateOnboardingAnswers(LifeStage.MARRIED, {
      yearsMarried: 4,
      childrenCount: 0,
      stage: '  Early years  ',
      goal: 'RECONNECT',
    });
    expect(result.errors).toEqual([]);
    expect('answers' in result && result.answers).toEqual({
      yearsMarried: 4,
      childrenCount: 0,
      stage: 'Early years',
      goal: 'RECONNECT',
    });
  });

  it('rejects unknown keys, out-of-range numbers and blank text', () => {
    const result = validateOnboardingAnswers(LifeStage.YOUNG_ADULT, {
      age: 17,
      stage: '   ',
      yearsMarried: 2,
    });
    expect(result.errors).toEqual([
      'answers.yearsMarried is not allowed for YOUNG_ADULT',
      'answers.age must be a whole number from 18 to 120',
      'answers.stage must be 1 to 200 characters',
    ]);
  });

  // Requirement: the app no longer asks "What stage are you at?", so stage may be left out,
  // while app versions that still send it keep working and a given stage is still checked.
  it.each([
    [LifeStage.YOUNG_ADULT, { age: 24 }],
    [LifeStage.MARRIED, { yearsMarried: 4, childrenCount: 2, goal: 'GROW' }],
    [LifeStage.SINGLE_PARENT, { childrenCount: 1, goal: 'REPAIR' }],
  ])('accepts %s answers without a stage', (lifeStage, answers) => {
    const result = validateOnboardingAnswers(lifeStage, answers);
    expect(result.errors).toEqual([]);
    expect('answers' in result && result.answers).toEqual(answers);
  });

  it('still requires the other answers when stage is left out', () => {
    expect(
      validateOnboardingAnswers(LifeStage.MARRIED, { yearsMarried: 4 }).errors,
    ).toEqual([
      'answers.childrenCount must be a whole number from 0 to 30',
      'answers.goal must be one of: GROW, RECONNECT, REPAIR',
    ]);
  });

  it('only allows ENGAGED as the relationship stage for engaged users', () => {
    const answers = {
      relationshipStage: 'DATING',
      relationshipGoals: 'Marriage',
      values: 'Faith',
      expectations: 'Honesty',
    };
    expect(
      validateOnboardingAnswers(LifeStage.ENGAGED, answers).errors,
    ).toEqual(['answers.relationshipStage must be one of: ENGAGED']);
    expect(
      validateOnboardingAnswers(LifeStage.SINGLE_OR_DATING, answers).errors,
    ).toEqual([]);
  });
});

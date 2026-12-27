import {
  GrowthGoal,
  LifeStage,
  OnboardingAnswers,
  RelationshipStage,
} from '../database/entities/user-onboarding.entity';

type FieldRule =
  | { kind: 'int'; min: number; max: number }
  | { kind: 'text'; max: number; optional?: true }
  | { kind: 'enum'; values: readonly string[] };

const relationshipText = {
  relationshipGoals: { kind: 'text', max: 1000 },
  values: { kind: 'text', max: 1000 },
  expectations: { kind: 'text', max: 1000 },
} as const;

// The app stopped asking for it; older app versions still send it.
const stage: FieldRule = { kind: 'text', max: 200, optional: true };

const growthGoal: FieldRule = {
  kind: 'enum',
  values: Object.values(GrowthGoal),
};

const ANSWER_RULES: Record<LifeStage, Record<string, FieldRule>> = {
  [LifeStage.YOUNG_ADULT]: {
    age: { kind: 'int', min: 18, max: 120 },
    stage,
  },
  [LifeStage.SINGLE_OR_DATING]: {
    relationshipStage: {
      kind: 'enum',
      values: [RelationshipStage.SINGLE, RelationshipStage.DATING],
    },
    ...relationshipText,
  },
  [LifeStage.ENGAGED]: {
    relationshipStage: { kind: 'enum', values: [RelationshipStage.ENGAGED] },
    ...relationshipText,
  },
  [LifeStage.MARRIED]: {
    yearsMarried: { kind: 'int', min: 0, max: 80 },
    childrenCount: { kind: 'int', min: 0, max: 30 },
    stage,
    goal: growthGoal,
  },
  [LifeStage.SINGLE_PARENT]: {
    childrenCount: { kind: 'int', min: 1, max: 30 },
    stage,
    goal: growthGoal,
  },
};

export function validateOnboardingAnswers(
  lifeStage: LifeStage,
  answers: Record<string, unknown>,
): { answers: OnboardingAnswers; errors: [] } | { errors: string[] } {
  const rules = ANSWER_RULES[lifeStage];
  const errors = Object.keys(answers)
    .filter((key) => !(key in rules))
    .map((key) => `answers.${key} is not allowed for ${lifeStage}`);
  const normalised: Record<string, string | number> = {};

  for (const [key, rule] of Object.entries(rules)) {
    const value = answers[key];
    if (value === undefined && rule.kind === 'text' && rule.optional) continue;

    if (rule.kind === 'int') {
      if (
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= rule.min &&
        value <= rule.max
      ) {
        normalised[key] = value;
      } else {
        errors.push(
          `answers.${key} must be a whole number from ${rule.min} to ${rule.max}`,
        );
      }
    } else if (rule.kind === 'text') {
      const text = typeof value === 'string' ? value.trim() : '';
      if (text.length > 0 && text.length <= rule.max) {
        normalised[key] = text;
      } else {
        errors.push(`answers.${key} must be 1 to ${rule.max} characters`);
      }
    } else if (typeof value === 'string' && rule.values.includes(value)) {
      normalised[key] = value;
    } else {
      errors.push(`answers.${key} must be one of: ${rule.values.join(', ')}`);
    }
  }

  if (errors.length > 0) return { errors };
  return { answers: normalised as OnboardingAnswers, errors: [] };
}

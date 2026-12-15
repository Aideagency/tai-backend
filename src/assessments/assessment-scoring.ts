export type AssessmentDimension = { key: string; label: string };

export type ChoiceQuestion = {
  id: string;
  type: 'SINGLE_CHOICE';
  prompt: string;
  options: { id: string; label: string; scores: Record<string, number> }[];
};

export type ScaleQuestion = {
  id: string;
  type: 'SCALE';
  prompt: string;
  dimension: string;
  min: number;
  max: number;
  minLabel: string;
  maxLabel: string;
  reverse?: boolean;
};

export type AssessmentQuestion = ChoiceQuestion | ScaleQuestion;

export type AssessmentAnswers = Record<string, string | number>;

export type DimensionScore = AssessmentDimension & {
  score: number;
  max: number;
};

export class InvalidAnswersError extends Error {}

export function scoreAssessment(
  dimensions: AssessmentDimension[],
  questions: AssessmentQuestion[],
  answers: AssessmentAnswers,
): DimensionScore[] {
  const unknown = Object.keys(answers).filter(
    (id) => !questions.some((question) => question.id === id),
  );
  if (unknown.length > 0) {
    throw new InvalidAnswersError(`Unknown questions: ${unknown.join(', ')}`);
  }

  const totals = new Map(
    dimensions.map((dimension) => [dimension.key, { score: 0, max: 0 }]),
  );
  const add = (key: string, score: number, max: number) => {
    const total = totals.get(key);
    if (!total) throw new Error(`Assessment uses undefined dimension ${key}`);
    total.score += score;
    total.max += max;
  };

  for (const question of questions) {
    const answer = answers[question.id];
    if (answer === undefined) {
      throw new InvalidAnswersError(
        `Answer every question (missing ${question.id})`,
      );
    }

    if (question.type === 'SINGLE_CHOICE') {
      const chosen = question.options.find((option) => option.id === answer);
      if (!chosen) {
        throw new InvalidAnswersError(`${question.id} has no option ${answer}`);
      }
      const scored = new Set(
        question.options.flatMap((option) => Object.keys(option.scores)),
      );
      scored.forEach((key) =>
        add(
          key,
          chosen.scores[key] ?? 0,
          Math.max(
            ...question.options.map((option) => option.scores[key] ?? 0),
          ),
        ),
      );
      continue;
    }

    if (
      typeof answer !== 'number' ||
      !Number.isInteger(answer) ||
      answer < question.min ||
      answer > question.max
    ) {
      throw new InvalidAnswersError(
        `${question.id} needs a whole number from ${question.min} to ${question.max}`,
      );
    }
    add(
      question.dimension,
      question.reverse ? question.max + question.min - answer : answer,
      question.max,
    );
  }

  return dimensions.map((dimension) => ({
    ...dimension,
    ...(totals.get(dimension.key) as { score: number; max: number }),
  }));
}

import {
  AssessmentDimension,
  AssessmentQuestion,
  InvalidAnswersError,
  scoreAssessment,
} from './assessment-scoring';

// Requirement: reusable question types with scoring, so any assessment or course quiz
// produces a stored score per dimension.
describe('scoreAssessment', () => {
  const dimensions: AssessmentDimension[] = [
    { key: 'words', label: 'Words of affirmation' },
    { key: 'time', label: 'Quality time' },
    { key: 'wellbeing', label: 'Wellbeing' },
  ];
  const questions: AssessmentQuestion[] = [
    {
      id: 'q1',
      type: 'SINGLE_CHOICE',
      prompt: 'Which means more to you?',
      options: [
        { id: 'a', label: 'Kind words', scores: { words: 1 } },
        { id: 'b', label: 'Time together', scores: { time: 1 } },
      ],
    },
    {
      id: 'q2',
      type: 'SCALE',
      prompt: 'I feel rested',
      dimension: 'wellbeing',
      min: 1,
      max: 5,
      minLabel: 'Never',
      maxLabel: 'Always',
    },
    {
      id: 'q3',
      type: 'SCALE',
      prompt: 'I feel overwhelmed',
      dimension: 'wellbeing',
      min: 1,
      max: 5,
      minLabel: 'Never',
      maxLabel: 'Always',
      reverse: true,
    },
  ];

  it('totals each dimension with its maximum', () => {
    expect(
      scoreAssessment(dimensions, questions, { q1: 'b', q2: 4, q3: 2 }),
    ).toEqual([
      { key: 'words', label: 'Words of affirmation', score: 0, max: 1 },
      { key: 'time', label: 'Quality time', score: 1, max: 1 },
      { key: 'wellbeing', label: 'Wellbeing', score: 8, max: 10 },
    ]);
  });

  it('requires every question to be answered', () => {
    expect(() =>
      scoreAssessment(dimensions, questions, { q1: 'a', q2: 3 }),
    ).toThrow(InvalidAnswersError);
  });

  it('rejects an option the question does not have', () => {
    expect(() =>
      scoreAssessment(dimensions, questions, { q1: 'z', q2: 3, q3: 3 }),
    ).toThrow(InvalidAnswersError);
  });

  it('rejects a scale answer outside its range', () => {
    expect(() =>
      scoreAssessment(dimensions, questions, { q1: 'a', q2: 6, q3: 3 }),
    ).toThrow(InvalidAnswersError);
  });

  it('rejects answers to questions it does not have', () => {
    expect(() =>
      scoreAssessment(dimensions, questions, { q1: 'a', q2: 3, q3: 3, q9: 1 }),
    ).toThrow(InvalidAnswersError);
  });
});

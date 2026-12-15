import { unlockChainError } from './course-prerequisite';

// Requirement: an admin can make one course unlock after another, but never in a loop.
describe('unlockChainError', () => {
  const chain = new Map<number, number | null>([
    [1, null],
    [2, 1],
    [3, 2],
  ]);

  it('accepts a course that unlocks after an unrelated course', () => {
    expect(unlockChainError(4, 3, new Map([...chain, [4, null]]))).toBeNull();
  });

  it('rejects a course unlocking after itself', () => {
    expect(unlockChainError(2, 2, chain)).toBe('A course cannot unlock itself');
  });

  it('rejects an unknown course', () => {
    expect(unlockChainError(2, 99, chain)).toBe(
      'The course it unlocks after was not found',
    );
  });

  it('rejects a loop through other courses', () => {
    expect(unlockChainError(1, 3, chain)).toBe(
      'These courses would unlock each other',
    );
  });
});

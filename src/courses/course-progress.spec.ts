import { CourseStatus } from '../database/entities/user-course-progress.entity';
import { toCourseProgress } from './course-progress';

// Requirement: progress is completed lessons / total lessons of the course; resume goes
// to the last opened lesson unless it is done, then the first incomplete lesson.
describe('toCourseProgress', () => {
  const lessons = [11, 12, 13, 14];

  it('is NOT_STARTED and resumes at the first lesson with no progress row', () => {
    expect(toCourseProgress(lessons, null, [])).toEqual({
      status: CourseStatus.NOT_STARTED,
      progressPercent: 0,
      completedLessonIds: [],
      lastLessonId: null,
      resumeLessonId: 11,
    });
  });

  it('counts against total lessons, not started rows', () => {
    const progress = toCourseProgress(
      lessons,
      { status: CourseStatus.IN_PROGRESS, lastLessonId: 12 },
      [11],
    );
    expect(progress.progressPercent).toBe(25);
    expect(progress.resumeLessonId).toBe(12);
  });

  it('skips a completed last lesson to the first incomplete one', () => {
    const progress = toCourseProgress(
      lessons,
      { status: CourseStatus.IN_PROGRESS, lastLessonId: 13 },
      [11, 13],
    );
    expect(progress.resumeLessonId).toBe(12);
    expect(progress.completedLessonIds).toEqual([11, 13]);
  });

  it('is COMPLETED with no resume lesson when every lesson is done', () => {
    const progress = toCourseProgress(
      lessons,
      { status: CourseStatus.IN_PROGRESS, lastLessonId: 14 },
      [14, 13, 12, 11, 99],
    );
    expect(progress.status).toBe(CourseStatus.COMPLETED);
    expect(progress.progressPercent).toBe(100);
    expect(progress.resumeLessonId).toBeNull();
    expect(progress.completedLessonIds).toEqual([11, 12, 13, 14]);
  });

  it('handles a course with no lessons', () => {
    const progress = toCourseProgress([], null, []);
    expect(progress.progressPercent).toBe(0);
    expect(progress.resumeLessonId).toBeNull();
  });
});

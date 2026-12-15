import { CourseStatus } from '../database/entities/user-course-progress.entity';

export type CourseProgressView = {
  status: CourseStatus;
  progressPercent: number;
  completedLessonIds: number[];
  lastLessonId: number | null;
  resumeLessonId: number | null;
};

export function toCourseProgress(
  orderedLessonIds: number[],
  row: { status: CourseStatus; lastLessonId: number | null } | null,
  completedIds: number[],
): CourseProgressView {
  const done = new Set(completedIds);
  const completedLessonIds = orderedLessonIds.filter((id) => done.has(id));
  const total = orderedLessonIds.length;
  const allDone = total > 0 && completedLessonIds.length === total;
  const lastLessonId = row?.lastLessonId ?? null;

  let status = CourseStatus.NOT_STARTED;
  if (allDone) status = CourseStatus.COMPLETED;
  else if (row && row.status !== CourseStatus.NOT_STARTED) {
    status = CourseStatus.IN_PROGRESS;
  }

  const lastIsResumable =
    lastLessonId !== null &&
    orderedLessonIds.includes(lastLessonId) &&
    !done.has(lastLessonId);

  return {
    status,
    progressPercent:
      total === 0 ? 0 : Math.round((completedLessonIds.length / total) * 100),
    completedLessonIds,
    lastLessonId,
    resumeLessonId: lastIsResumable
      ? lastLessonId
      : (orderedLessonIds.find((id) => !done.has(id)) ?? null),
  };
}

import type { Session } from '../types';
import { nextWeek, weekStart } from './progress';

export function weeklyGoalProgress(sessions: Session[], now: number) {
  const start = weekStart(now);
  const end = nextWeek(start);
  let workouts = 0;
  let sets = 0;
  for (const session of sessions) {
    if (!Number.isFinite(session.completedAt) || session.completedAt > now) continue;
    if (session.completedAt >= start && session.completedAt < end) workouts++;
    for (const exercise of session.exercises) {
      if (exercise.skipped) continue;
      sets += exercise.sets.filter((set) => Number.isFinite(set.at) && set.at >= start && set.at < end && set.at <= now).length;
    }
  }
  return { start, end, workouts, sets };
}

import { weeklyGoalProgress } from './goals';
import { session } from '../test/helpers';

describe('weekly goal progress', () => {
  it('uses local Sunday boundaries and counts only completed sessions and eligible logged sets to date', () => {
    const sunday = new Date(2026, 2, 8).getTime();
    const now = new Date(2026, 2, 10, 12).getTime();
    const nextSunday = new Date(2026, 2, 15).getTime();
    const earlier = session('a', [{ at: sunday - 1 }], { at: sunday - 1, id: 'earlier' });
    const completed = session('b', [{ at: sunday - 1 }, { at: sunday }, { at: now }, { at: now + 1 }], { at: now, id: 'completed' });
    const skipped = session('c', [{}], { at: now, skipped: true, id: 'skipped' });
    const future = session('d', [{ at: sunday }], { at: now + 1, id: 'future' });
    const next = session('e', [{}], { at: nextSunday, id: 'next' });

    expect(weeklyGoalProgress([earlier, completed, skipped, future, next], now)).toEqual({
      start: sunday, end: nextSunday, workouts: 2, sets: 2,
    });
  });

  it('resets on Sunday and keeps set dates separate from workout completion dates', () => {
    const sunday = new Date(2026, 10, 1).getTime();
    const oldSet = session('a', [{ at: sunday - 1 }], { at: sunday, id: 'cross-week' });
    expect(weeklyGoalProgress([oldSet], sunday)).toEqual({
      start: sunday, end: new Date(2026, 10, 8).getTime(), workouts: 1, sets: 0,
    });
    expect(weeklyGoalProgress([], sunday).workouts).toBe(0);
  });
});

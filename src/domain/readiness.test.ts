import { adjustSuggestion } from './readiness';
import type { PlanItem, Workout } from '../types';

const item = (id: string, sets: number, setType: PlanItem['setType'] = 'regular'): PlanItem => ({
  id, exerciseId: id, setType, sets, reps: 10, weightKg: 0, bodyweight: true, durationSec: 40, restSec: 30,
});
const workout: Workout = { id: 'w', name: 'Test', createdAt: 0, items: [item('a', 3), item('b', 3, 'hiit'), item('c', 1)] };

describe('subjective check-in suggestions', () => {
  it('only caps sets and rounds for an enabled, low or sore check-in today', () => {
    for (const entry of [{ id: '2026-01-02', readiness: 2 }, { id: '2026-01-02', soreness: 4 }]) {
      const result = adjustSuggestion(workout, [entry], true, '2026-01-02');
      expect(result.adjusted).toBe(true);
      expect(result.workout.items.map((i) => i.sets)).toEqual([2, 2, 1]);
      expect(workout.items[0].sets).toBe(3);
    }
    for (const [entries, enabled] of [
      [[{ id: '2026-01-02', readiness: 2 }], false],
      [[{ id: '2026-01-01', soreness: 5 }], true],
      [[{ id: '2026-01-02', readiness: 3, soreness: 3 }], true],
      [[], true],
    ] as const) {
      const result = adjustSuggestion(workout, [...entries], enabled, '2026-01-02');
      expect(result).toEqual({ workout, adjusted: false });
    }
  });
});

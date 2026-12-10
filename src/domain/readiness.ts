import type { ReadinessCheckIn, Workout } from '../types';

export function adjustSuggestion(workout: Workout, entries: ReadinessCheckIn[], enabled: boolean, today: string): { workout: Workout; adjusted: boolean } {
  const entry = enabled ? entries.find((item) => item.id === today) : undefined;
  const low = entry && ((entry.readiness !== undefined && entry.readiness <= 2) || (entry.soreness !== undefined && entry.soreness >= 4));
  if (!low) return { workout, adjusted: false };
  return {
    workout: { ...workout, items: workout.items.map((item) => ({ ...item, sets: Math.min(item.sets, 2) })) },
    adjusted: true,
  };
}

import { openDB, type IDBPDatabase } from 'idb';
import { SEED_EQUIPMENT, SEED_EXERCISES } from '../data/seed';
import type { Exercise, Settings } from '../types';

export const DB_NAME = 'workout-tracker';
export const DB_VERSION = 2;
export const SCHEMA_VERSION = 2;

export const DATA_STORES = ['equipment', 'exercises', 'workouts', 'routines', 'plans', 'sessions', 'checkIns'] as const;
export type DataStore = (typeof DATA_STORES)[number];
export const ALL_STORES = ['settings', ...DATA_STORES] as const;

export const DEFAULT_SETTINGS: Settings = {
  units: 'lb', bodyweightKg: 75, restScale: 1, hiitAutoAdvance: false,
  progressionGoal: 'balanced', largeJumpPercent: 10,
};
export const ACTIVE_SESSION_KEY = 'activeSession';
export const BACKUP_STATUS_KEY = 'backupStatus';

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDb(): Promise<IDBPDatabase> {
  dbPromise ??= openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('settings', { keyPath: 'key' });
        for (const s of DATA_STORES.filter((store) => store !== 'checkIns')) db.createObjectStore(s, { keyPath: 'id' });
      }
      if (oldVersion < 2) db.createObjectStore('checkIns', { keyPath: 'id' });
    },
  });
  return dbPromise;
}

export async function closeDb(): Promise<void> {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
}

export async function getAll<T>(store: DataStore): Promise<T[]> {
  return (await getDb()).getAll(store);
}

export async function put<T>(store: DataStore, value: T): Promise<void> {
  await (await getDb()).put(store, value);
}

export async function remove(store: DataStore, id: string): Promise<void> {
  await (await getDb()).delete(store, id);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await (await getDb()).get('settings', key);
  return row ? (row.value as T) : fallback;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  await (await getDb()).put('settings', { key, value });
}

export async function deleteSetting(key: string): Promise<void> {
  await (await getDb()).delete('settings', key);
}

const LEGACY_EQUIPMENT: Record<string, string[]> = {
  bench_press: ['barbell', 'bench'],
  incline_bench: ['barbell', 'bench'],
  db_row: ['dumbbell'],
  back_extension: [],
};

/** Adds missing built-ins and updates unchanged legacy requirements. */
export async function initDb(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['equipment', 'exercises', 'settings'], 'readwrite');
  const existingEq = new Set((await tx.objectStore('equipment').getAllKeys()) as string[]);
  const exercises = tx.objectStore('exercises');
  const existingEx = new Map<string, Exercise>((await exercises.getAll()).map((e: Exercise) => [e.id, e]));
  for (const e of SEED_EQUIPMENT) if (!existingEq.has(e.id)) await tx.objectStore('equipment').put(e);
  for (const e of SEED_EXERCISES) {
    const existing = existingEx.get(e.id);
    if (!existing) {
      await exercises.put(e);
      continue;
    }
    if (existing.custom) continue;
    const legacy = LEGACY_EQUIPMENT[e.id];
    const updateEquipment = legacy && JSON.stringify(existing.equipment) === JSON.stringify(legacy);
    const updateLoad = e.id === 'farmer_carry' && existing.kind === 'timed' && !existing.loadMode;
    if (updateEquipment || updateLoad) {
      await exercises.put({
        ...existing,
        ...(updateEquipment ? { equipment: e.equipment } : {}),
        ...(updateLoad ? { loadMode: e.loadMode, startKg: existing.startKg ?? e.startKg } : {}),
      });
    }
  }
  if (!(await tx.objectStore('settings').get('settings'))) await tx.objectStore('settings').put({ key: 'settings', value: DEFAULT_SETTINGS });
  await tx.done;
}

export async function clearAll(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction([...ALL_STORES], 'readwrite');
  for (const s of ALL_STORES) await tx.objectStore(s).clear();
  await tx.done;
}

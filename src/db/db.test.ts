import { SEED_EQUIPMENT, SEED_EXERCISES } from '../data/seed';
import { BACKUP_STATUS_KEY, DEFAULT_SETTINGS, clearAll, getAll, getSetting, initDb, put, remove, setSetting } from './db';
import { ImportError, analyzeImport, applyImport, exportData, parseImport } from './exportImport';
import { session } from '../test/helpers';
import type { Equipment, Exercise, Session, Workout } from '../types';
import { openDB } from 'idb';
import { DB_NAME } from './db';

const workout = (id: string): Workout => ({ id, name: id, items: [], createdAt: 1 });

describe('indexeddb layer', () => {
  it('upgrades a version 1 database without losing data', async () => {
    const old = await openDB(DB_NAME, 1, {
      upgrade(db) {
        db.createObjectStore('settings', { keyPath: 'key' });
        for (const store of ['equipment', 'exercises', 'workouts', 'routines', 'plans', 'sessions']) db.createObjectStore(store, { keyPath: 'id' });
      },
    });
    await old.put('workouts', workout('existing'));
    await old.put('settings', { key: 'settings', value: { ...DEFAULT_SETTINGS, units: 'kg' } });
    old.close();
    await initDb();
    expect(await getAll('workouts')).toEqual([workout('existing')]);
    expect(await getAll('checkIns')).toEqual([]);
    expect(await getSetting('settings', DEFAULT_SETTINGS)).toMatchObject({ units: 'kg' });
  });
  it('seeds equipment, exercises and default settings once', async () => {
    await initDb();
    await initDb();
    expect(await getAll('equipment')).toHaveLength(SEED_EQUIPMENT.length);
    expect(await getAll('exercises')).toHaveLength(SEED_EXERCISES.length);
    expect(await getSetting('settings', null)).toEqual(DEFAULT_SETTINGS);
  });

  it('does not overwrite user edits when re-seeding, but adds missing built-ins', async () => {
    await initDb();
    const eq = (await getAll<Equipment>('equipment'))[0];
    await put('equipment', { ...eq, owned: true });
    await remove('exercises', 'plank');
    await initDb();
    expect((await getAll<Equipment>('equipment')).find((e) => e.id === eq.id)!.owned).toBe(true);
    expect((await getAll<Exercise>('exercises')).some((e) => e.id === 'plank')).toBe(true);
  });

  it('updates legacy exercise requirements without losing other edits or custom equipment choices', async () => {
    await initDb();
    const exercises = await getAll<Exercise>('exercises');
    const carry = exercises.find((e) => e.id === 'farmer_carry')!;
    const { loadMode: _loadMode, ...legacyCarry } = carry;
    await put('exercises', { ...legacyCarry, inactive: true });
    const row = exercises.find((e) => e.id === 'db_row')!;
    await put('exercises', { ...row, equipment: ['dumbbell'], inactive: true });
    const bench = exercises.find((e) => e.id === 'bench_press')!;
    await put('exercises', { ...bench, equipment: ['barbell', 'bench'] });
    const incline = exercises.find((e) => e.id === 'incline_bench')!;
    await put('exercises', { ...incline, equipment: ['barbell', 'bench', 'custom'] });
    const extension = exercises.find((e) => e.id === 'back_extension')!;
    await put('exercises', { ...extension, equipment: [] });
    await initDb();
    await initDb();
    const updated = await getAll<Exercise>('exercises');
    expect(updated.find((e) => e.id === carry.id)).toMatchObject({ loadMode: 'external', startKg: 20, inactive: true });
    expect(updated.find((e) => e.id === row.id)).toMatchObject({ equipment: ['dumbbell', 'bench'], inactive: true });
    expect(updated.find((e) => e.id === bench.id)?.equipment).toEqual(['barbell', 'bench', 'rack']);
    expect(updated.find((e) => e.id === incline.id)?.equipment).toEqual(['barbell', 'bench', 'custom']);
    expect(updated.find((e) => e.id === extension.id)?.equipment).toEqual(['back_extension_bench']);
  });

  it('persists workouts, sessions and settings', async () => {
    await initDb();
    await put('workouts', workout('w1'));
    await put('sessions', session('bench_press', [{}], { id: 's1' }));
    await setSetting('settings', { ...DEFAULT_SETTINGS, units: 'kg' });
    expect(await getAll('workouts')).toHaveLength(1);
    expect((await getAll<Session>('sessions'))[0].id).toBe('s1');
    expect((await getSetting<typeof DEFAULT_SETTINGS>('settings', DEFAULT_SETTINGS)).units).toBe('kg');
    await remove('workouts', 'w1');
    expect(await getAll('workouts')).toHaveLength(0);
  });
});

describe('export / import', () => {
  it('backs up check-ins, merges by local date, replaces them, and accepts older backups', async () => {
    await initDb();
    await put('checkIns', { id: '2026-01-02', readiness: 2 });
    await setSetting('settings', { ...DEFAULT_SETTINGS, useCheckInsForSuggestions: true });
    const file = parseImport(JSON.stringify(await exportData()));
    await put('checkIns', { id: '2026-01-02', soreness: 5 });
    await put('checkIns', { id: '2026-01-03', soreness: 2 });
    expect((await analyzeImport(file)).stores.find((s) => s.store === 'checkIns')).toMatchObject({ overwritten: 1, deleted: 2 });
    await applyImport(file, 'merge');
    expect(await getAll('checkIns')).toEqual([{ id: '2026-01-02', readiness: 2 }, { id: '2026-01-03', soreness: 2 }]);
    expect(await getSetting('settings', DEFAULT_SETTINGS)).toMatchObject({ useCheckInsForSuggestions: true });
    const legacy = JSON.parse(JSON.stringify(file));
    legacy.schemaVersion = 1;
    delete legacy.data.checkIns;
    delete legacy.data.settings.useCheckInsForSuggestions;
    await applyImport(parseImport(JSON.stringify(legacy)), 'merge');
    expect(await getAll('checkIns')).toHaveLength(2);
    await applyImport(parseImport(JSON.stringify(legacy)), 'replace');
    expect(await getAll('checkIns')).toEqual([]);
  });

  it('rejects invalid check-ins and preference values', async () => {
    await initDb();
    const file = await exportData();
    for (const rows of [
      [{ id: '2026-02-30', readiness: 2 }], [{ id: '2026-01-01' }],
      [{ id: '2026-01-01', readiness: 0 }], [{ id: '2026-01-01', soreness: '4' }],
      [{ id: '2026-01-01', soreness: 4 }, { id: '2026-01-01', readiness: 3 }],
    ]) {
      file.data.checkIns = rows;
      expect(() => parseImport(JSON.stringify(file))).toThrow(/check-ins/);
    }
    file.data.checkIns = [];
    file.data.settings = { useCheckInsForSuggestions: 'yes' };
    expect(() => parseImport(JSON.stringify(file))).toThrow(/preference/);
  });
  it('keeps local backup status out of exports and preserves it when importing', async () => {
    await initDb();
    await setSetting(BACKUP_STATUS_KEY, { lastExportRequestedAt: 123, reminderDismissedAt: 456 });
    const file = await exportData();
    expect(file.data.settings).toEqual(DEFAULT_SETTINGS);
    expect(file.data).not.toHaveProperty(BACKUP_STATUS_KEY);
    for (const mode of ['merge', 'replace'] as const) {
      await applyImport(file, mode);
      expect(await getSetting(BACKUP_STATUS_KEY, {})).toEqual({ lastExportRequestedAt: 123, reminderDismissedAt: 456 });
    }
  });

  it('exports every data store plus settings', async () => {
    await initDb();
    await put('workouts', workout('w1'));
    const file = await exportData();
    expect(file.app).toBe('workout-tracker-pwa');
    expect(file.data.workouts).toHaveLength(1);
    expect(file.data.exercises.length).toBe(SEED_EXERCISES.length);
    expect(file.data.settings).toEqual(DEFAULT_SETTINGS);
    for (const k of ['equipment', 'exercises', 'workouts', 'routines', 'plans', 'sessions']) expect(file.data).toHaveProperty(k);
  });

  it('round-trips through JSON', async () => {
    await initDb();
    await put('sessions', session('bench_press', [{ reps: 5, weightKg: 60 }], { id: 's1' }));
    const text = JSON.stringify(await exportData());
    await clearAll();
    await initDb();
    expect(await getAll('sessions')).toHaveLength(0);
    await applyImport(parseImport(text), 'replace');
    const sessions = await getAll<Session>('sessions');
    expect(sessions).toHaveLength(1);
    expect(sessions[0].exercises[0].sets[0].weightKg).toBe(60);
  });

  it('rejects invalid files', () => {
    expect(() => parseImport('nope')).toThrow(ImportError);
    expect(() => parseImport('{"app":"other"}')).toThrow(/not a Workout Tracker/);
    expect(() => parseImport('{"app":"workout-tracker-pwa","schemaVersion":99,"data":{}}')).toThrow(/newer version/);
    expect(() => parseImport('{"app":"workout-tracker-pwa","schemaVersion":1,"data":{"sessions":[{"x":1}]}}')).toThrow(/malformed/);
    expect(() => parseImport('{"app":"workout-tracker-pwa","schemaVersion":1}')).toThrow(/no data/);
    expect(() => parseImport('{"app":"workout-tracker-pwa","schemaVersion":1,"data":{"settings":{"progressionGoal":"invalid"}}}')).toThrow(/progression goal/);
    expect(() => parseImport('{"app":"workout-tracker-pwa","schemaVersion":1,"data":{"settings":{"largeJumpPercent":31}}}')).toThrow(/between 1% and 30%/);
  });

  it('round-trips progression settings and accepts legacy settings', async () => {
    await initDb();
    await setSetting('settings', { ...DEFAULT_SETTINGS, progressionGoal: 'strength', largeJumpPercent: 12.5 });
    const file = parseImport(JSON.stringify(await exportData()));
    await setSetting('settings', DEFAULT_SETTINGS);
    await applyImport(file, 'replace');
    expect(await getSetting('settings', DEFAULT_SETTINGS)).toMatchObject({ progressionGoal: 'strength', largeJumpPercent: 12.5 });
    file.data.settings = { units: 'lb', bodyweightKg: 75, restScale: 1 };
    expect(parseImport(JSON.stringify(file)).data.settings).toEqual(file.data.settings);
  });

  it('round-trips optional weekly goals and rejects invalid targets', async () => {
    await initDb();
    await setSetting('settings', { ...DEFAULT_SETTINGS, weeklyWorkoutGoal: 3, weeklySetGoal: 25 });
    const file = parseImport(JSON.stringify(await exportData()));
    await setSetting('settings', DEFAULT_SETTINGS);
    await applyImport(file, 'replace');
    expect(await getSetting('settings', DEFAULT_SETTINGS)).toMatchObject({ weeklyWorkoutGoal: 3, weeklySetGoal: 25 });
    for (const invalid of [0, -1, 1.5, '3', null]) {
      file.data.settings = { ...DEFAULT_SETTINGS, weeklySetGoal: invalid };
      expect(() => parseImport(JSON.stringify(file))).toThrow(/Weekly goals/);
    }
  });

  it('warns about overwritten and deleted records', async () => {
    await initDb();
    await put('workouts', workout('w1'));
    await put('workouts', workout('w2'));
    const file = await exportData();
    file.data.workouts = [{ ...workout('w1'), name: 'changed' } as any, workout('new') as any];
    const impact = await analyzeImport(file);
    const w = impact.stores.find((s) => s.store === 'workouts')!;
    expect(w).toMatchObject({ existing: 2, incoming: 2, overwritten: 1, deleted: 2 });
    expect(impact.settingsOverwritten).toBe(true);
    expect(impact.totalOverwritten).toBe(2); // 1 workout + settings; untouched built-ins don't count
    expect(impact.totalDeleted).toBeGreaterThan(100);
  });

  it('merge keeps existing records and overwrites same-id ones', async () => {
    await initDb();
    await put('workouts', workout('keep'));
    await put('workouts', workout('same'));
    const file = await exportData();
    file.data.workouts = [{ ...workout('same'), name: 'from file' } as any, workout('added') as any];
    await applyImport(file, 'merge');
    const all = await getAll<Workout>('workouts');
    expect(all.map((w) => w.id).sort()).toEqual(['added', 'keep', 'same']);
    expect(all.find((w) => w.id === 'same')!.name).toBe('from file');
  });

  it('replace removes records that are not in the file', async () => {
    await initDb();
    await put('workouts', workout('old'));
    const file = await exportData();
    file.data.workouts = [workout('only') as any];
    await applyImport(file, 'replace');
    expect((await getAll<Workout>('workouts')).map((w) => w.id)).toEqual(['only']);
    expect((await getAll('exercises')).length).toBeGreaterThan(0);
  });
});

describe('exercise active flag storage', () => {
  it('survives re-seeding and an export/import round trip', async () => {
    await initDb();
    const ex = (await getAll<Exercise>('exercises')).find((e) => e.id === 'plank')!;
    await put('exercises', { ...ex, inactive: true });
    await initDb();
    expect((await getAll<Exercise>('exercises')).find((e) => e.id === 'plank')!.inactive).toBe(true);
    const file = await exportData();
    await put('exercises', { ...ex, inactive: false });
    await applyImport(file, 'replace');
    expect((await getAll<Exercise>('exercises')).find((e) => e.id === 'plank')!.inactive).toBe(true);
  });
});

import { useEffect, useState } from 'react';
import { ImportError, analyzeImport, applyImport, exportData, parseImport, type ExportFile, type ImportImpact } from '../../db/exportImport';
import { useApp } from '../AppContext';
import { NumberField, WeightField } from '../components/Fields';
import type { ProgressionGoal } from '../../types';
import { Modal } from '../components/Modal';

function WeeklyGoalsSettings() {
  const app = useApp();
  const [workouts, setWorkouts] = useState(String(app.settings.weeklyWorkoutGoal ?? ''));
  const [sets, setSets] = useState(String(app.settings.weeklySetGoal ?? ''));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setWorkouts(String(app.settings.weeklyWorkoutGoal ?? ''));
    setSets(String(app.settings.weeklySetGoal ?? ''));
  }, [app.settings.weeklyWorkoutGoal, app.settings.weeklySetGoal]);

  const save = async () => {
    const parse = (value: string) => value.trim() === '' ? undefined : /^\d+$/.test(value.trim()) ? Number(value) : NaN;
    const weeklyWorkoutGoal = parse(workouts);
    const weeklySetGoal = parse(sets);
    if ([weeklyWorkoutGoal, weeklySetGoal].some((value) => value !== undefined && (!Number.isSafeInteger(value) || value < 1))) {
      setMessage('');
      setError('Enter positive whole numbers, or leave a goal blank to turn it off.');
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await app.updateSettings({ weeklyWorkoutGoal, weeklySetGoal });
      setMessage('Weekly goals saved.');
    } catch {
      setError('Could not save weekly goals. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card stack" onSubmit={(event) => { event.preventDefault(); void save(); }} noValidate>
      <h2>Weekly training goals</h2>
      <p className="hint">Optional. Leave either field blank to turn that goal off. Weeks run Sunday through Saturday in your local time; targets are not prorated for partial weeks.</p>
      <label className="field"><span>Completed workouts per week</span>
        <input type="text" inputMode="numeric" value={workouts} onChange={(event) => setWorkouts(event.target.value)} />
      </label>
      <label className="field"><span>Logged sets per week</span>
        <input type="text" inputMode="numeric" value={sets} onChange={(event) => setSets(event.target.value)} />
      </label>
      <button type="submit" disabled={saving}>Save weekly goals</button>
      {message && <p role="status" className="ok">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  );
}

export function SettingsPage() {
  const app = useApp();
  const [pending, setPending] = useState<{ file: ExportFile; impact: ImportImpact } | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [confirmed, setConfirmed] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [customJump, setCustomJump] = useState(false);
  const jumpPercent = app.settings.largeJumpPercent ?? 10;
  const isCustomJump = customJump || ![5, 10, 15, 20].includes(jumpPercent);

  const doExport = async () => {
    setMsg('');
    setError('');
    let url: string | undefined;
    try {
      const data = await exportData();
      url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `workout-tracker-${data.exportedAt.slice(0, 10)}.json`;
      document.body.appendChild(a);
      try {
        a.click();
      } finally {
        a.remove();
      }
      const requestedUrl = url;
      window.setTimeout(() => URL.revokeObjectURL(requestedUrl), 60_000);
      url = undefined;
      try {
        await app.updateBackupStatus({ lastExportRequestedAt: Date.parse(data.exportedAt) });
      } catch {
        setError('Export requested, but the backup date could not be saved. Check your downloads and try again.');
        return;
      }
      setMsg('Export requested. Check your downloads to make sure the file was saved.');
    } catch {
      if (url) URL.revokeObjectURL(url);
      setError('Could not request an export. Please try again.');
    }
  };

  const onFile = async (f: File | undefined) => {
    setMsg('');
    setError('');
    if (!f) return;
    try {
      const file = parseImport(await f.text());
      setPending({ file, impact: await analyzeImport(file) });
      setMode('merge');
      setConfirmed(false);
    } catch (e) {
      setError(e instanceof ImportError ? e.message : 'Could not read that file.');
    }
  };

  const apply = async () => {
    if (!pending) return;
    await applyImport(pending.file, mode);
    await app.reload();
    setPending(null);
    setMsg(`Import complete (${mode === 'replace' ? 'replaced all data' : 'merged'}).`);
  };

  const imp = pending?.impact;
  const danger = imp ? (mode === 'replace' ? imp.totalDeleted + (imp.settingsOverwritten ? 1 : 0) : imp.totalOverwritten) : 0;

  return (
    <section className="stack">
      <h1>Settings</h1>
      <div className="card stack">
        <div className="field">
          <span id="appearance-label">Appearance</span>
          <div className="seg" role="radiogroup" aria-labelledby="appearance-label">
            {([['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']] as const).map(([v, label]) => (
              <button
                key={v} type="button" role="radio" className={`chip ${(app.settings.theme ?? 'auto') === v ? 'on' : ''}`}
                aria-checked={(app.settings.theme ?? 'auto') === v} onClick={() => app.updateSettings({ theme: v })}
              >{label}</button>
            ))}
          </div>
          <small className="muted">Automatic follows your device's light or dark setting.</small>
        </div>
        <label className="field"><span>Weight units</span>
          <select value={app.settings.units} onChange={(e) => app.updateSettings({ units: e.target.value as 'lb' | 'kg' })}>
            <option value="lb">Pounds (lb)</option>
            <option value="kg">Kilograms (kg)</option>
          </select>
        </label>
        <WeightField label="Body weight" kg={app.settings.bodyweightKg} units={app.settings.units} onChange={(kg) => kg > 0 && app.updateSettings({ bodyweightKg: kg })} />
        <label className="field"><span>Rest time scale: {Math.round(app.settings.restScale * 100)}%</span>
          <input type="range" min={0.5} max={1.5} step={0.1} value={app.settings.restScale} onChange={(e) => app.updateSettings({ restScale: Number(e.target.value) })} aria-label="Rest time scale" />
        </label>
        <label className="check">
          <input
            type="checkbox" checked={!!app.settings.hiitAutoAdvance}
            onChange={(e) => app.updateSettings({ hiitAutoAdvance: e.target.checked })}
          />
          Auto-complete HIIT exercises when the work timer ends and move to the next
        </label>
      </div>
      <div className="card stack">
        <h2>Progression</h2>
        <label className="field"><span>Training goal</span>
          <select value={app.settings.progressionGoal ?? 'balanced'} onChange={(e) => app.updateSettings({ progressionGoal: e.target.value as ProgressionGoal })}>
            <option value="balanced">Balanced strength and muscle</option>
            <option value="strength">Strength</option>
            <option value="muscle">Muscle growth</option>
          </select>
        </label>
        <p className="hint">The goal changes rep targets for built-in weighted exercises. Custom and bodyweight exercises keep their own ranges. Maximal strength may eventually require heavier loads.</p>
        <label className="field"><span>Large weight jump threshold</span>
          <select value={isCustomJump ? 'custom' : String(jumpPercent)} onChange={(e) => {
            if (e.target.value === 'custom') setCustomJump(true);
            else { setCustomJump(false); void app.updateSettings({ largeJumpPercent: Number(e.target.value) }); }
          }}>
            {[5, 10, 15, 20].map((n) => <option key={n} value={n}>{n}%</option>)}
            <option value="custom">Custom</option>
          </select>
        </label>
        {isCustomJump && <NumberField label="Custom large jump threshold (%)" value={jumpPercent} min={1} max={30} step={0.1} onChange={(largeJumpPercent) => { void app.updateSettings({ largeJumpPercent }); }} />}
        <p className="hint">Larger jumps require extra practice. Jumps above 30% are not suggested automatically.</p>
      </div>
      <WeeklyGoalsSettings />
      <div className="card stack">
        <h2>Home</h2>
        <label className="check">
          <input
            type="checkbox" checked={!app.settings.welcomeDismissed}
            onChange={(e) => app.updateSettings({ welcomeDismissed: !e.target.checked })}
          />
          Show the welcome card on the Home dashboard
        </label>
      </div>
      <div className="card stack">
        <h2>Backup</h2>
        <p className="muted">All data lives in this browser's IndexedDB. Export regularly — clearing site data deletes it.</p>
        <p>Last export requested: {typeof app.backupStatus.lastExportRequestedAt === 'number' && Number.isFinite(app.backupStatus.lastExportRequestedAt)
          ? new Date(app.backupStatus.lastExportRequestedAt).toLocaleString() : 'Never'}</p>
        <p className="hint">Your browser cannot confirm that a download was saved. Check your downloads and keep the file somewhere safe. The reminder is based on the request date, not changes since the export.</p>
        <div className="row wrap">
          <button type="button" onClick={doExport}>Export data</button>
          <label className="button">
            Import data
            <input type="file" accept="application/json,.json" className="sr-only" aria-label="Import file" onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
        </div>
        {msg && <p role="status" className="ok">{msg}</p>}
        {error && <p role="alert" className="error">{error}</p>}
      </div>
      {pending && imp && (
        <Modal title="Import data" onClose={() => setPending(null)}>
          <div className="stack">
            <p>Export file from {new Date(pending.file.exportedAt).toLocaleString()}.</p>
            <fieldset>
              <legend>How should this be imported?</legend>
              <label className="check"><input type="radio" name="mode" checked={mode === 'merge'} onChange={() => { setMode('merge'); setConfirmed(false); }} /> Merge — keep my existing data, imported items replace ones with the same ID</label>
              <label className="check"><input type="radio" name="mode" checked={mode === 'replace'} onChange={() => { setMode('replace'); setConfirmed(false); }} /> Replace everything — erase current data first</label>
            </fieldset>
            <table className="sets">
              <thead><tr><th>Data</th><th>Current</th><th>In file</th><th>{mode === 'replace' ? 'Deleted' : 'Overwritten'}</th></tr></thead>
              <tbody>
                {imp.stores.map((s) => (
                  <tr key={s.store}><td>{s.store}</td><td>{s.existing}</td><td>{s.incoming}</td><td>{mode === 'replace' ? s.deleted : s.overwritten}</td></tr>
                ))}
              </tbody>
            </table>
            <p className={danger ? 'warn' : 'muted'} role="alert">
              {mode === 'replace'
                ? `Warning: this permanently deletes ${imp.totalDeleted} existing records and replaces your settings.`
                : imp.totalOverwritten
                  ? `Warning: ${imp.totalOverwritten} existing records${imp.settingsOverwritten ? ' (including your settings)' : ''} will be overwritten.`
                  : 'No existing records will be overwritten.'}
            </p>
            {danger > 0 && (
              <label className="check"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} /> I understand existing data will be lost</label>
            )}
            <div className="row">
              <button type="button" className="primary" disabled={danger > 0 && !confirmed} onClick={apply}>Import</button>
              <button type="button" onClick={() => setPending(null)}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  );
}

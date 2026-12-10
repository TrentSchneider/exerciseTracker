import { useEffect, useState } from 'react';
import type { ReadinessCheckIn as Entry } from '../../types';
import { useApp } from '../AppContext';

export function ReadinessCheckIn({ today }: { today: string }) {
  const app = useApp();
  const entry = app.checkIns.find((item) => item.id === today);
  const [readiness, setReadiness] = useState('');
  const [soreness, setSoreness] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReadiness(entry?.readiness?.toString() ?? '');
    setSoreness(entry?.soreness?.toString() ?? '');
  }, [today, entry]);

  const save = async () => {
    setMessage('');
    if (!readiness && !soreness) {
      setError('Choose readiness, soreness, or both.');
      return;
    }
    const next: Entry = { id: today };
    if (readiness) next.readiness = Number(readiness);
    if (soreness) next.soreness = Number(soreness);
    setBusy(true);
    setError('');
    try {
      await app.saveCheckIn(next);
      setMessage("Today's check-in saved.");
    } catch {
      setError('Could not save your check-in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await app.deleteCheckIn(today);
      setMessage("Today's check-in deleted.");
    } catch {
      setError('Could not delete your check-in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const setPreference = async (enabled: boolean) => {
    setBusy(true);
    setError('');
    try {
      await app.updateSettings({ useCheckInsForSuggestions: enabled });
    } catch {
      setError('Could not save the suggestion preference. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card stack dash-wide" aria-labelledby="daily-check-in">
      <h2 id="daily-check-in">Daily check-in (optional)</h2>
      <p className="hint">How do you feel today? This subjective training aid is not medical advice. It does not change the session-based recovery estimate.</p>
      <div className="grid-2">
        <label className="field"><span>Readiness to train</span>
          <select value={readiness} onChange={(event) => setReadiness(event.target.value)}>
            <option value="">Not recorded</option>
            <option value="1">1 - Very low</option>
            <option value="2">2 - Low</option>
            <option value="3">3 - Moderate</option>
            <option value="4">4 - High</option>
            <option value="5">5 - Very high</option>
          </select>
        </label>
        <label className="field"><span>Overall soreness</span>
          <select value={soreness} onChange={(event) => setSoreness(event.target.value)}>
            <option value="">Not recorded</option>
            <option value="1">1 - None</option>
            <option value="2">2 - Mild</option>
            <option value="3">3 - Moderate</option>
            <option value="4">4 - High</option>
            <option value="5">5 - Very high</option>
          </select>
        </label>
      </div>
      <div className="row wrap">
        <button type="button" disabled={busy} onClick={() => void save()}>Save today's check-in</button>
        {entry && <button type="button" disabled={busy} onClick={() => void remove()}>Delete today's check-in</button>}
      </div>
      <label className="check">
        <input type="checkbox" disabled={busy} checked={!!app.settings.useCheckInsForSuggestions}
          onChange={(event) => void setPreference(event.target.checked)} />
        Use today's check-in for quick and suggested workouts
      </label>
      <p className="hint">If enabled, readiness 1–2 or soreness 4–5 caps suggested sets or rounds at 2. You can edit the workout. Saved workouts, routines and planner suggestions are not changed.</p>
      {message && <p role="status" className="ok">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}

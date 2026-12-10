import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateWorkout } from '../../domain/generator';
import { adjustSuggestion } from '../../domain/readiness';
import { dateKey } from '../../domain/units';
import { useApp } from '../AppContext';
import { CriteriaForm, defaultCriteria } from '../components/Fields';

export function SuggestPage() {
  const app = useApp();
  const nav = useNavigate();
  const [criteria, setCriteria] = useState(defaultCriteria());
  const [notes, setNotes] = useState<string[]>([]);

  const go = () => {
    const { workout, notes } = generateWorkout({
      exercises: app.exercises, equipment: app.equipment, ownedEquipment: app.owned, criteria, sessions: app.sessions,
      status: app.status, restScale: app.settings.restScale, progression: app.settings,
    });
    setNotes(notes);
    if (workout.items.length) {
      const adjusted = adjustSuggestion(workout, app.checkIns, !!app.settings.useCheckInsForSuggestions, dateKey(new Date()));
      app.setDraft(adjusted.workout);
      nav('/preview', { state: { checkInAdjusted: adjusted.adjusted } });
    }
  };

  return (
    <section className="stack">
      <h1>Suggest a workout</h1>
      <p className="muted">
        Built from your equipment{criteria.useFatigue ? ' and current muscle recovery' : ''}. Combine any options below.
      </p>
      {app.owned.size === 0 && <p className="hint">You haven't registered any equipment, so only bodyweight exercises will be suggested.</p>}
      <p className="hint">Today's check-in influence is {app.settings.useCheckInsForSuggestions ? 'on' : 'off'}; change it on the dashboard.</p>
      <CriteriaForm value={criteria} onChange={setCriteria} />
      <button type="button" className="primary" onClick={go}>Suggest workout</button>
      {notes.length > 0 && <ul role="status" className="warn">{notes.map((n) => <li key={n}>{n}</li>)}</ul>}
    </section>
  );
}

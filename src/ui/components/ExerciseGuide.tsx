import { useState } from 'react';
import { EXERCISE_PHOTO_IDS } from '../../data/exerciseImages';
import { guidanceFor } from '../../data/guidance';
import { primaryMuscles } from '../../domain/fatigue';
import { MUSCLES, MUSCLE_LABELS, type Exercise, type MuscleId } from '../../types';
import { BodyDiagram } from './BodyDiagram';
import { FLOOR, POSES, solve, type Pt, type PoseContext, type Solved } from './poseRig';

const pts = (...p: Pt[]) => p.map((q) => q.join(',')).join(' ');

function Stick({ f }: { f: Solved }) {
  return (
    <g stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <line x1={0} y1={FLOOR} x2={60} y2={FLOOR} strokeWidth={1} style={{ stroke: 'var(--muted)' }} />
      <ContextCue context={f.context} f={f} />
      <g opacity={0.55}>
        {f.K2 && f.F2 && f.toe2 && <polyline points={pts(f.P, f.K2, f.F2, f.toe2)} />}
        {f.E2 && f.W2 && <polyline points={pts(f.N, f.E2, f.W2)} />}
      </g>
      <line x1={f.N[0]} y1={f.N[1]} x2={f.P[0]} y2={f.P[1]} />
      <polyline points={pts(f.P, f.K, f.F, f.toe)} />
      <polyline points={pts(f.N, f.E, f.W)} />
      <circle cx={f.head[0]} cy={f.head[1]} r={3.6} fill="currentColor" stroke="none" />
      {f.bar && <circle cx={f.W[0]} cy={f.W[1]} r={2.6} fill="#f59e0b" stroke="none" />}
    </g>
  );
}

function ContextCue({ context, f }: { context?: PoseContext; f: Solved }) {
  if (!context) return null;
  const anchor = context.anchor;
  return (
    <g data-context={context.kind} stroke="var(--muted)" strokeWidth={1.5} fill="none">
      {context.kind === 'bench' && <path d="M12 47h36M17 47v9M44 47v9" />}
      {context.kind === 'wall' && <path d={`M25 5V${FLOOR}`} />}
      {context.kind === 'band' && (anchor
        ? <><path d={`M${anchor[0]} ${anchor[1]}L${f.W[0]} ${f.W[1]}`} strokeDasharray="2 2" /><circle cx={anchor[0]} cy={anchor[1]} r="2" /></>
        : f.W2 && <path d={`M${f.W[0]} ${f.W[1]}L${f.W2[0]} ${f.W2[1]}`} strokeDasharray="2 2" />)}
      {context.kind === 'cable' && anchor && <><path d={`M${anchor[0]} ${anchor[1]}L${f.W[0]} ${f.W[1]}`} /><circle cx={anchor[0]} cy={anchor[1]} r="2" /></>}
      {context.kind === 'box' && <rect x="41" y="43" width="17" height="14" />}
      {context.kind === 'step' && <path d="M37 56V45H57V56" />}
      {context.kind === 'bars' && <path d="M24 28v29M36 28v29M24 30h12" />}
      {context.kind === 'bike' && <><circle cx="17" cy="51" r="6" /><circle cx="44" cy="51" r="6" /><path d="m17 51 9-12 8 12H17l9-12 8-5h7m-12 5h-5m13-5 4-4" /></>}
      {context.kind === 'rower' && <path d="M11 54h39M17 50v6m4-8h8v3h-8m19-8v10m0-10h5m-5 0-5-7" />}
      {context.kind === 'rope' && <path d="M17 30Q30 -4 43 30" />}
    </g>
  );
}

export function ExerciseGuide({ ex }: { ex: Exercise }) {
  const muscleNames = primaryMuscles(ex).map((m) => MUSCLE_LABELS[m]);
  const g = guidanceFor(ex, muscleNames);
  const frames = g.pose ? POSES[g.pose].map(solve) as [Solved, Solved] : null;
  const fatigue = Object.fromEntries(MUSCLES.map((m) => [m, 0])) as Record<MuscleId, number>;
  const fills = Object.fromEntries(MUSCLES.map((m) => {
    const w = ex.muscles[m as MuscleId] ?? 0;
    return [m, w >= 0.6 ? 'var(--muscle-primary)' : w > 0 ? 'var(--muscle-secondary)' : 'var(--neutral-muscle)'];
  })) as Record<MuscleId, string>;
  const secondary = MUSCLES.filter((m) => (ex.muscles[m] ?? 0) > 0 && (ex.muscles[m] ?? 0) < 0.6).map((m) => MUSCLE_LABELS[m]);
  const [photoFailed, setPhotoFailed] = useState(false);
  const photos = EXERCISE_PHOTO_IDS.has(ex.id) && !photoFailed;
  const base = import.meta.env.BASE_URL;
  const visuals: [string, Solved | null][] = frames
    ? [['Start', frames[0]], ['Finish', frames[1]]]
    : photos ? [['Start', null], ['Finish', null]] : [['Illustration unavailable', null]];
  return (
    <div className="exercise-guide stack" data-testid="exercise-guide">
      <section aria-label="Description">
        <h3>About this exercise</h3>
        <p>{g.description}</p>
      </section>
      <section aria-label="How to perform">
        <h3>How to perform</h3>
        <ol className="steps">{g.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      </section>
      <section aria-label="Visuals">
        <h3>Visuals</h3>
        <div className="visuals">
          {visuals.map(([label, f], i) => (
            <figure key={label}>
              {photos ? (
                <img
                  className="photo" src={`${base}exercise-images/${ex.id}/${i}.jpg`} loading="lazy"
                  alt={`${ex.name} ${label.toLowerCase()} position`} onError={() => setPhotoFailed(true)}
                />
              ) : f ? (
                <svg viewBox="-4 -6 68 66" role="img" aria-label={`${ex.name} ${label.toLowerCase()} position`} className="stick">
                  <Stick f={f} />
                </svg>
              ) : (
                <div className="visual-unavailable" role="status">No verified illustration available.</div>
              )}
              <figcaption>{label}</figcaption>
            </figure>
          ))}
          <figure className="muscle-fig">
            <BodyDiagram fatigue={fatigue} fills={fills} selected={null} onSelect={() => undefined} readOnly />
            <figcaption>
              <span className="swatch primary" /> Primary: {muscleNames.join(', ')}
              {secondary.length > 0 && <><br /><span className="swatch secondary" /> Secondary: {secondary.join(', ')}</>}
            </figcaption>
          </figure>
        </div>
        {photos && <p className="muted small">Photos: Free Exercise DB (public domain).</p>}
      </section>
    </div>
  );
}

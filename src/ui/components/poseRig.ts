import type { PoseKey } from '../../data/guidance';

export type Pt = [number, number];

export interface PoseContext {
  kind: 'band' | 'bench' | 'bike' | 'box' | 'cable' | 'rower' | 'step' | 'wall' | 'rope' | 'bars';
  anchor?: Pt;
}

export const TORSO = 18;
export const THIGH = 12;
export const SHIN = 11.5;
export const UARM = 9.5;
export const FARM = 9.5;
export const FLOOR = 57.5;

/**
 * A pose is described by where the pelvis is, how far the torso leans, and where the feet and
 * wrists should be. Knees and elbows are then solved with two-bone IK so limb lengths stay
 * constant and joints only ever bend in their natural direction.
 */
export interface Spec {
  P?: Pt;
  /** Torso lean in degrees from vertical; positive leans toward +x. */
  a?: number;
  /** Extra neck height (shoulder shrug). */
  lift?: number;
  F?: Pt;
  F2?: Pt;
  W?: Pt;
  W2?: Pt;
  /** Prone body (facing the floor), which mirrors the hinge directions. */
  flip?: boolean;
  /** Seen from the front: knees and elbows bend outward. */
  front?: boolean;
  bar?: boolean;
  /** Explicit foot offset, for a raised heel. */
  toe?: Pt;
  context?: PoseContext;
}

export interface Solved {
  N: Pt; P: Pt; K: Pt; F: Pt; toe: Pt; E: Pt; W: Pt;
  K2?: Pt; F2?: Pt; toe2?: Pt; E2?: Pt; W2?: Pt;
  head: Pt;
  bar: boolean;
  front: boolean;
  flip: boolean;
  context?: PoseContext;
}

const RAD = Math.PI / 180;
const add = (p: Pt, q: Pt): Pt => [p[0] + q[0], p[1] + q[1]];
const scale = (p: Pt, s: number): Pt => [p[0] * s, p[1] * s];

/** Angle (degrees from vertical) that points the torso from the pelvis toward a neck position. */
export const lean = (P: Pt, N: Pt) => Math.atan2(N[0] - P[0], P[1] - N[1]) / RAD;

function limb(A: Pt, T: Pt, l1: number, l2: number, sigma: number, front: boolean) {
  const d: Pt = [T[0] - A[0], T[1] - A[1]];
  const raw = Math.hypot(d[0], d[1]) || 1e-6;
  const dist = Math.min(l1 + l2, Math.max(Math.abs(l1 - l2) + 0.01, raw));
  const u: Pt = [d[0] / raw, d[1] / raw];
  const end = add(A, scale(u, dist));
  const along = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  let n: Pt = [-u[1] * sigma, u[0] * sigma];
  if (front) {
    const a = A[0] + u[0] * along + n[0] * h;
    const b = A[0] + u[0] * along - n[0] * h;
    if (Math.abs(b - A[0]) > Math.abs(a - A[0]) + 1e-6) n = [-n[0], -n[1]];
  }
  const joint = add(add(A, scale(u, along)), scale(n, h));
  return { joint, end, n };
}

export function solve(s: Spec): Solved {
  const P = s.P ?? [30, 34];
  const a = (s.a ?? 0) * RAD;
  const c = s.flip ? -1 : 1;
  const front = !!s.front;
  const N = add(P, scale([Math.sin(a), -Math.cos(a)], TORSO + (s.lift ?? 0)));
  const legSigma = -c, armSigma = c;
  const leg = (T: Pt) => {
    const r = limb(P, T, THIGH, SHIN, legSigma, front);
    const t: Pt = s.toe && T === s.F ? s.toe : front ? [0, 0] : scale(r.n, 4);
    return { K: r.joint, F: r.end, toe: add(r.end, t) };
  };
  const arm = (T: Pt) => {
    const r = limb(N, T, UARM, FARM, armSigma, front);
    return { E: r.joint, W: r.end };
  };
  const F = s.F ?? [30, FLOOR];
  const L = leg(F);
  const A = arm(s.W ?? [30, 80]);
  const dx = N[0] - P[0], dy = N[1] - P[1];
  const len = Math.hypot(dx, dy) || 1;
  const out: Solved = {
    N, P, ...L, ...A,
    head: [N[0] + (dx / len) * 5, N[1] + (dy / len) * 5],
    bar: !!s.bar, front, flip: !!s.flip, context: s.context,
  };
  if (s.F2) { const l2 = leg(s.F2); out.K2 = l2.K; out.F2 = l2.F; out.toe2 = l2.toe; }
  if (s.W2) { const a2 = arm(s.W2); out.E2 = a2.E; out.W2 = a2.W; }
  return out;
}

const FRONT_FEET = { F: [28, FLOOR] as Pt, F2: [32, FLOOR] as Pt };
const HINGE_END: Spec = { P: [19, 37], a: 75, W: [37, 60], bar: true };
const PUSHUP_TOP: Spec = { flip: true, P: [36, 47], a: -63, F: [58, FLOOR], W: [20, 70] };

export const POSES: Record<PoseKey, [Spec, Spec]> = {
  press: [{ W: [35, 15], bar: true }, { W: [31, -6], bar: true }],
  chestPress: [
    { W: [23, 31], W2: [23, 34], context: { kind: 'band', anchor: [56, 27] } },
    { W: [10, 23], W2: [10, 26], context: { kind: 'band', anchor: [56, 27] } },
  ],
  curl: [{ bar: true }, { W: [38, 17], bar: true }],
  bandCurl: [
    { W: [30, 35], context: { kind: 'band', anchor: [30, FLOOR] } },
    { W: [38, 17], context: { kind: 'band', anchor: [30, FLOOR] } },
  ],
  pushdown: [{ W: [37, 17], bar: true }, { W: [33, 40], bar: true }],
  bandPushdown: [
    { W: [37, 17], context: { kind: 'band', anchor: [37, 2] } },
    { W: [33, 40], context: { kind: 'band', anchor: [37, 2] } },
  ],
  pike: [
    { P: [24, 28], a: 52, F: [38, FLOOR], W: [24, FLOOR] },
    { P: [24, 28], a: 52, F: [38, FLOOR], W: [24, 48] },
  ],
  overhead: [{ W: [23, 13], bar: true }, { W: [31, -6], bar: true }],
  facePull: [
    { front: true, ...FRONT_FEET, W: [22, 23], W2: [38, 23], context: { kind: 'cable', anchor: [57, 22] } },
    { front: true, ...FRONT_FEET, W: [22, 13], W2: [38, 13], context: { kind: 'cable', anchor: [57, 22] } },
  ],
  bandFacePull: [
    { front: true, ...FRONT_FEET, W: [22, 23], W2: [38, 23], context: { kind: 'band', anchor: [57, 22] } },
    { front: true, ...FRONT_FEET, W: [22, 13], W2: [38, 13], context: { kind: 'band', anchor: [57, 22] } },
  ],
  pullApart: [
    { front: true, ...FRONT_FEET, W: [24, 24], W2: [36, 24], context: { kind: 'band' } },
    { front: true, ...FRONT_FEET, W: [8, 24], W2: [52, 24], context: { kind: 'band' } },
  ],
  lateral: [
    { front: true, ...FRONT_FEET, W: [26, 70], W2: [34, 70], bar: true },
    { front: true, ...FRONT_FEET, W: [8, 18], W2: [52, 18], bar: true },
  ],
  bandLateral: [
    { front: true, ...FRONT_FEET, W: [26, 50], W2: [34, 50], context: { kind: 'band', anchor: [28, FLOOR] } },
    { front: true, ...FRONT_FEET, W: [8, 18], W2: [52, 18], context: { kind: 'band', anchor: [28, FLOOR] } },
  ],
  burpee: [
    { front: true, P: [30, 34], F: [24, FLOOR], F2: [36, FLOOR], W: [23, 50], W2: [37, 50] },
    { front: true, P: [30, 24], F: [24, 39], F2: [36, 39], W: [20, 0], W2: [40, 0] },
  ],
  frontRaise: [{ bar: true }, { W: [50, 16], bar: true }],
  fly: [
    { front: true, ...FRONT_FEET, W: [10, 22], W2: [50, 22], bar: true },
    { front: true, ...FRONT_FEET, W: [26, 26], W2: [34, 26], bar: true },
  ],
  lyingFly: [
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [25, 39], context: { kind: 'bench' } },
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [34, 50], context: { kind: 'bench' } },
  ],
  shrug: [{ bar: true }, { lift: 2.5, bar: true }],
  carry: [{ bar: true }, { bar: true, F: [27, FLOOR], F2: [34, FLOOR] }],
  calf: [{}, { P: [30, 30.5], F: [30, 54], toe: [4, 3.5] }],
  chop: [{ a: -8, W: [42, 2], bar: true }, { a: 28, P: [28, 35], W: [20, 44], bar: true }],
  squat: [{ W: [38, 22] }, { P: [17, 41], a: 38, W: [36, 26] }],
  wallSit: [
    { P: [29, 39], F: [19, FLOOR], W: [23, 37], context: { kind: 'wall' } },
    { P: [29, 39], F: [19, FLOOR], W: [23, 37], context: { kind: 'wall' } },
  ],
  jumpSquat: [
    { P: [30, 41], a: 25, W: [38, 26] },
    { P: [30, 29], F: [23, 43], F2: [37, 43], W: [19, 5], W2: [41, 5] },
  ],
  boxJump: [
    { P: [30, 41], a: 25, W: [38, 26], context: { kind: 'box' } },
    { P: [30, 32], F: [42, 43], F2: [35, 43], W: [21, 10], W2: [39, 10], context: { kind: 'box' } },
  ],
  thruster: [
    { P: [17, 41], a: 38, W: [36, 26] },
    { W: [31, -6], bar: true },
  ],
  lunge: [
    { F: [36, FLOOR], F2: [24, FLOOR] },
    { P: [30, 44], F: [40, FLOOR], F2: [17, 56] },
  ],
  sideLunge: [
    { front: true, P: [30, 34], F: [20, FLOOR], F2: [40, FLOOR] },
    { front: true, P: [24, 41], F: [13, FLOOR], F2: [48, FLOOR] },
  ],
  sumoSquat: [
    { front: true, P: [30, 34], F: [14, FLOOR], F2: [46, FLOOR], W: [27, 24], W2: [33, 24] },
    { front: true, P: [30, 41], F: [14, FLOOR], F2: [46, FLOOR], W: [27, 31], W2: [33, 31] },
  ],
  stepUp: [
    { P: [30, 34], F: [43, FLOOR], F2: [18, FLOOR], context: { kind: 'step' } },
    { P: [30, 34], F: [43, 45], F2: [18, FLOOR], context: { kind: 'step' } },
  ],
  hinge: [{ bar: true }, HINGE_END],
  swing: [
    { P: [19, 37], a: 72, W: [35, 54], bar: true },
    { W: [37, 27], bar: true },
  ],
  row: [HINGE_END, { ...HINGE_END, W: [34, 38] }],
  pullup: [
    { P: [30, 38], F: [27, 56], W: [30, 1], bar: true },
    { P: [30, 29], F: [28, 50], W: [32, -1], bar: true },
  ],
  latPulldown: [
    { P: [30, 38], a: -4, F: [50, 56], W: [29, 0], context: { kind: 'cable', anchor: [29, -4] } },
    { P: [30, 38], a: -4, F: [50, 56], W: [29, 29], context: { kind: 'cable', anchor: [29, -4] } },
  ],
  seatedRow: [
    { P: [30, 38], F: [51, 56], W: [55, 30], context: { kind: 'cable', anchor: [58, 30] } },
    { P: [30, 38], F: [51, 56], W: [39, 30], context: { kind: 'cable', anchor: [58, 30] } },
  ],
  bandRow: [
    { W: [53, 29], context: { kind: 'band', anchor: [59, 29] } },
    { W: [38, 30], context: { kind: 'band', anchor: [59, 29] } },
  ],
  bandPulldown: [
    { W: [29, 0], context: { kind: 'band', anchor: [29, -4] } },
    { W: [29, 29], context: { kind: 'band', anchor: [29, -4] } },
  ],
  supportedRow: [
    { P: [19, 38], a: 72, F: [52, 56], W: [39, 51], context: { kind: 'bench' } },
    { P: [19, 38], a: 72, F: [52, 56], W: [35, 38], context: { kind: 'bench' } },
  ],
  invertedRow: [
    { flip: true, P: [34, 48], a: -90, F: [58, FLOOR], W: [18, 16] },
    { flip: true, P: [34, 48], a: -90, F: [58, FLOOR], W: [28, 34] },
  ],
  dip: [
    { P: [30, 34], W: [30, 35], context: { kind: 'bars' } },
    { P: [30, 41], W: [30, 35], context: { kind: 'bars' } },
  ],
  benchDip: [
    { P: [38, 37], a: 8, F: [57, FLOOR], W: [22, 24], context: { kind: 'bench' } },
    { P: [38, 43], a: 8, F: [57, FLOOR], W: [22, 24], context: { kind: 'bench' } },
  ],
  hangingLegRaise: [
    { P: [30, 38], F: [27, 56], W: [30, 1], bar: true },
    { P: [30, 38], F: [30, 18], W: [30, 1], bar: true },
  ],
  bench: [
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [16, 36], bar: true },
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [22, 44], bar: true },
  ],
  skullcrusher: [
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [25, 39], context: { kind: 'bench' } },
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [12, 47], context: { kind: 'bench' } },
  ],
  pushup: [
    PUSHUP_TOP,
    { flip: true, P: [35, 53.4], a: -80, F: [58, FLOOR], W: [20, FLOOR] },
  ],
  plank: [
    { flip: true, P: [36, 47], a: -63, F: [58, FLOOR], W: [20, 52] },
    { flip: true, P: [36, 47], a: -63, F: [58, FLOOR], W: [20, 52] },
  ],
  mountainClimber: [
    { flip: true, P: [36, 47], a: -63, F: [58, FLOOR], F2: [44, 44], W: [20, FLOOR] },
    { flip: true, P: [36, 47], a: -63, F: [44, 44], F2: [58, FLOOR], W: [20, FLOOR] },
  ],
  sidePlank: [
    { flip: true, P: [34, 42], a: -90, F: [56, FLOOR], W: [16, FLOOR] },
    { flip: true, P: [34, 38], a: -90, F: [56, FLOOR], W: [16, FLOOR] },
  ],
  hold: [
    { flip: true, P: [32, 54], a: -90, F: [56, 56], W: [-6, 54] },
    { flip: true, P: [32, 54], a: -80, F: [56, 47], W: [-6, 48] },
  ],
  crunch: [
    { P: [34, 54], a: -90, F: [46, FLOOR], W: [12, 50] },
    { P: [34, 54], a: -58, F: [46, FLOOR], W: [15, 40] },
  ],
  bicycleCrunch: [
    { P: [34, 54], a: -90, F: [52, 44], F2: [54, 56], W: [12, 50] },
    { P: [34, 54], a: -70, F: [54, 56], F2: [52, 44], W: [16, 43] },
  ],
  deadBug: [
    { P: [34, 54], a: -90, F: [43, 44], F2: [43, 44], W: [26, 42], W2: [26, 42] },
    { P: [34, 54], a: -90, F: [58, 56], F2: [40, 44], W: [8, 45], W2: [26, 42] },
  ],
  hollowHold: [
    { P: [34, 54], a: -90, F: [52, 48], F2: [55, 49], W: [7, 52], W2: [8, 53] },
    { P: [34, 54], a: -80, F: [50, 44], F2: [53, 45], W: [7, 50], W2: [8, 51] },
  ],
  legRaise: [
    { P: [34, 54], a: -90, F: [58, 56], W: [26, 56] },
    { P: [34, 54], a: -90, F: [34, 26], W: [26, 56] },
  ],
  bridge: [
    { P: [32, 54], a: -90, F: [46, FLOOR], W: [24, 56] },
    { P: [30, 42], a: -90, F: [44, FLOOR], W: [24, 56] },
  ],
  hipThrust: [
    { P: [34, 43], a: -90, F: [46, FLOOR], W: [24, 54], context: { kind: 'bench' } },
    { P: [30, 36], a: -90, F: [44, FLOOR], W: [24, 54], context: { kind: 'bench' } },
  ],
  legCurl: [
    { flip: true, P: [34, 54], a: -90, F: [57, 54], W: [14, 56], context: { kind: 'band', anchor: [58, 54] } },
    { flip: true, P: [34, 54], a: -90, F: [48, 42], W: [14, 56], context: { kind: 'band', anchor: [58, 54] } },
  ],
  run: [
    { a: 8, F: [38, 50], F2: [18, 53], W: [40, 22], W2: [21, 24] },
    { a: 8, F: [18, 53], F2: [38, 50], W: [21, 24], W2: [40, 22] },
  ],
  highKnees: [
    { F: [41, 42], F2: [22, FLOOR], W: [38, 22], W2: [21, 24] },
    { F: [22, FLOOR], F2: [41, 42], W: [21, 24], W2: [38, 22] },
  ],
  bike: [
    { front: true, P: [30, 38], F: [44, 52], F2: [22, 48], W: [28, 26], W2: [40, 26], context: { kind: 'bike' } },
    { front: true, P: [30, 38], F: [22, 48], F2: [44, 52], W: [28, 26], W2: [40, 26], context: { kind: 'bike' } },
  ],
  rower: [
    { P: [31, 39], a: 10, F: [49, 54], W: [50, 30], context: { kind: 'rower' } },
    { P: [31, 34], a: -8, F: [42, 55], W: [35, 31], context: { kind: 'rower' } },
  ],
  jumpRope: [
    { front: true, P: [30, 33], F: [26, 49], F2: [34, 49], W: [18, 30], W2: [42, 30], context: { kind: 'rope' } },
    { front: true, P: [30, 29], F: [26, 44], F2: [34, 44], W: [18, 30], W2: [42, 30], context: { kind: 'rope' } },
  ],
  shadowBox: [
    { front: true, P: [30, 34], F: [22, FLOOR], F2: [38, FLOOR], W: [22, 20], W2: [38, 20] },
    { front: true, P: [29, 34], F: [22, FLOOR], F2: [38, FLOOR], W: [10, 17], W2: [39, 20] },
  ],
  skaterHop: [
    { P: [27, 40], a: 12, F: [22, FLOOR], F2: [43, 45], W: [15, 29], W2: [42, 29] },
    { P: [33, 40], a: -12, F: [38, FLOOR], F2: [17, 45], W: [45, 29], W2: [18, 29] },
  ],
  cleanPress: [
    { P: [30, 34], W: [38, 41], bar: true },
    { P: [30, 34], W: [30, -5], bar: true },
  ],
  jack: [
    { front: true, ...FRONT_FEET, W: [24, 70], W2: [36, 70] },
    { front: true, F: [19, FLOOR], F2: [41, FLOOR], W: [14, 0], W2: [46, 0] },
  ],
  birdDog: [
    { flip: true, P: [30, 42], a: 85, F: [17, 55], F2: [17, 55], W: [44, 55], W2: [44, 55] },
    { flip: true, P: [30, 42], a: 85, F: [17, 55], F2: [10, 41], W: [44, 55], W2: [56, 40] },
  ],
};

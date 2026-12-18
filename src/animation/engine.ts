import { JOINT_NAMES, MOTION_SPECS } from './poses';
import { AnimationId, MotionSpec, Point, Pose } from './types';

/**
 * Smooth Catmull-Rom 1D spline evaluation between p1 and p2
 * using neighbors p0 and p3 for C1 continuous organic motion.
 */
function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Cosine ease in-out for natural acceleration & deceleration.
 */
function easeInOutSine(t: number): number {
  return 0.5 * (1 - Math.cos(Math.PI * t));
}

/**
 * Remap t in [0, 1] with a flat hold plateau at both ends.
 */
function applyHold(t: number, holdRatio: number): number {
  if (holdRatio <= 0) return easeInOutSine(t);
  const halfHold = holdRatio * 0.5;
  if (t <= halfHold) return 0;
  if (t >= 1 - halfHold) return 1;
  const active = (t - halfHold) / (1 - holdRatio);
  return easeInOutSine(active);
}

/**
 * Mirror a Pose horizontally around x = 110 (used for "Switch sides").
 */
export function mirrorPose(pose: Pose): Pose {
  const flip = (pt: Point): Point => [220 - pt[0], pt[1]];
  return {
    head: flip(pose.head),
    neck: flip(pose.neck),
    pelvis: flip(pose.pelvis),
    shoulderL: flip(pose.shoulderR),
    elbowL: flip(pose.elbowR),
    wristL: flip(pose.wristR),
    shoulderR: flip(pose.shoulderL),
    elbowR: flip(pose.elbowL),
    wristR: flip(pose.wristL),
    hipL: flip(pose.hipR),
    kneeL: flip(pose.kneeR),
    ankleL: flip(pose.ankleR),
    hipR: flip(pose.hipL),
    kneeR: flip(pose.kneeL),
    ankleR: flip(pose.ankleL),
  };
}

/**
 * Evaluate a Pose at time `timeMs` for the given AnimationId.
 */
export function evaluatePose(
  animId: AnimationId,
  timeMs: number,
  options?: { reverse?: boolean; mirror?: boolean; reducedMotion?: boolean },
): {
  pose: Pose;
  spec: MotionSpec;
  breathPhase: number;
  breathAction: 'Inhale' | 'Exhale' | 'Breathe steady';
} {
  const spec = MOTION_SPECS[animId];
  const frames = spec.keyframes;
  const count = frames.length;

  let pose: Pose;

  if (options?.reducedMotion || count === 1) {
    // Show key peak posture clearly when reduced motion is preferred
    const idx = count > 1 ? Math.floor(count / 2) : 0;
    pose = { ...frames[idx] };
  } else if (spec.mode === 'cycle') {
    let phase = (timeMs % spec.periodMs) / spec.periodMs;
    if (phase < 0) phase += 1;
    if (options?.reverse) phase = 1 - phase;

    const scaled = phase * count;
    const i1 = Math.floor(scaled) % count;
    const localT = scaled - Math.floor(scaled);

    const i0 = (i1 - 1 + count) % count;
    const i2 = (i1 + 1) % count;
    const i3 = (i1 + 2) % count;

    const p0 = frames[i0];
    const p1 = frames[i1];
    const p2 = frames[i2];
    const p3 = frames[i3];

    const out = {} as Pose;
    for (const j of JOINT_NAMES) {
      out[j] = [
        catmullRom(p0[j][0], p1[j][0], p2[j][0], p3[j][0], localT),
        catmullRom(p0[j][1], p1[j][1], p2[j][1], p3[j][1], localT),
      ];
    }
    pose = out;
  } else {
    // Ping-pong mode across 2..N keyframes with optional hold at ends
    const halfPeriod = spec.periodMs * 0.5;
    const raw = (timeMs % spec.periodMs) / halfPeriod;
    const forward = raw <= 1;
    const unitT = forward ? raw : 2 - raw;
    const eased = applyHold(unitT, spec.holdRatio ?? 0);

    const segCount = count - 1;
    const scaled = Math.min(segCount - 0.0001, Math.max(0, eased * segCount));
    const idx = Math.floor(scaled);
    const localT = scaled - idx;

    const a = frames[idx];
    const b = frames[idx + 1];
    const out = {} as Pose;
    for (const j of JOINT_NAMES) {
      out[j] = [
        a[j][0] + (b[j][0] - a[j][0]) * localT,
        a[j][1] + (b[j][1] - a[j][1]) * localT,
      ];
    }
    pose = out;
  }

  if (options?.mirror) {
    pose = mirrorPose(pose);
  }

  const breathPeriod = spec.breathCycleMs ?? 4000;
  let breathPhase = 0.5 * (1 - Math.cos((2 * Math.PI * timeMs) / breathPeriod));
  let breathAction: 'Inhale' | 'Exhale' | 'Breathe steady' =
    breathPhase >= 0.5 ? 'Inhale' : 'Exhale';

  if (spec.breathSync === 'eccentric' && spec.mode === 'pingpong') {
    // Frame 0 -> end is lowering/loading (Inhale); end -> Frame 0 is pressing/driving up (Exhale)
    const halfPeriod = spec.periodMs * 0.5;
    const raw = (timeMs % spec.periodMs) / halfPeriod;
    const forward = raw <= 1;
    const unitT = forward ? raw : 2 - raw;
    breathPhase = applyHold(unitT, spec.holdRatio ?? 0);
    breathAction = forward ? 'Inhale' : 'Exhale';
  } else if (spec.breathSync === 'concentric' && spec.mode === 'pingpong') {
    // E.g. Glute bridge: Frame 0 -> end is driving hips up (Exhale); end -> Frame 0 is lowering (Inhale)
    const halfPeriod = spec.periodMs * 0.5;
    const raw = (timeMs % spec.periodMs) / halfPeriod;
    const forward = raw <= 1;
    const unitT = forward ? raw : 2 - raw;
    breathPhase = 1 - applyHold(unitT, spec.holdRatio ?? 0);
    breathAction = forward ? 'Exhale' : 'Inhale';
  } else if (spec.breathSync === 'rhythm') {
    breathAction = 'Breathe steady';
  }

  return { pose, spec, breathPhase, breathAction };
}

import { AnimationId } from '../animation/types';

export type PhaseKey = 'warm' | 'run' | 'str' | 'str2' | 'rest' | 'end';

export type PlanId = 'Full body' | 'Easy run' | 'Play day' | 'Rest';

export interface ExerciseStep {
  id: string;
  name: string;
  instruction: string;
  phase: PhaseKey;
  anim: AnimationId;
  durationSec: number;
  roundLabel?: string;
  repsLabel?: string;
  halfwayCue?: string;
  /** True for Jog / Walk interval workouts */
  isIntervalRun?: boolean;
  /** Jog interval length in seconds (default 60) */
  jogSec?: number;
  /** Total jog+walk cycle length in seconds (default 180) */
  cycleSec?: number;
  /** True if halfway switch should visually mirror the figure */
  mirrorOnHalfway?: boolean;
  /** True if halfway switch should reverse circular direction */
  reverseOnHalfway?: boolean;
}

export interface PlanDefinition {
  id: PlanId;
  tagline: string;
  steps: ExerciseStep[];
}

export const PHASE_META: Record<
  PhaseKey,
  { label: string; colorVar: string; accentVar: string }
> = {
  warm: {
    label: 'Warm-Up',
    colorVar: 'var(--phase-warm-bg)',
    accentVar: 'var(--phase-warm-accent)',
  },
  run: {
    label: 'Cardio',
    colorVar: 'var(--phase-run-bg)',
    accentVar: 'var(--phase-run-accent)',
  },
  str: {
    label: 'Strength',
    colorVar: 'var(--phase-str-bg)',
    accentVar: 'var(--phase-str-accent)',
  },
  str2: {
    label: 'Stretch',
    colorVar: 'var(--phase-str2-bg)',
    accentVar: 'var(--phase-str2-accent)',
  },
  rest: {
    label: 'Recovery',
    colorVar: 'var(--phase-rest-bg)',
    accentVar: 'var(--phase-rest-accent)',
  },
  end: {
    label: 'Overview',
    colorVar: 'var(--phase-end-bg)',
    accentVar: 'var(--phase-end-accent)',
  },
};

const WARMUP: ExerciseStep[] = [
  {
    id: 'warm-march',
    name: 'March in place',
    instruction: 'Walk briskly on the spot, knees high, arms swinging freely.',
    phase: 'warm',
    anim: 'march',
    durationSec: 120,
    repsLabel: 'Steady rhythm',
  },
  {
    id: 'warm-arms',
    name: 'Arm circles',
    instruction: 'Extend arms wide. Small controlled circles, then larger. Reverse halfway.',
    phase: 'warm',
    anim: 'arms',
    durationSec: 60,
    halfwayCue: 'Reverse direction',
    reverseOnHalfway: true,
    repsLabel: '30s each way',
  },
  {
    id: 'warm-legs',
    name: 'Leg swings',
    instruction: 'Brace one hand on a wall and swing your outer leg smoothly. Switch halfway.',
    phase: 'warm',
    anim: 'legs',
    durationSec: 60,
    halfwayCue: 'Switch legs',
    mirrorOnHalfway: true,
    repsLabel: '30s each leg',
  },
  {
    id: 'warm-hips',
    name: 'Hip rotations',
    instruction: 'Hands on hips, draw slow wide circles with your pelvis. Reverse halfway.',
    phase: 'warm',
    anim: 'hips',
    durationSec: 60,
    halfwayCue: 'Reverse direction',
    reverseOnHalfway: true,
    repsLabel: '30s each way',
  },
];

function makeIntervalRun(minutes: number): ExerciseStep {
  return {
    id: `run-${minutes}`,
    name: 'Jog and walk',
    instruction: `Jog 1 minute, walk 2 minutes. Stay conversational. ${minutes} minutes total.`,
    phase: 'run',
    anim: 'jog',
    durationSec: minutes * 60,
    isIntervalRun: true,
    repsLabel: '1m jog / 2m walk',
  };
}

function makeStrengthRound(round: 1 | 2): ExerciseStep[] {
  const prefix = `s${round}`;
  const roundLabel = `Round ${round} of 2`;
  return [
    {
      id: `${prefix}-squat`,
      name: 'Squats',
      instruction: 'Feet shoulder-width apart. Sit hips back, chest tall, drive through heels.',
      phase: 'str',
      anim: 'squat',
      durationSec: 45,
      roundLabel,
      repsLabel: '8–12 reps',
    },
    {
      id: `${prefix}-push`,
      name: 'Push-ups',
      instruction: 'Keep body in a straight line and lower your chest. Use knees or a wall if needed.',
      phase: 'str',
      anim: 'push',
      durationSec: 45,
      roundLabel,
      repsLabel: '8–12 reps',
    },
    {
      id: `${prefix}-lunge`,
      name: 'Lunges',
      instruction: 'Step forward with control, drop the back knee smoothly, push back to stand.',
      phase: 'str',
      anim: 'lunge',
      durationSec: 60,
      roundLabel,
      repsLabel: '8–12 each leg',
    },
    {
      id: `${prefix}-bridge`,
      name: 'Glute bridges',
      instruction: 'Lie back with knees bent. Drive hips up, squeeze glutes at top, lower slowly.',
      phase: 'str',
      anim: 'bridge',
      durationSec: 45,
      roundLabel,
      repsLabel: '8–12 reps',
    },
    {
      id: `${prefix}-plank`,
      name: 'Plank',
      instruction: 'Elbows stacked under shoulders, core braced, body in one clean line. Breathe.',
      phase: 'str',
      anim: 'plank',
      durationSec: 30,
      roundLabel,
      repsLabel: 'Isometric hold',
    },
  ];
}

const STRETCHES: ExerciseStep[] = [
  {
    id: 'st-ham',
    name: 'Hamstring stretch',
    instruction: 'Front leg straight, heel planted, hinge gently at the hips. Switch halfway.',
    phase: 'str2',
    anim: 'ham',
    durationSec: 60,
    halfwayCue: 'Switch sides',
    mirrorOnHalfway: true,
    repsLabel: '30s each side',
  },
  {
    id: 'st-quad',
    name: 'Quad stretch',
    instruction: 'Support on a wall, pull heel softly toward your glute, knees together.',
    phase: 'str2',
    anim: 'quad',
    durationSec: 60,
    halfwayCue: 'Switch sides',
    mirrorOnHalfway: true,
    repsLabel: '30s each side',
  },
  {
    id: 'st-calf',
    name: 'Calf stretch',
    instruction: 'Hands braced on wall, back leg straight with heel pressed flat into the floor.',
    phase: 'str2',
    anim: 'calf',
    durationSec: 60,
    halfwayCue: 'Switch sides',
    mirrorOnHalfway: true,
    repsLabel: '30s each side',
  },
  {
    id: 'st-hipflex',
    name: 'Hip flexor stretch',
    instruction: 'Long lunge stance, tuck hips slightly under, glide gently forward.',
    phase: 'str2',
    anim: 'hipflex',
    durationSec: 60,
    halfwayCue: 'Switch sides',
    mirrorOnHalfway: true,
    repsLabel: '30s each side',
  },
  {
    id: 'st-chest',
    name: 'Chest & shoulders',
    instruction: 'Clasp hands behind your back, draw shoulders down and open your chest.',
    phase: 'str2',
    anim: 'chest',
    durationSec: 30,
    repsLabel: 'Slow deep breaths',
  },
];

const REST_BETWEEN_ROUNDS: ExerciseStep = {
  id: 'rest-mid',
  name: 'Active rest',
  instruction: 'Sip water, shake out your arms, and slow your breathing. Round 2 is next.',
  phase: 'rest',
  anim: 'rest',
  durationSec: 60,
  repsLabel: 'Recover & reset',
};

export const PLANS: Record<PlanId, PlanDefinition> = {
  'Full body': {
    id: 'Full body',
    tagline: 'Warm-up, 10-min intervals, 2 strength circuits & full mobility cool-down.',
    steps: [
      ...WARMUP,
      makeIntervalRun(10),
      ...makeStrengthRound(1),
      REST_BETWEEN_ROUNDS,
      ...makeStrengthRound(2),
      ...STRETCHES,
    ],
  },
  'Easy run': {
    id: 'Easy run',
    tagline: 'Joint prep, 21 minutes of conversational jog/walk intervals & leg recovery.',
    steps: [...WARMUP, makeIntervalRun(21), ...STRETCHES],
  },
  'Play day': {
    id: 'Play day',
    tagline: 'Warm-up, 30 minutes of joyful movement (cycling, yoga, or sport) & stretch.',
    steps: [
      ...WARMUP,
      {
        id: 'play-main',
        name: 'Yoga, cycling or sport',
        instruction: 'Pick an activity you genuinely enjoy and keep the effort comfortable.',
        phase: 'run',
        anim: 'play',
        durationSec: 1800,
        repsLabel: '30 min free movement',
      },
      ...STRETCHES,
    ],
  },
  Rest: {
    id: 'Rest',
    tagline: 'No structured workout today. Hydrate, walk gently, eat well, and sleep 7–8 hours.',
    steps: [],
  },
};

export const PLAN_ORDER: PlanId[] = ['Full body', 'Easy run', 'Play day', 'Rest'];

export function getRecommendedPlanForToday(): PlanId {
  const schedule: PlanId[] = [
    'Rest',      // Sun
    'Full body', // Mon
    'Easy run',  // Tue
    'Full body', // Wed
    'Easy run',  // Thu
    'Full body', // Fri
    'Play day',  // Sat
  ];
  return schedule[new Date().getDay()];
}

import { ExerciseStep, PhaseKey } from '../data/routines';

export type UnitSystem = 'metric' | 'imperial';
export type PaceTier = 'gentle' | 'balanced' | 'athletic';
export type IntensityPreference = 'auto' | PaceTier;

export interface BodyProfile {
  heightCm: number | null;
  weightKg: number | null;
  unit: UnitSystem;
  preference: IntensityPreference;
}

export interface BmiSummary {
  bmi: number;
  category: string;
  guidance: string;
  recommendedTier: PaceTier;
  effectiveTier: PaceTier;
}

export const DEFAULT_BODY_PROFILE: BodyProfile = {
  heightCm: null,
  weightKg: null,
  unit: 'metric',
  preference: 'auto',
};

const PROFILE_STORAGE_KEY = 'dr-body-profile';

export function loadBodyProfile(): BodyProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_BODY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<BodyProfile>;
    return {
      heightCm:
        typeof parsed.heightCm === 'number' && parsed.heightCm > 80 && parsed.heightCm < 260
          ? parsed.heightCm
          : null,
      weightKg:
        typeof parsed.weightKg === 'number' && parsed.weightKg > 25 && parsed.weightKg < 300
          ? parsed.weightKg
          : null,
      unit: parsed.unit === 'imperial' ? 'imperial' : 'metric',
      preference:
        parsed.preference === 'gentle' ||
        parsed.preference === 'balanced' ||
        parsed.preference === 'athletic'
          ? parsed.preference
          : 'auto',
    };
  } catch {
    return DEFAULT_BODY_PROFILE;
  }
}

export function saveBodyProfile(profile: BodyProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function computeBmiSummary(profile: BodyProfile): BmiSummary | null {
  if (!profile.heightCm || !profile.weightKg) return null;
  const hMeters = profile.heightCm / 100;
  if (hMeters <= 0) return null;
  const bmi = Math.round((profile.weightKg / (hMeters * hMeters)) * 10) / 10;

  let category = 'Balanced range';
  let guidance =
    'Standard intervals and full range of motion fit well. Progress steadily.';
  let recommendedTier: PaceTier = 'balanced';

  if (bmi < 18.5) {
    category = 'Lighter frame';
    guidance =
      'Focus on controlled strength tempo, muscle activation, and full recovery between sets.';
    recommendedTier = 'gentle';
  } else if (bmi < 25) {
    category = 'Balanced range';
    guidance =
      'Balanced cardio-to-strength pacing with 1 min jog / 2 min walk intervals.';
    recommendedTier = 'balanced';
  } else if (bmi < 28) {
    category = 'Moderate load';
    guidance =
      'Mindful joint alignment and steady controlled reps help build stamina safely.';
    recommendedTier = 'balanced';
  } else {
    category = 'Joint-care focus';
    guidance =
      'Adapts cardio to low-impact intervals, wall/knee push-up options, and extra recovery time.';
    recommendedTier = 'gentle';
  }

  const effectiveTier: PaceTier =
    profile.preference === 'auto' ? recommendedTier : profile.preference;

  return {
    bmi,
    category,
    guidance,
    recommendedTier,
    effectiveTier,
  };
}

export function getEffectiveTier(profile: BodyProfile): PaceTier {
  if (profile.preference !== 'auto') return profile.preference;
  const summary = computeBmiSummary(profile);
  return summary ? summary.recommendedTier : 'balanced';
}

/**
 * Dynamically adapts exercise durations, interval splits, and form cues
 * to match the user's BMI-derived or manually chosen PaceTier.
 */
export function adaptStepsForProfile(
  steps: ExerciseStep[],
  profile: BodyProfile,
): ExerciseStep[] {
  const tier = getEffectiveTier(profile);
  if (tier === 'balanced') return steps;

  return steps.map((step) => {
    if (tier === 'gentle') {
      if (step.isIntervalRun) {
        return {
          ...step,
          instruction:
            'Low-impact option: Brisk walk, or gentle 30s jog / 2m30s walk. Keep joints comfortable.',
          repsLabel: '30s jog / 2.5m walk',
          jogSec: 30,
          cycleSec: 180,
        };
      }
      if (step.anim === 'push') {
        return {
          ...step,
          instruction:
            'Wall, incline, or knee push-ups with a straight torso. Move with smooth control.',
          repsLabel: '6–10 controlled reps',
        };
      }
      if (step.anim === 'squat' || step.anim === 'lunge') {
        return {
          ...step,
          instruction:
            step.anim === 'squat'
              ? 'Sit back to a comfortable depth, chest tall, knees tracking over toes.'
              : 'Short comfortable step, keep torso upright, and use wall balance if helpful.',
          repsLabel: '6–10 controlled reps',
        };
      }
      if (step.anim === 'plank') {
        return {
          ...step,
          durationSec: 25,
          instruction:
            'Forearms or knees down to protect lower back. Keep breathing smoothly.',
          repsLabel: '25s steady hold',
        };
      }
      if (step.phase === 'rest') {
        return {
          ...step,
          durationSec: 90,
          instruction:
            'Take 90 seconds to sip water, catch your breath, and reset for Round 2.',
        };
      }
      return step;
    }

    // Athletic tier
    if (step.isIntervalRun) {
      return {
        ...step,
        instruction: `Athletic cadence: Jog 90s, walk 90s. Stay crisp and rhythmic. ${Math.round(step.durationSec / 60)} minutes total.`,
        repsLabel: '90s jog / 90s walk',
        jogSec: 90,
        cycleSec: 180,
      };
    }
    if (step.anim === 'squat' || step.anim === 'push' || step.anim === 'bridge') {
      return {
        ...step,
        durationSec: 60,
        repsLabel: '12–15 crisp reps',
      };
    }
    if (step.anim === 'plank') {
      return {
        ...step,
        durationSec: 45,
        repsLabel: '45s strong hold',
      };
    }
    if (step.phase === 'rest') {
      return {
        ...step,
        durationSec: 45,
        instruction: 'Quick 45-second reset. Shake out limbs and prepare for Round 2.',
      };
    }
    return step;
  });
}

const PHASE_METS: Record<PhaseKey, number> = {
  warm: 3.5,
  run: 7.0,
  str: 5.0,
  str2: 2.5,
  rest: 1.5,
  end: 1.5,
};

/**
 * Estimates active energy burn (kcal) using MET * weight_kg * hours.
 */
export function estimateSessionCalories(
  steps: ExerciseStep[],
  weightKg: number | null,
): { kcal: number; isPersonalized: boolean } {
  const effectiveWeight = weightKg ?? 70;
  let totalKcal = 0;
  for (const s of steps) {
    const met = PHASE_METS[s.phase] ?? 3.5;
    totalKcal += met * effectiveWeight * (s.durationSec / 3600);
  }
  return {
    kcal: Math.round(totalKcal),
    isPersonalized: weightKg !== null,
  };
}

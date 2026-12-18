import React from 'react';
import {
  ArrowDown,
  BookOpen,
  Play,
  Scale,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  ExerciseStep,
  PHASE_META,
  PLAN_ORDER,
  PLANS,
  PhaseKey,
  PlanId,
} from '../data/routines';
import {
  BodyProfile,
  computeBmiSummary,
  estimateSessionCalories,
  getEffectiveTier,
} from '../utils/bodyProfile';
import { formatMinutes } from '../utils/format';
import { InfoTab } from './InfoModal';

interface HeroSlideProps {
  selectedPlan: PlanId;
  recommendedPlan: PlanId;
  adaptedSteps: ExerciseStep[];
  bodyProfile: BodyProfile;
  autoAdvance: boolean;
  onSelectPlan: (plan: PlanId) => void;
  onBegin: () => void;
  onOpenProfile: () => void;
  onOpenInfo: (tab: InfoTab) => void;
  slideRef: (el: HTMLElement | null) => void;
}

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const TIER_LABEL: Record<'gentle' | 'balanced' | 'athletic', string> = {
  gentle: 'Gentle / Joint-Care',
  balanced: 'Balanced Pace',
  athletic: 'Athletic Pace',
};

export const HeroSlide: React.FC<HeroSlideProps> = ({
  selectedPlan,
  recommendedPlan,
  adaptedSteps,
  bodyProfile,
  autoAdvance,
  onSelectPlan,
  onBegin,
  onOpenProfile,
  onOpenInfo,
  slideRef,
}) => {
  const plan = PLANS[selectedPlan];
  const totalSec = adaptedSteps.reduce((sum, s) => sum + s.durationSec, 0);
  const todayName = DAY_NAMES[new Date().getDay()];
  const bmiSummary = computeBmiSummary(bodyProfile);
  const effectiveTier = getEffectiveTier(bodyProfile);
  const energy = estimateSessionCalories(adaptedSteps, bodyProfile.weightKg);

  // Compute proportional time per phase for the visual breakdown bar
  const phaseTotals: Partial<Record<PhaseKey, number>> = {};
  for (const step of adaptedSteps) {
    phaseTotals[step.phase] = (phaseTotals[step.phase] ?? 0) + step.durationSec;
  }
  const activePhases = (['warm', 'run', 'str', 'rest', 'str2'] as PhaseKey[]).filter(
    (p) => (phaseTotals[p] ?? 0) > 0,
  );

  return (
    <section
      ref={slideRef}
      className="slide slide--end"
      data-slide-index={0}
      aria-label="Workout overview"
    >
      <div className="hero-content">
        <div className="hero-eyebrow">
          <Sparkles size={14} />
          <span>
            {todayName} •{' '}
            {selectedPlan === recommendedPlan
              ? "Today's Focus"
              : 'Custom Selection'}
          </span>
        </div>

        <h1 className="display-title hero-title">
          {selectedPlan === 'Rest' ? 'Rest & Recover' : selectedPlan}
        </h1>

        <div className="hero-plans" role="group" aria-label="Choose routine">
          {PLAN_ORDER.map((id) => {
            const isSelected = id === selectedPlan;
            const isRecommended = id === recommendedPlan;
            return (
              <button
                key={id}
                type="button"
                className={`plan-chip ${isSelected ? 'plan-chip--active' : ''}`}
                onClick={() => onSelectPlan(id)}
              >
                <span>{id}</span>
                {isRecommended && <span className="plan-chip__tag">Today</span>}
              </button>
            );
          })}
        </div>

        <div className="hero-summary-card">
          <p style={{ color: 'var(--ink-muted)', fontSize: '14.5px' }}>
            {plan.tagline}
          </p>

          {adaptedSteps.length > 0 ? (
            <>
              <div className="hero-stats hero-stats--4">
                <div className="hero-stat">
                  <span className="hero-stat__val">
                    {formatMinutes(totalSec)}
                  </span>
                  <span className="hero-stat__lbl">Duration</span>
                </div>
                <div className="hero-stat">
                  <span className="hero-stat__val">{adaptedSteps.length}</span>
                  <span className="hero-stat__lbl">Steps</span>
                </div>
                <div className="hero-stat">
                  <span className="hero-stat__val">~{energy.kcal}</span>
                  <span className="hero-stat__lbl">
                    {energy.isPersonalized ? 'kcal (you)' : 'kcal est.'}
                  </span>
                </div>
              </div>

              <div className="phase-bar" aria-hidden="true">
                {activePhases.map((phase) => {
                  const pct = ((phaseTotals[phase] ?? 0) / totalSec) * 100;
                  return (
                    <div
                      key={phase}
                      className="phase-bar__seg"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: PHASE_META[phase].accentVar,
                      }}
                      title={`${PHASE_META[phase].label}: ${formatMinutes(phaseTotals[phase] ?? 0)}`}
                    />
                  );
                })}
              </div>

              <div className="phase-legend">
                {activePhases.map((phase) => (
                  <span key={phase} className="phase-legend__item">
                    <span
                      className="phase-legend__dot"
                      style={{ backgroundColor: PHASE_META[phase].accentVar }}
                    />
                    {PHASE_META[phase].label}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div style={{ padding: '6px 0', fontSize: '14.5px', fontWeight: 500 }}>
              Active recovery builds strength. Stretch lightly if stiff, drink water, and enjoy the day off.
            </div>
          )}

          {/* Body Profile & Quick Guide Strip */}
          <div className="hero-profile-row">
            <button
              type="button"
              className="profile-pill"
              onClick={onOpenProfile}
            >
              <Scale size={14} />
              <span>
                {bmiSummary
                  ? `BMI ${bmiSummary.bmi} • ${TIER_LABEL[effectiveTier]}`
                  : `Height & Weight (${TIER_LABEL[effectiveTier]})`}
              </span>
              <span className="profile-pill__action">
                {bmiSummary ? 'Edit' : 'Set'}
              </span>
            </button>

            <button
              type="button"
              className="profile-pill"
              onClick={() => onOpenInfo('guide')}
            >
              <BookOpen size={14} />
              <span>How to use</span>
            </button>
          </div>
        </div>

        {adaptedSteps.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={onBegin}
            >
              {autoAdvance ? (
                <Zap size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" />
              )}
              <span>
                {autoAdvance
                  ? `Start ${selectedPlan} (Auto-Flow)`
                  : `Start ${selectedPlan}`}
              </span>
            </button>
            <span className="swipe-hint">
              <ArrowDown size={13} />
              <span>
                {autoAdvance
                  ? 'Hands-free Auto-Flow ON • steps start & advance automatically'
                  : 'Or swipe up to preview'}
              </span>
            </span>
          </div>
        )}
      </div>

      <footer className="hero-disclaimer">
        <ShieldAlert size={14} style={{ flexShrink: 0 }} />
        <span>
          Stop if you feel chest pain or dizziness.{' '}
          <button
            type="button"
            className="text-link"
            onClick={() => onOpenInfo('terms')}
          >
            Terms & Safety
          </button>{' '}
          •{' '}
          <button
            type="button"
            className="text-link"
            onClick={() => onOpenInfo('privacy')}
          >
            Privacy
          </button>
        </span>
      </footer>
    </section>
  );
};

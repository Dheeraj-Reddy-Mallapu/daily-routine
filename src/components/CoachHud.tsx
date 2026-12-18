import React from 'react';
import {
  Check,
  HelpCircle,
  ListChecks,
  Mic,
  MicOff,
  Moon,
  Scale,
  Sun,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ExerciseStep, PHASE_META, PlanId } from '../data/routines';
import { formatClock } from '../utils/format';

interface CoachHudProps {
  planId: PlanId;
  steps: ExerciseStep[];
  activeSlideIndex: number;
  completedIds: Set<string>;
  soundOn: boolean;
  voiceOn: boolean;
  autoAdvance: boolean;
  hasProfile: boolean;
  theme: 'light' | 'dark';
  drawerOpen: boolean;
  onToggleSound: () => void;
  onToggleVoice: () => void;
  onToggleAutoAdvance: () => void;
  onToggleTheme: () => void;
  onOpenProfile: () => void;
  onOpenGuide: () => void;
  onSetDrawerOpen: (open: boolean) => void;
  onJumpToSlide: (slideIndex: number) => void;
}

export const CoachHud: React.FC<CoachHudProps> = ({
  planId,
  steps,
  activeSlideIndex,
  completedIds,
  soundOn,
  voiceOn,
  autoAdvance,
  hasProfile,
  theme,
  drawerOpen,
  onToggleSound,
  onToggleVoice,
  onToggleAutoAdvance,
  onToggleTheme,
  onOpenProfile,
  onOpenGuide,
  onSetDrawerOpen,
  onJumpToSlide,
}) => {
  const totalSlides = steps.length > 0 ? steps.length + 2 : 1;
  const progressPct =
    totalSlides > 1 ? (activeSlideIndex / (totalSlides - 1)) * 100 : 0;

  return (
    <>
      {/* Top Edge Overall Progress Bar */}
      <div className="top-progress" aria-hidden="true">
        <div
          className="top-progress__fill"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Floating Top Bar */}
      <header className="hud">
        <div className="hud__group">
          <button
            type="button"
            className="hud-pill"
            onClick={() => onJumpToSlide(0)}
            title="Scroll to routine overview"
          >
            <span
              className={`hud-brand ${activeSlideIndex > 0 ? 'hud-hide-xs' : ''}`}
            >
              Daily Routine
            </span>
            {activeSlideIndex > 0 && (
              <span className="hud-brand hud-show-xs">DR</span>
            )}
            {steps.length > 0 && (
              <span
                className={`hud-plan-meta ${activeSlideIndex === 0 ? 'hud-hide-xs' : ''}`}
              >
                <span className="hud-divider" />
                <span>
                  {activeSlideIndex === 0
                    ? planId
                    : activeSlideIndex <= steps.length
                      ? `${activeSlideIndex}/${steps.length}`
                      : 'Done'}
                </span>
              </span>
            )}
          </button>
        </div>

        <div className="hud__group">
          <button
            type="button"
            className={`hud-pill ${autoAdvance ? 'hud-pill--active' : ''}`}
            onClick={onToggleAutoAdvance}
            title="Auto-Flow: automatically start & advance steps (A)"
            aria-pressed={autoAdvance}
          >
            <Zap size={14} fill={autoAdvance ? 'currentColor' : 'none'} />
            <span className="hud-hide-xs">
              {autoAdvance ? 'Auto ON' : 'Auto'}
            </span>
          </button>

          <button
            type="button"
            className={`hud-pill hud-pill--icon ${soundOn ? '' : 'hud-pill--muted'}`}
            onClick={onToggleSound}
            title={soundOn ? 'Chimes ON — click to mute (M)' : 'Chimes OFF — click to enable (M)'}
            aria-label={soundOn ? 'Mute chimes' : 'Unmute chimes'}
            aria-pressed={soundOn}
          >
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>

          <button
            type="button"
            className={`hud-pill hud-pill--icon ${voiceOn ? 'hud-pill--active' : ''}`}
            onClick={onToggleVoice}
            title={voiceOn ? 'Voice coach ON — click to disable (V)' : 'Voice coach OFF — click to enable (V)'}
            aria-label={voiceOn ? 'Disable voice coach' : 'Enable voice coach'}
            aria-pressed={voiceOn}
          >
            {voiceOn ? <Mic size={15} /> : <MicOff size={15} />}
          </button>

          <button
            type="button"
            className={`hud-pill hud-pill--icon ${hasProfile ? 'hud-pill--active' : ''}`}
            onClick={onOpenProfile}
            title="Body Profile (Weight, Height & BMI)"
            aria-label="Open Body Profile"
          >
            <Scale size={15} />
          </button>

          <button
            type="button"
            className="hud-pill hud-pill--icon"
            onClick={onOpenGuide}
            title="How to use, Terms & Privacy"
            aria-label="How to use, Terms & Privacy"
          >
            <HelpCircle size={16} />
          </button>

          <button
            type="button"
            className="hud-pill hud-pill--icon"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme (T)`}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {steps.length > 0 && (
            <button
              type="button"
              className="hud-pill hud-pill--icon"
              onClick={() => onSetDrawerOpen(true)}
              title="Open full workout outline"
              aria-label="Open full workout outline"
            >
              <ListChecks size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Right-side vertical progress dots */}
      {totalSlides > 1 && (
        <nav className="rail" aria-label="Workout steps navigation">
          {Array.from({ length: totalSlides }).map((_, idx) => {
            const isActive = idx === activeSlideIndex;
            const step = idx > 0 && idx <= steps.length ? steps[idx - 1] : null;
            const isDone = step ? completedIds.has(step.id) : false;
            const label =
              idx === 0
                ? 'Overview'
                : step
                  ? `${idx}. ${step.name}`
                  : 'Complete';

            return (
              <button
                key={idx}
                type="button"
                className={`rail__dot ${isActive ? 'rail__dot--active' : ''} ${isDone ? 'rail__dot--done' : ''}`}
                onClick={() => onJumpToSlide(idx)}
                title={label}
                aria-label={`Go to ${label}`}
              />
            );
          })}
        </nav>
      )}

      {/* Step Overview Drawer */}
      {drawerOpen && (
        <div
          className="drawer-backdrop"
          onClick={() => onSetDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Workout outline"
        >
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <h3 className="display-title" style={{ fontSize: '28px' }}>
                  {planId}
                </h3>
                <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                  {completedIds.size} of {steps.length} steps completed
                </span>
              </div>
              <button
                type="button"
                className="hud-pill hud-pill--icon"
                onClick={() => onSetDrawerOpen(false)}
                aria-label="Close outline"
              >
                <X size={17} />
              </button>
            </div>

            <div className="drawer-list">
              {steps.map((step, i) => {
                const sIdx = i + 1;
                const isActive = sIdx === activeSlideIndex;
                const isDone = completedIds.has(step.id);
                const phase = PHASE_META[step.phase];
                return (
                  <button
                    key={step.id}
                    type="button"
                    className={`drawer-item ${isActive ? 'drawer-item--active' : ''} ${isDone ? 'drawer-item--done' : ''}`}
                    onClick={() => {
                      onSetDrawerOpen(false);
                      onJumpToSlide(sIdx);
                    }}
                  >
                    <span className="drawer-item__num">
                      {isDone ? <Check size={14} strokeWidth={3} /> : sIdx}
                    </span>
                    <div className="drawer-item__meta">
                      <div className="drawer-item__name">{step.name}</div>
                      <div className="drawer-item__sub">
                        {phase.label} • {formatClock(step.durationSec)}
                        {step.roundLabel ? ` • ${step.roundLabel}` : ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              style={{
                fontSize: '12px',
                color: 'var(--ink-muted)',
                borderTop: '1px solid var(--surface-border)',
                paddingTop: '10px',
              }}
            >
              Shortcuts: <strong>Space</strong> Start/Pause •{' '}
              <strong>↑/↓</strong> Navigate • <strong>A</strong> Auto-Flow •{' '}
              <strong>V</strong> Voice • <strong>M</strong> Mute
            </div>
          </div>
        </div>
      )}
    </>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Zap,
} from 'lucide-react';
import { AnimationId } from '../animation/types';
import { ExerciseStep, PHASE_META } from '../data/routines';
import { coachAudio } from '../utils/audio';
import { formatClock } from '../utils/format';
import { FigureStage } from './FigureStage';

interface ExerciseSlideProps {
  step: ExerciseStep;
  stepNumber: number;
  totalSteps: number;
  slideIndex: number;
  isActiveSlide: boolean;
  autoAdvance: boolean;
  autoStartSignal: number;
  reducedMotion: boolean;
  isCompleted: boolean;
  registerControls: (
    slideIndex: number,
    controls: { toggle: () => void; reset: () => void; pause: () => void },
  ) => void;
  onCompleteStep: (stepId: string) => void;
  onNextSlide: (autoStartNext?: boolean) => void;
  onRunningChange: (isRunning: boolean) => void;
  slideRef: (el: HTMLElement | null) => void;
}

const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const ExerciseSlide: React.FC<ExerciseSlideProps> = ({
  step,
  stepNumber,
  totalSteps,
  slideIndex,
  isActiveSlide,
  autoAdvance,
  autoStartSignal,
  reducedMotion,
  isCompleted,
  registerControls,
  onCompleteStep,
  onNextSlide,
  onRunningChange,
  slideRef,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(step.durationSec);
  const [isRunning, setIsRunning] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [halfwayTriggered, setHalfwayTriggered] = useState(false);
  const [intervalPhase, setIntervalPhase] = useState<'Jog' | 'Walk'>('Jog');
  const [autoCountdown, setAutoCountdown] = useState<number | null>(null);

  const endAtRef = useRef<number>(0);
  const lastSecRef = useRef<number>(step.durationSec);
  const intervalPhaseRef = useRef<'Jog' | 'Walk'>('Jog');
  const halfwayRef = useRef<boolean>(false);
  const lastAutoSignalRef = useRef<number>(0);

  const jogSec = step.jogSec ?? 60;
  const cycleSec = step.cycleSec ?? 180;

  // Reset if the plan/step/adaptation changes
  useEffect(() => {
    setSecondsLeft(step.durationSec);
    setIsRunning(false);
    setIsFinished(false);
    setHalfwayTriggered(false);
    setIntervalPhase('Jog');
    setAutoCountdown(null);
    lastSecRef.current = step.durationSec;
    intervalPhaseRef.current = 'Jog';
    halfwayRef.current = false;
  }, [step.id, step.durationSec]);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
    setAutoCountdown(null);
    onRunningChange(false);
  }, [onRunningChange]);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setIsFinished(false);
    setSecondsLeft(step.durationSec);
    setHalfwayTriggered(false);
    setIntervalPhase('Jog');
    setAutoCountdown(null);
    lastSecRef.current = step.durationSec;
    intervalPhaseRef.current = 'Jog';
    halfwayRef.current = false;
    onRunningChange(false);
  }, [step.durationSec, onRunningChange]);

  const startTimer = useCallback(() => {
    void coachAudio.unlock();
    const startFrom = secondsLeft <= 0 || isFinished ? step.durationSec : secondsLeft;
    if (secondsLeft <= 0 || isFinished) {
      setSecondsLeft(step.durationSec);
      setIsFinished(false);
      setHalfwayTriggered(false);
      halfwayRef.current = false;
      lastSecRef.current = step.durationSec;
    }
    setAutoCountdown(null);
    endAtRef.current = Date.now() + startFrom * 1000;
    setIsRunning(true);
    onRunningChange(true);
    void coachAudio.cue('start', `${step.name}. Begin.`);
  }, [secondsLeft, isFinished, step.durationSec, step.name, onRunningChange]);

  const toggleTimer = useCallback(() => {
    if (isRunning) {
      pauseTimer();
      void coachAudio.cue('pause');
    } else {
      startTimer();
    }
  }, [isRunning, pauseTimer, startTimer]);

  // Auto-start when signaled by Auto-Flow transition
  useEffect(() => {
    if (
      autoStartSignal > 0 &&
      autoStartSignal !== lastAutoSignalRef.current &&
      isActiveSlide
    ) {
      lastAutoSignalRef.current = autoStartSignal;
      const t = window.setTimeout(() => {
        startTimer();
      }, 420);
      return () => window.clearTimeout(t);
    }
  }, [autoStartSignal, isActiveSlide, startTimer]);

  // Register imperative keyboard controls with parent
  useEffect(() => {
    registerControls(slideIndex, {
      toggle: toggleTimer,
      reset: resetTimer,
      pause: pauseTimer,
    });
  }, [slideIndex, registerControls, toggleTimer, resetTimer, pauseTimer]);

  // Automatically pause if user swipes away from this slide
  useEffect(() => {
    if (!isActiveSlide && isRunning) {
      pauseTimer();
    }
    if (!isActiveSlide && autoCountdown !== null) {
      setAutoCountdown(null);
    }
  }, [isActiveSlide, isRunning, autoCountdown, pauseTimer]);

  // Drift-corrected countdown loop
  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((endAtRef.current - Date.now()) / 1000),
      );
      const prev = lastSecRef.current;

      if (remaining !== prev) {
        lastSecRef.current = remaining;
        setSecondsLeft(remaining);

        // 3-2-1 countdown audio pips
        if (remaining > 0 && remaining <= 3) {
          void coachAudio.cue('tick');
        }

        // Jog / Walk cycle
        if (step.isIntervalRun && remaining > 0) {
          const elapsed = step.durationSec - remaining;
          const nextPhase: 'Jog' | 'Walk' =
            elapsed % cycleSec < jogSec ? 'Jog' : 'Walk';
          if (nextPhase !== intervalPhaseRef.current) {
            intervalPhaseRef.current = nextPhase;
            setIntervalPhase(nextPhase);
            void coachAudio.cue('switch', `${nextPhase} now.`);
          }
        }

        // Halfway switch cue
        const half = step.durationSec / 2;
        if (
          step.halfwayCue &&
          !halfwayRef.current &&
          prev > half &&
          remaining <= half &&
          remaining > 0
        ) {
          halfwayRef.current = true;
          setHalfwayTriggered(true);
          void coachAudio.cue('switch', step.halfwayCue);
        }

        // Finished!
        if (remaining === 0) {
          setIsRunning(false);
          setIsFinished(true);
          onRunningChange(false);
          onCompleteStep(step.id);
          void coachAudio.cue(
            'complete',
            autoAdvance ? 'Done. Next exercise.' : 'Step complete.',
          );
          if (autoAdvance) {
            setAutoCountdown(3);
          }
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 120);
    return () => window.clearInterval(id);
  }, [
    isRunning,
    step.durationSec,
    step.isIntervalRun,
    step.halfwayCue,
    step.id,
    jogSec,
    cycleSec,
    autoAdvance,
    onCompleteStep,
    onRunningChange,
  ]);

  // Auto-advance 3-2-1 transition (scrolls AND auto-starts next step!)
  useEffect(() => {
    if (autoCountdown === null) return;
    if (autoCountdown <= 0) {
      setAutoCountdown(null);
      onNextSlide(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoCountdown, onNextSlide]);

  // Determine live animation variant (Jog vs Walk, mirrored side, reversed direction)
  let activeAnim: AnimationId = step.anim;
  if (step.isIntervalRun) {
    activeAnim = intervalPhase === 'Walk' ? 'walk' : 'jog';
  }

  const progress =
    step.durationSec > 0 ? 1 - secondsLeft / step.durationSec : 1;
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

  let cueText = step.repsLabel ?? 'Hold steady pace';
  let cueHighlight = false;
  if (isFinished) {
    cueText = 'Step complete!';
    cueHighlight = true;
  } else if (step.isIntervalRun && (isRunning || secondsLeft < step.durationSec)) {
    cueText = `${intervalPhase} now`;
    cueHighlight = intervalPhase === 'Jog';
  } else if (halfwayTriggered && step.halfwayCue) {
    cueText = step.halfwayCue;
    cueHighlight = true;
  }

  const phaseInfo = PHASE_META[step.phase];
  const isUrgent = isRunning && secondsLeft > 0 && secondsLeft <= 3;

  return (
    <section
      ref={slideRef}
      className={`slide slide--${step.phase}`}
      data-slide-index={slideIndex}
      aria-label={`Step ${stepNumber} of ${totalSteps}: ${step.name}`}
    >
      <div className="exercise-shell">
        {/* Header */}
        <header className="exercise-header">
          <div className="phase-badge">
            <span className="phase-badge__dot" />
            <span>
              {phaseInfo.label} • {stepNumber} / {totalSteps}
            </span>
            {autoAdvance && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  marginLeft: '4px',
                  paddingLeft: '6px',
                  borderLeft: '1px solid var(--surface-border)',
                }}
                title="Auto-Flow mode is active"
              >
                <Zap size={11} fill="currentColor" />
                Auto
              </span>
            )}
            {isCompleted && <Check size={13} strokeWidth={3} />}
          </div>
          <h2 className="display-title exercise-title">{step.name}</h2>
        </header>

        {/* Stage + Coach Controls */}
        <div className="exercise-body">
          <FigureStage
            animId={activeAnim}
            label={step.name}
            isRunning={isRunning}
            reverse={Boolean(step.reverseOnHalfway && halfwayTriggered)}
            mirror={Boolean(step.mirrorOnHalfway && halfwayTriggered)}
            reducedMotion={reducedMotion}
          />

          <div className="exercise-coach">
            <p className="exercise-instruction">
              {step.roundLabel && (
                <span className="exercise-round-tag">{step.roundLabel} —</span>
              )}
              {step.instruction}
            </p>

            <div className="timer-cluster">
              <div className="timer-ring-wrap">
                <svg className="timer-ring-svg" viewBox="0 0 132 132">
                  <circle
                    className="timer-ring-track"
                    cx="66"
                    cy="66"
                    r={RING_RADIUS}
                  />
                  <circle
                    className="timer-ring-fill"
                    cx="66"
                    cy="66"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <span
                  className={`timer-digits ${isUrgent ? 'timer-digits--urgent' : ''}`}
                >
                  {formatClock(secondsLeft)}
                </span>
              </div>

              <div className="timer-meta">
                <div
                  className={`cue-pill ${cueHighlight ? 'cue-pill--highlight' : ''}`}
                  aria-live="polite"
                >
                  {cueText}
                </div>
                {step.halfwayCue && !halfwayTriggered && (
                  <span className="reps-label">
                    Cue at {formatClock(Math.floor(step.durationSec / 2))}
                  </span>
                )}
                {step.isIntervalRun && (
                  <span className="reps-label">
                    {jogSec}s jog • {cycleSec - jogSec}s walk
                  </span>
                )}
              </div>
            </div>

            {autoCountdown !== null && (
              <div className="auto-banner" role="status">
                <Zap size={14} fill="currentColor" />
                <span>Auto-starting next in {autoCountdown}s…</span>
                <button
                  type="button"
                  onClick={() => setAutoCountdown(null)}
                  style={{
                    background: 'rgba(255,255,255,0.2)',
                    border: 'none',
                    color: 'inherit',
                    borderRadius: '999px',
                    padding: '2px 9px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="exercise-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={toggleTimer}
              >
                {isRunning ? (
                  <>
                    <Pause size={17} fill="currentColor" />
                    <span>Pause</span>
                  </>
                ) : isFinished ? (
                  <>
                    <RotateCcw size={17} />
                    <span>Restart</span>
                  </>
                ) : secondsLeft < step.durationSec ? (
                  <>
                    <Play size={17} fill="currentColor" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Play size={17} fill="currentColor" />
                    <span>Start timer</span>
                  </>
                )}
              </button>

              {secondsLeft < step.durationSec && (
                <button
                  type="button"
                  className="btn btn--soft"
                  onClick={resetTimer}
                  title="Reset timer"
                  aria-label="Reset timer"
                >
                  <RotateCcw size={17} />
                </button>
              )}

              <button
                type="button"
                className="btn"
                onClick={() => {
                  pauseTimer();
                  onCompleteStep(step.id);
                  onNextSlide(autoAdvance);
                }}
              >
                <span>Done, next</span>
                <SkipForward size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Footer subtle hint */}
        <div className="swipe-hint" aria-hidden="true">
          <ArrowDown size={13} />
          <span>Swipe up for next</span>
        </div>
      </div>
    </section>
  );
};

import React from 'react';
import { ArrowUp, CheckCircle2, Droplets, Moon, Utensils } from 'lucide-react';
import { PlanId } from '../data/routines';
import { formatMinutes } from '../utils/format';

interface CompleteSlideProps {
  planId: PlanId;
  completedCount: number;
  totalSteps: number;
  totalDurationSec: number;
  slideIndex: number;
  onBackToStart: () => void;
  slideRef: (el: HTMLElement | null) => void;
}

export const CompleteSlide: React.FC<CompleteSlideProps> = ({
  planId,
  completedCount,
  totalSteps,
  totalDurationSec,
  slideIndex,
  onBackToStart,
  slideRef,
}) => {
  return (
    <section
      ref={slideRef}
      className="slide slide--end"
      data-slide-index={slideIndex}
      aria-label="Workout complete"
    >
      <div style={{ height: '1px' }} />

      <div className="complete-card">
        <div className="complete-badge">
          <CheckCircle2 size={38} strokeWidth={2.2} />
        </div>

        <h2 className="display-title" style={{ fontSize: 'clamp(40px, 8vw, 64px)' }}>
          Session Complete
        </h2>

        <p style={{ color: 'var(--ink-muted)', maxWidth: '34ch', fontSize: '16px' }}>
          Strong work on <strong>{planId}</strong>. Consistency beats intensity — show up again tomorrow.
        </p>

        <div className="hero-stats" style={{ width: '100%' }}>
          <div className="hero-stat">
            <span className="hero-stat__val">
              {completedCount}/{totalSteps}
            </span>
            <span className="hero-stat__lbl">Steps Done</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat__val">
              {formatMinutes(totalDurationSec)}
            </span>
            <span className="hero-stat__lbl">Routine</span>
          </div>
          <div className="hero-stat">
            <span className="hero-stat__val">100%</span>
            <span className="hero-stat__lbl">Effort</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '10px',
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--ink-muted)',
          }}
        >
          <span className="phase-badge">
            <Droplets size={13} /> Hydrate
          </span>
          <span className="phase-badge">
            <Utensils size={13} /> Protein meal
          </span>
          <span className="phase-badge">
            <Moon size={13} /> 7–8h sleep
          </span>
        </div>

        <button
          type="button"
          className="btn btn--primary"
          onClick={onBackToStart}
        >
          <ArrowUp size={17} />
          <span>Back to start</span>
        </button>
      </div>

      <div style={{ height: '1px' }} />
    </section>
  );
};

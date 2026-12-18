import React, { useState } from 'react';
import {
  BookOpen,
  FileText,
  Keyboard,
  ShieldCheck,
  Volume2,
  Wind,
  X,
  Zap,
} from 'lucide-react';

export type InfoTab = 'guide' | 'terms' | 'privacy';

interface InfoModalProps {
  initialTab?: InfoTab;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({
  initialTab = 'guide',
  onClose,
}) => {
  const [tab, setTab] = useState<InfoTab>(initialTab);

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="How to use, terms, and privacy"
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <BookOpen size={20} />
            <h3 className="display-title" style={{ fontSize: '26px' }}>
              Guide & Legal
            </h3>
          </div>
          <button
            type="button"
            className="hud-pill hud-pill--icon"
            onClick={onClose}
            aria-label="Close guide"
          >
            <X size={17} />
          </button>
        </div>

        <div className="segmented" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'guide'}
            className={`segmented__btn ${tab === 'guide' ? 'segmented__btn--active' : ''}`}
            onClick={() => setTab('guide')}
          >
            How to Use
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'terms'}
            className={`segmented__btn ${tab === 'terms' ? 'segmented__btn--active' : ''}`}
            onClick={() => setTab('terms')}
          >
            Terms & Safety
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'privacy'}
            className={`segmented__btn ${tab === 'privacy' ? 'segmented__btn--active' : ''}`}
            onClick={() => setTab('privacy')}
          >
            Privacy
          </button>
        </div>

        <div className="info-scroll">
          {tab === 'guide' && (
            <div className="info-list">
              <div className="info-block">
                <h4>1. Pick today’s routine & swipe through</h4>
                <p>
                  Daily Routine highlights a balanced weekly plan automatically
                  (<strong>Full body</strong> Mon/Wed/Fri, <strong>Easy run</strong> Tue/Thu,{' '}
                  <strong>Play day</strong> Sat, <strong>Rest</strong> Sun), or switch plans anytime.
                  Scroll or swipe vertically like short videos, or tap the right-side rail or outline icon to jump to any step.
                </p>
              </div>

              <div className="info-block">
                <h4>
                  <Wind size={15} /> 2. Follow the dotted breathing ring
                </h4>
                <p>
                  The dotted circle around the athlete’s chest is a live breathing guide:
                  it <strong>expands on Inhale</strong> (lowering into squats/push-ups or deep holds) and{' '}
                  <strong>contracts on Exhale</strong> (pressing up). Tap <strong>1× pace</strong> in the corner to slow demos to <strong>0.75×</strong> for form study.
                </p>
              </div>

              <div className="info-block">
                <h4>
                  <Zap size={15} /> 3. Auto-Flow vs Manual mode
                </h4>
                <p>
                  When <strong>Auto</strong> is ON in the top bar, tapping <strong>Start</strong> auto-starts Step 1, and each completed step counts down 3 seconds before scrolling and starting the next exercise automatically—completely hands-free.
                </p>
              </div>

              <div className="info-block">
                <h4>
                  <Volume2 size={15} /> 4. Chimes & Voice Coach
                </h4>
                <p>
                  Enable <strong>Sound</strong> for synthesized Web Audio start, 3-2-1 countdown, halfway switch, and Jog/Walk interval chimes. Enable <strong>Voice</strong> for spoken cues (such as <em>“Switch sides”</em> or <em>“Jog now”</em>).
                </p>
              </div>

              <div className="info-block">
                <h4>5. Body Profile (Weight, Height & BMI)</h4>
                <p>
                  Tap <strong>Body Profile</strong> on the start screen or top bar to enter your height and weight. Daily Routine computes your BMI, tailors interval/rep/rest pacing (such as joint-care push-ups and low-impact intervals), and estimates session calorie burn.
                </p>
              </div>

              <div className="info-block">
                <h4>
                  <Keyboard size={15} /> Keyboard Shortcuts
                </h4>
                <p>
                  <strong>Space</strong> Start/Pause • <strong>↑ / ↓</strong> or{' '}
                  <strong>J / K</strong> Prev/Next slide • <strong>A</strong> Auto-Flow •{' '}
                  <strong>M</strong> Mute chimes • <strong>V</strong> Voice •{' '}
                  <strong>T</strong> Theme • <strong>R</strong> Reset timer.
                </p>
              </div>
            </div>
          )}

          {tab === 'terms' && (
            <div className="info-list">
              <div className="info-block">
                <h4>
                  <FileText size={15} /> Terms & Conditions
                </h4>
                <p>
                  Daily Routine is provided free and open source under the{' '}
                  <strong>MIT License</strong> for personal educational and general fitness guidance.
                  By using this application, you agree that it is provided “as is” without warranties of any kind.
                </p>
              </div>

              <div className="info-block">
                <h4>Medical & Exercise Safety Disclaimer</h4>
                <p>
                  This app is <strong>not medical advice</strong> and does not replace consultation with a physician, physical therapist, or certified trainer.
                  Consult a healthcare professional before starting any exercise program, especially if you have cardiovascular conditions, injuries, dizziness, or chronic pain.
                </p>
                <p style={{ marginTop: '6px' }}>
                  <strong>Stop exercising immediately</strong> if you experience chest pain, shortness of breath beyond normal exertion, lightheadedness, or sharp joint pain.
                </p>
              </div>

              <div className="info-block">
                <h4>BMI & Calorie Estimate Limitations</h4>
                <p>
                  Body Mass Index (BMI) and MET-based calorie estimates are general population screening heuristics and do not account for muscle mass, bone density, age, or individual metabolic differences. Always prioritize how your joints and breathing feel over app targets.
                </p>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="info-list">
              <div className="info-block">
                <h4>
                  <ShieldCheck size={15} /> 100% Local-First Privacy
                </h4>
                <p>
                  Daily Routine runs entirely inside your browser as a static web application.
                  <strong> No account, no server, no cookies, and no tracking analytics</strong> are used.
                </p>
              </div>

              <div className="info-block">
                <h4>What is stored on your device</h4>
                <p>
                  Your theme preference, sound/voice/auto-flow settings, and optional height/weight profile are saved only in your browser’s <code>localStorage</code>.
                  You can clear them anytime by clicking <strong>Reset</strong> in Body Profile or clearing site data.
                </p>
              </div>

              <div className="info-block">
                <h4>Third-Party Assets</h4>
                <p>
                  Display typography is loaded from Google Fonts (<code>Barlow</code> and <code>Barlow Condensed</code>); no personal fitness metrics or identifiers are transmitted externally.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

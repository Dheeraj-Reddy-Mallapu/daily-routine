import React, { useEffect, useRef, useState } from 'react';
import { evaluatePose } from '../animation/engine';
import { MOTION_SPECS } from '../animation/poses';
import { AnimationId, Point } from '../animation/types';

interface FigureStageProps {
  animId: AnimationId;
  label: string;
  isRunning: boolean;
  reverse?: boolean;
  mirror?: boolean;
  reducedMotion: boolean;
}

const pt = (p: Point) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
const chain = (...pts: Point[]) => 'M ' + pts.map(pt).join(' L ');

export const FigureStage: React.FC<FigureStageProps> = ({
  animId,
  label,
  isRunning,
  reverse = false,
  mirror = false,
  reducedMotion,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [speed, setSpeed] = useState<1 | 0.75>(1);
  const [breathText, setBreathText] = useState<
    'Inhale' | 'Exhale' | 'Breathe steady'
  >('Inhale');
  const isVisibleRef = useRef(true);
  const timeAccumRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  // SVG element refs for zero-React-rerender 60fps updates
  const shadowRef = useRef<SVGEllipseElement | null>(null);
  const breathRingRef = useRef<SVGCircleElement | null>(null);
  const focusGlowRef = useRef<SVGCircleElement | null>(null);
  const farArmRef = useRef<SVGPathElement | null>(null);
  const farLegRef = useRef<SVGPathElement | null>(null);
  const torsoRef = useRef<SVGPathElement | null>(null);
  const nearArmRef = useRef<SVGPathElement | null>(null);
  const nearLegRef = useRef<SVGPathElement | null>(null);
  const headRef = useRef<SVGCircleElement | null>(null);
  const gazeRef = useRef<SVGCircleElement | null>(null);
  const jointDotsRef = useRef<(SVGCircleElement | null)[]>([]);

  const spec = MOTION_SPECS[animId];
  const hasBreathingCue = Boolean(spec.breathCycleMs || spec.breathSync);

  // Observe visibility so off-screen slides consume zero CPU/GPU
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (!entry.isIntersecting) {
          lastFrameRef.current = null;
        }
      },
      { threshold: 0.1 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Animation loop
  useEffect(() => {
    let rafId = 0;
    let lastBreathLabel: 'Inhale' | 'Exhale' | 'Breathe steady' = 'Inhale';

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (!isVisibleRef.current) return;

      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(64, now - lastFrameRef.current);
      lastFrameRef.current = now;

      // Always animate demo gently so user sees the move even before hitting Start;
      // gently slow idle preview to 0.72x and active timer to full selected speed
      const pace = (isRunning ? 1 : 0.75) * speed;
      timeAccumRef.current += dt * pace;

      const { pose, spec: currentSpec, breathPhase, breathAction } = evaluatePose(
        animId,
        timeAccumRef.current,
        { reverse, mirror, reducedMotion },
      );

      if (hasBreathingCue && breathAction !== lastBreathLabel) {
        lastBreathLabel = breathAction;
        setBreathText(breathAction);
      }

      const far = currentSpec.farSide;
      const farIsL = far === 'L';

      // Far arm & leg (for 2.5D depth)
      if (far === 'none') {
        farArmRef.current?.setAttribute('d', '');
        farLegRef.current?.setAttribute('d', '');
        nearArmRef.current?.setAttribute(
          'd',
          chain(pose.shoulderL, pose.elbowL, pose.wristL) +
            ' ' +
            chain(pose.shoulderR, pose.elbowR, pose.wristR),
        );
        nearLegRef.current?.setAttribute(
          'd',
          chain(pose.hipL, pose.kneeL, pose.ankleL) +
            ' ' +
            chain(pose.hipR, pose.kneeR, pose.ankleR),
        );
      } else {
        const fShoulder = farIsL ? pose.shoulderL : pose.shoulderR;
        const fElbow = farIsL ? pose.elbowL : pose.elbowR;
        const fWrist = farIsL ? pose.wristL : pose.wristR;
        const fHip = farIsL ? pose.hipL : pose.hipR;
        const fKnee = farIsL ? pose.kneeL : pose.kneeR;
        const fAnkle = farIsL ? pose.ankleL : pose.ankleR;

        const nShoulder = farIsL ? pose.shoulderR : pose.shoulderL;
        const nElbow = farIsL ? pose.elbowR : pose.elbowL;
        const nWrist = farIsL ? pose.wristR : pose.wristL;
        const nHip = farIsL ? pose.hipR : pose.hipL;
        const nKnee = farIsL ? pose.kneeR : pose.kneeL;
        const nAnkle = farIsL ? pose.ankleR : pose.ankleL;

        farArmRef.current?.setAttribute('d', chain(fShoulder, fElbow, fWrist));
        farLegRef.current?.setAttribute('d', chain(fHip, fKnee, fAnkle));
        nearArmRef.current?.setAttribute('d', chain(nShoulder, nElbow, nWrist));
        nearLegRef.current?.setAttribute('d', chain(nHip, nKnee, nAnkle));
      }

      // Spine + Shoulder yoke + Pelvis bar
      torsoRef.current?.setAttribute(
        'd',
        chain(pose.neck, pose.pelvis) +
          ' ' +
          chain(pose.shoulderL, pose.shoulderR) +
          ' ' +
          chain(pose.hipL, pose.hipR),
      );

      // Head + directional gaze dot
      headRef.current?.setAttribute('cx', pose.head[0].toFixed(1));
      headRef.current?.setAttribute('cy', pose.head[1].toFixed(1));

      const gazeDirX = mirror ? -currentSpec.gaze[0] : currentSpec.gaze[0];
      const gazeDirY = currentSpec.gaze[1];
      if (gazeDirX === 0 && gazeDirY === 0) {
        gazeRef.current?.setAttribute('opacity', '0');
      } else {
        gazeRef.current?.setAttribute('opacity', '0.75');
        gazeRef.current?.setAttribute('cx', (pose.head[0] + gazeDirX).toFixed(1));
        gazeRef.current?.setAttribute('cy', (pose.head[1] + gazeDirY).toFixed(1));
      }

      // Articulated joint highlights (elbows & knees)
      const jointPts: Point[] = [
        pose.elbowL,
        pose.elbowR,
        pose.kneeL,
        pose.kneeR,
      ];
      jointPts.forEach((jp, idx) => {
        const dot = jointDotsRef.current[idx];
        if (dot) {
          dot.setAttribute('cx', jp[0].toFixed(1));
          dot.setAttribute('cy', jp[1].toFixed(1));
        }
      });

      // Dynamic ground shadow tracking center of mass
      const comX = pose.pelvis[0];
      const lowestFootY = Math.max(pose.ankleL[1], pose.ankleR[1]);
      const heightOffFloor = Math.max(0, 196 - lowestFootY);
      const shadowRx = Math.max(20, 34 - heightOffFloor * 0.45);
      const shadowOpacity = Math.max(0.06, 0.2 - heightOffFloor * 0.004);
      shadowRef.current?.setAttribute('cx', comX.toFixed(1));
      shadowRef.current?.setAttribute('rx', shadowRx.toFixed(1));
      shadowRef.current?.setAttribute('opacity', shadowOpacity.toFixed(3));

      // Subtle active focus joint halo
      const fj = pose[currentSpec.focusJoint];
      if (focusGlowRef.current && fj) {
        focusGlowRef.current.setAttribute('cx', fj[0].toFixed(1));
        focusGlowRef.current.setAttribute('cy', fj[1].toFixed(1));
        const pulseR = 13 + breathPhase * 5;
        focusGlowRef.current.setAttribute('r', pulseR.toFixed(1));
      }

      // Breath ring centered on torso ribcage — expands on Inhale, contracts on Exhale
      if (breathRingRef.current) {
        if (hasBreathingCue) {
          const chestX = pose.neck[0] * 0.6 + pose.pelvis[0] * 0.4;
          const chestY = pose.neck[1] * 0.6 + pose.pelvis[1] * 0.4;
          breathRingRef.current.setAttribute('cx', chestX.toFixed(1));
          breathRingRef.current.setAttribute('cy', chestY.toFixed(1));
          breathRingRef.current.setAttribute('r', (14 + breathPhase * 18).toFixed(1));
          breathRingRef.current.setAttribute('opacity', (0.2 + breathPhase * 0.28).toFixed(2));
        } else {
          breathRingRef.current.setAttribute('opacity', '0');
        }
      }
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [animId, isRunning, reverse, mirror, reducedMotion, speed, hasBreathingCue]);

  const effectiveProp = spec.prop;
  const wallOnLeft =
    (effectiveProp === 'wall-left' && !mirror) ||
    (effectiveProp === 'wall-right' && mirror);
  const wallOnRight =
    (effectiveProp === 'wall-right' && !mirror) ||
    (effectiveProp === 'wall-left' && mirror);

  return (
    <div
      ref={stageRef}
      className={`stage-card ${isRunning ? 'stage-card--running' : ''}`}
    >
      {hasBreathingCue && (
        <div className="stage-breath-pill" title="Dotted ring expands on inhale and contracts on exhale">
          <span className="stage-breath-pill__dot" />
          <span>{breathText}</span>
        </div>
      )}

      <svg
        viewBox="0 0 220 220"
        role="img"
        aria-label={`${label} animated form demonstration`}
        style={{ width: '100%', height: '100%', maxWidth: '340px' }}
      >
        {/* Floor baseline */}
        <line
          x1="14"
          y1="196"
          x2="206"
          y2="196"
          stroke="var(--ink-subtle)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Contextual Exercise Mat */}
        {effectiveProp === 'mat' && (
          <rect
            x="22"
            y="191"
            width="176"
            height="6"
            rx="3"
            fill="var(--ink-faint)"
            stroke="var(--ink-subtle)"
            strokeWidth="1.2"
          />
        )}

        {/* Contextual Wall Prop (Left or Right depending on side) */}
        {wallOnLeft && (
          <g stroke="var(--ink-subtle)" strokeWidth="2.5" strokeLinecap="round">
            <line x1="34" y1="24" x2="34" y2="196" />
            <line x1="26" y1="42" x2="34" y2="34" strokeWidth="1.5" />
            <line x1="26" y1="74" x2="34" y2="66" strokeWidth="1.5" />
            <line x1="26" y1="106" x2="34" y2="98" strokeWidth="1.5" />
            <line x1="26" y1="138" x2="34" y2="130" strokeWidth="1.5" />
          </g>
        )}
        {wallOnRight && (
          <g stroke="var(--ink-subtle)" strokeWidth="2.5" strokeLinecap="round">
            <line x1="176" y1="24" x2="176" y2="196" />
            <line x1="176" y1="34" x2="184" y2="42" strokeWidth="1.5" />
            <line x1="176" y1="66" x2="184" y2="74" strokeWidth="1.5" />
            <line x1="176" y1="98" x2="184" y2="106" strokeWidth="1.5" />
            <line x1="176" y1="130" x2="184" y2="138" strokeWidth="1.5" />
          </g>
        )}

        {/* Dynamic ground shadow */}
        <ellipse
          ref={shadowRef}
          cx="110"
          cy="198"
          rx="32"
          ry="4.2"
          fill="var(--ink)"
          opacity="0.16"
        />

        {/* Breathing halo */}
        <circle
          ref={breathRingRef}
          cx="110"
          cy="86"
          r="20"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="1.8"
          strokeDasharray="4 4"
          opacity="0"
        />

        {/* Target joint accent ring */}
        <circle
          ref={focusGlowRef}
          cx="110"
          cy="114"
          r="15"
          fill="var(--slide-accent)"
          opacity="0.18"
        />

        {/* Far-side limbs (2.5D depth) */}
        <path
          ref={farLegRef}
          fill="none"
          stroke="var(--limb-far)"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={farArmRef}
          fill="none"
          stroke="var(--limb-far)"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Torso + Shoulder yoke + Hip bar */}
        <path
          ref={torsoRef}
          fill="none"
          stroke="var(--limb-near)"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Near-side limbs */}
        <path
          ref={nearLegRef}
          fill="none"
          stroke="var(--limb-near)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          ref={nearArmRef}
          fill="none"
          stroke="var(--limb-near)"
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Joint articulation micro-dots */}
        {[0, 1, 2, 3].map((idx) => (
          <circle
            key={idx}
            ref={(el) => {
              jointDotsRef.current[idx] = el;
            }}
            r="2.2"
            fill="var(--joint-highlight)"
            opacity="0.72"
          />
        ))}

        {/* Head & Directional Gaze */}
        <circle
          ref={headRef}
          cx="110"
          cy="40"
          r="13"
          fill="var(--slide-bg)"
          stroke="var(--limb-near)"
          strokeWidth="8"
        />
        <circle
          ref={gazeRef}
          cx="114"
          cy="40"
          r="2.6"
          fill="var(--limb-near)"
          opacity="0"
        />
      </svg>

      {/* Pace toggle for form study */}
      <div className="stage-card__controls">
        <button
          type="button"
          className="stage-chip"
          onClick={() => setSpeed((s) => (s === 1 ? 0.75 : 1))}
          title="Toggle demonstration playback speed"
        >
          {speed === 1 ? '1× pace' : '0.75× slow'}
        </button>
      </div>
    </div>
  );
};

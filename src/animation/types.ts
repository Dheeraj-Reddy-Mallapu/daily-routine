export type Point = [number, number];

export type JointName =
  | 'head'
  | 'neck'
  | 'pelvis'
  | 'shoulderL'
  | 'elbowL'
  | 'wristL'
  | 'shoulderR'
  | 'elbowR'
  | 'wristR'
  | 'hipL'
  | 'kneeL'
  | 'ankleL'
  | 'hipR'
  | 'kneeR'
  | 'ankleR';

export type Pose = Record<JointName, Point>;

export type PropType = 'none' | 'wall-left' | 'wall-right' | 'mat';

export type MotionMode = 'cycle' | 'pingpong';

export type AnimationId =
  | 'march'
  | 'arms'
  | 'legs'
  | 'hips'
  | 'jog'
  | 'walk'
  | 'play'
  | 'squat'
  | 'push'
  | 'lunge'
  | 'bridge'
  | 'plank'
  | 'ham'
  | 'quad'
  | 'calf'
  | 'hipflex'
  | 'chest'
  | 'rest';

export interface MotionSpec {
  keyframes: Pose[];
  mode: MotionMode;
  /** Duration of one full loop or round-trip in milliseconds */
  periodMs: number;
  /** Which side renders in the background for 2.5D depth separation */
  farSide: 'L' | 'R' | 'none';
  /** Environmental prop rendered in the scene */
  prop: PropType;
  /** Head gaze offset [dx, dy] for directional posture clarity */
  gaze: Point;
  /** Primary joint to show a subtle accent focus ring */
  focusJoint: JointName;
  /** Optional hold ratio [0..0.35] at extremes for pingpong exercises */
  holdRatio?: number;
  /** Whether this animation breathes visibly (e.g., plank, chest, rest) */
  breathCycleMs?: number;
  /** How breathing maps to the movement: 'cycle' (independent timer), 'eccentric' (inhale frame 0->peak, exhale peak->0), 'rhythm' (cardio steady) */
  breathSync?: 'cycle' | 'eccentric' | 'concentric' | 'rhythm';
}

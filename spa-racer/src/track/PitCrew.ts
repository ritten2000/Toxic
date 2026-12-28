import { Vector3 } from 'three';
import { ANKLE, Stance, statue } from './People.ts';

type Point = readonly [x: number, y: number, z: number];

/** Joints of one side, metres; the figure faces +X and `z` counts outwards from the middle. */
interface Limb {
  readonly hand: Point;
  readonly foot: Point;
}

export interface Pose {
  /** Height of the hips. */
  readonly hip: number;
  /** Forward lean of the upper body, radians. */
  readonly lean: number;
  /** Turn of the head, radians. */
  readonly look: number;
  readonly left: Limb;
  readonly right: Limb;
}

const STAND = { foot: [-0.01, 0.09, 0.15] } as const;
const STEP = { foot: [0.14, 0.09, 0.13] } as const;

/** Hands are given from the shoulder down, in the frame of the upper body. */
export const POSES = {
  /** Hands on the hips, watching. */
  waiting: { hip: 0.94, lean: 0.02, look: 0.35, left: { hand: [0.09, -0.42, 0.0], ...STAND }, right: { hand: [0.09, -0.42, 0.0], ...STEP } },
  /** Arms crossed in front of the chest. */
  crossed: { hip: 0.94, lean: -0.04, look: -0.3, left: { hand: [0.24, -0.2, -0.22], ...STEP }, right: { hand: [0.27, -0.14, -0.22], ...STAND } },
  /** Bent over the car. */
  working: { hip: 0.87, lean: 0.62, look: 0, left: { hand: [0.4, -0.38, 0.0], foot: [-0.02, 0.09, 0.15] }, right: { hand: [0.34, -0.44, 0.0], foot: [-0.2, 0.09, 0.14] } },
  /** Leaning on a rail. */
  rail: { hip: 0.93, lean: 0.24, look: 0.4, left: { hand: [0.36, -0.22, -0.06], ...STAND }, right: { hand: [0.36, -0.22, -0.06], ...STEP } },
  /** At a desk, hands on the keyboard. */
  seated: { hip: 0.56, lean: 0.1, look: 0.15, left: { hand: [0.34, -0.26, -0.03], foot: [0.4, 0.1, 0.12] }, right: { hand: [0.34, -0.3, -0.03], foot: [0.36, 0.1, 0.13] } },
} as const satisfies Record<string, Pose>;

/** A person of 1.8 m in race overalls. With a helmet for the mechanics, otherwise with a cap, sunglasses and a headset. */
export function person(pose: Pose, helmet: boolean): ReturnType<typeof statue> {
  const s = new Stance();
  s.heading = Math.PI / 2;
  s.hip = pose.hip + 0.03;
  s.lean = pose.lean;
  s.look = pose.look;
  s.seated = pose.hip < 0.7;
  const tilt = new Vector3(0, 0, 1);
  // The body faces +X, so its left side lies towards -Z.
  [pose.left, pose.right].forEach((limb, k) => {
    const side = k === 0 ? -1 : 1;
    s.hands[k]!.set(limb.hand[0], 0.435 + limb.hand[1], side * (0.185 + limb.hand[2])).applyAxisAngle(tilt, -pose.lean).y += pose.hip;
    s.ankles[k]!.set(limb.foot[0], ANKLE, side * limb.foot[2]);
  });
  return statue(helmet ? 'far' : 'cap', s);
}

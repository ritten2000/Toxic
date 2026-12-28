import { CylinderGeometry, LatheGeometry, Quaternion, SphereGeometry, Vector2, Vector3, type BufferGeometry } from 'three';

type Point = readonly [x: number, y: number, z: number];

/** Joints of one side, metres; the figure faces +X and `z` counts outwards from the middle. */
interface Limb {
  readonly elbow: Point;
  readonly hand: Point;
  readonly knee: Point;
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

const STAND = { knee: [0.03, 0.5, 0.13], foot: [-0.01, 0.09, 0.15] } as const;
const STEP = { knee: [0.12, 0.5, 0.11], foot: [0.14, 0.09, 0.13] } as const;

/** Arms are given from the shoulder down, in the frame of the upper body. */
export const POSES = {
  /** Hands on the hips, watching. */
  waiting: { hip: 0.94, lean: 0.02, look: 0.35, left: { elbow: [-0.1, -0.24, 0.17], hand: [0.09, -0.42, 0.0], ...STAND }, right: { elbow: [-0.1, -0.24, 0.17], hand: [0.09, -0.42, 0.0], ...STEP } },
  /** Arms crossed in front of the chest. */
  crossed: { hip: 0.94, lean: -0.04, look: -0.3, left: { elbow: [0.05, -0.27, 0.06], hand: [0.24, -0.2, -0.22], ...STEP }, right: { elbow: [0.05, -0.27, 0.06], hand: [0.27, -0.14, -0.22], ...STAND } },
  /** Bent over the car. */
  working: { hip: 0.87, lean: 0.62, look: 0, left: { elbow: [0.16, -0.25, 0.05], hand: [0.4, -0.38, 0.0], knee: [0.14, 0.47, 0.13], foot: [-0.02, 0.09, 0.15] }, right: { elbow: [0.12, -0.27, 0.06], hand: [0.34, -0.44, 0.0], knee: [0.02, 0.46, 0.13], foot: [-0.2, 0.09, 0.14] } },
  /** Leaning on a rail. */
  rail: { hip: 0.93, lean: 0.24, look: 0.4, left: { elbow: [0.14, -0.24, 0.07], hand: [0.36, -0.22, -0.06], ...STAND }, right: { elbow: [0.14, -0.24, 0.07], hand: [0.36, -0.22, -0.06], ...STEP } },
  /** At a desk, hands on the keyboard. */
  seated: { hip: 0.56, lean: 0.1, look: 0.15, left: { elbow: [0.08, -0.27, 0.06], hand: [0.34, -0.26, -0.03], knee: [0.42, 0.56, 0.12], foot: [0.4, 0.1, 0.12] }, right: { elbow: [0.08, -0.27, 0.06], hand: [0.34, -0.3, -0.03], knee: [0.42, 0.56, 0.12], foot: [0.36, 0.1, 0.13] } },
} as const satisfies Record<string, Pose>;

export type Part = 'suit' | 'trim' | 'dark' | 'skin' | 'helmet' | 'visor';

const UP = new Vector3(0, 1, 0);

/** Tapered tube between two joints, slightly longer than the bone so that bends stay closed. */
function bone(a: Vector3, b: Vector3, ra: number, rb: number): BufferGeometry {
  const axis = b.clone().sub(a);
  const length = axis.length();
  return new CylinderGeometry(rb, ra, length + (ra + rb) * 0.5, 7, 1, true)
    .applyQuaternion(new Quaternion().setFromUnitVectors(UP, axis.divideScalar(length)))
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

const ball = (r: number, at: Vector3, sx = 1, sy = 1, sz = 1): BufferGeometry => new SphereGeometry(r, 7, 5).scale(sx, sy, sz).translate(at.x, at.y, at.z);

/** A person of 1.8 m in race overalls. With a helmet for the mechanics, otherwise with a cap and a headset. */
export function person(pose: Pose, helmet: boolean): { geometry: BufferGeometry; part: Part }[] {
  const out: { geometry: BufferGeometry; part: Part }[] = [];
  const add = (part: Part, ...list: BufferGeometry[]): void => {
    for (const geometry of list) out.push({ geometry, part });
  };
  // Upper body: one revolved outline, flattened front to back, that leans from the hips.
  const upper = (g: BufferGeometry): BufferGeometry => g.rotateZ(-pose.lean).translate(0, pose.hip, 0);
  const lift = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 0, 1), -pose.lean).add(new Vector3(0, pose.hip, 0));
  const outline = ([[0.03, -0.12], [0.15, -0.07], [0.168, 0.02], [0.148, 0.15], [0.172, 0.3], [0.19, 0.41], [0.15, 0.485], [0.062, 0.53], [0.055, 0.6]] as const).map(([r, y]) => new Vector2(r, y));
  add('suit', upper(new LatheGeometry(outline, 10).scale(0.68, 1, 1)));
  add('dark', upper(new CylinderGeometry(0.156, 0.166, 0.045, 10, 1, true).scale(0.72, 1, 1.02).translate(0, 0.1, 0)));

  const head = (g: BufferGeometry): BufferGeometry => {
    const at = lift(0.02, 0.68, 0);
    return g.rotateY(pose.look).translate(at.x, at.y, at.z);
  };
  if (helmet) {
    add('helmet', head(new SphereGeometry(0.138, 10, 7).scale(1.08, 1.06, 0.95)));
    // The visor is a band around the front half.
    add('visor', head(new SphereGeometry(0.143, 8, 2, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.36, Math.PI * 0.2).scale(1.08, 1.06, 0.95)));
  } else {
    add('skin', head(new SphereGeometry(0.105, 8, 6).scale(1.02, 1.22, 0.86)));
    add('trim', head(new SphereGeometry(0.115, 8, 3, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(1.04, 1.18, 0.92).translate(0, 0.012, 0)));
    add('trim', head(new CylinderGeometry(0.085, 0.085, 0.012, 8).scale(1.1, 1, 0.95).translate(0.105, 0.055, 0)));
    add('dark', head(ball(0.04, new Vector3(0, 0, 0.095), 0.9, 1.2, 0.6)), head(ball(0.04, new Vector3(0, 0, -0.095), 0.9, 1.2, 0.6)));
  }

  for (const side of [-1, 1]) {
    const limb: Limb = side < 0 ? pose.left : pose.right;
    const shoulder: Point = [0, 0.435, 0.185];
    const joint = (p: Point): Vector3 => lift(shoulder[0] + p[0], shoulder[1] + p[1], side * (shoulder[2] + p[2]));
    const top = joint([0, 0, 0]);
    const elbow = joint(limb.elbow);
    const hand = joint(limb.hand);
    add('suit', ball(0.068, top), bone(top, elbow, 0.062, 0.048), ball(0.048, elbow), bone(elbow, hand, 0.047, 0.036));
    add('dark', ball(0.046, hand, 1.15, 1, 0.8));
    const hip = new Vector3(0, pose.hip - 0.03, side * 0.085);
    const knee = new Vector3(limb.knee[0], limb.knee[1], side * limb.knee[2]);
    const foot = new Vector3(limb.foot[0], limb.foot[1], side * limb.foot[2]);
    add('suit', bone(hip, knee, 0.088, 0.062), ball(0.062, knee), bone(knee, foot, 0.06, 0.045));
    add('dark', ball(0.075, new Vector3(foot.x + 0.055, foot.y - 0.035, foot.z), 1.75, 0.72, 0.66));
  }
  return out;
}

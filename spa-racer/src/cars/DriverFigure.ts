import {
  CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry,
} from 'three';

/** Middle of the neck, about which the head turns, and the elbows, in car space. */
const NECK = new Vector3(0, 0.63, -0.01);
const ELBOW = new Vector3(0.205, 0.652, 0.16);
/** Where the hands hold the wheel, measured from its pivot. */
const GRIP = new Vector3(0.132, 0.004, -0.012);
const HELMET = { radius: 0.1365, scale: [0.94, 1.02, 1.12], at: [0, 0.755, 0.02] } as const;

/** The person in the car: head, shoulders and arms that steer along. */
export class DriverFigure {
  readonly head = new Object3D();
  private readonly arms: readonly Object3D[];
  private readonly wheel: Object3D;
  private readonly hand = new Vector3();
  private look = 0;

  /** Call in the rest pose, before materials are handed out; the parts carry the names of their material slots. */
  constructor(body: Object3D, driver: Object3D, wheel: Object3D) {
    this.wheel = wheel;
    this.head.name = 'DriverHead';
    this.head.position.copy(NECK);
    const helmet = [...driver.children];
    driver.add(this.head);
    driver.updateWorldMatrix(true, true);
    for (const part of helmet) this.head.attach(part);

    const add = (to: Object3D, slot: string, g: BufferGeometry): void => {
      const material = new MeshStandardMaterial();
      material.name = slot;
      g.translate(-to.position.x, -to.position.y, -to.position.z);
      to.add(new Mesh(g, material));
    };
    // Crown and chin band in the accent colour, just proud of the shell.
    const shell = (from: number, length: number): BufferGeometry =>
      new SphereGeometry(HELMET.radius, 28, 8, 0, Math.PI * 2, Math.PI * from, Math.PI * length).scale(...HELMET.scale).translate(...HELMET.at);
    add(this.head, 'MAT_HelmetTrim', shell(0, 0.17));
    add(this.head, 'MAT_HelmetTrim', shell(0.6, 0.06));

    add(driver, 'MAT_Suit', new SphereGeometry(1, 24, 12).scale(0.215, 0.105, 0.125).translate(0, 0.6, -0.03));
    add(driver, 'MAT_Dark', new TorusGeometry(0.092, 0.021, 8, 24).rotateX(Math.PI / 2).translate(0, 0.665, -0.015));
    for (const side of [-1, 1]) {
      // Harness over the shoulder, and the upper arm down to the elbow.
      add(driver, 'MAT_Dark', new TubeGeometry(new CatmullRomCurve3([[0.075, 0.67, -0.12], [0.085, 0.708, -0.03], [0.07, 0.655, 0.09]].map(([x, y, z]) => new Vector3(side * x!, y, z))), 10, 0.015, 6));
      add(driver, 'MAT_Suit', new TubeGeometry(new CatmullRomCurve3([[0.165, 0.64, -0.02], [0.205, 0.655, 0.07], [ELBOW.x, ELBOW.y, ELBOW.z]].map(([x, y, z]) => new Vector3(side * x!, y, z))), 10, 0.047, 10));
    }

    this.arms = [1, -1].map((side) => {
      const arm = new Group();
      arm.name = side > 0 ? 'ForearmLeft' : 'ForearmRight';
      arm.position.set(side * ELBOW.x, ELBOW.y, ELBOW.z);
      body.add(arm);
      // One metre long towards +Z; the scale makes it reach the hand.
      const sleeve = new MeshStandardMaterial();
      sleeve.name = 'MAT_Suit';
      arm.add(new Mesh(new CylinderGeometry(0.03, 0.046, 1, 12).rotateX(Math.PI / 2).translate(0, 0, 0.5), sleeve));
      const glove = new MeshStandardMaterial();
      glove.name = 'MAT_Glove';
      // The hand belongs to the steering wheel and turns with it.
      const fist = new Group();
      fist.position.set(side * GRIP.x, GRIP.y, GRIP.z);
      fist.rotation.x = -0.35;
      fist.add(new Mesh(new CapsuleGeometry(0.03, 0.046, 4, 10).scale(0.95, 1, 1.15), glove));
      fist.add(new Mesh(new CapsuleGeometry(0.0125, 0.04, 3, 8).rotateZ(side * 0.9).translate(-side * 0.03, 0.03, -0.022), glove));
      wheel.add(fist);
      return arm;
    });
    this.update(0, 0, 0);
  }

  /** `steer` is the angle of the front wheels; the driver looks where he is going. */
  update(dt: number, steer: number, gLat: number): void {
    this.look += (Math.max(-0.42, Math.min(0.42, steer * -2.6)) - this.look) * (1 - Math.exp(-dt * 7));
    this.head.rotation.set(0, this.look, Math.max(-0.16, Math.min(0.16, gLat * 0.034)));
    this.arms.forEach((arm, i) => {
      const side = i === 0 ? 1 : -1;
      const { hand, wheel } = this;
      const a = wheel.rotation.z;
      hand.set(side * GRIP.x * Math.cos(a) - GRIP.y * Math.sin(a), side * GRIP.x * Math.sin(a) + GRIP.y * Math.cos(a), GRIP.z - 0.03).add(wheel.position).sub(arm.position);
      arm.rotation.set(-Math.atan2(hand.y, Math.hypot(hand.x, hand.z)), Math.atan2(hand.x, hand.z), 0, 'YXZ');
      arm.scale.z = hand.length();
    });
  }
}

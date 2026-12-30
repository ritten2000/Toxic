import {
  BoxGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry,
} from 'three';
import { dressSteeringWheel, WHEEL_TILT } from './SteeringWheel.ts';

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
  /** Whatever belongs to the person, and what is seen when nobody is in. */
  private readonly person: Object3D[] = [];
  private readonly seat = new Group();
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

    dressSteeringWheel(wheel);
    const add = (to: Object3D, slot: string, g: BufferGeometry): void => {
      const material = new MeshStandardMaterial();
      material.name = slot;
      g.userData.native = true;
      g.translate(-to.position.x, -to.position.y, -to.position.z);
      to.add(new Mesh(g, material));
    };
    // Painted shell just proud of the plain one; the visor stands out further.
    add(this.head, 'MAT_HelmetArt', new SphereGeometry(HELMET.radius, 40, 28).scale(...HELMET.scale).translate(...HELMET.at));
    // Air intakes on the crown, a lip at the back, and the hinges of the visor.
    for (const side of [-1, 1]) {
      add(this.head, 'MAT_Dark', new CapsuleGeometry(0.006, 0.026, 3, 8).rotateX(1.2).translate(side * 0.035, 0.887, 0.062));
      add(this.head, 'MAT_Dark', new CylinderGeometry(0.014, 0.016, 0.008, 14).rotateZ(Math.PI / 2).translate(side * 0.128, 0.762, 0.045));
    }
    add(this.head, 'MAT_HelmetTrim', new TorusGeometry(0.118, 0.007, 6, 18, Math.PI * 0.7).rotateZ(Math.PI * 0.15).rotateX(Math.PI / 2).rotateY(Math.PI).translate(0, 0.822, -0.018));

    add(driver, 'MAT_Suit', new SphereGeometry(1, 24, 12).scale(0.215, 0.105, 0.125).translate(0, 0.6, -0.03));
    add(driver, 'MAT_Dark', new TorusGeometry(0.092, 0.021, 8, 24).rotateX(Math.PI / 2).translate(0, 0.665, -0.015));
    for (const side of [-1, 1]) {
      // Harness over the shoulder, and the upper arm down to the elbow.
      add(driver, 'MAT_Dark', new TubeGeometry(new CatmullRomCurve3([[0.075, 0.67, -0.12], [0.085, 0.708, -0.03], [0.07, 0.655, 0.09]].map(([x, y, z]) => new Vector3(side * x!, y, z))), 10, 0.015, 6));
      // Stripe over the shoulder and along the sleeve.
      add(driver, 'MAT_HelmetTrim', new TubeGeometry(new CatmullRomCurve3([[0.13, 0.679, -0.05], [0.175, 0.69, 0], [0.212, 0.69, 0.07], [0.212, 0.686, 0.15]].map(([x, y, z]) => new Vector3(side * x!, y, z))), 12, 0.013, 6));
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
      const trim = new MeshStandardMaterial();
      trim.name = 'MAT_HelmetTrim';
      arm.add(new Mesh(new BoxGeometry(0.016, 0.012, 0.8).translate(0, 0.034, 0.42), trim));
      const glove = new MeshStandardMaterial();
      glove.name = 'MAT_Glove';
      // The hand belongs to the steering wheel and turns with it.
      const fist = new Group();
      fist.position.set(side * GRIP.x, GRIP.y, GRIP.z);
      fist.rotation.x = WHEEL_TILT;
      // Four fingers round the grip, the back of the hand outside it, the thumb on the plate, and a cuff.
      for (let k = 0; k < 4; k++) {
        fist.add(new Mesh(new TorusGeometry(0.0235, 0.0095, 6, 12, Math.PI * 1.5).rotateX(Math.PI / 2).rotateY(side > 0 ? Math.PI * 0.75 : -Math.PI * 0.25).translate(0, 0.024 - k * 0.018, 0.004), glove));
      }
      fist.add(new Mesh(new CapsuleGeometry(0.02, 0.042, 4, 10).scale(0.62, 1, 1.2).translate(side * 0.027, -0.002, -0.006), glove));
      fist.add(new Mesh(new CapsuleGeometry(0.0095, 0.034, 3, 8).rotateZ(side * 0.75).translate(-side * 0.021, 0.034, -0.02), glove));
      fist.add(new Mesh(new TorusGeometry(0.031, 0.007, 6, 14).translate(side * 0.012, -0.004, -0.037), trim));
      wheel.add(fist);
      this.person.push(arm, fist);
      return arm;
    });
    // The empty seat: a shell with padding round the head, and the belts laid over it.
    this.seat.name = 'Seat';
    this.seat.visible = false;
    body.add(this.seat);
    add(this.seat, 'MAT_Carbon', new CylinderGeometry(0.17, 0.15, 0.3, 24, 1, true, Math.PI * 0.6, Math.PI * 0.8).rotateX(-0.55).translate(0, 0.66, -0.06));
    add(this.seat, 'MAT_Dark', new SphereGeometry(1, 20, 10).scale(0.13, 0.03, 0.2).translate(0, 0.625, 0.08));
    add(this.seat, 'MAT_Dark', new TorusGeometry(0.15, 0.036, 10, 24, Math.PI).rotateX(-Math.PI / 2).scale(1, 1.3, 1).translate(0, 0.75, -0.06));
    for (const side of [-1, 1]) {
      const belt = new CatmullRomCurve3([[0.06, 0.79, -0.2], [0.062, 0.735, -0.115], [0.05, 0.672, 0.02], [0.012, 0.662, 0.11]].map(([x, y, z]) => new Vector3(side * x!, y, z)));
      add(this.seat, 'MAT_HelmetTrim', new TubeGeometry(belt, 14, 0.013, 6));
      add(this.seat, 'MAT_HelmetTrim', new TubeGeometry(new CatmullRomCurve3([new Vector3(side * 0.15, 0.65, 0.1), new Vector3(side * 0.08, 0.664, 0.12), new Vector3(side * 0.012, 0.664, 0.12)]), 8, 0.012, 6));
    }
    add(this.seat, 'MAT_Metal', new CylinderGeometry(0.024, 0.024, 0.014, 18).translate(0, 0.676, 0.12));
    this.person.push(driver);
    this.update(0, 0, 0);
  }

  /** Somebody in the car, or the empty seat. */
  board(on: boolean): void {
    for (const part of this.person) part.visible = on;
    this.seat.visible = !on;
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

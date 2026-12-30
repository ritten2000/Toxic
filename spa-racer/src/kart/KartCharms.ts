import type { DataTexture } from 'three';
import { CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, LatheGeometry, MathUtils, Matrix4, SphereGeometry, TorusGeometry, Vector2, type BufferGeometry, type Mesh, type MeshStandardMaterial } from 'three';
import { Batter, SKIN } from './KartBatter.ts';
import { bowler } from './KartFolly.ts';
import type { Kart } from './Kart.ts';

/** Every kart has something on its nose: a cup of espresso, a brass bell or a small bowler hat. The coffee minds how one drives. */
export class KartCharms {
  readonly group = new Group();
  /** Cup, coffee, bell, hat; kart `i` carries number `i % 3`. */
  private readonly kinds: readonly InstancedMesh[];
  private readonly sway: Float32Array;
  private readonly rate: Float32Array;
  private readonly spin: Float32Array;
  private readonly m = new Matrix4();
  private readonly local = new Matrix4();
  private readonly base = new Matrix4().makeTranslation(0, 0.475, 0.735);

  constructor(count: number, grain: DataTexture, time: { value: number }) {
    const make = (draw: (b: Batter) => void, name: string): InstancedMesh => {
      const b = new Batter();
      draw(b);
      const { geometry, material } = b.build(grain, time)[1] as Mesh<BufferGeometry, MeshStandardMaterial>;
      const mesh = new InstancedMesh(geometry, material, count);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.name = name;
      return mesh;
    };
    const turned = (line: readonly (readonly [number, number])[]): LatheGeometry => new LatheGeometry(line.map(([x, y]) => new Vector2(x, y)), 24);
    this.kinds = [
      make((b) => {
        b.add(turned([[0, 0.004], [0.05, 0.004], [0.095, 0.018], [0.097, 0.023], [0.05, 0.012], [0, 0.012]]), 0xf1efe9, SKIN.china);
        b.add(turned([[0, 0.012], [0.03, 0.012], [0.05, 0.04], [0.06, 0.095], [0.056, 0.096], [0.046, 0.045], [0, 0.03]]), 0xf1efe9, SKIN.china);
        b.add(new TorusGeometry(0.022, 0.007, 7, 14).translate(0.074, 0.06, 0), 0xf1efe9, SKIN.china);
        b.add(new TorusGeometry(0.0585, 0.0022, 5, 24).rotateX(Math.PI / 2).translate(0, 0.088, 0), 0xb3241d, SKIN.china);
      }, 'Cups'),
      make((b) => {
        b.add(new CylinderGeometry(0.054, 0.05, 0.006, 24), 0x2b1308, [0.08, 0, 0]);
        b.add(new CylinderGeometry(0.04, 0.04, 0.0066, 20), 0x9a5a22, [0.3, 0, 0]);
      }, 'Coffee'),
      make((b) => {
        b.add(turned([[0.062, 0], [0.066, 0.006], [0.05, 0.03], [0.042, 0.07], [0.03, 0.095], [0, 0.105]]).translate(0, 0.012, 0), 0xd0a046, SKIN.brass);
        b.add(new TorusGeometry(0.016, 0.005, 6, 14).translate(0, 0.128, 0), 0xd0a046, SKIN.brass);
        b.add(new SphereGeometry(0.014, 10, 8).translate(0, 0.012, 0), 0x8a6426, SKIN.brass);
        // Something that shows how it turns.
        b.add(new SphereGeometry(0.012, 8, 6).scale(1, 1, 0.4).translate(0, 0.055, 0.047), 0x4a3516, SKIN.brass);
      }, 'Bells'),
      make((b) => { bowler(b, new Matrix4(), 0.105); }, 'KartHats'),
    ];
    [this.sway, this.rate, this.spin] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)];
    this.group.add(...this.kinds);
  }

  update(dt: number, karts: readonly Kart[], frames: readonly Matrix4[], count: number): void {
    const { m, local, kinds, base, sway, rate, spin } = this;
    const used = [0, 0, 0, 0];
    const put = (kind: number, matrix: Matrix4): void => {
      kinds[kind]!.setMatrixAt(used[kind]!++, matrix);
    };
    for (let i = 0; i < count; i++) {
      const kart = karts[i]!;
      m.multiplyMatrices(frames[i]!, base);
      if (i % 3 === 0) {
        // A spring with little damping: coffee remembers the last corner.
        const pull = kart.bend * kart.speed * kart.speed * 0.02 * (kart.sliding !== 0 ? 1.9 : 1);
        const h = Math.min(dt, 0.03);
        rate[i] = rate[i]! + ((pull - sway[i]!) * 190 - rate[i]! * 4.5) * h;
        sway[i] = MathUtils.clamp(sway[i]! + rate[i]! * h, -0.55, 0.55);
        put(0, m);
        local.makeRotationZ(-sway[i]!).setPosition(0, 0.076, 0);
        put(1, local.premultiply(m));
      } else if (i % 3 === 1) {
        spin[i] = (spin[i]! + (2 + kart.speed * 0.7) * dt) % (Math.PI * 2);
        put(2, m.multiply(local.makeRotationY(spin[i]!)));
      } else {
        // The hat lifts itself a little for a jump.
        put(3, m.multiply(local.makeRotationX(-0.12).setPosition(0, 0.02 + (kart.airborne ? 0.07 : 0), 0)));
      }
    }
    kinds.forEach((mesh, k) => {
      mesh.count = used[k]!;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}

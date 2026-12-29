import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { SpaSpline } from './SpaSpline.ts';

/** Where the drag race starts, how long it is (a quarter mile), and how far each car stands from the middle, metres. */
export const DRAG = { start: 1350, metres: 402, lane: 2.7 } as const;

/** Lines on the road and the arch over the finish of the drag race. In the scene only while there is one. */
export class DragStrip {
  readonly group = new Group();

  constructor(spline: SpaSpline) {
    this.group.visible = false;
    const white = new MeshStandardMaterial({ color: 0xf2efe6, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const checks = new MeshStandardMaterial({ map: DragStrip.checks(16, 3), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const finish = DRAG.start + DRAG.metres;
    // The nose stands just behind the line.
    this.group.add(DragStrip.across(spline, DRAG.start + 3, 0.35, white), DragStrip.across(spline, finish + 3, 1.5, checks));

    const f = spline.sample(finish + 3, SpaSpline.createFrame());
    const arch = new Group();
    arch.position.set(f.x, f.y, f.z);
    arch.rotation.y = Math.atan2(f.tx, f.tz);
    const half = f.halfWidth + 1.6;
    const steel = new MeshStandardMaterial({ color: 0x22262b, roughness: 0.5, metalness: 0.6 });
    for (const side of [-1, 1]) {
      const post = new Mesh(new BoxGeometry(0.35, 7.4, 0.35), steel);
      post.position.set(side * half, spline.heightAt(f, side * half) - f.y + 3.4, 0);
      arch.add(post);
    }
    const banner = new Mesh(new PlaneGeometry(half * 2, 1.4), new MeshStandardMaterial({ map: DragStrip.banner(), roughness: 0.8, side: DoubleSide }));
    banner.position.y = 6.3;
    // Read by who comes towards it.
    banner.rotation.y = Math.PI;
    arch.add(banner);
    for (const o of arch.children) o.castShadow = true;
    this.group.add(arch);
  }

  /** A strip over the whole width that follows the road. */
  private static across(spline: SpaSpline, s: number, length: number, material: MeshStandardMaterial): Mesh {
    const steps = 12;
    const at: number[] = [];
    const uv: number[] = [];
    const up: number[] = [];
    const index: number[] = [];
    const f = SpaSpline.createFrame();
    for (let end = 0; end < 2; end++) {
      spline.sample(s + end * length, f);
      for (let i = 0; i <= steps; i++) {
        const lat = (i / steps - 0.5) * 2 * (f.halfWidth - 0.15);
        at.push(f.x - f.tz * lat, spline.heightAt(f, lat) + 0.012, f.z + f.tx * lat);
        uv.push(i / steps, end);
        up.push(0, 1, 0);
        if (end === 0 && i < steps) index.push(i, i + 1, i + steps + 1, i + 1, i + steps + 2, i + steps + 1);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(up), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(index);
    material.side = DoubleSide;
    const mesh = new Mesh(g, material);
    mesh.receiveShadow = true;
    return mesh;
  }

  private static checks(across: number, along: number): CanvasTexture {
    const size = 16;
    const canvas = document.createElement('canvas');
    canvas.width = across * size;
    canvas.height = along * size;
    const c = canvas.getContext('2d')!;
    for (let x = 0; x < across; x++) {
      for (let y = 0; y < along; y++) {
        c.fillStyle = (x + y) % 2 === 0 ? '#f2efe6' : '#14171a';
        c.fillRect(x * size, y * size, size, size);
      }
    }
    return DragStrip.texture(canvas);
  }

  private static banner(): CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 96;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#14171a';
    c.fillRect(0, 0, 1024, 96);
    c.fillStyle = '#f2efe6';
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < 4; y++) {
        if ((x + y) % 2 !== 0) continue;
        c.fillRect(x * 24, y * 24, 24, 24);
        c.fillRect(1000 - x * 24, y * 24, 24, 24);
      }
    }
    c.fillStyle = '#f5c528';
    c.font = 'italic 800 70px "Avenir Next", Roboto, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('SPA BRACE DRAG', 512, 51);
    return DragStrip.texture(canvas);
  }

  private static texture(canvas: HTMLCanvasElement): CanvasTexture {
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }
}

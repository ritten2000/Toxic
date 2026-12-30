import { MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace } from 'three';
import { Picture } from '../core/Picture.ts';
import type { TeamWear } from './Portrait.ts';

/** Width and height, metres, large enough to close the picture on an upright screen too, and the place in front of the car. */
const DOOR = { wide: 15, high: 15, z: 3.7, foot: -0.085 } as const;
/** Metres that one picture covers, and the height of a slat. */
const PRINT = 5;
const SLAT = 0.125;
/** Seconds that it stays shut, and that it takes to go up. */
const TIME = { shut: 0.35, open: 1.7 } as const;

/** The door between the pit lane and the workshop: shut when the car comes in, and rolled up for whoever looks. */
export class RollerDoor {
  readonly mesh: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private time: number = TIME.shut + TIME.open;

  constructor() {
    const geometry = new PlaneGeometry(DOOR.wide, DOOR.high).translate(0, DOOR.high / 2, 0);
    // The print stands once in the middle at the bottom; above it and beside it the slats go on.
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position!.count; i++) uv!.setXY(i, position!.getX(i) / PRINT + 0.5, position!.getY(i) / PRINT);
    this.mesh = new Mesh(geometry, new MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 }));
    this.mesh.name = 'GarageDoor';
    this.mesh.visible = false;
  }

  /** How far the camera still has to come closer, 1..0. */
  get distance(): number {
    return this.mesh.visible ? 1 - MathUtils.smootherstep(this.time, TIME.shut, TIME.shut + TIME.open) : 0;
  }

  shut(): void {
    this.time = 0;
    this.mesh.visible = true;
  }

  paint({ shirt, trim }: TeamWear): void {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    const g = canvas.getContext('2d')!;
    const metre = 1024 / PRINT;
    const row = (from: number, to: number, colour: string): void => {
      g.fillStyle = colour;
      g.fillRect(0, 1024 - to * metre, 1024, (to - from) * metre);
    };
    row(0, PRINT, '#c9cccd');
    row(0.62, 1, shirt);
    row(1.06, 1.12, trim);
    g.fillStyle = '#25282b';
    g.font = 'italic 800 118px "Avenir Next", Montserrat, Roboto, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('SPA BRACE', 512, 1024 - 1.55 * metre, 940);
    // Every slat is a little round: light at its top, dark where it hooks into the next.
    const slat = SLAT * metre;
    for (let y = 1024; y > -slat; y -= slat) {
      const round = g.createLinearGradient(0, y - slat, 0, y);
      round.addColorStop(0, 'rgb(0 0 0 / 0.5)');
      round.addColorStop(0.1, 'rgb(255 255 255 / 0.34)');
      round.addColorStop(0.45, 'rgb(255 255 255 / 0)');
      round.addColorStop(1, 'rgb(0 0 0 / 0.26)');
      g.fillStyle = round;
      g.fillRect(0, y - slat, 1024, slat);
    }
    // Rubber along the floor.
    row(0, 0.07, '#141517');
    const { material } = this.mesh;
    material.map?.dispose();
    material.map = new Picture(canvas, SRGBColorSpace, 8);
    material.map.wrapS = material.map.wrapT = RepeatWrapping;
    material.needsUpdate = true;
  }

  /** `top` is the highest point on the screen at the door, metres. */
  update(dt: number, top: number): void {
    const { mesh } = this;
    if (!mesh.visible) return;
    this.time += Math.min(dt, 0.05);
    const way = (this.time - TIME.shut) / TIME.open;
    mesh.position.set(0, DOOR.foot + Math.max(0, top) * MathUtils.smootherstep(way, 0, 1), DOOR.z);
    if (way >= 1) mesh.visible = false;
  }

  static readonly z = DOOR.z;
}

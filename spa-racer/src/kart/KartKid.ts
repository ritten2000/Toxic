import type { ColorSpace, DataTexture, Texture, Mesh, MeshStandardMaterial } from 'three';
import { Group, MathUtils, Matrix4, type Object3D, SRGBColorSpace, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Picture } from '../core/Picture.ts';
import { Batter, CRUST, place, then } from './KartBatter.ts';

/**
 * He was sculpted in Blender (blender/generate_kid.py), in units of a tenth of his face, and exists twice: on the road
 * his mouth is a tunnel that ends in his throat; over the gate he laughs, with a waffle in both hands.
 */
const POSES = {
  road: { size: 2.2, y: 10.12, z: -1.5, face: 'Gulp_Face' },
  gate: { size: 1.05, y: 12, z: -1.1, face: 'Smile_Face' },
} as const;
type Pose = keyof typeof POSES;
/** Where his eyes are, where the waffle is held, and where the uvula hangs, in his own units. */
const EYE = [1.6, 0.12, 1.86] as const;
const MEAL = [0, -4.75, 5.15] as const;
const NECK = -4.72;
const UVULA = [0, -2.45, 0.3] as const;
/** How much a material shines, by its name in the file. */
const GLOSS: Readonly<Record<string, number>> = { Smile_Face: 0.46, Gulp_Face: 0.42, Hair: 0.4, Snack: 0.42, Hand: 0.5, Uvula: 0.25 };

/** The files in public/models that this page may ask for. */
export type Sculpture = 'kid' | 'miner' | 'waffles' | 'manneke' | 'frietkot' | 'havenpoort' | 'havenkraan' | 'havenboog' | 'bruggepoort' | 'bruggehuizen' | 'bruggebelfort' | 'botsauto' | 'botssport' | 'beer' | 'beertje';

/** Lets the arm hang down from the fingers, instead of reaching out over the next road. */
const HANG = new Matrix4().makeTranslation(3.3, 0, 0).multiply(new Matrix4().makeRotationZ(-0.6)).multiply(new Matrix4().makeTranslation(-3.3, 0, 0));

/** The same picture with smaller copies made here: an iPhone may fail to make them, and then a whole street turns black. */
function own(texture: Texture): Texture {
  const image = texture.image as ImageBitmap | HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0);
  const picture = new Picture(canvas, texture.colorSpace as ColorSpace, texture.anisotropy, texture.flipY);
  canvas.width = canvas.height = 0;
  picture.wrapS = texture.wrapS;
  picture.wrapT = texture.wrapT;
  picture.channel = texture.channel;
  picture.name = texture.name;
  texture.dispose();
  if (image instanceof ImageBitmap) image.close();
  return picture;
}

/** Fetches what was made in Blender; `null` when that fails, and then the track does without. */
export async function loadSculpture(name: Sculpture): Promise<Group | null> {
  try {
    const { scene } = await new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb`);
    const safe = new Map<Texture, Texture>();
    scene.traverse((o) => {
      const { material } = o as Mesh<Mesh['geometry'], MeshStandardMaterial>;
      if (!material) return;
      for (const kind of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const) {
        const texture = material[kind];
        if (!texture || texture instanceof Picture) continue;
        if (!safe.has(texture)) safe.set(texture, own(texture));
        material[kind] = safe.get(texture)!;
      }
    });
    return scene;
  } catch (error) {
    console.warn('No sculpture:', error);
    return null;
  }
}

/** A picture from public/textures, or nothing when it does not come. */
export async function loadPicture(name: string, colour: boolean): Promise<Picture | null> {
  try {
    const image = new Image();
    image.src = `${import.meta.env.BASE_URL}textures/${name}.webp`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d', { willReadFrequently: true })!.drawImage(image, 0, 0);
    const picture = new Picture(canvas, colour ? SRGBColorSpace : '', 8);
    // The pixels were copied. An iPhone keeps a canvas for a long time unless it is made empty.
    canvas.width = canvas.height = 0;
    return picture;
  } catch (error) {
    console.warn('No picture:', error);
    return null;
  }
}

/** A child as large as a house that likes waffles. Somebody we made up. */
export class KartKid {
  readonly group = new Group();
  private readonly pose: Pose;
  /** What moves when he bites, what he eats, and what hangs in his throat. */
  private readonly head = new Group();
  private readonly meal = new Group();
  private readonly eyes: Object3D[] = [];
  private uvula: Object3D | null = null;
  private readonly look = new Vector3();
  private readonly time: { value: number };

  /** `m` stands on the road with +Z towards whoever is coming. */
  constructor(m: Matrix4, grain: DataTexture, time: { value: number }, pose: Pose) {
    this.time = time;
    this.pose = pose;
    this.group.add(this.head, this.meal);
    if (pose === 'road') {
      const h = new Batter();
      for (const side of [-1, 1]) h.waffle(then(KartKid.held(side), new Matrix4().makeTranslation(-side * 0.6, 6, 0), new Matrix4().makeRotationZ(side * 0.16)), 5.4, 7.4, 1.15, { cols: 4, rows: 6, crust: CRUST.golden, pit: 0.42, ridge: 0.13, dust: 0.75 }, 0, 0.01);
      this.group.add(...h.build(grain, time).filter((mesh) => mesh.geometry.attributes.position!.count > 0));
    }
    this.group.applyMatrix4(m);
    this.group.name = 'Kid';
  }

  /** Beside the road, where he holds half of a waffle; on one side closer to his mouth, because a street of Bruges passes there. */
  private static held(side: number): Matrix4 {
    return side > 0 ? place(7.8, 0, 12, -0.28) : place(-9.4, 0, 9.2, 0.28);
  }

  /** Puts the sculpture in; `sky` is what shines in it. */
  fill(model: Group, sky: Texture): void {
    const { size, y, z, face } = POSES[this.pose];
    const part = (name: string): Mesh<Mesh['geometry'], MeshStandardMaterial> => {
      const mesh = (model.getObjectByName(name) as Mesh<Mesh['geometry'], MeshStandardMaterial>).clone();
      const { material } = mesh;
      if (!material.userData.warm) {
        material.userData.warm = true;
        material.envMap = sky;
        material.envMapIntensity = 0.55;
        material.roughness = GLOSS[name] ?? 0.12;
        // The painted shadows are in the colour already; the locks get some light back.
        if (name === 'Hair') material.color.setRGB(1.24, 1.32, 1.3);
        KartKid.warm(material);
      }
      mesh.position.set(0, 0, 0);
      return mesh;
    };
    const at = new Matrix4().makeScale(size, size, size).setPosition(0, y, z);
    for (const group of [this.head, this.meal]) {
      group.matrixAutoUpdate = false;
      group.matrix.copy(at);
    }
    this.head.add(part(face), part('Hair'));
    for (const side of [1, -1]) {
      const eye = part('Eye');
      eye.position.set(side * EYE[0], EYE[1], EYE[2]);
      this.eyes.push(eye);
      this.head.add(eye);
    }
    if (this.pose === 'gate') {
      // His neck ends inside the wall, above the tunnel.
      const neck = this.head.children[0] as Mesh;
      const skin = neck.geometry.attributes.position!;
      for (let i = 0; i < skin.count; i++) if (skin.getY(i) < NECK) skin.setY(i, NECK);
      const [snack, left, right] = [part('Snack'), part('Hand'), part('Hand')];
      right.scale.x = -1;
      this.meal.add(snack, left, right);
    } else {
      this.uvula = part('Uvula');
      this.uvula.position.set(...UVULA);
      this.head.add(this.uvula);
      this.meal.matrix.identity();
      for (const side of [1, -1]) {
        const hand = part('Hand');
        hand.matrixAutoUpdate = false;
        hand.matrix.copy(then(KartKid.held(side), new Matrix4().makeTranslation(side * -6.6, 5.6, 0), new Matrix4().makeScale(side * 1.9, 1.9, 1.75), side > 0 ? HANG : new Matrix4()));
        this.meal.add(hand);
      }
    }
    this.group.updateMatrixWorld(true);
  }

  /** The sun stands behind him; the square in front of him, white with sugar, throws its light back into his face. */
  private static warm(material: MeshStandardMaterial): void {
    material.onBeforeCompile = (shader) => {
      // After the relief is known: only then does the light know where the skin looks.
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        vec3 bounced = normalize((viewMatrix * vec4(-0.8, 0.1, 0.25, 0.0)).xyz);
        totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.72, 0.46) * 0.24 * pow(max(0.0, 0.5 + 0.5 * dot(normal, bounced)), 1.5);`);
    };
    material.customProgramCacheKey = () => 'kid';
  }

  /** He chews, and keeps an eye on whoever comes nearer. */
  update(eye: Vector3): void {
    if (this.eyes.length === 0) return;
    const t = this.time.value;
    const { size, y, z } = POSES[this.pose];
    const bite = (0.5 + 0.5 * Math.sin(t * (this.pose === 'road' ? 2.7 : 1.5))) ** 2;
    const { head, meal } = this;
    if (this.pose === 'road') {
      // His chin stays on the ground.
      head.matrix.makeRotationX(-0.035 * bite).multiply(this.at(y, z, size, 0));
      this.uvula!.rotation.set(0.12 * Math.sin(t * 2.7 + 0.8), 0, 0.24 * Math.sin(t * 2.1));
      this.uvula!.updateMatrix();
    } else {
      head.matrix.copy(this.at(y, z, size, 0.05 * bite + 0.015 * Math.sin(t * 0.9)));
      meal.matrix.copy(this.at(y + (MEAL[1] + 0.22 * bite) * size, z + (MEAL[2] - 0.12 * bite) * size, size, -0.06 * bite));
    }
    head.matrixWorldNeedsUpdate = meal.matrixWorldNeedsUpdate = true;
    this.group.worldToLocal(this.look.copy(eye));
    // Both eyes turn alike: from this near, looking at one point would make him squint.
    const ahead = Math.max(1, this.look.z - z - EYE[2] * size);
    const turn = MathUtils.clamp(Math.atan2(this.look.x, ahead), -0.26, 0.26);
    const nod = MathUtils.clamp(Math.atan2(y - this.look.y, ahead), -0.1, 0.16);
    for (const mesh of this.eyes) {
      mesh.rotation.set(nod, turn, 0, 'YXZ');
      mesh.updateMatrix();
    }
  }

  private readonly spot = new Matrix4();
  private readonly tilt = new Matrix4();

  /** A place in front of the gate or the road, leaning forward by `lean`. */
  private at(y: number, z: number, size: number, lean: number): Matrix4 {
    return this.spot.makeScale(size, size, size).premultiply(this.tilt.makeRotationX(lean)).setPosition(0, y, z);
  }
}

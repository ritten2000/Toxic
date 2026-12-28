export type QualityName = 'mobile' | 'balanced' | 'ultra';

export interface QualityPreset {
  readonly label: string;
  /** Upper bound on devicePixelRatio. The engine may drop below it to hold frame rate. */
  readonly maxDpr: number;
  readonly minDprScale: number;
  readonly shadowMapSize: number;
  /** Half-width of the shadow frustum around the car, metres. */
  readonly shadowRadius: number;
  /** Fraction of generated trees that is drawn. */
  readonly treeDensity: number;
  readonly treeShadows: boolean;
  /** Fraction of the spectators that is drawn. */
  readonly crowdDensity: number;
  /** Opponents closer than this many metres get the detailed car. */
  readonly rivalDetail: number;
  readonly particleScale: number;
  readonly rainDrops: number;
  /** Samples through every smoke puff. */
  readonly smokeSteps: number;
  /** Runs the HDR composer; when off, tone mapping happens in the materials. */
  readonly postProcessing: boolean;
  readonly bloom: boolean;
  readonly msaaSamples: number;
  readonly planarReflections: boolean;
  /** Default of the Static / Dynamic Reflections toggle. Static reflects the sky environment only. */
  readonly dynamicReflections: boolean;
  /** Cube face size of the reflection probe on the car, pixels. */
  readonly probeSize: number;
  /** Reflection update: one cube face is drawn every this many frames (2 to 4); six faces complete one reflection. */
  readonly probeInterval: number;
  /** Multiplies every culling and LOD distance of the instanced scenery. */
  readonly viewDistance: number;
  /** Samples per pixel for the relief of grass, gravel, kerbs and tarmac near the camera. */
  readonly parallaxSteps: number;
  readonly envMapSize: number;
  readonly cloudOctaves: number;
}

export const QUALITY_PRESETS: Record<QualityName, QualityPreset> = {
  mobile: {
    label: 'Mobile', maxDpr: 1.5, minDprScale: 0.6, shadowMapSize: 1024, shadowRadius: 26, treeDensity: 0.35,
    treeShadows: false, crowdDensity: 0.6, rivalDetail: 14, particleScale: 0.45, rainDrops: 700, smokeSteps: 5, postProcessing: false, bloom: false, msaaSamples: 0,
    planarReflections: false, dynamicReflections: false, probeSize: 64, probeInterval: 4, viewDistance: 0.65, parallaxSteps: 4, envMapSize: 64, cloudOctaves: 3,
  },
  balanced: {
    label: 'Balanced', maxDpr: 1.75, minDprScale: 0.65, shadowMapSize: 2048, shadowRadius: 34, treeDensity: 0.7,
    treeShadows: false, crowdDensity: 0.85, rivalDetail: 28, particleScale: 0.8, rainDrops: 1600, smokeSteps: 9, postProcessing: true, bloom: true, msaaSamples: 2,
    planarReflections: false, dynamicReflections: true, probeSize: 128, probeInterval: 2, viewDistance: 1, parallaxSteps: 8, envMapSize: 128, cloudOctaves: 4,
  },
  ultra: {
    label: 'Ultra', maxDpr: 2, minDprScale: 0.75, shadowMapSize: 4096, shadowRadius: 48, treeDensity: 1,
    treeShadows: true, crowdDensity: 1, rivalDetail: 60, particleScale: 1, rainDrops: 3200, smokeSteps: 14, postProcessing: true, bloom: true, msaaSamples: 4,
    planarReflections: true, dynamicReflections: true, probeSize: 256, probeInterval: 2, viewDistance: 1.6, parallaxSteps: 14, envMapSize: 256, cloudOctaves: 5,
  },
};

export function isQualityName(value: string | null): value is QualityName {
  return value !== null && value in QUALITY_PRESETS;
}

/** Touch-first devices start on Mobile; everything else on Balanced. */
export function detectQuality(): QualityName {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return coarse || navigator.hardwareConcurrency <= 4 ? 'mobile' : 'balanced';
}

import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';

/**
 * Centre-line control points of the Spa-Francorchamps-inspired layout, flattened as x, y, z in metres.
 * +X is east, +Z is south, y is height above the 360 m contour. Travel direction is clockwise.
 * blender/generate_spa_track.py parses the block between the two markers, so keep the format.
 */
// @spa-data-begin
const CONTROL_POINTS: readonly number[] = [
  0.0, 57.00, 0.0, -19.7, 57.43, -25.2, -39.3, 57.86, -50.5, -59.0, 58.28, -75.7, -78.7, 58.71, -101.0,
  -98.4, 59.18, -126.2, -118.0, 59.71, -151.5, -137.7, 60.24, -176.7, -157.4, 60.66, -202.0, -161.5, 60.73, -207.6,
  -165.1, 60.78, -213.6, -167.2, 60.82, -220.3, -167.2, 60.84, -227.2, -164.7, 60.85, -233.8, -160.1, 60.83, -239.0,
  -153.9, 60.80, -242.1, -146.9, 60.75, -242.9, -138.2, 60.66, -241.0, -125.5, 60.45, -235.0, -97.1, 59.73, -220.4,
  -68.6, 58.76, -205.7, -40.2, 57.65, -191.0, -11.7, 56.39, -176.4, 16.7, 54.89, -161.7, 45.2, 53.10, -147.0,
  73.6, 51.09, -132.3, 102.1, 48.95, -117.7, 130.5, 46.79, -103.0, 158.9, 44.71, -88.1, 186.4, 42.78, -71.8,
  212.7, 40.99, -53.5, 238.0, 39.27, -33.9, 263.2, 37.60, -14.2, 288.4, 36.06, 5.5, 313.7, 34.71, 25.2,
  338.9, 33.59, 44.9, 364.1, 32.67, 64.6, 389.3, 32.03, 84.2, 415.3, 32.05, 102.9, 444.9, 33.31, 114.7,
  476.6, 35.91, 119.3, 508.4, 39.48, 122.9, 539.5, 43.86, 130.5, 567.6, 48.72, 145.5, 591.1, 53.61, 167.1,
  609.3, 58.25, 193.4, 626.1, 62.38, 220.6, 643.9, 65.87, 247.2, 664.9, 68.65, 271.2, 689.1, 70.64, 292.2,
  715.0, 72.04, 310.9, 741.2, 73.17, 329.4, 767.3, 74.29, 347.8, 793.5, 75.50, 366.3, 819.6, 76.77, 384.7,
  845.8, 78.08, 403.2, 871.9, 79.40, 421.6, 898.1, 80.73, 440.1, 924.2, 82.06, 458.5, 950.4, 83.37, 477.0,
  976.3, 84.67, 495.7, 1001.6, 85.92, 515.3, 1026.2, 87.14, 535.8, 1050.1, 88.31, 557.2, 1073.1, 89.46, 579.3,
  1095.4, 90.60, 602.3, 1116.8, 91.72, 626.1, 1137.7, 92.83, 650.3, 1158.6, 93.93, 674.6, 1179.4, 95.00, 698.9,
  1200.2, 96.05, 723.1, 1221.1, 97.08, 747.4, 1241.9, 98.08, 771.7, 1262.7, 99.05, 796.0, 1283.6, 99.98, 820.3,
  1304.4, 100.89, 844.5, 1325.3, 101.76, 868.8, 1346.1, 102.65, 893.1, 1366.9, 103.58, 917.4, 1387.8, 104.51, 941.7,
  1408.6, 105.38, 965.9, 1429.4, 106.11, 990.2, 1450.2, 106.63, 1014.6, 1459.5, 106.81, 1028.8, 1464.0, 106.90, 1043.0,
  1463.7, 106.96, 1057.9, 1458.1, 106.99, 1072.8, 1446.9, 107.00, 1088.1, 1425.4, 107.00, 1111.8, 1414.7, 107.00, 1126.2,
  1409.0, 107.00, 1141.0, 1408.5, 107.00, 1156.9, 1412.9, 106.99, 1172.2, 1426.6, 106.93, 1198.9, 1441.7, 106.66, 1227.1,
  1454.5, 106.05, 1256.3, 1456.4, 105.48, 1277.1, 1451.7, 104.84, 1296.4, 1441.0, 104.11, 1314.4, 1421.0, 102.91, 1339.4,
  1401.0, 101.55, 1364.3, 1380.9, 99.95, 1389.1, 1360.8, 98.14, 1414.0, 1340.7, 96.20, 1438.8, 1320.6, 94.23, 1463.7,
  1299.8, 92.31, 1487.9, 1288.6, 91.51, 1496.2, 1275.4, 90.74, 1500.6, 1261.4, 90.01, 1500.5, 1248.3, 89.32, 1495.8,
  1238.1, 88.71, 1487.8, 1230.4, 88.08, 1476.2, 1226.9, 87.48, 1462.7, 1228.1, 86.90, 1448.8, 1234.0, 86.26, 1434.0,
  1251.0, 85.04, 1406.8, 1268.2, 83.86, 1379.8, 1285.5, 82.70, 1352.8, 1302.7, 81.54, 1325.8, 1319.9, 80.35, 1298.8,
  1331.1, 79.33, 1275.3, 1334.0, 78.40, 1252.6, 1329.6, 77.47, 1231.1, 1317.9, 76.47, 1211.4, 1300.2, 75.40, 1195.3,
  1274.5, 73.94, 1176.3, 1248.8, 72.43, 1157.3, 1223.0, 70.86, 1138.3, 1197.2, 69.23, 1119.3, 1171.5, 67.52, 1100.3,
  1145.7, 65.68, 1081.4, 1120.0, 63.71, 1062.4, 1094.2, 61.66, 1043.4, 1068.5, 59.58, 1024.4, 1042.6, 57.55, 1005.5,
  1015.1, 55.60, 989.4, 984.4, 53.80, 980.7, 952.5, 52.16, 980.5, 921.7, 50.64, 988.6, 893.8, 49.20, 1004.0,
  867.2, 47.83, 1021.8, 841.2, 46.51, 1040.4, 819.2, 45.21, 1063.4, 803.1, 43.93, 1091.0, 794.0, 42.65, 1121.5,
  792.3, 41.39, 1153.4, 796.1, 40.14, 1185.1, 800.6, 38.91, 1216.8, 805.1, 37.69, 1248.4, 809.6, 36.49, 1280.1,
  814.1, 35.31, 1311.7, 818.6, 34.15, 1343.4, 823.2, 33.02, 1375.0, 827.7, 31.91, 1406.7, 831.8, 30.82, 1438.4,
  830.7, 29.99, 1463.2, 821.5, 29.15, 1487.4, 804.9, 28.35, 1507.3, 782.8, 27.58, 1520.6, 752.2, 26.67, 1529.7,
  721.3, 25.76, 1537.8, 691.0, 24.82, 1547.9, 669.1, 23.96, 1563.4, 653.4, 23.05, 1585.1, 644.0, 22.02, 1611.5,
  635.7, 20.79, 1642.3, 627.4, 19.51, 1673.2, 619.1, 18.24, 1704.0, 610.8, 16.99, 1734.9, 602.2, 15.82, 1765.7,
  592.2, 15.00, 1787.4, 576.0, 14.24, 1804.9, 554.9, 13.53, 1816.1, 532.3, 12.88, 1819.8, 504.6, 12.10, 1816.6,
  473.2, 11.24, 1810.7, 441.8, 10.43, 1804.7, 410.4, 9.69, 1798.7, 379.5, 9.04, 1790.4, 350.7, 8.49, 1776.6,
  325.0, 8.05, 1757.7, 303.2, 7.70, 1734.3, 286.2, 7.39, 1707.2, 274.4, 7.17, 1677.5, 265.5, 7.06, 1646.7,
  256.7, 7.09, 1616.0, 247.9, 7.26, 1585.2, 239.2, 7.54, 1554.4, 230.4, 7.93, 1523.6, 221.6, 8.41, 1492.8,
  213.0, 8.96, 1461.9, 205.7, 9.56, 1430.8, 200.3, 10.20, 1399.2, 196.9, 10.85, 1367.4, 195.4, 11.52, 1335.4,
  196.0, 12.21, 1303.4, 198.4, 12.97, 1271.4, 202.9, 13.82, 1239.7, 209.2, 14.76, 1208.3, 217.5, 15.80, 1177.4,
  227.5, 16.91, 1147.0, 238.1, 18.09, 1116.7, 248.7, 19.33, 1086.5, 259.2, 20.61, 1056.2, 269.8, 21.94, 1026.0,
  280.4, 23.29, 995.7, 291.0, 24.66, 965.5, 301.5, 26.04, 935.3, 312.1, 27.42, 905.0, 322.7, 28.78, 874.8,
  333.2, 30.12, 844.5, 343.8, 31.43, 814.3, 353.1, 32.70, 783.7, 359.6, 33.92, 752.3, 363.1, 35.08, 720.5,
  363.4, 36.18, 688.5, 360.7, 37.23, 656.6, 354.8, 38.26, 625.1, 346.0, 39.26, 594.3, 334.8, 40.24, 564.3,
  323.1, 41.22, 534.5, 311.4, 42.17, 504.7, 299.7, 43.12, 474.9, 286.7, 44.06, 445.7, 270.7, 45.00, 417.9,
  252.0, 45.95, 392.0, 230.6, 46.92, 368.2, 208.2, 47.91, 345.3, 185.8, 48.89, 322.5, 163.4, 49.85, 299.7,
  141.0, 50.78, 276.9, 118.5, 51.66, 254.1, 96.1, 52.48, 231.2, 73.7, 53.22, 208.4, 61.8, 53.57, 196.3,
  57.3, 53.71, 190.9, 53.9, 53.87, 183.7, 53.1, 54.00, 176.7, 54.5, 54.13, 169.9, 58.4, 54.27, 162.9,
  69.6, 54.57, 148.8, 74.6, 54.70, 142.6, 79.1, 54.82, 135.9, 81.8, 54.94, 128.4, 81.9, 55.06, 120.4,
  79.4, 55.18, 112.9, 73.0, 55.35, 102.8, 54.4, 55.78, 76.7, 35.9, 56.19, 50.6, 17.4, 56.61, 24.5,
];
// @spa-data-end

export interface Corner {
  readonly name: string;
  /** Distance of the corner centre from the start line, metres. */
  readonly s: number;
}

export const CORNERS: readonly Corner[] = [
  { name: 'La Source', s: 294 },
  { name: 'Eau Rouge', s: 990 },
  { name: 'Raidillon', s: 1128 },
  { name: 'Kemmel', s: 1766 },
  { name: 'Les Combes', s: 2422 },
  { name: 'Malmedy', s: 2679 },
  { name: 'Bruxelles', s: 3004 },
  { name: 'No Name', s: 3289 },
  { name: 'Pouhon', s: 3850 },
  { name: 'Campus', s: 4440 },
  { name: 'Stavelot', s: 4804 },
  { name: 'Paul Frère', s: 5535 },
  { name: 'Blanchimont', s: 6178 },
  { name: 'Bus Stop', s: 6830 },
];

/** Speed-trap style DRS activation zones [start, end] in metres. */
export const DRS_ZONES: readonly (readonly [number, number])[] = [
  [1440, 2290],
  [6900, 170],
];

/** Sector boundaries: end of sector 1 and end of sector 2, metres. */
export const SECTOR_ENDS: readonly [number, number] = [2330, 5250];

/** Pit lane range (wraps over the start line), metres. */
export const PIT_LANE = { start: 6880, end: 215, taper: 55, inner: 12.5, width: 9, wall: 10.4 } as const;
/** Sideways position of cars driving through the pit lane, and of cars standing in front of their garage. */
export const LANE_LAT = PIT_LANE.inner + 1.9;
export const BOX_LAT = PIT_LANE.inner + PIT_LANE.width - 2.4;
/** Every team has two garages of 8 m; the row starts just behind the beginning of the wall. */
export const TEAM_WIDTH = 16;
export const GARAGES_FROM = PIT_LANE.start + PIT_LANE.taper + 10;

/** Place along the lap where a team's car stops: in the middle of its own garages. */
export function pitBox(team: number): number {
  return GARAGES_FROM + 4 + team * TEAM_WIDTH;
}

/** Sideways position in the pit lane, `toBox` metres before or after the own box: over to the garage and straight again. */
export function boxLine(toBox: number): number {
  return MathUtils.lerp(BOX_LAT, LANE_LAT, toBox > 0 ? MathUtils.smoothstep(toBox, 6.5, 15.5) : MathUtils.smoothstep(-toBox, 4, 14));
}

/** Track state at one arc-length position. Reused by callers to avoid allocation. */
export interface TrackFrame {
  x: number;
  y: number;
  z: number;
  /** Unit tangent in the ground plane. */
  tx: number;
  tz: number;
  /** Heading, radians; forward = (sin, 0, cos). */
  heading: number;
  /** Plan curvature, 1/m, positive = right-hander. */
  curvature: number;
  /** dy/ds. */
  slope: number;
  /** Vertical curvature d²y/ds², positive = compression (a dip). */
  vertCurvature: number;
  /** Lateral height gradient; positive = the right side is higher. */
  bank: number;
  halfWidth: number;
  /** Distance from centre line to the barrier on each side. */
  extentL: number;
  extentR: number;
  /** Lateral offset of the ideal racing line. */
  racingLine: number;
}

export interface TrackProjection {
  s: number;
  /** Signed lateral offset, positive = right of the direction of travel. */
  lat: number;
  index: number;
}

/** Raidillon: the run-off on the left is tarmac with painted waves instead of gravel. Lap positions, metres. */
export const PAINTED_RUNOFF = { from: 1040, to: 1240, ease: 26 } as const;

const SAMPLE_SPACING = 2;
const DESIRED_EXTENT = 34;

export function smoothPeriodic(src: Float32Array, radius: number, passes: number): Float32Array {
  const n = src.length;
  let a = Float32Array.from(src);
  let b = new Float32Array(n);
  for (let p = 0; p < passes; p++) {
    let sum = 0;
    for (let i = -radius; i <= radius; i++) sum += a[(i + n) % n]!;
    for (let i = 0; i < n; i++) {
      b[i] = sum / (2 * radius + 1);
      sum += a[(i + radius + 1) % n]! - a[(i - radius + n) % n]!;
    }
    [a, b] = [b, a];
  }
  return a;
}

/**
 * Closed centripetal Catmull-Rom spline resampled to uniform arc length, with derived
 * curvature, camber, barrier distance and racing line. Right of travel = (-tz, 0, tx) in plan.
 */
export class SpaSpline {
  readonly curve: CatmullRomCurve3;
  readonly length: number;
  readonly count: number;
  readonly spacing: number;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly pz: Float32Array;
  readonly tx: Float32Array;
  readonly tz: Float32Array;
  readonly curvature: Float32Array;
  readonly slope: Float32Array;
  readonly vertCurvature: Float32Array;
  readonly bank: Float32Array;
  readonly halfWidth: Float32Array;
  readonly extentL: Float32Array;
  readonly extentR: Float32Array;
  readonly racingLine: Float32Array;

  constructor() {
    const pts: Vector3[] = [];
    for (let i = 0; i < CONTROL_POINTS.length; i += 3) {
      pts.push(new Vector3(CONTROL_POINTS[i]!, CONTROL_POINTS[i + 1]!, CONTROL_POINTS[i + 2]!));
    }
    this.curve = new CatmullRomCurve3(pts, true, 'centripetal');

    // Uniform plan arc-length resampling from a dense polyline.
    const dense = pts.length * 24;
    const cum = new Float64Array(dense + 1);
    const raw: Vector3[] = [];
    for (let i = 0; i <= dense; i++) raw.push(this.curve.getPoint((i % dense) / dense));
    for (let i = 1; i <= dense; i++) {
      cum[i] = cum[i - 1]! + Math.hypot(raw[i]!.x - raw[i - 1]!.x, raw[i]!.z - raw[i - 1]!.z);
    }
    this.length = cum[dense]!;
    const n = Math.round(this.length / SAMPLE_SPACING);
    this.count = n;
    this.spacing = this.length / n;

    const x = new Float32Array(n);
    const y = new Float32Array(n);
    const z = new Float32Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const target = i * this.spacing;
      while (cum[j + 1]! < target) j++;
      const f = (target - cum[j]!) / Math.max(1e-9, cum[j + 1]! - cum[j]!);
      x[i] = MathUtils.lerp(raw[j]!.x, raw[j + 1]!.x, f);
      y[i] = MathUtils.lerp(raw[j]!.y, raw[j + 1]!.y, f);
      z[i] = MathUtils.lerp(raw[j]!.z, raw[j + 1]!.z, f);
    }
    this.px = x;
    this.pz = z;
    this.py = smoothPeriodic(y, 4, 2);

    this.tx = new Float32Array(n);
    this.tz = new Float32Array(n);
    this.slope = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n;
      const b = (i + 1) % n;
      const dx = x[b]! - x[a]!;
      const dz = z[b]! - z[a]!;
      const l = Math.hypot(dx, dz);
      this.tx[i] = dx / l;
      this.tz[i] = dz / l;
      this.slope[i] = (this.py[b]! - this.py[a]!) / (2 * this.spacing);
    }
    const k = new Float32Array(n);
    const kv = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n;
      const b = (i + 1) % n;
      const cross = this.tx[a]! * this.tz[b]! - this.tz[a]! * this.tx[b]!;
      k[i] = Math.asin(MathUtils.clamp(cross, -1, 1)) / (2 * this.spacing);
      kv[i] = (this.slope[b]! - this.slope[a]!) / (2 * this.spacing);
    }
    this.curvature = smoothPeriodic(k, 3, 2);
    this.vertCurvature = smoothPeriodic(kv, 5, 2);

    // Camber: the outside of a corner is raised, up to ~5 %.
    const bank = new Float32Array(n);
    const hw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      bank[i] = MathUtils.clamp(-this.curvature[i]! * 3.2, -0.05, 0.05);
      hw[i] = 6.6 + Math.min(2.4, Math.abs(this.curvature[i]!) * 45);
    }
    this.bank = smoothPeriodic(bank, 10, 2);
    this.halfWidth = smoothPeriodic(hw, 8, 2);

    this.extentL = new Float32Array(n);
    this.extentR = new Float32Array(n);
    this.computeExtents();
    this.racingLine = this.solveRacingLine();
  }

  /** Limits verge width so that neighbouring track sections and hairpin interiors never overlap. */
  private computeExtents(): void {
    const n = this.count;
    const stride = 4;
    const guard = 60;
    const l = new Float32Array(n).fill(DESIRED_EXTENT);
    const r = new Float32Array(n).fill(DESIRED_EXTENT);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j += stride) {
        let gap = Math.abs(i - j);
        gap = Math.min(gap, n - gap);
        if (gap < 8) continue;
        const dx = this.px[j]! - this.px[i]!;
        const dz = this.pz[j]! - this.pz[i]!;
        const d2 = dx * dx + dz * dz;
        if (d2 > 6400) continue;
        const lateral = dx * -this.tz[i]! + dz * this.tx[i]!;
        if (gap < guard && Math.abs(lateral) < 6) continue;
        // Distance along the normal to the bisector between the two centre lines.
        const reach = d2 / (2 * Math.max(1e-3, Math.abs(lateral))) - 1.5;
        if (lateral > 0) r[i] = Math.min(r[i]!, reach);
        else l[i] = Math.min(l[i]!, reach);
      }
    }
    // Erode then blur so the barrier follows a smooth path that never exceeds the limits.
    const finish = (src: Float32Array, dst: Float32Array): void => {
      const eroded = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let m = Infinity;
        for (let o = -6; o <= 6; o++) m = Math.min(m, src[(i + o + n) % n]!);
        eroded[i] = Math.max(m, this.halfWidth[i]! + 2.2);
        // The pit lane replaces the verge, with its garages right behind it.
        if (dst === this.extentR && this.pitBlend(i * this.spacing) > 0) eroded[i] = PIT_LANE.inner + PIT_LANE.width + 1;
      }
      dst.set(smoothPeriodic(eroded, 3, 2));
    };
    finish(l, this.extentL);
    finish(r, this.extentR);
  }

  /** Elastic-band relaxation of the lateral offset towards minimum curvature. */
  private solveRacingLine(): Float32Array {
    const n = this.count;
    const step = 5;
    const m = Math.floor(n / step);
    const o = new Float64Array(m);
    const at = (i: number): number => Math.round((((i + m) % m) * n) / m) % n;
    const X = (i: number): number => this.px[at(i)]! - this.tz[at(i)]! * o[(i + m) % m]!;
    const Z = (i: number): number => this.pz[at(i)]! + this.tx[at(i)]! * o[(i + m) % m]!;
    for (let it = 0; it < 900; it++) {
      for (let i = 0; i < m; i++) {
        const c = at(i);
        // Blend of the biharmonic (curvature) and harmonic (length) stencils.
        const bx = (4 * (X(i - 1) + X(i + 1)) - X(i - 2) - X(i + 2)) / 6;
        const bz = (4 * (Z(i - 1) + Z(i + 1)) - Z(i - 2) - Z(i + 2)) / 6;
        const hx = (X(i - 1) + X(i + 1)) / 2;
        const hz = (Z(i - 1) + Z(i + 1)) / 2;
        const gx = bx * 0.85 + hx * 0.15 - this.px[c]!;
        const gz = bz * 0.85 + hz * 0.15 - this.pz[c]!;
        const lim = this.halfWidth[c]! - 1.35;
        const target = gx * -this.tz[c]! + gz * this.tx[c]!;
        o[i] = MathUtils.clamp(target, -lim, lim);
      }
    }
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const f = (i * m) / n;
      const a = Math.floor(f) % m;
      out[i] = MathUtils.lerp(o[a]!, o[(a + 1) % m]!, f - Math.floor(f));
    }
    return smoothPeriodic(out, 4, 2);
  }

  static createFrame(): TrackFrame {
    return {
      x: 0, y: 0, z: 0, tx: 0, tz: 1, heading: 0, curvature: 0, slope: 0, vertCurvature: 0,
      bank: 0, halfWidth: 7, extentL: 30, extentR: 30, racingLine: 0,
    };
  }

  wrap(s: number): number {
    const m = s % this.length;
    return m < 0 ? m + this.length : m;
  }

  /** Signed shortest distance from a to b along the lap. */
  delta(a: number, b: number): number {
    let d = (b - a) % this.length;
    if (d > this.length / 2) d -= this.length;
    if (d < -this.length / 2) d += this.length;
    return d;
  }

  /** True when s lies in [from, to], where the range may wrap over the start line. */
  inRange(s: number, from: number, to: number): boolean {
    return from <= to ? s >= from && s <= to : s >= from || s <= to;
  }

  sample(s: number, out: TrackFrame): TrackFrame {
    const f = this.wrap(s) / this.spacing;
    const i = Math.floor(f) % this.count;
    const j = (i + 1) % this.count;
    const t = f - Math.floor(f);
    const mix = (a: Float32Array): number => a[i]! + (a[j]! - a[i]!) * t;
    out.x = mix(this.px);
    out.y = mix(this.py);
    out.z = mix(this.pz);
    const tx = mix(this.tx);
    const tz = mix(this.tz);
    const l = Math.hypot(tx, tz);
    out.tx = tx / l;
    out.tz = tz / l;
    out.heading = Math.atan2(out.tx, out.tz);
    out.curvature = mix(this.curvature);
    out.slope = mix(this.slope);
    out.vertCurvature = mix(this.vertCurvature);
    out.bank = mix(this.bank);
    out.halfWidth = mix(this.halfWidth);
    out.extentL = mix(this.extentL);
    out.extentR = mix(this.extentR);
    out.racingLine = mix(this.racingLine);
    return out;
  }

  /** Projects a world position on the centre line. Pass the previous index for an O(1) local search. */
  project(x: number, z: number, hint: number, out: TrackProjection): TrackProjection {
    const n = this.count;
    let best = 0;
    let bestD = Infinity;
    const test = (i: number): void => {
      const dx = this.px[i]! - x;
      const dz = this.pz[i]! - z;
      const d = dx * dx + dz * dz;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    };
    if (hint >= 0) for (let o = -8; o <= 8; o++) test((hint + o + n) % n);
    else for (let i = 0; i < n; i++) test(i);
    const dx = x - this.px[best]!;
    const dz = z - this.pz[best]!;
    const along = dx * this.tx[best]! + dz * this.tz[best]!;
    const lat = dx * -this.tz[best]! + dz * this.tx[best]!;
    // Off the centre line, equal steps along the car path cover 1/(1 - k*lat) of the arc.
    const scale = Math.max(0.25, 1 - this.curvature[best]! * lat);
    out.s = this.wrap(best * this.spacing + MathUtils.clamp(along / scale, -this.spacing, this.spacing));
    out.lat = lat;
    out.index = best;
    return out;
  }

  /** Surface height at a lateral offset: cambered road, then gently falling verge. */
  heightAt(frame: TrackFrame, lat: number): number {
    const edge = frame.halfWidth + 1.4;
    const on = MathUtils.clamp(lat, -edge, edge);
    const beyond = Math.abs(lat) - edge;
    return frame.y + on * frame.bank - (beyond > 0 ? beyond * 0.018 : 0);
  }

  /** Whether the pit wall stands beside the road here. */
  walled(s: number): boolean {
    return this.pitBlend(s) >= 1;
  }

  /**
   * Sideways position of a car on its way through the pit lane: over to the right already in the last corner, past the end
   * of the wall well before it starts, and back to the racing line behind it.
   */
  pitLine(s: number, racingLine: number, lane: number): number {
    const into = this.delta(PIT_LANE.start, s);
    if (into < -90) return racingLine;
    const near = MathUtils.lerp(racingLine, 4.4, MathUtils.smoothstep(into, -90, -6));
    if (into < 60) return MathUtils.lerp(near, lane, MathUtils.smoothstep(into, -4, 46));
    return MathUtils.lerp(racingLine, lane, MathUtils.smoothstep(this.delta(s, PIT_LANE.end), 0, PIT_LANE.taper));
  }

  /** 0..1 pit lane presence at s: 0 outside, ramps through the entry and exit tapers. */
  pitBlend(s: number): number {
    const from = this.delta(PIT_LANE.start, s);
    const to = this.delta(s, PIT_LANE.end);
    if (from < 0 || to < 0) return 0;
    return MathUtils.clamp(Math.min(from, to) / PIT_LANE.taper, 0, 1);
  }
}

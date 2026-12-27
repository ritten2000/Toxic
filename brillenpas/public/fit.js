// Meetkunde: van gezichtspunten in pixels naar millimeters, en van bril (mm) terug naar pixels.
// Gezichtsassen: x naar beeld-rechts, y omhoog, z naar de camera; oorsprong midden tussen de pupillen.

export const IRIS_MM = 11.7;      // gemiddelde zichtbare irisdiameter; spreiding ±0,5 mm
export const CARD_MM = 85.6;      // ISO/IEC 7810 ID-1
const PUPIL_TO_ROTATION = 10.5;   // draaipunt van het oog achter de pupil
const CARD_FORWARD = 12;          // kaart tegen het voorhoofd ligt dichter bij de camera dan de pupillen
export const VERTEX = 13;         // afstand bril tot hoornvlies
const PANTO = Math.tan((8 * Math.PI) / 180);
const WRAP_RADIUS = 400;

// Brandpuntsafstand t.o.v. de lange zijde: webcam ±0,9; selfiecamera van een telefoon is groothoekiger.
let focalRatio = 0.9;
export const setFocalRatio = (r) => { focalRatio = r; };
export const focal = (w, h) => focalRatio * Math.max(w, h);

/** 4x4 kolom-matrix van MediaPipe -> zuivere rotatie, rij-geordend. */
export function rotation(m) {
  const col = (c) => { const v = [m[c * 4], m[c * 4 + 1], m[c * 4 + 2]], n = Math.hypot(...v); return v.map((x) => x / n); };
  const [x, y, z] = [col(0), col(1), col(2)];
  return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];
}

export const yawDeg = (R) => (Math.asin(Math.max(-1, Math.min(1, -R[6]))) * 180) / Math.PI;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Pupilafstand in pixels alsof het hoofd recht naar de camera kijkt. */
export const pupilPx = (lm, R) => dist(lm[468], lm[473]) / Math.hypot(R[0], R[3]);

/** Wie naar een nabije camera kijkt, draait de ogen iets naar binnen. */
export const nearPd = (pd, D) => pd * (1 - PUPIL_TO_ROTATION / D);
export const farPd = (near, D) => near / (1 - PUPIL_TO_ROTATION / D);

/** Schatting van de (ver-)pupilafstand uit de irisgrootte. */
export function pdFromIris(lm, R, f) {
  const iris = (dist(lm[469], lm[471]) + dist(lm[474], lm[476])) / 2;
  const near = (dist(lm[468], lm[473]) / iris) * IRIS_MM;
  return farPd(near, (f * near) / pupilPx(lm, R));
}

/** Pupilafstand uit een bankkaart die plat tegen het voorhoofd gehouden wordt. */
export function pdFromCard(lm, R, f, cardPx) {
  const eyes = pupilPx(lm, R);
  let D = (f * CARD_MM) / cardPx + CARD_FORWARD;
  const near = (eyes * D) / f;
  return farPd(near, D);
}

export function makePose(lm, R, w, h, pd) {
  const f = focal(w, h), px = pupilPx(lm, R);
  let D = (f * pd) / px;
  for (let i = 0; i < 3; i++) D = (f * nearPd(pd, D)) / px;
  const mx = (lm[468].x + lm[473].x) / 2 - w / 2, my = (lm[468].y + lm[473].y) / 2 - h / 2;
  const O = [(mx * D) / f, (-my * D) / f, -D];
  const raw = (x, y, z) => {
    const X = O[0] + R[0] * x + R[1] * y + R[2] * z;
    const Y = O[1] + R[3] * x + R[4] * y + R[5] * z;
    const Z = -(O[2] + R[6] * x + R[7] * y + R[8] * z);
    return [w / 2 + (f * X) / Z, h / 2 - (f * Y) / Z, Z];
  };
  // De echte lenshoek van de camera is onbekend. Staat het gezicht niet midden in beeld, dan geeft dat
  // een kleine schijnkanteling; de zichtbare ooglijn is betrouwbaarder.
  const a = raw(-pd / 2, 0, 0), b = raw(pd / 2, 0, 0);
  const turn = Math.atan2(lm[473].y - lm[468].y, lm[473].x - lm[468].x) - Math.atan2(b[1] - a[1], b[0] - a[0]);
  const c = Math.cos(turn), s = Math.sin(turn), ex = mx + w / 2, ey = my + h / 2;
  const project = (x, y, z) => {
    const p = raw(x, y, z), dx = p[0] - ex, dy = p[1] - ey;
    return [ex + c * dx - s * dy, ey + s * dx + c * dy, p[2]];
  };
  return { lm, R, D, f, w, h, project, yaw: yawDeg(R), pxPerMm: f / D };
}

/** Punt op het brilfront, in mm t.o.v. het midden van de glazen. drop = hoeveel lager dan de pupillen. */
export function framePoint(x, y, drop) {
  return [x, y - drop, VERTEX + y * PANTO - (x * x) / (2 * WRAP_RADIUS)];
}

/** Benaderde gezichtsbreedte ter hoogte van de slapen (die liggen ±35 mm achter de ogen). */
export function faceWidth(lm, pose) {
  return (dist(lm[127], lm[356]) / Math.hypot(pose.R[0], pose.R[3])) * ((pose.D + 35) / pose.f);
}

const BROWS = [[105, 52], [334, 282]]; // boven- en onderrand van elke wenkbrauw, in het midden

/**
 * Hoogte van de wenkbrauwen (mm boven de pupillen, in het vlak van de bril). We meten dat in het
 * beeld zelf, zodat ook de stand van de camera meetelt.
 */
export function browHeight(pose) {
  const { lm, R, project } = pose, n = Math.hypot(R[0], R[3]), up = [-R[3] / n, -R[0] / n];
  const along = (x, y) => x * up[0] + y * up[1];
  const mm = BROWS.map(([a, b], side) => {
    const brow = along(lm[a].x * 0.35 + lm[b].x * 0.65, lm[a].y * 0.35 + lm[b].y * 0.65);
    const at = (y) => { const p = project(...framePoint(side ? 31 : -31, y, 0)); return along(p[0], p[1]); };
    return (20 * (brow - at(0))) / (at(20) - at(0));
  });
  return (mm[0] + mm[1]) / 2;
}

/**
 * Hoe laag de bril hoort te zitten (mm onder de pupillen): de bovenrand volgt de wenkbrauwen en komt
 * er niet boven. De pupil blijft wel in de bovenste helft van het glas, niet tegen de rand.
 * top = bovenrand van het montuur boven het midden van de glazen, lensH = glashoogte (mm).
 */
export function seatDrop(brow, { top, lensH }) {
  return Math.max(3, Math.min(top - brow, lensH * 0.27, 12));
}

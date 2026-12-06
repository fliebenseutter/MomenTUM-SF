// One camera model for frames 03b → 04: planes (the sea and the three glass sheets) are 2D elements placed
// in 3D with CSS matrix3d. The same math gives screen positions for labels, so they stay pinned to the
// sheets. At CAM_MAP (flat, scale 1, z 0) the bottom sheet covers the screen 1:1: frame 04's map.
import { H, W } from "../../lib/theme";

export type Cam3 = {
  tx: number; // screen position of the plane centre
  ty: number;
  s: number; // scale
  tilt: number; // rotateX in degrees: 0 = straight top-down, 90 = edge-on
  spin: number; // rotateZ in degrees (in the plane)
};

export const PERSPECTIVE = 2400;
export const ORIGIN: [number, number] = [W / 2, H / 2];

export const CAM_MAP: Cam3 = { tx: W / 2, ty: H / 2, s: 1, tilt: 0, spin: 0 };
export const CAM_3B: Cam3 = { tx: 800, ty: 670, s: 0.47, tilt: 60, spin: -14 };

type M = number[]; // 4x4, row-major

const mul = (a: M, b: M): M => {
  const r = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[i * 4 + k]! * b[k * 4 + j]!;
  return r;
};
const T = (x: number, y: number, z: number): M => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1];
const S = (s: number): M => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1];
const RX = (deg: number): M => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1];
};
const RZ = (deg: number): M => {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
};

/**
 * Matrix that maps a plane's local pixel (u, v) — plane of size w×h, top-left = (0, 0) — to pre-perspective
 * screen space, for a plane lifted `z` px above the sea (in plane units, scaled with the plane).
 */
export const planeMatrix = (cam: Cam3, w: number, h: number, z: number): M =>
  [T(cam.tx, cam.ty, 0), S(cam.s), RX(cam.tilt), RZ(cam.spin), T(-w / 2, -h / 2, z)].reduce(mul);

/** CSS matrix3d() (column-major) for an element with transform-origin 0 0. */
export const css = (m: M) => {
  const c = [0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15].map((i) => +m[i]!.toFixed(6));
  return `matrix3d(${c.join(",")})`;
};

/** Screen position of a plane's local point, with the same perspective the browser applies. */
export const project3 = (m: M, u: number, v: number): [number, number] => {
  const x = m[0]! * u + m[1]! * v + m[3]!;
  const y = m[4]! * u + m[5]! * v + m[7]!;
  const z = m[8]! * u + m[9]! * v + m[11]!;
  const k = PERSPECTIVE / (PERSPECTIVE - z);
  return [ORIGIN[0] + (x - ORIGIN[0]) * k, ORIGIN[1] + (y - ORIGIN[1]) * k];
};

export const lerpCam = (a: Cam3, b: Cam3, t: number): Cam3 => ({
  tx: a.tx + (b.tx - a.tx) * t,
  ty: a.ty + (b.ty - a.ty) * t,
  s: Math.exp(Math.log(a.s) + (Math.log(b.s) - Math.log(a.s)) * t), // zoom feels even in log space
  tilt: a.tilt + (b.tilt - a.tilt) * t,
  spin: a.spin + (b.spin - a.spin) * t,
});

// vec4.js — 4D向量运算、正交基底(u,v,w)、透视投影
// 遵照设定文档推导

import * as THREE from "three";

// 基本运算
export const vec4 = (x, y, z, w) => ({ x, y, z, w });
export const add = (a, b) => vec4(a.x + b.x, a.y + b.y, a.z + b.z, a.w + b.w);
export const sub = (a, b) => vec4(a.x - b.x, a.y - b.y, a.z - b.z, a.w - b.w);
export const scale = (v, s) => vec4(v.x * s, v.y * s, v.z * s, v.w * s);
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
export const norm = (v) => Math.sqrt(dot(v, v));
export const normalize = (v) => {
  const n = norm(v);
  return n < 1e-12 ? vec4(0, 0, 0, 0) : scale(v, 1 / n);
};

/**
 * 视线方向（单位球坐标）
 * d = (cosγ cosβ cosα, cosγ cosβ sinα, cosγ sinβ, sinγ)
 */
export function viewDirection(alpha, beta, gamma) {
  const ca = Math.cos(alpha),
    sa = Math.sin(alpha);
  const cb = Math.cos(beta),
    sb = Math.sin(beta);
  const cg = Math.cos(gamma),
    sg = Math.sin(gamma);
  return vec4(cg * cb * ca, cg * cb * sa, cg * sb, sg);
}

/**
 * 正交基底 (u, v, w) 张成投影超平面
 * 满足 {d, u, v, w} 构成 R⁴ 标准正交基
 */
export function projectionBasis(alpha, beta, gamma) {
  const ca = Math.cos(alpha),
    sa = Math.sin(alpha);
  const cb = Math.cos(beta),
    sb = Math.sin(beta);
  const cg = Math.cos(gamma),
    sg = Math.sin(gamma);

  const u = vec4(sa, -ca, 0, 0);
  const v = vec4(-sb * ca, -sb * sa, cb, 0);
  const w = vec4(-sg * cb * ca, -sg * cb * sa, -sg * sb, cg);
  return { u, v, w };
}

/**
 * 4D → 3D 透视投影
 * @param {vec4} point   - 4D点
 * @param {vec4} camera  - 投影中心
 * @param {vec4} d       - 视线方向单位向量
 * @param {object} basis - {u, v, w} 正交基底
 * @param {number} f     - 焦距
 * @returns {THREE.Vector3|null} 投影后的3D坐标，或在相机后方时返回null
 */
export function project(point, camera, d, basis, f) {
  const v = sub(point, camera);
  const depth = dot(v, d);
  if (depth < 1e-6) return null; // 在后方或重叠

  const factor = f / depth;
  return new THREE.Vector3(
    dot(v, basis.u) * factor,
    dot(v, basis.v) * factor,
    dot(v, basis.w) * factor,
  );
}

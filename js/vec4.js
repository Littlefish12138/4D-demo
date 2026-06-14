// vec4.js — 4D视线方向、正交基底(u,v,w)、透视投影
// 遵照设定文档推导

import { Vector4 } from "three";
import * as THREE from "three";

/*
 * 本文件以前自行实现了一套基于普通对象 {x,y,z,w} 的向量运算
 * （vec4/add/sub/scale/dot/norm/normalize），与 Three.js Vector4 功能重复。
 * 现已全部移除，直接使用 Three.js Vector4 的原生方法。
 */

/**
 * 将任意 {x,y,z,w} 对象转为 Vector4 实例（兼容普通对象和 Vector4）
 * @param {{x:number, y:number, z:number, w:number}|Vector4} p
 * @returns {Vector4}
 */
function toVector4(p) {
  return p.isVector4 ? p : new Vector4(p.x, p.y, p.z, p.w);
}

/**
 * 视线方向（4D 单位球坐标）
 * d = (cosγ·cosβ·cosα, cosγ·cosβ·sinα, cosγ·sinβ, sinγ)
 *
 * Three.js 的 Vector3.setFromSphericalCoords 仅支持 3D，
 * 此处推广到 4D，无现成替代，属于本项目的数学创新。
 *
 * @param {number} alpha - 水平角 [0, 2π]
 * @param {number} beta  - 俯仰角 [-π/2, π/2]
 * @param {number} gamma - 第四维角 [-π/2, π/2]
 * @returns {Vector4} 单位视线方向
 */
export function viewDirection(alpha, beta, gamma) {
  const ca = Math.cos(alpha),
    sa = Math.sin(alpha);
  const cb = Math.cos(beta),
    sb = Math.sin(beta);
  const cg = Math.cos(gamma),
    sg = Math.sin(gamma);
  return new Vector4(cg * cb * ca, cg * cb * sa, cg * sb, sg);
}

/**
 * 投影超平面的正交基底 (u, v, w)
 * 满足 {d, u, v, w} 构成 ℝ⁴ 的标准正交基
 *
 * @param {number} alpha
 * @param {number} beta
 * @param {number} gamma
 * @returns {{ u: Vector4, v: Vector4, w: Vector4 }}
 */
export function projectionBasis(alpha, beta, gamma) {
  const ca = Math.cos(alpha),
    sa = Math.sin(alpha);
  const cb = Math.cos(beta),
    sb = Math.sin(beta);
  const cg = Math.cos(gamma),
    sg = Math.sin(gamma);

  return {
    u: new Vector4(sa, -ca, 0, 0),
    v: new Vector4(-sb * ca, -sb * sa, cb, 0),
    w: new Vector4(-sg * cb * ca, -sg * cb * sa, -sg * sb, cg),
  };
}

/**
 * 4D → 3D 透视投影
 *
 * 对 ℝ⁴ 中的点 point，以 camera 为投影中心、d 为视线方向、
 * {u,v,w} 为投影平面基底、f 为焦距，计算它在"视网膜"上的 3D 投影坐标。
 *
 * 深度 ≤ f 的点（在相机后方）返回 null，不予渲染。
 *
 * @param {{x:number, y:number, z:number, w:number}|Vector4} point  - 4D 点
 * @param {Vector4} camera - 投影中心（玩家位置）
 * @param {Vector4} d      - 视线方向单位向量
 * @param {{u:Vector4, v:Vector4, w:Vector4}} basis - 正交基底
 * @param {number}  f      - 焦距
 * @returns {THREE.Vector3|null} 投影后的 3D 坐标，或在相机后方时返回 null
 */
export function project(point, camera, d, basis, f) {
  // p - camera（使用 Three.js 原生 subVectors）
  const v = new Vector4().subVectors(toVector4(point), camera);

  // 沿视线方向的深度
  const depth = v.dot(d);
  if (depth < 1e-6) return null;

  // 透视缩放因子
  const factor = f / depth;

  // (v·u, v·v, v·w) × factor → 3D 投影坐标
  return new THREE.Vector3(
    v.dot(basis.u) * factor,
    v.dot(basis.v) * factor,
    v.dot(basis.w) * factor,
  );
}

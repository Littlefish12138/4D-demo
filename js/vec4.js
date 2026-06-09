// ============================================================
// vec4.js — 四维向量运算与 4D→3D 透视投影
// ============================================================

/**
 * 创建一个 4D 向量
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @param {number} w
 * @returns {{x:number, y:number, z:number, w:number}}
 */
export function vec4(x, y, z, w) {
  return { x, y, z, w };
}

/** 向量加法 */
export function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z, w: a.w + b.w };
}

/** 向量减法 */
export function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z, w: a.w - b.w };
}

/** 标量乘法 */
export function scale(v, s) {
  return { x: v.x * s, y: v.y * s, z: v.z * s, w: v.w * s };
}

/** 点积 */
export function dot(a, b) {
  return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
}

/** 欧几里得范数 */
export function norm(v) {
  return Math.sqrt(dot(v, v));
}

/** 单位化 */
export function normalize(v) {
  const n = norm(v);
  if (n < 1e-12) return { x: 0, y: 0, z: 0, w: 0 };
  return scale(v, 1 / n);
}

/**
 * 从球坐标 (α, β, γ) 计算 4D 视线方向单位向量
 *
 * 公式: d = (cosγ·cosβ·cosα, cosγ·cosβ·sinα, cosγ·sinβ, sinγ)
 *
 * @param {number} alpha - 绕 zw 超平面的第一个角度 (弧度)
 * @param {number} beta  - 仰角 (弧度)
 * @param {number} gamma - 进入第四维的角度 (弧度)
 * @returns {{x:number, y:number, z:number, w:number}} 单位视线方向
 */
export function viewDirection(alpha, beta, gamma) {
  const cosG = Math.cos(gamma);
  const sinG = Math.sin(gamma);
  const cosB = Math.cos(beta);
  const sinB = Math.sin(beta);
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);

  return {
    x: cosG * cosB * cosA,
    y: cosG * cosB * sinA,
    z: cosG * sinB,
    w: sinG,
  };
}

/**
 * 使用 Gram-Schmidt 正交化构造 3D 投影超平面的标准正交基
 *
 * 给定 4D 单位视线方向 d，构造 {u1, u2, u3} 使得:
 *   {u1, u2, u3, d} 是 R⁴ 的一组标准正交基
 *
 * 设计约定:
 *   u2 → "上方" (优先对齐 w 轴)
 *   u1 → "右方" (优先对齐 x 轴)
 *   u3 → "前方" (由正交性确定)
 *
 * @param {{x:number,y:number,z:number,w:number}} d - 视线方向单位向量
 * @returns {{u1:object, u2:object, u3:object}} 正交基
 */
export function buildOrthoBasis(d) {
  // --- u2: "上"方向，优先对齐 w 轴 (0,0,0,1) ---
  let u2 = gramSchmidtStep({ x: 0, y: 0, z: 0, w: 1 }, [d]);
  if (norm(u2) < 1e-8) {
    // d 平行于 w 轴，改用 z 轴
    u2 = gramSchmidtStep({ x: 0, y: 0, z: 1, w: 0 }, [d]);
  }
  u2 = normalize(u2);

  // --- u1: "右"方向，优先对齐 x 轴 (1,0,0,0) ---
  let u1 = gramSchmidtStep({ x: 1, y: 0, z: 0, w: 0 }, [d, u2]);
  if (norm(u1) < 1e-8) {
    u1 = gramSchmidtStep({ x: 0, y: 1, z: 0, w: 0 }, [d, u2]);
  }
  u1 = normalize(u1);

  // --- u3: 剩余正交方向 ---
  let u3 = gramSchmidtStep({ x: 0, y: 0, z: 1, w: 0 }, [d, u1, u2]);
  if (norm(u3) < 1e-8) {
    u3 = gramSchmidtStep({ x: 0, y: 0, z: 0, w: 1 }, [d, u1, u2]);
  }
  u3 = normalize(u3);

  return { u1, u2, u3 };
}

/**
 * Gram-Schmidt 单步: v 减去它在已有正交向量上的投影
 * @param {object} v - 待正交化的向量
 * @param {object[]} existing - 已有正交单位向量列表
 * @returns {object} 正交化后的向量 (未归一化)
 */
function gramSchmidtStep(v, existing) {
  let result = { x: v.x, y: v.y, z: v.z, w: v.w };
  for (const e of existing) {
    const proj = dot(result, e);
    result = sub(result, scale(e, proj));
  }
  return result;
}

/**
 * 4D → 3D 透视投影
 *
 * 几何意义:
 *   相机在 4D 空间中的位置 C，视线方向 d，
 *   投影超平面 (3D 视网膜) 由 {u1, u2, u3} 张成，距离相机 focalLength。
 *   对于 4D 空间中的点 P，光线从 P 穿过 C，在投影超平面上留下像点。
 *
 * @param {{x,y,z,w}} point4D     - 待投影的 4D 点
 * @param {{x,y,z,w}} camera4D    - 4D 相机位置
 * @param {{x,y,z,w}} d           - 视线方向单位向量
 * @param {{u1,u2,u3}} basis      - 投影超平面正交基
 * @param {number} focalLength    - 焦距 (投影距离)
 * @returns {{x:number, y:number, z:number, depth:number}|null}
 *          投影后的 3D 坐标，或 null (点在相机后方/无穷远)
 */
export function project4Dto3D(point4D, camera4D, d, basis, focalLength) {
  const { u1, u2, u3 } = basis;

  // 从相机到目标点的 4D 向量
  const v = sub(point4D, camera4D);

  // 深度: 在视线方向上的分量 (点积)
  const depth = dot(v, d);

  // 裁剪: 点在相机后方或恰在相机上
  if (depth < 1e-6) {
    return null;
  }

  // 透视缩放因子
  const factor = focalLength / depth;

  // 投影到 3D 超平面坐标
  return {
    x: dot(v, u1) * factor,
    y: dot(v, u2) * factor,
    z: dot(v, u3) * factor,
    depth: depth,
  };
}

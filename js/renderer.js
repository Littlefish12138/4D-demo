// renderer.js — 渲染器：4D→3D投影、凸包生成、线段更新

import { Vector4 } from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { project } from "./vec4.js";

/**
 * 更新实心方块(tesseract)的3D凸包网格和棱边线框
 *
 * 取代旧版 updateTesseractMesh（该版本不处理棱边更新，且从未被调用）。
 * 此函数的逻辑原位于 main.js 的 updateTesseractMeshInternal，现已归位。
 *
 * @param {object}  obj   - 渲染器对象 { vertices, edges, mesh, line, lineGeo, positions }
 * @param {object}  cam   - 玩家 { position:Vector4, alpha, beta, gamma }
 * @param {Vector4} d     - 视线方向单位向量
 * @param {{u:Vector4, v:Vector4, w:Vector4}} basis - 投影超平面正交基底
 * @param {number}  focal - 焦距
 */
export function updateTesseractMesh(obj, cam, d, basis, focal) {
  const vs = obj.vertices;
  const proj = [];
  let allVisible = true;

  for (const v of vs) {
    const p = project(v, cam.position, d, basis, focal);
    if (!p) {
      allVisible = false;
      break;
    }
    proj.push(p);
  }

  obj.mesh.visible = allVisible;
  obj.line.visible = allVisible;
  if (!allVisible) return;

  // 三维凸包（构成 "实心" 的视觉效果）
  const newGeo = new ConvexGeometry(proj);
  obj.mesh.geometry.dispose();
  obj.mesh.geometry = newGeo;

  // 更新 32 条棱边的端点位置
  const pos = obj.positions;
  let idx = 0;
  for (const [i, j] of obj.edges) {
    const p1 = proj[i],
      p2 = proj[j];
    pos[idx] = p1.x;
    pos[idx + 1] = p1.y;
    pos[idx + 2] = p1.z;
    pos[idx + 3] = p2.x;
    pos[idx + 4] = p2.y;
    pos[idx + 5] = p2.z;
    idx += 6;
  }
  obj.lineGeo.attributes.position.needsUpdate = true;
}

/**
 * 更新线框方块的3D线段
 *
 * @param {Vector4[]} vertices4D - 16个4D顶点
 * @param {object}    cam        - 玩家 { position:Vector4 }
 * @param {Vector4}   d          - 视线方向
 * @param {{u:Vector4, v:Vector4, w:Vector4}} basis
 * @param {number}    focal      - 焦距
 * @param {[number,number][]} edges - 32条边索引
 * @param {THREE.LineSegments}   lineSegments
 * @param {THREE.BufferGeometry} geo
 * @param {Float32Array}         positions
 */
export function updateWireframeLines(
  vertices4D,
  cam,
  d,
  basis,
  focal,
  edges,
  lineSegments,
  geo,
  positions,
) {
  let idx = 0;
  let hasVisible = false;

  for (const [i, j] of edges) {
    const p1 = project(vertices4D[i], cam.position, d, basis, focal);
    const p2 = project(vertices4D[j], cam.position, d, basis, focal);

    if (p1 && p2) {
      positions[idx] = p1.x;
      positions[idx + 1] = p1.y;
      positions[idx + 2] = p1.z;
      positions[idx + 3] = p2.x;
      positions[idx + 4] = p2.y;
      positions[idx + 5] = p2.z;
      hasVisible = true;
    } else {
      // 某端点位于相机后方 → 隐藏该线段
      positions[idx] = positions[idx + 1] = positions[idx + 2] = 0;
      positions[idx + 3] = positions[idx + 4] = positions[idx + 5] = 0;
    }
    idx += 6;
  }

  geo.attributes.position.needsUpdate = true;
  lineSegments.visible = hasVisible;
}

/**
 * 超立方体16个顶点
 *
 * 文档定义：x,y,z ∈ [n−½, n+½]；w ∈ [n, n+1]，中心在 w+½
 * 返回 Vector4 实例，与 vec4.js 的 project() 类型统一。
 *
 * @param {{x:number, y:number, z:number, w:number}} block
 * @returns {Vector4[]}
 */
export function buildEdges(vertices) {
  const edges = [];
  const thresh = 1.0; // 半边长 0.5 × 2 = 1，即相邻顶点曼哈顿距离
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const d =
        Math.abs(vertices[i].x - vertices[j].x) +
        Math.abs(vertices[i].y - vertices[j].y) +
        Math.abs(vertices[i].z - vertices[j].z) +
        Math.abs(vertices[i].w - vertices[j].w);
      if (Math.abs(d - thresh) < 0.001) edges.push([i, j]);
    }
  }
  return edges;
}

/**
 * 超立方体16个顶点
 *
 * 文档定义：x,y,z ∈ [n−½, n+½]；w ∈ [n, n+1]，中心在 w+½
 * 返回 Vector4 实例，与 vec4.js 的 project() 类型统一。
 *
 * @param {{x:number, y:number, z:number, w:number}} block
 * @returns {Vector4[]}
 */
export function getBlockVertices(block) {
  const vs = [];
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        for (let sw = -1; sw <= 1; sw += 2) {
          vs.push(
            new Vector4(
              block.x + sx * 0.5,
              block.y + sy * 0.5,
              block.z + sz * 0.5,
              block.w + 0.5 + sw * 0.5,
            ),
          );
        }
      }
    }
  }
  return vs;
}

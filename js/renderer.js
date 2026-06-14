// renderer.js — 渲染器：凸包生成、线段更新

import * as THREE from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { project } from "./vec4.js";

/**
 * 更新一个实心方块(tesseract)的3D表示
 * @param {object} block - { x, y, z, w, type }
 * @param {Array} vertices4D - 16个4D点预计算
 * @param {object} camState - { position, alpha, beta, gamma }
 * @param {object} d - 视线方向
 * @param {object} basis - { u, v, w }
 * @param {number} focal - 焦距
 * @param {THREE.Mesh} mesh - 实心白色mesh (将更新geometry)
 * @param {THREE.LineSegments} wireframe - 黑色边框 (更新顶点)
 * @param {THREE.BufferGeometry} wireGeo - 线框geometry的引用
 * @param {Float32Array} wirePositions - 线框顶点数组引用
 */
export function updateTesseractMesh(
  block,
  vertices4D,
  camState,
  d,
  basis,
  focal,
  mesh,
  wireframe,
  wireGeo,
  wirePositions,
) {
  const projPoints = [];
  let allVisible = true;
  for (const v of vertices4D) {
    const p = project(v, camState.position, d, basis, focal);
    if (!p) {
      allVisible = false;
      break;
    }
    projPoints.push(p);
  }

  if (!allVisible) {
    mesh.visible = false;
    wireframe.visible = false;
    return;
  }

  mesh.visible = true;
  wireframe.visible = true;

  // 更新凸包几何体
  const newGeo = new ConvexGeometry(projPoints);
  mesh.geometry.dispose();
  mesh.geometry = newGeo;

  // 更新黑色线框 (32条边，直接用原始棱边，不用凸包边)
  // 这里使用blockVerticesEdges索引更新线段端点
  // 但我们没有传边信息，简单处理：在外部调用时直接用传入的边索引
  // 下面单独处理。
}

/**
 * 更新一个线框方块的3D线段
 */
export function updateWireframeLines(
  block,
  vertices4D,
  camState,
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
    const p1 = project(vertices4D[i], camState.position, d, basis, focal);
    const p2 = project(vertices4D[j], camState.position, d, basis, focal);
    if (p1 && p2) {
      positions[idx] = p1.x;
      positions[idx + 1] = p1.y;
      positions[idx + 2] = p1.z;
      positions[idx + 3] = p2.x;
      positions[idx + 4] = p2.y;
      positions[idx + 5] = p2.z;
      hasVisible = true;
    } else {
      positions[idx] = positions[idx + 1] = positions[idx + 2] = 0;
      positions[idx + 3] = positions[idx + 4] = positions[idx + 5] = 0;
    }
    idx += 6;
  }
  geo.attributes.position.needsUpdate = true;
  lineSegments.visible = hasVisible;
}

/**
 * 超立方体16个顶点 (以方块的坐标中心为原点)
 */
export function getBlockVertices(block) {
  const vs = [];
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      for (let sz = -1; sz <= 1; sz += 2) {
        for (let sw = -1; sw <= 1; sw += 2) {
          vs.push({
            x: block.x + sx * 0.5,
            y: block.y + sy * 0.5,
            z: block.z + sz * 0.5,
            w: block.w + 0.5 + sw * 0.5, // 范围[w, w+1]，中心在w+0.5
          });
        }
      }
    }
  }
  return vs;
}

/** 32条边索引 (曼哈顿距离=1，对齐单位立方体) */
export function buildEdges(vertices) {
  const edges = [];
  const thresh = 1.0; // 半边长0.5*2=1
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

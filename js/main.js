// main.js — 主循环、场景初始化

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { viewDirection, projectionBasis } from "./vec4.js";
import { world } from "./blocks.js";
import { createPlayer, movePlayer } from "./player.js";
import { executeCommand } from "./commands.js";
import { createInput } from "./input.js";
import {
  getBlockVertices,
  buildEdges,
  updateTesseractMesh,
  updateWireframeLines,
} from "./renderer.js";

// ---- DOM ----
const canvas = document.getElementById("main-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0xffffff); // 白色背景
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

// 3D观察相机 (用于观察3D投影)
const camera3D = new THREE.PerspectiveCamera(
  55,
  innerWidth / innerHeight,
  0.1,
  100,
);
camera3D.position.set(0, 0, 9);
camera3D.lookAt(0, 0, 0);
const controls = new OrbitControls(camera3D, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1;
controls.maxDistance = 40;
controls.enabled = false; // 初始为4D模式，禁用OrbitControls

// 场景辅助：坐标轴 (浅色)
function addAxis(color, from, to) {
  const g = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...from),
    new THREE.Vector3(...to),
  ]);
  return new THREE.Line(
    g,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.4 }),
  );
}
scene.add(addAxis(0xff8888, [-5, 0, 0], [5, 0, 0])); // x 淡红
scene.add(addAxis(0x88ff88, [0, -5, 0], [0, 5, 0])); // y 淡绿
scene.add(addAxis(0x8888ff, [0, 0, -5], [0, 0, 5])); // z 淡蓝

// ---- 玩家 ----
const player = createPlayer();
const FOCAL = 2.5;

// ---- 方块渲染缓存 ----
// 存储每个方块对应的对象: { type, mesh?, line?, geo?, lineGeo?, positions? }
const blockRenderers = [];

// 初始化指令事件
window.addEventListener("command", (e) => {
  executeCommand(e.detail, player);
  // 根据世界变化更新渲染对象
  syncRenderers();
});

// 指令输入框DOM
const cmdInput = document.getElementById("cmd-input");
// 输入后关联到input模块
const input = createInput(canvas);
input.cmdInput = cmdInput;

// 变量用于HUD
const hudPosX = document.getElementById("pos-x");
const hudPosY = document.getElementById("pos-y");
const hudPosZ = document.getElementById("pos-z");
const hudPosW = document.getElementById("pos-w");
const hudAlpha = document.getElementById("angle-alpha");
const hudBeta = document.getElementById("angle-beta");
const hudGamma = document.getElementById("angle-gamma");
const modeText = document.getElementById("mode-text");

// ---- 渲染对象同步 ----
function syncRenderers() {
  // 移除多余的对象
  while (blockRenderers.length > world.blocks.size) {
    const obj = blockRenderers.pop();
    if (obj.mesh) {
      scene.remove(obj.mesh);
      obj.mesh.geometry.dispose();
    }
    if (obj.line) scene.remove(obj.line);
    if (obj.lineGeo) obj.lineGeo.dispose(); // 几何体可复用但简单处理
  }
  const blockList = world.getAllBlocks();
  for (let i = 0; i < blockList.length; i++) {
    const block = blockList[i];
    if (i < blockRenderers.length) {
      // 更新类型可能变化? 简单重建
      const old = blockRenderers[i];
      if (old.type !== block.type) {
        if (old.mesh) {
          scene.remove(old.mesh);
          old.mesh.geometry.dispose();
        }
        if (old.line) scene.remove(old.line);
        old.lineGeo?.dispose();
        blockRenderers[i] = createRendererForBlock(block);
      }
    } else {
      blockRenderers.push(createRendererForBlock(block));
    }
  }
}

function createRendererForBlock(block) {
  const vertices = getBlockVertices(block);
  const edges = buildEdges(vertices);
  const renderObj = { type: block.type, vertices, edges };

  if (block.type === "tesseract") {
    // 白色实心 mesh
    const geo = new THREE.BufferGeometry(); // 占位，每帧更新
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);

    // 黑色线框 (32条边)
    const linePositions = new Float32Array(edges.length * 2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(linePositions, 3),
    );
    const lineMat = new THREE.LineBasicMaterial({ color: 0x000000 });
    const line = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(line);

    renderObj.mesh = mesh;
    renderObj.line = line;
    renderObj.lineGeo = lineGeo;
    renderObj.positions = linePositions;
  } else {
    // wireframe
    const linePositions = new Float32Array(edges.length * 2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(linePositions, 3),
    );
    const lineMat = new THREE.LineBasicMaterial({ color: 0x0088ff });
    const line = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(line);
    renderObj.line = line;
    renderObj.lineGeo = lineGeo;
    renderObj.positions = linePositions;
  }
  return renderObj;
}

// ---- 主循环 ----
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.1) dt = 0.1;

  // 更新移动
  movePlayer(player, input, dt);

  // 处理4D视角旋转 (仅当4D模式且指令未激活)
  if (input.controlMode === "4d" && !input.cmdActive) {
    const sensitivity = 0.003;
    player.alpha += input.dMouseX * sensitivity;
    player.beta += input.dMouseY * sensitivity;
    // 裁剪beta范围 [-π/2, π/2]
    const halfPi = Math.PI / 2 - 0.001;
    player.beta = Math.max(-halfPi, Math.min(halfPi, player.beta));
    // gamma由滚轮控制
    player.gamma += input.dScroll * 0.5;
    player.gamma = Math.max(-halfPi, Math.min(halfPi, player.gamma));
    // 重置增量
    input.dMouseX = 0;
    input.dMouseY = 0;
    input.dScroll = 0;
  }

  // 切换OrbitControls
  controls.enabled = input.controlMode === "3d";

  // 更新HUD
  hudPosX.textContent = player.position.x.toFixed(2);
  hudPosY.textContent = player.position.y.toFixed(2);
  hudPosZ.textContent = player.position.z.toFixed(2);
  hudPosW.textContent = player.position.w.toFixed(2);
  hudAlpha.textContent = ((player.alpha * 180) / Math.PI).toFixed(1) + "°";
  hudBeta.textContent = ((player.beta * 180) / Math.PI).toFixed(1) + "°";
  hudGamma.textContent = ((player.gamma * 180) / Math.PI).toFixed(1) + "°";
  modeText.textContent = input.controlMode === "4d" ? "4D视角" : "3D视图";

  // 计算视线方向和基底
  const d = viewDirection(player.alpha, player.beta, player.gamma);
  const basis = projectionBasis(player.alpha, player.beta, player.gamma);

  // 更新每个方块的渲染
  for (const renderObj of blockRenderers) {
    const verts = renderObj.vertices;
    const edges = renderObj.edges;
    if (renderObj.type === "tesseract") {
      // 更新凸包mesh和黑色线框
      updateTesseractMesh(
        null,
        verts,
        player,
        d,
        basis,
        FOCAL,
        renderObj.mesh,
        renderObj.line,
        renderObj.lineGeo,
        renderObj.positions,
      );
      // 但注意 updateTesseractMesh 期望接收 block也能用，但我们不依赖block
      // 简单重新实现内联：
      updateSolidBlock(renderObj, player, d, basis);
    } else {
      updateWireframeLines(
        null,
        verts,
        player,
        d,
        basis,
        FOCAL,
        edges,
        renderObj.line,
        renderObj.lineGeo,
        renderObj.positions,
      );
    }
  }

  controls.update();
  renderer.render(scene, camera3D);
}

/** 更新实心方块（tesseract）的辅助 */
function updateSolidBlock(obj, cam, d, basis) {
  const vs = obj.vertices;
  const proj = [];
  let all = true;
  for (const v of vs) {
    const p = project(v, cam.position, d, basis, FOCAL);
    if (!p) {
      all = false;
      break;
    }
    proj.push(p);
  }
  obj.mesh.visible = all;
  obj.line.visible = all;
  if (!all) return;

  // 更新凸包
  const newGeo = new THREE.ConvexGeometry(proj);
  obj.mesh.geometry.dispose();
  obj.mesh.geometry = newGeo;

  // 更新黑色线框（32条边）
  const pos = obj.positions;
  let idx = 0;
  const edges = obj.edges;
  for (const [i, j] of edges) {
    const p1 = proj[i],
      p2 = proj[j];
    if (p1 && p2) {
      pos[idx] = p1.x;
      pos[idx + 1] = p1.y;
      pos[idx + 2] = p1.z;
      pos[idx + 3] = p2.x;
      pos[idx + 4] = p2.y;
      pos[idx + 5] = p2.z;
    } else {
      pos[idx] = pos[idx + 1] = pos[idx + 2] = 0;
      pos[idx + 3] = pos[idx + 4] = pos[idx + 5] = 0;
    }
    idx += 6;
  }
  obj.lineGeo.attributes.position.needsUpdate = true;
}

// 需要导入ConvexGeometry
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";

// 将project函数导入本地
import { project } from "./vec4.js";

// 响应式
window.addEventListener("resize", () => {
  camera3D.aspect = innerWidth / innerHeight;
  camera3D.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// 启动
animate(performance.now());

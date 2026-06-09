// ============================================================
// main.js — 四维空间可视化主程序
// ============================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import { viewDirection, buildOrthoBasis, project4Dto3D } from "./vec4.js";
import { createTesseract } from "./tesseract.js";
import { createPlayer, updatePlayer } from "./player.js";
import { createInput } from "./input.js";

// ==================== DOM 引用 ====================
const container = document.getElementById("canvas-container");
const canvas = document.getElementById("main-canvas");

// HUD 元素
const hudPosX = document.getElementById("hud-pos-x");
const hudPosY = document.getElementById("hud-pos-y");
const hudPosZ = document.getElementById("hud-pos-z");
const hudPosW = document.getElementById("hud-pos-w");
const hudAlpha = document.getElementById("hud-alpha");
const hudBeta = document.getElementById("hud-beta");
const hudGamma = document.getElementById("hud-gamma");

// ==================== Three.js 初始化 ====================
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x0a0a14);

const scene = new THREE.Scene();

// 3D 透视相机 — 观察投影后的 3D "视网膜图像"
const camera3D = new THREE.PerspectiveCamera(
  55, // FOV
  window.innerWidth / window.innerHeight, // Aspect
  0.1, // Near
  100, // Far
);
camera3D.position.set(0, 0, 9);
camera3D.lookAt(0, 0, 0);

// OrbitControls — 鼠标旋转/缩放 3D 视图
const controls = new OrbitControls(camera3D, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1;
controls.maxDistance = 40;
controls.update();

// ==================== 场景装点 ====================

// 3D 坐标轴参考线
function createAxis(color, from, to) {
  const geom = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(...from),
    new THREE.Vector3(...to),
  ]);
  return new THREE.Line(
    geom,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 }),
  );
}
scene.add(createAxis(0xff4444, [-5, 0, 0], [5, 0, 0])); // x 轴 (红)
scene.add(createAxis(0x44ff44, [0, -5, 0], [0, 5, 0])); // y 轴 (绿)
scene.add(createAxis(0x4488ff, [0, 0, -5], [0, 0, 5])); // z 轴 (蓝)

// 参考网格 (xz 平面)
const gridHelper = new THREE.GridHelper(10, 20, 0x333344, 0x1a1a28);
scene.add(gridHelper);

// 原点小球
const originSphere = new THREE.Mesh(
  new THREE.SphereGeometry(0.08, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xffffff }),
);
scene.add(originSphere);

// ==================== 超立方体线框 ====================
const tesseract = createTesseract(1.0);

// 预分配线段几何体缓冲区: 32 条边 × 2 端点 × 3 坐标 = 192 个浮点数
const MAX_EDGES = tesseract.edges.length; // 32
const positionsArray = new Float32Array(MAX_EDGES * 2 * 3);
const lineGeometry = new THREE.BufferGeometry();
lineGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(positionsArray, 3),
);
lineGeometry.setDrawRange(0, MAX_EDGES * 2);

// 线框材质 — 青色发光风格
const lineMaterial = new THREE.LineBasicMaterial({
  color: 0x00e5ff,
  transparent: true,
  opacity: 0.85,
  linewidth: 1, // 注意: WebGL 普遍只支持 linewidth=1
});

const tesseractLines = new THREE.LineSegments(lineGeometry, lineMaterial);
scene.add(tesseractLines);

// ==================== 应用状态 ====================
const player = createPlayer();
const input = createInput(canvas);

const FOCAL_LENGTH = 2.5; // 投影焦距

// ==================== 渲染循环 ====================
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  // 计算帧间隔 (秒)，上限防止大帧跳跃
  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.1) dt = 0.1; // 上限 ~10fps 对应的帧间隔

  // --- 1. 更新 4D 相机 ---
  updatePlayer(player, input, dt);

  // --- 2. 计算视线方向和投影基 ---
  const d = viewDirection(player.alpha, player.beta, player.gamma);
  const basis = buildOrthoBasis(d);

  // --- 3. 投影所有超立方体顶点 ---
  const projected = new Array(tesseract.vertices.length);
  for (let i = 0; i < tesseract.vertices.length; i++) {
    projected[i] = project4Dto3D(
      tesseract.vertices[i],
      player.position,
      d,
      basis,
      FOCAL_LENGTH,
    );
  }

  // --- 4. 更新线段几何体 ---
  for (let i = 0; i < tesseract.edges.length; i++) {
    const [a, b] = tesseract.edges[i];
    const pa = projected[a];
    const pb = projected[b];

    const offset = i * 6;
    if (pa !== null && pb !== null) {
      positionsArray[offset + 0] = pa.x;
      positionsArray[offset + 1] = pa.y;
      positionsArray[offset + 2] = pa.z;
      positionsArray[offset + 3] = pb.x;
      positionsArray[offset + 4] = pb.y;
      positionsArray[offset + 5] = pb.z;
    } else {
      // 退化线段: 两个端点重合在原点 → 不可见
      positionsArray[offset + 0] = 0;
      positionsArray[offset + 1] = 0;
      positionsArray[offset + 2] = 0;
      positionsArray[offset + 3] = 0;
      positionsArray[offset + 4] = 0;
      positionsArray[offset + 5] = 0;
    }
  }
  lineGeometry.attributes.position.needsUpdate = true;

  // --- 5. 更新 HUD ---
  updateHUD(player);

  // --- 6. 渲染 ---
  controls.update();
  renderer.render(scene, camera3D);
}

// ==================== HUD 更新 ====================
function updateHUD(p) {
  hudPosX.textContent = p.position.x.toFixed(2);
  hudPosY.textContent = p.position.y.toFixed(2);
  hudPosZ.textContent = p.position.z.toFixed(2);
  hudPosW.textContent = p.position.w.toFixed(2);
  hudAlpha.textContent = radToDegStr(p.alpha);
  hudBeta.textContent = radToDegStr(p.beta);
  hudGamma.textContent = radToDegStr(p.gamma);
}

function radToDegStr(rad) {
  return ((rad * 180) / Math.PI).toFixed(1) + "°";
}

// ==================== 响应式处理 ====================
window.addEventListener("resize", () => {
  camera3D.aspect = window.innerWidth / window.innerHeight;
  camera3D.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ==================== 启动 ====================
requestAnimationFrame(animate);

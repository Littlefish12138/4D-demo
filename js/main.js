// main.js — 主循环、场景初始化、HUD更新
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { viewDirection, projectionBasis, project } from "./vec4.js";
import { world } from "./blocks.js";
import { createPlayer, movePlayer } from "./player.js";
import { executeCommand } from "./commands.js";
import { createInput } from "./input.js";
import {
  getBlockVertices,
  buildEdges,
  updateWireframeLines,
} from "./renderer.js";

// ---- DOM ----
const canvas = document.getElementById("main-canvas");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0xffffff);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);

// 3D 观察相机 — Z 轴向上
const camera3D = new THREE.PerspectiveCamera(
  55,
  innerWidth / innerHeight,
  0.1,
  100,
);
camera3D.up.set(0, 0, 1); // Z 轴向上
camera3D.position.set(5, -8, 4); // 初始位置
camera3D.lookAt(0, 0, 0);

const controls = new OrbitControls(camera3D, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 1;
controls.maxDistance = 40;
controls.enabled = false; // 默认禁用，4D 模式

// 场景辅助坐标轴（Z 向上，Y 向前，X 向右）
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
// X 轴：红色，左右
scene.add(addAxis(0xff8888, [-5, 0, 0], [5, 0, 0]));
// Y 轴：绿色，前后
scene.add(addAxis(0x88ff88, [0, -5, 0], [0, 5, 0]));
// Z 轴：蓝色，上下
scene.add(addAxis(0x8888ff, [0, 0, -5], [0, 0, 5]));

// ---- 轴标签 Sprite ----
function makeLabelSprite(text, color) {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.font = "bold 48px Arial";
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.5, 0.5, 1);
  return sprite;
}

const labelX = makeLabelSprite("X", "#ff8888");
labelX.position.set(5.2, 0, 0);
scene.add(labelX);

const labelY = makeLabelSprite("Y", "#88ff88");
labelY.position.set(0, 5.2, 0);
scene.add(labelY);

const labelZ = makeLabelSprite("Z", "#8888ff");
labelZ.position.set(0, 0, 5.2);
scene.add(labelZ);

// ---- 玩家 ----
const player = createPlayer();
const FOCAL = 2.5;

// ---- 指令输入 ----
const cmdInput = document.getElementById("cmd-input");
const input = createInput(canvas);
input.cmdInput = cmdInput;

window.addEventListener("command", (e) => {
  executeCommand(e.detail, player);
  syncRenderers();
});

// ---- HUD 元素 ----
const hudPosX = document.getElementById("pos-x");
const hudPosY = document.getElementById("pos-y");
const hudPosZ = document.getElementById("pos-z");
const hudPosW = document.getElementById("pos-w");
const hudAlpha = document.getElementById("angle-alpha");
const hudBeta = document.getElementById("angle-beta");
const hudGamma = document.getElementById("angle-gamma");
const modeText = document.getElementById("mode-text");

// ---- 方块渲染缓存 ----
const blockRenderers = [];

function syncRenderers() {
  while (blockRenderers.length > world.blocks.size) {
    const obj = blockRenderers.pop();
    if (obj.mesh) {
      scene.remove(obj.mesh);
      obj.mesh.geometry.dispose();
    }
    if (obj.line) scene.remove(obj.line);
    obj.lineGeo?.dispose();
  }
  const blockList = world.getAllBlocks();
  for (let i = 0; i < blockList.length; i++) {
    const block = blockList[i];
    if (i < blockRenderers.length) {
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
  const obj = { type: block.type, vertices, edges };

  if (block.type === "tesseract") {
    const mesh = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0x444444, side: THREE.DoubleSide }),
    );
    scene.add(mesh);
    const pos = new Float32Array(edges.length * 2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const line = new THREE.LineSegments(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0x000000, linewidth: 2 }),
    );
    scene.add(line);
    obj.mesh = mesh;
    obj.line = line;
    obj.lineGeo = lineGeo;
    obj.positions = pos;
  } else {
    const pos = new Float32Array(edges.length * 2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const line = new THREE.LineSegments(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0x0088ff, linewidth: 2 }),
    );
    scene.add(line);
    obj.line = line;
    obj.lineGeo = lineGeo;
    obj.positions = pos;
  }
  return obj;
}

function updateTesseractMeshInternal(obj, cam, d, basis) {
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

  const newGeo = new ConvexGeometry(proj);
  obj.mesh.geometry.dispose();
  obj.mesh.geometry = newGeo;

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

// ---- 主循环 ----
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);

  let dt = (now - lastTime) / 1000;
  lastTime = now;
  if (dt > 0.1) dt = 0.1;

  if (input.cmdActive || input.controlMode === "3d") {
    canvas.style.cursor = "";
  } else {
    canvas.style.cursor = "none";
  }

  if (!input.cmdActive) {
    movePlayer(player, input, dt);
  }

  if (input.controlMode === "4d" && !input.cmdActive) {
    const sens = 0.003;
    player.alpha += input.dMouseX * sens;
    player.beta += input.dMouseY * sens;
    const halfPi = Math.PI / 2 - 0.001;
    player.beta = Math.max(-halfPi, Math.min(halfPi, player.beta));
    player.gamma += input.dScroll * 0.5;
    player.gamma = Math.max(-halfPi, Math.min(halfPi, player.gamma));
    input.dMouseX = 0;
    input.dMouseY = 0;
    input.dScroll = 0;
  }

  controls.enabled = input.controlMode === "3d";

  hudPosX.textContent = player.position.x.toFixed(2);
  hudPosY.textContent = player.position.y.toFixed(2);
  hudPosZ.textContent = player.position.z.toFixed(2);
  hudPosW.textContent = player.position.w.toFixed(2);
  hudAlpha.textContent = ((player.alpha * 180) / Math.PI).toFixed(1) + "°";
  hudBeta.textContent = ((player.beta * 180) / Math.PI).toFixed(1) + "°";
  hudGamma.textContent = ((player.gamma * 180) / Math.PI).toFixed(1) + "°";
  modeText.textContent = input.controlMode === "4d" ? "4D视角" : "3D视图";

  const d = viewDirection(player.alpha, player.beta, player.gamma);
  const basis = projectionBasis(player.alpha, player.beta, player.gamma);

  for (const obj of blockRenderers) {
    if (obj.type === "tesseract") {
      updateTesseractMeshInternal(obj, player, d, basis);
    } else {
      updateWireframeLines(
        null,
        obj.vertices,
        player,
        d,
        basis,
        FOCAL,
        obj.edges,
        obj.line,
        obj.lineGeo,
        obj.positions,
      );
    }
  }

  controls.update();
  renderer.render(scene, camera3D);
}

// 窗口大小调整
window.addEventListener("resize", () => {
  camera3D.aspect = innerWidth / innerHeight;
  camera3D.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---- 重置视角按钮功能 ----
document.getElementById("reset-view-btn").addEventListener("click", () => {
  // 恢复到初始相机位置和目标
  camera3D.position.set(5, -8, 4);
  controls.target.set(0, 0, 0);
  controls.update();
});

// 初始线框
world.setBlock(2, 0, 0, 0, "wireframe");
syncRenderers();

// 启动
animate(performance.now());

// ---- 绑定方式切换监听 ----
const bindingRadios = document.querySelectorAll('input[name="bindingMode"]');
bindingRadios.forEach((radio) => {
  radio.addEventListener("change", (e) => {
    player.bindingMode = parseInt(e.target.value, 10);
  });
});

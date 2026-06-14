// player.js — 4D相机状态、移动与碰撞

import { vec4, add, scale, normalize } from "./vec4.js";
import { world } from "./blocks.js";

/** 碰撞箱半边长 */
const COLLISION_HALF = 0.4;

/** 创建初始相机 */
export function createPlayer() {
  return {
    position: vec4(0, 0, 0, 0),
    alpha: 0,
    beta: 0,
    gamma: 0,
  };
}

/**
 * 移动相机
 * @param {object} player - 相机对象 (直接修改)
 * @param {object} input  - 输入状态
 * @param {number} dt     - 帧间隔(秒)
 */
export function movePlayer(player, input, dt) {
  if (input.cmdActive) return; // ← 添加这一行

  const speedForward = 4.0; // W/S方向速度
  const speedSide = 3.0; // 其他方向速度

  const ca = Math.cos(player.alpha);
  const sa = Math.sin(player.alpha);
  const cb = Math.cos(player.beta);
  const sb = Math.sin(player.beta);

  // 方向向量
  const forward = vec4(cb * ca, cb * sa, sb, 0); // W/S方向
  const right = vec4(-sa, ca, 0, 0); // A/D方向
  const up = vec4(0, 0, 1, 0); // Q/E方向
  const wDir = vec4(0, 0, 0, 1); // Space/Shift方向

  // 计算移动增量
  let delta = vec4(0, 0, 0, 0);
  if (input.keys["KeyW"]) delta = add(delta, scale(forward, speedForward * dt));
  if (input.keys["KeyS"])
    delta = add(delta, scale(forward, -speedForward * dt));
  if (input.keys["KeyA"]) delta = add(delta, scale(right, speedSide * dt));
  if (input.keys["KeyD"]) delta = add(delta, scale(right, -speedSide * dt));
  if (input.keys["KeyQ"]) delta = add(delta, scale(up, speedSide * dt));
  if (input.keys["KeyE"]) delta = add(delta, scale(up, -speedSide * dt));
  if (input.keys["Space"]) delta = add(delta, scale(wDir, speedSide * dt));
  if (input.keys["ShiftLeft"] || input.keys["ShiftRight"])
    delta = add(delta, scale(wDir, -speedSide * dt));

  // 碰撞检测
  const newPos = add(player.position, delta);
  const solidBlocks = world.getSolidBlocks();
  if (!checkCollision(newPos, solidBlocks)) {
    player.position = newPos;
  }
  // 若碰撞，位置不变（简单阻止）
}

/**
 * 碰撞检测：相机碰撞箱与实心方块的4D AABB相交
 */
function checkCollision(pos, solidBlocks) {
  const min = [
    pos.x - COLLISION_HALF,
    pos.y - COLLISION_HALF,
    pos.z - COLLISION_HALF,
    pos.w - COLLISION_HALF,
  ];
  const max = [
    pos.x + COLLISION_HALF,
    pos.y + COLLISION_HALF,
    pos.z + COLLISION_HALF,
    pos.w + COLLISION_HALF,
  ];

  for (const block of solidBlocks) {
    // 方块范围：x±0.5, y±0.5, z±0.5, w..w+1
    const bMin = [block.x - 0.5, block.y - 0.5, block.z - 0.5, block.w];
    const bMax = [block.x + 0.5, block.y + 0.5, block.z + 0.5, block.w + 1];

    if (
      intervalsOverlap(min[0], max[0], bMin[0], bMax[0]) &&
      intervalsOverlap(min[1], max[1], bMin[1], bMax[1]) &&
      intervalsOverlap(min[2], max[2], bMin[2], bMax[2]) &&
      intervalsOverlap(min[3], max[3], bMin[3], bMax[3])
    ) {
      return true; // 相交
    }
  }
  return false;
}

function intervalsOverlap(aMin, aMax, bMin, bMax) {
  return aMax > bMin && bMax > aMin;
}

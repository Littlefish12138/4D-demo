// player.js — 4D相机状态、移动与碰撞

import { vec4, add, scale, normalize } from "./vec4.js";
import { world } from "./blocks.js";

// player.js — 玩家状态与移动
import { Vector4 } from "three";

/** 碰撞箱半边长 */
const COLLISION_HALF = 0.4;

/** 创建初始相机 */
export function createPlayer() {
  return {
    position: new Vector4(0, 0, 0, 0),
    alpha: 0, // 水平旋转角
    beta: 0, // 俯仰角
    gamma: 0, // 第四维旋转角
    speed: 4.0,
    bindingMode: 1, // 新增：移动绑定方式（1,2,3）
  };
}

/**
 * 根据当前绑定方式计算四个方向向量
 * @param {object} player - 玩家对象
 * @returns {{ forward: Vector4, right: Vector4, up: Vector4, wAxis: Vector4 }}
 */
function getMovementVectors(player) {
  const { alpha, beta, bindingMode } = player;
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const cosB = Math.cos(beta);
  const sinB = Math.sin(beta);

  let forward, right, up, wAxis;

  switch (bindingMode) {
    case 1: {
      // 方式1: 视线在 xyz 超平面投影构成移动基
      forward = new Vector4(cosB * cosA, cosB * sinA, sinB, 0);
      right = new Vector4(-sinA, cosA, 0, 0);
      up = new Vector4(-sinB * cosA, -sinB * sinA, cosB, 0);
      wAxis = new Vector4(0, 0, 0, 1);
      break;
    }
    case 2: {
      // 方式2: 仅水平方向旋转，忽略仰角
      forward = new Vector4(cosA, sinA, 0, 0);
      right = new Vector4(-sinA, cosA, 0, 0);
      up = new Vector4(0, 0, 1, 0);
      wAxis = new Vector4(0, 0, 0, 1);
      break;
    }
    case 3: {
      // 方式3: 完全固定的世界轴
      forward = new Vector4(1, 0, 0, 0);
      right = new Vector4(0, 1, 0, 0);
      up = new Vector4(0, 0, 1, 0);
      wAxis = new Vector4(0, 0, 0, 1);
      break;
    }
    default: {
      // 默认同方式1
      forward = new Vector4(cosB * cosA, cosB * sinA, sinB, 0);
      right = new Vector4(-sinA, cosA, 0, 0);
      up = new Vector4(-sinB * cosA, -sinB * sinA, cosB, 0);
      wAxis = new Vector4(0, 0, 0, 1);
    }
  }

  return { forward, right, up, wAxis };
}

export function movePlayer(player, input, dt) {
  const spd = player.speed * dt;
  const { forward, right, up, wAxis } = getMovementVectors(player);

  // 归一化（避免斜向移动加速）
  const norm = (v) => v.normalize();
  norm(forward);
  norm(right);
  norm(up);
  norm(wAxis);

  const pos = player.position;

  if (input.keys["KeyW"]) pos.add(forward.clone().multiplyScalar(spd));
  if (input.keys["KeyS"]) pos.add(forward.clone().multiplyScalar(-spd));
  if (input.keys["KeyA"]) pos.add(right.clone().multiplyScalar(spd));
  if (input.keys["KeyD"]) pos.add(right.clone().multiplyScalar(-spd));
  if (input.keys["KeyQ"]) pos.add(up.clone().multiplyScalar(spd));
  if (input.keys["KeyE"]) pos.add(up.clone().multiplyScalar(-spd));
  if (input.keys["Space"]) pos.add(wAxis.clone().multiplyScalar(spd));
  if (input.keys["ShiftLeft"] || input.keys["ShiftRight"]) {
    pos.add(wAxis.clone().multiplyScalar(-spd));
  }
}

// ============================================================
// player.js — 4D 相机状态
// ============================================================

/**
 * 创建 4D 相机初始状态
 *
 * 初始位置: (0, 0, 0, -4) — 在 w 轴负方向，距离原点 4 单位
 * 初始角度: α=0.4, β=0.3, γ=0.5 — 非退化的斜视角
 *
 * @returns {object} 相机状态
 */
export function createPlayer() {
  return {
    position: { x: 0, y: 0, z: 0, w: -4 },
    alpha: 0.4, // 弧度
    beta: 0.3, // 弧度
    gamma: 0.5, // 弧度
  };
}

/**
 * 根据输入更新相机状态
 *
 * @param {object} player   - 相机状态 (原地修改)
 * @param {object} input    - 输入状态 (来自 input.js)
 * @param {number} dt       - 帧间隔 (秒)
 */
export function updatePlayer(player, input, dt) {
  const moveSpeed = 2.5; // 移动速度: 单位/秒
  const angleSpeed = 1.2; // 转角速度: 弧度/秒

  // --- 4D 移动 (沿全局基向量) ---
  const dist = moveSpeed * dt;

  if (input.keys["KeyW"]) player.position.x += dist;
  if (input.keys["KeyS"]) player.position.x -= dist;
  if (input.keys["KeyA"]) player.position.y += dist;
  if (input.keys["KeyD"]) player.position.y -= dist;
  if (input.keys["KeyZ"]) player.position.z += dist;
  if (input.keys["KeyX"]) player.position.z -= dist;
  if (input.keys["KeyQ"]) player.position.w += dist;
  if (input.keys["KeyE"]) player.position.w -= dist;

  // --- 视线角度调整 ---
  const dAngle = angleSpeed * dt;

  if (input.keys["KeyI"]) player.alpha += dAngle;
  if (input.keys["KeyK"]) player.alpha -= dAngle;
  if (input.keys["KeyL"]) player.beta += dAngle;
  if (input.keys["KeyJ"]) player.beta -= dAngle;
  if (input.keys["KeyO"]) player.gamma += dAngle;
  if (input.keys["KeyU"]) player.gamma -= dAngle;

  // 裁剪 gamma 以避免 gimbal lock 附近的不稳定
  const GAMMA_MAX = Math.PI / 2 - 0.02;
  player.gamma = clamp(player.gamma, -GAMMA_MAX, GAMMA_MAX);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

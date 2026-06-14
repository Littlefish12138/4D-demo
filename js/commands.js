// commands.js — 指令处理

import { world } from "./blocks.js";
import { Vector4 } from "three";

/**
 * 尝试执行指令字符串，返回是否成功（可显示错误）
 * @param {string} cmdStr - 不含开头的'/'
 * @param {object} player - 相机对象 (引用，用于teleport)
 * @returns {boolean} 是否成功执行
 */
export function executeCommand(cmdStr, player) {
  const parts = cmdStr.trim().split(/\s+/);
  if (parts.length === 0) return false;
  const command = parts[0].toLowerCase();

  if (command === "setblock") {
    // /setblock x y z w blockname
    if (parts.length !== 6) return false;
    const [_, sx, sy, sz, sw, type] = parts;
    const x = parseFloat(sx),
      y = parseFloat(sy),
      z = parseFloat(sz),
      w = parseFloat(sw);
    // 检查是否为整数（且不能有小数部分）
    if (![sx, sy, sz, sw].every((s) => /^-?\d+$/.test(s))) return false;

    // 允许 air 类型
    if (type === "air") {
      return world.removeBlock(x, y, z, w);
    } else if (type === "tesseract" || type === "wireframe") {
      return world.setBlock(x, y, z, w, type);
    } else {
      return false;
    }
  } else if (command === "teleport") {
    // /teleport x y z w [α β γ]
    if (parts.length < 5) return false;
    const [_, sx, sy, sz, sw, ...rest] = parts;
    const x = parseFloat(sx),
      y = parseFloat(sy),
      z = parseFloat(sz),
      w = parseFloat(sw);
    if (isNaN(x) || isNaN(y) || isNaN(z) || isNaN(w)) return false;
    player.position.set(x, y, z, w);
    if (rest.length >= 3) {
      const [aStr, bStr, gStr] = rest;
      const alpha = (parseFloat(aStr) * Math.PI) / 180;
      const beta = (parseFloat(bStr) * Math.PI) / 180;
      const gamma = (parseFloat(gStr) * Math.PI) / 180;
      if (!isNaN(alpha) && !isNaN(beta) && !isNaN(gamma)) {
        player.alpha = alpha;
        player.beta = beta;
        player.gamma = gamma;
      }
    }
    return true;
  } else if (command === "list") {
    // /list : 列出所有已放置的方块
    const blocks = world.getAllBlocks();
    if (blocks.length === 0) {
      alert("当前没有方块。");
    } else {
      const lines = blocks.map(
        (b) => `(${b.x}, ${b.y}, ${b.z}, ${b.w}) ${b.type}`,
      );
      alert("当前方块列表：\n" + lines.join("\n"));
    }
    return true;
  }
  return false;
}

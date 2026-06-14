// blocks.js — 方块数据管理

/**
 * 方块类型：'tesseract' (实心白色) 或 'wireframe' (蓝色线框)
 */
class BlockWorld {
  constructor() {
    // Map: key="x,y,z,w" -> { type: 'tesseract'|'wireframe' }
    this.blocks = new Map();
  }

  /**
   * 放置方块
   * @param {number} x - 整数
   * @param {number} y - 整数
   * @param {number} z - 整数
   * @param {number} w - 整数
   * @param {string} type - 'tesseract' | 'wireframe'
   */
  setBlock(x, y, z, w, type) {
    // 要求整数（这里仅存整数值）
    if (![x, y, z, w].every(Number.isInteger)) return false;
    const key = `${x},${y},${z},${w}`;
    this.blocks.set(key, { x, y, z, w, type });
    return true;
  }

  /**
   * 移除方块（用于 /setblock air）
   * @param {number} x - 整数
   * @param {number} y - 整数
   * @param {number} z - 整数
   * @param {number} w - 整数
   * @returns {boolean} 是否真正删除了一个方块
   */
  removeBlock(x, y, z, w) {
    if (![x, y, z, w].every(Number.isInteger)) return false;
    const key = `${x},${y},${z},${w}`;
    return this.blocks.delete(key);
  }

  /** 获取所有实心方块（用于碰撞检测） */
  getSolidBlocks() {
    const solids = [];
    for (const block of this.blocks.values()) {
      if (block.type === "tesseract") solids.push(block);
    }
    return solids;
  }

  /** 获取所有方块（用于渲染） */
  getAllBlocks() {
    return Array.from(this.blocks.values());
  }

  /** 清空 */
  clear() {
    this.blocks.clear();
  }
}

export const world = new BlockWorld();

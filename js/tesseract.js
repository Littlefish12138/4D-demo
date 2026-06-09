// ============================================================
// tesseract.js — 超立方体 (Tesseract) 几何数据
// ============================================================

/**
 * 生成超立方体 [-size, size]⁴ 的顶点和边
 *
 * 超立方体在 4D 中有:
 *   - 16 个顶点 (每个坐标独立取 ±size)
 *   - 32 条边   (两顶点恰好在 1 个坐标上不同则相连)
 *   - 24 个面   (正方形, 此处不显式生成)
 *   - 8 个胞    (立方体胞, 此处不显式生成)
 *
 * @param {number} size - 半边长
 * @returns {{vertices: object[], edges: [number,number][]}}
 */
export function createTesseract(size = 1.0) {
  // --- 16 个顶点: 所有 (±size, ±size, ±size, ±size) 组合 ---
  const vertices = [];
  for (let xSign = -1; xSign <= 1; xSign += 2) {
    for (let ySign = -1; ySign <= 1; ySign += 2) {
      for (let zSign = -1; zSign <= 1; zSign += 2) {
        for (let wSign = -1; wSign <= 1; wSign += 2) {
          vertices.push({
            x: xSign * size,
            y: ySign * size,
            z: zSign * size,
            w: wSign * size,
          });
        }
      }
    }
  }

  // --- 32 条边: 曼哈顿距离恰好为 2*size (恰在一个坐标上不同) ---
  const edges = [];
  const threshold = 2.0 * size;
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const manhattanDist =
        Math.abs(vertices[i].x - vertices[j].x) +
        Math.abs(vertices[i].y - vertices[j].y) +
        Math.abs(vertices[i].z - vertices[j].z) +
        Math.abs(vertices[i].w - vertices[j].w);
      if (Math.abs(manhattanDist - threshold) < 1e-9) {
        edges.push([i, j]);
      }
    }
  }

  return { vertices, edges };
}

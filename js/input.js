// ============================================================
// input.js — 键盘输入追踪
// ============================================================

/**
 * 创建输入状态对象并绑定事件监听
 *
 * @param {HTMLCanvasElement} canvas - 用于监听指针锁定等 (备用)
 * @returns {object} 输入状态
 */
export function createInput(canvas) {
  const state = {
    keys: {}, // 当前按下的键: { 'KeyW': true, ... }
    mouseButtons: {}, // 鼠标按钮状态
    mouseX: 0,
    mouseY: 0,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
  };

  // --- 键盘事件 ---
  window.addEventListener("keydown", (e) => {
    state.keys[e.code] = true;
    // 防止浏览器默认行为 (如 Ctrl+W 关闭标签页、空格滚动等)
    if (
      [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "KeyQ",
        "KeyE",
        "KeyZ",
        "KeyX",
        "KeyI",
        "KeyK",
        "KeyJ",
        "KeyL",
        "KeyU",
        "KeyO",
        "Space",
      ].includes(e.code)
    ) {
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  // 窗口失去焦点时清除所有按键状态 (防止按键"卡住")
  window.addEventListener("blur", () => {
    state.keys = {};
    state.mouseButtons = {};
  });

  // --- 鼠标事件 (用于 HUD 显示，3D 旋转由 OrbitControls 处理) ---
  window.addEventListener("mousemove", (e) => {
    state.mouseDeltaX = e.movementX || 0;
    state.mouseDeltaY = e.movementY || 0;
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
  });

  window.addEventListener("mousedown", (e) => {
    state.mouseButtons[e.button] = true;
  });

  window.addEventListener("mouseup", (e) => {
    state.mouseButtons[e.button] = false;
  });

  return state;
}

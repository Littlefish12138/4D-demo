// input.js — 键盘/鼠标输入，Alt切换模式

export function createInput(canvas) {
  const state = {
    keys: {},
    // 鼠标增量（用于4D视角旋转，需指针锁定）
    dMouseX: 0,
    dMouseY: 0,
    dScroll: 0,
    // 模式
    controlMode: "4d", // '4d' | '3d'
    // 指令相关
    cmdActive: false,
    cmdInput: null, // DOM元素引用，稍后设置
  };

  // 键盘
  window.addEventListener("keydown", (e) => {
    // 指令模式下特殊处理
    if (state.cmdActive) {
      if (e.code === "Escape") {
        closeCommand(state);
        e.preventDefault();
        return;
      }
      if (e.code === "Enter") {
        submitCommand(state);
        e.preventDefault();
        return;
      }
      // 其他键正常输入，不阻止默认
      state.keys[e.code] = true;
      return;
    }

    // 普通模式
    state.keys[e.code] = true;

    // Alt 切换
    if (e.code === "AltLeft" || e.code === "AltRight") {
      e.preventDefault();
      state.controlMode = state.controlMode === "4d" ? "3d" : "4d";
      // 切换时重置增量
      state.dMouseX = 0;
      state.dMouseY = 0;
      state.dScroll = 0;
    }

    // 打开指令
    if (e.code === "Slash" && !state.cmdActive) {
      e.preventDefault();
      openCommand(state, canvas);
    }

    // 防止浏览器快捷键
    const preventKeys = [
      "KeyW",
      "KeyS",
      "KeyA",
      "KeyD",
      "KeyQ",
      "KeyE",
      "Space",
      "ShiftLeft",
      "ShiftRight",
    ];
    if (preventKeys.includes(e.code)) e.preventDefault();
  });

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  window.addEventListener("blur", () => {
    state.keys = {};
  });

  // 鼠标移动（指针锁定后才有movementX/Y）
  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === canvas) {
      state.dMouseX += e.movementX;
      state.dMouseY += e.movementY;
    }
  });

  // 滚轮
  window.addEventListener(
    "wheel",
    (e) => {
      if (state.controlMode === "4d") {
        state.dScroll += e.deltaY * 0.01; // 累积
        e.preventDefault();
      }
      // 3D模式下让OrbitControls处理，不阻止
    },
    { passive: false },
  );

  // 点击画布请求锁定（用于4D模式鼠标控制）
  canvas.addEventListener("click", () => {
    if (state.controlMode === "4d") {
      canvas.requestPointerLock();
    }
  });

  // 失去锁定时不做特别处理

  return state;
}

function openCommand(state, canvas) {
  state.cmdActive = true;
  const input = state.cmdInput;
  if (!input) return;
  document.getElementById("cmd-container").style.display = "flex";
  input.value = "";
  input.focus();
  document.exitPointerLock(); // 退出锁定以便输入
}

function closeCommand(state) {
  state.cmdActive = false;
  document.getElementById("cmd-container").style.display = "none";
  // 重新锁定（如果处于4D模式）
  if (state.controlMode === "4d") {
    const canvas = document.getElementById("main-canvas");
    canvas.requestPointerLock();
  }
}

function submitCommand(state) {
  const input = state.cmdInput;
  if (!input) return;
  const cmd = input.value.trim();
  if (cmd.length > 0) {
    // 通过自定义事件或全局函数执行命令，这里用window.dispatchEvent
    window.dispatchEvent(new CustomEvent("command", { detail: cmd }));
  }
  closeCommand(state);
}

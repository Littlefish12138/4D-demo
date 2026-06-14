// input.js — 键盘/鼠标输入，Alt 切换模式
// 修复：切换模式时同步指针锁定和光标样式

export function createInput(canvas) {
  const state = {
    keys: {},
    dMouseX: 0,
    dMouseY: 0,
    dScroll: 0,
    controlMode: "4d", // '4d' | '3d'
    cmdActive: false,
    cmdInput: null,
  };

  // --- 键盘事件 ---
  window.addEventListener("keydown", (e) => {
    // 指令模式下特殊处理
    if (state.cmdActive) {
      if (e.code === "Escape") {
        closeCommand(state, canvas);
        e.preventDefault();
        return;
      }
      if (e.code === "Enter") {
        submitCommand(state);
        e.preventDefault();
        return;
      }
      // 指令模式下不记录任何按键
      // state.keys[e.code] = true;
      return;
    }

    // 普通模式
    state.keys[e.code] = true;

    // Alt 键切换控制模式
    if (e.code === "AltLeft" || e.code === "AltRight") {
      e.preventDefault();
      state.controlMode = state.controlMode === "4d" ? "3d" : "4d";
      // 重置增量
      state.dMouseX = 0;
      state.dMouseY = 0;
      state.dScroll = 0;

      // 3D 模式：退出锁定，显示光标
      if (state.controlMode === "3d") {
        document.exitPointerLock();
        canvas.style.cursor = "";
      }
      // 4D 模式：请求锁定，隐藏光标（除非指令框开启）
      else {
        if (!state.cmdActive) {
          canvas.requestPointerLock();
        }
        canvas.style.cursor = "none";
      }
    }

    // 打开指令输入框
    if (e.code === "Slash" && !state.cmdActive) {
      e.preventDefault();
      openCommand(state, canvas);
      return;
    }

    // 阻止常见快捷键的默认行为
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
    if (preventKeys.includes(e.code)) {
      e.preventDefault();
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  // 窗口失去焦点时清除所有按键
  window.addEventListener("blur", () => {
    state.keys = {};
  });

  // --- 鼠标移动（需要指针锁定才产生移动增量）---
  document.addEventListener("mousemove", (e) => {
    if (document.pointerLockElement === canvas) {
      state.dMouseX += e.movementX;
      state.dMouseY += e.movementY;
    }
  });

  // --- 滚轮事件（采用低灵敏度：0.0003）---
  window.addEventListener(
    "wheel",
    (e) => {
      // 4D 模式下滚轮控制 gamma
      if (state.controlMode === "4d" && !state.cmdActive) {
        e.preventDefault();
        state.dScroll += e.deltaY * 0.0003;
      }
      // 3D 模式下滚轮交给 OrbitControls，不阻止
    },
    { passive: false },
  );

  // --- 画布点击：请求指针锁定（仅4D模式）---
  canvas.addEventListener("click", () => {
    if (state.controlMode === "4d" && !state.cmdActive) {
      canvas.requestPointerLock();
    }
  });

  return state;
}

// --- 指令框辅助函数 ---
function openCommand(state, canvas) {
  state.cmdActive = true;
  state.keys = {}; //清空可能的移动状态
  document.getElementById("cmd-container").style.display = "flex";
  const input = state.cmdInput;
  if (input) {
    input.value = "";
    input.focus();
  }
  // 退出锁定并显示光标以便输入
  document.exitPointerLock();
  canvas.style.cursor = "";
}

function closeCommand(state, canvas) {
  state.cmdActive = false;
  document.getElementById("cmd-container").style.display = "none";
  // 根据当前模式恢复光标状态
  if (state.controlMode === "4d") {
    canvas.requestPointerLock();
    canvas.style.cursor = "none";
  } else {
    // 3D 模式不需要锁定，但需确保光标可见（可能已被其他操作隐藏）
    canvas.style.cursor = "";
  }
}

function submitCommand(state) {
  const input = state.cmdInput;
  if (!input) return;
  const cmd = input.value.trim();
  if (cmd.length > 0) {
    window.dispatchEvent(new CustomEvent("command", { detail: cmd }));
  }
  // 提交后关闭指令框
  closeCommand(state, document.getElementById("main-canvas"));
}

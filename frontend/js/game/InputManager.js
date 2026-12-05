// ============================================================
// G0015 - KEY CHAIN | Keyboard + Mobile Touch Input Manager
// ============================================================

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.touchVector = { x: 0, y: 0 };
    this.touchSprint = false;
    this.onPauseCallback = null;

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "Space"
      ) {
        if (document.activeElement?.tagName !== "INPUT") {
          e.preventDefault();
        }
      }
      if (code === "Escape" || code === "KeyP") {
        if (this.onPauseCallback) this.onPauseCallback();
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.touchVector.x = 0;
      this.touchVector.y = 0;
      this.touchSprint = false;
    };

    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  setTouchVector(x, y) {
    this.touchVector.x = x;
    this.touchVector.y = y;
  }

  setTouchSprint(active) {
    this.touchSprint = Boolean(active);
  }

  onPause(cb) {
    this.onPauseCallback = cb;
  }

  getMovement() {
    let x = 0;
    let y = 0;

    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) y -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) y += 1;

    if (Math.abs(this.touchVector.x) > 0.05 || Math.abs(this.touchVector.y) > 0.05) {
      x = this.touchVector.x;
      y = this.touchVector.y;
    }

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }

    const sprinting =
      this.keys.has("ShiftLeft") ||
      this.keys.has("ShiftRight") ||
      this.touchSprint;

    return { x, y, sprinting };
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    window.removeEventListener("keyup", this._onKeyUp);
    window.removeEventListener("blur", this._onBlur);
  }
}

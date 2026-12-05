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

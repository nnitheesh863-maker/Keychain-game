// ============================================================
// G0015 - KEY CHAIN | Mobile Virtual Joystick & Sprint Button
// ============================================================

export class MobileControls {
  constructor(zoneEl, knobEl, sprintBtnEl, inputManager) {
    this.zoneEl = zoneEl;
    this.knobEl = knobEl;
    this.sprintBtnEl = sprintBtnEl;
    this.input = inputManager;
    this.activePointerId = null;
    this.maxDist = 34;

    this._bind();
  }

  _bind() {
    if (!this.zoneEl || !this.knobEl) return;

    const updateStick = (clientX, clientY) => {
      const rect = this.zoneEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > this.maxDist) {
        dx = (dx / dist) * this.maxDist;
        dy = (dy / dist) * this.maxDist;
      }
      this.knobEl.style.transform = `translate(${dx}px, ${dy}px)`;
      this.input.setTouchVector(dx / this.maxDist, dy / this.maxDist);
    };

    const resetStick = () => {
      this.activePointerId = null;
      this.knobEl.style.transform = "translate(0px, 0px)";
      this.input.setTouchVector(0, 0);
    };

    this.zoneEl.addEventListener("pointerdown", (e) => {
      if (this.activePointerId !== null) return;
      this.activePointerId = e.pointerId;
      this.zoneEl.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });

    this.zoneEl.addEventListener("pointermove", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      updateStick(e.clientX, e.clientY);
    });

    this.zoneEl.addEventListener("pointerup", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      resetStick();
    });

    this.zoneEl.addEventListener("pointercancel", (e) => {
      if (e.pointerId !== this.activePointerId) return;
      resetStick();
    });

    if (this.sprintBtnEl) {
      const startSprint = (e) => {
        e.preventDefault();
        this.sprintBtnEl.classList.add("active");
        this.input.setTouchSprint(true);
      };
      const stopSprint = () => {
        this.sprintBtnEl.classList.remove("active");
        this.input.setTouchSprint(false);
      };
      this.sprintBtnEl.addEventListener("pointerdown", startSprint);
      this.sprintBtnEl.addEventListener("pointerup", stopSprint);
      this.sprintBtnEl.addEventListener("pointercancel", stopSprint);
      this.sprintBtnEl.addEventListener("pointerleave", stopSprint);
    }
  }
}

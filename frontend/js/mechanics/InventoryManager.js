// ============================================================
// G0015 - KEY CHAIN | Player Key Inventory Manager
// ============================================================

export class InventoryManager {
  constructor() {
    this.collectedKeys = [];
    this.listeners = new Set();
  }

  reset() {
    this.collectedKeys = [];
    this._emit();
  }

  addKey(key) {
    if (!this.collectedKeys.some((k) => k.id === key.id)) {
      this.collectedKeys.push({
        id: key.id,
        label: key.label,
        color: key.color,
      });
      this._emit();
    }
  }

  hasKey(keyId) {
    return this.collectedKeys.some((k) => k.id === keyId);
  }

  getAll() {
    return [...this.collectedKeys];
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getAll());
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const snapshot = this.getAll();
    for (const fn of this.listeners) {
      fn(snapshot);
    }
  }
}

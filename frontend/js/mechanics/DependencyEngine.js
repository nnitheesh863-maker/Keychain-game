// ============================================================
// G0015 - KEY CHAIN | Dependency Graph Validation Engine
// ============================================================

import { NODE_STATES } from "../utils/constants.js";

export class DependencyEngine {
  /**
   * @param {Array} nodes - Graph nodes: { id, label, type, requires: string[], hiddenUntil?: string[], branch?: number }
   */
  constructor(nodes = []) {
    this.nodes = new Map();
    this.order = [];
    this.completed = new Set();
    this.discovered = new Set();
    this.activeBlockerId = null;
    this.blockerTimer = 0;

    for (const node of nodes) {
      const copy = {
        ...node,
        requires: Array.isArray(node.requires) ? [...node.requires] : [],
        hiddenUntil: Array.isArray(node.hiddenUntil)
          ? [...node.hiddenUntil]
          : [],
      };
      this.nodes.set(copy.id, copy);
      this.order.push(copy.id);
      if (copy.hiddenUntil.length === 0) {
        this.discovered.add(copy.id);
      }
    }
  }

  isCompleted(nodeId) {
    return this.completed.has(nodeId);
  }

  isDiscovered(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return false;
    if (this.discovered.has(nodeId)) return true;
    return node.hiddenUntil.every((req) => this.completed.has(req));
  }

  arePrerequisitesMet(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return false;
    return node.requires.every((req) => this.completed.has(req));
  }

  getMissingPrerequisites(nodeId) {
    const node = this.nodes.get(nodeId);
    if (!node) return [];
    return node.requires.filter((req) => !this.completed.has(req));
  }

  getNodeState(nodeId) {
    if (this.completed.has(nodeId)) return NODE_STATES.COMPLETED;
    if (!this.isDiscovered(nodeId)) return NODE_STATES.HIDDEN;
    if (this.arePrerequisitesMet(nodeId)) return NODE_STATES.AVAILABLE;
    return NODE_STATES.LOCKED;
  }

  /**
   * Validates whether the player can interact with/collect a node right now.
   * Returns { ok, reason, missingIds, blockerLabel }
   */
  canInteract(nodeId, isAccessible = true) {
    const node = this.nodes.get(nodeId);
    if (!node) {
      return {
        ok: false,
        reason: "Unknown vault mechanism.",
        missingIds: [],
        blockerLabel: null,
      };
    }

    if (this.completed.has(nodeId)) {
      return {
        ok: false,
        reason: `${node.label} already completed.`,
        missingIds: [],
        blockerLabel: null,
      };
    }

    if (!this.isDiscovered(nodeId)) {
      const hiddenBy = node.hiddenUntil.filter((id) => !this.completed.has(id));
      const firstHidden = this.nodes.get(hiddenBy[0]);
      this.highlightBlocker(hiddenBy[0]);
      return {
        ok: false,
        reason: `${node.label} is sealed. Activate ${firstHidden ? firstHidden.label : "prior mechanism"} first.`,
        missingIds: hiddenBy,
        blockerLabel: firstHidden ? firstHidden.label : null,
      };
    }

    const missing = this.getMissingPrerequisites(nodeId);
    if (missing.length > 0) {
      const labels = missing
        .map((id) => this.nodes.get(id)?.label || id)
        .join(" + ");
      this.highlightBlocker(missing[0]);
      return {
        ok: false,
        reason: `Dependency locked: requires ${labels} first.`,
        missingIds: missing,
        blockerLabel: labels,
      };
    }

    if (!isAccessible) {
      return {
        ok: false,
        reason: `${node.label} is blocked by a vault barrier.`,
        missingIds: [],
        blockerLabel: null,
      };
    }

    return { ok: true, reason: "", missingIds: [], blockerLabel: null };
  }

  complete(nodeId) {
    const check = this.canInteract(nodeId, true);
    if (!check.ok) return check;
    this.completed.add(nodeId);
    this.discovered.add(nodeId);

    for (const [id, node] of this.nodes.entries()) {
      if (node.hiddenUntil.every((req) => this.completed.has(req))) {
        this.discovered.add(id);
      }
    }

    if (this.activeBlockerId === nodeId) {
      this.activeBlockerId = null;
      this.blockerTimer = 0;
    }

    return { ok: true, newlyRevealed: this.getAvailableNodes() };
  }

  highlightBlocker(nodeId) {
    if (!nodeId) return;
    this.activeBlockerId = nodeId;
    this.blockerTimer = 1.6;
  }

  update(dt) {
    if (this.blockerTimer > 0) {
      this.blockerTimer = Math.max(0, this.blockerTimer - dt);
      if (this.blockerTimer === 0) {
        this.activeBlockerId = null;
      }
    }
  }

  getAvailableNodes() {
    return this.order
      .map((id) => this.nodes.get(id))
      .filter((n) => this.getNodeState(n.id) === NODE_STATES.AVAILABLE);
  }

  getSnapshot() {
    return this.order.map((id) => {
      const node = this.nodes.get(id);
      return {
        ...node,
        state: this.getNodeState(id),
        isBlocker: this.activeBlockerId === id,
      };
    });
  }

  /**
   * Static graph validation helper to ensure every level has a valid topological order.
   */
  validateGraph() {
    const visited = new Set();
    const visiting = new Set();
    const hasCycle = (id) => {
      if (visiting.has(id)) return true;
      if (visited.has(id)) return false;
      visiting.add(id);
      const node = this.nodes.get(id);
      if (!node) return false;
      for (const req of [...node.requires, ...node.hiddenUntil]) {
        if (!this.nodes.has(req)) {
          throw new Error(`Missing dependency reference "${req}" on "${id}"`);
        }
        if (hasCycle(req)) return true;
      }
      visiting.delete(id);
      visited.add(id);
      return false;
    };

    for (const id of this.order) {
      if (hasCycle(id)) {
        throw new Error(`Dependency cycle detected involving "${id}"`);
      }
    }
    return true;
  }
}

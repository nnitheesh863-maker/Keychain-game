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

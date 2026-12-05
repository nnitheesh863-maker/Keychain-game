// ============================================================
// G0015 - KEY CHAIN | Dependency Chain Visualizer UI
// ============================================================

import { NODE_STATES } from "../utils/constants.js";
import { escapeHtml } from "../utils/helpers.js";

const STATE_ICONS = {
  [NODE_STATES.HIDDEN]: "?",
  [NODE_STATES.LOCKED]: "🔒",
  [NODE_STATES.AVAILABLE]: "⚡",
  [NODE_STATES.COMPLETED]: "✓",
};

export class DependencyPanel {
  constructor(containers = []) {
    this.containers = containers.filter(Boolean);
  }

  render(nodes = []) {
    if (this.containers.length === 0) return;

    // Group into logical rows: each root/branch flows cleanly
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const html = `
      <div class="dep-graph" role="list" aria-label="Dependency Chain">
        ${nodes
          .map((node) => {
            const state = node.state;
            const icon = STATE_ICONS[state] || "•";
            const displayLabel =
              state === NODE_STATES.HIDDEN ? "Hidden Signal" : node.label;
            const reqLabels =
              state === NODE_STATES.HIDDEN
                ? "Unlocks after prior step"
                : node.requires.length > 0
                  ? node.requires
                      .map((r) => byId.get(r)?.label || r)
                      .join(" + ")
                  : "Ready immediately";

            return `
              <div class="dep-branch-row" role="listitem">
                <span class="dep-node state-${state} ${node.isBlocker ? "highlight-blocker" : ""}">
                  <span class="node-dot" aria-hidden="true">${icon}</span>
                  <span>${escapeHtml(displayLabel)}</span>
                </span>
                <span class="dep-connector" aria-hidden="true">←</span>
                <span style="font-size:0.72rem;color:var(--text-muted)">${escapeHtml(reqLabels)}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    `;

    for (const el of this.containers) {
      el.innerHTML = html;
    }
  }
}

const NODE_WIDTH = 190;
const NODE_HEIGHT = 132;
const FOUNDATION_Y = 120;
const BRANCH_LABEL_Y = 420;
const BRANCH_CHAIN_Y = 600;
const BRANCH_STEP_Y = 250;
const FOUNDATION_X = [360, 630, 900, 1170];
const POLITICAL_X = [150, 430, 710];
const MILITARY_X = [1140, 1420, 1700];
const BOARD_WIDTH = 2050;
const BOARD_HEIGHT = 1460;

window.SuperPointUI = window.SuperPointUI || {};

function renderFocusTreeScreen({ faction, selectedPolicyId, detailMarkup, transform, scale }) {
  const customLayout = hasCustomFocusLayout(faction);
  const layout = customLayout
    ? buildCustomLayout(faction, selectedPolicyId)
    : buildGenericLayout(faction, selectedPolicyId);

  return `
    <section class="focus-screen">
      <div class="focus-chrome">
        <div class="focus-chrome-title">
          <p class="eyebrow">National Focus Screen</p>
          <h2>${faction.name} 国策树</h2>
        </div>
        <div class="focus-chrome-tools">
          <span class="focus-chip">${customLayout ? "手工布局国策树" : "独立国策界面"}</span>
          <span class="focus-chip">点击节点查看详情</span>
          <span class="focus-chip">缩放 ${Number(scale).toFixed(2)}x</span>
          <button class="mini-button" type="button" data-action="focus-zoom-out">缩小</button>
          <button class="mini-button" type="button" data-action="focus-zoom-in">放大</button>
          <button class="mini-button" type="button" data-action="focus-reset">重置视角</button>
        </div>
      </div>

      <div class="focus-shell">
        <div class="focus-board-frame">
          <div class="focus-board-header">
            <div>
              <strong>${customLayout ? "专属路线总览" : "国家路线总览"}</strong>
              <p class="muted">${customLayout ? "这名国家使用独立布局，分支与合流关系会按专属设计平铺展示。" : "基础国策位于顶部，政治与军事分支分列左右，更接近钢四式大树界面。"}</p>
            </div>
            <div class="focus-board-legend">
              <span class="focus-chip">金色：可推进</span>
              <span class="focus-chip">绿色：已完成</span>
              <span class="focus-chip">灰色：未解锁</span>
            </div>
          </div>

          <div class="focus-board-viewport" id="focus-board-viewport">
            <div class="focus-board-canvas" id="focus-board-canvas" style="width:${layout.width}px;height:${layout.height}px;transform:${transform};">
              <svg class="focus-links" viewBox="0 0 ${layout.width} ${layout.height}" preserveAspectRatio="none">
                ${layout.lines.join("")}
              </svg>
              ${layout.labels.join("")}
              ${layout.cards.join("")}
            </div>
          </div>
        </div>

        <aside class="focus-inspector">
          ${detailMarkup}
        </aside>
      </div>
    </section>
  `;
}

function hasCustomFocusLayout(faction) {
  return Boolean(
    faction.focusLayout
    && faction.policies?.some((policy) => policy.layout && Number.isFinite(policy.layout.x) && Number.isFinite(policy.layout.y)),
  );
}

function buildGenericLayout(faction, selectedPolicyId) {
  const lines = [];
  const labels = [];
  const cards = [];

  labels.push(renderSectionRibbon("基础国策", "所有路线都可推进", 40, 120));
  faction.policies
    .filter((policy) => policy.category === "foundation")
    .forEach((policy, index, list) => {
      const x = FOUNDATION_X[index];
      const y = FOUNDATION_Y;
      cards.push(renderPolicyNode(policy, x, y, selectedPolicyId));
      if (index > 0) {
        lines.push(renderLine(FOUNDATION_X[index - 1] + NODE_WIDTH, y + 54, x, y + 54, "solid"));
      }
      if (index === list.length - 1) {
        lines.push(renderLine(x + NODE_WIDTH / 2, y + NODE_HEIGHT, x + NODE_WIDTH / 2, 330, "dashed"));
      }
    });

  labels.push(renderSectionRibbon("政治路线", selectedRouteText(faction, "political"), 40, 360));
  faction.branches.political.forEach((branch, index) => {
    const x = POLITICAL_X[index];
    labels.push(renderBranchPillar(branch.name, branchState(faction, "political", branch.id), x, BRANCH_LABEL_Y));
    const policies = faction.policies.filter((policy) => policy.category === "political" && policy.branchId === branch.id);
    renderVerticalChain(cards, lines, policies, x, selectedPolicyId);
  });

  labels.push(renderSectionRibbon("军事路线", selectedRouteText(faction, "military"), 1010, 360));
  faction.branches.military.forEach((branch, index) => {
    const x = MILITARY_X[index];
    labels.push(renderBranchPillar(branch.name, branchState(faction, "military", branch.id), x, BRANCH_LABEL_Y));
    const policies = faction.policies.filter((policy) => policy.category === "military" && policy.branchId === branch.id);
    renderVerticalChain(cards, lines, policies, x, selectedPolicyId);
  });

  return { width: BOARD_WIDTH, height: BOARD_HEIGHT, lines, labels, cards };
}

function buildCustomLayout(faction, selectedPolicyId) {
  const lines = [];
  const labels = [];
  const cards = [];
  const positionedPolicies = faction.policies
    .filter((policy) => policy.layout && Number.isFinite(policy.layout.x) && Number.isFinite(policy.layout.y))
    .sort((left, right) => left.layout.y - right.layout.y || left.layout.x - right.layout.x);
  const policyMap = new Map(positionedPolicies.map((policy) => [policy.id, policy]));
  const layout = faction.focusLayout || {};

  (layout.sections || []).forEach((section) => {
    labels.push(renderSectionRibbon(section.title, section.subtitle || "", section.x, section.y));
  });

  (layout.pillars || []).forEach((pillar) => {
    labels.push(renderBranchPillar(
      pillar.title,
      branchState(faction, pillar.routeGroup, pillar.branchId),
      pillar.x,
      pillar.y,
    ));
  });

  positionedPolicies.forEach((policy) => {
    cards.push(renderPolicyNode(policy, policy.layout.x, policy.layout.y, selectedPolicyId));
  });

  positionedPolicies.forEach((policy) => {
    policy.prerequisites.forEach((prerequisiteId) => {
      const prerequisite = policyMap.get(prerequisiteId);
      if (!prerequisite) {
        return;
      }
      lines.push(renderConnector(prerequisite, policy));
    });
  });

  return {
    width: layout.width || 1900,
    height: layout.height || 1600,
    lines,
    labels,
    cards,
  };
}

function renderVerticalChain(cards, lines, policies, x, selectedPolicyId) {
  policies.forEach((policy, index) => {
    const y = BRANCH_CHAIN_Y + index * BRANCH_STEP_Y;
    cards.push(renderPolicyNode(policy, x, y, selectedPolicyId));
    if (index === 0) {
      lines.push(renderLine(x + NODE_WIDTH / 2, BRANCH_LABEL_Y + 170, x + NODE_WIDTH / 2, y, "solid"));
    } else {
      const previousY = BRANCH_CHAIN_Y + (index - 1) * BRANCH_STEP_Y;
      lines.push(renderLine(x + NODE_WIDTH / 2, previousY + NODE_HEIGHT, x + NODE_WIDTH / 2, y, "solid"));
    }
  });
}

function renderSectionRibbon(title, subtitle, x, y) {
  return `
    <div class="focus-section-ribbon" style="left:${x}px;top:${y}px;">
      <strong>${title}</strong>
      <p>${subtitle}</p>
    </div>
  `;
}

function renderBranchPillar(title, state, x, y) {
  return `
    <div class="focus-branch-pillar ${state.kind}" style="left:${x}px;top:${y}px;">
      <strong>${title}</strong>
      <p>${state.text}</p>
    </div>
  `;
}

function renderPolicyNode(policy, x, y, selectedPolicyId) {
  const classes = [
    "focus-node",
    policy.completed ? "completed" : policy.available ? "available" : "locked",
    selectedPolicyId === policy.id ? "selected" : "",
  ].filter(Boolean).join(" ");
  const subtitle = policy.layout?.subtitle
    || policy.branchName
    || policy.categoryLabel
    || defaultCategoryLabel(policy.category);

  return `
    <div class="${classes}" style="left:${x}px;top:${y}px;">
      <div class="focus-medal">
        <span>${focusBadge(policy)}</span>
      </div>
      <button class="focus-plaque" type="button" data-action="select-policy" data-value="${policy.id}">
        <span class="focus-plaque-title">${policy.name}</span>
        <span class="focus-plaque-subtitle">${subtitle} · ${policy.currentLevel}/${policy.maxLevel}</span>
      </button>
      <div class="focus-node-progress">
        ${Array.from({ length: policy.maxLevel }, (_, index) => `<span class="progress-tick ${index < policy.currentLevel ? "filled" : ""}"></span>`).join("")}
      </div>
    </div>
  `;
}

function renderLine(x1, y1, x2, y2, kind) {
  return `<line class="focus-link ${kind}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"></line>`;
}

function renderConnector(fromPolicy, toPolicy) {
  const startX = fromPolicy.layout.x + NODE_WIDTH / 2;
  const startY = fromPolicy.layout.y + NODE_HEIGHT;
  const endX = toPolicy.layout.x + NODE_WIDTH / 2;
  const endY = toPolicy.layout.y;

  if (Math.abs(startX - endX) < 4) {
    return renderLine(startX, startY, endX, endY, "solid");
  }

  const midY = startY + Math.max(48, (endY - startY) / 2);
  return `<path class="focus-link solid" d="M ${startX} ${startY} V ${midY} H ${endX} V ${endY}"></path>`;
}

function focusBadge(policy) {
  if (policy.badge) {
    return policy.badge;
  }
  if (policy.category === "foundation") {
    return "基";
  }
  if (policy.category === "political") {
    return "政";
  }
  return "军";
}

function defaultCategoryLabel(category) {
  if (category === "political") {
    return "政治路线";
  }
  if (category === "military") {
    return "军事路线";
  }
  return "基础国策";
}

function branchState(faction, category, branchId) {
  if (!category || !branchId) {
    return { kind: "open", text: "共享节点" };
  }
  const hasRouteLocking = faction.policies?.some((policy) => policy.routeGroup === category && policy.branchId === branchId);
  if (!hasRouteLocking) {
    return { kind: "open", text: "可并行推进的分支" };
  }
  const selected = faction.selectedRoutes?.[category];
  if (!selected) {
    return { kind: "open", text: "尚未锁定，可进入此路线" };
  }
  if (selected === branchId) {
    return { kind: "active", text: "当前已锁定的路线" };
  }
  return { kind: "locked", text: "被互斥路线锁定" };
}

function selectedRouteText(faction, category) {
  const selected = faction.selectedRoutes?.[category];
  if (!selected) {
    return "尚未选择";
  }
  return `当前：${faction.branches?.[category]?.find((branch) => branch.id === selected)?.name || "未知路线"}`;
}

window.SuperPointUI.renderFocusTreeScreen = renderFocusTreeScreen;

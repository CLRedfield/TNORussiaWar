window.SuperPointUI = window.SuperPointUI || {};

const MODE_LABELS = {
  single: "单人游戏",
  local: "本地多人",
};

const CONTROLLER_LABELS = {
  human: "人类",
  ai: "AI",
  closed: "关闭",
};

const DIFFICULTY_LABELS = {
  easy: "简单",
  normal: "标准",
  hard: "困难",
};

function renderMenu() {
  return `
    <div class="landing-shell">
      <div class="landing-card landing-hero">
        <div class="landing-hero-copy">
          <p class="eyebrow">WEST RUSSIA COMMAND / CAMPAIGN HUB</p>
          <h2>西俄罗斯格点战争</h2>
          <p class="landing-copy">
            以更接近钢铁雄心的方式进入战役：先在主菜单选择模式，再像 OpenRA 一样配置地图槽位、人类玩家、AI 难度、阵营与队伍，然后进入战场。
          </p>
        </div>

        <div class="landing-menu-grid">
          <button class="landing-menu-button primary" type="button" data-action="open-setup" data-value="single">
            <span class="landing-menu-title">单人游戏</span>
            <span class="landing-menu-subtitle">1 名人类玩家，其余槽位默认由 AI 控制</span>
          </button>
          <button class="landing-menu-button" type="button" data-action="open-setup" data-value="local">
            <span class="landing-menu-title">多人游戏</span>
            <span class="landing-menu-subtitle">本地多人热座模式，可混合人类与 AI</span>
          </button>
          <button class="landing-menu-button ghost" type="button" data-action="show-rules">
            <span class="landing-menu-title">规则</span>
            <span class="landing-menu-subtitle">查看战役规则、操作方式和国策系统说明</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderRules() {
  return `
    <div class="landing-shell">
      <div class="landing-card landing-rules-card">
        <div class="landing-section-head">
          <div>
            <p class="eyebrow">RULE BRIEFING</p>
            <h2>规则说明</h2>
          </div>
          <button class="ghost-button" type="button" data-action="show-menu">返回主菜单</button>
        </div>

        <div class="landing-rules-grid">
          <div class="landing-rule-block">
            <strong>基本回合</strong>
            <p>每个势力在自己的回合获得工业收入、支付维持费、获得政治点，然后执行征兵、调动、建设和推进国策。</p>
          </div>
          <div class="landing-rule-block">
            <strong>地图与作战</strong>
            <p>地图采用节点连接。点击节点查看详情，调动阶段可以沿相邻节点移动或发起攻击。</p>
          </div>
          <div class="landing-rule-block">
            <strong>国策树</strong>
            <p>国策不再在侧栏直接点选。需要先进入国策树界面，再点击具体国策节点推进。</p>
          </div>
          <div class="landing-rule-block">
            <strong>开局设置</strong>
            <p>单人和本地多人都支持配置每个出生位：是否启用、人类或 AI、AI 难度、势力阵营和队伍编号。</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderSetup(model) {
  const modeLabel = MODE_LABELS[model.mode] || "战役设置";
  const startDisabled = model.validation && !model.validation.canStart ? "disabled" : "";

  return `
    <div class="landing-shell landing-shell-wide">
      <div class="landing-card landing-setup-card">
        <div class="landing-section-head">
          <div>
            <p class="eyebrow">SKIRMISH LOBBY / ${modeLabel.toUpperCase()}</p>
            <h2>${modeLabel}</h2>
            <p class="landing-copy compact">
              ${model.mode === "single" ? "选择一位人类玩家，并给其余位置分配 AI 或关闭。" : "为本地热座和 AI 混编战局设置每一个出生位。"}
            </p>
          </div>
          <div class="landing-section-actions">
            <button class="ghost-button" type="button" data-action="show-menu">返回主菜单</button>
            <button class="primary-button" type="button" data-action="start-game" ${startDisabled}>开始游戏</button>
          </div>
        </div>

        <div class="setup-overview">
          <section class="setup-map-card">
            <div class="setup-map-preview">
              <div class="setup-map-badge">WEST RUSSIA</div>
              <strong>${model.map.name}</strong>
              <p>${model.map.description}</p>
            </div>
            <div class="setup-map-meta">
              <span class="tag">节点 ${model.map.nodes}</span>
              <span class="tag">出生位 ${model.map.slots}</span>
              <span class="tag">模式 ${modeLabel}</span>
            </div>
          </section>

          <section class="setup-summary-card">
            <strong>房间摘要</strong>
            <div class="setup-summary-grid">
              <div>
                <span>人类玩家</span>
                <strong>${model.summary.humans}</strong>
              </div>
              <div>
                <span>AI 玩家</span>
                <strong>${model.summary.ais}</strong>
              </div>
              <div>
                <span>关闭槽位</span>
                <strong>${model.summary.closed}</strong>
              </div>
              <div>
                <span>队伍数</span>
                <strong>${model.summary.teams}</strong>
              </div>
            </div>
            <p class="muted">${model.validation.message}</p>
          </section>
        </div>

        <section class="setup-slots">
          <div class="section-title">
            <h3>出生位设置</h3>
            <small class="muted">每个位置都可以分别设置控制者、AI 难度、阵营与队伍</small>
          </div>
          <div class="setup-slot-list">
            ${model.slots.map((slot, index) => renderSetupSlot(slot, index, model)).join("")}
          </div>
        </section>
      </div>
    </div>
  `;
}

function renderSetupSlot(slot, index, model) {
  const controllerOptions = [
    { value: "human", label: CONTROLLER_LABELS.human },
    { value: "ai", label: CONTROLLER_LABELS.ai },
    { value: "closed", label: CONTROLLER_LABELS.closed },
  ];
  const difficultyOptions = [
    { value: "easy", label: DIFFICULTY_LABELS.easy },
    { value: "normal", label: DIFFICULTY_LABELS.normal },
    { value: "hard", label: DIFFICULTY_LABELS.hard },
  ];
  const teamOptions = [
    { value: "0", label: "无队伍" },
    { value: "1", label: "队伍 1" },
    { value: "2", label: "队伍 2" },
    { value: "3", label: "队伍 3" },
    { value: "4", label: "队伍 4" },
  ];

  return `
    <article class="setup-slot ${slot.controller === "closed" ? "closed" : ""}">
      <div class="setup-slot-head">
        <div>
          <p class="eyebrow">SPAWN ${index + 1}</p>
          <h3>${slot.positionName}</h3>
        </div>
        <div class="setup-slot-tags">
          <span class="tag">${CONTROLLER_LABELS[slot.controller]}</span>
          <span class="tag">${slot.factionName}</span>
          <span class="tag">${slot.team ? `队伍 ${slot.team}` : "自由混战"}</span>
        </div>
      </div>

      <div class="setup-slot-grid">
        <label class="setup-field">
          <span>控制者</span>
          <select data-slot-index="${index}" data-setup-field="controller">
            ${renderOptions(controllerOptions, slot.controller)}
          </select>
        </label>

        <label class="setup-field">
          <span>AI 难度</span>
          <select data-slot-index="${index}" data-setup-field="aiDifficulty" ${slot.controller === "ai" ? "" : "disabled"}>
            ${renderOptions(difficultyOptions, slot.aiDifficulty)}
          </select>
        </label>

        <label class="setup-field setup-field-wide">
          <span>阵营</span>
          <select data-slot-index="${index}" data-setup-field="factionBlueprintId">
            ${renderOptions(model.factions, slot.factionBlueprintId)}
          </select>
        </label>

        <label class="setup-field">
          <span>队伍</span>
          <select data-slot-index="${index}" data-setup-field="team">
            ${renderOptions(teamOptions, String(slot.team))}
          </select>
        </label>
      </div>

      <p class="muted">${slot.controller === "closed" ? "该出生位会保留为中立地区，不参与回合轮转。" : `${slot.positionName} 将由 ${slot.factionName} 出战。`}</p>
    </article>
  `;
}

function renderOptions(options, currentValue) {
  return options
    .map((option) => `<option value="${option.value}" ${String(option.value) === String(currentValue) ? "selected" : ""}>${option.label}</option>`)
    .join("");
}

window.SuperPointUI.renderLandingScreen = function renderLandingScreen(model) {
  if (!model || model.view === "menu") {
    return renderMenu();
  }
  if (model.view === "rules") {
    return renderRules();
  }
  if (model.view === "setup") {
    return renderSetup(model);
  }
  return renderMenu();
};

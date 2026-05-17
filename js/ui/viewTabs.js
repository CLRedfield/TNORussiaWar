window.SuperPointUI = window.SuperPointUI || {};

window.SuperPointUI.renderViewTabs = function renderViewTabs(currentScreen, currentMode) {
  const focusHint = currentMode === "policy" ? '<span class="view-tab-note">推进中</span>' : "";

  return `
    <button class="view-tab ${currentScreen === "map" ? "active" : ""}" type="button" data-action="set-screen" data-value="map">
      战略地图
    </button>
    <button class="view-tab ${currentScreen === "focus" ? "active" : ""}" type="button" data-action="set-screen" data-value="focus">
      国策树 ${focusHint}
    </button>
  `;
};

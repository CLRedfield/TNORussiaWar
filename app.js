(function () {
  const {
    renderViewTabs,
    bindMapViewport,
    createMapCamera,
    getMapTransform,
    resetMapCamera,
    stepMapZoom,
    renderFocusTreeScreen,
    renderLandingScreen,
  } = window.SuperPointUI;

  const SETTINGS = {
    basePoliticalIncome: 2,
    politicalCap: 10,
    recruitCost: 1,
    troopUpkeep: 0.5,
    industryCap: 5,
    baseBuildCost: 5,
    startingMoney: 4,
  };

  const effect = {
    money: (value) => ({ type: "grantMoney", value }),
    political: (value) => ({ type: "grantPolitical", value }),
    troops: (value) => ({ type: "spawnCapitalTroops", value }),
    capitalIndustry: (value) => ({ type: "capitalIndustry", value }),
    selectedIndustry: (value) => ({ type: "selectedIndustry", value }),
    nodeIndustry: (nodeId, value) => ({ type: "nodeIndustry", nodeId, value }),
    modifier: (key, value) => ({ type: "modifier", key, value }),
    rule: (key, value) => ({ type: "rule", key, value }),
  };

  const nodeBlueprints = [
    makeNode("petrozavodsk", "彼得罗扎沃茨克", 150, 150, "onega", 3, 4, true, ["medvezhyegorsk"]),
    makeNode("medvezhyegorsk", "梅德韦日耶戈尔斯克", 250, 230, "onega", 2, 2, false, ["petrozavodsk", "pudozh", "arkhangelsk"]),
    makeNode("pudozh", "普多日", 165, 325, "onega", 2, 2, false, ["medvezhyegorsk", "velsk", "cherepovets"]),
    makeNode("severodvinsk", "北德文斯克", 435, 95, "wrff", 2, 2, false, ["arkhangelsk", "ukhta"]),
    makeNode("arkhangelsk", "阿尔汉格尔斯克", 500, 175, "wrff", 3, 4, true, ["severodvinsk", "medvezhyegorsk", "velsk"]),
    makeNode("velsk", "韦利斯克", 485, 295, "wrff", 2, 2, false, ["arkhangelsk", "pudozh", "vologda", "veliky_ustyug", "syktyvkar"]),
    makeNode("cherepovets", "切列波韦茨", 330, 445, "vologda", 2, 2, false, ["pudozh", "vologda", "tolyatti"]),
    makeNode("vologda", "沃洛格达", 480, 455, "vologda", 3, 4, true, ["cherepovets", "velsk", "veliky_ustyug", "yaransk"]),
    makeNode("veliky_ustyug", "大乌斯秋格", 620, 360, "vologda", 2, 2, false, ["vologda", "velsk", "syktyvkar", "yaransk"]),
    makeNode("ukhta", "乌赫塔", 730, 170, "komi", 2, 2, false, ["severodvinsk", "syktyvkar", "pechora"]),
    makeNode("syktyvkar", "瑟克特夫卡尔", 770, 295, "komi", 3, 4, true, ["ukhta", "pechora", "velsk", "veliky_ustyug", "kirov", "perm"]),
    makeNode("pechora", "伯朝拉", 910, 120, "komi", 2, 2, false, ["ukhta", "syktyvkar"]),
    makeNode("yaransk", "亚兰斯克", 655, 545, "vyatka", 2, 2, false, ["vologda", "veliky_ustyug", "kirov", "samara"]),
    makeNode("kirov", "基洛夫", 805, 520, "vyatka", 3, 4, true, ["yaransk", "glazov", "syktyvkar", "belebey", "perm"]),
    makeNode("glazov", "格拉佐夫", 930, 455, "vyatka", 2, 2, false, ["kirov", "perm", "ufa"]),
    makeNode("tolyatti", "陶里亚蒂", 350, 690, "samara", 2, 2, false, ["cherepovets", "samara", "syzran"]),
    makeNode("samara", "萨马拉", 470, 735, "samara", 3, 4, true, ["tolyatti", "syzran", "yaransk", "belebey"]),
    makeNode("syzran", "瑟兹兰", 585, 705, "samara", 2, 2, false, ["samara", "tolyatti", "belebey"]),
    makeNode("perm", "彼尔姆", 1015, 630, "aryan", 3, 4, true, ["syktyvkar", "kirov", "glazov", "berezniki", "kungur", "ufa"]),
    makeNode("berezniki", "别列兹尼基", 1100, 505, "aryan", 2, 2, false, ["perm"]),
    makeNode("kungur", "昆古尔", 1100, 720, "aryan", 2, 2, false, ["perm", "ufa"]),
    makeNode("belebey", "别列别伊", 735, 720, "stgeorge", 2, 2, false, ["samara", "syzran", "kirov", "ufa", "sterlitamak"]),
    makeNode("ufa", "乌法", 870, 765, "stgeorge", 3, 4, true, ["belebey", "glazov", "kungur", "sterlitamak", "perm"]),
    makeNode("sterlitamak", "斯捷尔利塔马克", 980, 785, "stgeorge", 2, 2, false, ["ufa", "belebey"]),
  ];

  const factionBlueprints = [
    makeFactionBlueprint("wrff", "西俄罗斯革命阵线", "WRRF", "#b54339", "arkhangelsk", {
      commonFocuses: commonFocuses("front"),
      politicalBranches: [
        makeBranch("political", "milgov", "前线军政府", [
          focus("巩固军政府", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("清洗旧委员会", 3, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("非常委员会法令", 5, "完成后获得 -10% 征兵价格与 4 元。", [effect.modifier("recruitDiscount", 0.1), effect.money(4)]),
        ]),
        makeBranch("political", "unity", "红色统一战线", [
          focus("重建统一战线", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("地方苏维埃重启", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("战时协调委员会", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "commissar", "政治委员路线", [
          focus("重设政治委员", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("部队思想整训", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("战地宣传机器", 5, "完成后每回合额外获得 1 点政治点与 6 元。", [effect.modifier("passivePolitical", 1), effect.money(6)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "assault", "大纵深突击", [
          focus("冲击群训练", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("炮兵协同", 3, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("方面军突击条例", 5, "完成后获得 +15% 进攻修正。", [effect.modifier("attack", 0.15)]),
        ]),
        makeBranch("military", "fortress", "纵深防御", [
          focus("阵地化工事", 2, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("预备队轮换", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("北方要塞群", 5, "完成后首都工业值 +1 且再获得 +10% 防守修正。", [effect.capitalIndustry(1), effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "guards", "近卫突击群", [
          focus("近卫军改编", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("老兵军官团", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("近卫突击教令", 5, "完成后再获得 +10% 进攻修正与 1 点政治点。", [effect.modifier("attack", 0.1), effect.political(1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("komi", "科米共和国", "科米", "#3b78b1", "syktyvkar", {
      commonFocuses: commonFocuses("civil"),
      politicalBranches: [
        makeBranch("political", "liberal", "议会自由派", [
          focus("巩固议会席位", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("新闻开放法", 3, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("公民联合内阁", 5, "完成后获得 2 点政治点与 6 元。", [effect.political(2), effect.money(6)]),
        ]),
        makeBranch("political", "centrist", "技术官僚派", [
          focus("财政委员会", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("市政工程计划", 3, "完成后选择一个己方节点，工业值 +1。", [effect.selectedIndustry(1)], { needsOwnedNode: true }),
          focus("紧急行政法", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "national", "民族整合派", [
          focus("边区妥协", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("共和国团结纲领", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("宪政紧急状态", 5, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "militia", "公民民兵", [
          focus("地方武装登记", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("预备役条例", 3, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("人民防线", 5, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "security", "国家保安军", [
          focus("保安署扩编", 2, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("边境监控网", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("快速干预旅", 5, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
        ]),
        makeBranch("military", "professional", "职业军改革", [
          focus("军校恢复", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("联合参谋部", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("职业军定型", 5, "完成后再获得 +10% 进攻修正与 1 点政治点。", [effect.modifier("attack", 0.1), effect.political(1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("vologda", "沃洛格达", "沃洛格达", "#8a7852", "vologda", {
      commonFocuses: commonFocuses("north"),
      customPolicies: createVologdaCustomPolicies(),
      focusLayout: createVologdaFocusLayout(),
      politicalBranches: [
        makeBranch("political", "bureaucracy", "中立官僚派", [
          focus("稳定省政府", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("税务总署扩权", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("北方重建局", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "merchant", "商人理事会", [
          focus("开放木材贸易", 2, "完成后立即获得 8 元。", [effect.money(8)]),
          focus("流通券制度", 3, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("北方商路同盟", 5, "完成后再获得 6 元并首都工业值 +1。", [effect.money(6), effect.capitalIndustry(1)]),
        ]),
        makeBranch("political", "refuge", "避难所路线", [
          focus("接纳流亡者", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("行政安置营", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("北方庇护网络", 5, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "militia", "森林民兵", [
          focus("乡镇武装", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("林地伏击战术", 3, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("冬林封锁网", 5, "完成后再获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "fortress", "北方堡垒", [
          focus("城市粮仓", 2, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("交通封锁哨", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("北方壁垒计划", 5, "完成后获得 +10% 防守修正与 1 点政治点。", [effect.modifier("defense", 0.1), effect.political(1)]),
        ]),
        makeBranch("military", "hunters", "猎兵小队", [
          focus("猎兵集训", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("林地穿插", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("白夜突袭教令", 5, "完成后再获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("onega", "奥涅加", "奥涅加", "#4f9180", "petrozavodsk", {
      commonFocuses: commonFocuses("border"),
      politicalBranches: [
        makeBranch("political", "finnish", "芬兰顾问线", [
          focus("接受北方贷款", 2, "完成后立即获得 8 元。", [effect.money(8)]),
          focus("港口补给合同", 3, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("卡累利阿融资网", 5, "完成后再获得 6 元并首都工业值 +1。", [effect.money(6), effect.capitalIndustry(1)]),
        ]),
        makeBranch("political", "national", "边境民族派", [
          focus("边民宣誓", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("地方自治署", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("卡累利阿公民军", 5, "完成后首都获得 4 名步兵。", [effect.troops(4)]),
        ]),
        makeBranch("political", "smugglers", "走私联盟", [
          focus("湖区黑市", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("水路密运网", 3, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("北方灰色通道", 5, "完成后获得建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "raiders", "湖区袭击队", [
          focus("快艇民兵", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("边境突袭教范", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("极夜机动战", 5, "完成后再获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
        ]),
        makeBranch("military", "rangers", "北方游骑兵", [
          focus("雪地巡逻", 2, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("补给雪橇网", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("冻原守望线", 5, "完成后再获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "volunteers", "志愿军教官", [
          focus("外援军官团", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("志愿兵整训", 3, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("混成突击编组", 5, "完成后获得 +15% 进攻修正。", [effect.modifier("attack", 0.15)]),
        ]),
      ],
    }),
    makeFactionBlueprint("vyatka", "维亚特卡", "维亚特卡", "#7f5ea2", "kirov", {
      commonFocuses: commonFocuses("royal"),
      politicalBranches: [
        makeBranch("political", "restoration", "王室集权派", [
          focus("重建王廷", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("宪兵总局", 3, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("御前战时诏令", 5, "完成后获得 -10% 征兵价格与 4 元。", [effect.modifier("recruitDiscount", 0.1), effect.money(4)]),
        ]),
        makeBranch("political", "constitutional", "立宪妥协派", [
          focus("贵族募捐", 2, "完成后立即获得 8 元。", [effect.money(8)]),
          focus("市政合作法", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("帝国整合法", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "popular", "民众君主派", [
          focus("忠诚宣讲会", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("地方互助社", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("帝国团结运动", 5, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "gendarme", "皇家宪兵", [
          focus("王都守卫", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("镇压预案", 3, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("王室戒严令", 5, "完成后再获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "guards", "近卫师", [
          focus("王室军校", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("礼兵改战兵", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("帝国近卫教范", 5, "完成后再获得 +10% 进攻修正与 1 点政治点。", [effect.modifier("attack", 0.1), effect.political(1)]),
        ]),
        makeBranch("military", "arsenal", "皇家兵工体系", [
          focus("军需采购局", 2, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("修械工坊", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("王室兵工厂", 5, "完成后再获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("samara", "萨马拉", "萨马拉", "#9e5b34", "samara", {
      commonFocuses: commonFocuses("volga"),
      politicalBranches: [
        makeBranch("political", "officer", "军官理事会", [
          focus("军官政治化", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("战时参谋厅", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("紧急军政府", 5, "完成后获得 -10% 征兵价格与 4 元。", [effect.modifier("recruitDiscount", 0.1), effect.money(4)]),
        ]),
        makeBranch("political", "market", "伏尔加商贸派", [
          focus("重启黑市", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("河运合同", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("商会保护法", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "national", "民族复兴派", [
          focus("民族动员演说", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("新俄罗斯口号", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("动员国家机器", 5, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "storm", "突击营", [
          focus("德械整修", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("渗透战术", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("伏尔加突击教范", 5, "完成后再获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
        ]),
        makeBranch("military", "reserve", "后备军体系", [
          focus("征募站扩编", 2, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("军需仓储", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("解放军余烬", 5, "完成后首都获得 4 名步兵。", [effect.troops(4)]),
        ]),
        makeBranch("military", "professional", "职业化旅团", [
          focus("军校复训", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("合同兵制度", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("职业军定型", 5, "完成后再获得 +10% 进攻修正与 1 点政治点。", [effect.modifier("attack", 0.1), effect.political(1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("aryan", "雅利安兄弟会", "兄弟会", "#6b6a68", "perm", {
      commonFocuses: commonFocuses("terror"),
      politicalBranches: [
        makeBranch("political", "cult", "教团狂热派", [
          focus("街头布道", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("净化委员会", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("黑色法令", 5, "完成后获得 -10% 征兵价格与 4 元。", [effect.modifier("recruitDiscount", 0.1), effect.money(4)]),
        ]),
        makeBranch("political", "loot", "掠夺统治派", [
          focus("系统性搜刮", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("奴工营地", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("战利品分配法", 5, "完成后再获得 6 元并建设工业基础政治点消耗 -1。", [effect.money(6), effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "tribal", "战团领袖派", [
          focus("地方战团整合", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("血誓网络", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("黑色部族联盟", 5, "完成后首都获得 4 名步兵。", [effect.troops(4)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "berserk", "狂战突击", [
          focus("街头凶徒征召", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("狂热冲锋", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("血火远征", 5, "完成后再获得 +15% 进攻修正。", [effect.modifier("attack", 0.15)]),
        ]),
        makeBranch("military", "terror_guard", "恐怖守卫", [
          focus("街区监视网", 2, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("审判队", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("堡垒化据点", 5, "完成后再获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "hunters", "猎杀团", [
          focus("追猎队", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("森林追踪", 3, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("肃清远征队", 5, "完成后获得 +10% 进攻修正与 1 点政治点。", [effect.modifier("attack", 0.1), effect.political(1)]),
        ]),
      ],
    }),
    makeFactionBlueprint("stgeorge", "圣乔治骑士团", "骑士团", "#d7b86e", "ufa", {
      commonFocuses: commonFocuses("holy"),
      politicalBranches: [
        makeBranch("political", "clerical", "教会保守派", [
          focus("主教团会议", 2, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
          focus("教区赈济网", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("圣座战时令", 5, "完成后获得 6 元并首都工业值 +1。", [effect.money(6), effect.capitalIndustry(1)]),
        ]),
        makeBranch("political", "knightly", "骑士团本位派", [
          focus("封地整顿", 2, "完成后每回合额外获得 2 元。", [effect.modifier("passiveMoney", 2)]),
          focus("修道院仓储", 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
          focus("骑士团领法", 5, "完成后建设工业基础政治点消耗 -1。", [effect.modifier("buildCostDelta", -1)]),
        ]),
        makeBranch("political", "pilgrim", "朝圣动员派", [
          focus("圣像募捐", 2, "完成后立即获得 2 点政治点。", [effect.political(2)]),
          focus("朝圣补给队", 3, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("圣战宣讲团", 5, "完成后每回合额外获得 1 点政治点。", [effect.modifier("passivePolitical", 1)]),
        ]),
      ],
      militaryBranches: [
        makeBranch("military", "shield", "盾墙骑士", [
          focus("圣堂卫队", 2, "完成后获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
          focus("教堂粮仓", 3, "完成后获得 -10% 维护费。", [effect.modifier("upkeepDiscount", 0.1)]),
          focus("圣坛防线", 5, "完成后再获得 +10% 防守修正。", [effect.modifier("defense", 0.1)]),
        ]),
        makeBranch("military", "lancers", "圣枪骑兵", [
          focus("骑枪操典", 2, "完成后首都获得 3 名步兵。", [effect.troops(3)]),
          focus("巡礼突击", 3, "完成后获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
          focus("圣战冲锋", 5, "完成后再获得 +10% 进攻修正。", [effect.modifier("attack", 0.1)]),
        ]),
        makeBranch("military", "orderly", "修会军需线", [
          focus("军需修会", 2, "完成后立即获得 5 元。", [effect.money(5)]),
          focus("僧侣工坊", 3, "完成后获得 -10% 征兵价格。", [effect.modifier("recruitDiscount", 0.1)]),
          focus("圣乔治军械库", 5, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
        ]),
      ],
    }),
  ];

  const state = createInitialState();

  const landingScreen = document.getElementById("landing-screen");
  const viewTabs = document.getElementById("view-tabs");
  const statusStrip = document.getElementById("status-strip");
  const leftPanel = document.getElementById("left-panel");
  const centerPanel = document.getElementById("center-panel");
  const rightPanel = document.getElementById("right-panel");
  const endTurnButton = document.getElementById("end-turn");
  const resetButton = document.getElementById("reset-game");

  document.addEventListener("click", handleClick);
  document.addEventListener("input", handleInput);
  endTurnButton.addEventListener("click", handleEndTurn);
  resetButton.addEventListener("click", handleReset);

  startTurnForCurrentFaction(true);
  render();

  function focus(name, levels, description, effects, options = {}) {
    return { name, levels, description, effects, ...options };
  }

  function makeBranch(category, id, name, focuses) {
    return { category, id, name, focuses };
  }

  function makeFactionBlueprint(id, name, shortName, color, capitalNodeId, config) {
    return { id, name, shortName, color, capitalNodeId, ...config };
  }

  function makeNode(id, name, x, y, owner, industry, troops, isCapital, neighbors) {
    return { id, name, x, y, owner, industry, troops, isCapital, neighbors };
  }

  function commonFocuses(theme) {
    const titlePrefix = {
      front: "前线",
      civil: "共和",
      north: "北方",
      border: "边境",
      royal: "王室",
      volga: "伏尔加",
      terror: "铁血",
      holy: "圣像",
    }[theme] || "国家";

    return [
      focus(`${titlePrefix}行政网`, 2, "完成后每回合额外获得 1 元。", [effect.modifier("passiveMoney", 1)]),
      focus(`${titlePrefix}征兵处`, 2, "完成后获得 -5% 征兵价格。", [effect.modifier("recruitDiscount", 0.05)]),
      focus(`${titlePrefix}配给制`, 2, "完成后获得 -5% 维护费。", [effect.modifier("upkeepDiscount", 0.05)]),
      focus(`${titlePrefix}军工整修`, 3, "完成后首都工业值 +1。", [effect.capitalIndustry(1)]),
    ];
  }

  function createDefaultSetup(mode = "single") {
    return {
      mode,
      mapId: "west-russia",
      slots: factionBlueprints.map((blueprint, index) => ({
        territoryOwnerId: blueprint.id,
        positionId: blueprint.capitalNodeId,
        positionName: getNodeBlueprintName(blueprint.capitalNodeId),
        factionBlueprintId: blueprint.id,
        controller: mode === "single"
          ? index === 0 ? "human" : "ai"
          : index < 2 ? "human" : "ai",
        aiDifficulty: "normal",
        team: 0,
      })),
    };
  }

  function createVologdaCustomPolicies() {
    return [
      focus("中立区的又一年", 2, "在西俄风暴的夹缝里再稳住一年，先把秩序和财政撑住。", [effect.political(2), effect.money(2)], {
        id: "neutral_year",
        category: "foundation",
        categoryLabel: "共同起点",
        branchName: "北方起点",
        badge: "始",
        layout: { x: 300, y: 120 },
      }),
      focus("维持中立", 3, "继续维持中立缓冲区的角色，换取稳态发展，但暂时失去主动宣战权。", [effect.rule("canInitiateWar", false), effect.capitalIndustry(3), effect.money(4)], {
        id: "neutrality",
        category: "military",
        categoryLabel: "中立路线",
        routeGroup: "military",
        branchId: "neutrality",
        branchName: "维持中立",
        prerequisites: ["neutral_year"],
        badge: "中",
        layout: { x: 100, y: 430 },
      }),
      focus("武装自主化", 4, "在不完全卷入大战的前提下先把武装力量掌握在自己手里。", [effect.capitalIndustry(2), effect.modifier("upkeepDiscount", 0.2), effect.troops(4)], {
        id: "armed_autonomy",
        category: "military",
        categoryLabel: "武装路线",
        routeGroup: "military",
        branchId: "armament",
        branchName: "武装自主化",
        prerequisites: ["neutral_year"],
        badge: "武",
        layout: { x: 430, y: 430 },
      }),
      focus("保持薪火", 4, "把火种保留下来，为后续转守为攻预留工业和资源。", [effect.selectedIndustry(1), effect.money(6)], {
        id: "keep_fire",
        category: "military",
        categoryLabel: "中立路线",
        routeGroup: "military",
        branchId: "neutrality",
        branchName: "维持中立",
        prerequisites: ["neutrality"],
        needsOwnedNode: true,
        badge: "守",
        layout: { x: 100, y: 760 },
      }),
      focus("集结部队", 4, "在武装自主的框架下把军队真正拢到首都周边。", [effect.capitalIndustry(2), effect.troops(4)], {
        id: "muster_forces",
        category: "military",
        categoryLabel: "武装路线",
        routeGroup: "military",
        branchId: "armament",
        branchName: "武装自主化",
        prerequisites: ["armed_autonomy"],
        badge: "兵",
        layout: { x: 430, y: 760 },
      }),
      focus("伺时出击", 4, "完成准备后，沃洛格达不再只是缓冲地带，而可以主动对外开战。", [effect.rule("canInitiateWar", true)], {
        id: "strike_when_ready",
        category: "military",
        categoryLabel: "军事合流",
        branchName: "伺时出击",
        prerequisites: ["keep_fire", "muster_forces"],
        badge: "攻",
        layout: { x: 265, y: 1090 },
      }),
      focus("指导性民主", 3, "以有限开放和指导式民主来重建政治正当性。", [effect.political(3), effect.capitalIndustry(2)], {
        id: "guided_democracy",
        category: "political",
        categoryLabel: "民主路线",
        routeGroup: "political",
        branchId: "guided_democracy",
        branchName: "指导性民主",
        badge: "民",
        layout: { x: 1100, y: 430 },
      }),
      focus("社会主义变革", 4, "用更激进的社会改造换取工业和组织动员能力。", [effect.political(-1), effect.capitalIndustry(4)], {
        id: "socialist_reform",
        category: "political",
        categoryLabel: "社会主义路线",
        routeGroup: "political",
        branchId: "socialist_reform",
        branchName: "社会主义变革",
        badge: "社",
        layout: { x: 1440, y: 430 },
      }),
      focus("发布基本指令", 4, "把零散权力归拢成一套最低限度可执行的指令体系。", [effect.modifier("passivePolitical", 0.5), effect.political(2), effect.money(4)], {
        id: "basic_directives",
        category: "political",
        categoryLabel: "民主路线",
        routeGroup: "political",
        branchId: "guided_democracy",
        branchName: "指导性民主",
        prerequisites: ["guided_democracy"],
        badge: "令",
        layout: { x: 1100, y: 760 },
      }),
      focus("强化机构", 4, "继续扩充行政机构，把稳定性转化成持续财政能力。", [effect.capitalIndustry(2), effect.money(8)], {
        id: "strengthen_institutions",
        category: "political",
        categoryLabel: "民主路线",
        routeGroup: "political",
        branchId: "guided_democracy",
        branchName: "指导性民主",
        prerequisites: ["basic_directives"],
        badge: "政",
        layout: { x: 1100, y: 1090 },
      }),
      focus("社会主义文化", 4, "新的政治文化重塑了基层组织，部队调动不再受旧秩序拖累。", [effect.modifier("moveBaseCostDelta", -1), effect.money(8)], {
        id: "socialist_culture",
        category: "political",
        categoryLabel: "社会主义路线",
        routeGroup: "political",
        branchId: "socialist_reform",
        branchName: "社会主义变革",
        prerequisites: ["socialist_reform"],
        badge: "文",
        layout: { x: 1440, y: 760 },
      }),
      focus("革命之心", 4, "革命热情会在每回合的第一轮进攻中转化成更强的冲击力。", [effect.modifier("firstAttackDamageBonus", 1), effect.troops(8)], {
        id: "heart_of_revolution",
        category: "political",
        categoryLabel: "社会主义路线",
        routeGroup: "political",
        branchId: "socialist_reform",
        branchName: "社会主义变革",
        prerequisites: ["socialist_culture"],
        badge: "革",
        layout: { x: 1440, y: 1090 },
      }),
      focus("展望未来", 4, "当两条政治道路都被走通后，沃洛格达开始以制度化方式自我扩张。", [effect.modifier("autoCapitalTroops", 1), effect.selectedIndustry(3)], {
        id: "future_vision",
        category: "political",
        categoryLabel: "政治合流",
        branchName: "展望未来",
        prerequisites: ["strengthen_institutions", "heart_of_revolution"],
        needsOwnedNode: true,
        badge: "望",
        layout: { x: 1270, y: 1380 },
      }),
      focus("向未来前进", 5, "当军事准备与政治整合都完成后，沃洛格达正式迈入主动扩张的新阶段。", [effect.modifier("autoCapitalTroops", 4), effect.capitalIndustry(2), effect.money(6)], {
        id: "march_to_future",
        category: "foundation",
        categoryLabel: "最终国策",
        branchName: "向未来前进",
        prerequisites: ["strike_when_ready", "future_vision"],
        badge: "终",
        layout: { x: 760, y: 1580 },
      }),
    ];
  }

  function createVologdaFocusLayout() {
    return {
      width: 1960,
      height: 1820,
      sections: [
        { title: "北方的平衡", subtitle: "在中立与武装之间选择沃洛格达的军政姿态。", x: 40, y: 80 },
        { title: "政体之争", subtitle: "指导性民主与社会主义变革将决定沃洛格达的国家机器。", x: 1020, y: 80 },
        { title: "共同终局", subtitle: "军事与政治两侧都成熟后，才会汇入真正的终局焦点。", x: 670, y: 1320 },
      ],
      pillars: [
        { title: "中立路线", routeGroup: "military", branchId: "neutrality", x: 80, y: 250 },
        { title: "武装路线", routeGroup: "military", branchId: "armament", x: 410, y: 250 },
        { title: "指导性民主", routeGroup: "political", branchId: "guided_democracy", x: 1080, y: 250 },
        { title: "社会主义路线", routeGroup: "political", branchId: "socialist_reform", x: 1420, y: 250 },
      ],
    };
  }

  function createInitialState(setup = createDefaultSetup()) {
    const normalizedSetup = normalizeSetup(setup);
    const configuredWorld = buildConfiguredWorld(normalizedSetup);

    return {
      round: 1,
      actionsTaken: 0,
      winnerId: null,
      winnerTeam: null,
      currentFactionIndex: configuredWorld.currentFactionIndex,
      lastMoveCost: 0,
      setup: normalizedSetup,
      factions: configuredWorld.factions,
      nodes: configuredWorld.nodes,
      log: [],
      ui: {
        gameStarted: false,
        landingView: "menu",
        currentScreen: "map",
        mode: "inspect",
        selectedNodeId: configuredWorld.selectedNodeId,
        selectedPolicyId: null,
        movementActive: false,
        moveOriginId: null,
        moveTargetId: null,
        moveAmount: 1,
        recruitAmount: 1,
        mapCamera: createMapCamera(),
        focusCamera: createMapCamera(),
      },
    };
  }

  function normalizeSetup(setup) {
    const mode = setup?.mode === "local" ? "local" : "single";
    const slots = Array.isArray(setup?.slots) ? setup.slots : [];

    return {
      mode,
      mapId: "west-russia",
      slots: factionBlueprints.map((blueprint, index) => {
        const existing = slots[index] || {};
        const controller = ["human", "ai", "closed"].includes(existing.controller)
          ? existing.controller
          : mode === "single"
            ? index === 0 ? "human" : "ai"
            : index < 2 ? "human" : "ai";

        return {
          territoryOwnerId: blueprint.id,
          positionId: blueprint.capitalNodeId,
          positionName: getNodeBlueprintName(blueprint.capitalNodeId),
          factionBlueprintId: getFactionBlueprintById(existing.factionBlueprintId)?.id || blueprint.id,
          controller,
          aiDifficulty: ["easy", "normal", "hard"].includes(existing.aiDifficulty) ? existing.aiDifficulty : "normal",
          team: clampTeamNumber(existing.team),
        };
      }),
    };
  }

  function buildConfiguredWorld(setup) {
    const normalizedSetup = normalizeSetup(setup);
    const blueprintUseCounts = normalizedSetup.slots.reduce((result, slot) => {
      result[slot.factionBlueprintId] = (result[slot.factionBlueprintId] || 0) + 1;
      return result;
    }, {});
    const blueprintSeenCounts = {};
    const territoryMap = {};

    const factions = normalizedSetup.slots.map((slot, index) => {
      const blueprint = getFactionBlueprintById(slot.factionBlueprintId);
      const instanceId = `slot_${index + 1}`;
      blueprintSeenCounts[blueprint.id] = (blueprintSeenCounts[blueprint.id] || 0) + 1;
      territoryMap[slot.territoryOwnerId] = instanceId;

      return createConfiguredFaction({
        instanceId,
        blueprint,
        slot,
        duplicateCount: blueprintUseCounts[blueprint.id],
        duplicateIndex: blueprintSeenCounts[blueprint.id],
      });
    });

    const nodes = nodeBlueprints.map((node) => ({
      ...structuredClone(node),
      originalOwnerId: node.owner,
      owner: territoryMap[node.owner] || node.owner,
      movedTroops: 0,
    }));

    const currentFactionIndex = findStartingFactionIndex(factions);
    const selectedNodeId = factions[currentFactionIndex]?.capitalNodeId || null;

    return { factions, nodes, currentFactionIndex, selectedNodeId };
  }

  function createConfiguredFaction({ instanceId, blueprint, slot, duplicateCount, duplicateIndex }) {
    const suffix = duplicateCount > 1 ? ` · ${slot.positionName || duplicateIndex}` : "";

    return {
      id: instanceId,
      blueprintId: blueprint.id,
      name: `${blueprint.name}${suffix}`,
      shortName: blueprint.shortName,
      color: blueprint.color,
      capitalNodeId: slot.positionId,
      positionName: slot.positionName,
      controller: slot.controller,
      aiDifficulty: slot.aiDifficulty,
      team: slot.team,
      money: slot.controller === "closed" ? 0 : SETTINGS.startingMoney,
      political: 0,
      eliminated: slot.controller === "closed",
      modifiers: {
        attack: 0,
        defense: 0,
        recruitDiscount: 0,
        upkeepDiscount: 0,
        passiveMoney: 0,
        passivePolitical: 0,
        buildCostDelta: 0,
        moveBaseCostDelta: 0,
        firstAttackDamageBonus: 0,
        autoCapitalTroops: 0,
      },
      rules: {
        canInitiateWar: blueprint.id !== "vologda",
      },
      turnFlags: {
        firstAttackBonusUsed: false,
      },
      selectedRoutes: {
        political: null,
        military: null,
      },
      branches: {
        political: blueprint.customPolicies
          ? getCustomBranches(blueprint, "political")
          : blueprint.politicalBranches.map((branch) => ({ id: branch.id, name: branch.name })),
        military: blueprint.customPolicies
          ? getCustomBranches(blueprint, "military")
          : blueprint.militaryBranches.map((branch) => ({ id: branch.id, name: branch.name })),
      },
      focusLayout: blueprint.focusLayout ? structuredClone(blueprint.focusLayout) : null,
      policies: buildPolicies(blueprint, instanceId),
    };
  }

  function buildPolicies(blueprint, factionPolicyPrefix = blueprint.id) {
    if (Array.isArray(blueprint.customPolicies) && blueprint.customPolicies.length) {
      const policyIdMap = new Map(
        blueprint.customPolicies.map((entry) => [entry.id, `${factionPolicyPrefix}_custom_${entry.id}`]),
      );
      return blueprint.customPolicies.map((entry) => ({
        id: policyIdMap.get(entry.id),
        policyKey: entry.id,
        name: entry.name,
        description: entry.description,
        maxLevel: entry.levels,
        currentLevel: 0,
        effects: structuredClone(entry.effects),
        category: entry.category || "foundation",
        categoryLabel: entry.categoryLabel || getCategoryLabel(entry.category),
        badge: entry.badge || null,
        routeGroup: entry.lockGroup ?? null,
        branchCategory: entry.branchCategory || entry.routeGroup || entry.category || null,
        branchId: entry.branchId ?? null,
        branchName: entry.branchName || getBlueprintBranchName(blueprint, entry.routeGroup, entry.branchId),
        prerequisites: (entry.prerequisites || []).map((id) => policyIdMap.get(id) || id),
        needsOwnedNode: Boolean(entry.needsOwnedNode),
        layout: entry.layout ? structuredClone(entry.layout) : null,
      }));
    }

    const result = [];

    blueprint.commonFocuses.forEach((entry, index) => {
      result.push({
        id: `${factionPolicyPrefix}_foundation_${index + 1}`,
        name: entry.name,
        description: entry.description,
        maxLevel: entry.levels,
        currentLevel: 0,
        effects: structuredClone(entry.effects),
        category: "foundation",
        routeGroup: null,
        branchId: null,
        branchName: null,
        prerequisites: [],
        needsOwnedNode: Boolean(entry.needsOwnedNode),
      });
    });

    for (const branch of blueprint.politicalBranches) {
      pushBranchPolicies(result, factionPolicyPrefix, branch);
    }
    for (const branch of blueprint.militaryBranches) {
      pushBranchPolicies(result, factionPolicyPrefix, branch);
    }

    return result;
  }

  function getCustomBranches(blueprint, category) {
    if (!Array.isArray(blueprint.customPolicies)) {
      return [];
    }
    const seen = new Set();
    const branches = [];
    blueprint.customPolicies.forEach((policy) => {
      const branchCategory = policy.branchCategory || policy.routeGroup || policy.category;
      if (branchCategory !== category || !policy.branchId || seen.has(policy.branchId)) {
        return;
      }
      seen.add(policy.branchId);
      branches.push({
        id: policy.branchId,
        name: policy.branchName || getBlueprintBranchName(blueprint, category, policy.branchId),
      });
    });
    return branches;
  }

  function getBlueprintBranchName(blueprint, category, branchId) {
    if (!category || !branchId) {
      return null;
    }
    const branchList = category === "political"
      ? blueprint.politicalBranches
      : category === "military"
        ? blueprint.militaryBranches
        : [];
    return branchList.find((branch) => branch.id === branchId)?.name || null;
  }

  function getCategoryLabel(category) {
    if (category === "political") {
      return "政治路线";
    }
    if (category === "military") {
      return "军事路线";
    }
    return "基础国策";
  }

  function findStartingFactionIndex(factions) {
    const firstHuman = factions.findIndex((faction) => !faction.eliminated && faction.controller === "human");
    if (firstHuman !== -1) {
      return firstHuman;
    }
    const firstActive = factions.findIndex((faction) => !faction.eliminated);
    return firstActive === -1 ? 0 : firstActive;
  }

  function getFactionBlueprintById(blueprintId) {
    return factionBlueprints.find((blueprint) => blueprint.id === blueprintId) || factionBlueprints[0];
  }

  function getNodeBlueprintName(nodeId) {
    return nodeBlueprints.find((node) => node.id === nodeId)?.name || nodeId;
  }

  function clampTeamNumber(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return 0;
    }
    return Math.max(0, Math.min(4, Math.floor(parsed)));
  }

  function pushBranchPolicies(target, factionId, branch) {
    let previousId = null;
    branch.focuses.forEach((entry, index) => {
      const policyId = `${factionId}_${branch.category}_${branch.id}_${index + 1}`;
      target.push({
        id: policyId,
        name: entry.name,
        description: entry.description,
        maxLevel: entry.levels,
        currentLevel: 0,
        effects: structuredClone(entry.effects),
        category: branch.category,
        routeGroup: branch.category,
        branchId: branch.id,
        branchName: branch.name,
        prerequisites: previousId ? [previousId] : [],
        needsOwnedNode: Boolean(entry.needsOwnedNode),
      });
      previousId = policyId;
    });
  }

  function handleClick(event) {
    const actionButton = event.target.closest("[data-action]");
    const nodeButton = event.target.closest("[data-node-id]");

    if (nodeButton) {
      handleNodeSelection(nodeButton.dataset.nodeId);
      return;
    }

    if (!actionButton) {
      return;
    }

    const { action, value } = actionButton.dataset;
    switch (action) {
      case "start-game":
        startGame();
        break;
      case "open-setup":
        openSetup(value);
        break;
      case "show-rules":
        showRules();
        break;
      case "show-menu":
        showMenu();
        break;
      case "set-screen":
        setScreen(value);
        break;
      case "set-mode":
        setMode(value);
        break;
      case "cancel-mode":
        clearMode();
        break;
      case "start-move":
        startMovementPhase();
        break;
      case "finish-move":
        finishMovementPhase();
        break;
      case "confirm-recruit":
        confirmRecruit();
        break;
      case "confirm-build":
        confirmBuild();
        break;
      case "select-policy":
        state.ui.selectedPolicyId = value;
        render();
        break;
      case "confirm-policy":
        confirmPolicy();
        break;
      case "confirm-move":
        confirmMove();
        break;
      case "clear-move-target":
        clearMoveTarget();
        break;
      case "clear-move-origin":
        clearMoveOrigin();
        break;
      case "map-zoom-in":
        zoomMap(1);
        break;
      case "map-zoom-out":
        zoomMap(-1);
        break;
      case "map-reset":
        resetMapView();
        break;
      case "focus-zoom-in":
        zoomFocus(1);
        break;
      case "focus-zoom-out":
        zoomFocus(-1);
        break;
      case "focus-reset":
        resetFocusView();
        break;
      default:
        break;
    }
  }

  function handleInput(event) {
    const target = event.target;
    if (target.matches("[data-input='recruit']")) {
      state.ui.recruitAmount = clampNumber(target.value, 1);
    }
    if (target.matches("[data-input='move']")) {
      const movable = syncMoveAmountToOrigin(target.value);
      const output = document.querySelector("[data-move-output]");
      if (output) {
        output.textContent = state.ui.moveOriginId ? `${state.ui.moveAmount} / ${movable}` : "0";
      }
    }
    if (target.matches("[data-slot-index][data-setup-field]")) {
      updateSetupSlot(Number(target.dataset.slotIndex), target.dataset.setupField, target.value);
      render();
    }
  }

  function handleNodeSelection(nodeId) {
    if (state.winnerId) {
      return;
    }

    state.ui.selectedNodeId = nodeId;
    const node = getNode(nodeId);
    const faction = getCurrentFaction();

    if (state.ui.mode === "move" && state.ui.movementActive) {
      if (state.ui.moveOriginId && state.ui.moveTargetId === node.id) {
        clearMoveTarget();
        return;
      }
      if (state.ui.moveOriginId && isValidMoveTarget(state.ui.moveOriginId, node.id, faction.id)) {
        state.ui.moveTargetId = node.id;
        syncMoveAmountToOrigin();
      } else if (isPotentialMoveOrigin(node, faction.id)) {
        setMovementOrigin(node.id);
      }
    }
    render();
  }

  function setMode(mode) {
    if (state.winnerId || state.ui.movementActive) {
      return;
    }
    state.ui.mode = mode;
    state.ui.selectedPolicyId = null;
    if (mode === "policy") {
      state.ui.currentScreen = "focus";
    }
    render();
  }

  function clearMode() {
    if (state.ui.movementActive) {
      return;
    }
    state.ui.mode = "inspect";
    state.ui.selectedPolicyId = null;
    render();
  }

  function startGame() {
    const validation = getSetupValidation(state.setup);
    if (!validation.canStart) {
      render();
      return;
    }

    const freshState = createInitialState(state.setup);
    hydrateState(freshState);
    state.ui.gameStarted = true;
    startTurnForCurrentFaction(true);
    render();
    processAiTurns();
  }

  function openSetup(mode) {
    state.setup = createDefaultSetup(mode === "local" ? "local" : "single");
    state.ui.landingView = "setup";
    render();
  }

  function showRules() {
    state.ui.landingView = "rules";
    render();
  }

  function showMenu() {
    state.ui.landingView = "menu";
    render();
  }

  function updateSetupSlot(index, field, value) {
    const slot = state.setup?.slots?.[index];
    if (!slot) {
      return;
    }

    switch (field) {
      case "controller":
        slot.controller = ["human", "ai", "closed"].includes(value) ? value : slot.controller;
        break;
      case "aiDifficulty":
        slot.aiDifficulty = ["easy", "normal", "hard"].includes(value) ? value : slot.aiDifficulty;
        break;
      case "factionBlueprintId":
        slot.factionBlueprintId = getFactionBlueprintById(value).id;
        break;
      case "team":
        slot.team = clampTeamNumber(value);
        break;
      default:
        break;
    }
  }

  function getLandingModel() {
    if (state.ui.landingView === "setup") {
      const summary = getSetupSummary(state.setup);
      return {
        view: "setup",
        mode: state.setup.mode,
        map: {
          name: "西俄罗斯战区",
          description: "固定地图，包含所有既有节点和路线。当前版本先专注于同一张战区图上的不同开局编排。",
          nodes: nodeBlueprints.length,
          slots: state.setup.slots.length,
        },
        factions: factionBlueprints.map((blueprint) => ({
          value: blueprint.id,
          label: blueprint.name,
        })),
        slots: state.setup.slots.map((slot) => {
          const blueprint = getFactionBlueprintById(slot.factionBlueprintId);
          return {
            ...slot,
            factionName: blueprint.name,
          };
        }),
        summary,
        validation: getSetupValidation(state.setup),
      };
    }

    return {
      view: state.ui.landingView,
    };
  }

  function getSetupSummary(setup) {
    const humans = setup.slots.filter((slot) => slot.controller === "human").length;
    const ais = setup.slots.filter((slot) => slot.controller === "ai").length;
    const closed = setup.slots.filter((slot) => slot.controller === "closed").length;
    const teams = new Set(setup.slots.filter((slot) => slot.controller !== "closed" && slot.team > 0).map((slot) => slot.team)).size;

    return { humans, ais, closed, teams };
  }

  function getSetupValidation(setup) {
    const activeSlots = setup.slots.filter((slot) => slot.controller !== "closed");
    const humanCount = activeSlots.filter((slot) => slot.controller === "human").length;

    if (humanCount < 1) {
      return { canStart: false, message: "至少需要保留 1 个人类玩家。" };
    }
    if (activeSlots.length < 2) {
      return { canStart: false, message: "至少需要 2 个启用的出生位，战役才有意义。" };
    }
    return { canStart: true, message: "配置有效，可以开始战役。" };
  }

  function hydrateState(freshState) {
    state.round = freshState.round;
    state.actionsTaken = freshState.actionsTaken;
    state.winnerId = freshState.winnerId;
    state.winnerTeam = freshState.winnerTeam;
    state.currentFactionIndex = freshState.currentFactionIndex;
    state.lastMoveCost = freshState.lastMoveCost;
    state.setup = freshState.setup;
    state.factions = freshState.factions;
    state.nodes = freshState.nodes;
    state.log = freshState.log;
    state.ui = freshState.ui;
  }

  function setScreen(screen) {
    if (state.ui.movementActive && screen === "focus") {
      log("调动阶段进行中，暂时不能切换到国策树界面。");
      render();
      return;
    }
    state.ui.currentScreen = screen;
    render();
  }

  function zoomMap(direction) {
    const viewport = document.getElementById("map-viewport");
    if (!viewport) {
      return;
    }
    stepMapZoom(state.ui.mapCamera, direction, viewport);
    render();
  }

  function resetMapView() {
    resetMapCamera(state.ui.mapCamera);
    render();
  }

  function zoomFocus(direction) {
    const viewport = document.getElementById("focus-board-viewport");
    if (!viewport) {
      return;
    }
    stepMapZoom(state.ui.focusCamera, direction, viewport);
    render();
  }

  function resetFocusView() {
    resetMapCamera(state.ui.focusCamera);
    render();
  }

  function startMovementPhase() {
    const faction = getCurrentFaction();
    const totalCost = getMoveActionCost(faction);
    if (state.ui.movementActive || state.winnerId) {
      return;
    }
    if (!canAffordPolitical(faction, totalCost)) {
      log(`${faction.name} 的政治点不足，无法发动全军调动。`);
      render();
      return;
    }
    if (!hasMovableTroops(faction.id)) {
      log(`${faction.name} 没有可以移动的步兵。`);
      render();
      return;
    }

    faction.political -= totalCost;
    state.actionsTaken += 1;
    state.lastMoveCost = totalCost;
    state.ui.mode = "move";
    state.ui.movementActive = true;
    state.ui.moveOriginId = null;
    state.ui.moveTargetId = null;
    state.ui.moveAmount = 1;
    const preferredOriginId = isPotentialMoveOrigin(getSelectedNode(), faction.id)
      ? getSelectedNode().id
      : findFirstMovableOriginId(faction.id);
    if (preferredOriginId) {
      setMovementOrigin(preferredOriginId);
      state.ui.selectedNodeId = preferredOriginId;
    }
    log(`${faction.name} 支出 ${formatNumber(totalCost)} 政治点，进入调动阶段。`);
    render();
  }

  function finishMovementPhase() {
    if (!state.ui.movementActive) {
      return;
    }
    state.ui.movementActive = false;
    state.ui.mode = "inspect";
    state.ui.moveOriginId = null;
    state.ui.moveTargetId = null;
    state.ui.moveAmount = 1;
    render();
  }

  function clearMoveTarget() {
    if (!state.ui.movementActive || !state.ui.moveOriginId) {
      return;
    }
    state.ui.moveTargetId = null;
    state.ui.selectedNodeId = state.ui.moveOriginId;
    syncMoveAmountToOrigin();
    render();
  }

  function clearMoveOrigin() {
    if (!state.ui.movementActive) {
      return;
    }
    state.ui.moveOriginId = null;
    state.ui.moveTargetId = null;
    state.ui.moveAmount = 1;
    state.ui.selectedNodeId = null;
    render();
  }

  function confirmRecruit() {
    const faction = getCurrentFaction();
    const capital = getCapitalNode(faction.id);
    const totalCost = getActionCost(1);
    const recruitPrice = getRecruitPrice(faction);
    const amount = clampNumber(state.ui.recruitAmount, 1);

    if (!capital) {
      log(`${faction.name} 没有首都，无法征兵。`);
      render();
      return;
    }
    if (!canAffordPolitical(faction, totalCost)) {
      log(`${faction.name} 的政治点不足，无法征兵。`);
      render();
      return;
    }
    if (amount < 1) {
      return;
    }

    const moneyCost = amount * recruitPrice;
    if (faction.money + 0.0001 < moneyCost) {
      log(`${faction.name} 的资金不足，无法征募 ${amount} 名步兵。`);
      render();
      return;
    }

    faction.political -= totalCost;
    faction.money -= moneyCost;
    capital.troops += amount;
    state.actionsTaken += 1;
    state.ui.mode = "inspect";
    log(`${faction.name} 在 ${capital.name} 征募 ${amount} 名步兵，花费 ${formatNumber(moneyCost)} 元与 ${formatNumber(totalCost)} 政治点。`);
    render();
  }

  function confirmBuild() {
    const faction = getCurrentFaction();
    const node = getSelectedNode();
    const totalCost = getActionCost(getBuildBaseCost(faction));

    if (!node || node.owner !== faction.id) {
      log("建设工业需要先选中一个己方节点。");
      render();
      return;
    }
    if (node.industry >= SETTINGS.industryCap) {
      log(`${node.name} 的工业已达上限。`);
      render();
      return;
    }
    if (!canAffordPolitical(faction, totalCost)) {
      log(`${faction.name} 的政治点不足，无法建设工业。`);
      render();
      return;
    }

    faction.political -= totalCost;
    node.industry += 1;
    state.actionsTaken += 1;
    state.ui.mode = "inspect";
    log(`${faction.name} 在 ${node.name} 建设工业，工业值提升至 ${node.industry}。`);
    render();
  }

  function confirmPolicy() {
    const faction = getCurrentFaction();
    const policy = getPolicyById(faction, state.ui.selectedPolicyId);
    const totalCost = getActionCost(1);
    const selectedNode = getSelectedNode();

    if (!policy) {
      return;
    }
    if (!canAdvancePolicy(faction, policy, selectedNode)) {
      render();
      return;
    }
    if (!canAffordPolitical(faction, totalCost)) {
      log(`${faction.name} 的政治点不足，无法推进 ${policy.name}。`);
      render();
      return;
    }

    if (policy.routeGroup && !faction.selectedRoutes[policy.routeGroup]) {
      faction.selectedRoutes[policy.routeGroup] = policy.branchId;
      log(`${faction.name} 选择了 ${policy.routeGroup === "political" ? "政治路线" : "军事路线"}：${policy.branchName}。`);
    }

    faction.political -= totalCost;
    policy.currentLevel += 1;
    state.actionsTaken += 1;

    if (policy.currentLevel >= policy.maxLevel) {
      applyPolicyEffects(faction, policy, selectedNode);
      log(`${faction.name} 完成国策：${policy.name}。`);
      state.ui.mode = "inspect";
    } else {
      log(`${faction.name} 推进国策：${policy.name}（${policy.currentLevel}/${policy.maxLevel}）。`);
    }

    render();
  }

  function canAdvancePolicy(faction, policy, selectedNode) {
    if (isPolicyCompleted(policy)) {
      log(`${policy.name} 已经完成。`);
      return false;
    }
    if (policy.routeGroup) {
      const lockedBranch = faction.selectedRoutes[policy.routeGroup];
      if (lockedBranch && lockedBranch !== policy.branchId) {
        log(`${policy.branchName} 已被当前选择的互斥路线锁定。`);
        return false;
      }
    }
    if (!policy.prerequisites.every((id) => isPolicyCompleted(getPolicyById(faction, id)))) {
      log(`${policy.name} 的前置国策尚未完成。`);
      return false;
    }
    if (policy.needsOwnedNode) {
      if (!selectedNode || selectedNode.owner !== faction.id || selectedNode.industry >= SETTINGS.industryCap) {
        log(`${policy.name} 需要先选中一个可建设的己方节点。`);
        return false;
      }
    }
    return true;
  }

  function confirmMove() {
    if (!state.ui.movementActive) {
      return;
    }

    const faction = getCurrentFaction();
    const origin = getNode(state.ui.moveOriginId);
    const target = getNode(state.ui.moveTargetId);
    const amount = clampNumber(state.ui.moveAmount, 1);

    if (!origin || !target) {
      log("调动前需要先选起点和目标。");
      render();
      return;
    }
    if (origin.owner !== faction.id) {
      log("起点必须是己方节点。");
      render();
      return;
    }
    if (!isAdjacent(origin.id, target.id)) {
      log("目标节点必须与起点相邻。");
      render();
      return;
    }

    if (target.owner !== faction.id && areAllied(faction.id, target.owner)) {
      log("同一队伍之间不能发起进攻。");
      render();
      return;
    }

    if (target.owner !== faction.id && faction.rules?.canInitiateWar === false) {
      log(`${faction.name} 当前仍受国策限制，暂时不能主动宣战。`);
      render();
      return;
    }

    const movable = getMovableTroops(origin);
    if (amount > movable || amount < 1) {
      log(`${origin.name} 最多只能调动 ${movable} 名步兵。`);
      render();
      return;
    }

    resolveMovement(origin, target, amount);
    if (!hasMovableTroops(faction.id)) {
      state.ui.movementActive = false;
      state.ui.mode = "inspect";
      state.ui.moveOriginId = null;
      state.ui.moveTargetId = null;
      state.ui.moveAmount = 1;
      log(`${faction.name} 的调动阶段结束。`);
    }
    if (!state.ui.movementActive) {
      render();
      return;
    }
    if (getMovableTroops(origin) > 0) {
      state.ui.moveTargetId = null;
      setMovementOrigin(origin.id);
      state.ui.selectedNodeId = origin.id;
    } else {
      const nextOriginId = findFirstMovableOriginId(faction.id);
      if (nextOriginId) {
        setMovementOrigin(nextOriginId);
        state.ui.selectedNodeId = nextOriginId;
      }
    }
    render();
  }

  function resolveMovement(origin, target, amount) {
    const attacker = getCurrentFaction();
    origin.troops -= amount;

    if (target.owner === attacker.id) {
      target.troops += amount;
      target.movedTroops += amount;
      log(`${attacker.name} 从 ${origin.name} 向 ${target.name} 调动 ${amount} 名步兵。`);
      return;
    }

    const defender = getFactionById(target.owner);
    const firstAttackBonus = attacker.turnFlags?.firstAttackBonusUsed ? 0 : attacker.modifiers.firstAttackDamageBonus || 0;
    const attackPower = amount * (1 + attacker.modifiers.attack) + firstAttackBonus;
    const defensePower = target.troops * (1 + defender.modifiers.defense);
    if (firstAttackBonus > 0) {
      attacker.turnFlags.firstAttackBonusUsed = true;
    }

    if (attackPower > defensePower) {
      const survivors = Math.max(1, Math.ceil(attackPower - defensePower));
      const previousOwnerId = target.owner;
      const wasCapital = target.isCapital;
      target.owner = attacker.id;
      target.troops = survivors;
      target.movedTroops = survivors;
      target.isCapital = false;
      log(`${attacker.name} 攻下 ${target.name}，战后驻军 ${survivors}。`);
      if (wasCapital) {
        log(`${getFactionById(previousOwnerId).name} 的首都 ${target.name} 失守。`);
      }
      ensureCapital(previousOwnerId);
      eliminateFactionIfNeeded(previousOwnerId);
    } else {
      const survivors = Math.max(1, Math.ceil(defensePower - attackPower));
      target.troops = survivors;
      log(`${defender.name} 守住了 ${target.name}，剩余守军 ${survivors}。`);
    }

    state.ui.moveTargetId = null;
  }

  function applyPolicyEffects(faction, policy, selectedNode) {
    for (const entry of policy.effects) {
      switch (entry.type) {
        case "grantMoney":
          faction.money += entry.value;
          break;
        case "grantPolitical":
          faction.political = Math.max(0, Math.min(SETTINGS.politicalCap, faction.political + entry.value));
          break;
        case "spawnCapitalTroops": {
          const capital = getCapitalNode(faction.id);
          if (capital) {
            capital.troops += entry.value;
          }
          break;
        }
        case "capitalIndustry": {
          const capital = getCapitalNode(faction.id);
          if (capital) {
            capital.industry = Math.min(SETTINGS.industryCap, capital.industry + entry.value);
          }
          break;
        }
        case "selectedIndustry":
          if (selectedNode) {
            selectedNode.industry = Math.min(SETTINGS.industryCap, selectedNode.industry + entry.value);
          }
          break;
        case "nodeIndustry": {
          const node = getNode(entry.nodeId);
          if (node && node.owner === faction.id) {
            node.industry = Math.min(SETTINGS.industryCap, node.industry + entry.value);
          }
          break;
        }
        case "modifier":
          faction.modifiers[entry.key] += entry.value;
          break;
        case "rule":
          faction.rules[entry.key] = entry.value;
          break;
        default:
          break;
      }
    }
  }

  function handleEndTurn() {
    if (state.winnerId) {
      return;
    }
    if (state.ui.movementActive) {
      log("请先结束调动阶段，再结束回合。");
      render();
      return;
    }

    advanceTurn();
  }

  function handleReset() {
    const freshState = createInitialState(state.setup);
    hydrateState(freshState);
    state.ui.gameStarted = true;
    startTurnForCurrentFaction(true);
    render();
    processAiTurns();
  }

  function advanceTurn(options = {}) {
    const { skipRender = false, suppressAi = false } = options;
    const aliveIds = getAliveFactionIds();
    if (aliveIds.length <= 1) {
      updateWinner();
      if (!skipRender) {
        render();
      }
      return;
    }

    const currentFactionId = getCurrentFaction().id;
    const currentAliveIndex = aliveIds.indexOf(currentFactionId);
    const nextAliveIndex = (currentAliveIndex + 1) % aliveIds.length;
    if (nextAliveIndex === 0) {
      state.round += 1;
    }

    const nextFactionId = aliveIds[nextAliveIndex];
    state.currentFactionIndex = state.factions.findIndex((faction) => faction.id === nextFactionId);
    state.actionsTaken = 0;
    state.lastMoveCost = 0;
    state.ui.mode = "inspect";
    state.ui.selectedPolicyId = null;
    state.ui.movementActive = false;
    state.ui.moveOriginId = null;
    state.ui.moveTargetId = null;
    state.ui.moveAmount = 1;
    state.ui.recruitAmount = 1;
    startTurnForCurrentFaction(false);

    if (!suppressAi && state.ui.gameStarted && !state.winnerId && getCurrentFaction().controller === "ai") {
      processAiTurns();
      return;
    }

    if (!skipRender) {
      render();
    }
  }

  function startTurnForCurrentFaction(isInitial) {
    const faction = getCurrentFaction();
    if (!faction || faction.eliminated) {
      return;
    }
    faction.turnFlags.firstAttackBonusUsed = false;
    resetMovedTroops(faction.id);

    const income = getFactionIncome(faction.id);
    const upkeepBeforePayment = getFactionUpkeep(faction.id);
    faction.money += income;
    if (faction.money + 0.0001 < upkeepBeforePayment) {
      const removed = autoDisbandForUpkeep(faction.id, upkeepBeforePayment - faction.money);
      if (removed > 0) {
        log(`${faction.name} 因资金不足解散了 ${removed} 名步兵。`);
      }
    }
    faction.money = Math.max(0, faction.money - getFactionUpkeep(faction.id));
    faction.political = Math.min(SETTINGS.politicalCap, faction.political + SETTINGS.basePoliticalIncome + faction.modifiers.passivePolitical);

    ensureCapital(faction.id);
    eliminateFactionIfNeeded(faction.id);
    updateWinner();
    const autoTroops = Math.max(0, Math.floor(faction.modifiers.autoCapitalTroops || 0));
    const capital = getCapitalNode(faction.id);
    if (!faction.eliminated && capital && autoTroops > 0) {
      capital.troops += autoTroops;
      log(`${faction.name} 受到国策加成，在 ${capital.name} 自动获得 ${autoTroops} 名步兵。`);
    }
    state.ui.selectedNodeId = getCapitalNode(faction.id)?.id || null;

    const prefix = isInitial ? "战役开始" : `第 ${state.round} 轮`;
    log(`${prefix}：${faction.name} 收入 ${formatNumber(income)} 元，维护支出 ${formatNumber(upkeepBeforePayment)} 元。`);
  }

  function processAiTurns() {
    let safety = 0;
    while (state.ui.gameStarted && !state.winnerId && getCurrentFaction()?.controller === "ai" && safety < 48) {
      executeAiTurn(getCurrentFaction());
      if (state.winnerId) {
        break;
      }
      advanceTurn({ skipRender: true, suppressAi: true });
      safety += 1;
    }
    render();
  }

  function executeAiTurn(faction) {
    const budget = getAiActionBudget(faction.aiDifficulty);
    let actions = 0;

    while (actions < budget && !state.winnerId) {
      if (performAiAttackOrMove(faction)) {
        actions += 1;
        continue;
      }
      if (performAiPolicyAction(faction)) {
        actions += 1;
        continue;
      }
      if (performAiRecruitAction(faction)) {
        actions += 1;
        continue;
      }
      if (performAiBuildAction(faction)) {
        actions += 1;
        continue;
      }
      break;
    }

    state.ui.mode = "inspect";
    state.ui.selectedPolicyId = null;
    state.ui.movementActive = false;
    state.ui.moveOriginId = null;
    state.ui.moveTargetId = null;
    state.ui.moveAmount = 1;
  }

  function getAiActionBudget(difficulty) {
    if (difficulty === "easy") {
      return 1;
    }
    if (difficulty === "hard") {
      return 3;
    }
    return 2;
  }

  function performAiRecruitAction(faction) {
    const capital = getCapitalNode(faction.id);
    const totalCost = getActionCost(1);
    if (!capital || !canAffordPolitical(faction, totalCost)) {
      return false;
    }

    const recruitPrice = getRecruitPrice(faction);
    const affordable = Math.floor(faction.money / recruitPrice);
    const frontlinePressure = getEnemyNeighborCount(capital.id, faction.id);
    const troopFloor = getOwnedNodes(faction.id).length * 2 + 2;
    if (affordable < 1 || (getFactionTroops(faction.id) > troopFloor && frontlinePressure === 0)) {
      return false;
    }

    const amount = Math.max(1, Math.min(affordable, faction.aiDifficulty === "hard" ? 3 : faction.aiDifficulty === "normal" ? 2 : 1));
    faction.political -= totalCost;
    faction.money -= amount * recruitPrice;
    capital.troops += amount;
    state.actionsTaken += 1;
    log(`${faction.name} 的 AI 在 ${capital.name} 征募了 ${amount} 名步兵。`);
    return true;
  }

  function performAiBuildAction(faction) {
    const totalCost = getActionCost(getBuildBaseCost(faction));
    if (!canAffordPolitical(faction, totalCost)) {
      return false;
    }

    const candidates = getOwnedNodes(faction.id)
      .filter((node) => node.industry < SETTINGS.industryCap)
      .sort((left, right) => {
        const pressureDelta = getEnemyNeighborCount(right.id, faction.id) - getEnemyNeighborCount(left.id, faction.id);
        if (pressureDelta !== 0) {
          return pressureDelta;
        }
        if (left.isCapital !== right.isCapital) {
          return left.isCapital ? -1 : 1;
        }
        return left.industry - right.industry;
      });

    const node = candidates[0];
    if (!node) {
      return false;
    }

    faction.political -= totalCost;
    node.industry += 1;
    state.actionsTaken += 1;
    log(`${faction.name} 的 AI 在 ${node.name} 扩建了工业。`);
    return true;
  }

  function performAiPolicyAction(faction) {
    const totalCost = getActionCost(1);
    if (!canAffordPolitical(faction, totalCost)) {
      return false;
    }

    const selectedNode = pickAiPolicyNode(faction);
    const policy = faction.policies
      .filter((entry) => isPolicyAvailable(faction, entry) && (!entry.needsOwnedNode || Boolean(selectedNode)))
      .sort(compareAiPolicyPriority)[0];

    if (!policy || !canAdvancePolicySilently(faction, policy, selectedNode)) {
      return false;
    }

    if (policy.routeGroup && !faction.selectedRoutes[policy.routeGroup]) {
      faction.selectedRoutes[policy.routeGroup] = policy.branchId;
    }

    faction.political -= totalCost;
    policy.currentLevel += 1;
    state.actionsTaken += 1;

    if (policy.currentLevel >= policy.maxLevel) {
      applyPolicyEffects(faction, policy, selectedNode);
      log(`${faction.name} 的 AI 完成了国策 ${policy.name}。`);
    } else {
      log(`${faction.name} 的 AI 推进了国策 ${policy.name}。`);
    }

    return true;
  }

  function performAiAttackOrMove(faction) {
    const totalCost = getMoveActionCost(faction);
    if (!canAffordPolitical(faction, totalCost)) {
      return false;
    }

    const move = pickAiMovementPlan(faction);
    if (!move) {
      return false;
    }

    faction.political -= totalCost;
    state.actionsTaken += 1;
    state.lastMoveCost = totalCost;
    resolveMovement(move.origin, move.target, move.amount);
    updateWinner();
    return true;
  }

  function pickAiPolicyNode(faction) {
    return getOwnedNodes(faction.id)
      .filter((node) => node.industry < SETTINGS.industryCap)
      .sort((left, right) => {
        const pressureDelta = getEnemyNeighborCount(right.id, faction.id) - getEnemyNeighborCount(left.id, faction.id);
        if (pressureDelta !== 0) {
          return pressureDelta;
        }
        return left.industry - right.industry;
      })[0] || null;
  }

  function compareAiPolicyPriority(left, right) {
    const score = (policy) => {
      if (policy.category === "foundation") {
        return 0;
      }
      if (policy.category === "political") {
        return 1;
      }
      return 2;
    };

    const scoreDelta = score(left) - score(right);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }
    return left.currentLevel - right.currentLevel;
  }

  function canAdvancePolicySilently(faction, policy, selectedNode) {
    if (isPolicyCompleted(policy)) {
      return false;
    }
    if (policy.routeGroup) {
      const lockedBranch = faction.selectedRoutes[policy.routeGroup];
      if (lockedBranch && lockedBranch !== policy.branchId) {
        return false;
      }
    }
    if (!policy.prerequisites.every((id) => isPolicyCompleted(getPolicyById(faction, id)))) {
      return false;
    }
    if (policy.needsOwnedNode && (!selectedNode || selectedNode.owner !== faction.id || selectedNode.industry >= SETTINGS.industryCap)) {
      return false;
    }
    return true;
  }

  function pickAiMovementPlan(faction) {
    const threshold = faction.aiDifficulty === "easy" ? 1.25 : faction.aiDifficulty === "normal" ? 1.05 : 0.9;
    let bestAttack = null;
    let bestReinforce = null;

    for (const origin of getOwnedNodes(faction.id)) {
      const movable = getMovableTroops(origin);
      if (movable < 1) {
        continue;
      }

      for (const neighborId of origin.neighbors) {
        const target = getNode(neighborId);
        if (!target) {
          continue;
        }

        if (target.owner !== faction.id && !areAllied(faction.id, target.owner)) {
          if (faction.rules?.canInitiateWar === false) {
            continue;
          }
          const defender = getFactionById(target.owner);
          const attackBonus = faction.turnFlags?.firstAttackBonusUsed ? 0 : faction.modifiers.firstAttackDamageBonus || 0;
          const attackPower = movable * (1 + faction.modifiers.attack) + attackBonus;
          const defensePower = target.troops * (1 + defender.modifiers.defense);
          const ratio = defensePower === 0 ? attackPower : attackPower / defensePower;
          if (ratio >= threshold) {
            const score = ratio + getEnemyNeighborCount(target.id, target.owner) * 0.1;
            if (!bestAttack || score > bestAttack.score) {
              bestAttack = {
                origin,
                target,
                amount: movable,
                score,
              };
            }
          }
          continue;
        }

        if (target.owner === faction.id) {
          const originPressure = getEnemyNeighborCount(origin.id, faction.id);
          const targetPressure = getEnemyNeighborCount(target.id, faction.id);
          if (movable > 1 && targetPressure > originPressure) {
            const score = targetPressure - originPressure;
            if (!bestReinforce || score > bestReinforce.score) {
              bestReinforce = {
                origin,
                target,
                amount: Math.max(1, movable - 1),
                score,
              };
            }
          }
        }
      }
    }

    return bestAttack || bestReinforce;
  }

  function autoDisbandForUpkeep(factionId, shortfall) {
    const troopsToRemove = Math.ceil(shortfall / SETTINGS.troopUpkeep);
    if (troopsToRemove <= 0) {
      return 0;
    }

    const rankedNodes = getOwnedNodes(factionId).sort((left, right) => getDisbandPriority(left, factionId) - getDisbandPriority(right, factionId));
    let remaining = troopsToRemove;
    let removed = 0;

    for (const node of rankedNodes) {
      if (remaining <= 0) {
        break;
      }
      const removable = Math.max(0, node.troops - (node.isCapital ? 1 : 0));
      if (removable <= 0) {
        continue;
      }
      const delta = Math.min(removable, remaining);
      node.troops -= delta;
      remaining -= delta;
      removed += delta;
    }

    return removed;
  }

  function getDisbandPriority(node, factionId) {
    const borderedByEnemy = node.neighbors.some((neighborId) => getNode(neighborId).owner !== factionId);
    if (!node.isCapital && !borderedByEnemy) {
      return 0;
    }
    if (!node.isCapital) {
      return 1;
    }
    return 2;
  }

  function ensureCapital(factionId) {
    const faction = getFactionById(factionId);
    if (!faction || faction.eliminated) {
      return;
    }
    const ownedNodes = getOwnedNodes(factionId);
    if (ownedNodes.length === 0) {
      return;
    }

    const capital = ownedNodes.find((node) => node.isCapital);
    if (capital) {
      faction.capitalNodeId = capital.id;
      return;
    }

    const replacement = ownedNodes.slice().sort((left, right) => {
      if (right.industry !== left.industry) {
        return right.industry - left.industry;
      }
      return right.troops - left.troops;
    })[0];
    replacement.isCapital = true;
    faction.capitalNodeId = replacement.id;
    log(`${faction.name} 将 ${replacement.name} 定为新的临时首都。`);
  }

  function eliminateFactionIfNeeded(factionId) {
    const faction = getFactionById(factionId);
    if (!faction || faction.eliminated) {
      return;
    }
    if (getOwnedNodes(factionId).length === 0) {
      faction.eliminated = true;
      faction.money = 0;
      faction.political = 0;
      log(`${faction.name} 已灭亡。`);
    }
  }

  function updateWinner() {
    const aliveIds = getAliveFactionIds();
    if (aliveIds.length === 1) {
      if (state.winnerId !== aliveIds[0]) {
        state.winnerId = aliveIds[0];
        log(`${getFactionById(state.winnerId).name} 统一了西俄罗斯，战役结束。`);
      }
    }
  }

  function resetMovedTroops(factionId) {
    for (const node of state.nodes) {
      if (node.owner === factionId) {
        node.movedTroops = 0;
      }
    }
  }

  function render() {
    landingScreen.innerHTML = renderLandingScreen(state.ui.landingMode);
    landingScreen.classList.toggle("hidden", state.ui.gameStarted);
    document.body.classList.toggle("focus-mode", state.ui.currentScreen === "focus" && state.ui.gameStarted);
    viewTabs.innerHTML = renderViewTabs(state.ui.currentScreen);
    renderStatusStrip();
    renderLeftPanel();
    renderCenterPanel();
    renderRightPanel();
    endTurnButton.disabled = Boolean(state.winnerId) || !state.ui.gameStarted;
    endTurnButton.textContent = state.winnerId ? "战役结束" : state.ui.movementActive ? "调动中" : "结束回合";
    resetButton.disabled = !state.ui.gameStarted;
  }

  function renderStatusStrip() {
    const faction = getCurrentFaction();
    const income = getFactionIncome(faction.id);
    const upkeep = getFactionUpkeep(faction.id);
    const currentActionCost = getActionCost(1);
    statusStrip.innerHTML = `
      ${renderStatCard("当前回合", `${state.round} / ${faction.name}`, `${state.actionsTaken} 次行动已执行`)}
      ${renderStatCard("资金", `${formatNumber(faction.money)} 元`, `${formatNumber(income)} 收入 / ${formatNumber(upkeep)} 维护`)}
      ${renderStatCard("政治点", `${formatNumber(faction.political)} 点`, `下一次普通行动需要 ${formatNumber(currentActionCost)} 点`)}
      ${renderStatCard("局势", state.winnerId ? `${getFactionById(state.winnerId).name} 胜利` : `${getAliveFactionIds().length} 国仍在作战`, state.ui.movementActive ? "当前处于调动阶段" : "等待下一次行动")}
    `;
  }

  function renderLeftPanel() {
    const faction = getCurrentFaction();
    leftPanel.innerHTML = `
      <section class="panel-section">
        <div class="section-title">
          <h3>当前国家</h3>
          <span class="tag">热座模式</span>
        </div>
        <div class="selection-card">
          <strong>${faction.name}</strong>
          <p class="muted">${faction.shortName} · ${getOwnedNodes(faction.id).length} 节点 · ${getFactionTroops(faction.id)} 兵</p>
          <div class="panel-grid">
            <div><small>进攻</small><p class="numeric">+${Math.round(faction.modifiers.attack * 100)}%</p></div>
            <div><small>防守</small><p class="numeric">+${Math.round(faction.modifiers.defense * 100)}%</p></div>
            <div><small>征兵折扣</small><p class="numeric">-${Math.round(faction.modifiers.recruitDiscount * 100)}%</p></div>
            <div><small>维护减免</small><p class="numeric">-${Math.round(faction.modifiers.upkeepDiscount * 100)}%</p></div>
          </div>
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>行动</h3>
          <small class="muted">第 ${state.actionsTaken + 1} 次行动额外消耗 ${state.actionsTaken} 点政治点</small>
        </div>
        <div class="action-list">
          ${renderActionButton("recruit", "放兵", `花费 ${formatNumber(getActionCost(1))} 政治点`, "在首都征兵，1 元换 1 兵。")}
          ${renderMoveActionButton()}
          ${renderActionButton("policy", "推进国策", `花费 ${formatNumber(getActionCost(1))} 政治点`, "每推进 1 次相当于给一个国策投入一次政治点。")}
          ${renderActionButton("build", "建设工业", `花费 ${formatNumber(getActionCost(getBuildBaseCost(faction)))} 政治点`, "选择己方节点，工业值 +1。")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>路线锁定</h3>
          <small class="muted">互斥选择</small>
        </div>
        <div class="selection-card">
          <strong>政治路线</strong>
          <p class="muted">${faction.selectedRoutes.political ? getBranchName(faction, "political", faction.selectedRoutes.political) : "尚未选择"}</p>
          <strong style="margin-top:12px;">军事路线</strong>
          <p class="muted">${faction.selectedRoutes.military ? getBranchName(faction, "military", faction.selectedRoutes.military) : "尚未选择"}</p>
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>参战势力</h3>
          <small class="muted">${getAliveFactionIds().length} 国存活</small>
        </div>
        <div class="faction-list">
          ${state.factions.map((entry) => renderFactionChip(entry)).join("")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>战报</h3>
          <small class="muted">最近 12 条</small>
        </div>
        <div class="log-list">
          ${state.log.slice(0, 12).map((entry) => `<div class="log-item">${entry}</div>`).join("")}
        </div>
      </section>
    `;
  }

  function renderCenterPanel() {
    if (state.ui.currentScreen === "focus") {
      const faction = getCurrentFaction();
      const selectedNode = getSelectedNode();
      const selectedPolicy = getPolicyById(faction, state.ui.selectedPolicyId);
      const focusPolicies = faction.policies.map((policy) => ({
        ...policy,
        completed: isPolicyCompleted(policy),
        available: isPolicyAvailable(faction, policy),
        prerequisiteNames: policy.prerequisites.map((id) => getPolicyById(faction, id)?.name).filter(Boolean),
      }));
      centerPanel.innerHTML = renderFocusTreeScreen({
        faction: { ...faction, policies: focusPolicies },
        selectedPolicyId: state.ui.selectedPolicyId,
        detailMarkup: renderFocusDetailPanel(faction, selectedPolicy, selectedNode),
        transform: getMapTransform(state.ui.focusCamera),
        scale: state.ui.focusCamera.scale,
      });
      bindMapViewport({
        viewport: document.getElementById("focus-board-viewport"),
        canvas: document.getElementById("focus-board-canvas"),
        camera: state.ui.focusCamera,
        dragIgnoreSelector: ".focus-plaque, .focus-action, button",
      });
      return;
    }

    centerPanel.innerHTML = `
      <section class="map-screen">
        <div class="map-header">
          <div>
            <p class="eyebrow">Campaign Map</p>
            <h2>战区地图</h2>
          </div>
          <p class="map-help">
            滚轮缩放，按住空白区域拖拽平移。节点玩法仍然和之前一样，调动阶段内可以连续点选路径。
          </p>
        </div>
        <div class="map-toolbar">
          <div class="map-toolbar-group">
            <button class="mini-button" type="button" data-action="map-zoom-out">缩小</button>
            <button class="mini-button" type="button" data-action="map-zoom-in">放大</button>
            <button class="mini-button" type="button" data-action="map-reset">重置视角</button>
          </div>
          <span class="tag">滚轮缩放 · 拖拽平移</span>
        </div>
        <div class="map-board">
          <div class="map-viewport" id="map-viewport">
            <div class="map-canvas" id="map-canvas" style="transform:${getMapTransform(state.ui.mapCamera)};">
              <svg class="map-links" id="map-links" viewBox="0 0 1200 860" preserveAspectRatio="none"></svg>
              <div class="map-nodes" id="map-nodes"></div>
            </div>
          </div>
        </div>
      </section>
    `;
    renderMap();
    bindMapViewport({
      viewport: document.getElementById("map-viewport"),
      canvas: document.getElementById("map-canvas"),
      camera: state.ui.mapCamera,
    });
  }

  function renderRightPanel() {
    const faction = getCurrentFaction();
    const selectedNode = getSelectedNode();
    const selectedPolicy = getPolicyById(faction, state.ui.selectedPolicyId);

    if (state.ui.currentScreen === "focus") {
      rightPanel.innerHTML = "";
      return;
    }

    rightPanel.innerHTML = `
      ${state.winnerId ? renderVictoryBanner() : ""}

      <section class="panel-section">
        <div class="section-title">
          <h3>节点详情</h3>
          <small class="muted">${selectedNode ? "地图可随时切换目标" : "未选中节点"}</small>
        </div>
        ${selectedNode ? renderNodeDetails(selectedNode) : `<div class="selection-card"><strong>等待选择</strong><p class="muted">先从地图上点击一个节点。</p></div>`}
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>操作面板</h3>
          <small class="muted">${modeLabel(state.ui.mode)}</small>
        </div>
        ${renderModePanel(selectedNode, selectedPolicy)}
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>政治路线</h3>
          <small class="muted">3 条互斥路线</small>
        </div>
        <div class="branch-list">
          ${renderBranchCards(faction, "political")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>军事路线</h3>
          <small class="muted">3 条互斥路线</small>
        </div>
        <div class="branch-list">
          ${renderBranchCards(faction, "military")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>国策树</h3>
          <small class="muted">${countCompletedPolicies(faction)} / ${faction.policies.length} 已完成</small>
        </div>
        <div class="policy-list">
          ${renderPolicySection(faction, "foundation", "基础国策")}
          ${renderPolicySection(faction, "political", "政治国策")}
          ${renderPolicySection(faction, "military", "军事国策")}
        </div>
      </section>
    `;
  }

  function renderMap() {
    const mapLinks = document.getElementById("map-links");
    const mapNodes = document.getElementById("map-nodes");
    if (!mapLinks || !mapNodes) {
      return;
    }

    const seen = new Set();
    const lines = [];
    for (const node of state.nodes) {
      for (const neighborId of node.neighbors) {
        const key = [node.id, neighborId].sort().join(":");
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        const neighbor = getNode(neighborId);
        lines.push(`<line class="map-link ${node.owner !== neighbor.owner ? "contested" : ""}" x1="${node.x}" y1="${node.y}" x2="${neighbor.x}" y2="${neighbor.y}"></line>`);
      }
    }
    mapLinks.innerHTML = lines.join("");

    const currentFaction = getCurrentFaction();
    mapNodes.innerHTML = state.nodes.map((node) => {
      const owner = getFactionById(node.owner);
      const selected = state.ui.selectedNodeId === node.id;
      const origin = state.ui.moveOriginId === node.id;
      const target = state.ui.moveTargetId === node.id;
      const moveReady = state.ui.movementActive && isPotentialMoveOrigin(node, currentFaction.id);
      const moveTargetable = state.ui.movementActive && state.ui.moveOriginId && isValidMoveTarget(state.ui.moveOriginId, node.id, currentFaction.id);
      const movable = node.owner === currentFaction.id ? getMovableTroops(node) : 0;
      const emphasisColor = node.owner === currentFaction.id ? owner.color : "rgba(224, 205, 152, 0.18)";
      const badgeMarkup = state.ui.movementActive
        ? origin
          ? `<span class="node-move-badge origin">已选 ${movable}</span>`
          : moveTargetable
            ? `<span class="node-move-badge target">可达</span>`
            : moveReady
              ? `<span class="node-move-badge ready">待调 ${movable}</span>`
              : ""
        : "";
      return `
        <button
          type="button"
          class="node-button ${node.isCapital ? "capital" : ""} ${selected ? "selected" : ""} ${origin ? "origin" : ""} ${target ? "target" : ""} ${moveReady ? "move-ready" : ""} ${moveTargetable ? "move-targetable" : ""}"
          data-node-id="${node.id}"
          style="left:${node.x}px;top:${node.y}px;border-color:${emphasisColor};"
        >
          ${badgeMarkup}
          <span class="node-header">
            <span class="node-name">${node.name}</span>
            <span class="node-dot" style="background:${owner.color};"></span>
          </span>
          <span class="node-stats">
            <span>工 ${node.industry}</span>
            <span>兵 ${node.troops}</span>
          </span>
        </button>
      `;
    }).join("");
  }

  function renderModePanel(selectedNode, selectedPolicy) {
    const faction = getCurrentFaction();
    const capital = getCapitalNode(faction.id);

    if (state.ui.mode === "recruit") {
      const recruitPrice = getRecruitPrice(faction);
      return `
        <div class="selection-card">
          <strong>首都征兵</strong>
          <p class="muted">${capital ? `${capital.name} 当前驻军 ${capital.troops}` : "当前没有首都，无法征兵。"}</p>
          <div class="field-row">
            <input class="number-input numeric" type="number" min="1" value="${state.ui.recruitAmount}" data-input="recruit">
            <button class="inline-button" type="button" data-action="confirm-recruit">确认征兵</button>
          </div>
          <p class="muted">征兵单价 ${formatNumber(recruitPrice)} 元 / 兵。政治点花费 ${formatNumber(getActionCost(1))}。</p>
        </div>
      `;
    }

    if (state.ui.mode === "build") {
      return `
        <div class="selection-card">
          <strong>工业建设</strong>
          <p class="muted">先在地图上选择一个己方节点，再花费 ${formatNumber(getActionCost(getBuildBaseCost(faction)))} 政治点建设 1 点工业。</p>
          <button class="inline-button" type="button" data-action="confirm-build">确认建设</button>
        </div>
        ${selectedNode ? `<div class="selection-card"><strong>当前目标：${selectedNode.name}</strong><p class="muted">${selectedNode.owner === faction.id ? `工业 ${selectedNode.industry} / ${SETTINGS.industryCap}` : "不是己方节点，无法建设。"}</p></div>` : ""}
      `;
    }

    if (state.ui.mode === "policy") {
      return `
        <div class="selection-card">
          <strong>国策推进</strong>
          <p class="muted">每次推进相当于对一个国策投入 1 次政治点。强国策通常需要 3 到 5 次推进才能完成。</p>
          <div class="field-row">
            <button class="inline-button" type="button" data-action="confirm-policy" ${selectedPolicy ? "" : "disabled"}>投入本次国策点数</button>
            <button class="inline-button" type="button" data-action="cancel-mode">返回查看</button>
          </div>
        </div>
        ${selectedPolicy ? renderSelectedPolicyCard(faction, selectedPolicy, selectedNode) : `<div class="selection-card"><strong>未选择国策</strong><p class="muted">请在下方国策树中点击一个可推进的国策。</p></div>`}
      `;
    }

    if (state.ui.mode === "move") {
      const origin = getNode(state.ui.moveOriginId);
      const target = getNode(state.ui.moveTargetId);
      const movable = origin ? getMovableTroops(origin) : 0;
      const remainingMovable = getOwnedNodes(faction.id).reduce((sum, node) => sum + getMovableTroops(node), 0);
      return renderMovementPanel({ origin, target, movable, remainingMovable });
      return `
        <div class="selection-card">
          <strong>调动阶段</strong>
          <p class="muted">本次调动已消耗 ${formatNumber(state.lastMoveCost)} 政治点。先点己方起点，再点相邻目标。</p>
          <button class="inline-button" type="button" data-action="finish-move">结束调动</button>
        </div>
        <div class="selection-card">
          <strong>当前路线</strong>
          <p class="muted">${origin ? `起点：${origin.name}（可移动 ${getMovableTroops(origin)}）` : "起点未选"}${target ? ` · 目标：${target.name}` : ""}</p>
          <div class="field-row">
            <input class="number-input numeric" type="number" min="1" value="${state.ui.moveAmount}" data-input="move" ${origin ? "" : "disabled"}>
            <button class="inline-button" type="button" data-action="confirm-move" ${(origin && target) ? "" : "disabled"}>执行调动</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="selection-card">
        <strong>待命</strong>
        <p class="muted">左侧按钮用于切换行动模式。基础与路线国策都在本页下半部分，进入“推进国策”模式后才能投入政治点。</p>
      </div>
      <div class="selection-card">
        <strong>当前建议</strong>
        <p class="muted">${selectedNode && selectedNode.owner === faction.id ? `你已选中 ${selectedNode.name}，可以拿它做建设目标或给需要选点的国策使用。` : "先点一个己方节点，便于后续操作。"}</p>
      </div>
    `;
  }

  function renderNodeDetails(node) {
    const owner = getFactionById(node.owner);
    const movable = node.owner === getCurrentFaction().id ? getMovableTroops(node) : 0;
    return `
      <div class="selection-card">
        <strong>${node.name}${node.isCapital ? " · 首都" : ""}</strong>
        <p class="muted">${owner.name} 控制</p>
        <div class="panel-grid">
          <div><small>工业值</small><p class="numeric">${node.industry}</p></div>
          <div><small>驻军</small><p class="numeric">${node.troops}</p></div>
          <div><small>可移动兵力</small><p class="numeric">${movable}</p></div>
          <div><small>节点收入</small><p class="numeric">${formatNumber(node.industry)} 元</p></div>
        </div>
      </div>
      <div class="selection-card">
        <strong>邻接节点</strong>
        <div class="adjacency-list">
          ${node.neighbors.map((neighborId) => `<span class="node-tag">${getNode(neighborId).name}</span>`).join("")}
        </div>
      </div>
    `;
  }

  function renderBranchCards(faction, category) {
    return faction.branches[category].map((branch) => {
      const selectedBranchId = faction.selectedRoutes[category];
      const active = selectedBranchId === branch.id;
      const locked = Boolean(selectedBranchId && selectedBranchId !== branch.id);
      const completed = faction.policies.filter((policy) => policy.category === category && policy.branchId === branch.id && isPolicyCompleted(policy)).length;
      const total = faction.policies.filter((policy) => policy.category === category && policy.branchId === branch.id).length;
      return `
        <div class="branch-card ${active ? "active" : ""} ${locked ? "locked" : ""}">
          <strong>${branch.name}</strong>
          <p class="muted">${active ? "已选定路线" : locked ? "被互斥路线锁定" : "尚可选择"}</p>
          <p class="muted">${completed} / ${total} 已完成</p>
        </div>
      `;
    }).join("");
  }

  function renderPolicySection(faction, category, title) {
    const policies = faction.policies.filter((policy) => policy.category === category);
    return `
      <div class="selection-card">
        <strong>${title}</strong>
        <div class="policy-list" style="margin-top:12px;">
          ${policies.map((policy) => renderPolicyCard(faction, policy)).join("")}
        </div>
      </div>
    `;
  }

  function renderPolicyCard(faction, policy) {
    const completed = isPolicyCompleted(policy);
    const available = isPolicyAvailable(faction, policy);
    const selected = state.ui.selectedPolicyId === policy.id;
    const routeLabel = policy.branchName ? `${policy.branchName}` : "通用";
    const stateClass = completed ? "completed" : available ? "available" : "locked";
    return `
      <div class="policy-card ${stateClass}">
        <strong>${policy.name}${selected ? " · 已选中" : ""}</strong>
        <p class="muted">${policy.description}</p>
        <p class="muted">路线：${routeLabel}</p>
        <p class="muted">进度：${policy.currentLevel}/${policy.maxLevel}${policy.prerequisites.length ? ` · 前置 ${policy.prerequisites.map((id) => getPolicyById(faction, id).name).join("、")}` : ""}</p>
        <div class="policy-progress">
          ${Array.from({ length: policy.maxLevel }, (_, index) => `<span class="progress-tick ${index < policy.currentLevel ? "filled" : ""}"></span>`).join("")}
        </div>
        <button class="inline-button" type="button" data-action="select-policy" data-value="${policy.id}" ${(state.ui.mode === "policy" && available) ? "" : "disabled"}>${completed ? "已完成" : available ? "选择推进" : "不可推进"}</button>
      </div>
    `;
  }

  function renderSelectedPolicyCard(faction, policy, selectedNode) {
    const nodeText = getPolicyNodeRequirementText(faction, policy, selectedNode);
    return `
      <div class="selection-card">
        <strong>${policy.name}</strong>
        <p class="muted">${getPolicyNarrative(faction, policy)[0]}</p>
        <p class="muted">当前进度：${policy.currentLevel}/${policy.maxLevel}</p>
        <p class="muted">路线：${policy.branchName || "通用"}</p>
        <p class="muted">${nodeText}</p>
      </div>
    `;
  }

  function renderMoveActionButton() {
    const disabled = state.ui.movementActive || Boolean(state.winnerId);
    const faction = getCurrentFaction();
    const moveCost = faction ? getMoveActionCost(faction) : getActionCost(1);
    return `
      <button class="action-button ${state.ui.mode === "move" ? "active" : ""}" type="button" data-action="start-move" ${disabled ? "disabled" : ""}>
        <span>
          <strong>调动部队</strong>
          <small>进入一个完整的调动阶段，让还未移动过的部队依次转移或发起进攻。</small>
        </span>
        <span class="numeric">花费 ${formatNumber(moveCost)} 政治点</span>
      </button>
    `;
  }

  function renderFocusDetailPanel(faction, policy, selectedNode) {
    if (!policy) {
      return `
        <div class="focus-detail-empty">
          <p class="eyebrow">Focus Dossier</p>
          <h3>等待选择</h3>
          <div class="focus-detail-section">
            <strong>如何查看</strong>
            <p>从左侧国策树大画布中点击任意一个具体国策节点，就会在这里显示该国策的路线定位、前置条件、完成效果和执行说明。</p>
          </div>
          <div class="focus-detail-section">
            <strong>如何推进</strong>
            <p>如果你想真正投入政治点，需要先进入“推进国策”模式。进入后再点树上的节点，就可以在这里直接执行本次推进。</p>
          </div>
        </div>
      `;
    }

    const narratives = getPolicyNarrative(faction, policy);
    const effectLines = getPolicyEffectLines(policy);
    const availability = getPolicyAvailabilityDetail(faction, policy, selectedNode);
    const prerequisites = policy.prerequisites.length
      ? policy.prerequisites.map((id) => getPolicyById(faction, id)?.name).filter(Boolean)
      : ["无前置国策"];
    const actionButton = renderFocusDetailActionButton(faction, policy, availability.canAdvance);

    return `
      <div class="focus-detail-card">
        <div class="focus-detail-title">
          <p class="eyebrow">Focus Dossier</p>
          <h3>${policy.name}</h3>
        </div>

        <div class="focus-detail-tags">
          <span class="tag">${policy.branchName || "基础国策"}</span>
          <span class="tag">${policy.category === "foundation" ? "基础序列" : policy.category === "political" ? "政治路线" : "军事路线"}</span>
          <span class="tag">进度 ${policy.currentLevel}/${policy.maxLevel}</span>
        </div>

        <div class="focus-detail-section">
          <strong>国策介绍</strong>
          <p>${narratives[0]}</p>
          <p>${narratives[1]}</p>
        </div>

        <div class="focus-detail-section">
          <strong>完成效果</strong>
          <ul class="focus-detail-list">
            ${effectLines.map((line) => `<li>${line}</li>`).join("")}
          </ul>
        </div>

        <div class="focus-detail-section">
          <strong>前置条件</strong>
          <ul class="focus-detail-list">
            ${prerequisites.map((name) => `<li>${name}</li>`).join("")}
          </ul>
        </div>

        <div class="focus-detail-section">
          <strong>执行状态</strong>
          <p>${availability.text}</p>
          <p>${getPolicyNodeRequirementText(faction, policy, selectedNode)}</p>
        </div>

        <div class="focus-detail-actions">
          ${actionButton}
        </div>
      </div>
    `;
  }

  function renderFocusDetailActionButton(faction, policy, canAdvance) {
    if (isPolicyCompleted(policy)) {
      return `<button class="inline-button" type="button" disabled>该国策已完成</button>`;
    }
    if (state.ui.mode !== "policy") {
      return `<button class="inline-button" type="button" data-action="set-mode" data-value="policy">进入推进模式</button>`;
    }
    return `<button class="primary-button" type="button" data-action="confirm-policy" ${canAdvance ? "" : "disabled"}>投入本次国策点数</button>`;
  }

  function getPolicyNarrative(faction, policy) {
    const branchLead = policy.branchName
      ? `${policy.name} 属于 ${policy.branchName}。`
      : `${policy.name} 属于国家基础国策序列。`;

    let categoryText = "它主要用于稳住政权底盘，为后续路线和前线行动提供基础资源。";
    if (policy.category === "political") {
      categoryText = `这项国策会把 ${faction.name} 的行政资源和政治动员逐步导向这条路线，让国家机器围绕既定政治选择重组。`;
    }
    if (policy.category === "military") {
      categoryText = `这项国策会改变 ${faction.name} 的军队组织方式、补给结构或战法偏好，直接影响前线推进和守备能力。`;
    }

    const effectLead = getPolicyEffectLines(policy).length
      ? `完成后，你会得到这些结果：${getPolicyEffectLines(policy).join("；")}。`
      : "完成后会产生对应的国家增益。";

    return [branchLead + categoryText, effectLead];
  }

  function getPolicyEffectLines(policy) {
    return policy.effects.map((entry) => {
      switch (entry.type) {
        case "grantMoney":
          return `立即获得 ${entry.value} 元`;
        case "grantPolitical":
          return `立即获得 ${entry.value} 点政治点`;
        case "spawnCapitalTroops":
          return `首都立即获得 ${entry.value} 名步兵`;
        case "capitalIndustry":
          return `首都工业值 +${entry.value}`;
        case "selectedIndustry":
          return `所选己方节点工业值 +${entry.value}`;
        case "nodeIndustry":
          return `${getNode(entry.nodeId)?.name || "指定节点"} 工业值 +${entry.value}`;
        case "modifier":
          return describeModifierEffect(entry.key, entry.value);
        case "rule":
          return entry.key === "canInitiateWar"
            ? entry.value ? "规则改变：可以主动宣战" : "规则改变：暂时不能主动宣战"
            : "获得一项特殊规则";
        default:
          return "获得一项特殊增益";
      }
    });
  }

  function describeModifierEffect(key, value) {
    const percent = `${Math.round(Math.abs(value) * 100)}%`;
    switch (key) {
      case "attack":
        return `永久获得 +${percent} 进攻修正`;
      case "defense":
        return `永久获得 +${percent} 防守修正`;
      case "recruitDiscount":
        return `永久获得 -${percent} 征兵价格`;
      case "upkeepDiscount":
        return `永久获得 -${percent} 步兵维护费`;
      case "passiveMoney":
        return `永久每回合额外获得 ${value} 元`;
      case "passivePolitical":
        return `永久每回合额外获得 ${value} 点政治点`;
      case "buildCostDelta":
        return `永久使建设工业基础政治点消耗 ${value < 0 ? `${value}` : `+${value}`}`;
      default:
        return "永久获得一项国家修正";
    }
  }

  function getPolicyAvailabilityDetail(faction, policy, selectedNode) {
    if (isPolicyCompleted(policy)) {
      return { canAdvance: false, text: "该国策已经完成，不需要继续投入政治点。" };
    }
    if (policy.routeGroup) {
      const selectedRoute = faction.selectedRoutes[policy.routeGroup];
      if (selectedRoute && selectedRoute !== policy.branchId) {
        return { canAdvance: false, text: `你已经锁定了另一条${policy.routeGroup === "political" ? "政治" : "军事"}路线，因此此国策无法继续推进。` };
      }
    }
    const missing = policy.prerequisites
      .map((id) => getPolicyById(faction, id))
      .filter((entry) => entry && !isPolicyCompleted(entry))
      .map((entry) => entry.name);
    if (missing.length) {
      return { canAdvance: false, text: `前置国策尚未完成：${missing.join("、")}。` };
    }
    if (policy.needsOwnedNode && (!selectedNode || selectedNode.owner !== faction.id || selectedNode.industry >= SETTINGS.industryCap)) {
      return { canAdvance: false, text: "这个国策需要先在地图上选中一个可建设的己方节点。"};
    }
    if (state.ui.mode !== "policy") {
      return { canAdvance: false, text: "该国策已满足推进条件，但你还没进入“推进国策”模式。"};
    }
    if (!canAffordPolitical(faction, getActionCost(1))) {
      return { canAdvance: false, text: `政治点不足。当前普通推进需要 ${formatNumber(getActionCost(1))} 点政治点。` };
    }
    return { canAdvance: true, text: `条件已满足。你现在可以对 ${policy.name} 投入本次国策点数。` };
  }

  function getPolicyNodeRequirementText(faction, policy, selectedNode) {
    if (!policy.needsOwnedNode) {
      return "本国策不需要额外指定节点。";
    }
    if (selectedNode && selectedNode.owner === faction.id && selectedNode.industry < SETTINGS.industryCap) {
      return `已指定节点：${selectedNode.name}。完成时会把效果施加到这个节点上。`;
    }
    return "此国策需要先在地图上选中一个工业未满的己方节点。";
  }

  function renderVictoryBanner() {
    const winner = getFactionById(state.winnerId);
    return `
      <div class="banner">
        <strong>战役结束</strong>
        <p>${winner.name} 已统一西俄罗斯。点击“重新开局”可以立即再开一局。</p>
      </div>
    `;
  }

  function renderMovementPanel({ origin, target, movable, remainingMovable }) {
    return `
      <div class="selection-card move-panel-callout">
        <strong>调动阶段</strong>
        <p class="muted">本次调动已消耗 ${formatNumber(state.lastMoveCost)} 政治点。进入后，所有未移动过的士兵都还能各移动一次。</p>
        <p class="muted">当前全军剩余可调动兵力：${remainingMovable}。先点己方节点选中未移动兵力，再点相邻目标格点；如果想改主意，可以再点一次当前目标或用下面的按钮取消重选。</p>
        <button class="inline-button" type="button" data-action="finish-move">结束调动</button>
      </div>
      <div class="selection-card">
        <strong>当前路线</strong>
        <p class="muted">${origin ? `起点：${origin.name}，已自动选中该点全部未移动兵力（${movable}）` : "起点未选择"}${target ? ` · 目标：${target.name}` : ""}</p>
        <div class="move-slider-block">
          <div class="move-slider-head">
            <span>调动兵力</span>
            <strong class="numeric" data-move-output>${origin ? state.ui.moveAmount : 0}${origin ? ` / ${movable}` : ""}</strong>
          </div>
          <input class="move-slider" type="range" min="1" max="${Math.max(1, movable)}" step="1" value="${origin ? state.ui.moveAmount : 1}" data-input="move" ${origin ? "" : "disabled"}>
        </div>
        <div class="move-step-hint">
          <span class="tag ${origin ? "active" : ""}">1. 选起点</span>
          <span class="tag ${target ? "active" : ""}">2. 选目标</span>
          <span class="tag ${(origin && target) ? "active" : ""}">3. 滑条定兵力</span>
        </div>
        <div class="field-row move-command-row">
          <button class="inline-button tactical-button tactical-button-origin" type="button" data-action="clear-move-origin" ${origin ? "" : "disabled"}>
            <span class="tactical-button-text">
              <strong>取消起点</strong>
              <small>重新选择出发节点</small>
            </span>
          </button>
          <button class="inline-button tactical-button tactical-button-target" type="button" data-action="clear-move-target" ${target ? "" : "disabled"}>
            <span class="tactical-button-text">
              <strong>取消目标</strong>
              <small>改选其他可达节点</small>
            </span>
          </button>
          <button class="inline-button tactical-button tactical-button-confirm" type="button" data-action="confirm-move" ${(origin && target) ? "" : "disabled"}>
            <span class="tactical-button-text">
              <strong>执行调动</strong>
              <small>按滑条兵力推进</small>
            </span>
          </button>
        </div>
      </div>
    `;
  }

  function renderFactionChip(faction) {
    const active = faction.id === getCurrentFaction().id;
    const nodes = getOwnedNodes(faction.id).length;
    return `
      <div class="faction-chip" style="${active ? "border-color: rgba(224, 205, 152, 0.56);" : ""}">
        <span class="swatch" style="background:${faction.color};"></span>
        <div>
          <strong>${faction.name}${active ? " · 当前" : ""}</strong>
          <p class="muted">${faction.eliminated ? "已灭亡" : `${nodes} 节点 · ${getFactionTroops(faction.id)} 兵`}</p>
        </div>
        <span class="route-tag">${faction.eliminated ? "出局" : "存活"}</span>
      </div>
    `;
  }

  function renderActionButton(mode, title, cost, description) {
    const disabled = state.ui.movementActive || Boolean(state.winnerId);
    return `
      <button class="action-button ${state.ui.mode === mode ? "active" : ""}" type="button" data-action="set-mode" data-value="${mode}" ${disabled ? "disabled" : ""}>
        <span>
          <strong>${title}</strong>
          <small>${description}</small>
        </span>
        <span class="numeric">${cost}</span>
      </button>
    `;
  }

  function renderMoveActionButton() {
    const disabled = state.ui.movementActive || Boolean(state.winnerId);
    return `
      <button class="action-button ${state.ui.mode === "move" ? "active" : ""}" type="button" data-action="start-move" ${disabled ? "disabled" : ""}>
        <span>
          <strong>移动步兵</strong>
          <small>开启一整个调动阶段，让所有未移动步兵都可以各移动 1 次。</small>
        </span>
        <span class="numeric">花费 ${formatNumber(getActionCost(1))} 政治点</span>
      </button>
    `;
  }

  function renderStatCard(label, value, subline) {
    return `
      <div class="stat-card">
        <p class="stat-label">${label}</p>
        <p class="stat-value">${value}</p>
        <p class="muted">${subline}</p>
      </div>
    `;
  }

  function renderMoveActionButton() {
    const disabled = state.ui.movementActive || Boolean(state.winnerId);
    const faction = getCurrentFaction();
    const moveCost = faction ? getMoveActionCost(faction) : getActionCost(1);
    return `
      <button class="action-button ${state.ui.mode === "move" ? "active" : ""}" type="button" data-action="start-move" ${disabled ? "disabled" : ""}>
        <span>
          <strong>调动部队</strong>
          <small>进入一个完整的调动阶段，让还未移动过的部队依次转移或发起进攻。</small>
        </span>
        <span class="numeric">花费 ${formatNumber(moveCost)} 政治点</span>
      </button>
    `;
  }

  function modeLabel(mode) {
    switch (mode) {
      case "recruit":
        return "首都征兵";
      case "build":
        return "工业建设";
      case "policy":
        return "国策推进";
      case "move":
        return state.ui.movementActive ? "调动阶段进行中" : "准备调动";
      default:
        return "查看模式";
    }
  }

  function countCompletedPolicies(faction) {
    return faction.policies.filter((policy) => isPolicyCompleted(policy)).length;
  }

  function getBranchName(faction, category, branchId) {
    return faction.branches[category].find((branch) => branch.id === branchId)?.name || "未知路线";
  }

  function isPolicyAvailable(faction, policy) {
    if (!policy || isPolicyCompleted(policy)) {
      return false;
    }
    if (policy.routeGroup) {
      const selected = faction.selectedRoutes[policy.routeGroup];
      if (selected && selected !== policy.branchId) {
        return false;
      }
    }
    return policy.prerequisites.every((id) => isPolicyCompleted(getPolicyById(faction, id)));
  }

  function isPolicyCompleted(policy) {
    return Boolean(policy) && policy.currentLevel >= policy.maxLevel;
  }

  function getActionCost(baseCost, options = {}) {
    const minCost = Number.isFinite(options.minCost) ? options.minCost : 1;
    return Math.max(minCost, baseCost + state.actionsTaken);
  }

  function getMoveBaseCost(faction) {
    return Math.max(0, 1 + (faction?.modifiers?.moveBaseCostDelta || 0));
  }

  function getMoveActionCost(faction) {
    return getActionCost(getMoveBaseCost(faction), { minCost: 0 });
  }

  function getRecruitPrice(faction) {
    return SETTINGS.recruitCost * (1 - faction.modifiers.recruitDiscount);
  }

  function getBuildBaseCost(faction) {
    return Math.max(1, SETTINGS.baseBuildCost + faction.modifiers.buildCostDelta);
  }

  function getFactionIncome(factionId) {
    const faction = getFactionById(factionId);
    return getOwnedNodes(factionId).reduce((sum, node) => sum + node.industry, 0) + faction.modifiers.passiveMoney;
  }

  function getFactionUpkeep(factionId) {
    const faction = getFactionById(factionId);
    const upkeepPerTroop = SETTINGS.troopUpkeep * (1 - faction.modifiers.upkeepDiscount);
    return getFactionTroops(factionId) * upkeepPerTroop;
  }

  function getFactionTroops(factionId) {
    return getOwnedNodes(factionId).reduce((sum, node) => sum + node.troops, 0);
  }

  function getCurrentFaction() {
    return state.factions[state.currentFactionIndex];
  }

  function getFactionById(factionId) {
    return state.factions.find((faction) => faction.id === factionId);
  }

  function getAliveFactionIds() {
    return state.factions.filter((faction) => !faction.eliminated).map((faction) => faction.id);
  }

  function getNode(nodeId) {
    return state.nodes.find((node) => node.id === nodeId);
  }

  function getSelectedNode() {
    return state.ui.selectedNodeId ? getNode(state.ui.selectedNodeId) : null;
  }

  function getOwnedNodes(factionId) {
    return state.nodes.filter((node) => node.owner === factionId);
  }

  function getCapitalNode(factionId) {
    return state.nodes.find((node) => node.owner === factionId && node.isCapital) || null;
  }

  function getPolicyById(faction, policyId) {
    return faction.policies.find((policy) => policy.id === policyId) || null;
  }

  function isPotentialMoveOrigin(node, factionId) {
    return Boolean(node && node.owner === factionId && getMovableTroops(node) > 0);
  }

  function isValidMoveTarget(originId, targetId, factionId) {
    if (!originId || !targetId || originId === targetId || !isAdjacent(originId, targetId)) {
      return false;
    }
    const target = getNode(targetId);
    return Boolean(target) && (target.owner === factionId || !areAllied(factionId, target.owner));
  }

  function setMovementOrigin(nodeId) {
    state.ui.moveOriginId = nodeId;
    if (!isValidMoveTarget(nodeId, state.ui.moveTargetId, getCurrentFaction().id)) {
      state.ui.moveTargetId = null;
    }
    syncMoveAmountToOrigin(getMovableTroops(getNode(nodeId)));
  }

  function syncMoveAmountToOrigin(preferredValue = state.ui.moveAmount) {
    const origin = getNode(state.ui.moveOriginId);
    const movable = origin ? getMovableTroops(origin) : 0;
    if (movable <= 0) {
      state.ui.moveAmount = 1;
      return 0;
    }
    state.ui.moveAmount = Math.max(1, Math.min(movable, clampNumber(preferredValue, movable)));
    return movable;
  }

  function findFirstMovableOriginId(factionId) {
    return getOwnedNodes(factionId)
      .filter((node) => getMovableTroops(node) > 0)
      .sort((left, right) => {
        const pressureDelta = getEnemyNeighborCount(right.id, factionId) - getEnemyNeighborCount(left.id, factionId);
        if (pressureDelta !== 0) {
          return pressureDelta;
        }
        if (left.isCapital !== right.isCapital) {
          return left.isCapital ? -1 : 1;
        }
        return right.troops - left.troops;
      })[0]?.id || null;
  }

  function getMovableTroops(node) {
    return Math.max(0, node.troops - node.movedTroops);
  }

  function hasMovableTroops(factionId) {
    return getOwnedNodes(factionId).some((node) => getMovableTroops(node) > 0);
  }

  function canAffordPolitical(faction, cost) {
    return faction.political + 0.0001 >= cost;
  }

  function isAdjacent(leftId, rightId) {
    const leftNode = getNode(leftId);
    return leftNode ? leftNode.neighbors.includes(rightId) : false;
  }

  function clampNumber(value, fallback = 1) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return fallback;
    }
    return Math.floor(parsed);
  }

  function formatNumber(value) {
    const rounded = Math.round(value * 100) / 100;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  }

  function areAllied(leftFactionId, rightFactionId) {
    const leftFaction = getFactionById(leftFactionId);
    const rightFaction = getFactionById(rightFactionId);
    return Boolean(leftFaction && rightFaction && leftFaction.team > 0 && leftFaction.team === rightFaction.team);
  }

  function getEnemyNeighborCount(nodeId, factionId) {
    const node = getNode(nodeId);
    if (!node) {
      return 0;
    }
    return node.neighbors.filter((neighborId) => {
      const ownerId = getNode(neighborId)?.owner;
      return ownerId && ownerId !== factionId && !areAllied(factionId, ownerId);
    }).length;
  }

  function getControllerLabel(faction) {
    if (faction.controller === "ai") {
      return `AI / ${faction.aiDifficulty === "easy" ? "简单" : faction.aiDifficulty === "hard" ? "困难" : "标准"}`;
    }
    if (faction.controller === "closed") {
      return "中立";
    }
    return "人类玩家";
  }

  function getWinnerLabel() {
    if (!state.winnerId) {
      return "";
    }
    if (state.winnerTeam) {
      return `队伍 ${state.winnerTeam} 胜利`;
    }
    return `${getFactionById(state.winnerId)?.name || "未知势力"} 胜利`;
  }

  function updateWinner() {
    const aliveFactions = state.factions.filter((faction) => !faction.eliminated);
    if (aliveFactions.length === 1) {
      if (state.winnerId !== aliveFactions[0].id || state.winnerTeam !== aliveFactions[0].team) {
        state.winnerId = aliveFactions[0].id;
        state.winnerTeam = aliveFactions[0].team || null;
        log(`${aliveFactions[0].name} 统一了西俄罗斯，战役结束。`);
      }
      return;
    }

    const aliveKeys = new Set(aliveFactions.map((faction) => faction.team > 0 ? `team:${faction.team}` : `faction:${faction.id}`));
    if (aliveKeys.size === 1 && aliveFactions[0]?.team > 0) {
      if (state.winnerTeam !== aliveFactions[0].team) {
        state.winnerId = aliveFactions[0].id;
        state.winnerTeam = aliveFactions[0].team;
        log(`队伍 ${aliveFactions[0].team} 完成了西俄罗斯统一。`);
      }
      return;
    }

    state.winnerId = null;
    state.winnerTeam = null;
  }

  function getDisbandPriority(node, factionId) {
    const borderedByEnemy = node.neighbors.some((neighborId) => {
      const ownerId = getNode(neighborId)?.owner;
      return ownerId && ownerId !== factionId && !areAllied(factionId, ownerId);
    });
    if (!node.isCapital && !borderedByEnemy) {
      return 0;
    }
    if (!node.isCapital) {
      return 1;
    }
    return 2;
  }

  function render() {
    landingScreen.innerHTML = renderLandingScreen(getLandingModel());
    landingScreen.classList.toggle("hidden", state.ui.gameStarted);
    document.body.classList.toggle("focus-mode", state.ui.currentScreen === "focus" && state.ui.gameStarted);
    viewTabs.innerHTML = renderViewTabs(state.ui.currentScreen, state.ui.mode);
    renderStatusStrip();
    renderLeftPanel();
    renderCenterPanel();
    renderRightPanel();
    endTurnButton.disabled = Boolean(state.winnerId) || !state.ui.gameStarted || getCurrentFaction()?.controller === "ai";
    endTurnButton.textContent = state.winnerId ? "战役结束" : state.ui.movementActive ? "调动中" : "结束回合";
    resetButton.disabled = !state.ui.gameStarted;
  }

  function renderStatusStrip() {
    const faction = getCurrentFaction();
    if (!faction) {
      statusStrip.innerHTML = "";
      return;
    }

    const income = getFactionIncome(faction.id);
    const upkeep = getFactionUpkeep(faction.id);
    const currentActionCost = getActionCost(1);
    statusStrip.innerHTML = `
      ${renderStatCard("当前回合", `${state.round} / ${faction.name}`, `${getControllerLabel(faction)} · 已执行 ${state.actionsTaken} 次行动`)}
      ${renderStatCard("资金", `${formatNumber(faction.money)} 元`, `${formatNumber(income)} 收入 / ${formatNumber(upkeep)} 维护`)}
      ${renderStatCard("政治点", `${formatNumber(faction.political)} 点`, `下一次普通行动需要 ${formatNumber(currentActionCost)} 点`)}
      ${renderStatCard("局势", state.winnerId ? getWinnerLabel() : `${getAliveFactionIds().length} 个势力仍在作战`, state.ui.movementActive ? "当前处于调动阶段" : "等待下一次行动")}
    `;
  }

  function renderLeftPanel() {
    const faction = getCurrentFaction();
    if (!faction) {
      leftPanel.innerHTML = "";
      return;
    }

    const borderNodes = getOwnedNodes(faction.id).filter((node) => getEnemyNeighborCount(node.id, faction.id) > 0).length;
    leftPanel.innerHTML = `
      <section class="panel-section">
        <div class="section-title">
          <h3>当前国家</h3>
          <span class="tag">${getControllerLabel(faction)}${faction.team > 0 ? ` · 队伍 ${faction.team}` : ""}</span>
        </div>
        <div class="selection-card">
          <strong>${faction.name}</strong>
          <p class="muted">${faction.positionName || "战区出生位"} · ${getOwnedNodes(faction.id).length} 个节点 · ${getFactionTroops(faction.id)} 名步兵</p>
          <div class="panel-grid">
            <div><small>进攻修正</small><p class="numeric">+${Math.round(faction.modifiers.attack * 100)}%</p></div>
            <div><small>防御修正</small><p class="numeric">+${Math.round(faction.modifiers.defense * 100)}%</p></div>
            <div><small>前线节点</small><p class="numeric">${borderNodes}</p></div>
            <div><small>完成国策</small><p class="numeric">${countCompletedPolicies(faction)}</p></div>
          </div>
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>指挥命令</h3>
          <small class="muted">更像钢铁雄心的主指挥面板</small>
        </div>
        <div class="action-list">
          ${renderActionButton("recruit", "征兵", `花费 ${formatNumber(getActionCost(1))} 政治点`, "在首都征募部队，资金直接换取兵力")}
          ${renderMoveActionButton()}
          ${renderActionButton("policy", "推进国策", `花费 ${formatNumber(getActionCost(1))} 政治点`, "会自动切入国策树界面，再点击具体国策节点")}
          ${renderActionButton("build", "建设工业", `花费 ${formatNumber(getActionCost(getBuildBaseCost(faction)))} 政治点`, "选择己方节点提升工业值")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>路线锁定</h3>
          <small class="muted">路线只在国策树中选择和推进</small>
        </div>
        <div class="selection-card">
          <strong>政治路线</strong>
          <p class="muted">${faction.selectedRoutes.political ? getBranchName(faction, "political", faction.selectedRoutes.political) : "尚未锁定"}</p>
          <strong style="margin-top:12px;">军事路线</strong>
          <p class="muted">${faction.selectedRoutes.military ? getBranchName(faction, "military", faction.selectedRoutes.military) : "尚未锁定"}</p>
        </div>
      </section>
    `;
  }

  function renderRightPanel() {
    const faction = getCurrentFaction();
    const selectedNode = getSelectedNode();
    const selectedPolicy = faction ? getPolicyById(faction, state.ui.selectedPolicyId) : null;

    if (state.ui.currentScreen === "focus") {
      rightPanel.innerHTML = "";
      return;
    }
    if (!faction) {
      rightPanel.innerHTML = "";
      return;
    }

    rightPanel.innerHTML = `
      ${state.winnerId ? renderVictoryBanner() : ""}

      <section class="panel-section">
        <div class="section-title">
          <h3>节点详情</h3>
          <small class="muted">${selectedNode ? "地图选中的目标节点" : "未选择节点"}</small>
        </div>
        ${selectedNode ? renderNodeDetails(selectedNode) : `<div class="selection-card"><strong>等待选择</strong><p class="muted">先在地图上点一个节点，再进行建设、调动或查看战况。</p></div>`}
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>作战面板</h3>
          <small class="muted">${modeLabel(state.ui.mode)}</small>
        </div>
        ${renderModePanel(selectedNode, selectedPolicy)}
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>战区态势</h3>
          <small class="muted">${getAliveFactionIds().length} 个势力仍在作战</small>
        </div>
        <div class="faction-list">
          ${state.factions.map((entry) => renderFactionChip(entry)).join("")}
        </div>
      </section>

      <section class="panel-section">
        <div class="section-title">
          <h3>战报</h3>
          <small class="muted">最近 12 条</small>
        </div>
        <div class="log-list">
          ${state.log.slice(0, 12).map((entry) => `<div class="log-item">${entry}</div>`).join("")}
        </div>
      </section>
    `;
  }

  function renderModePanel(selectedNode, selectedPolicy) {
    const faction = getCurrentFaction();
    const capital = getCapitalNode(faction.id);

    if (state.ui.mode === "recruit") {
      const recruitPrice = getRecruitPrice(faction);
      return `
        <div class="selection-card">
          <strong>首都征兵</strong>
          <p class="muted">${capital ? `${capital.name} 当前驻军 ${capital.troops}` : "当前没有首都，无法征兵。"}</p>
          <div class="field-row">
            <input class="number-input numeric" type="number" min="1" value="${state.ui.recruitAmount}" data-input="recruit">
            <button class="inline-button" type="button" data-action="confirm-recruit">确认征兵</button>
          </div>
          <p class="muted">每名步兵花费 ${formatNumber(recruitPrice)} 资金，另需 ${formatNumber(getActionCost(1))} 政治点。</p>
        </div>
      `;
    }

    if (state.ui.mode === "build") {
      return `
        <div class="selection-card">
          <strong>工业建设</strong>
          <p class="muted">先在地图上选择己方节点，再花费 ${formatNumber(getActionCost(getBuildBaseCost(faction)))} 政治点完成建设。</p>
          <button class="inline-button" type="button" data-action="confirm-build">确认建设</button>
        </div>
        ${selectedNode ? `<div class="selection-card"><strong>当前目标：${selectedNode.name}</strong><p class="muted">${selectedNode.owner === faction.id ? `工业 ${selectedNode.industry} / ${SETTINGS.industryCap}` : "这不是己方节点，无法建设。"}</p></div>` : ""}
      `;
    }

    if (state.ui.mode === "policy") {
      return `
        <div class="selection-card">
          <strong>国策推进</strong>
          <p class="muted">现在必须先打开国策树，再点击具体国策节点。侧边栏不再直接列出可点击国策。</p>
          <div class="field-row">
            <button class="inline-button" type="button" data-action="set-screen" data-value="focus">打开国策树</button>
            <button class="inline-button" type="button" data-action="cancel-mode">退出推进模式</button>
          </div>
        </div>
        ${selectedPolicy ? renderSelectedPolicyCard(faction, selectedPolicy, selectedNode) : `<div class="selection-card"><strong>尚未选择国策</strong><p class="muted">进入国策树后点击一个可推进的节点，这里会显示其摘要。</p></div>`}
      `;
    }

    if (state.ui.mode === "move") {
      const origin = getNode(state.ui.moveOriginId);
      const target = getNode(state.ui.moveTargetId);
      const movable = origin ? getMovableTroops(origin) : 0;
      const remainingMovable = getOwnedNodes(faction.id).reduce((sum, node) => sum + getMovableTroops(node), 0);
      return renderMovementPanel({ origin, target, movable, remainingMovable });
      return `
        <div class="selection-card">
          <strong>调动阶段</strong>
          <p class="muted">本次调动已消耗 ${formatNumber(state.lastMoveCost)} 政治点。先点己方起点，再点相邻目标。</p>
          <button class="inline-button" type="button" data-action="finish-move">结束调动</button>
        </div>
        <div class="selection-card">
          <strong>当前路线</strong>
          <p class="muted">${origin ? `起点：${origin.name}（可移动 ${getMovableTroops(origin)}）` : "起点未选择"}${target ? ` · 目标：${target.name}` : ""}</p>
          <div class="field-row">
            <input class="number-input numeric" type="number" min="1" value="${state.ui.moveAmount}" data-input="move" ${origin ? "" : "disabled"}>
            <button class="inline-button" type="button" data-action="confirm-move" ${(origin && target) ? "" : "disabled"}>执行调动</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="selection-card">
        <strong>待命</strong>
        <p class="muted">左侧是主指挥动作。若要推进国策，请先点击“推进国策”，系统会直接切入国策树界面。</p>
      </div>
      <div class="selection-card">
        <strong>当前建议</strong>
        <p class="muted">${selectedNode && selectedNode.owner === faction.id ? `你已选中 ${selectedNode.name}，它可以作为建设目标，或用于需要指定节点的国策效果。` : "先在地图上选中一个己方节点，后续操作会更顺手。"}</p>
      </div>
    `;
  }

  function renderVictoryBanner() {
    return `
      <div class="banner">
        <strong>战役结束</strong>
        <p>${getWinnerLabel()}。点击“重新开局”可以按当前房间配置立即再开一局。</p>
      </div>
    `;
  }

  function renderFactionChip(faction) {
    const active = faction.id === getCurrentFaction()?.id;
    const nodes = getOwnedNodes(faction.id).length;
    return `
      <div class="faction-chip" style="${active ? "border-color: rgba(224, 205, 152, 0.56);" : ""}">
        <span class="swatch" style="background:${faction.color};"></span>
        <div>
          <strong>${faction.name}${active ? " · 当前" : ""}</strong>
          <p class="muted">${faction.eliminated ? "已出局" : `${getControllerLabel(faction)} · ${nodes} 节点 · ${getFactionTroops(faction.id)} 部队${faction.team > 0 ? ` · 队伍 ${faction.team}` : ""}`}</p>
        </div>
        <span class="route-tag">${faction.eliminated ? "失势" : "在场"}</span>
      </div>
    `;
  }

  function renderMoveActionButton() {
    const disabled = state.ui.movementActive || Boolean(state.winnerId);
    return `
      <button class="action-button ${state.ui.mode === "move" ? "active" : ""}" type="button" data-action="start-move" ${disabled ? "disabled" : ""}>
        <span>
          <strong>调动部队</strong>
          <small>进入一个完整的调动阶段，让还未移动过的部队依次转移或发起攻击。</small>
        </span>
        <span class="numeric">花费 ${formatNumber(getActionCost(1))} 政治点</span>
      </button>
    `;
  }

  function modeLabel(mode) {
    switch (mode) {
      case "recruit":
        return "首都征兵";
      case "build":
        return "工业建设";
      case "policy":
        return "国策推进";
      case "move":
        return state.ui.movementActive ? "调动阶段进行中" : "准备调动";
      default:
        return "查看模式";
    }
  }

  function renderFocusDetailPanel(faction, policy, selectedNode) {
    if (!policy) {
      return `
        <div class="focus-detail-empty">
          <p class="eyebrow">Focus Dossier</p>
          <h3>等待选择</h3>
          <div class="focus-detail-section">
            <strong>如何查看</strong>
            <p>点击左侧国策树里的任意节点，就会在这里显示该国策的路线定位、前置条件、完成效果和执行说明。</p>
          </div>
          <div class="focus-detail-section">
            <strong>如何推进</strong>
            <p>如果你想真的投入政治点，需要先进入“推进国策”模式；进入后再点树上的节点，就能直接在这里执行本次推进。</p>
          </div>
        </div>
      `;
    }

    const narratives = getPolicyNarrative(faction, policy);
    const effectLines = getPolicyEffectLines(policy);
    const availability = getPolicyAvailabilityDetail(faction, policy, selectedNode);
    const prerequisites = policy.prerequisites.length
      ? policy.prerequisites.map((id) => getPolicyById(faction, id)?.name).filter(Boolean)
      : ["无前置国策"];
    const actionButton = renderFocusDetailActionButton(faction, policy, availability.canAdvance);

    return `
      <div class="focus-detail-card">
        <div class="focus-detail-title">
          <p class="eyebrow">Focus Dossier</p>
          <h3>${policy.name}</h3>
        </div>

        <div class="focus-detail-tags">
          <span class="tag">${policy.branchName || "基础国策"}</span>
          <span class="tag">${policy.categoryLabel || getCategoryLabel(policy.category)}</span>
          <span class="tag">进度 ${policy.currentLevel}/${policy.maxLevel}</span>
        </div>

        <div class="focus-detail-section">
          <strong>国策介绍</strong>
          <p>${narratives[0]}</p>
          <p>${narratives[1]}</p>
        </div>

        <div class="focus-detail-section">
          <strong>完成效果</strong>
          <ul class="focus-detail-list">
            ${effectLines.map((line) => `<li>${line}</li>`).join("")}
          </ul>
        </div>

        <div class="focus-detail-section">
          <strong>前置条件</strong>
          <ul class="focus-detail-list">
            ${prerequisites.map((name) => `<li>${name}</li>`).join("")}
          </ul>
        </div>

        <div class="focus-detail-section">
          <strong>执行状态</strong>
          <p>${availability.text}</p>
          <p>${getPolicyNodeRequirementText(faction, policy, selectedNode)}</p>
        </div>

        <div class="focus-detail-actions">
          ${actionButton}
        </div>
      </div>
    `;
  }

  function getPolicyEffectLines(policy) {
    return policy.effects.map((entry) => {
      switch (entry.type) {
        case "grantMoney":
          return `立即获得 ${entry.value} 元`;
        case "grantPolitical":
          return `立即获得 ${entry.value} 点政治点`;
        case "spawnCapitalTroops":
          return `首都立即获得 ${entry.value} 名步兵`;
        case "capitalIndustry":
          return `首都工业值 +${entry.value}`;
        case "selectedIndustry":
          return `所选己方节点工业值 +${entry.value}`;
        case "nodeIndustry":
          return `${getNode(entry.nodeId)?.name || "指定节点"} 工业值 +${entry.value}`;
        case "modifier":
          return describeModifierEffect(entry.key, entry.value);
        case "rule":
          return entry.key === "canInitiateWar"
            ? entry.value ? "规则改变：可以主动宣战" : "规则改变：暂时不能主动宣战"
            : "获得一项特殊规则";
        default:
          return "获得一项特殊增益";
      }
    });
  }

  function describeModifierEffect(key, value) {
    const percent = `${Math.round(Math.abs(value) * 100)}%`;
    switch (key) {
      case "attack":
        return `永久获得 +${percent} 进攻修正`;
      case "defense":
        return `永久获得 +${percent} 防御修正`;
      case "recruitDiscount":
        return `永久获得 -${percent} 征兵价格`;
      case "upkeepDiscount":
        return `永久获得 -${percent} 步兵维护费`;
      case "passiveMoney":
        return `永久每回合额外获得 ${value} 元`;
      case "passivePolitical":
        return `永久每回合额外获得 ${value} 点政治点`;
      case "buildCostDelta":
        return `永久使建设工业的基础政治点消耗 ${value < 0 ? `${value}` : `+${value}`}`;
      case "moveBaseCostDelta":
        return `永久使全军调动的基础政治点消耗 ${value < 0 ? `${value}` : `+${value}`}（最低到 0）`;
      case "firstAttackDamageBonus":
        return `永久使每回合第一次进攻伤害 +${value}`;
      case "autoCapitalTroops":
        return `永久使回合开始时在首都自动征募 ${value} 名步兵`;
      default:
        return "永久获得一项国家修正";
    }
  }

  function log(message) {
    state.log.unshift(message);
    state.log = state.log.slice(0, 80);
  }
})();

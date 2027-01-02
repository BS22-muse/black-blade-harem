// 10-5-7（承接 10-5-6；原 10-5-4 模組化）
// data_core.js — 集中配置（根目錄，與 index.html 同層）：版本/樓層/怪物領主/角色/武器道具/商店 NPC/成就與平衡層（由 10-5-3 託管單檔 bundle data_core 區段拆出，數值不改）。
// story 匯入 ./data/story/main_f6_10.js、./data/story/main_f11_20.js；成就函式引用 S/showPanel 等形成循環相依，載入順序見 main.js 守衛註解。

import { MAIN_QUESTS_F6_10 } from './data/story/main_f6_10.js?v=step8-1230';
import { NPC_INFO_MATERIALS_F11_20, BOSSES_F11_20, BOSS_DROPS_F11_20, CHARACTER_STORIES, FLOOR_CONFIG_F11_20, FLOOR_THEMES_F11_20, ITEMS_F11_20, MAIN_QUESTS_F11_20, MONSTERS_F11_20, SIDE_QUESTS } from './data/story/main_f11_20.js?v=step8-1230';
import { S } from './engine_core.js?v=step8-1230';
import { closePanel, logMsg, showPanel, upgradeTier } from './ui_core.js?v=step8-1230';
import { addItem, equipPower, forgeMaxLv, maxHp } from './gameplay_core.js?v=step8-1230';

/* ===== STEP7 DV/GM 封鎖（PM 選案，2026-12-30）=====
   ENABLE_DV_GM=false 為正式版預設總開關：false 時 DV 面板不生成（DOM 無節點）、
   GM 函式入口全數拒絕、聊天密技失效、window.__game 不暴露 GM、URL/localStorage 無法喚出。
   開發版保留方式：將本旗標改 true 後，仍須 localStorage bbh_dv_gm_dev_v1=1 且 URL 帶 ?dv=1
   雙條件同時成立才啟用（預設關）；任一條件缺失即正式版行為。不動存檔/CRC32/數值。 */
var ENABLE_DV_GM = false;
var DV_GM_DEV_KEY = "bbh_dv_gm_dev_v1";
function dvGmEnabled() {
  if (!ENABLE_DV_GM) return false;
  try {
    return localStorage.getItem(DV_GM_DEV_KEY) === "1" && /(?:^|[?&])dv=1(?:&|$)/.test(location.search || "");
  } catch (e) { return false; }
}
var CONFIG = {
  TILE_W: 64,
  TILE_H: 32,
  MAX_FLOOR: 20,
  PLAYABLE_FLOOR: 20,
  FLOOR_RULES: { 1: "SAFE", 2: "SAFE", 3: "SAFE", 4: "SAFE", 5: "SAFE", 6: "SAFE", 7: "SAFE", 8: "SAFE", 9: "SAFE", 10: "SAFE", 11: "SAFE", 12: "SAFE", 13: "SAFE", 14: "SAFE", 15: "DROP_EQUIP", 16: "DROP_EQUIP", 17: "DROP_EQUIP", 18: "PERMADEATH", 19: "PERMADEATH", 20: "PERMADEATH" },
  SAVE_KEY: "bbh_stage2_save_v1",
  DEATH_KEY: "bbh_stage2_death_v1",
  ASSETS: { player: "", slime: "" }
};
var VERSION_INFO = {"version":"3-7-13","build":"3-7-13","label":"3-7-13","summary":"《黑刀》3-7-13：主線討伐免重打、打完王雙傳送門自選、首領技能配額與召喚、狂暴攻擊提升。","highlights":["3-7-13：先打王再推進主線不必重打；打完王留在原地，下一層／本層城鎮傳送門自選；首領技能依樓層配額補齊並新增召喚本層野外怪，狂暴後攻擊 x1.4 且一般＋狂暴技能同時可用","3-7-12：主線 kill/collect 任務怪刷怪場景對齊（迷宮/野外都刷得到）、夜影暫用刺客圖","3-7-11：夜鈴團改名＋野外效能＋手冊/成就浮層＋地標 fallback","3-7-10：左邊任務列表列出主線/支線/人物等已接未解完任務","3-7-9：緹娜的商隊房屋改放情報官夜月薰旁的房屋，專屬商隊房子圖","3-7-9：嘟嘟滾地四幀頭都往右、每幀 450ms 慢滾"],"changelog":[{"build":"3-7-13","note":"修正主線最後可能要打兩次王（已討伐記錄推進到討伐步驟自動計入）；打完王不自動傳送，開啟下一層與本層城鎮雙傳送門自選（第 20 層只開城鎮門）；首領技能配額 F1-5 一般2+狂暴1、F6-10 一般3+狂暴1、F11-15 一般4+狂暴2、F16-20 一般5+狂暴2，另加不計配額的召喚技能（召喚該層野外怪各一隻）；狂暴（HP 25% 以下）攻擊 x1.4，一般與狂暴技能同時可用、各自冷卻"},{"build":"3-7-12","note":"修正第 6 層迷宮任務刷不到發條自爆偶等主線任務怪場景不一致（共 10 處任務目標、9 種怪改為野外與迷宮都刷）；鈴鐺旅人・夜影暫用影縫忍殺者圖"},{"build":"3-7-11","note":"夜鈴團改名（相關稱呼全面更名）；野外打怪效能優化；冒險手冊與成就離開/關閉浮層不再遮字；地標圖載入失敗改走幾何地標防 404"},{"build":"3-7-10","note":"左邊任務列表顯示所有已接未解完任務（主線/支線/人物羈絆/情報/祈願/新年）"},{"build":"3-7-9","note":"商隊房屋移至情報官旁＋商隊房子圖；嘟嘟滾地四幀朝右、450ms/幀"},{"build":"3-7-8","note":"迷宮篇最終紀念照收錄相簿（F3 假寶箱清場後解鎖）"},{"build":"3-7-7","note":"嘟嘟篇最終章紀念照收錄相簿（F8 轉交後解鎖）"},{"build":"3-7-6","note":"F3 夜鈴團短劇、假寶箱封閉房與 F3–F20 雙寶箱"},{"build":"3-7-5","note":"嘟嘟狀態機、商隊房屋駐點與 F8 交接定位"},{"build":"3-7-4","note":"語氣卡、嘟嘟移交緹娜、互動預留與文案去重"},{"build":"3-7-3","note":"文案微穿幫修正；旗標拼字整理（舊存檔相容）"},{"build":"3-7-2","note":"去梗殘留清理；角色劇情對齊；沙灘篇銜接錨點"},{"build":"3-7-1","note":"第 3～20 層主線順稿；稱呼、戰技用語與領主名稱統一"},{"build":"3-7","note":"前三層主線劇情改寫與領主更名；開場流程整理；版本資訊精簡玩家版"},{"build":"3-6-13","note":"站立造型與新年套裝圖修正；地圖邊緣顯示修正"},{"build":"3-6-12","note":"版本資訊移入系統選單"},{"build":"3-6-11","note":"祈願少女新圖；情報 NPC 夜月薰；嘟嘟動畫修正"},{"build":"3-6-10","note":"主線追蹤標示樓層；回報與進度順序修正；拍照先秀紀念卡"},{"build":"3-6-9","note":"七位夥伴新年圖定版；紀念相簿精簡"}]};
var CAPE_COLORS = { deepBlue: { name: "深藍披風", hex: "#1d3f8e" }, crimson: { name: "赤紅披風", hex: "#a51f2d" }, emerald: { name: "翠綠披風", hex: "#177245" } };
var ONBOARDING_FLOW = { beamMs: 2800, defaultName: "無名先鋒者", maxNameLen: 12, capeColors: Object.keys(CAPE_COLORS), initial: { charId: "NOVICE", weaponId: "WPN_TRAINING_SWORD", col: 100, potions: 3 } };
var FLOOR_CONFIG = {
  1: { floor: 1, name: "啟程之層", town: "金山街", field: "翡翠原野", rule: "SAFE", playable: true },
  2: { floor: 2, name: "風車之層", town: "風之谷村", field: "碧風草原", rule: "SAFE", playable: true },
  3: { floor: 3, name: "迷霧之層", town: "霧隱之森", field: "精靈古林", rule: "SAFE", playable: true },
  4: { floor: 4, name: "水都之層", town: "水鏡之都", field: "運河水道", rule: "SAFE", playable: true },
  5: { floor: 5, name: "遺跡之層", town: "星落廢都", field: "黃昏荒原", rule: "SAFE", playable: true },
  6: { floor: 6, name: "齒輪之層", town: "機巧城", field: "蒸汽迴廊", rule: "SAFE", playable: true },
  7: { floor: 7, name: "鬥技之層", town: "紅砂鎮", field: "炎砂鬥技場", rule: "SAFE", playable: true },
  8: { floor: 8, name: "霜雪之層", town: "白銀驛站", field: "永冬雪原", rule: "SAFE", playable: true },
  9: { floor: 9, name: "蒼翠之層", town: "翠綠前哨", field: "雙子精靈森", rule: "SAFE", playable: true },
  10: { floor: 10, name: "櫻吹之層", town: "櫻見町", field: "朱紅鳥居道", rule: "SAFE", playable: true }
};
var MONSTER_CONFIG = {
  SLIME: { id: "SLIME", name: "史萊姆王國斥候", floor: 1, zone: "FIELD", color: "#5fd35f", svda: { str: 4, vit: 6, dex: 3, agi: 4 }, stats: { maxHp: 60, moveSpeed: 1.8, exp: 15, colMin: 10, colMax: 20 }, aiRanges: { aggroRadius: 3.5, roamRadius: 2.5, leashRadius: 8 }, skills: [{ id: "SLIME_POUNCE", name: "黏液飛撲", triggerRange: 1.2, telegraphType: "CIRCLE", telegraphRadius: 1.1, windupTime: 0.8, dmgMultiplier: 1, cooldown: 2 }], lootTable: [{ itemId: "SLIME_GEL", chance: 0.7, min: 1, max: 2 }, { itemId: "POTION_HP_SMALL", chance: 0.1, min: 1, max: 1 }] },
  BOAR: { id: "BOAR", name: "突進牙豬", floor: 1, zone: "FIELD", color: "#b07a4a", svda: { str: 9, vit: 10, dex: 5, agi: 7 }, stats: { maxHp: 110, moveSpeed: 2.4, exp: 30, colMin: 25, colMax: 40 }, aiRanges: { aggroRadius: 4.5, roamRadius: 3.5, leashRadius: 10 }, skills: [{ id: "SAVAGE_CHARGE", name: "野蠻衝鋒", triggerRange: 4, telegraphType: "LINE", telegraphLength: 4.5, telegraphWidth: 1, windupTime: 0.9, dmgMultiplier: 1.3, cooldown: 3.5, effect: "CHARGE" }], lootTable: [{ itemId: "BOAR_TUSK", chance: 0.6, min: 1, max: 1 }, { itemId: "ARMOR_BOAR_LEATHER", chance: 0.12, min: 1, max: 1 }] },
  SENTINEL: { id: "SENTINEL", name: "古代遺跡守衛", floor: 1, zone: "DUNGEON", isElite: true, color: "#9aa7bd", svda: { str: 12, vit: 16, dex: 8, agi: 5 }, stats: { maxHp: 200, moveSpeed: 1.6, exp: 65, colMin: 60, colMax: 90 }, aiRanges: { aggroRadius: 4, roamRadius: 1, leashRadius: 8 }, passive: { frontBlockReduction: 0.7 }, skills: [{ id: "SHIELD_BASH", name: "盾擊震盪", triggerRange: 1.5, telegraphType: "CONE", telegraphRadius: 1.8, telegraphAngle: 90, windupTime: 0.85, dmgMultiplier: 1.2, cooldown: 2.8, effect: "STUN" }], lootTable: [{ itemId: "ORE_IRON", chance: 0.8, min: 1, max: 2 }, { itemId: "ACC_POWER_RING_1", chance: 0.15, min: 1, max: 1 }] },
  WASP: { id: "WASP", name: "針尾蜂怪", floor: 2, zone: "FIELD", color: "#e8c832", svda: { str: 14, vit: 12, dex: 16, agi: 15 }, stats: { maxHp: 180, moveSpeed: 3, exp: 80, colMin: 70, colMax: 100 }, aiRanges: { aggroRadius: 6, roamRadius: 4.5, leashRadius: 12, preferredCombatDist: 4.5 }, skills: [{ id: "POISON_STING", name: "劇毒針刺", triggerRange: 5, telegraphType: "LINE", telegraphLength: 5.5, telegraphWidth: 0.5, windupTime: 0.7, dmgMultiplier: 1.1, cooldown: 2.5, effect: "POISON" }], lootTable: [{ itemId: "VENOM_SAC", chance: 0.65, min: 1, max: 2 }, { itemId: "ACC_WIND_BOOTS", chance: 0.15, min: 1, max: 1 }] },
  LIZARDMAN: { id: "LIZARDMAN", name: "鱗甲蜥蜴戰士", floor: 2, zone: "BOTH", color: "#4a9e6a", svda: { str: 20, vit: 22, dex: 14, agi: 12 }, stats: { maxHp: 320, moveSpeed: 2.2, exp: 120, colMin: 110, colMax: 150 }, aiRanges: { aggroRadius: 4.5, roamRadius: 3, leashRadius: 10 }, skills: [{ id: "DOUBLE_SLASH", name: "雙重爪擊", triggerRange: 1.6, telegraphType: "CONE", telegraphRadius: 2, telegraphAngle: 110, windupTime: 0.75, dmgMultiplier: 1.6, cooldown: 3, postRecoveryStun: 0.8 }], lootTable: [{ itemId: "ORE_STEEL", chance: 0.5, min: 1, max: 2 }, { itemId: "WPN_KNIGHT_RAPIER", chance: 0.05, min: 1, max: 1 }, { itemId: "WPN_HEAVY_BATTLEAXE", chance: 0.05, min: 1, max: 1 }] },
  GOLEM: { id: "GOLEM", name: "迷宮岩偶", floor: 2, zone: "DUNGEON", isElite: true, color: "#7a6a55", svda: { str: 26, vit: 32, dex: 8, agi: 6 }, stats: { maxHp: 550, moveSpeed: 1.4, exp: 220, colMin: 200, colMax: 280 }, aiRanges: { aggroRadius: 4, roamRadius: 1.5, leashRadius: 8 }, skills: [{ id: "EARTH_STOMP", name: "大地重踏", triggerRange: 2.8, telegraphType: "CIRCLE", telegraphRadius: 3, windupTime: 1.1, dmgMultiplier: 1.6, cooldown: 4, effect: "STUN" }], lootTable: [{ itemId: "ORE_STEEL", chance: 1, min: 2, max: 2 }, { itemId: "PROTECT_STONE", chance: 0.2, min: 1, max: 1 }] },
  ASSASSIN: { id: "ASSASSIN", name: "影縫忍殺者", floor: 3, zone: "FIELD", color: "#4a3a6e", svda: { str: 30, vit: 20, dex: 28, agi: 32 }, stats: { maxHp: 420, moveSpeed: 3.5, exp: 280, colMin: 250, colMax: 350 }, aiRanges: { aggroRadius: 5.5, roamRadius: 4, leashRadius: 12 }, skills: [{ id: "SHADOW_BACKSTAB", name: "瞬步背刺", triggerRange: 4.5, telegraphType: "CONE", telegraphRadius: 1.6, telegraphAngle: 80, windupTime: 0.65, dmgMultiplier: 1.5, cooldown: 3.8, effect: "TELEPORT_BEHIND" }], lootTable: [{ itemId: "ORE_MITHRIL", chance: 0.5, min: 1, max: 2 }, { itemId: "ACC_SHADOW_EMBLEM", chance: 0.08, min: 1, max: 1 }] },
  FALLEN_KNIGHT: { id: "FALLEN_KNIGHT", name: "墮落魔導騎士", floor: 3, zone: "DUNGEON", isElite: true, color: "#2c2c3c", svda: { str: 35, vit: 35, dex: 25, agi: 22 }, stats: { maxHp: 750, moveSpeed: 2.6, exp: 450, colMin: 400, colMax: 550 }, aiRanges: { aggroRadius: 5, roamRadius: 2, leashRadius: 9 }, skills: [{ id: "DARK_SONIC_LEAP", name: "暗黑疾風突刺", triggerRange: 4.5, telegraphType: "LINE", telegraphLength: 5, telegraphWidth: 1.2, windupTime: 0.6, dmgMultiplier: 1.7, cooldown: 4.2, effect: "CHARGE", postRecoveryStun: 0.7 }], lootTable: [{ itemId: "ORE_MITHRIL", chance: 1, min: 2, max: 2 }, { itemId: "WPN_DARK_BLADE_PROTO", chance: 0.06, min: 1, max: 1 }] },
  MERMAN: { id: "MERMAN", name: "深海魚人兵", floor: 4, zone: "FIELD", color: "#2e9ec9", svda: { str: 38, vit: 30, dex: 26, agi: 30 }, stats: { maxHp: 560, moveSpeed: 3.2, exp: 380, colMin: 320, colMax: 450 }, aiRanges: { aggroRadius: 5.5, roamRadius: 4, leashRadius: 12 }, skills: [{ id: "SURF_THRUST", name: "衝浪突刺", triggerRange: 5, telegraphType: "LINE", telegraphLength: 6, telegraphWidth: 1, windupTime: 0.65, dmgMultiplier: 1.4, cooldown: 3.2, effect: "CHARGE", postRecoveryStun: 0.5 }], lootTable: [{ itemId: "MAT_MERMAN_SCALE", chance: 0.7, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.35, min: 1, max: 1 }] },
  SWAMP_FROG: { id: "SWAMP_FROG", name: "沼澤大蟾蜍", floor: 4, zone: "BOTH", isElite: true, color: "#5a8e3a", svda: { str: 34, vit: 42, dex: 18, agi: 14 }, stats: { maxHp: 680, moveSpeed: 2, exp: 420, colMin: 350, colMax: 480 }, aiRanges: { aggroRadius: 5, roamRadius: 3, leashRadius: 10 }, skills: [{ id: "TONGUE_PULL", name: "長舌拉近", triggerRange: 4.5, telegraphType: "LINE", telegraphLength: 5, telegraphWidth: 0.8, windupTime: 0.7, dmgMultiplier: 0.7, cooldown: 4, effect: "PULL" }], lootTable: [{ itemId: "MAT_FROG_SKIN", chance: 0.65, min: 1, max: 1 }, { itemId: "ORE_MITHRIL", chance: 0.3, min: 1, max: 1 }] },
  GARGOYLE: { id: "GARGOYLE", name: "石像鬼哨兵", floor: 5, zone: "BOTH", isElite: true, color: "#7a7a8e", svda: { str: 46, vit: 52, dex: 20, agi: 18 }, stats: { maxHp: 880, moveSpeed: 2.2, exp: 560, colMin: 480, colMax: 650 }, aiRanges: { aggroRadius: 5, roamRadius: 2.5, leashRadius: 10 }, skills: [{ id: "STONE_SLAM", name: "石翼重砸", triggerRange: 2.6, telegraphType: "CIRCLE", telegraphRadius: 2.8, windupTime: 0.95, dmgMultiplier: 1.5, cooldown: 3.6, effect: "STUN" }], lootTable: [{ itemId: "ORE_MITHRIL", chance: 0.8, min: 1, max: 2 }, { itemId: "PROTECT_STONE", chance: 0.15, min: 1, max: 1 }] },
  CURSED_GHOST: { id: "CURSED_GHOST", name: "怨念浮靈", floor: 5, zone: "BOTH", color: "#b8c8e8", svda: { str: 42, vit: 34, dex: 30, agi: 26 }, stats: { maxHp: 720, moveSpeed: 2.8, exp: 600, colMin: 520, colMax: 700 }, aiRanges: { aggroRadius: 5.5, roamRadius: 4, leashRadius: 12 }, passive: { ghostReduction: 0.75 }, skills: [{ id: "CURSE_WAIL", name: "詛咒哀嚎", triggerRange: 3.2, telegraphType: "CIRCLE", telegraphRadius: 3.2, windupTime: 0.85, dmgMultiplier: 1.1, cooldown: 4.5, effect: "POISON" }], lootTable: [{ itemId: "MAT_ECTOPLASM", chance: 0.7, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.4, min: 1, max: 1 }] },
  CLOCKWORK_DOLL: { id: "CLOCKWORK_DOLL", name: "發條自爆偶", floor: 6, zone: "BOTH" /* 3-7-12 主線任務場景與刷怪 zone 對齊 */, color: "#c9a227", svda: { str: 54, vit: 40, dex: 30, agi: 34 }, stats: { maxHp: 950, moveSpeed: 3.1, exp: 720, colMin: 620, colMax: 820 }, aiRanges: { aggroRadius: 5.5, roamRadius: 3, leashRadius: 11 }, skills: [{ id: "DOLL_SELF_DESTRUCT", name: "機關自爆", triggerRange: 1.7, telegraphType: "CIRCLE", telegraphRadius: 2.2, windupTime: 0.9, dmgMultiplier: 2.2, cooldown: 99, effect: "SELF_DESTRUCT" }], lootTable: [{ itemId: "MAT_GEAR", chance: 0.75, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.4, min: 1, max: 1 }] },
  RED_AMBUSHER: { id: "RED_AMBUSHER", name: "血染伏擊者", floor: 6, zone: "BOTH", isElite: true, color: "#a51f2d", svda: { str: 58, vit: 48, dex: 44, agi: 46 }, stats: { maxHp: 1150, moveSpeed: 3.6, exp: 820, colMin: 720, colMax: 950 }, aiRanges: { aggroRadius: 6, roamRadius: 3.5, leashRadius: 12 }, skills: [{ id: "AMBUSH_BACKSTAB", name: "掠奪者背刺", triggerRange: 4.5, telegraphType: "CONE", telegraphRadius: 1.7, telegraphAngle: 80, windupTime: 0.6, dmgMultiplier: 1.6, cooldown: 3.6, effect: "TELEPORT_BEHIND" }], lootTable: [{ itemId: "MAT_GEAR", chance: 0.6, min: 1, max: 2 }, { itemId: "PROTECT_STONE", chance: 0.18, min: 1, max: 1 }] },
  GLADIATOR: { id: "GLADIATOR", name: "鬥技場劍奴", floor: 7, zone: "BOTH", isElite: true, color: "#b8860b", svda: { str: 66, vit: 62, dex: 36, agi: 30 }, stats: { maxHp: 1500, moveSpeed: 2.9, exp: 980, colMin: 880, colMax: 1150 }, aiRanges: { aggroRadius: 5.5, roamRadius: 2.5, leashRadius: 11 }, skills: [{ id: "GLADIATOR_COMBO", name: "角鬥連斬", triggerRange: 2, telegraphType: "CONE", telegraphRadius: 2.4, telegraphAngle: 120, windupTime: 0.75, dmgMultiplier: 1.6, cooldown: 3.2, effect: "KNOCKBACK" }], lootTable: [{ itemId: "ORE_MITHRIL", chance: 0.8, min: 1, max: 2 }, { itemId: "MAT_SCORPION_TAIL", chance: 0.3, min: 1, max: 1 }] },
  DESERT_SCORPION: { id: "DESERT_SCORPION", name: "荒漠毒蠍", floor: 7, zone: "FIELD", color: "#d4a017", svda: { str: 60, vit: 50, dex: 42, agi: 38 }, stats: { maxHp: 1250, moveSpeed: 3.2, exp: 900, colMin: 800, colMax: 1050 }, aiRanges: { aggroRadius: 5.5, roamRadius: 4, leashRadius: 12 }, skills: [{ id: "SCORPION_STING", name: "劇毒尾刺", triggerRange: 2.6, telegraphType: "LINE", telegraphLength: 3.2, telegraphWidth: 0.8, windupTime: 0.7, dmgMultiplier: 1.2, cooldown: 3.4, effect: "POISON" }], lootTable: [{ itemId: "MAT_SCORPION_TAIL", chance: 0.7, min: 1, max: 2 }, { itemId: "CRYSTAL_ANTIDOTE", chance: 0.25, min: 1, max: 1 }] },
  FROST_WOLF: { id: "FROST_WOLF", name: "銀牙冰狼", floor: 8, zone: "BOTH" /* 3-7-12 主線任務場景與刷怪 zone 對齊 */, color: "#a8d8f0", svda: { str: 68, vit: 56, dex: 44, agi: 52 }, stats: { maxHp: 1450, moveSpeed: 3.9, exp: 1100, colMin: 1000, colMax: 1300 }, aiRanges: { aggroRadius: 6.5, roamRadius: 4.5, leashRadius: 13 }, skills: [{ id: "FROST_BITE", name: "寒冰撕咬", triggerRange: 1.8, telegraphType: "CONE", telegraphRadius: 2, telegraphAngle: 90, windupTime: 0.6, dmgMultiplier: 1.3, cooldown: 2.8, effect: "FREEZE" }], lootTable: [{ itemId: "MAT_FROST_FANG", chance: 0.7, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.4, min: 1, max: 1 }] },
  SNOW_TROLL: { id: "SNOW_TROLL", name: "雪原巨魔怪", floor: 8, zone: "BOTH", isElite: true, color: "#dfeef8", svda: { str: 78, vit: 84, dex: 24, agi: 20 }, stats: { maxHp: 2100, moveSpeed: 2.2, exp: 1250, colMin: 1150, colMax: 1500 }, aiRanges: { aggroRadius: 5, roamRadius: 2.5, leashRadius: 11 }, skills: [{ id: "TROLL_SMASH", name: "巨魔砸地", triggerRange: 2.8, telegraphType: "CIRCLE", telegraphRadius: 3, windupTime: 1, dmgMultiplier: 1.7, cooldown: 4, effect: "STUN" }], lootTable: [{ itemId: "MAT_FROST_FANG", chance: 0.65, min: 1, max: 2 }, { itemId: "PROTECT_STONE", chance: 0.2, min: 1, max: 1 }] },
  CORRUPTED_TREANT: { id: "CORRUPTED_TREANT", name: "蝕根樹精", floor: 9, zone: "BOTH" /* 3-7-12 主線任務場景與刷怪 zone 對齊 */, color: "#3a5e2a", svda: { str: 82, vit: 90, dex: 30, agi: 22 }, stats: { maxHp: 2300, moveSpeed: 2.1, exp: 1450, colMin: 1350, colMax: 1750 }, aiRanges: { aggroRadius: 5.5, roamRadius: 2.5, leashRadius: 11 }, skills: [{ id: "TREANT_ROOTS", name: "腐化根鬚纏繞", triggerRange: 3.6, telegraphType: "CIRCLE", telegraphRadius: 3.4, windupTime: 0.95, dmgMultiplier: 1.3, cooldown: 4.2, effect: "PULL" }], lootTable: [{ itemId: "MAT_ELF_ESSENCE", chance: 0.7, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.5, min: 1, max: 2 }] },
  ELF_HEAVY_GUARD: { id: "ELF_HEAVY_GUARD", name: "妖精重裝衛", floor: 9, zone: "BOTH", isElite: true, color: "#2e7d5b", svda: { str: 88, vit: 96, dex: 48, agi: 36 }, stats: { maxHp: 2600, moveSpeed: 2.7, exp: 1600, colMin: 1500, colMax: 1950 }, aiRanges: { aggroRadius: 5.5, roamRadius: 2, leashRadius: 11 }, passive: { frontBlockReduction: 0.6 }, skills: [{ id: "ELF_SHIELD_CHARGE", name: "精靈盾牆衝鋒", triggerRange: 5, telegraphType: "LINE", telegraphLength: 6, telegraphWidth: 1.3, windupTime: 0.75, dmgMultiplier: 1.6, cooldown: 3.8, effect: "CHARGE", postRecoveryStun: 0.6 }], lootTable: [{ itemId: "MAT_ELF_ESSENCE", chance: 0.65, min: 1, max: 2 }, { itemId: "PROTECT_STONE", chance: 0.22, min: 1, max: 1 }] },
  YOKAI_SAMURAI: { id: "YOKAI_SAMURAI", name: "咒刀浪人", floor: 10, zone: "BOTH", isElite: true, color: "#8e2e5a", svda: { str: 98, vit: 88, dex: 70, agi: 66 }, stats: { maxHp: 3000, moveSpeed: 3.7, exp: 1900, colMin: 1800, colMax: 2400 }, aiRanges: { aggroRadius: 6, roamRadius: 3, leashRadius: 12 }, skills: [{ id: "YOKAI_IAI", name: "妖刀居合", triggerRange: 5.5, telegraphType: "LINE", telegraphLength: 6.5, telegraphWidth: 1.1, windupTime: 0.65, dmgMultiplier: 1.8, cooldown: 3.4, effect: "CHARGE", postRecoveryStun: 0.6 }], lootTable: [{ itemId: "MAT_SAKURA_PETAL", chance: 0.7, min: 1, max: 2 }, { itemId: "ORE_MITHRIL", chance: 0.6, min: 1, max: 2 }] },
  LANTERN_WISP: { id: "LANTERN_WISP", name: "鬼燈魂火", floor: 10, zone: "FIELD", color: "#ff9a3d", svda: { str: 90, vit: 64, dex: 58, agi: 48 }, stats: { maxHp: 2400, moveSpeed: 3.3, exp: 1750, colMin: 1650, colMax: 2150 }, aiRanges: { aggroRadius: 6, roamRadius: 4, leashRadius: 12, preferredCombatDist: 4 }, skills: [{ id: "WISP_FLAME", name: "鬼火灼燒", triggerRange: 5, telegraphType: "CIRCLE", telegraphRadius: 2.8, windupTime: 0.85, dmgMultiplier: 1.3, cooldown: 3.6, effect: "BURN" }], lootTable: [{ itemId: "MAT_SAKURA_PETAL", chance: 0.65, min: 1, max: 2 }, { itemId: "MAT_ELF_ESSENCE", chance: 0.3, min: 1, max: 1 }] }
};
var BOSS_CONFIG = {
  1: {
    id: "BOSS_F1_ILLFANG",
    name: "鐵甲巨熊・巴爾克",
    title: "第 1 層守護者",
    floor: 1,
    hpBars: 3,
    color: "#8e5a3a",
    svda: { str: 18, vit: 25, dex: 12, agi: 10 },
    stats: { maxHp: 3300, moveSpeed: 2, exp: 300, colReward: 500 },
    normal: { skills: [{ id: "F1_AXE_CLEAVE", name: "戰錘橫掃", triggerRange: 2.5, telegraphType: "CONE", telegraphRadius: 3, telegraphAngle: 140, windupTime: 1, dmgMultiplier: 1.3, cooldown: 3, effect: "KNOCKBACK" }, { id: "F1_SUMMON", name: "領主咆哮", triggerRange: 10, telegraphType: "CIRCLE", telegraphRadius: 2, windupTime: 1.2, dmgMultiplier: 0, cooldown: 15, effect: "SUMMON" }] },
    enrage: { bannerText: "【警告】巴爾克丟棄戰錘，改握雙手長槍！", speedMultiplier: 1.25, skills: [{ id: "F1_IAI_DASH", name: "雙手長槍．突刺", triggerRange: 6, telegraphType: "LINE", telegraphLength: 6.5, telegraphWidth: 1.2, windupTime: 0.75, dmgMultiplier: 1.6, cooldown: 2.8, effect: "CHARGE", postRecoveryStun: 0.6 }] },
    lastAttackBonus: { itemId: "ARMOR_COAT_OF_MIDNIGHT", bonusCol: 1000 }
  },
  2: {
    id: "BOSS_F2_ASTERIUS",
    name: "玄鐵巨獸・塔羅斯",
    title: "第 2 層守護者",
    floor: 2,
    hpBars: 3,
    color: "#5a4a8e",
    svda: { str: 32, vit: 45, dex: 16, agi: 14 },
    stats: { maxHp: 6600, moveSpeed: 1.8, exp: 800, colReward: 1200 },
    normal: { skills: [{ id: "F2_INNER_SLAM", name: "巨錘內環重擊", triggerRange: 3, telegraphType: "CIRCLE", telegraphRadius: 2.8, windupTime: 0.95, dmgMultiplier: 1.4, cooldown: 3.2, effect: "STUN" }, { id: "F2_OUTER", name: "大地外環震波", triggerRange: 6, telegraphType: "RING", innerSafeRadius: 2.5, outerDangerRadius: 5.5, windupTime: 1.1, dmgMultiplier: 1.5, cooldown: 4.5, effect: "KNOCKBACK" }] },
    enrage: { bannerText: "【警告】塔羅斯全身赤紅，進入狂暴連環衝鋒狀態！", speedMultiplier: 1.35, skills: [{ id: "F2_RAMPAGE", name: "狂暴衝鋒", triggerRange: 7, telegraphType: "LINE", telegraphLength: 7, telegraphWidth: 1.5, windupTime: 0.7, dmgMultiplier: 1.5, cooldown: 5, effect: "CHARGE", postRecoveryStun: 1.2 }] },
    lastAttackBonus: { itemId: "ACC_BERSERKER_CHARM", bonusCol: 2000 }
  },
  3: {
    id: "BOSS_F3_GRIM",
    name: "蝕根古樹・格里姆",
    title: "第 3 層最終領主",
    floor: 3,
    hpBars: 3,
    color: "#1c1c28",
    svda: { str: 48, vit: 60, dex: 35, agi: 30 },
    stats: { maxHp: 6750, moveSpeed: 2.6, exp: 2000, colReward: 3000 },
    normal: { skills: [{ id: "F3_REAP", name: "古樹弧形橫掃", triggerRange: 3.5, telegraphType: "CONE", telegraphRadius: 4, telegraphAngle: 180, windupTime: 0.85, dmgMultiplier: 1.5, cooldown: 3 }, { id: "F3_MIASMA", name: "腐化毒霧領域", triggerRange: 6, telegraphType: "CIRCLE", telegraphRadius: 3.2, windupTime: 1, dmgMultiplier: 0.6, cooldown: 6, effect: "POISON" }] },
    enrage: { bannerText: "【最終警告】格里姆準備釋放全屏腐化花粉！", speedMultiplier: 1.3, skills: [{ id: "F3_CROSS", name: "雙重十字根鬚斬", triggerRange: 5.5, telegraphType: "LINE", telegraphLength: 7, telegraphWidth: 1.4, windupTime: 0.8, dmgMultiplier: 1.7, cooldown: 3.5 }, { id: "F3_JUDGMENT", name: "全屏．腐化花粉", triggerRange: 15, telegraphType: "FULL", safeZoneRadius: 2, windupTime: 2.2, dmgMultiplier: 2.2, cooldown: 16 }] },
    lastAttackBonus: { itemId: "ACC_PROOF_OF_BEATER", bonusCol: 5000 }
  },
  4: {
    id: "BOSS_F4_WISGE",
    name: "蒼海龍騎・利維坦",
    title: "第 4 層守護者",
    floor: 4,
    hpBars: 3,
    color: "#1d6e9e",
    svda: { str: 58, vit: 70, dex: 30, agi: 24 },
    stats: { maxHp: 9800, moveSpeed: 2.2, exp: 3200, colReward: 4500 },
    normal: { skills: [{ id: "F4_WATER_PILLAR", name: "地面水柱噴發", triggerRange: 5, telegraphType: "CIRCLE", telegraphRadius: 3, windupTime: 1, dmgMultiplier: 1.4, cooldown: 3.6, effect: "PILLAR" }, { id: "F4_WAVE_PUSH", name: "大範圍海浪推擠", triggerRange: 7, telegraphType: "RING", innerSafeRadius: 2.2, outerDangerRadius: 6, windupTime: 1.1, dmgMultiplier: 1.1, cooldown: 5, effect: "WAVE" }] },
    enrage: { bannerText: "【警告】利維坦掀起怒濤，海浪推擠範圍擴大！", speedMultiplier: 1.3, skills: [{ id: "F4_TIDAL_CHARGE", name: "怒濤衝鋒", triggerRange: 7, telegraphType: "LINE", telegraphLength: 7.5, telegraphWidth: 1.6, windupTime: 0.7, dmgMultiplier: 1.6, cooldown: 3, effect: "CHARGE", postRecoveryStun: 0.8 }, { id: "F4_WAVE_PUSH2", name: "怒濤海浪推擠", triggerRange: 8, telegraphType: "RING", innerSafeRadius: 2, outerDangerRadius: 7, windupTime: 1, dmgMultiplier: 1.3, cooldown: 4.5, effect: "WAVE" }] },
    lastAttackBonus: { itemId: "ACC_SEA_PEARL", bonusCol: 6000 }
  },
  5: {
    id: "BOSS_F5_FOSKURUS",
    name: "岩殼巨像・戈倫",
    title: "第 5 層守護者",
    floor: 5,
    hpBars: 4,
    color: "#4a3a6e",
    svda: { str: 70, vit: 88, dex: 28, agi: 20 },
    stats: { maxHp: 13500, moveSpeed: 1.9, exp: 5000, colReward: 7000 },
    normal: { skills: [{ id: "F5_ROCKFALL", name: "全場落石召喚", triggerRange: 8, telegraphType: "CIRCLE", telegraphRadius: 4.5, windupTime: 1.3, dmgMultiplier: 1.3, cooldown: 5, effect: "ROCKFALL" }, { id: "F5_QUAKE", name: "雙拳砸地大地震波", triggerRange: 6, telegraphType: "RING", innerSafeRadius: 2.5, outerDangerRadius: 6.5, windupTime: 1.15, dmgMultiplier: 1.5, cooldown: 4.8, effect: "QUAKE" }] },
    enrage: { bannerText: "【警告】戈倫核心暴走，落石與地震波加速！", speedMultiplier: 1.25, skills: [{ id: "F5_ROCKFALL2", name: "虛空落石雨", triggerRange: 9, telegraphType: "CIRCLE", telegraphRadius: 5, windupTime: 1.1, dmgMultiplier: 1.5, cooldown: 4, effect: "ROCKFALL" }, { id: "F5_QUAKE2", name: "崩山地震波", triggerRange: 7, telegraphType: "RING", innerSafeRadius: 2.2, outerDangerRadius: 7, windupTime: 1, dmgMultiplier: 1.7, cooldown: 4.2, effect: "QUAKE" }] },
    lastAttackBonus: { itemId: "ACC_VOID_EMBLEM", bonusCol: 9000 }
  },
  6: {
    id: "BOSS_F6_BRAG",
    name: "雙頭炎冰魔像",
    title: "第 6 層守護者",
    floor: 6,
    hpBars: 4,
    color: "#7a6a8e",
    alternateElements: true,
    svda: { str: 84, vit: 110, dex: 34, agi: 24 },
    stats: { maxHp: 19000, moveSpeed: 2, exp: 6500, colReward: 9000 },
    normal: { skills: [{ id: "F6_ICE_BREATH", name: "冰頭．寒冰吐息", element: "ICE", triggerRange: 4.5, telegraphType: "CONE", telegraphRadius: 4.2, telegraphAngle: 100, windupTime: 1, dmgMultiplier: 1.4, cooldown: 3.4, effect: "FREEZE" }, { id: "F6_FIRE_BREATH", name: "火頭．烈焰吐息", element: "FIRE", triggerRange: 4.5, telegraphType: "CONE", telegraphRadius: 4.2, telegraphAngle: 100, windupTime: 1, dmgMultiplier: 1.5, cooldown: 3.4, effect: "BURN" }] },
    enrage: { bannerText: "【警告】雙頭炎冰魔像雙頭同時暴走，冰火吐息加速交替！", speedMultiplier: 1.3, skills: [{ id: "F6_ICE_BREATH2", name: "冰頭．極寒吐息", element: "ICE", triggerRange: 5, telegraphType: "CONE", telegraphRadius: 4.8, telegraphAngle: 120, windupTime: 0.85, dmgMultiplier: 1.6, cooldown: 2.8, effect: "FREEZE" }, { id: "F6_FIRE_BREATH2", name: "火頭．爆炎吐息", element: "FIRE", triggerRange: 5, telegraphType: "CONE", telegraphRadius: 4.8, telegraphAngle: 120, windupTime: 0.85, dmgMultiplier: 1.7, cooldown: 2.8, effect: "BURN" }] },
    lastAttackBonus: { itemId: "ACC_GEAR_CORE", bonusCol: 12000 }
  },
  7: {
    id: "BOSS_F7_NAJA",
    name: "百獸霸王・雷歐",
    title: "第 7 層守護者",
    floor: 7,
    hpBars: 4,
    color: "#c9932e",
    svda: { str: 96, vit: 120, dex: 52, agi: 48 },
    stats: { maxHp: 25000, moveSpeed: 2.7, exp: 8500, colReward: 12000 },
    normal: { skills: [{ id: "F7_CLAW", name: "狂暴爪擊", triggerRange: 2.8, telegraphType: "CONE", telegraphRadius: 3.4, telegraphAngle: 130, windupTime: 0.8, dmgMultiplier: 1.6, cooldown: 3, effect: "KNOCKBACK" }, { id: "F7_ROAR", name: "百獸霸王・雷歐咆哮", triggerRange: 5.5, telegraphType: "CIRCLE", telegraphRadius: 5, windupTime: 1.1, dmgMultiplier: 0.7, cooldown: 6, effect: "ROAR" }] },
    enrage: { bannerText: "【警告】雷歐鬃毛倒豎，狂暴爪擊連環來襲！", speedMultiplier: 1.4, skills: [{ id: "F7_CLAW2", name: "狂暴連環爪擊", triggerRange: 3, telegraphType: "CONE", telegraphRadius: 3.8, telegraphAngle: 150, windupTime: 0.65, dmgMultiplier: 1.8, cooldown: 2.4, effect: "KNOCKBACK" }, { id: "F7_POUNCE", name: "百獸霸王・雷歐飛撲", triggerRange: 7, telegraphType: "LINE", telegraphLength: 7.5, telegraphWidth: 1.6, windupTime: 0.7, dmgMultiplier: 1.7, cooldown: 3.4, effect: "CHARGE", postRecoveryStun: 0.8 }, { id: "F7_ROAR2", name: "震天咆哮", triggerRange: 6, telegraphType: "CIRCLE", telegraphRadius: 5.5, windupTime: 1, dmgMultiplier: 0.9, cooldown: 5, effect: "ROAR" }] },
    lastAttackBonus: { itemId: "ACC_LION_FANG", bonusCol: 16000 }
  },
  8: {
    id: "BOSS_F8_FREYA",
    name: "極冰女帝・尤米爾",
    title: "第 8 層守護者",
    floor: 8,
    hpBars: 4,
    color: "#7fd4f2",
    svda: { str: 104, vit: 128, dex: 66, agi: 44 },
    stats: { maxHp: 32000, moveSpeed: 2.4, exp: 11000, colReward: 16000 },
    normal: { skills: [{ id: "F8_FREEZE_FIELD", name: "結冰領域", triggerRange: 5.5, telegraphType: "CIRCLE", telegraphRadius: 4.6, windupTime: 1.05, dmgMultiplier: 1.2, cooldown: 4.4, effect: "FREEZE" }, { id: "F8_HOMING_ICE", name: "追蹤冰錐", triggerRange: 8, telegraphType: "CIRCLE", telegraphRadius: 2.4, windupTime: 0.9, dmgMultiplier: 1.6, cooldown: 3.8, effect: "HOMING_ICE" }] },
    enrage: { bannerText: "【警告】極冰女帝・尤米爾喚起暴風雪，冰錐追蹤加速！", speedMultiplier: 1.3, skills: [{ id: "F8_FREEZE_FIELD2", name: "絕對零度領域", triggerRange: 6, telegraphType: "CIRCLE", telegraphRadius: 5.2, windupTime: 0.9, dmgMultiplier: 1.5, cooldown: 3.8, effect: "FREEZE" }, { id: "F8_HOMING_ICE2", name: "追蹤冰錐雨", triggerRange: 9, telegraphType: "CIRCLE", telegraphRadius: 2.8, windupTime: 0.75, dmgMultiplier: 1.9, cooldown: 3.2, effect: "HOMING_ICE" }] },
    lastAttackBonus: { itemId: "ACC_FROST_CROWN", bonusCol: 21000 }
  },
  9: {
    id: "BOSS_F9_AEL",
    name: "雙子妖精騎士・蒼",
    title: "第 9 層守護者（雙子）",
    floor: 9,
    hpBars: 4,
    color: "#2e7d5b",
    twinGroup: "ELF_TWINS",
    svda: { str: 112, vit: 132, dex: 78, agi: 62 },
    stats: { maxHp: 21000, moveSpeed: 3, exp: 7000, colReward: 11000 },
    normal: { skills: [{ id: "F9_AEL_SLASH", name: "精靈劍舞．翠嵐斬", triggerRange: 3, telegraphType: "CONE", telegraphRadius: 3.6, telegraphAngle: 140, windupTime: 0.8, dmgMultiplier: 1.6, cooldown: 3 }, { id: "F9_AEL_DASH", name: "翠風突進", triggerRange: 6, telegraphType: "LINE", telegraphLength: 6.5, telegraphWidth: 1.2, windupTime: 0.7, dmgMultiplier: 1.6, cooldown: 3.6, effect: "CHARGE", postRecoveryStun: 0.6 }] },
    enrage: { bannerText: "【警告】艾爾為諾亞而怒，劍舞加速！", speedMultiplier: 1.4, skills: [{ id: "F9_AEL_SLASH2", name: "精靈劍舞．嵐華連斬", triggerRange: 3.2, telegraphType: "CONE", telegraphRadius: 4, telegraphAngle: 160, windupTime: 0.65, dmgMultiplier: 1.9, cooldown: 2.5 }, { id: "F9_AEL_DASH2", name: "翠風連突", triggerRange: 7, telegraphType: "LINE", telegraphLength: 7, telegraphWidth: 1.3, windupTime: 0.6, dmgMultiplier: 1.8, cooldown: 3, effect: "CHARGE", postRecoveryStun: 0.5 }] },
    twin: {
      id: "BOSS_F9_NOAH",
      name: "雙子妖精騎士・緋",
      title: "第 9 層守護者（雙子）",
      floor: 9,
      hpBars: 4,
      color: "#5b8e2e",
      twinGroup: "ELF_TWINS",
      svda: { str: 108, vit: 128, dex: 84, agi: 68 },
      stats: { maxHp: 21000, moveSpeed: 3.1, exp: 7000, colReward: 11000 },
      normal: { skills: [{ id: "F9_NOAH_SLASH", name: "精靈劍舞．月影斬", triggerRange: 3, telegraphType: "CONE", telegraphRadius: 3.6, telegraphAngle: 140, windupTime: 0.8, dmgMultiplier: 1.6, cooldown: 3.1 }, { id: "F9_NOAH_DASH", name: "月影突進", triggerRange: 6, telegraphType: "LINE", telegraphLength: 6.5, telegraphWidth: 1.2, windupTime: 0.7, dmgMultiplier: 1.6, cooldown: 3.7, effect: "CHARGE", postRecoveryStun: 0.6 }] },
      enrage: { bannerText: "【警告】諾亞為艾爾而怒，劍舞加速！", speedMultiplier: 1.4, skills: [{ id: "F9_NOAH_SLASH2", name: "精靈劍舞．月華連斬", triggerRange: 3.2, telegraphType: "CONE", telegraphRadius: 4, telegraphAngle: 160, windupTime: 0.65, dmgMultiplier: 1.9, cooldown: 2.5 }, { id: "F9_NOAH_DASH2", name: "月影連突", triggerRange: 7, telegraphType: "LINE", telegraphLength: 7, telegraphWidth: 1.3, windupTime: 0.6, dmgMultiplier: 1.8, cooldown: 3, effect: "CHARGE", postRecoveryStun: 0.5 }] }
    },
    lastAttackBonus: { itemId: "ACC_ELF_TWIN_BADGE", bonusCol: 28000 }
  },
  10: {
    id: "BOSS_F10_RAIKO",
    name: "妖刀鬼將・雷牙",
    title: "第 10 層守護者",
    floor: 10,
    hpBars: 5,
    color: "#8e2e5a",
    svda: { str: 124, vit: 150, dex: 92, agi: 80 },
    stats: { maxHp: 48000, moveSpeed: 3.2, exp: 20000, colReward: 30000 },
    normal: { skills: [{ id: "F10_SAKURA_STORM", name: "櫻花劍氣風暴", triggerRange: 6, telegraphType: "RING", innerSafeRadius: 2.4, outerDangerRadius: 6.4, windupTime: 1.1, dmgMultiplier: 1.7, cooldown: 4.6, effect: "KNOCKBACK" }, { id: "F10_IAI", name: "雷牙拔刀", triggerRange: 6.5, telegraphType: "LINE", telegraphLength: 7.5, telegraphWidth: 1.2, windupTime: 0.7, dmgMultiplier: 1.9, cooldown: 3.4, effect: "CHARGE", postRecoveryStun: 0.7 }] },
    enrage: { bannerText: "【最終警告】妖刀鬼將・雷牙紅血暴走，極速拔刀與櫻花劍氣風暴全開！", speedMultiplier: 1.5, skills: [{ id: "F10_IAI_FAST", name: "紅血．極速拔刀", triggerRange: 7.5, telegraphType: "LINE", telegraphLength: 8.5, telegraphWidth: 1.3, windupTime: 0.5, dmgMultiplier: 2.1, cooldown: 2.4, effect: "CHARGE", postRecoveryStun: 0.5 }, { id: "F10_SAKURA_STORM2", name: "櫻花劍氣大風暴", triggerRange: 7, telegraphType: "RING", innerSafeRadius: 2, outerDangerRadius: 7.2, windupTime: 0.95, dmgMultiplier: 2, cooldown: 4, effect: "KNOCKBACK" }] },
    lastAttackBonus: { itemId: "ACC_SAKURA_CREST", bonusCol: 50000 }
  }
};
var ITEM_CONFIG = {
  WPN_TRAINING_SWORD: { id: "WPN_TRAINING_SWORD", name: "訓練用鐵劍", slot: "WEAPON", atk: 10, price: 0, undroppable: true },
  WPN_STEEL_SWORD: { id: "WPN_STEEL_SWORD", name: "精鋼長劍", slot: "WEAPON", atk: 22, price: 450 },
  WPN_KNIGHT_RAPIER: { id: "WPN_KNIGHT_RAPIER", name: "騎士細劍", slot: "WEAPON", atk: 32, price: 900 },
  WPN_HEAVY_BATTLEAXE: { id: "WPN_HEAVY_BATTLEAXE", name: "重型戰斧", slot: "WEAPON", atk: 36, price: 950 },
  WPN_DARK_BLADE_PROTO: { id: "WPN_DARK_BLADE_PROTO", name: "暗影之刃原型劍", slot: "WEAPON", atk: 56, price: 3500 },
  ARMOR_CLOTH_TUNIC: { id: "ARMOR_CLOTH_TUNIC", name: "新手布衣", slot: "ARMOR", hpBonus: 30, def: 2, price: 150 },
  ARMOR_BOAR_LEATHER: { id: "ARMOR_BOAR_LEATHER", name: "野豬皮甲", slot: "ARMOR", hpBonus: 70, def: 5, price: 500 },
  ARMOR_COAT_OF_MIDNIGHT: { id: "ARMOR_COAT_OF_MIDNIGHT", name: "黑夜大衣", slot: "ARMOR", hpBonus: 140, def: 10, price: 2000 },
  ACC_POWER_RING_1: { id: "ACC_POWER_RING_1", name: "初級力量戒指", slot: "ACCESSORY", str: 4, price: 400 },
  ACC_WIND_BOOTS: { id: "ACC_WIND_BOOTS", name: "疾風靴", slot: "ACCESSORY", price: 750 },
  ACC_BERSERKER_CHARM: { id: "ACC_BERSERKER_CHARM", name: "狂戰士護符", slot: "ACCESSORY", str: 10, price: 1800 },
  ACC_SHADOW_EMBLEM: { id: "ACC_SHADOW_EMBLEM", name: "暗影雙刃徽章", slot: "ACCESSORY", price: 900 },
  ACC_PROOF_OF_BEATER: { id: "ACC_PROOF_OF_BEATER", name: "先鋒者之印", slot: "ACCESSORY", str: 15, price: 9999 },
  POTION_HP_SMALL: { id: "POTION_HP_SMALL", name: "初級回復藥水", price: 100, heal: 200 },
  ema_blank_2027: { id: "ema_blank_2027", name: "空白繪馬・2027", price: 0, sellPrice: 0, questItem: true }, /* 3-6-8 祈願少女支線任務道具,不可販賣/分解 */
  POTION_HP_MID: { id: "POTION_HP_MID", name: "中級回復藥水", price: 3000, heal: 1200 },
  POTION_HP_LARGE: { id: "POTION_HP_LARGE", name: "高級回復藥水", price: 5000, heal: 2500 },
  POTION_HP_ELIXIR: { id: "POTION_HP_ELIXIR", name: "頂級回復藥水", price: 10000, heal: 4000 },
  MAT_LEGEND_CORE: { id: "MAT_LEGEND_CORE", name: "傳說核心", price: 2000 },
  CRYSTAL_TELEPORT: { id: "CRYSTAL_TELEPORT", name: "傳送水晶", price: 150 },
  SLIME_GEL: { id: "SLIME_GEL", name: "史萊姆凝膠", price: 15 },
  BOAR_TUSK: { id: "BOAR_TUSK", name: "野豬獠牙", price: 30 },
  VENOM_SAC: { id: "VENOM_SAC", name: "劇毒囊", price: 45 },
  ORE_IRON: { id: "ORE_IRON", name: "鐵礦石", price: 40 },
  ORE_STEEL: { id: "ORE_STEEL", name: "精鋼礦", price: 120 },
  ORE_MITHRIL: { id: "ORE_MITHRIL", name: "秘銀結晶", price: 350 },
  PROTECT_STONE: { id: "PROTECT_STONE", name: "鍛造保護石", price: 600 },
  CRYSTAL_ANTIDOTE: { id: "CRYSTAL_ANTIDOTE", name: "解毒水晶", price: 80 },
  POTION_ATK_BUFF: { id: "POTION_ATK_BUFF", name: "狂暴力量藥劑", price: 200 },
  REVIVE_CRYSTAL: { id: "REVIVE_CRYSTAL", name: "奇跡復活水晶", price: 5000 },
  REVIVE_CRYSTAL_NORMAL: { id: "REVIVE_CRYSTAL_NORMAL", name: "一般復活水晶", price: 1e4 },
  REVIVE_CRYSTAL_ADVANCED: { id: "REVIVE_CRYSTAL_ADVANCED", name: "高級復活水晶", price: 200000 },
  RAGOUT_RABBIT_MEAT: { id: "RAGOUT_RABBIT_MEAT", name: "霜火兔肉", price: 2000, sellPrice: 2000 },
  MAT_MERMAN_SCALE: { id: "MAT_MERMAN_SCALE", name: "魚人鱗片", price: 180 },
  MAT_FROG_SKIN: { id: "MAT_FROG_SKIN", name: "巨蛙皮", price: 200 },
  MAT_ECTOPLASM: { id: "MAT_ECTOPLASM", name: "幽靈精華", price: 260 },
  ACC_SEA_PEARL: { id: "ACC_SEA_PEARL", name: "海馬明珠", slot: "ACCESSORY", str: 18, price: 4500 },
  ACC_VOID_EMBLEM: { id: "ACC_VOID_EMBLEM", name: "虛空徽記", slot: "ACCESSORY", str: 24, price: 7000 },
  WPN_HOLY_RAPIER: { id: "WPN_HOLY_RAPIER", name: "聖潔細劍", slot: "WEAPON", atk: 88, price: 20000 },
  WPN_YOKAI_KATANA: { id: "WPN_YOKAI_KATANA", name: "妖刀．櫻吹雪", slot: "WEAPON", atk: 96, price: 26000 },
  ARMOR_SAKURA_HAORI: { id: "ARMOR_SAKURA_HAORI", name: "櫻花羽織", slot: "ARMOR", hpBonus: 320, def: 22, price: 15000 },
  MAT_GEAR: { id: "MAT_GEAR", name: "機關齒輪", price: 320 },
  MAT_SCORPION_TAIL: { id: "MAT_SCORPION_TAIL", name: "毒蠍尾針", price: 420 },
  MAT_FROST_FANG: { id: "MAT_FROST_FANG", name: "冰霜狼牙", price: 520 },
  MAT_ELF_ESSENCE: { id: "MAT_ELF_ESSENCE", name: "精靈精華", price: 680 },
  MAT_SAKURA_PETAL: { id: "MAT_SAKURA_PETAL", name: "櫻花花瓣", price: 850 },
  ACC_GEAR_CORE: { id: "ACC_GEAR_CORE", name: "機關核心", slot: "ACCESSORY", str: 30, price: 9000 },
  ACC_LION_FANG: { id: "ACC_LION_FANG", name: "百獸霸王・雷歐獠牙", slot: "ACCESSORY", str: 38, price: 12000 },
  ACC_FROST_CROWN: { id: "ACC_FROST_CROWN", name: "寒冰王冠", slot: "ACCESSORY", str: 46, price: 16000 },
  ACC_ELF_TWIN_BADGE: { id: "ACC_ELF_TWIN_BADGE", name: "雙子精靈徽章", slot: "ACCESSORY", str: 56, price: 22000 },
  ACC_SAKURA_CREST: { id: "ACC_SAKURA_CREST", name: "櫻花家紋", slot: "ACCESSORY", str: 70, price: 40000 },
  WPN_BLACK_BLADE: { id: "WPN_BLACK_BLADE", name: "暗影之刃", slot: "WEAPON", atk: 72, price: 12000 },
  WPN_ELF_SECRET_SWORD: { id: "WPN_ELF_SECRET_SWORD", name: "精靈秘劍", slot: "WEAPON", atk: 78, price: 16000 },
  WPN_RAIKO_KATANA: { id: "WPN_RAIKO_KATANA", name: "妖刀．雷牙", slot: "WEAPON", atk: 92, price: 24000 },
  WPN_TITAN_GREATAXE: { id: "WPN_TITAN_GREATAXE", name: "雙手巨斧", slot: "WEAPON", atk: 84, price: 18000 },
  ACC_TANGTANG_AMULET: { id: "ACC_TANGTANG_AMULET", name: "嘟嘟的守護護符", slot: "ACCESSORY", str: 12, price: 9000 }
};
var UPGRADE_CONFIG = { maxLevel: 10, holyMaxLevel: 15, holyWeaponId: "WPN_HOLY_RAPIER", atkPerLevelPct: 0.08, tiers: [{ minLv: 1, maxLv: 3, successRate: 1, colCost: 150, reqMat: "BOAR_TUSK", matCount: 2 }, { minLv: 4, maxLv: 7, successRate: 0.65, colCost: 500, reqMat: "ORE_STEEL", matCount: 2 }, { minLv: 8, maxLv: 10, successRate: 0.5, colCost: 800, reqMat: "ORE_MITHRIL", matCount: 2, noDowngrade: true }, { minLv: 11, maxLv: 15, successRate: 0.4, colCost: 1200, reqMat: "ORE_MITHRIL", matCount: 3, noDowngrade: true }, { minLv: 16, maxLv: 20, successRate: 0.35, colCost: 1500, reqMat: "ORE_MITHRIL", matCount: 4, noDowngrade: true }] };
var VFX_CONFIG = {
  SKILL_VFX: {
    SKILL_SONIC_LEAP: { chargeColor: "#00E5FF", trailColor: "#00B0FF", coreColor: "#FFFFFF", particleCount: 18, hitstopSec: 0.04, shakeIntensity: 6 },
    SKILL_HORIZONTAL_SQUARE: { chargeColor: "#40C4FF", trailColor: "#18FFFF", coreColor: "#FFFFFF", shape: "DIAMOND_4_SLASH", hitstopSec: 0.03, shakeIntensity: 5 },
    SKILL_LINEAR: { chargeColor: "#FF4081", trailColor: "#F50057", coreColor: "#FF80AB", shape: "PIERCE_BEAM", hitstopSec: 0.03, shakeIntensity: 5 },
    SKILL_STAR_SPLASH: { chargeColor: "#FF80AB", trailColor: "#FF1744", coreColor: "#FFFFFF", shape: "MULTI_STAR_THRUST", hitstopSec: 0.02, shakeIntensity: 4 },
    SKILL_WHIRLWIND: { chargeColor: "#FF9100", trailColor: "#FF6D00", coreColor: "#FFD180", shape: "SPIN_RING_360", hitstopSec: 0.03, shakeIntensity: 6 },
    SKILL_EARTH_CLEAVE: { chargeColor: "#FF3D00", trailColor: "#DD2C00", coreColor: "#FFAB00", shape: "GROUND_CRACK_WAVE", hitstopSec: 0.06, shakeIntensity: 12 },
    ULT_STARBURST_STREAM: { chargeColor: "#00E5FF", trailColor: "#2979FF", secondaryTrailColor: "#7C4DFF", coreColor: "#FFFFFF", hitstopSec: 0.05, shakeIntensity: 10 },
    ULT_MOTHERS_ROSARIO: { chargeColor: "#FF4081", trailColor: "#E040FB", coreColor: "#FFFFFF", shape: "ELEVEN_CROSS_STAR", hitstopSec: 0.05, shakeIntensity: 10 },
    ULT_TITAN_SLAM: { chargeColor: "#FFD600", trailColor: "#FF6D00", coreColor: "#FFFFFF", hitstopSec: 0.07, shakeIntensity: 14 }
  },
  SYSTEM_VFX: {
    SWITCH_FLASH: { color: "#00E676", text: "SWITCH!!", duration: 0.6 },
    DODGE_AFTERIMAGE: { color: "rgba(0, 229, 255, 0.4)", count: 3 },
    WEAPON_GLOW_TIERS: { TIER_0: null, TIER_4: "#40C4FF", TIER_7: "#FFAB00", TIER_10: "#FF1744" },
    DEATH_SHATTER: { playerPolygonColor: "#00E5FF", enemyPolygonColor: "#FF5252", fragmentCount: 24 }
  }
};
var VFX_SKILL_OF = { SWORD: ["SKILL_SONIC_LEAP", "SKILL_HORIZONTAL_SQUARE"], RAPIER: ["SKILL_LINEAR", "SKILL_STAR_SPLASH"], AXE: ["SKILL_WHIRLWIND", "SKILL_EARTH_CLEAVE"], KATANA: ["SKILL_SONIC_LEAP", "SKILL_STAR_SPLASH"] };
var VFX_ULT_OF = { NOVICE: "ULT_STARBURST_STREAM", PARTNER_BLACK_BLADE: "ULT_STARBURST_STREAM", PARTNER_RAPIER: "ULT_MOTHERS_ROSARIO", PARTNER_SMITH: "ULT_TITAN_SLAM", PARTNER_03: "ULT_STARBURST_STREAM", PARTNER_MERCHANT_AXE: "ULT_TITAN_SLAM", PARTNER_KATANA: "ULT_STARBURST_STREAM", PARTNER_TAMER: "ULT_MOTHERS_ROSARIO", PARTNER_GUIDE: "ULT_STARBURST_STREAM" };
var MIN_RECOVERY_TIME = 0.15;
var MAX_MOVE_SPEED = 6.3;
var SPEED_MULT = 1.5;
var WEAPON_TYPES = {
  SWORD: {
    name: "單手劍",
    atkCd: 0.38,
    normalCoef: 1,
    range: 1.9,
    angle: Math.PI / 3,
    critBonus: 0,
    knockback: 0.3,
    skill1: { name: "疾風突刺", windup: 0.25, dashTime: 0.2, speed: 14, mult: 3.2, cd: 2.5 },
    skill2: { name: "十字迴旋斬", hits: 4, mult: 0.9, range: 2.2, angle: Math.PI / 2, cd: 6 }
  },
  RAPIER: {
    name: "細劍",
    atkCd: 0.28,
    normalCoef: 0.7,
    range: 2.3,
    angle: Math.PI / 9,
    critBonus: 0.1,
    knockback: 0.1,
    skill1: { name: "線性突刺", windup: 0.15, dashTime: 0.16, speed: 17, mult: 2.6, cd: 2 },
    skill2: { name: "星屑飛濺", hits: 6, mult: 0.55, range: 2.3, angle: Math.PI / 6, cd: 7 }
  },
  KATANA: {
    name: "太刀",
    atkCd: 0.34,
    normalCoef: 1.05,
    range: 2.1,
    angle: Math.PI / 3.2,
    critBonus: 0.06,
    knockback: 0.25,
    skill1: { name: "迴旋槍陣", windup: 0.2, dashTime: 0.18, speed: 15, mult: 3, cd: 2.4 },
    skill2: { name: "櫻花亂舞斬", hits: 5, mult: 0.8, range: 2.4, angle: Math.PI / 2, cd: 7 }
  },
  AXE: {
    name: "雙手大斧",
    atkCd: 0.55,
    normalCoef: 1.25,
    range: 2.1,
    angle: Math.PI / 2,
    critBonus: 0,
    knockback: 0.8,
    skill1: { name: "旋風斬", windup: 0.3, dashTime: 0.35, speed: 5, mult: 2.2, cd: 3, aoe: true },
    skill2: { name: "大地裂斬", hits: 1, mult: 3, range: 2.8, angle: Math.PI, cd: 8, stun: 0.8 }
  }
};
var WEAPON_TYPE_OF = { WPN_TRAINING_SWORD: "SWORD", WPN_STEEL_SWORD: "SWORD", WPN_DARK_BLADE_PROTO: "SWORD", WPN_KNIGHT_RAPIER: "RAPIER", WPN_HEAVY_BATTLEAXE: "AXE", WPN_HOLY_RAPIER: "RAPIER", WPN_YOKAI_KATANA: "KATANA", WPN_BLACK_BLADE: "SWORD", WPN_ELF_SECRET_SWORD: "SWORD", WPN_RAIKO_KATANA: "KATANA", WPN_TITAN_GREATAXE: "AXE" };
var LOOT_TABLES = {};
for (const k in MONSTER_CONFIG)
  LOOT_TABLES[k] = MONSTER_CONFIG[k].lootTable || [];
var RABBIT_CFG = { id: "RAGOUT_RABBIT", name: "霜火兔", color: "#f2f2f2", svda: { str: 1, vit: 1, dex: 20, agi: 30 }, stats: { maxHp: 30, moveSpeed: 3.36, exp: 100, colMin: 0, colMax: 0 }, aiRanges: { aggroRadius: 6, roamRadius: 2, leashRadius: 99 }, skills: [], lootTable: [{ itemId: "RAGOUT_RABBIT_MEAT", chance: 1, min: 1, max: 1 }, { itemId: "ORE_STEEL", chance: 1, min: 2, max: 3 }] };
var CHARACTER_ROSTER = {
  NOVICE: { id: "NOVICE", name: "新手隊長", color: "#3d7bd6", preferredWeapon: "SWORD", isImmortal: true, baseSvda: { str: 8, vit: 10, dex: 8, agi: 8 }, baseHp: 150, moveSpeed: 2.8, passive: "先鋒者覺醒", passiveDesc: "HP<30%受傷-20%", growthPerLv: { str: 2, vit: 2, dex: 2, agi: 3 }, unlock: "初始角色", ult: { name: "黑刀・破界連斬", cd: 12, hits: 3, mult: 1.1, range: 2.4, angle: Math.PI * 2 / 3, heal: 0.15 }, switchSkill: { name: "救援斜斬", mult: 1.4, buff: "heal" } },
  PARTNER_BLACK_BLADE: { id: "PARTNER_BLACK_BLADE", name: "波琳", badge: "🌙 星導劍姬", origin: "F1 主線相遇", color: "#1a1a22", preferredWeapon: "SWORD", baseSvda: { str: 14, vit: 11, dex: 16, agi: 14 }, baseHp: 180, moveSpeed: 3.1, passive: "星導演算", passiveDesc: "戰技後搖-15%", growthPerLv: { str: 3, vit: 4, dex: 3, agi: 2 }, unlock: "擊敗第1層領主", ult: { name: "蒼星連流擊", cd: 16, hits: 8, mult: 0.75, range: 2.6, angle: Math.PI * 110 / 180 }, switchSkill: { name: "系統解析斬", mult: 2, buff: "atk" } },
  PARTNER_RAPIER: { id: "PARTNER_RAPIER", name: "艾比", badge: "⚔️ 疾風劍姬", origin: "F2 迷宮相遇", color: "#e8e8f2", preferredWeapon: "RAPIER", baseSvda: { str: 12, vit: 10, dex: 15, agi: 18 }, baseHp: 165, moveSpeed: 3.3, passive: "疾風劍意", passiveDesc: "普攻20%追加一刺", growthPerLv: { str: 2, vit: 3, dex: 5, agi: 2 }, unlock: "抵達第2層迷宮", ult: { name: "黑閃六連斬", cd: 15, hits: 6, mult: 0.9, range: 2.8, angle: Math.PI / 6, crit: true }, switchSkill: { name: "瞬步穿刺", mult: 1.7, buff: "crit" } },
  PARTNER_SMITH: { id: "PARTNER_SMITH", name: "艾莉兒", badge: "🔨 鍛造師", origin: "F3 野外相遇", color: "#d96a8a", preferredWeapon: "AXE", baseSvda: { str: 16, vit: 18, dex: 8, agi: 8 }, baseHp: 260, moveSpeed: 2.7, passive: "爐火之心", passiveDesc: "霸體+防禦提升", growthPerLv: { str: 4, vit: 5, dex: 1, agi: 1 }, unlock: "抵達第3層野外", ult: { name: "爆炎鍛錘崩擊", cd: 16, hits: 1, mult: 3.8, range: 3.8, angle: Math.PI, stun: 2 }, switchSkill: { name: "震地鐵錘", mult: 1.5, buff: "shield" } },
  PARTNER_03: { id: "PARTNER_03", name: "艾利", badge: "🐈‍⬛ 記憶守護者", origin: "F4 水鏡之都", color: "#4a5a7a", preferredWeapon: "SWORD", baseSvda: { str: 18, vit: 16, dex: 20, agi: 18 }, baseHp: 230, moveSpeed: 3.2, passive: "記憶迴響", passiveDesc: "換位全屬性+15%／8秒", growthPerLv: { str: 3, vit: 4, dex: 4, agi: 3 }, unlock: "第4層水鏡之都劇情對話", ult: { name: "櫻華守護舞", cd: 15, hits: 5, mult: 1, range: 2.8, angle: Math.PI * 2 / 3 }, switchSkill: { name: "羈絆反擊", mult: 1.9, buff: "allStats" } },
  PARTNER_MERCHANT_AXE: { id: "PARTNER_MERCHANT_AXE", name: "緹娜", badge: "\uD83C\uDFEA 商隊鐵壁・豪爽女商人", origin: "F6 主線加入", color: "#5a3a1e", preferredWeapon: "AXE", baseSvda: { str: 24, vit: 28, dex: 12, agi: 12 }, baseHp: 380, moveSpeed: 2.8, passive: "商隊鐵壁", passiveDesc: "霸體+防禦大幅提升", growthPerLv: { str: 4, vit: 6, dex: 2, agi: 2 }, unlock: "擊敗第6層領主雙頭炎冰魔像", ult: { name: "泰坦護城斬", cd: 16, hits: 1, mult: 4.2, range: 4, angle: Math.PI, stun: 2 }, switchSkill: { name: "盾牌重壓", mult: 1.8, buff: "shield" } },
  PARTNER_KATANA: { id: "PARTNER_KATANA", name: "薇琪", badge: "🔥 古跡槍姬", origin: "F7 鬥技場加入", color: "#c23a22", preferredWeapon: "KATANA", baseSvda: { str: 26, vit: 22, dex: 28, agi: 26 }, baseHp: 320, moveSpeed: 3.3, passive: "古跡守護者", passiveDesc: "換位迴旋槍陣灼燒周圍敵人", growthPerLv: { str: 4, vit: 4, dex: 4, agi: 3 }, unlock: "擊敗第7層領主百獸霸王・雷歐", ult: { name: "蒼龍貫星槍", cd: 15, hits: 6, mult: 1, range: 2.8, angle: Math.PI * 2 / 3 }, switchSkill: { name: "迴旋槍陣", mult: 2.1, buff: "flame" } },
  PARTNER_TAMER: { id: "PARTNER_TAMER", name: "艾波", badge: "🐉 幻獸使", origin: "F8 雪原加入", color: "#e88ab0", preferredWeapon: "RAPIER", baseSvda: { str: 20, vit: 20, dex: 30, agi: 30 }, baseHp: 290, moveSpeed: 3.4, passive: "幻獸加護", passiveDesc: "換位疾風撲擊並持續回復隊長HP", growthPerLv: { str: 3, vit: 4, dex: 5, agi: 4 }, unlock: "擊敗第8層領主極冰女帝・尤米爾", ult: { name: "雙獸吐息連擊", cd: 15, hits: 6, mult: 0.95, range: 2.8, angle: Math.PI / 2 }, switchSkill: { name: "疾風撲擊", mult: 1.8, buff: "dragonHeal" } },
  PARTNER_GUIDE: { id: "PARTNER_GUIDE", name: "星璃", badge: "🌸 支線嚮導少女", origin: "F17 試煉後", color: "#f2d8e8", preferredWeapon: "SWORD", baseSvda: { str: 34, vit: 40, dex: 30, agi: 24 }, baseHp: 520, moveSpeed: 3, passive: "心之守護", passiveDesc: "防禦提升／守護反擊", growthPerLv: { str: 4, vit: 6, dex: 3, agi: 2 }, unlock: "第17層擊敗聖劍影試煉", ult: { name: "心之光連斬", cd: 16, hits: 8, mult: 1.05, range: 2.8, angle: Math.PI / 4 }, switchSkill: { name: "心之守護反擊", mult: 1.9, buff: "shield" } }
};
var SHOP_CONFIG = {
  ITEM_SHOP: {
    shopId: "ITEM_SHOP",
    name: "黑塔補給站",
    npc: "千尋屋小春",
    itemsForSale: [{ itemId: "POTION_HP_SMALL", unlockFloor: 1 }, { itemId: "POTION_HP_MID", unlockFloor: 6 }, { itemId: "POTION_HP_LARGE", unlockFloor: 11 }, { itemId: "POTION_HP_ELIXIR", unlockFloor: 16 }, { itemId: "CRYSTAL_TELEPORT", unlockFloor: 1 }, { itemId: "CRYSTAL_ANTIDOTE", unlockFloor: 2 }, { itemId: "POTION_ATK_BUFF", unlockFloor: 2 }, { itemId: "REVIVE_CRYSTAL", unlockFloor: 3 }, { itemId: "REVIVE_CRYSTAL_NORMAL", unlockFloor: 6 }, { itemId: "REVIVE_CRYSTAL_ADVANCED", unlockFloor: 7 }],
    alchemyRecipes: [{ outputItemId: "POTION_HP_SMALL", outputCount: 1, reqMat: "SLIME_GEL", reqCount: 3, colCost: 10 }, { outputItemId: "CRYSTAL_ANTIDOTE", outputCount: 1, reqMat: "VENOM_SAC", reqCount: 2, colCost: 20 }]
  },
  EQUIP_SHOP: { shopId: "EQUIP_SHOP", name: "前線武具交易所", npc: "鍛冶屋柚葉", itemsForSale: [{ itemId: "ARMOR_CLOTH_TUNIC", unlockFloor: 1 }, { itemId: "WPN_STEEL_SWORD", unlockFloor: 1 }, { itemId: "ACC_POWER_RING_1", unlockFloor: 1 }, { itemId: "ACC_WIND_BOOTS", unlockFloor: 2 }, { itemId: "PROTECT_STONE", unlockFloor: 2 }, { itemId: "OFFHAND_SHIELD", unlockFloor: 1 }, { itemId: "HELM_IRON", unlockFloor: 1 }, { itemId: "GLOVES_LEATHER", unlockFloor: 1 }, { itemId: "BOOTS_TRAVEL", unlockFloor: 1 }] },
  BLACKSMITH: {
    shopId: "BLACKSMITH",
    name: "大師鍛造工坊",
    npc: "鐵原凪",
    features: ["UPGRADE_WEAPON", "SALVAGE_EQUIP"],
    salvageYield: { FLOOR_1_EQUIP: { matId: "BOAR_TUSK", count: 2 }, FLOOR_2_EQUIP: { matId: "ORE_STEEL", count: 2 }, FLOOR_3_EQUIP: { matId: "ORE_MITHRIL", count: 2 }, FLOOR_4_EQUIP: { matId: "ORE_MITHRIL", count: 3 }, FLOOR_5_EQUIP: { matId: "ORE_MITHRIL", count: 4 }, FLOOR_6_EQUIP: { matId: "ORE_MITHRIL", count: 5 }, FLOOR_7_EQUIP: { matId: "ORE_MITHRIL", count: 6 }, FLOOR_8_EQUIP: { matId: "ORE_MITHRIL", count: 7 }, FLOOR_9_EQUIP: { matId: "ORE_MITHRIL", count: 8 }, FLOOR_10_EQUIP: { matId: "ORE_MITHRIL", count: 10 } }
  }
};
var EQUIP_FLOOR = { WPN_STEEL_SWORD: 1, ARMOR_CLOTH_TUNIC: 1, ARMOR_BOAR_LEATHER: 1, ACC_POWER_RING_1: 1, WPN_KNIGHT_RAPIER: 2, WPN_HEAVY_BATTLEAXE: 2, ACC_WIND_BOOTS: 2, WPN_DARK_BLADE_PROTO: 3, ARMOR_COAT_OF_MIDNIGHT: 3, ACC_BERSERKER_CHARM: 3, ACC_SHADOW_EMBLEM: 3, ACC_PROOF_OF_BEATER: 3, ACC_SEA_PEARL: 4, ACC_VOID_EMBLEM: 5, ACC_GEAR_CORE: 6, ACC_LION_FANG: 7, ACC_FROST_CROWN: 8, ACC_ELF_TWIN_BADGE: 9, WPN_HOLY_RAPIER: 9, ACC_SAKURA_CREST: 10, WPN_YOKAI_KATANA: 10, ARMOR_SAKURA_HAORI: 10, WPN_BLACK_BLADE: 5, WPN_TITAN_GREATAXE: 6, ACC_TANGTANG_AMULET: 8, WPN_ELF_SECRET_SWORD: 9, WPN_RAIKO_KATANA: 10, OFFHAND_SHIELD: 1, HELM_IRON: 1, GLOVES_LEATHER: 1, BOOTS_TRAVEL: 1 };
var SIGNATURE_GEAR = {
  PARTNER_BLACK_BLADE: { itemId: "WPN_BLACK_BLADE", slot: "WEAPON", name: "黑刀流共鳴", desc: "戰技傷害+25%、奧義+2段" },
  PARTNER_RAPIER: { itemId: "WPN_HOLY_RAPIER", slot: "WEAPON", name: "疾風流星", desc: "暴擊率+20%、閃避留下傷害光影（附近敵人受30%攻擊傷害）" },
  PARTNER_SMITH: { itemId: "WPN_TITAN_GREATAXE", slot: "WEAPON", name: "鍛造師的共鳴", desc: "普攻30%機率範圍震波（50%攻擊傷害）、防禦+20%" },
  PARTNER_03: { itemId: "WPN_ELF_SECRET_SWORD", slot: "WEAPON", name: "記憶守護者的加護", desc: "全屬性+15%（攻擊/防禦/HP上限/暴擊/跑速）" },
  PARTNER_KATANA: { itemId: "WPN_RAIKO_KATANA", slot: "WEAPON", name: "極速居合", desc: "換位進場首擊必定暴擊2.5倍" },
  PARTNER_TAMER: { itemId: "ACC_TANGTANG_AMULET", slot: "ACCESSORY", name: "嘟嘟的祝福", desc: "換位治療翻倍、戰鬥中每5秒回復2% HP" }
};
var BOSS_DROPS = {
  1: { signature: { itemId: "ARMOR_COAT_OF_MIDNIGHT", chance: 0.65 }, rareMat: { itemId: "ORE_IRON", chance: 0.85, count: 2 }, sGear: { itemId: "ARMOR_BOAR_LEATHER", chance: 0.35 } },
  2: { signature: { itemId: "ACC_BERSERKER_CHARM", chance: 0.68 }, rareMat: { itemId: "ORE_STEEL", chance: 0.85, count: 2 }, sGear: { itemId: "WPN_KNIGHT_RAPIER", chance: 0.35 } },
  3: { signature: { itemId: "WPN_DARK_BLADE_PROTO", chance: 0.7 }, rareMat: { itemId: "ORE_MITHRIL", chance: 0.85, count: 2 }, sGear: { itemId: "ACC_SHADOW_EMBLEM", chance: 0.35 } },
  4: { signature: { itemId: "ACC_SEA_PEARL", chance: 0.66 }, rareMat: { itemId: "MAT_MERMAN_SCALE", chance: 0.85, count: 2 }, sGear: { itemId: "WPN_DARK_BLADE_PROTO", chance: 0.35 } },
  5: { signature: { itemId: "WPN_BLACK_BLADE", chance: 0.72 }, rareMat: { itemId: "MAT_ECTOPLASM", chance: 0.85, count: 2 }, sGear: { itemId: "ACC_VOID_EMBLEM", chance: 0.35 } },
  6: { signature: { itemId: "WPN_TITAN_GREATAXE", chance: 0.7 }, rareMat: { itemId: "MAT_GEAR", chance: 0.85, count: 2 }, sGear: { itemId: "ACC_GEAR_CORE", chance: 0.35 } },
  7: { signature: { itemId: "ACC_LION_FANG", chance: 0.68 }, rareMat: { itemId: "MAT_SCORPION_TAIL", chance: 0.85, count: 2 }, sGear: { itemId: "ARMOR_SAKURA_HAORI", chance: 0.35 } },
  8: { signature: { itemId: "ACC_TANGTANG_AMULET", chance: 0.75 }, rareMat: { itemId: "MAT_FROST_FANG", chance: 0.85, count: 2 }, sGear: { itemId: "ACC_FROST_CROWN", chance: 0.35 } },
  9: { signature: { itemId: "WPN_ELF_SECRET_SWORD", chance: 0.73 }, rareMat: { itemId: "MAT_ELF_ESSENCE", chance: 0.85, count: 2 }, sGear: { itemId: "DROP_F9_PURPLE_WEAPON", chance: 0.35 } },
  10: { signature: { itemId: "WPN_RAIKO_KATANA", chance: 0.65 }, rareMat: { itemId: "MAT_SAKURA_PETAL", chance: 0.85, count: 2 }, sGear: { itemId: "ACC_SAKURA_CREST", chance: 0.35 } }
};
var NPC_INFO_QUEST_CONFIG = {
  price: 300,
  fieldKills: 5,
  collectCount: 2,
  eliteKills: 1,
  materialByFloor: { 1: "BOAR_TUSK", 2: "VENOM_SAC", 3: "ORE_MITHRIL", 4: "MAT_MERMAN_SCALE", 5: "MAT_ECTOPLASM", 6: "MAT_GEAR", 7: "MAT_SCORPION_TAIL", 8: "MAT_FROST_FANG", 9: "MAT_ELF_ESSENCE", 10: "MAT_SAKURA_PETAL" }
};
var NPC_CONFIG = {
  TOWN_NPCS: [
    { id: "NPC_ITEM_MERCHANT", name: "千尋屋小春", role: "SHOP_ITEM", kind: "shopItem", gridPos: { x: 7, y: 5 }, indicatorColor: "#00E676", greeting: "歡迎來到補給站！進迷宮前別忘了帶上幾顆「傳送水晶」保命喔。" },
    { id: "NPC_EQUIP_MERCHANT", name: "鍛冶屋柚葉", role: "SHOP_EQUIP", kind: "shopEquip", gridPos: { x: 15, y: 5 }, indicatorColor: "#29B6F6", greeting: "第 2 層以上死亡可是會噴裝備的，多買幾件備用防具吧！有打到「霜火兔肉」我出高價收！" },
    { id: "NPC_BLACKSMITH", name: "鐵原凪", role: "BLACKSMITH", kind: "forge", gridPos: { x: 22.5, y: 6 }, indicatorColor: "#FF9100", greeting: "只要有礦石跟 金幣，我就能幫你把武器敲上 +10！聖潔細劍更能敲上 +15。超過 +4 記得帶保護石。" },
    { id: "NPC_SQUAD_OFFICER", name: "白鳥奏", role: "SQUAD_MENU", kind: "squad", gridPos: { x: 5, y: 13 }, indicatorColor: "#E040FB", greeting: "單打獨鬥在黑塔是活不下去的，在這裡編制你的雙人小隊與 換位搭檔吧！" },
    { id: "NPC_TELEPORT_GATE", name: "星野栞", role: "FLOOR_TELEPORT", kind: "gate", gridPos: { x: 20, y: 16.5 }, indicatorColor: "#00E5FF", greeting: "請選擇要傳送的樓層。注意：第 3~6 層死亡掉裝、第 7 層起試煉容錯大幅降低！" },
    { id: "NPC_NPC_INFO", name: "夜月薰", role: "BOSS_INTEL", kind: "npc_info", gridPos: { x: 22.5, y: 13.8 } /* 10-4-2：夜月薰移中東南岸，避開東木橋引道與右下 */, indicatorColor: "#FFD76A", greeting: "喲，先鋒者。接我的情報委託免費解鎖本層領主情報，或300 金幣直接買，童叟無欺。" }
  ],
  EVENT_NPCS: {
    STORY_UNLOCK_RAPIER: { id: "STORY_UNLOCK_RAPIER", name: "艾比", floor: 2, zone: "DUNGEON_MID_ROOM", triggerOnce: true, dialogue: ["「呼……謝謝你幫忙引開那些蜥蜴人！討伐第 2 層領主之後，我就正式與你組隊。」", "「如果不介意的話，接下來請讓我與你組隊一起冒險吧！」"], rewardAction: { type: "UNLOCK_CHARACTER", charId: "PARTNER_RAPIER" } },
    STORY_UNLOCK_AXE: { id: "STORY_UNLOCK_AXE", name: "野外遇見鍛造師艾莉兒", floor: 3, zone: "FIELD_DEEP", triggerOnce: true, dialogue: ["艾莉兒：「喂！這層的影縫忍殺者速度快得要命，我的鍛錘差點跟不上！」", "艾莉兒：「好啦，算我欠你一次。前面交給我，你儘管在背後輸出吧！」"], rewardAction: { type: "UNLOCK_CHARACTER", charId: "PARTNER_SMITH" } },
    STORY_UNLOCK_ELF: { id: "STORY_UNLOCK_ELF", name: "艾利", floor: 4, zone: "TOWN", triggerOnce: true, dialogue: ["艾利：「水都的運河很安靜……我還是會有點害怕。」", "艾利：「但我想和大家一起活下去。接下來的冒險，讓我以 換位搭檔的身分與你並肩作戰。」"], rewardAction: { type: "UNLOCK_CHARACTER", charId: "PARTNER_03" } }
  }
};
var CHAR_STYLE = { NOVICE: { cape: "#1d3f8e", body: "#3d7bd6", trim: "#cfe0ff", weapon: "#e8f2ff", kind: "SWORD" }, PARTNER_BLACK_BLADE: { cape: "#0c0c12", body: "#1a1a22", trim: "#5a6a8a", weapon: "#2a2a3a", kind: "SWORD" }, PARTNER_RAPIER: { cape: "#c22e3a", body: "#f2f2f8", trim: "#c22e3a", weapon: "#f4f8ff", kind: "RAPIER" }, PARTNER_SMITH: { cape: "#8e3a55", body: "#d96a8a", trim: "#ffe3ec", weapon: "#d8b078", kind: "AXE" }, PARTNER_03: { cape: "#2c3a55", body: "#4a5a7a", trim: "#d8e4ff", weapon: "#c8d8ff", kind: "SWORD" }, PARTNER_MERCHANT_AXE: { cape: "#4a2e16", body: "#7a5230", trim: "#e8c98a", weapon: "#d8b078", kind: "AXE" }, PARTNER_KATANA: { cape: "#8e1f1f", body: "#c23a22", trim: "#ffd76a", weapon: "#ffb02e", kind: "KATANA" }, PARTNER_TAMER: { cape: "#a54a72", body: "#e88ab0", trim: "#fff0f6", weapon: "#ffd8e8", kind: "RAPIER" }, PARTNER_GUIDE: { cape: "#d88ab0", body: "#fff2f7", trim: "#f2b8d0", weapon: "#ffe9f2", kind: "SWORD" } };
var MAIN_QUESTS = [{"floor":1,"title":"金山街．初戰宣言","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"黑塔的試煉已經展開。先去向白鳥奏報到，再走訪工坊與市集摸清第 1 層的生存規則，最後用實戰證明你能站上領主前線。","acceptLines":["白鳥奏：「你來得正好。黑塔剛立下契約，城裡已經開始流傳關於『先鋒者』的傳聞——據說有人握著不外傳的樓層情報。」","白鳥奏：「先別急著信流言。等把基礎戰力與補給練穩，再去向武具商鍛冶屋柚葉探聽風聲。」","白鳥奏：「在黑塔裡，活著帶回情報的人才有資格談下一步。」"],"complete":"幹得好！討伐巴爾克後，波琳認可了你的實戰判斷並選擇與你同行，第 1 層正式突破！","completeLines":["白鳥奏：「巴爾克討伐成功！你在領主房的應對，緋紅誓約都看在眼裡。」","白鳥奏：「波琳雖然嘴硬又孤高，但關鍵時刻沒掉鏈子。」","白鳥奏：「從現在起，你們就是緋紅誓約的搭檔。準備迎戰下一層吧。」"],"steps":[{"id":"Q1_1","title":"黑塔試煉的開端","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「當先鋒者聽到塔主宣讀黑塔契約之後，金山街到處都是哭聲。踏進來的人，都得自己承擔進退的代價。」","白鳥奏：「但總得有人先撐起防線。既然你願意接下這份試煉，我就把你排進前鋒名單。」","白鳥奏：「先去鍛造工坊找鐵原凪，把揮劍與收招的節奏練出來。」"],"introDialogue":["白鳥奏：「當先鋒者聽到塔主宣讀黑塔契約之後，金山街到處都是哭聲。踏進來的人，都得自己承擔進退的代價。」","白鳥奏：「但總得有人先撐起防線。既然你願意接下這份試煉，我就把你排進前鋒名單。」","白鳥奏：「先去鍛造工坊找鐵原凪，把揮劍與收招的節奏練出來。」"],"completeDialogue":["白鳥奏：「眼神定下來了。帶著這份判斷力去第 1 層吧。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q1_2","title":"戰技的基礎","type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","scene":"TOWN","label":"找鍛造師鐵原凪對話","dialogue":["鐵原凪：「別把戰技當成無腦連點。每一套戰技都有起手、命中與收招空檔，硬接尾刀只會把自己送進墓碑。」","鐵原凪：「真正能活下來的，是算準『收招前那半拍』立刻側移或格檔，讓敵人打空再反咬。」","鐵原凪：「先去翡翠原野拿史萊姆王國斥候當靶子，把出招、閃避跟換位手感磨順。」"],"introDialogue":["鐵原凪：「別把戰技當成無腦連點。每一套戰技都有起手、命中與收招空檔，硬接尾刀只會把自己送進墓碑。」","鐵原凪：「真正能活下來的，是算準『收招前那半拍』立刻側移或格檔，讓敵人打空再反咬。」","鐵原凪：「先去翡翠原野拿史萊姆王國斥候當靶子，把出招、閃避跟換位手感磨順。」"],"completeDialogue":["鐵原凪：「節奏對了，刀才算長在你的手上。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","n":1,"label":"找鍛造師鐵原凪對話","scene":"TOWN"}]},{"id":"Q1_3","title":"草原初陣","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 3 隻史萊姆王國斥候","dialogue":["旁白：「翡翠原野吹著冷風，史萊姆王國斥候在草叢間起伏逼近。」","旁白：「第一刀難免緊繃，但只要抓準距離，刀鋒就能穩穩壓住戰線。」"],"introDialogue":["旁白：「翡翠原野吹著冷風，史萊姆王國斥候在草叢間起伏逼近。」","旁白：「第一刀難免緊繃，但只要抓準距離，刀鋒就能穩穩壓住戰線。」"],"completeDialogue":["旁白：「三隻史萊姆化作光屑與灰燼消散，你在黑塔的第一場勝仗落袋。」"],"objectives":[{"type":"kill","id":"SLIME","n":3,"label":"在野外擊敗 3 隻史萊姆王國斥候"}]},{"id":"Q1_4","title":"補給的重要性","type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","scene":"TOWN","label":"找道具商千尋屋小春對話","dialogue":["千尋屋小春：「回復藥水是循序恢復，不是見底才按的奇蹟按鈕；血線掉到警戒區前就得先拉回來。」","千尋屋小春：「傳送水晶能救命，但領主房內無法生效。開門前先確認背包與退路。」","千尋屋小春：「草原上的突進牙豬衝撞很沉，去清掉 4 隻，讓我看看你的走位。」"],"introDialogue":["千尋屋小春：「回復藥水是循序恢復，不是見底才按的奇蹟按鈕；血線掉到警戒區前就得先拉回來。」","千尋屋小春：「傳送水晶能救命，但領主房內無法生效。開門前先確認背包與退路。」","千尋屋小春：「草原上的突進牙豬衝撞很沉，去清掉 4 隻，讓我看看你的走位。」"],"completeDialogue":["千尋屋小春：「提前補血、留好退路。這兩條別用命去換。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","n":1,"label":"找道具商千尋屋小春對話","scene":"TOWN"}]},{"id":"Q1_5","title":"獠牙的威脅","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻突進牙豬","dialogue":["旁白：「突進牙豬刨地蓄力，噴出的白氣劃出明顯的衝鋒線。」","旁白：「正面硬扛最划不來——誘牠撞偏，再從側翼輸出。」"],"introDialogue":["旁白：「突進牙豬刨地蓄力，噴出的白氣劃出明顯的衝鋒線。」","旁白：「正面硬扛最划不來——誘牠撞偏，再從側翼輸出。」"],"completeDialogue":["旁白：「牙豬群陸續倒下，你已經能讀出衝鋒前兆了。」"],"objectives":[{"type":"kill","id":"BOAR","n":4,"label":"在野外擊敗 4 隻突進牙豬"}]},{"id":"Q1_6","title":"第一把鍛造材料","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"FIELD","label":"收集 2 個野豬獠牙","dialogue":["旁白：「野豬獠牙是前期實用的鍛造素材，能用來強化武器與防具底子。」","旁白：「在塔裡省下每一份資源，關鍵時刻就會變成多一分容錯。」"],"introDialogue":["旁白：「野豬獠牙是前期實用的鍛造素材，能用來強化武器與防具底子。」","旁白：「在塔裡省下每一份資源，關鍵時刻就會變成多一分容錯。」"],"completeDialogue":["旁白：「把獠牙帶回城鎮交給武具商鍛冶屋柚葉，並順道確認流言。」"],"objectives":[{"type":"collect","id":"BOAR_TUSK","n":2,"from":"BOAR","label":"收集 2 個野豬獠牙"}]},{"id":"Q1_7","title":"武具商的忠告","type":"TALK_TO_NPC","npcKind":"shopEquip","npcName":"鍛冶屋柚葉","scene":"TOWN","label":"找武具商鍛冶屋柚葉對話","dialogue":["鍛冶屋柚葉：「兩根獠牙我收下了，回頭會幫你登錄進工坊備料。至於你問的先鋒流言……城裡確實吵得很兇。」","鍛冶屋柚葉：「聽說有個叫波琳的傢伙，早早就摸清領主階段變化卻不肯公開，害不少人以為她在藏私。」","鍛冶屋柚葉：「她還在城裡晃。與其聽風聲，不如自己去當面問清楚。」"],"introDialogue":["鍛冶屋柚葉：「兩根獠牙我收下了，回頭會幫你登錄進工坊備料。至於你問的先鋒流言……城裡確實吵得很兇。」","鍛冶屋柚葉：「聽說有個叫波琳的傢伙，早早就摸清領主階段變化卻不肯公開，害不少人以為她在藏私。」","鍛冶屋柚葉：「她還在城裡晃。與其聽風聲，不如自己去當面問清楚。」"],"completeDialogue":["鍛冶屋柚葉：「前線只認真本事，別被嘴砲帶偏。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"shopEquip","npcName":"鍛冶屋柚葉","n":1,"label":"找武具商鍛冶屋柚葉對話","scene":"TOWN"}]},{"id":"Q1_8","title":"孤高的波琳","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"與波琳對話","dialogue":["波琳：「白鳥奏派你來的？關於先鋒者的傳聞，我沒興趣逐條解釋。」","波琳：「在黑塔裡，單打獨鬥撐不久，但盲目抱團也只會一起陪葬。先看你有沒有資格站到門前。」","波琳：「迷宮深處的古代遺跡守衛會卡住路線，你先去清開哨兵，我隨後跟上。」"],"introDialogue":["波琳：「白鳥奏派你來的？關於先鋒者的傳聞，我沒興趣逐條解釋。」","波琳：「在黑塔裡，單打獨鬥撐不久，但盲目抱團也只會一起陪葬。先看你有沒有資格站到門前。」","波琳：「迷宮深處的古代遺跡守衛會卡住路線，你先去清開哨兵，我隨後跟上。」"],"completeDialogue":["波琳：「跟上節奏，別拖慢進度。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"與波琳對話","scene":"TOWN"}]},{"id":"Q1_9","title":"廢墟迷宮潛入","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"在迷宮擊敗 2 隻古代遺跡守衛","dialogue":["旁白：「迷霧壓低了視線，古代遺跡守衛的石眼在晦暗廊道中亮起。」","旁白：「視野受限時最忌躁進，穩步清點才是王道。」"],"introDialogue":["旁白：「迷霧壓低了視線，古代遺跡守衛的石眼在晦暗廊道中亮起。」","旁白：「視野受限時最忌躁進，穩步清點才是王道。」"],"completeDialogue":["旁白：「巡邏守衛瓦解，通往深處的關卡已經鬆動。」"],"objectives":[{"type":"kill","id":"SENTINEL","n":2,"label":"在迷宮擊敗 2 隻古代遺跡守衛"}]},{"id":"Q1_10","title":"盾牌重裝兵","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"擊敗菁英古代遺跡守衛","dialogue":["旁白：「菁英守衛架起巨盾，正面斬擊被死死擋住。」","旁白：「抓準牠轉身遲滯的空檔繞背，別在盾面上耗耐久。」"],"introDialogue":["旁白：「菁英守衛架起巨盾，正面斬擊被死死擋住。」","旁白：「抓準牠轉身遲滯的空檔繞背，別在盾面上耗耐久。」"],"completeDialogue":["旁白：「重盾崩裂倒地，領主房的大門隨之開啟。」"],"objectives":[{"type":"kill","id":"SENTINEL","n":1,"label":"擊敗菁英古代遺跡守衛"}]},{"id":"Q1_11","title":"冒險會議誓師","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏進行作戰會議","dialogue":["白鳥奏：「作戰會議定案。第 1 層領主『鐵甲巨熊・巴爾克』壓低血線後會改握雙手長槍，攻擊範圍與節奏都會突變。」","白鳥奏：「換武器的短暫停頓就是輸出視窗，但貪刀代價極高。」","白鳥奏：「波琳會跟你一起進場。把隊伍完整帶回來。」"],"introDialogue":["白鳥奏：「作戰會議定案。第 1 層領主『鐵甲巨熊・巴爾克』壓低血線後會改握雙手長槍，攻擊範圍與節奏都會突變。」","白鳥奏：「換武器的短暫停頓就是輸出視窗，但貪刀代價極高。」","白鳥奏：「波琳會跟你一起進場。把隊伍完整帶回來。」"],"completeDialogue":["白鳥奏：「緋紅誓約，全員戒備——第 1 層，突破！」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏進行作戰會議","scene":"TOWN"}]},{"id":"Q1_12","title":"契約同行","type":"KILL_BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 1 層領主 鐵甲巨熊・巴爾克","dialogue":["旁白：「石門在身後闔上，巴爾克掄起戰錘震裂地面，隨後在殘血時切換長槍突刺。」","波琳：「左翼交給我，換手時機別漏掉。」"],"introDialogue":["旁白：「石門在身後闔上，巴爾克掄起戰錘震裂地面，隨後在殘血時切換長槍突刺。」","波琳：「左翼交給我，換手時機別漏掉。」"],"completeDialogue":["波琳：「情報我共享，代價也算在帳上——既然你能撐到最後，這趟算你過關了。」","白鳥奏：「她沒有退縮，反而選擇與你並肩。緋紅誓約的搭檔，正式成形。」"],"objectives":[{"type":"boss","floor":1,"label":"討伐第 1 層領主 鐵甲巨熊・巴爾克"}]}],"rewardCol":500,"rewardChar":"PARTNER_BLACK_BLADE","rewardNote":"解鎖夥伴 波琳 與「小隊編制所」","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"SLIME","n":3,"label":"在野外擊敗 3 隻史萊姆王國斥候"},{"type":"kill","id":"BOAR","n":4,"label":"在野外擊敗 4 隻突進牙豬"},{"type":"collect","id":"BOAR_TUSK","n":2,"from":"BOAR","label":"收集 2 個野豬獠牙"},{"type":"kill","id":"SENTINEL","n":2,"label":"在迷宮擊敗 2 隻古代遺跡守衛"},{"type":"kill","id":"SENTINEL","n":1,"label":"擊敗菁英古代遺跡守衛"},{"type":"boss","floor":1,"label":"討伐第 1 層領主 鐵甲巨熊・巴爾克"}]},{"floor":2,"title":"風之谷村．黑市鍛造事件","npcKind":"npc_info","npcName":"夜月薰","scene":"TOWN","accept":"前線可沒那麼安穩！聽說風之谷村最近有人假冒工坊名義調包武器，先去找道具商千尋屋小春確認受害者證詞吧。","acceptLines":["夜月薰：「喲，先鋒者。第 2 層最近鬧『偽造鍛造印記事件』，好幾個人的武器被換成廢鐵。」","夜月薰：「道具商千尋屋小春那邊有受害者的紀錄。先去聊聊，別隨便把裝備交給陌生攤位。」","夜月薰：「這次情報算你免費——畢竟你還得活著去面對塔羅斯呢。」"],"complete":"身手不錯嘛！塔羅斯倒下後，艾比也正式加入你的隊伍；以後只要付點情報費，每一層領主的弱點我都幫你備好！","completeLines":["夜月薰：「塔羅斯倒了，黑市鍛造事件也順利落幕。幹得漂亮。」","夜月薰：「以後每一層領主的弱點情報，我都替你留一份。」","夜月薰：「當然，300 金幣，童叟無欺。」"],"steps":[{"id":"Q2_1","title":"岩壁之層的異變","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「第 2 層風之谷村，峽谷裡的據點。但前線玩家的裝備接連在維修後出問題。」","白鳥奏：「有人打著『免工本費強化』的招牌，暗地裡把好武器換成劣質仿品。」","白鳥奏：「先去找千尋屋小春，她那邊收齊了受害者的名單與證詞。」"],"introDialogue":["白鳥奏：「第 2 層風之谷村，峽谷裡的據點。但前線玩家的裝備接連在維修後出問題。」","白鳥奏：「有人打著『免工本費強化』的招牌，暗地裡把好武器換成劣質仿品。」","白鳥奏：「先去找千尋屋小春，她那邊收齊了受害者的名單與證詞。」"],"completeDialogue":["白鳥奏：「裝備就是第二條命。動這種手腳的人，跟背後捅刀沒兩樣。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q2_2","title":"千尋屋小春的擔憂","type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","scene":"TOWN","label":"找道具商千尋屋小春對話","dialogue":["千尋屋小春：「假工坊收走武器後，用仿造印記蓋上去再還回空殼，新手拿去打怪才發現根本砍不動。」","千尋屋小春：「另外，峽谷裡的針尾蜂怪最近特別躁動，解毒水晶先備好。」","千尋屋小春：「去清一清毒蜂，順便留意峽谷裡有沒有黑市窩藏的痕跡。」"],"introDialogue":["千尋屋小春：「假工坊收走武器後，用仿造印記蓋上去再還回空殼，新手拿去打怪才發現根本砍不動。」","千尋屋小春：「另外，峽谷裡的針尾蜂怪最近特別躁動，解毒水晶先備好。」","千尋屋小春：「去清一清毒蜂，順便留意峽谷裡有沒有黑市窩藏的痕跡。」"],"completeDialogue":["千尋屋小春：「正規鍛造師只有鐵原凪。記住她的工坊印記，別再認錯了。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","n":1,"label":"找道具商千尋屋小春對話","scene":"TOWN"}]},{"id":"Q2_3","title":"峽谷毒蜂群","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻針尾蜂怪","dialogue":["旁白：「針尾蜂怪的振翅聲在岩壁間迴盪，尾針泛著刺眼的紫光。」","旁白：「遠程毒針能躲就躲；一旦中毒，立刻補上解毒水晶。」"],"introDialogue":["旁白：「針尾蜂怪的振翅聲在岩壁間迴盪，尾針泛著刺眼的紫光。」","旁白：「遠程毒針能躲就躲；一旦中毒，立刻補上解毒水晶。」"],"completeDialogue":["旁白：「毒蜂群退散了。峽谷深處，精鋼礦脈在日光下閃著冷光。」"],"objectives":[{"type":"kill","id":"WASP","n":4,"label":"在野外擊敗 4 隻針尾蜂怪"}]},{"id":"Q2_4","title":"精鋼礦脈調查","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"FIELD","label":"收集 3 個精鋼礦","dialogue":["旁白：「精鋼礦是強化主武器的關鍵素材，鱗甲蜥蜴戰士正守在礦脈附近。」","旁白：「採集別貪快，先清掉威脅再動手。」"],"introDialogue":["旁白：「精鋼礦是強化主武器的關鍵素材，鱗甲蜥蜴戰士正守在礦脈附近。」","旁白：「採集別貪快，先清掉威脅再動手。」"],"completeDialogue":["旁白：「帶著礦石去找鐵原凪，她似乎已經比對出假印記的來源。」"],"objectives":[{"type":"collect","id":"ORE_STEEL","n":3,"from":"LIZARDMAN","label":"收集 3 個精鋼礦"}]},{"id":"Q2_5","title":"真假鍛造師","type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","scene":"TOWN","label":"找鍛造師鐵原凪對話","dialogue":["鐵原凪：「比對出來了。這批黑市商人偽造了我的印記，把好鐵拆走、只留下表面鍍層的廢料。」","鐵原凪：「更麻煩的是，他們勾結了峽谷裡的鱗甲蜥蜴戰士看守要道，不讓受害者追過去。」","鐵原凪：「先突破他們的防線，把屬於玩家的東西搶回來。」"],"introDialogue":["鐵原凪：「比對出來了。這批黑市商人偽造了我的印記，把好鐵拆走、只留下表面鍍層的廢料。」","鐵原凪：「更麻煩的是，他們勾結了峽谷裡的鱗甲蜥蜴戰士看守要道，不讓受害者追過去。」","鐵原凪：「先突破他們的防線，把屬於玩家的東西搶回來。」"],"completeDialogue":["鐵原凪：「要強化就來找我，每一鎚都明碼標價。去替大家討回公道吧。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","n":1,"label":"找鍛造師鐵原凪對話","scene":"TOWN"}]},{"id":"Q2_6","title":"鱗甲蜥蜴戰士防線","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻鱗甲蜥蜴戰士","dialogue":["旁白：「鱗甲蜥蜴戰士列成窄道防線，鐵灰色的鱗片反射著冷硬的光。」","旁白：「想追進迷宮與黑市窩點，只能正面破開這道關卡。」"],"introDialogue":["旁白：「鱗甲蜥蜴戰士列成窄道防線，鐵灰色的鱗片反射著冷硬的光。」","旁白：「想追進迷宮與黑市窩點，只能正面破開這道關卡。」"],"completeDialogue":["旁白：「防線瓦解了。城鎮裡，夜月薰似乎掌握了主謀的藏身處。」"],"objectives":[{"type":"kill","id":"LIZARDMAN","n":4,"label":"在野外擊敗 4 隻鱗甲蜥蜴戰士"}]},{"id":"Q2_7","title":"街巷情報販子","type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","scene":"TOWN","label":"與情報販子夜月薰對話","dialogue":["夜月薰：「喲，先鋒者。黑市窩點的座標想聽嗎？這次算你熟客價。」","夜月薰：「主謀把贓物藏在野外深處，周圍全是他買通的鱗甲蜥蜴護衛。」","夜月薰：「替大家追回裝備，以後我的情報費就給你打折。別翻車喔。」"],"introDialogue":["夜月薰：「喲，先鋒者。黑市窩點的座標想聽嗎？這次算你熟客價。」","夜月薰：「主謀把贓物藏在野外深處，周圍全是他買通的鱗甲蜥蜴護衛。」","夜月薰：「替大家追回裝備，以後我的情報費就給你打折。別翻車喔。」"],"completeDialogue":["夜月薰：「記住，情報跟血條一樣重要。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","n":1,"label":"與情報販子夜月薰對話","scene":"TOWN"}]},{"id":"Q2_8","title":"追擊黑市窩點","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"擊敗 3 隻鱗甲蜥蜴戰士（詐騙首腦護衛）","dialogue":["旁白：「守在貨箱前的護衛圍了上來，手裡的武器還帶著剛磨過的寒光。」","旁白：「被調包走的真品裝備，就在他們身後的鐵箱裡。」"],"introDialogue":["旁白：「守在貨箱前的護衛圍了上來，手裡的武器還帶著剛磨過的寒光。」","旁白：「被調包走的真品裝備，就在他們身後的鐵箱裡。」"],"completeDialogue":["旁白：「護衛倒下，鐵箱順利追回，受害者的武器終於物歸原主。」"],"objectives":[{"type":"kill","id":"LIZARDMAN","n":3,"label":"擊敗 3 隻鱗甲蜥蜴戰士（詐騙首腦護衛）"}]},{"id":"Q2_9","title":"峽谷迷宮探索","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"在迷宮擊敗 3 隻鱗甲蜥蜴戰士","dialogue":["旁白：「迷宮石壁刻著古老的獸角紋章，空氣裡瀰漫著濃重的鐵鏽味。」","旁白：「中繼房裡似乎傳來微弱的求救聲——先把巡邏的守衛清開。」"],"introDialogue":["旁白：「迷宮石壁刻著古老的獸角紋章，空氣裡瀰漫著濃重的鐵鏽味。」","旁白：「中繼房裡似乎傳來微弱的求救聲——先把巡邏的守衛清開。」"],"completeDialogue":["旁白：「你順手救下了受困於中繼房的艾比；她決定陪你一同前進。迷宮深處傳來巨石摩擦的轟鳴。」"],"objectives":[{"type":"kill","id":"LIZARDMAN","n":3,"label":"在迷宮擊敗 3 隻鱗甲蜥蜴戰士"}]},{"id":"Q2_10","title":"岩石巨人的阻攔","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"擊敗迷宮岩偶","dialogue":["旁白：「迷宮岩偶舉起雙拳砸地，大片圓形震波向外擴散。」","旁白：「用衝刺穿過空檔，落地後的短暫僵直就是反擊時機。」"],"introDialogue":["旁白：「迷宮岩偶舉起雙拳砸地，大片圓形震波向外擴散。」","旁白：「用衝刺穿過空檔，落地後的短暫僵直就是反擊時機。」"],"completeDialogue":["旁白：「岩偶崩裂成碎石，領主房的大門就在眼前。」"],"objectives":[{"type":"kill","id":"GOLEM","n":1,"label":"擊敗迷宮岩偶"}]},{"id":"Q2_11","title":"雙環領主弱點","type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","scene":"TOWN","label":"找夜月薰確認領主弱點","dialogue":["夜月薰：「玄鐵巨獸・塔羅斯，重擊會打出內環與外環交替的紅圈。」","夜月薰：「站位秘訣只有一個：卡住內外環之間的安全帶，等紅圈收掉再補刀。」","夜月薰：「原本 300 金幣的情報，這次當作謝禮免費送你。」"],"introDialogue":["夜月薰：「玄鐵巨獸・塔羅斯，重擊會打出內環與外環交替的紅圈。」","夜月薰：「站位秘訣只有一個：卡住內外環之間的安全帶，等紅圈收掉再補刀。」","夜月薰：「原本 300 金幣的情報，這次當作謝禮免費送你。」"],"completeDialogue":["夜月薰：「活著回來，以後每層的情報我都替你盯著。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","n":1,"label":"找夜月薰確認領主弱點","scene":"TOWN"}]},{"id":"Q2_12","title":"玄鐵巨獸的怒吼","type":"KILL_BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 2 層領主 玄鐵巨獸・塔羅斯","dialogue":["旁白：「塔羅斯重鎚轟裂地面，內外雙環紅圈接連亮起。」","夜月薰：「抓準安全帶！別站在紅圈裡貪刀！」"],"introDialogue":["旁白：「塔羅斯重鎚轟裂地面，內外雙環紅圈接連亮起。」","夜月薰：「抓準安全帶！別站在紅圈裡貪刀！」"],"completeDialogue":["夜月薰：「漂亮收工！假工坊的把戲也傳開了，再也沒人會上當。」","夜月薰：「我決定常駐城鎮。以後每層領主的弱點情報，300 金幣，童叟無欺。」"],"objectives":[{"type":"boss","floor":2,"label":"討伐第 2 層領主 玄鐵巨獸・塔羅斯"}]}],"rewardCol":1000,"rewardFlag":"npcInfoIntel","rewardNote":"開啟夜月薰情報功能；迷宮中繼房救援艾比並討伐領主後她正式入隊","returnKind":"npc_info","returnName":"夜月薰","returnScene":"TOWN","objectives":[{"type":"kill","id":"WASP","n":4,"label":"在野外擊敗 4 隻針尾蜂怪"},{"type":"collect","id":"ORE_STEEL","n":3,"from":"LIZARDMAN","label":"收集 3 個精鋼礦"},{"type":"kill","id":"LIZARDMAN","n":4,"label":"在野外擊敗 4 隻鱗甲蜥蜴戰士"},{"type":"kill","id":"LIZARDMAN","n":3,"label":"擊敗 3 隻鱗甲蜥蜴戰士（詐騙首腦護衛）"},{"type":"kill","id":"LIZARDMAN","n":3,"label":"在迷宮擊敗 3 隻鱗甲蜥蜴戰士"},{"type":"kill","id":"GOLEM","n":1,"label":"擊敗迷宮岩偶"},{"type":"boss","floor":2,"label":"討伐第 2 層領主 玄鐵巨獸・塔羅斯"}]},{"floor":3,"title":"迷惘森林．古林序曲","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"第 3 層的迷惘古林出現異變，先找波琳確認森林迷宮的現況，再趕去支援先行探路的艾比。","acceptLines":["白鳥奏：「第 3 層傳來急報：迷惘古林的戰線突然失控，墮落魔導騎士大舉出沒。」","白鳥奏：「波琳剛從林緣撤回來，掌握第一手情報。先去找她對齊情況。」","白鳥奏：「另外，艾比先一步進林探路卻斷了聯絡。拜託你了，先鋒者。」"],"complete":"太好了，森林的詛咒解除了！艾比與你的羈絆更進一步，接下來的前線也請繼續並肩前行！","completeLines":["白鳥奏：「格里姆討伐成功，古林的異變也總算告一段落。」","白鳥奏：「艾比那把俐落的快劍願意留下來陪你，真是再可靠不過的戰力。」","白鳥奏：「緋紅誓約的先鋒小隊，現在更有規模了。」"],"steps":[{"id":"Q3_1","title":"森林的異常","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"找波琳對話","dialogue":["波琳：「第 3 層的林間聚落分成森精靈與夜精靈兩派，最近衝突突然升級。」","波琳：「原本只是大型連續任務，但這次的敵軍動向……明顯有人暗中撥弄。」","波琳：「先回去聽白鳥奏怎麼說。公會裡似乎有人想趁亂撈好處。」"],"introDialogue":["波琳：「第 3 層的林間聚落分成森精靈與夜精靈兩派，最近衝突突然升級。」","波琳：「原本只是大型連續任務，但這次的敵軍動向……明顯有人暗中撥弄。」","波琳：「先回去聽白鳥奏怎麼說。公會裡似乎有人想趁亂撈好處。」"],"completeDialogue":["波琳：「就算只是駐守的居民，也不是可以隨便犧牲的數字。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"找波琳對話","scene":"TOWN"}]},{"id":"Q3_2","title":"無差別冒險派","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「有部分人主張把兩邊的精靈居民一併清掉，說這樣經驗值賺得快。」","白鳥奏：「那是短視，也是越界。緋紅誓約不能拿守衛的命當捷徑。」","白鳥奏：「林間的影縫忍殺者越來越多，先去清開威脅，保住精靈村落的外圍。」"],"introDialogue":["白鳥奏：「有部分人主張把兩邊的精靈居民一併清掉，說這樣經驗值賺得快。」","白鳥奏：「那是短視，也是越界。緋紅誓約不能拿守衛的命當捷徑。」","白鳥奏：「林間的影縫忍殺者越來越多，先去清開威脅，保住精靈村落的外圍。」"],"completeDialogue":["白鳥奏：「守住不該失去的東西，也是冒險的意義。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q3_3","title":"暗影中的殺機","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻影縫忍殺者","dialogue":["旁白：「影縫忍殺者的身形在霧裡若隱若現，突襲來得又快又狠。」","旁白：「留意周遭動靜。殺意貼近之前，林風會先停下來。」"],"introDialogue":["旁白：「影縫忍殺者的身形在霧裡若隱若現，突襲來得又快又狠。」","旁白：「留意周遭動靜。殺意貼近之前，林風會先停下來。」"],"completeDialogue":["旁白：「伏兵散去，林道深處傳來艾比熟悉的劍鳴與呼喊。」"],"objectives":[{"type":"kill","id":"ASSASSIN","n":4,"label":"在野外擊敗 4 隻影縫忍殺者"}]},{"id":"Q3_4","title":"林間的伏擊","type":"TALK_TO_NPC","npcKind":"storyRapier","npcName":"艾比","scene":"LABYRINTH","label":"與艾比對話","dialogue":["艾比：「幸好你跟上了！墮落魔導騎士突然從側翼包抄，把偵察路線封死了。」","艾比：「我能守住正面，但側面缺口得靠你補位。」","艾比：「先撕開這道包圍網，別讓他們拖慢我們。」"],"introDialogue":["艾比：「幸好你跟上了！墮落魔導騎士突然從側翼包抄，把偵察路線封死了。」","艾比：「我能守住正面，但側面缺口得靠你補位。」","艾比：「先撕開這道包圍網，別讓他們拖慢我們。」"],"completeDialogue":["艾比：「配合得真穩。走吧，接著往深處推進！」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyRapier","npcName":"艾比","n":1,"label":"與艾比對話","scene":"LABYRINTH"}]},{"id":"Q3_5","title":"並肩突圍","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻影縫忍殺者","dialogue":["旁白：「細劍的連刺俐落劃開薄霧，替你搶出了反擊的空檔。」","艾比：「左翼交給我！你負責壓住右邊的缺口！」"],"introDialogue":["旁白：「細劍的連刺俐落劃開薄霧，替你搶出了反擊的空檔。」","艾比：「左翼交給我！你負責壓住右邊的缺口！」"],"completeDialogue":["旁白：「包圍網被徹底撕開。艾比收劍吐了口氣，神情重新定下來。」"],"objectives":[{"type":"kill","id":"ASSASSIN","n":4,"label":"在野外擊敗 4 隻影縫忍殺者"}]},{"id":"Q3_6","title":"夜精靈的秘密","type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"夜精靈女騎士","scene":"LABYRINTH","label":"與夜精靈女騎士對話","dialogue":["艾利：「人類劍士……我是艾利，奉命看守古林的秘寶。」","艾利：「森精靈奪走秘寶，連衛隊也被黑霧侵蝕。這場爭端絕不是單純的誤會。」","艾利：「替我收集精靈符文碎片、修復封印護符，我就把真相交給你。」"],"introDialogue":["艾利：「人類劍士……我是艾利，奉命看守古林的秘寶。」","艾利：「森精靈奪走秘寶，連衛隊也被黑霧侵蝕。這場爭端絕不是單純的誤會。」","艾利：「替我收集精靈符文碎片、修復封印護符，我就把真相交給你。」"],"completeDialogue":["艾利：「精靈不輕易託付信任，但你值得這份例外。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"夜精靈女騎士","n":1,"label":"與夜精靈女騎士對話","scene":"LABYRINTH"}]},{"id":"Q3_7","title":"騎士的委託","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"收集 3 個精靈符文碎片","dialogue":["旁白：「符文碎片散落在墮落魔導騎士身上，仍泛著微弱的銀光。」","旁白：「每一枚碎片，都代表一段尚未熄滅的誓言。」"],"introDialogue":["旁白：「符文碎片散落在墮落魔導騎士身上，仍泛著微弱的銀光。」","旁白：「每一枚碎片，都代表一段尚未熄滅的誓言。」"],"completeDialogue":["旁白：「護符重新亮起，但被侵蝕的騎士衛隊已經封住了去路。」"],"objectives":[{"type":"collect","id":"MAT_ELF_RUNE","n":3,"from":"FALLEN_KNIGHT","label":"收集 3 個精靈符文碎片"}]},{"id":"Q3_8","title":"墮落魔導騎士衛隊","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"在迷宮擊敗 3 隻墮落魔導騎士","dialogue":["旁白：「墮落魔導騎士的鎧甲纏滿枯藤，眼底只剩失控的紅光。」","旁白：「讓這些迷失的守護者安息吧。」"],"introDialogue":["旁白：「墮落魔導騎士的鎧甲纏滿枯藤，眼底只剩失控的紅光。」","旁白：「讓這些迷失的守護者安息吧。」"],"completeDialogue":["旁白：「封鎖線突破，返回中繼點向艾利覆命。」"],"objectives":[{"type":"kill","id":"FALLEN_KNIGHT","n":3,"label":"在迷宮擊敗 3 隻墮落魔導騎士"}]},{"id":"Q3_9","title":"精靈的信任","type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"夜精靈女騎士","scene":"LABYRINTH","label":"與夜精靈女騎士對話","dialogue":["艾利：「護符的光回來了，你守住了約定。」","艾利：「收下這枚精靈族的友好憑證。往後夜精靈會站在你這邊。」","艾利：「領主門前盤據著腐化古樹的衛兵，留心牠們的纏繞根鬚。」"],"introDialogue":["艾利：「護符的光回來了，你守住了約定。」","艾利：「收下這枚精靈族的友好憑證。往後夜精靈會站在你這邊。」","艾利：「領主門前盤據著腐化古樹的衛兵，留心牠們的纏繞根鬚。」"],"completeDialogue":["艾利：「願古林的微光護佑你的劍鋒。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"夜精靈女騎士","n":1,"label":"與夜精靈女騎士對話","scene":"LABYRINTH"}]},{"id":"Q3_10","title":"腐化古樹前哨","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"擊敗 2 隻墮落魔導騎士菁英","dialogue":["旁白：「粗壯的根鬚纏緊石門，兩名菁英守衛攔在最後一道關卡。」","旁白：「門後傳來低沉的木質嘶鳴。」"],"introDialogue":["旁白：「粗壯的根鬚纏緊石門，兩名菁英守衛攔在最後一道關卡。」","旁白：「門後傳來低沉的木質嘶鳴。」"],"completeDialogue":["旁白：「前哨清空。艾比傳來訊息，約你在門前確認戰術。」"],"objectives":[{"type":"kill","id":"FALLEN_KNIGHT","n":2,"label":"擊敗 2 隻墮落魔導騎士菁英"}]},{"id":"Q3_11","title":"艾比的決心","type":"TALK_TO_NPC","npcKind":"storyRapier","npcName":"艾比","scene":"LABYRINTH","label":"與艾比對話","dialogue":["艾比：「約定好了——不管戰況多糟，都要護住身後的夥伴。」","艾比：「蝕根古樹・格里姆的毒霧會逐步擴散，別在圈裡久留。」","艾比：「從第 2 層一路陪你走到這裡……打完這場，我就算是你真正的長期搭檔了。」"],"introDialogue":["艾比：「約定好了——不管戰況多糟，都要護住身後的夥伴。」","艾比：「蝕根古樹・格里姆的毒霧會逐步擴散，別在圈裡久留。」","艾比：「從第 2 層一路陪你走到這裡……打完這場，我就算是你真正的長期搭檔了。」"],"completeDialogue":["艾比：「快劍開路，我們上！」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyRapier","npcName":"艾比","n":1,"label":"與艾比對話","scene":"LABYRINTH"}]},{"id":"Q3_12","title":"蝕根古樹的哀歌","type":"KILL_BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 3 層領主 蝕根古樹・格里姆","dialogue":["旁白：「格里姆的枝幹遮蔽半片穹頂，腐化的花粉如灰雪般灑落。」","艾比：「破綻開了！跟上我的連刺！」"],"introDialogue":["旁白：「格里姆的枝幹遮蔽半片穹頂，腐化的花粉如灰雪般灑落。」","艾比：「破綻開了！跟上我的連刺！」"],"completeDialogue":["白鳥奏：「森林的詛咒解除了！迷惘古林的異變終於平息。」","艾比：「說話算話——往後不管上到第幾層，我的劍都留給你。」","系統：「艾比羈絆進階！第 4 層傳送門已開啟。」"],"objectives":[{"type":"boss","floor":3,"label":"討伐第 3 層領主 蝕根古樹・格里姆"}]}],"rewardCol":1500,"rewardItem":"REVIVE_CRYSTAL_NORMAL","rewardNote":"迷惘古林序曲完成；獲得一般復活水晶；艾比羈絆進階","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"ASSASSIN","n":4,"label":"在野外擊敗 4 隻影縫忍殺者"},{"type":"kill","id":"ASSASSIN","n":4,"label":"在野外擊敗 4 隻影縫忍殺者"},{"type":"collect","id":"MAT_ELF_RUNE","n":3,"from":"FALLEN_KNIGHT","label":"收集 3 個精靈符文碎片"},{"type":"kill","id":"FALLEN_KNIGHT","n":3,"label":"在迷宮擊敗 3 隻墮落魔導騎士"},{"type":"kill","id":"FALLEN_KNIGHT","n":2,"label":"擊敗 2 隻墮落魔導騎士菁英"},{"type":"boss","floor":3,"label":"討伐第 3 層領主 蝕根古樹・格里姆"}]},{"floor":4,"title":"水鏡之都．貢多拉水戰","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"水鏡之都的運河被水棲魔物破壞，艾利正在城裡尋求協助，先去聽聽她的請求。","acceptLines":["白鳥奏：「第 4 層水鏡之都，運河水道被深海魚人兵佔據，船道全斷了。」","白鳥奏：「艾利親自來城裡求援。她只信任實力夠格的劍士。」","白鳥奏：「去聽聽她的請求吧——精靈的誓約，從不輕易許下。」"],"complete":"你的劍術毫不遜色於精靈族的戰士，艾利決定以 換位搭檔的身分與你並肩作戰。","completeLines":["白鳥奏：「運河恢復通航，貢多拉又能在水都穿梭了。」","白鳥奏：「艾利說，你的劍值得她託付後背。」","白鳥奏：「精靈秘戰技與緋紅誓約的劍，現在站在一起了。」"],"steps":[{"id":"Q4_1","title":"被水淹沒的樓層","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「第 4 層整座城市建在運河之上，沒有船，寸步難行。」","白鳥奏：「水棲魔物佔據了船道，貢多拉全停擺了。」","白鳥奏：「先去找鐵原凪，她知道造船需要什麼材料。」"],"introDialogue":["白鳥奏：「第 4 層整座城市建在運河之上，沒有船，寸步難行。」","白鳥奏：「水棲魔物佔據了船道，貢多拉全停擺了。」","白鳥奏：「先去找鐵原凪，她知道造船需要什麼材料。」"],"completeDialogue":["白鳥奏：「水都的命運，交給你了。」","系統：「找鍛造師鐵原凪對話。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q4_2","title":"造船材料籌備","type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","scene":"TOWN","label":"找鍛造師鐵原凪對話","dialogue":["鐵原凪：「造貢多拉需要古樹浮木，普通木頭一下水就沉。」","鐵原凪：「運河岸邊全是深海魚人兵，先清出一條路。」","鐵原凪：「窄橋上走位受限，別被魚人拖下水。」"],"introDialogue":["鐵原凪：「造貢多拉需要古樹浮木，普通木頭一下水就沉。」","鐵原凪：「運河岸邊全是深海魚人兵，先清出一條路。」","鐵原凪：「窄橋上走位受限，別被魚人拖下水。」"],"completeDialogue":["鐵原凪：「浮木帶回來，我親手給你造船。」","系統：「在野外擊敗 4 隻深海魚人兵。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"forge","npcName":"鐵原凪","n":1,"label":"找鍛造師鐵原凪對話","scene":"TOWN"}]},{"id":"Q4_3","title":"運河岸邊激戰","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻深海魚人兵","dialogue":["旁白：「深海魚人兵躍出水面，水花在陽光下閃爍。」","旁白：「窄橋之上，退無可退。向前，就是生路。」"],"introDialogue":["旁白：「深海魚人兵躍出水面，水花在陽光下閃爍。」","旁白：「窄橋之上，退無可退。向前，就是生路。」"],"completeDialogue":["旁白：「岸邊清淨了。古樹浮木漂在水面上。」","系統：「收集 3 個古樹浮木。」"],"objectives":[{"type":"kill","id":"MERMAN","n":4,"label":"在野外擊敗 4 隻深海魚人兵"}]},{"id":"Q4_4","title":"收集浮木材料","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"FIELD","label":"收集 3 個古樹浮木","dialogue":["旁白：「古樹浮木輕得不可思議，沼澤大蟾蜍守著這片水域。」","旁白：「小心巨蛙的長舌，被拉進水裡就麻煩了。」"],"introDialogue":["旁白：「古樹浮木輕得不可思議，沼澤大蟾蜍守著這片水域。」","旁白：「小心巨蛙的長舌，被拉進水裡就麻煩了。」"],"completeDialogue":["系統：「古樹浮木收集完成，貢多拉小船打造中。」","旁白：「碼頭上，一位熟悉的身影在等你。」"],"objectives":[{"type":"collect","id":"MAT_DRIFTWOOD","n":3,"from":"SWAMP_FROG","label":"收集 3 個古樹浮木"}]},{"id":"Q4_5","title":"水都夜精靈再會","type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","scene":"TOWN","label":"與艾利對話","dialogue":["艾利：「又見面了，先鋒者。我是艾利，守護水都運河。」","艾利：「森精靈正與水棲魔物勾結，蒼海龍騎・利維坦盤踞迷宮深處。」","艾利：「沼澤大蟾蜍封鎖了水道。先擊退牠們，我再與你商量總攻。」"],"introDialogue":["艾利：「又見面了，先鋒者。我是艾利，守護水都運河。」","艾利：「森精靈正與水棲魔物勾結，蒼海龍騎・利維坦盤踞迷宮深處。」","艾利：「沼澤大蟾蜍封鎖了水道。先擊退牠們，我再與你商量總攻。」"],"completeDialogue":["艾利：「你的劍，我在第 3 層就認可了。」","系統：「在野外擊敗 4 隻沼澤大蟾蜍。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","n":1,"label":"與艾利對話","scene":"TOWN"}]},{"id":"Q4_6","title":"沼澤大蟾蜍伏擊","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻沼澤大蟾蜍","dialogue":["旁白：「沼澤大蟾蜍的長舌破空而來，目標是你的腳踝。」","旁白：「被拉過去之前，先斬斷它的舌頭——用戰技。」"],"introDialogue":["旁白：「沼澤大蟾蜍的長舌破空而來，目標是你的腳踝。」","旁白：「被拉過去之前，先斬斷它的舌頭——用戰技。」"],"completeDialogue":["旁白：「水道通了。水下迷宮的入口，露了出來。」","系統：「深入迷宮，擊敗 4 隻沼澤大蟾蜍巡邏隊。」"],"objectives":[{"type":"kill","id":"SWAMP_FROG","n":4,"label":"在野外擊敗 4 隻沼澤大蟾蜍"}]},{"id":"Q4_7","title":"水閘控制室","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"在迷宮擊敗 4 隻沼澤大蟾蜍","dialogue":["旁白：「水下迷宮陰冷潮濕，水閘控制室就在深處。」","旁白：「巡邏的巨蛙在積水裡潛伏，眼睛露出水面。」"],"introDialogue":["旁白：「水下迷宮陰冷潮濕，水閘控制室就在深處。」","旁白：「巡邏的巨蛙在積水裡潛伏，眼睛露出水面。」"],"completeDialogue":["旁白：「控制室奪回了，但水閘的鑰匙在菁英怪身上。」","系統：「擊敗迷宮菁英沼澤大蟾蜍 x2，奪回航道鑰匙。」"],"objectives":[{"type":"kill","id":"SWAMP_FROG","n":4,"label":"在迷宮擊敗 4 隻沼澤大蟾蜍"}]},{"id":"Q4_8","title":"奪回航道鑰匙","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"擊敗 2 隻菁英沼澤大蟾蜍","dialogue":["旁白：「菁英巨蛙的體型是普通巨蛙的兩倍，長舌帶著毒液。」","旁白：「航道鑰匙就掛在它的脖子上。」"],"introDialogue":["旁白：「菁英巨蛙的體型是普通巨蛙的兩倍，長舌帶著毒液。」","旁白：「航道鑰匙就掛在它的脖子上。」"],"completeDialogue":["系統：「航道鑰匙入手！中心運河的水閘開啟了。」","旁白：「回碼頭，艾利的貢多拉已經備好。」"],"objectives":[{"type":"kill","id":"SWAMP_FROG","n":2,"label":"擊敗 2 隻菁英沼澤大蟾蜍"}]},{"id":"Q4_9","title":"運河護航作戰","type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","scene":"TOWN","label":"與艾利對話","dialogue":["艾利：「貢多拉備好了。我們直搗蒼海龍騎・利維坦的巢穴。」","艾利：「領主房前有深海魚人兵親衛，數量不少。」","艾利：「把後背交給我。精靈的誓約，絕不背叛。」"],"introDialogue":["艾利：「貢多拉備好了。我們直搗蒼海龍騎・利維坦的巢穴。」","艾利：「領主房前有深海魚人兵親衛，數量不少。」","艾利：「把後背交給我。精靈的誓約，絕不背叛。」"],"completeDialogue":["艾利：「出發。水都的運河，今日奪回。」","系統：「擊敗 3 隻深海魚人兵親衛兵。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","n":1,"label":"與艾利對話","scene":"TOWN"}]},{"id":"Q4_10","title":"深淵親衛隊","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"擊敗 3 隻深海魚人兵親衛兵","dialogue":["旁白：「深海魚人兵親衛躍上貢多拉，魚叉閃著寒光。」","旁白：「船身搖晃，站穩——這是水上的戰場。」"],"introDialogue":["旁白：「深海魚人兵親衛躍上貢多拉，魚叉閃著寒光。」","旁白：「船身搖晃，站穩——這是水上的戰場。」"],"completeDialogue":["旁白：「親衛隊退去了。領主房的大門，近在眼前。」","系統：「戰前與艾利對話，學習連攜戰技。」"],"objectives":[{"type":"kill","id":"MERMAN","n":3,"label":"擊敗 3 隻深海魚人兵親衛兵"}]},{"id":"Q4_11","title":"秘劍傳授","type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","scene":"TOWN","label":"與艾利對話","dialogue":["艾利：「聽好，暗夜精靈連攜戰技的要領：換位的瞬間，全屬性提升。」","艾利：「利維坦的水柱有地面預警，海浪推擠時貼近內環。」","艾利：「狂暴衝鋒後有硬直。那一刻，我們一起斬。」"],"introDialogue":["艾利：「聽好，暗夜精靈連攜戰技的要領：換位的瞬間，全屬性提升。」","艾利：「利維坦的水柱有地面預警，海浪推擠時貼近內環。」","艾利：「狂暴衝鋒後有硬直。那一刻，我們一起斬。」"],"completeDialogue":["艾利：「以精靈之名——這一劍，為水都而斬！」","系統：「討伐第 4 層領主 蒼海龍騎・利維坦。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"storyElf","npcName":"艾利","n":1,"label":"與艾利對話","scene":"TOWN"}]},{"id":"Q4_12","title":"深海霸主利維坦","type":"KILL_BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 4 層領主 蒼海龍騎・利維坦","dialogue":["旁白：「利維坦掀起巨浪，水柱在領主房裡沖天而起。」","艾利：「換位！現在！」"],"introDialogue":["旁白：「利維坦掀起巨浪，水柱在領主房裡沖天而起。」","艾利：「換位！現在！」"],"completeDialogue":["白鳥奏：「運河恢復通航，貢多拉又能在水都穿梭了。」","艾利：「你的劍值得我託付後背。艾利，正式與你並肩作戰。」","系統：「艾利解鎖入隊！第 5 層傳送門開啟。」"],"objectives":[{"type":"boss","floor":4,"label":"討伐第 4 層領主 蒼海龍騎・利維坦"}]}],"rewardCol":2200,"rewardChar":"PARTNER_03","rewardNote":"解鎖夥伴 艾利（換位暗夜精靈斬＋全屬性 +15%）","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"MERMAN","n":4,"label":"在野外擊敗 4 隻深海魚人兵"},{"type":"collect","id":"MAT_DRIFTWOOD","n":3,"label":"收集 3 個古樹浮木"},{"type":"kill","id":"SWAMP_FROG","n":4,"label":"在野外擊敗 4 隻沼澤大蟾蜍"},{"type":"kill","id":"SWAMP_FROG","n":4,"label":"在迷宮擊敗 4 隻沼澤大蟾蜍"},{"type":"kill","id":"SWAMP_FROG","n":2,"label":"擊敗 2 隻菁英沼澤大蟾蜍"},{"type":"kill","id":"MERMAN","n":3,"label":"擊敗 3 隻深海魚人兵親衛兵"},{"type":"boss","floor":4,"label":"討伐第 4 層領主 蒼海龍騎・利維坦"}]},{"floor":5,"title":"星落廢都．黑塔之旗與黑刀流","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"星落廢都的怨念浮靈只怕破魔戰技，波琳在等你商量奪取「黑塔之旗」的計畫。","acceptLines":["白鳥奏：「第 5 層星落廢都，夜間有怨念浮靈出沒，普通攻擊幾乎無效。」","白鳥奏：「波琳盯上了領主守護的『黑塔之旗』，說要在其他公會之前奪下。」","白鳥奏：「先去找夜月薰確認廢都情報，再與波琳會合。這一層的夜晚，不屬於活人。」"],"complete":"在生死關頭，波琳的雙刃共鳴徹底成形——「黑刀流」覺醒了！","completeLines":["白鳥奏：「戈倫倒下了，黑塔之旗也奪回來了。」","白鳥奏：「但更驚人的是——波琳在絕境中使出了黑刀流。」","白鳥奏：「那不是系統給的戰技。是她自己突破的。」"],"steps":[{"id":"Q5_1","title":"幽暗的星落廢都","type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","scene":"TOWN","label":"找夜月薰對話","dialogue":["夜月薰：「第 5 層終年黃昏，星落廢都裡全是亡靈。」","夜月薰：「更麻煩的是，兩大玩家公會為了搶怪，鬧起了內鬨。」","夜月薰：「波琳在等你。幽靈的打法，她最清楚。」"],"introDialogue":["夜月薰：「第 5 層終年黃昏，星落廢都裡全是亡靈。」","夜月薰：「更麻煩的是，兩大玩家公會為了搶怪，鬧起了內鬨。」","夜月薰：「波琳在等你。幽靈的打法，她最清楚。」"],"completeDialogue":["夜月薰：「情報費這次打折，畢竟這一層真的危險。」","系統：「找波琳對話。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","n":1,"label":"找夜月薰對話","scene":"TOWN"}]},{"id":"Q5_2","title":"亡靈的詛咒","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"找波琳對話","dialogue":["波琳：「警告你：遺跡裡的幽靈免疫普通物理攻擊。」","波琳：「必須用破魔戰技斬擊，普通揮劍只會穿過去。」","波琳：「去野外試試。掌握戰技冷卻，就是掌握生死。」"],"introDialogue":["波琳：「警告你：遺跡裡的幽靈免疫普通物理攻擊。」","波琳：「必須用破魔戰技斬擊，普通揮劍只會穿過去。」","波琳：「去野外試試。掌握戰技冷卻，就是掌握生死。」"],"completeDialogue":["波琳：「記住——光，是亡靈唯一的弱點。」","系統：「在野外擊敗 4 隻怨念浮靈。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"找波琳對話","scene":"TOWN"}]},{"id":"Q5_3","title":"初試靈體淨化","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻怨念浮靈","dialogue":["旁白：「怨念浮靈的哀嚎在廢墟間迴盪，普通攻擊穿身而過。」","旁白：「戰技的光芒亮起時，幽靈發出了真正的慘叫。」"],"introDialogue":["旁白：「怨念浮靈的哀嚎在廢墟間迴盪，普通攻擊穿身而過。」","旁白：「戰技的光芒亮起時，幽靈發出了真正的慘叫。」"],"completeDialogue":["旁白：「幽靈消散了。城裡傳來公會衝突的消息。」","系統：「回城找白鳥奏對話。」"],"objectives":[{"type":"kill","id":"CURSED_GHOST","n":4,"label":"在野外擊敗 4 隻怨念浮靈"}]},{"id":"Q5_4","title":"公會衝突調解","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「兩大公會打算在迷宮寶藏室火拚，搶奪『黑塔之旗』。」","白鳥奏：「那面旗是緋紅誓約的象徵，絕不能落入惡意公會手裡。」","白鳥奏：「先突破外圍的石像鬼哨兵防線，再潛入地下墓穴。」"],"introDialogue":["白鳥奏：「兩大公會打算在迷宮寶藏室火拚，搶奪『黑塔之旗』。」","白鳥奏：「那面旗是緋紅誓約的象徵，絕不能落入惡意公會手裡。」","白鳥奏：「先突破外圍的石像鬼哨兵防線，再潛入地下墓穴。」"],"completeDialogue":["白鳥奏：「玩家之間的刀，比怪物的爪更可怕。小心。」","系統：「在野外擊敗 4 隻石像鬼哨兵。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q5_5","title":"石像鬼哨兵","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"FIELD","label":"在野外擊敗 4 隻石像鬼哨兵","dialogue":["旁白：「石像鬼哨兵從斷柱上俯衝而下，石翼帶起狂風。」","旁白：「外圍防線不破，墓穴就進不去。」"],"introDialogue":["旁白：「石像鬼哨兵從斷柱上俯衝而下，石翼帶起狂風。」","旁白：「外圍防線不破，墓穴就進不去。」"],"completeDialogue":["旁白：「石像鬼碎了一地。聖光結晶在廢墟中閃爍。」","系統：「收集 3 個聖光結晶。」"],"objectives":[{"type":"kill","id":"GARGOYLE","n":4,"label":"在野外擊敗 4 隻石像鬼哨兵"}]},{"id":"Q5_6","title":"收集聖光結晶","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"FIELD","label":"收集 3 個聖光結晶","dialogue":["旁白：「聖光結晶能強化武器對亡靈的破防效果。」","旁白：「幽靈守著結晶——用戰技，斬開一條路。」"],"introDialogue":["旁白：「聖光結晶能強化武器對亡靈的破防效果。」","旁白：「幽靈守著結晶——用戰技，斬開一條路。」"],"completeDialogue":["系統：「聖光結晶收集完成，武器泛起微光。」","旁白：「地下墓穴的入口，就在前方。」"],"objectives":[{"type":"collect","id":"MAT_HOLY_CRYSTAL","n":3,"from":"CURSED_GHOST","label":"收集 3 個聖光結晶"}]},{"id":"Q5_7","title":"潛入地下墓穴","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"在迷宮擊敗 4 隻怨念浮靈","dialogue":["旁白：「地下墓穴的走廊昏暗無光，亡靈的低語無處不在。」","旁白：「寶藏室就在深處，惡意公會也在趕來的路上。」"],"introDialogue":["旁白：「地下墓穴的走廊昏暗無光，亡靈的低語無處不在。」","旁白：「寶藏室就在深處，惡意公會也在趕來的路上。」"],"completeDialogue":["旁白：「走廊清淨了。寶藏室的大門，虛掩著。」","系統：「擊敗石像鬼哨兵，取得黑塔之旗。」"],"objectives":[{"type":"kill","id":"CURSED_GHOST","n":4,"label":"在迷宮擊敗 4 隻怨念浮靈"}]},{"id":"Q5_8","title":"搶先奪旗行動","type":"COLLECT_ITEM","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"取得黑塔之旗（擊敗守護石像鬼）","dialogue":["旁白：「寶藏室中央，黑塔之旗靜靜佇立，守護石像鬼睜開了眼睛。」","旁白：「趕在惡意公會之前——奪旗！」"],"introDialogue":["旁白：「寶藏室中央，黑塔之旗靜靜佇立，守護石像鬼睜開了眼睛。」","旁白：「趕在惡意公會之前——奪旗！」"],"completeDialogue":["系統：「黑塔之旗入手！緋紅誓約的象徵，守住了。」","旁白：「身後傳來腳步聲。掠奪者公會的先鋒，到了。」"],"objectives":[{"type":"collect","id":"MAT_COURAGE_FLAG","n":1,"from":"GARGOYLE","label":"取得黑塔之旗（擊敗守護石像鬼）"}]},{"id":"Q5_9","title":"惡意伏擊者","type":"KILL_MONSTER","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"擊敗 2 隻石像鬼哨兵（掠奪者先鋒的魔物）","dialogue":["旁白：「掠奪者公會先鋒驅使著石像鬼，堵住了退路。」","旁白：「想搶旗？先問過我的劍。」"],"introDialogue":["旁白：「掠奪者公會先鋒驅使著石像鬼，堵住了退路。」","旁白：「想搶旗？先問過我的劍。」"],"completeDialogue":["旁白：「伏擊者退去了。領主大門後，傳來恐怖的震動。」","系統：「回城與白鳥奏對話，確認領主情報。」"],"objectives":[{"type":"kill","id":"GARGOYLE","n":2,"label":"擊敗 2 隻石像鬼哨兵（掠奪者先鋒的魔物）"}]},{"id":"Q5_10","title":"巨像的甦醒","type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","label":"找白鳥奏對話","dialogue":["白鳥奏：「艾比傳來訊息：領主大門後的震動越來越強。」","白鳥奏：「岩殼巨像・戈倫，落石與地震波都是範圍攻擊。」","白鳥奏：「波琳的狀態有點奇怪……她剛才把聖光結晶熔進雙刀共鳴裡，說不定會有突破。」"],"introDialogue":["白鳥奏：「艾比傳來訊息：領主大門後的震動越來越強。」","白鳥奏：「岩殼巨像・戈倫，落石與地震波都是範圍攻擊。」","白鳥奏：「波琳的狀態有點奇怪……她剛才把聖光結晶熔進雙刀共鳴裡，說不定會有突破。」"],"completeDialogue":["白鳥奏：「這一戰，可能是緋紅誓約的轉捩點。」","系統：「戰前與波琳對話。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"squad","npcName":"白鳥奏","n":1,"label":"找白鳥奏對話","scene":"TOWN"}]},{"id":"Q5_11","title":"絕境的覺悟","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"與波琳對話","dialogue":["波琳：「我把聖光結晶的頻率調進雙刃裡了。還差一場硬仗，就能把連段徹底串起來。」","波琳：「戈倫的攻擊範圍很大。跟緊我，別掉隊。」","波琳：「這一戰，我會守護所有人。」"],"introDialogue":["波琳：「我把聖光結晶的頻率調進雙刃裡了。還差一場硬仗，就能把連段徹底串起來。」","波琳：「戈倫的攻擊範圍很大。跟緊我，別掉隊。」","波琳：「這一戰，我會守護所有人。」"],"completeDialogue":["波琳：「走吧。絕境之中，才有覺悟。」","系統：「討伐第 5 層領主 岩殼巨像・戈倫。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"與波琳對話","scene":"TOWN"}]},{"id":"Q5_12","title":"岩殼巨像・戈倫崩塌","type":"KILL_BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 5 層領主 岩殼巨像・戈倫","dialogue":["旁白：「戈倫的巨拳砸碎地面，落石如雨。」","波琳：「還沒完……我的劍，還能更快！」"],"introDialogue":["旁白：「戈倫的巨拳砸碎地面，落石如雨。」","波琳：「還沒完……我的劍，還能更快！」"],"completeDialogue":["旁白：「絕境之中，波琳的雙刃共鳴徹底成形——黑刀流，覺醒！」","白鳥奏：「12 連斬奧義……把兩把刀的節奏硬生生接成一條線了！」","系統：「黑刀流奧義解鎖（T 奧義 12 連斬）！第 6 層傳送門開啟。」"],"objectives":[{"type":"boss","floor":5,"label":"討伐第 5 層領主 岩殼巨像・戈倫"}]}],"rewardCol":3000,"rewardFlag":"dualBlades","rewardNote":"解鎖波琳「黑刀流奧義」（T 奧義 8→12 連斬）","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"CURSED_GHOST","n":4,"label":"在野外擊敗 4 隻怨念浮靈"},{"type":"kill","id":"GARGOYLE","n":4,"label":"在野外擊敗 4 隻石像鬼哨兵"},{"type":"collect","id":"MAT_HOLY_CRYSTAL","n":3,"label":"收集 3 個聖光結晶"},{"type":"kill","id":"CURSED_GHOST","n":4,"label":"在迷宮擊敗 4 隻怨念浮靈"},{"type":"collect","id":"MAT_COURAGE_FLAG","n":1,"label":"取得黑塔之旗（擊敗守護石像鬼）"},{"type":"kill","id":"GARGOYLE","n":2,"label":"擊敗 2 隻石像鬼哨兵（掠奪者先鋒的魔物）"},{"type":"boss","floor":5,"label":"討伐第 5 層領主 岩殼巨像・戈倫"}]},{"floor":6,"title":"機巧城與掠奪者陷阱","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"機巧城混進了血染伏擊者，先向白鳥奏報到、找鐵原凪說明機關構造，再進城支援緹娜並清剿伏擊者。","acceptLines":["白鳥奏：「第 6 層機巧城傳出壞消息：專門襲擊緋紅誓約的掠奪者玩家混進去了。」","白鳥奏：「先向我確認這起暗殺案的底細，再去鍛造工坊找鐵原凪了解機關構造，別一頭撞進陷阱。」","白鳥奏：「還有一位緹娜在迷宮裡孤軍奮戰，順路支援她。」"],"complete":"痛快！掠奪者陷阱被清剿，緹娜決定加入隊伍，鐵匠鋪也研究出新的附魔技術。","completeLines":["白鳥奏：「血染伏擊者全數清剿，機巧城安全了。」","白鳥奏：「那位巨斧使說，有你在背後輸出太可靠，決定加入我們。」","白鳥奏：「緋紅誓約的盾與劍，越來越完整了。」"],"steps":[{"id":"Q6_1","title":"血染伏擊者的情報","type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","scene":"TOWN","label":"與夜月薰對話","dialogue":["夜月薰：「血染伏擊者？嘿嘿，你問對人了。他們專挑緋紅誓約落單時下手。」","夜月薰：「機巧城的蒸汽迴廊是他們的獵場，至少有 3 個傢伙埋伏著。」","夜月薰：「記住：掠奪者玩家不會跟你講武德。先下手，別猶豫。」","夜月薰：「活著回來，情報費給你打八折。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"npc_info","npcName":"夜月薰","n":1,"label":"與夜月薰對話","scene":"TOWN"}]},{"id":"Q6_2","title":"清剿伏擊者","type":"COMBAT","npcKind":null,"npcName":null,"scene":"FIELD","label":"擊敗 3 名血染伏擊者","dialogue":[],"objectives":[{"type":"kill","id":"RED_AMBUSHER","n":3,"label":"擊敗血染伏擊者"}]},{"id":"Q6_3","title":"第 6 層領主討伐","type":"BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 6 層領主 雙頭炎冰魔像","dialogue":[],"objectives":[{"type":"boss","floor":6,"label":"討伐第 6 層領主 雙頭炎冰魔像"}]}],"rewardCol":4000,"rewardChar":"PARTNER_MERCHANT_AXE","rewardNote":"解鎖夥伴 緹娜","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"RED_AMBUSHER","n":3,"label":"擊敗血染伏擊者"},{"type":"boss","floor":6,"label":"討伐第 6 層領主 雙頭炎冰魔像"}]},{"floor":7,"title":"生死賭局的殘酷真相","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"【最高警戒】第 7 層起試煉容錯大幅降低、高風險樓層需嚴防失誤。先找武具商鍛冶屋柚葉確認裝備，再進鬥技之層測試實力。","acceptLines":["白鳥奏：「【最高警戒】從第 7 層鬥技之層開始，試煉強度全面升級。」","白鳥奏：「試煉容錯大幅降低，高風險樓層需嚴防失誤。這不是演習。」","白鳥奏：「先去找鍛冶屋柚葉把裝備確認到最好，再進鬥技場。」"],"complete":"不愧是前線主力！鬥技場並肩作戰的薇琪決定加入隊伍。","completeLines":["白鳥奏：「百獸霸王・雷歐討伐成功。你在高風險試煉下活下來了。」","白鳥奏：「那位薇琪說，跟你並肩作戰最痛快，決定入隊。」","白鳥奏：「從這層開始，每一場勝利都是真的。」"],"steps":[{"id":"Q7_1","title":"決戰前的裝備確認","type":"TALK_TO_NPC","npcKind":"shopEquip","npcName":"鍛冶屋柚葉","scene":"TOWN","label":"與鍛冶屋柚葉對話","dialogue":["鍛冶屋柚葉：「第 7 層……試煉容錯大幅降低。我賣了這麼久裝備，第一次手抖。」","鍛冶屋柚葉：「鬥技場的角鬥士不是野怪，是被系統逼瘋的戰士。別留手。」","鍛冶屋柚葉：「備用防具、藥水、水晶，全部帶滿。錢不夠就先欠著。」","鍛冶屋柚葉：「活著回來請我喝酒。說好了。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"shopEquip","npcName":"鍛冶屋柚葉","n":1,"label":"與鍛冶屋柚葉對話","scene":"TOWN"}]},{"id":"Q7_2","title":"鬥技場試煉","type":"COMBAT","npcKind":null,"npcName":null,"scene":"FIELD","label":"擊敗 5 名鬥技場劍奴","dialogue":[],"objectives":[{"type":"kill","id":"GLADIATOR","n":5,"label":"擊敗鬥技場劍奴"}]},{"id":"Q7_3","title":"第 7 層領主討伐","type":"BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 7 層領主 百獸霸王・雷歐","dialogue":[],"objectives":[{"type":"boss","floor":7,"label":"討伐第 7 層領主 百獸霸王・雷歐"}]}],"rewardCol":5000,"rewardChar":"PARTNER_KATANA","rewardNote":"解鎖夥伴 薇琪（換位火炎太刀範圍斬）","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"GLADIATOR","n":5,"label":"擊敗鬥技場劍奴"},{"type":"boss","floor":7,"label":"討伐第 7 層領主 百獸霸王・雷歐"}]},{"floor":8,"title":"暴風雪中的小龍夥伴","npcKind":"squad","npcName":"白鳥奏","scene":"TOWN","accept":"霜雪之層有艾波與小龍走散，先找道具商千尋屋小春準備禦寒與解毒物資，再出發救援。","acceptLines":["白鳥奏：「第 8 層霜雪之層，暴風雪中傳來求救訊號——艾波和小龍走散了。」","白鳥奏：「銀牙冰狼正在追她。出發前先找千尋屋小春備妥物資，凍原不等人。」","白鳥奏：「冰面很滑，移動時小心慣性。去吧。」"],"complete":"太好了，嘟嘟平安無事！艾波決定與你一起旅行。","completeLines":["白鳥奏：「極冰女帝・尤米爾討伐成功，暴風雪停了。」","白鳥奏：「小龍平安回到艾波身邊，她說要跟你一起旅行。」","白鳥奏：「緋紅誓約又多了一位夥伴，和一隻小龍。」"],"steps":[{"id":"Q8_1","title":"凍原物資準備","type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","scene":"TOWN","label":"與千尋屋小春對話","dialogue":["千尋屋小春：「去凍原救人？先把禦寒藥水和解毒劑帶滿，那邊的寒氣會侵蝕體力。」","千尋屋小春：「冰面地磚很滑，跑太快會煞不住——這是前線玩家用命換來的情報。」","千尋屋小春：「聽說那女孩的小龍能噴火回血。救下她，你們會是很棒的搭檔。」","千尋屋小春：「快去吧，暴風雪不等人。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"shopItem","npcName":"千尋屋小春","n":1,"label":"與千尋屋小春對話","scene":"TOWN"}]},{"id":"Q8_2","title":"擊退銀牙冰狼","type":"COMBAT","npcKind":null,"npcName":null,"scene":"FIELD","label":"擊敗 5 隻冰霜狼","dialogue":[],"objectives":[{"type":"kill","id":"FROST_WOLF","n":5,"label":"擊敗銀牙冰狼"}]},{"id":"Q8_3","title":"第 8 層領主討伐","type":"BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 8 層領主 極冰女帝・尤米爾","dialogue":[],"objectives":[{"type":"boss","floor":8,"label":"討伐第 8 層領主 極冰女帝・尤米爾"}]}],"rewardCol":6500,"rewardChar":"PARTNER_TAMER","rewardNote":"解鎖夥伴 艾波（換位疾風撲擊持續回血）","returnKind":"squad","returnName":"白鳥奏","returnScene":"TOWN","objectives":[{"type":"kill","id":"FROST_WOLF","n":5,"label":"擊敗銀牙冰狼"},{"type":"boss","floor":8,"label":"討伐第 8 層領主 極冰女帝・尤米爾"}]},{"floor":9,"title":"蒼翠之層的最終決斷","npcKind":"questElf9","npcName":"艾利","scene":"TOWN","accept":"蒼翠之層的終點到了。雙子精靈騎士擁有互相復活的羈絆，先與波琳商量戰術。","acceptLines":["艾利：「這就是蒼翠之層的終點了，先鋒者。」","艾利：「守在祭壇前的雙子精靈騎士擁有互相復活的羈絆，必須在 10 秒內先後擊倒。」","艾利：「先去與波琳商量戰術。雙劍的配合，是破局的關鍵。」"],"complete":"蒼翠之層畫下句點，祭壇中的聖潔細劍正式認可你為主人。","completeLines":["艾利：「雙子騎士倒下了……蒼翠之層，終於結束了。」","艾利：「祭壇中的聖劍選擇了你。聖潔細劍，現在是你的了。」","艾利：「帶著精靈的祝福，走向最後一層吧。」"],"steps":[{"id":"Q9_1","title":"雙子騎士戰術會議","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"與波琳對話","dialogue":["波琳：「雙子精靈騎士艾爾與諾亞——擊倒一人，另一人會在 10 秒後把她復活。」","波琳：「戰術很簡單：把兩人的血量壓到極限，然後同時收尾。」","波琳：「我的黑刀流負責一邊，你的劍負責另一邊。別失手。」","波琳：「祭壇上那把黑白雙聖劍……這一戰後，就會認主了。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"與波琳對話","scene":"TOWN"}]},{"id":"Q9_2","title":"第 9 層領主討伐","type":"BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 9 層雙子領主 雙子精靈騎士・艾爾與諾亞","dialogue":[],"objectives":[{"type":"boss","floor":9,"label":"討伐第 9 層雙子領主 雙子精靈騎士・艾爾與諾亞"}]}],"rewardCol":8000,"rewardItem":"DROP_F9_PURPLE_ACCESSORY","rewardNote":"獲得 F9 精煉秘銀徽章；聖潔細劍由 F9 領主擊殺單一來源給予，強化上限開放至 +15","returnKind":"questElf9","returnName":"艾利","returnScene":"TOWN","objectives":[{"type":"boss","floor":9,"label":"討伐第 9 層雙子領主 雙子精靈騎士・艾爾與諾亞"}]},{"floor":10,"title":"櫻吹之層．百鬼夜行終戰","npcKind":"squad","npcName":"全體緋紅誓約夥伴","scene":"TOWN","accept":"前方是第 10 層櫻吹之層，妖刀鬼將・雷牙是前十層最後的高牆。先與波琳做最後的約定。","acceptLines":["白鳥奏：「大家都在這裡了！第 10 層櫻吹之層，妖刀鬼將・雷牙守在最後。」","白鳥奏：「這是前十層冒險的最後一道高牆。全員拔劍，準備總攻擊！」","白鳥奏：「波琳在櫻花樹下等你。去做最後的約定吧。」"],"complete":"我們做到了！前十層制霸達成！黑塔的天空正為你降下櫻花雨！","completeLines":["白鳥奏：「妖刀鬼將・雷牙討伐成功——前十層，制霸達成！」","白鳥奏：「櫻花雨中，所有人都在喊你的名字。」","白鳥奏：「《前線緋紅誓約英雄》——這個稱號，你當之無愧。」"],"steps":[{"id":"Q10_1","title":"櫻花樹下的約定","type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","scene":"TOWN","label":"與波琳對話","dialogue":["波琳：「從第 1 層的初戰宣言，走到今天的櫻吹之層……我們走了很遠。」","波琳：「妖刀鬼將・雷牙的刀，快得像閃電。跟緊我的雙刀。」","波琳：「約好了——這一戰，誰都不許死。」","波琳：「打完這場，我們一起看櫻花雨。」"],"objectives":[{"type":"TALK_TO_NPC","npcKind":"questBlack","npcName":"波琳","n":1,"label":"與波琳對話","scene":"TOWN"}]},{"id":"Q10_2","title":"第 10 層領主討伐","type":"BOSS","npcKind":null,"npcName":null,"scene":"LABYRINTH","label":"討伐第 10 層最終領主 妖刀鬼將・雷牙","dialogue":[],"objectives":[{"type":"boss","floor":10,"label":"討伐第 10 層最終領主 妖刀鬼將・雷牙"}]}],"rewardCol":20000,"rewardFlag":"heroTitle","rewardNote":"櫻花雨特效＋《前線緋紅誓約英雄》稱號＋無限深淵自由挑戰模式","returnKind":"squad","returnName":"全體緋紅誓約夥伴","returnScene":"TOWN","objectives":[{"type":"boss","floor":10,"label":"討伐第 10 層最終領主 妖刀鬼將・雷牙"}]}];
Object.assign(ITEM_CONFIG, {
  MAT_ELF_RUNE: { id: "MAT_ELF_RUNE", name: "精靈符文碎片", price: 60, sellPrice: 20 },
  MAT_DRIFTWOOD: { id: "MAT_DRIFTWOOD", name: "古樹浮木", price: 80, sellPrice: 25 },
  MAT_HOLY_CRYSTAL: { id: "MAT_HOLY_CRYSTAL", name: "聖光結晶", price: 150, sellPrice: 50 },
  MAT_COURAGE_FLAG: { id: "MAT_COURAGE_FLAG", name: "黑塔之旗", price: 0, undroppable: true },
  MAT_RED_BADGE: { id: "MAT_RED_BADGE", name: "掠奪者公會徽章碎片", price: 0, undroppable: true },
  MAT_BLUE_FEATHER: { id: "MAT_BLUE_FEATHER", name: "藍色羽翼羽毛", price: 0, undroppable: true },
  MAT_ICE_KEY: { id: "MAT_ICE_KEY", name: "寒冰封印鑰匙", price: 0, undroppable: true },
  MAT_ELF_EMBLEM: { id: "MAT_ELF_EMBLEM", name: "古代精靈徽記", price: 0, undroppable: true }
});
var STORY_LOG_CONFIG = { batch: 3, build: "Build 6-0", chaptersPerFloor: 12, totalChapters: 170, expandedFloors: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20], pendingFloors: [], pendingNote: "" };
function mergeStoryChapters(extra) {
  if (!Array.isArray(extra))
    return 0;
  let merged = 0;
  for (const eq of extra) {
    const q = MAIN_QUESTS.find((x) => x.floor === eq.floor);
    if (q && Array.isArray(eq.steps) && eq.steps.length === 12) {
      q.steps = eq.steps;
      if (eq.title)
        q.title = eq.title;
      q.objectives = eq.steps.flatMap((st) => st.objectives.filter((o) => o.type !== "TALK_TO_NPC"));
      merged++;
    }
  }
  return merged;
}
mergeStoryChapters(MAIN_QUESTS_F6_10);
Object.assign(FLOOR_CONFIG, FLOOR_CONFIG_F11_20);
Object.assign(MONSTER_CONFIG, MONSTERS_F11_20);
Object.assign(BOSS_CONFIG, BOSSES_F11_20);
Object.assign(ITEM_CONFIG, ITEMS_F11_20);
Object.assign(BOSS_DROPS, BOSS_DROPS_F11_20);
Object.assign(NPC_INFO_QUEST_CONFIG.materialByFloor, NPC_INFO_MATERIALS_F11_20);
for (const _q of MAIN_QUESTS_F11_20)
  if (!MAIN_QUESTS.find((x) => x.floor === _q.floor))
    MAIN_QUESTS.push(_q);
MAIN_QUESTS.sort((a, b) => a.floor - b.floor);

/* ===== 3-7-13 首領技能配額重整（使用者定案）=====
   配額（一般+狂暴，召喚不計）：F1-5 2+1、F6-10 3+1、F11-15 4+2、F16-20 5+2；F9 雙子各自 3+1+召喚。
   現況盤點：F1 一般含召喚（移出配額另計並補 1 招）、F3-5 狂暴 2 招、F6-10 狂暴 2-3 招超額、
   F11-20 為 2+1 不足。重整原則：能移入一般池的移入（狂暴後一般+狂暴同時可用，不損失招式），
   與一般招重複的狂暴強化版併除（狂暴另有攻擊 x1.4 補償），不足的依首領主題新增。
   新增招數值比照同層既有級距：windup 0.7-1.2s 紅圈預警、dmgMultiplier 1.2-1.95、cooldown 3.4-6.5s，無無預警秒殺。
   召喚技能每隻一招、不計配額：CD 50s、windup 1.2s，召喚該層野外怪（zone FIELD/BOTH）各一隻（gameplay_core 執行）。 */
var _sk3713 = (id, name, trig, tele, wind, dmg, cd, extra) => Object.assign({ id, name, triggerRange: trig, telegraphType: tele, windupTime: wind, dmgMultiplier: dmg, cooldown: cd }, extra || {});
var _sum3713 = (id, name) => ({ id, name, triggerRange: 12, telegraphType: "CIRCLE", telegraphRadius: 2.6, windupTime: 1.2, dmgMultiplier: 0, cooldown: 50, effect: "SUMMON" });
var BOSS_SKILL_PATCH_3713 = {
  1: { nRemove: ["F1_SUMMON"], nAdd: [_sk3713("F1_PAW_QUAKE", "熊掌震地", 2.8, "CIRCLE", 1, 1.2, 4.2, { telegraphRadius: 2.6, effect: "KNOCKBACK" })], summon: _sum3713("F1_SUMMON", "領主咆哮・喚群") },
  2: { summon: _sum3713("F2_SUMMON_3713", "玄鐵咆哮・喚群") },
  3: { eRemove: ["F3_CROSS"], summon: _sum3713("F3_SUMMON_3713", "腐根呼喚・喚群") },
  4: { eRemove: ["F4_WAVE_PUSH2"], summon: _sum3713("F4_SUMMON_3713", "潮汐呼喚・喚群") },
  5: { eRemove: ["F5_ROCKFALL2"], summon: _sum3713("F5_SUMMON_3713", "岩殼轟鳴・喚群") },
  6: { nAdd: [_sk3713("F6_ICEFIRE_CLASH", "冰火交匯震盪", 5.5, "RING", 1.05, 1.35, 5.2, { innerSafeRadius: 2.2, outerDangerRadius: 5.2, effect: "KNOCKBACK" })],
       eRemove: ["F6_ICE_BREATH2", "F6_FIRE_BREATH2"],
       eAdd: [_sk3713("F6_ICEFIRE_NOVA", "冰火同源爆發", 6, "CIRCLE", 1.1, 1.8, 6, { telegraphRadius: 4.6, effect: "KNOCKBACK" })],
       banner: "【警告】雙頭炎冰魔像雙頭同時暴走，冰火同源爆發蓄勢中！",
       summon: _sum3713("F6_SUMMON_3713", "齒輪轟鳴・喚群") },
  7: { eMoveToNormal: ["F7_POUNCE"], eRemove: ["F7_ROAR2"], summon: _sum3713("F7_SUMMON_3713", "百獸咆哮・喚群") },
  8: { nAdd: [_sk3713("F8_ICE_SPIKE", "冰晶突刺", 6, "LINE", 0.85, 1.45, 4.6, { telegraphLength: 6, telegraphWidth: 1.4, effect: "FREEZE" })],
       eRemove: ["F8_HOMING_ICE2"], summon: _sum3713("F8_SUMMON_3713", "極冰號令・喚群") },
  9: { nAdd: [_sk3713("F9_AEL_WHIRL", "精靈劍舞．翠嵐旋風斬", 4.5, "RING", 0.95, 1.45, 5, { innerSafeRadius: 1.8, outerDangerRadius: 4.2, effect: "KNOCKBACK" })],
       eRemove: ["F9_AEL_DASH2"], summon: _sum3713("F9_AEL_SUMMON_3713", "翠嵐呼喚・喚群") },
  "9twin": { nAdd: [_sk3713("F9_NOAH_WHIRL", "精靈劍舞．月影旋風斬", 4.5, "RING", 0.95, 1.45, 5.2, { innerSafeRadius: 1.8, outerDangerRadius: 4.2, effect: "KNOCKBACK" })],
       eRemove: ["F9_NOAH_DASH2"], summon: _sum3713("F9_NOAH_SUMMON_3713", "月影呼喚・喚群") },
  10: { nAdd: [_sk3713("F10_SAKURA_ARC", "櫻刃月弧", 3.2, "CONE", 0.8, 1.6, 3.6, { telegraphRadius: 3.8, telegraphAngle: 150 })],
        eRemove: ["F10_SAKURA_STORM2"], summon: _sum3713("F10_SUMMON_3713", "鬼將號令・喚群") },
  11: { nAdd: [_sk3713("F11_ABYSS_CANNON", "深淵水炮", 7, "LINE", 0.95, 1.6, 4.6, { telegraphLength: 7.5, telegraphWidth: 1.6, effect: "KNOCKBACK" }),
                _sk3713("F11_TAIL_SWEEP", "巨尾橫掃", 3.2, "CONE", 0.85, 1.55, 3.8, { telegraphRadius: 3.8, telegraphAngle: 150, effect: "KNOCKBACK" })],
        eAdd: [_sk3713("F11_SEA_WRATH", "海王怒濤", 6.5, "RING", 1.1, 1.85, 6, { innerSafeRadius: 2.4, outerDangerRadius: 6.2, effect: "WAVE" })],
        summon: _sum3713("F11_SUMMON_3713", "深淵呼喚・喚群") },
  12: { nAdd: [_sk3713("F12_SHADOW_THRUST", "暗影突刺", 6.5, "LINE", 0.75, 1.65, 4.2, { telegraphLength: 7, telegraphWidth: 1.3, effect: "CHARGE", postRecoveryStun: 0.6 }),
                _sk3713("F12_SHIELD_BASH", "黑盾震擊", 3, "CIRCLE", 0.9, 1.4, 4.4, { telegraphRadius: 3, effect: "STUN" })],
        eAdd: [_sk3713("F12_DARK_COMBO", "黑騎連斬", 3.4, "CONE", 0.7, 1.9, 5.4, { telegraphRadius: 4, telegraphAngle: 160 })],
        summon: _sum3713("F12_SUMMON_3713", "黑騎號令・喚群") },
  13: { nAdd: [_sk3713("F13_BONE_BURST", "骸骨爆裂", 6, "CIRCLE", 1, 1.55, 4.8, { telegraphRadius: 3.6, effect: "ROCKFALL" }),
                _sk3713("F13_DEAD_WHISPER", "亡者低語", 5.5, "RING", 1.05, 1.2, 5.6, { innerSafeRadius: 2.2, outerDangerRadius: 5.4, effect: "POISON" })],
        eAdd: [_sk3713("F13_BONE_RAIN", "冥府骨雨", 8, "CIRCLE", 1.2, 1.85, 6.5, { telegraphRadius: 4.8, effect: "ROCKFALL" })],
        summon: _sum3713("F13_SUMMON_3713", "亡者呼喚・喚群") },
  14: { nAdd: [_sk3713("F14_POLLEN_MIST", "花粉毒霧", 5.5, "CIRCLE", 1.05, 1.25, 5.2, { telegraphRadius: 4, effect: "POISON" }),
                _sk3713("F14_VINE_SWEEP", "藤蔓橫掃", 4.5, "CONE", 0.9, 1.5, 4.2, { telegraphRadius: 4.4, telegraphAngle: 130, effect: "PULL" })],
        eAdd: [_sk3713("F14_BLOOM_WRATH", "妖花怒放", 6.5, "RING", 1.15, 1.85, 6.2, { innerSafeRadius: 2.4, outerDangerRadius: 6.2, effect: "POISON" })],
        summon: _sum3713("F14_SUMMON_3713", "妖花呼喚・喚群") },
  15: { nAdd: [_sk3713("F15_FROST_BREATH", "霜息吐息", 5, "CONE", 1, 1.55, 4.6, { telegraphRadius: 4.8, telegraphAngle: 100, effect: "FREEZE" }),
                _sk3713("F15_WING_SLAM", "冰翼拍擊", 5.5, "RING", 1, 1.5, 5, { innerSafeRadius: 2, outerDangerRadius: 5.2, effect: "KNOCKBACK" })],
        eAdd: [_sk3713("F15_GLACIAL_BREATH", "極寒龍息", 7.5, "LINE", 1, 1.9, 6, { telegraphLength: 8, telegraphWidth: 1.8, effect: "FREEZE" })],
        summon: _sum3713("F15_SUMMON_3713", "古龍號令・喚群") },
  16: { nAdd: [_sk3713("F16_SHADOW_SHOT", "影狙射擊", 8, "LINE", 0.9, 1.7, 4.8, { telegraphLength: 8.5, telegraphWidth: 1.1 }),
                _sk3713("F16_BACKSTAB", "瞬步背襲", 5.5, "CONE", 0.7, 1.6, 5.4, { telegraphRadius: 2.4, telegraphAngle: 120, effect: "TELEPORT_BEHIND" }),
                _sk3713("F16_SHADOW_SNARE", "影縛陷阱", 5.5, "CIRCLE", 1, 1.3, 6, { telegraphRadius: 3.6, effect: "STUN" })],
        eAdd: [_sk3713("F16_RAPID_FIRE", "零式連射", 8, "LINE", 0.85, 1.9, 5.8, { telegraphLength: 8.5, telegraphWidth: 1.6 })],
        summon: _sum3713("F16_SUMMON_3713", "影獵號令・喚群") },
  17: { nAdd: [_sk3713("F17_HOLY_ARC", "聖光劍弧", 3.4, "CONE", 0.8, 1.65, 3.8, { telegraphRadius: 4, telegraphAngle: 150 }),
                _sk3713("F17_TRIAL_WAVE", "試煉震波", 6, "RING", 1.05, 1.5, 5.2, { innerSafeRadius: 2.4, outerDangerRadius: 5.8, effect: "KNOCKBACK" }),
                _sk3713("F17_LIGHT_LANCE", "光槍突進", 7, "LINE", 0.75, 1.7, 4.6, { telegraphLength: 7.5, telegraphWidth: 1.3, effect: "CHARGE", postRecoveryStun: 0.6 })],
        eAdd: [_sk3713("F17_CRIMSON_JUDGE", "緋紅裁決", 6.5, "CIRCLE", 1.15, 1.9, 6.4, { telegraphRadius: 4.6, effect: "KNOCKBACK" })],
        summon: _sum3713("F17_SUMMON_3713", "試煉號令・喚群") },
  18: { nAdd: [_sk3713("F18_CANNON_SWEEP", "機炮掃射", 7.5, "LINE", 0.95, 1.65, 5, { telegraphLength: 8, telegraphWidth: 1.7 }),
                _sk3713("F18_GRAVITY", "重力壓制", 5.5, "CIRCLE", 1.05, 1.35, 5.8, { telegraphRadius: 4, effect: "STUN" }),
                _sk3713("F18_THRUST_RAM", "推進衝撞", 7, "LINE", 0.8, 1.7, 4.8, { telegraphLength: 7.5, telegraphWidth: 1.6, effect: "CHARGE", postRecoveryStun: 0.8 })],
        eAdd: [_sk3713("F18_OVERLOAD", "阿爾法超載", 6.5, "RING", 1.1, 1.9, 6.2, { innerSafeRadius: 2.4, outerDangerRadius: 6.2, effect: "QUAKE" })],
        summon: _sum3713("F18_SUMMON_3713", "機甲號令・喚群") },
  19: { nAdd: [_sk3713("F19_AZURE_BREATH", "蒼炎吐息", 5, "CONE", 1, 1.65, 4.6, { telegraphRadius: 4.8, telegraphAngle: 100, effect: "BURN" }),
                _sk3713("F19_DEMON_CLAW", "魔王爪擊", 3.2, "CONE", 0.75, 1.7, 3.6, { telegraphRadius: 3.8, telegraphAngle: 140, effect: "KNOCKBACK" }),
                _sk3713("F19_FLAME_PILLAR", "蒼炎柱", 6, "CIRCLE", 1.05, 1.55, 5.2, { telegraphRadius: 3.4, effect: "PILLAR" })],
        eAdd: [_sk3713("F19_AZURE_DOOM", "蒼炎滅世", 7, "RING", 1.2, 1.95, 6.5, { innerSafeRadius: 2.6, outerDangerRadius: 6.6, effect: "BURN" })],
        summon: _sum3713("F19_SUMMON_3713", "魔王號令・喚群") },
  20: { nAdd: [_sk3713("F20_TOWER_ARC", "黑塔劍弧", 3.4, "CONE", 0.8, 1.7, 3.8, { telegraphRadius: 4.2, telegraphAngle: 150 }),
                _sk3713("F20_CRIMSON_WAVE", "緋紅波動", 6.5, "RING", 1.1, 1.6, 5.4, { innerSafeRadius: 2.4, outerDangerRadius: 6.2, effect: "KNOCKBACK" }),
                _sk3713("F20_TOWER_DASH", "塔影突進", 7, "LINE", 0.75, 1.75, 4.8, { telegraphLength: 7.5, telegraphWidth: 1.3, effect: "CHARGE", postRecoveryStun: 0.6 })],
        eAdd: [_sk3713("F20_TOWER_END", "黑塔終焉", 7, "CIRCLE", 1.2, 1.95, 6.5, { telegraphRadius: 5, effect: "KNOCKBACK" })],
        summon: _sum3713("F20_SUMMON_3713", "黑塔號令・喚群") }
};
function _applyBossPatch3713(cfg, patch) {
  if (!cfg || !patch) return;
  const drop = (arr, ids) => (ids || []).forEach((id) => { const i = arr.findIndex((s) => s.id === id); if (i >= 0) arr.splice(i, 1); });
  drop(cfg.normal.skills, patch.nRemove);
  (patch.eMoveToNormal || []).forEach((id) => { const i = cfg.enrage.skills.findIndex((s) => s.id === id); if (i >= 0) cfg.normal.skills.push(cfg.enrage.skills.splice(i, 1)[0]); });
  drop(cfg.enrage.skills, patch.eRemove);
  (patch.nAdd || []).forEach((s) => cfg.normal.skills.push(s));
  (patch.eAdd || []).forEach((s) => cfg.enrage.skills.push(s));
  if (patch.banner) cfg.enrage.bannerText = patch.banner;
  cfg.summonSkill = patch.summon || null; /* 3-7-13 召喚不計配額,gameplay 併入技能池 */
}
for (let _f3713 = 1; _f3713 <= 20; _f3713++) _applyBossPatch3713(BOSS_CONFIG[_f3713], BOSS_SKILL_PATCH_3713[_f3713]);
if (BOSS_CONFIG[9] && BOSS_CONFIG[9].twin) _applyBossPatch3713(BOSS_CONFIG[9].twin, BOSS_SKILL_PATCH_3713["9twin"]);
{ /* 3-7-13 狂暴攻擊 x1.4 上線後,F10 極速拔刀原 windup0.5/dmg2.1 過於無預警,微調為 0.65/1.95(其餘既有招不動) */
  const _iai3713 = BOSS_CONFIG[10].enrage.skills.find((s) => s.id === "F10_IAI_FAST");
  if (_iai3713) { _iai3713.windupTime = 0.65; _iai3713.dmgMultiplier = 1.95; }
}

var CHAT_CONFIG = { maxLen: 80, gmCode: "iloveMTK" };
var TOWER_MASTER_GUIDE_STEPS = [
  { kind: "shopItem", title: "千尋屋小春", text: "黑咲玲奈：「這裡是道具商。回復藥水與傳送水晶，是你在黑塔活下去的命脈。」" },
  { kind: "shopEquip", title: "鍛冶屋柚葉", text: "黑咲玲奈：「武具商販售武器與防具。記住，裝備的差距，就是生與死的差距。」" },
  { kind: "forge", title: "鐵原凪", text: "黑咲玲奈：「鍛造師能強化你的武器。聖潔細劍甚至能強化至 +15——前提是你付得起材料與代價。」" },
  { kind: "squad", title: "白鳥奏", text: "黑咲玲奈：「白鳥奏負責雙人小隊編制。一個人走不遠，找個值得信任的搭檔吧。」" },
  { kind: "gate", title: "星野栞", text: "黑咲玲奈：「傳送門通往各樓層野外。依契約討伐領主、開啟上一層——每開啟一層，你在黑塔的權限就多一分。」" },
  { selectors: ["#avatarBtn"], title: "頭像選單", text: "黑咲玲奈：「左上角頭像開啟系統選單：素質、背包、編隊、存檔都在這裡（Esc / C 亦可）。」" },
  { selectors: ["#itemBar"], title: "右側消耗品欄", text: "黑咲玲奈：「右側直排是消耗品：1 藥水、2 解毒、3 傳送水晶、4 兔肉。戰鬥中別忘了它們。」" },
  { selectors: ["#combat", "#questPanel"], title: "戰鬥輪盤與主線任務", text: "黑咲玲奈：「右下輪盤是你的劍：普攻、戰技、換位、奧義。左側「<」鈕展開任務追蹤、左下💬展開頻道，會指引你下一層領主。祝你好運，先鋒者。」" }
];
var ASSET_CONFIG = {
  timeoutMs: 2000,
  seamPx: 1.5,
  floors: {
    1: { floor: "./assets/tiles/tile_f1_floor.webp", wall: "./assets/tiles/wall_f1_pillar.webp", floorW: 128, floorH: 64, wallW: 128, wallH: 160, theme: "翡翠原野石磚" },
    2: { floor: "./assets/tiles/tile_f2_floor.webp", wall: "./assets/tiles/wall_f2_pillar.webp", floorW: 128, floorH: 64, wallW: 128, wallH: 160, theme: "峽谷岩層" },
    3: { floor: "./assets/tiles/tile_f3_floor.webp", wall: "./assets/tiles/wall_f3_pillar.webp", floorW: 128, floorH: 64, wallW: 128, wallH: 160, theme: "精靈古林苔石" }
  },
  LANDMARKS: {
    1: "./assets/landmarks/lm_f1.webp",
    2: "./assets/landmarks/lm_f2.webp",
    3: "./assets/landmarks/lm_f3.webp",
    4: "./assets/landmarks/lm_f4.webp",
    5: "./assets/landmarks/lm_f5.webp",
    6: "./assets/landmarks/lm_f6.webp",
    7: "./assets/landmarks/lm_f7.webp",
    8: "./assets/landmarks/lm_f8.webp",
    9: "./assets/landmarks/lm_f9.webp",
    10: "./assets/landmarks/lm_f10.webp",
    11: "./assets/landmarks/lm_f11.webp",
    12: "./assets/landmarks/lm_f12.webp",
    13: "./assets/landmarks/lm_f13.webp",
    14: "./assets/landmarks/lm_f14.webp",
    15: "./assets/landmarks/lm_f15.webp",
    16: "./assets/landmarks/lm_f16.webp",
    17: "./assets/landmarks/lm_f17.webp",
    18: "./assets/landmarks/lm_f18.webp",
    19: "./assets/landmarks/lm_f19.webp",
    20: "./assets/landmarks/lm_f20.webp"
  },
  CHARS: {
    NOVICE: { src: "./assets/chars/char_captain.webp", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_BLACK_BLADE: { src: "./assets/chars/char_pauline_smith.png", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_RAPIER: { src: "./assets/chars/char_abby_scout.png", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_03: { src: "./assets/chars/char_elly_merchant.png", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_SMITH: { src: "./assets/chars/char_ariel_dojo.png", scale: 1, offsetY: 0, flipDefault: false },
    RED_SAMURAI: { src: "./assets/chars/char_vicky_guard.png", scale: 1, offsetY: 0, flipDefault: false },
    BEAST_TAMER: { src: "./assets/chars/char_apple_tamer.png", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_GUIDE: { src: "./assets/chars/char_seiri.webp", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_MERCHANT_AXE: { src: "./assets/chars/char_tina_admin.png", scale: 1, offsetY: 0, flipDefault: false },
    PARTNER_KATANA: { src: "./assets/chars/char_vicky_guard.png", scale: 1, offsetY: 0, flipDefault: false, shared: "RED_SAMURAI" },
    PARTNER_TAMER: { src: "./assets/chars/char_apple_tamer.png", scale: 1, offsetY: 0, flipDefault: false, shared: "BEAST_TAMER" }
  },
  NPCS: {
    shopItem: { src: "./assets/npcs/npc_item_koharu.png", scale: 1, offsetY: 0, flipDefault: false, name: "千尋屋小春" },
    shopEquip: { src: "./assets/npcs/npc_smith_yuzuha.png", scale: 1, offsetY: 0, flipDefault: false, name: "鍛冶屋柚葉" },
    forge: { src: "./assets/npcs/npc_equip_nagi.png", scale: 1, offsetY: 0, flipDefault: false, name: "鐵原凪" },
    squad: { src: "./assets/npcs/npc_broker_kanade.png", scale: 1, offsetY: 0, flipDefault: false, name: "白鳥奏" },
    gate: { src: "./assets/npcs/npc_guide_shiori.png", scale: 1, offsetY: 0, flipDefault: false, name: "星野栞" },
    npc_info: { src: "./assets/npcs/npc_info_kaoru.png", scale: 1, offsetY: 0, flipDefault: false, name: "夜月薰" },
    admin: { src: "./assets/chars/sprite_reina_architect.png", scale: 1, offsetY: 0, flipDefault: false, name: "黑咲玲奈" },
    /* 10-5 A區支線NPC專屬小圖192x192（森本芽衣優先，解除通用模板） */
    sideHerbalist: { src: "./assets/npcs/npc_flower_herb_mei.png", scale: 1, offsetY: 0, flipDefault: false, name: "森本芽衣" },
    sideCaravan: { src: "./assets/npcs/npc_caravan_aoi.png", scale: 1, offsetY: 0, flipDefault: false, name: "櫻井葵" },
    sideDetective: { src: "./assets/npcs/npc_circle_shiori.png", scale: 1, offsetY: 0, flipDefault: false, name: "霧島詩織" },
    sideSnowHerbalist: { src: "./assets/npcs/npc_snow_herb_yui.png", scale: 1, offsetY: 0, flipDefault: false, name: "白雪結菜" },
    sideFisher10: { src: "./assets/npcs/npc_sakura_angler_ayaka.png", scale: 1, offsetY: 0, flipDefault: false, name: "佐倉彩花" },
    sideFisher: { src: "./assets/npcs/npc_lake_angler_mio.png", scale: 1, offsetY: 0, flipDefault: false, name: "潮見澪" },
    sideRabbitFest: { src: "./assets/npcs/npc_hunt_host_misaki.png", scale: 1, offsetY: 0, flipDefault: false, name: "風間美咲" },
    sideBento: { src: "./assets/npcs/npc_bento_hina.png", scale: 1, offsetY: 0, flipDefault: false, name: "甘味屋陽菜" },
    sideRemnant: { src: "./assets/npcs/npc_gate_rin.png", scale: 1, offsetY: 0, flipDefault: false, name: "繁華之層神代凜" },
    sideLiberation: { src: "./assets/npcs/npc_monument_haruka.png", scale: 1, offsetY: 0, flipDefault: false, name: "古賀遙" },
    /* 3-5 神祕商人小緋（紅白非魔化）：地圖小全身／任務尋訪同圖 */
    xiaofeiMerchant: { src: "./assets/npcs/npc_yui_merchant_full.png", scale: 1.15, offsetY: 0, flipDefault: false, name: "神祕商人・小緋" },
    xiaofeiQuest: { src: "./assets/npcs/npc_yui_merchant_full.png", scale: 1.15, offsetY: 0, flipDefault: false, name: "小緋" },
    /* 3-6 未買卡身影（同小緋圖、fly sheet 扇翼）＋初詣紀念牌 */
    xiaofeiTeaser36: { src: "./assets/npcs/npc_yui_merchant_full.png", scale: 1.15, offsetY: 0, flipDefault: false, name: "小緋的身影" },
    nyMemorial36: { src: "./assets/events/new_year_3_6/ny_icon_outfit.png", scale: 1.0, offsetY: 0, flipDefault: false, name: "初詣紀念" },
    /* 3-6-1 祈願少女：地圖小全身（走路播 ny_pray_walk_sheet 三幀，engine 接線） */
    nyPray361: { src: "./assets/events/new_year_3_6/ny_pray_full_sm.png", scale: 1.3, offsetY: 0, flipDefault: false, name: "祈願少女" },
    /* 3-7-12 夜影暫用 F3 影縫忍殺者圖(使用者指示),取代 canvas 模板人形;名牌/對話不變 */
    blackcat376: { src: "./assets/mobs/mob_assassin_f3.webp", scale: 1, offsetY: 0, flipDefault: false, name: "鈴鐺旅人・夜影" }
  },
  BUSTS: { /* 10-5 對話半身立繪512x640（640x768比例容器顯示） */
    shopkeeperIdle: { src: "./assets/busts/bust_npc_item_koharu.png", name: "千尋屋小春" },
    shopkeeperWink: { src: "./assets/busts/bust_npc_item_koharu.png", name: "千尋屋小春" },
    partner_01: { src: "./assets/busts/bust_pauline_smith.png", name: "波琳" },
    partner_02: { src: "./assets/busts/bust_abby_scout.png", name: "艾比" },
    /* 10-5-2 兩張拼圖拆檔去背512x640：A槽NPC半身＋B槽新手/艾波＋備用巡邏 */
    f1Equip: { src: "./assets/busts/bust_npc_smith_yuzuha.png", name: "鍛冶屋柚葉" },
    f1Smith: { src: "./assets/busts/bust_npc_equip_nagi.png", name: "鐵原凪" },
    f1Admin: { src: "./assets/busts/bust_reina_architect.png", name: "黑咲玲奈" },
    reinaDark3610: { src: "./assets/busts/bust_reina_dark3610.webp", name: "塔主・黑咲玲奈（黑化）" }, /* 3-6-10 進村左側半身(白底去背768x1024) */
    f1Info: { src: "./assets/busts/bust_npc_broker_kanade.png", name: "白鳥奏" },
    f1NpcInfo: { src: "./assets/busts/bust_npc_info_kaoru.png", name: "夜月薰" },
    f1Gate: { src: "./assets/busts/bust_npc_guide_shiori.png", name: "星野栞" },
    f1ScoutAlt: { src: "./assets/busts/bust_npc_gate_rin.png", name: "巡邏副官（備用）" },
    novice: { src: "./assets/busts/bust_captain.webp", name: "新手先鋒者" },
    partner_tamer: { src: "./assets/busts/bust_apple_tamer.png", name: "艾波" },
    /* 10-5-3 4人拼圖拆檔去背512x640：艾莉兒/星璃/艾利/薇琪 */
    partner_smith: { src: "./assets/busts/bust_ariel_dojo.png", name: "鍛造師．艾莉兒" },
    npc_guide: { src: "./assets/busts/bust_seiri.webp", name: "星璃" },
    partner_03: { src: "./assets/busts/bust_elly_merchant.png", name: "艾利" },
    partner_samurai: { src: "./assets/busts/bust_vicky_guard.png", name: "薇琪" },
    /* 10-6-8 黑底合圖拆檔：緹娜補齊主角團半身（艾波同檔更新 bust_partner_tamer） */
    partner_merchant: { src: "./assets/busts/bust_tina_admin.png", name: "緹娜" },
    /* 10-6-9 支線NPC 3x3綠幕半身768x768（A槽對話半身，小圖保留fallback） */
    npcCaravanKeeper: { src: "./assets/busts/bust_npc_caravan_aoi.png", name: "櫻井葵" },
    npcCircleInvestigator: { src: "./assets/busts/bust_npc_circle_shiori.png", name: "霧島詩織" },
    npcMonumentGuardian: { src: "./assets/busts/bust_npc_monument_haruka.png", name: "古賀遙" },
    npcSnowHerbalist: { src: "./assets/busts/bust_npc_snow_herb_yui.png", name: "白雪結菜" },
    npcFlowerHerbalist: { src: "./assets/busts/bust_npc_flower_herb_mei.png", name: "森本芽衣" },
    npcSakuraAngler: { src: "./assets/busts/bust_npc_sakura_angler_ayaka.png", name: "佐倉彩花" },
    npcLakeAngler: { src: "./assets/busts/bust_npc_lake_angler_mio.png", name: "潮見澪" },
    npcHuntHost: { src: "./assets/busts/bust_npc_hunt_host_misaki.png", name: "風間美咲" },
    npcBentoStall: { src: "./assets/busts/bust_npc_bento_hina.png", name: "甘味屋陽菜" },
    tangtang: { src: "./assets/busts/bust_dudu.png", name: "嘟嘟（吉祥物）" },
    xiaofeiMerchant: { src: "./assets/events/new_year_3_6/ny_half_lg_xiaofei.png", name: "神祕商人・小緋" }, /* 3-6 大半身對話圖 */
    nyPray361: { src: "./assets/events/new_year_3_6/ny_pray_half_lg.png", name: "祈願少女" } /* 3-6-1 祈願少女大半身對話圖 */
  },
  BOSSES: {
    1: { src: "./assets/bosses/boss_f1.webp", scale: 1, offsetY: 0, flipDefault: false },
    2: { src: "./assets/bosses/boss_f2.webp", scale: 1, offsetY: 0, flipDefault: false },
    3: { src: "./assets/bosses/boss_f3.webp", scale: 1, offsetY: 0, flipDefault: false },
    4: { src: "./assets/bosses/boss_f4.webp", scale: 1, offsetY: 0, flipDefault: false },
    5: { src: "./assets/bosses/boss_f5.webp", scale: 1, offsetY: 0, flipDefault: false },
    6: { src: "./assets/bosses/boss_f6.webp", scale: 1, offsetY: 0, flipDefault: false },
    7: { src: "./assets/bosses/boss_f7.webp", scale: 1, offsetY: 0, flipDefault: false },
    8: { src: "./assets/bosses/boss_f8.webp", scale: 1, offsetY: 0, flipDefault: false },
    9: { src: "./assets/bosses/boss_f9.webp", scale: 1, offsetY: 0, flipDefault: false },
    10: { src: "./assets/bosses/boss_f10.webp", scale: 1, offsetY: 0, flipDefault: false },
    11: { src: "./assets/bosses/boss_f11.webp", scale: 1, offsetY: 0, flipDefault: false },
    12: { src: "./assets/bosses/boss_f12.webp", scale: 1, offsetY: 0, flipDefault: false },
    13: { src: "./assets/bosses/boss_f13.webp", scale: 1, offsetY: 0, flipDefault: false },
    14: { src: "./assets/bosses/boss_f14.webp", scale: 1, offsetY: 0, flipDefault: false },
    15: { src: "./assets/bosses/boss_f15.webp", scale: 1, offsetY: 0, flipDefault: false },
    16: { src: "./assets/bosses/boss_f16.webp", scale: 1, offsetY: 0, flipDefault: false },
    17: { src: "./assets/bosses/boss_f17.webp", scale: 1, offsetY: 0, flipDefault: false },
    18: { src: "./assets/bosses/boss_f18.webp", scale: 1, offsetY: 0, flipDefault: false },
    19: { src: "./assets/bosses/boss_f19.webp", scale: 1, offsetY: 0, flipDefault: false },
    20: { src: "./assets/bosses/boss_f20.webp", scale: 1, offsetY: 0, flipDefault: false }
  },
  MOBS: { SLIME: "mob_slime", BOAR: "mob_boar", SENTINEL: "mob_sentinel", WASP: "mob_wasp", LIZARDMAN: "mob_lizard", GOLEM: "mob_golem", ASSASSIN: "mob_assassin_f3", SMILING_ASSASSIN: "mob_assassin_f16", /* 10-4-6 B7：影刃刺客補圖（共用刺客 sprite＋紅領巾笑臉徽記區分） */ FALLEN_KNIGHT: "mob_knight_f3", ROYAL_KNIGHT: "mob_knight_f20", ROYAL_GUARD: "mob_knight_f17" /* 10-4-7：黑塔近衛劍士/近衛兵補圖，消淡紫橢圓占位（金羽飾＋白盾金十字區分墮落魔導騎士） */, RAGOUT_RABBIT: "rare_rabbit", MIMIC_CHEST: "rare_mimic", GOLDEN_LIZARD: "rare_lizard", /* 10-5 D區17怪專屬圖192x192，F11-F20通用模板退場（載入失敗才回退） */ LAKE_SERPENT: "mob_lake_serpent", FALSE_SCOUT: "mob_false_scout", CURSED_SKELETON: "mob_cursed_skeleton", RED_AMBUSHER_14: "mob_red_ambusher_14", CRYSTAL_GOLEM: "mob_crystal_golem", POISON_ALCHEMIST: "mob_poison_alchemist", HOLY_LANCER: "mob_holy_lancer", DATA_WRAITH: "mob_data_wraith", HELL_HOUND: "mob_hell_hound", LAKE_CRAB: "mob_lake_crab", AMBUSH_GUARD: "mob_ambush_guard", TOXIC_MIMIC: "mob_toxic_mimic", MANEATER_FLOWER: "mob_maneater_flower", ICE_WYRM: "mob_ice_wyrm", DEBUG_SENTINEL: "mob_debug_sentinel", DEMON_GUARD: "mob_demon_guard", CENTIPEDE_REAPER: "mob_centipede_reaper", /* 10-6-8 F4-F10 缺圖14怪專屬sprite（綠幕裁切384x384，Canvas僅載入失敗fallback） */ MERMAN: "mob_fishman", SWAMP_FROG: "mob_swamp_frog", CURSED_GHOST: "mob_cursed_ghost", GARGOYLE: "mob_ruin_gargoyle", CLOCKWORK_DOLL: "mob_clockwork_puppet", RED_AMBUSHER: "mob_pk_ambusher", LANTERN_WISP: "mob_lantern_wisp", DESERT_SCORPION: "mob_desert_scorpion", GLADIATOR: "mob_arena_gladiator", FROST_WOLF: "mob_frost_wolf", SNOW_TROLL: "mob_snow_troll", CORRUPTED_TREANT: "mob_corrupted_treant", ELF_HEAVY_GUARD: "mob_elf_sentinel", YOKAI_SAMURAI: "mob_cursed_samurai" },
  MOB_ART_1068: { MERMAN: { scale: 1 }, SWAMP_FROG: { scale: 1.08 }, CURSED_GHOST: { scale: 1.02 }, GARGOYLE: { scale: 1.08 }, CLOCKWORK_DOLL: { scale: 0.96 }, RED_AMBUSHER: { scale: 1 }, LANTERN_WISP: { scale: 0.92 }, DESERT_SCORPION: { scale: 1.05 }, GLADIATOR: { scale: 1 }, FROST_WOLF: { scale: 1.08 }, SNOW_TROLL: { scale: 1.12 }, CORRUPTED_TREANT: { scale: 1.12 }, ELF_HEAVY_GUARD: { scale: 1.02 }, YOKAI_SAMURAI: { scale: 1 } },
  MASCOT: { tangtang: { src: "./assets/chars/sprite_dudu.png", bust: "./assets/busts/bust_dudu.png", scale: 0.6, offsetY: 0, flipDefault: false, name: "嘟嘟（吉祥物）" } },
  BADGES: { crimson_oath: "./assets/badges/badge_crimson_oath.webp", crimson_oath_sm: "./assets/badges/badge_crimson_oath_sm.webp" }, /* 3-1 緋紅誓約徽章 */
  GUILD31: { name: "緋紅誓約", en: "CRIMSON OATH", palette: "crimson_white" },
  PROPS: { chest_closed: "./assets/props/chest_closed.webp", chest_open: "./assets/props/chest_open.webp", death_marker: "./assets/props/death_marker.webp", portal_redwhite: "./assets/props/portal_redwhite.webp", lab_entrance: "./assets/props/lab_entrance.webp", dudu_sprite: "./assets/chars/sprite_dudu.png", caravan_house379: "./assets/props/caravan_house379.webp" }, /* 2-20 傳送門/迷宮入口重畫＋嘟嘟 */
  ITEM_ICONS: { WPN_TRAINING_SWORD: "icon_wpn_training", WPN_STEEL_SWORD: "icon_wpn_steel", WPN_KNIGHT_RAPIER: "icon_wpn_rapier", WPN_HEAVY_BATTLEAXE: "icon_wpn_axe", WPN_DARK_BLADE_PROTO: "icon_wpn_dark", ARMOR_CLOTH_TUNIC: "icon_armor", ARMOR_BOAR_LEATHER: "icon_armor_armor_boar_leather", ARMOR_COAT_OF_MIDNIGHT: "icon_armor_armor_coat_of_midnight", ACC_POWER_RING_1: "icon_ring", ACC_WIND_BOOTS: "icon_boots", ACC_BERSERKER_CHARM: "icon_charm", ACC_SHADOW_EMBLEM: "icon_acc_shadow_emblem", ACC_PROOF_OF_BEATER: "icon_mark_tower_ascendant", ACC_SEA_PEARL: "icon_acc_sea_pearl", ACC_VOID_EMBLEM: "icon_acc_void_emblem", WPN_HOLY_RAPIER: "icon_holy_rapier", WPN_YOKAI_KATANA: "icon_katana_petal_edge", ARMOR_SAKURA_HAORI: "icon_armor_armor_sakura_haori", ACC_GEAR_CORE: "icon_acc_gear_core", ACC_LION_FANG: "icon_acc_lion_fang", ACC_FROST_CROWN: "icon_acc_frost_crown", ACC_ELF_TWIN_BADGE: "icon_acc_elf_twin_badge", ACC_SAKURA_CREST: "icon_acc_sakura_crest", WPN_BLACK_BLADE: "icon_wpn_dark_wpn_black_blade", WPN_ELF_SECRET_SWORD: "icon_wpn_steel_wpn_elf_secret_sword", WPN_RAIKO_KATANA: "icon_wpn_dark_wpn_raiko_katana", WPN_TITAN_GREATAXE: "icon_wpn_axe_wpn_titan_greataxe", ACC_TANGTANG_AMULET: "icon_charm_acc_tangtang_amulet", ACC_PARTNER_SMITH_CHARM: "icon_charm_forge_hammer", ACC_PARTNER_GUIDE_HAIRPIN: "icon_relic_guide_pin", ACC_PARTNER_03_BADGE: "icon_badge_memory_warden", OFFHAND_SHIELD: "icon_offhand_shield", HELM_IRON: "icon_helm_iron", GLOVES_LEATHER: "icon_gloves_leather", BOOTS_TRAVEL: "icon_boots_travel", ACC_LAKE_PEARL: "icon_acc_lake_pearl", ACC_ABYSS_SIGIL: "icon_acc_abyss_sigil", ACC_TRAP_MIRROR: "icon_acc_trap_mirror", ACC_SOUL_FLOWER: "icon_acc_soul_flower", ACC_ANTIPOISON_BADGE: "icon_acc_antipoison_badge", ACC_HOLY_SHIELD: "icon_acc_holy_shield", ACC_CRYSTAL_HEART: "icon_acc_crystal_heart", ACC_ADMIN_BADGE: "icon_crest_architect_seal", ACC_DEMON_EYE: "icon_acc_demon_eye", ACC_LIBERATOR_CREST: "icon_crest_spire_sovereign", DROP_F11_PURPLE_ACCESSORY: "icon_drop_f11_purple_accessory", DROP_F11_PURPLE_BOOTS: "icon_drop_f11_purple_boots", DROP_F11_PURPLE_GLOVES: "icon_drop_f11_purple_gloves", DROP_F12_PURPLE_ACCESSORY: "icon_drop_f12_purple_accessory", DROP_F13_PURPLE_ACCESSORY: "icon_drop_f13_purple_accessory", DROP_F13_PURPLE_HELM: "icon_drop_f13_purple_helm", DROP_F14_PURPLE_ACCESSORY: "icon_drop_f14_purple_accessory", DROP_F14_PURPLE_GLOVES: "icon_drop_f14_purple_gloves", DROP_F15_PURPLE_ACCESSORY: "icon_drop_f15_purple_accessory", DROP_F16_PURPLE_ACCESSORY: "icon_drop_f16_purple_accessory", DROP_F16_PURPLE_BOOTS: "icon_drop_f16_purple_boots", DROP_F16_PURPLE_HELM: "icon_drop_f16_purple_helm", DROP_F17_PURPLE_ACCESSORY: "icon_drop_f17_purple_accessory", DROP_F18_PURPLE_ACCESSORY: "icon_drop_f18_purple_accessory", DROP_F19_PURPLE_ACCESSORY: "icon_drop_f19_purple_accessory", DROP_F20_PURPLE_ACCESSORY: "icon_drop_f20_purple_accessory", DROP_F20_PURPLE_HELM: "icon_drop_f20_purple_helm", DROP_F8_PURPLE_BOOTS: "icon_drop_f8_purple_boots", DROP_F9_PURPLE_ACCESSORY: "icon_drop_f9_purple_accessory", DROP_F9_PURPLE_WEAPON: "icon_drop_f9_purple_weapon", POTION_HP_SMALL: "icon_item_potion_hp_small", POTION_HP_MID: "icon_item_potion_hp_mid", POTION_HP_LARGE: "icon_item_potion_hp_large", POTION_HP_ELIXIR: "icon_item_potion_hp_elixir", MAT_LEGEND_CORE: "icon_item_mat_legend_core", CRYSTAL_TELEPORT: "icon_item_crystal_teleport", SLIME_GEL: "icon_item_slime_gel", BOAR_TUSK: "icon_item_boar_tusk", VENOM_SAC: "icon_item_venom_sac", ORE_IRON: "icon_item_ore_iron", ORE_STEEL: "icon_item_ore_steel", ORE_MITHRIL: "icon_item_ore_mithril", PROTECT_STONE: "icon_item_protect_stone", CRYSTAL_ANTIDOTE: "icon_item_crystal_antidote", POTION_ATK_BUFF: "icon_item_potion_atk_buff", REVIVE_CRYSTAL: "icon_item_revive_crystal", REVIVE_CRYSTAL_NORMAL: "icon_item_revive_crystal_normal", REVIVE_CRYSTAL_ADVANCED: "icon_item_revive_crystal_advanced", RAGOUT_RABBIT_MEAT: "icon_item_ragout_rabbit_meat", MAT_MERMAN_SCALE: "icon_item_mat_merman_scale", MAT_FROG_SKIN: "icon_item_mat_frog_skin", MAT_ECTOPLASM: "icon_item_mat_ectoplasm", MAT_GEAR: "icon_item_mat_gear", MAT_SCORPION_TAIL: "icon_item_mat_scorpion_tail", MAT_FROST_FANG: "icon_item_mat_frost_fang", MAT_ELF_ESSENCE: "icon_item_mat_elf_essence", MAT_SAKURA_PETAL: "icon_item_mat_sakura_petal", MAT_ELF_RUNE: "icon_item_mat_elf_rune", MAT_DRIFTWOOD: "icon_item_mat_driftwood", MAT_HOLY_CRYSTAL: "icon_item_mat_holy_crystal", MAT_COURAGE_FLAG: "icon_item_mat_courage_flag", MAT_RED_BADGE: "icon_item_mat_red_badge", MAT_BLUE_FEATHER: "icon_item_mat_blue_feather", MAT_ICE_KEY: "icon_item_mat_ice_key", MAT_ELF_EMBLEM: "icon_item_mat_elf_emblem", MAT_BLACKCAT_BELL: "icon_item_mat_blackcat_bell", MAT_REFORGE_EMBRYO: "icon_item_mat_reforge_embryo", MAT_CRYSTAL_INGOT: "icon_item_mat_crystal_ingot", ACC_ADMIN_FRAGMENT: "icon_item_shard_architect_key", MAT_LAKE_SCALE: "icon_item_mat_lake_scale", MAT_FALSE_LETTER: "icon_item_mat_false_letter", MAT_TOXIC_CORE: "icon_item_mat_toxic_core", MAT_SOUL_PETAL: "icon_item_mat_soul_petal", MAT_FISH_BAIT: "icon_item_mat_fish_bait" },
  landmarkLayout: {
    1: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "翡翠原野地標", geometryKind: "portal" }, /* 2-20: F1野外地標固定一座（城鎮傳送門改紅白金石拱門圖） */
    2: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.925, collisionR: 0.8, name: "峽谷雙斧圖騰柱", geometryKind: "canyonTotem" },
    3: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.85, name: "迷惘森林精靈古樹", geometryKind: "elfTree" },
    4: { scene: "FIELD", x: 14, y: 28, width: 160, scale: 0.9, collisionR: 0.8, name: "水都貢多拉小船", geometryKind: "gondola" },
    5: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.9375, collisionR: 0.8, name: "遺跡黑塔之旗祭壇", geometryKind: "flagAltar" },
    6: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.9375, collisionR: 0.85, name: "機關蒸汽黃銅齒輪塔", geometryKind: "gearTower" },
    7: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.9, collisionR: 0.8, name: "鬥技之層武器架", geometryKind: "weaponRack" },
    8: { scene: "FIELD", x: 21, y: 16, width: 160, scale: 0.875, collisionR: 0.75, name: "冰雪水晶冰柱", geometryKind: "iceCrystal" },
    9: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.9375, collisionR: 0.8, name: "精靈雙聖劍石碑", geometryKind: "twinSwords" },
    10: { scene: "FIELD", x: 9, y: 9, width: 160, scale: 1, collisionR: 0.85, name: "和風朱紅鳥居與櫻花樹", geometryKind: "torii" },
    11: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "湖畔之層地標", geometryKind: "pillar" },
    12: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "幻霧之層地標", geometryKind: "pillar" },
    13: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "瘴氣之層地標", geometryKind: "pillar" },
    14: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "追憶之層地標", geometryKind: "pillar" },
    15: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "冰龍之層地標", geometryKind: "pillar" },
    16: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "繁華之層地標", geometryKind: "pillar" },
    17: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "緋紅誓約地標", geometryKind: "pillar" },
    18: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "崩壞之層地標", geometryKind: "pillar" },
    19: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "蒼炎之層地標", geometryKind: "pillar" },
    20: { scene: "FIELD", x: 21, y: 21, width: 160, scale: 0.95, collisionR: 0.8, name: "終焉之層地標", geometryKind: "pillar" }
  } /* 2-20: F11-20野外地標座標（每層野外固定一個，中央21,21） */
};
var LANDMARK_LAYOUT = ASSET_CONFIG.landmarkLayout;
var TOWER_MASTER_OPENING_LINES = []; /* 3-7 移除舊塔主開場白，進場改沙灘→黑塔→村莊 */
var DIALOGUE_PORTRAITS = {
  ADMIN: { src: "./assets/chars/sprite_reina_architect.png", bust: "./assets/busts/bust_reina_architect.png", name: "黑咲玲奈", warn: true },
  NPC_INFO: { src: "./assets/npcs/npc_info_kaoru.png", bust: "./assets/busts/bust_npc_info_kaoru.png", name: "夜月薰" },
  shopItem: { src: "./assets/npcs/npc_item_koharu.png", bust: "./assets/busts/bust_npc_item_koharu.png", bustWink: "./assets/busts/bust_npc_item_koharu.png", name: "千尋屋小春" },
  shopEquip: { src: "./assets/npcs/npc_smith_yuzuha.png", bust: "./assets/busts/bust_npc_smith_yuzuha.png", name: "鍛冶屋柚葉" },
  forge: { src: "./assets/npcs/npc_equip_nagi.png", bust: "./assets/busts/bust_npc_equip_nagi.png", name: "鐵原凪" },
  squad: { src: "./assets/npcs/npc_broker_kanade.png", bust: "./assets/busts/bust_npc_broker_kanade.png", name: "白鳥奏" },
  gate: { src: "./assets/npcs/npc_guide_shiori.png", bust: "./assets/busts/bust_npc_guide_shiori.png", name: "星野栞" },
  NOVICE: { src: "./assets/chars/char_captain.webp", bust: "./assets/busts/bust_captain.webp", name: "新手先鋒者" },
  PARTNER_BLACK_BLADE: { src: "./assets/chars/char_pauline_smith.png", bust: "./assets/busts/bust_pauline_smith.png", name: "波琳" },
  PARTNER_RAPIER: { src: "./assets/chars/char_abby_scout.png", bust: "./assets/busts/bust_abby_scout.png", name: "艾比" },
  RED_SAMURAI: { src: "./assets/chars/char_vicky_guard.png", bust: "./assets/busts/bust_vicky_guard.png", name: "薇琪" }, /* 10-5-3 bust_partner_samurai取代共用小圖 */
  BEAST_TAMER: { src: "./assets/chars/char_apple_tamer.png", bust: "./assets/busts/bust_apple_tamer.png", name: "艾波" },
  PARTNER_MERCHANT_AXE: { src: "./assets/chars/char_tina_admin.png", bust: "./assets/busts/bust_tina_admin.png", name: "緹娜" },
  PARTNER_KATANA: { src: "./assets/chars/char_vicky_guard.png", bust: "./assets/busts/bust_vicky_guard.png", name: "薇琪" }, /* 10-5-3 */
  /* 10-5-5 三槽搭檔半身（艾莉兒/星璃/艾利，A/B槽共用） */
  PARTNER_SMITH: { src: "./assets/chars/char_ariel_dojo.png", bust: "./assets/busts/bust_ariel_dojo.png", name: "鍛造師．艾莉兒" },
  PARTNER_GUIDE: { src: "./assets/chars/char_seiri.webp", bust: "./assets/busts/bust_seiri.webp", name: "星璃" },
  PARTNER_03: { src: "./assets/chars/char_elly_merchant.png", bust: "./assets/busts/bust_elly_merchant.png", name: "艾利" },
  PARTNER_TAMER: { src: "./assets/chars/char_apple_tamer.png", bust: "./assets/busts/bust_apple_tamer.png", name: "艾波" },
  /* 10-6-9 支線NPC對話半身（A槽半身優先，192小圖載入失敗fallback；神代凜維持備用半身） */
  sideHerbalist: { src: "./assets/npcs/npc_flower_herb_mei.png", bust: "./assets/busts/bust_npc_flower_herb_mei.png", name: "森本芽衣" },
  sideCaravan: { src: "./assets/npcs/npc_caravan_aoi.png", bust: "./assets/busts/bust_npc_caravan_aoi.png", name: "櫻井葵" },
  sideDetective: { src: "./assets/npcs/npc_circle_shiori.png", bust: "./assets/busts/bust_npc_circle_shiori.png", name: "霧島詩織" },
  sideSnowHerbalist: { src: "./assets/npcs/npc_snow_herb_yui.png", bust: "./assets/busts/bust_npc_snow_herb_yui.png", name: "白雪結菜" },
  sideFisher10: { src: "./assets/npcs/npc_sakura_angler_ayaka.png", bust: "./assets/busts/bust_npc_sakura_angler_ayaka.png", name: "佐倉彩花" },
  sideFisher: { src: "./assets/npcs/npc_lake_angler_mio.png", bust: "./assets/busts/bust_npc_lake_angler_mio.png", name: "潮見澪" },
  sideRabbitFest: { src: "./assets/npcs/npc_hunt_host_misaki.png", bust: "./assets/busts/bust_npc_hunt_host_misaki.png", name: "風間美咲" },
  sideBento: { src: "./assets/npcs/npc_bento_hina.png", bust: "./assets/busts/bust_npc_bento_hina.png", name: "甘味屋陽菜" },
  sideRemnant: { src: "./assets/npcs/npc_gate_rin.png", bust: "./assets/busts/bust_npc_gate_rin.png", name: "繁華之層神代凜" },
  sideLiberation: { src: "./assets/npcs/npc_monument_haruka.png", bust: "./assets/busts/bust_npc_monument_haruka.png", name: "古賀遙" },
  npc_info: { src: "./assets/npcs/npc_info_kaoru.png", bust: "./assets/busts/bust_npc_info_kaoru.png", name: "夜月薰" },
  admin: { src: "./assets/chars/sprite_reina_architect.png", bust: "./assets/busts/bust_reina_architect.png", name: "黑咲玲奈", warn: true },
  /* 10-5-2 備用巡邏半身（不與鍛冶屋柚葉/鐵原凪同ID；神代凜A槽引用） */
  scoutAlt: { src: "./assets/npcs/npc_gate_rin.png", bust: "./assets/busts/bust_npc_gate_rin.png", name: "巡邏副官（備用）" },
  /* 3-6-7 NPC kind→立繪直對應:questInteract 以 p.kind 為 speaker,缺鍵時舊版退回台詞別名掃描而串角(艾比變波琳) */
  questBlack: { src: "./assets/chars/char_pauline_smith.png", bust: "./assets/busts/bust_pauline_smith.png", name: "波琳" },
  questRapier: { src: "./assets/chars/char_abby_scout.png", bust: "./assets/busts/bust_abby_scout.png", name: "艾比" },
  storyRapier: { src: "./assets/chars/char_abby_scout.png", bust: "./assets/busts/bust_abby_scout.png", name: "艾比" },
  questElf9: { src: "./assets/chars/char_elly_merchant.png", bust: "./assets/busts/bust_elly_merchant.png", name: "艾利" },
  storyElf: { src: "./assets/chars/char_elly_merchant.png", bust: "./assets/busts/bust_elly_merchant.png", name: "艾利" },
  questAxe6: { src: "./assets/chars/char_tina_admin.png", bust: "./assets/busts/bust_tina_admin.png", name: "緹娜" },
  storyAxe: { src: "./assets/chars/char_ariel_dojo.png", bust: "./assets/busts/bust_ariel_dojo.png", name: "艾莉兒" },
  questPartnerSamurai: { src: "./assets/chars/char_vicky_guard.png", bust: "./assets/busts/bust_vicky_guard.png", name: "薇琪" },
  questPaladin: { src: "./assets/chars/char_seiri.webp", bust: "./assets/busts/bust_seiri.webp", name: "星璃" },
  questPartnerTamer: { src: "./assets/chars/char_apple_tamer.png", bust: "./assets/busts/bust_apple_tamer.png", name: "艾波" }
};
var DIALOGUE_PORTRAIT_ALIASES = [["黑咲玲奈", "ADMIN"], ["系統管理員", "ADMIN"], ["夜月薰", "NPC_INFO"], ["千尋屋小春", "shopItem"], ["鍛冶屋柚葉", "shopEquip"], ["鐵原凪", "forge"], ["白鳥奏", "squad"], ["星野栞", "gate"], ["波琳", "PARTNER_BLACK_BLADE"], ["疾風細劍", "PARTNER_RAPIER"], ["艾比", "PARTNER_RAPIER"], ["艾利", "PARTNER_03"], ["緹娜", "PARTNER_MERCHANT_AXE"], ["艾莉兒", "PARTNER_SMITH"], ["紅髮太刀", "PARTNER_KATANA"], ["薇琪", "PARTNER_KATANA"], ["馴獸使", "BEAST_TAMER"], ["艾波", "PARTNER_TAMER"], ["星璃", "PARTNER_GUIDE"], ["森本芽衣", "sideHerbalist"], ["櫻井葵", "sideCaravan"], ["霧島詩織", "sideDetective"], ["白雪結菜", "sideSnowHerbalist"], ["佐倉彩花", "sideFisher10"], ["潮見澪", "sideFisher"], ["風間美咲", "sideRabbitFest"], ["甘味屋陽菜", "sideBento"], ["繁華之層神代凜", "sideRemnant"], ["古賀遙", "sideLiberation"], ["艾莉兒", "PARTNER_SMITH"], ["星璃", "PARTNER_GUIDE"], ["艾利的徽章", "PARTNER_03"], ["艾利的笑容", "PARTNER_03"]]; /* 10-5-3 */
var TUTORIAL_Q0 = {
  steps: [
    { id: "Q0_1", title: "補給的準備", kind: "shopItem", npcName: "千尋屋小春", label: "找千尋屋小春，親手購買 1 瓶「初級回復藥水」" },
    { id: "Q0_2", title: "武裝的整備", kind: "shopEquip", npcName: "鍛冶屋柚葉", label: "找鍛冶屋柚葉領取新手布衣與精鋼長劍，並打開雙人裝備（G）穿戴上去" },
    { id: "Q0_3", title: "鍛造的奧秘", kind: "forge", npcName: "鐵原凪", label: "找鐵原凪領取野豬獠牙 x2 與 150 金幣，將武器強化至 +1" },
    { id: "Q0_4", title: "踏上冒險之路", kind: "squad", npcName: "白鳥奏", label: "找白鳥奏報到，正式接取第 1 層主線 Q1_1" }
  ],
  startCol: 200,
  forgeCol: 150
};
var TOWER_MASTER_OPENING_FOCUS = { x: 32, y: 35 }; /* 10-6-6：F1 主城 x2，黑咲玲奈焦點同步中央廣場 */
var INITIAL_QUEST_GUIDE = {
  floor: 1,
  npcKind: "squad",
  npcName: "白鳥奏",
  text: "【主線導引】前往城鎮尋找「白鳥奏」接取第 1 層任務"
};
var SCENE_CONFIG = {
  fog: { TOWN: false, FIELD: false, LABYRINTH: true, BOSS: false },
  render: { cullMarginPx: 350 },
  town: {
    map: { w: 28, h: 28 },
    spawn: { x: 14, y: 22 },
    portal: { x: 16, y: 17.5 },
    exit: { x: 16, y: 26.5 },
    storySpots: { questBlack: { x: 11.5, y: 18.5 }, story: { x: 8.5, y: 19.5 } } /* 10-4-2：劇情 NPC 由右下移至西側廣場，右下僅留傳送門/管理員/出口 */,
    plaza: { cx: 16, cy: 17.5, r: 6, colors: ["#cfd6e4", "#aeb8cc"] },
    shopStreet: { maxY: 9.5, color: "#8a4a3a", alt: "#7a3f31" },
    training: { maxX: 10.5, minY: 18.5, color: "#5e6e52", alt: "#54654a" },
    base: { color: "#3d4a68", alt: "#36425e" },
    stalls: [ /* 10-4-2：木製攤位全數改庫倫諾夫彩色山牆／橘瓦歐式屋（不可穿越，標籤保留店名） */
      { x: 7, y: 3, kind: "krumlovHouse", label: "道具店", palette: 2, gable: 0 },
      { x: 15, y: 3, kind: "krumlovHouse", label: "武具店", palette: 3, gable: 1 },
      { x: 22.5, y: 3.5, kind: "krumlovHouse", label: "石造鍛造工坊", palette: 5, gable: 2 }
    ],
    buildings: [{ x: 2.2, y: 15.5 }], /* 10-4-2：右下灰屋 (25.8,20) 移除，西側建築改山牆屋（townDecor），右下動線清爽 */
    furnace: { x: 25.5, y: 7, kind: "furnace", label: "打鐵熔爐" },
    dummies: [{ x: 4.5, y: 20 }, { x: 7, y: 22 }, { x: 4.5, y: 24 }],
    lamps: [{ x: 3.5, y: 5.5 }, { x: 24.5, y: 5.5 }, { x: 3.5, y: 24.5 }, { x: 24.5, y: 24.5 }, { x: 11, y: 12.5 }, { x: 21, y: 12.5 }, { x: 11, y: 22.5 }, { x: 21, y: 22.5 }],
    flowerbeds: [{ x: 10.5, y: 12.8 }, { x: 21, y: 11 }, { x: 9.5, y: 16 }, { x: 18.5, y: 24 }, { x: 4.2, y: 12.2 }, { x: 24, y: 15.5 }] /* 10-4-1：花圃避開河道移至南岸 */
  },
  field: {
    map: { w: 42, h: 42 },
    start: { x: 2, y: 2, r: 2.6, color: "#9aa4b8", alt: "#8b95ab" },
    signpost: { x: 3.6, y: 1.6, kind: "signpost", label: "路標：迷宮 →" },
    grassland: { color: "#2e6e3e", alt: "#2a6339" },
    outpost: { x: 38, y: 38, r: 4.2, color: "#5a5a66", alt: "#4e4e5a" },
    labEntrance: { x: 38, y: 38 },
    pillars: [{ x: 14, y: 14 }, { x: 28, y: 26 }, { x: 14, y: 28 }, { x: 28, y: 14 }],
    decorCount: 138
  },
  dungeon: {
    floor: { color: "#33333f", alt: "#2c2c38" },
    torchEvery: 9,
    trap: { periodSec: 3, warnSec: 0.8, spikeSec: 0.5, damagePct: 0.1, slowSec: 1.2, maxTraps: 10 },
    chest: { mimicChance: 0.12, carpetColor: "#6e2230" },
    bossGate: { label: "領主前哨大門（E）" }
  }
};
var TOWN_THEMES = {
  "1-5": { name: "起始溪谷・庫倫諾夫", bg: "#16233f", plaza: ["#c8d4b0", "#b4c298"], shop: "#5e8a4e", shopAlt: "#54804a", base: "#6e9a58", baseAlt: "#649052", road: "#c9b18a", roadAlt: "#bfa87e", training: "#7aa862", trainingAlt: "#6e9c58", lampKind: "lamp", lampColor: "#ffd98a", lanternBody: "#d63a2e", lanternGlow: "#ff5a4e", buildingKind: "building", accent: "#ffd76a", walls: ["#e8a2a2", "#f2d38a", "#a8d8b8", "#9fc8e8", "#d8b8e8", "#f2b880"], roofs: ["#c65a2e", "#d96f32", "#b84e28", "#e07f3a", "#c65a2e", "#d96f32"], glass: "#7ab8d8", flower: "#c22e3a", bed: "#3e5e34", flowerCols: ["#ff8ab0", "#ffd76a", "#c8a8ff", "#ffffff"], river: ["#2a9ab8", "#1b7a9c", "#124e7e"], bank: "#c9b18a", bankAlt: "#bfa87e", sparkle: "#cdf2ff", bridgeWood: "#8a6a44", bridgeWoodAlt: "#6e5238", bridgeStone: "#b3a58e", bridgeStoneAlt: "#8a7a62" },
  "6-10": { name: "秋楓荒原・深紅磚城", bg: "#2a1c14", plaza: ["#d8b888", "#c8a878"], shop: "#a87a4e", shopAlt: "#9a6e44", base: "#b08a54", baseAlt: "#a37e4c", road: "#c8a878", roadAlt: "#ba9a6a", training: "#9a8a4e", trainingAlt: "#8c7e46", lampKind: "lantern", lampColor: "#ffb45e", lanternBody: "#c65a2e", lanternGlow: "#ff9a4e", buildingKind: "building", accent: "#ff9a4e", walls: ["#a8483a", "#b85540", "#9c4034", "#c06048", "#a84c3c", "#b04a38"], roofs: ["#8a3a1e", "#9a4526", "#7c341c", "#a04a28", "#8a3a1e", "#9a4526"], glass: "#f2c98a", flower: "#e87a32", bed: "#7a5a34", flowerCols: ["#e85a2e", "#f2a03a", "#c63a2e", "#ffd76a"], river: ["#5e8a8c", "#4a7478", "#33565e"], bank: "#b89a72", bankAlt: "#a88a64", sparkle: "#ffe0b8", bridgeWood: "#7a5a3a", bridgeWoodAlt: "#5e4632", bridgeStone: "#a89880", bridgeStoneAlt: "#7a6a54" },
  "11-15": { name: "幽暗沼澤・灰綠石城", bg: "#101e1a", plaza: ["#6e7e6a", "#5f7060"], shop: "#4e5e52", shopAlt: "#44544a", base: "#54624e", baseAlt: "#4a5846", road: "#7a8a72", roadAlt: "#6c7c66", training: "#4a5e4a", trainingAlt: "#425442", lampKind: "lantern", lampColor: "#ffd76a", lanternBody: "#f2b84e", lanternGlow: "#ffd76a", buildingKind: "building", accent: "#6effc8", walls: ["#7a8a7c", "#6c7e70", "#84948a", "#74846e", "#7e8c80", "#6a7a72"], roofs: ["#3e4e3e", "#46584a", "#38463c", "#4e5e4c", "#3e4e3e", "#46584a"], glass: "#ffe9a8", flower: "#6effc8", bed: "#2e4234", flowerCols: ["#6effc8", "#a8ffd8", "#ffd76a", "#8ae8b8"], river: ["#1e6e5a", "#175a4a", "#0e4034"], bank: "#5e6e5a", bankAlt: "#52624e", sparkle: "#a8ffd8", bridgeWood: "#5e5244", bridgeWoodAlt: "#4a4238", bridgeStone: "#7a8a7c", bridgeStoneAlt: "#5a6a5e" },
  "16-20": { name: "霜雪高地・白石要塞", bg: "#1c2c42", plaza: ["#e8f0f8", "#d4e2f0"], shop: "#c8d4e2", shopAlt: "#b8c6d8", base: "#d8e4f0", baseAlt: "#c8d6e8", road: "#eef4fa", roadAlt: "#dfeaf4", training: "#c4d4e4", trainingAlt: "#b4c6da", lampKind: "crystalLamp", lampColor: "#bfe8ff", lanternBody: "#bfe8ff", lanternGlow: "#9fe4ff", buildingKind: "building", accent: "#ffd76a", walls: ["#f0ece2", "#e8e2d4", "#f4f0e8", "#ece6da", "#f0ece2", "#e4ded0"], roofs: ["#8aa4bc", "#7c96b0", "#94aec4", "#849eb6", "#8aa4bc", "#7c96b0"], glass: "#ffd98a", flower: "#9fc8e8", bed: "#dfeaf4", flowerCols: ["#ffffff", "#bfe8ff", "#ffd76a", "#d8ecfa"], river: ["#a8cce4", "#8ab4d4", "#6a96bc"], bank: "#e4eef6", bankAlt: "#d2e2f0", sparkle: "#ffffff", bridgeWood: "#9ab0c4", bridgeWoodAlt: "#7a92aa", bridgeStone: "#eef2f6", bridgeStoneAlt: "#b8c6d4" }
};
function townThemeForFloor(floor) {
  const f = +floor || 1;
  return f <= 5 ? TOWN_THEMES["1-5"] : f <= 10 ? TOWN_THEMES["6-10"] : f <= 15 ? TOWN_THEMES["11-15"] : TOWN_THEMES["16-20"];
}
/* ===== 10-4-5 F1-F20 四大群系重繪 =====
   共用同一套碰撞網格/遮擋半透明/河橋骨架，僅依群系換色與裝飾：
   F1-5 草原與起始溪谷、F6-10 秋楓與荒原峽谷、F11-15 幽暗森林與
   沼澤遺跡、F16-20 霜雪高地與白石要塞。樓層名/地標/天氣/冰面滑行
   等既有機制保留，地面/迷宮/障礙物/入口外框依群系重繪。 */
var BIOME_1045 = [
  { key: "grass", name: "草原與起始溪谷", fieldBg: "#10261a", tile: ["#2f7a42", "#2a6e3c"], wall: "#5a6a72", dungeon: ["#4a5a60", "#3e4e54"], accent: "#7bc47f", wash: "rgba(70,180,90,.08)", river: ["#2a9ab8", "#1b7a9c", "#124e7e"], start: ["#9aa4b8", "#8b95ab"], outpost: ["#6e7a72", "#5f6a62"], grass: "#4caf6e", flowerCols: ["#ff8ab0", "#ffd76a", "#c8a8ff", "#ffffff"],
    rock: ["#5d6472", "#6b7280", "#7a8194"], rockMoss: "rgba(90,160,90,.8)", trunk: "#4a3428", canopy: ["#2e6e3e", "#3d8a4e", "#57a85e", "#7bc47f"], ruin: ["#6e6284", "#574e6e", "#7d7296"], ruinGlow: "#8a6eff", cart: ["#6e5238", "#8a6a44", "rgba(216,200,168,.9)"], campStone: "#7a7a86",
    ent: { stone: "#4c4c60", stoneDark: "#3c3c4c", glow: "#a86eff", glow2: "#00E5FF", crystal: "#e2ccff", flame: "#c77dff" } },
  { key: "autumn", name: "秋楓與荒原峽谷", fieldBg: "#2a1a10", tile: ["#a8763a", "#96682f"], wall: "#7a4a34", dungeon: ["#5e4838", "#503c2e"], accent: "#ff9a4e", wash: "rgba(255,140,50,.10)", river: ["#5e8a8c", "#4a7478", "#33565e"], start: ["#b89a72", "#a88a64"], outpost: ["#8a6a52", "#75573f"], grass: "#c8a04e", flowerCols: ["#e85a2e", "#f2a03a", "#c63a2e", "#ffd76a"],
    rock: ["#8a4a34", "#9c5a3c", "#b06a44"], rockMoss: "rgba(216,140,60,.85)", trunk: "#4a2e20", canopy: ["#c65a2e", "#d97a32", "#e89a3a", "#b84a2e"], ruin: ["#8a6a52", "#75573f", "#9c7c60"], ruinGlow: "#ffb45e", cart: ["#5e4632", "#7a5a3a", "rgba(216,184,152,.9)"], campStone: "#8a7a6a",
    ent: { stone: "#5e4a3a", stoneDark: "#4a382c", glow: "#ff8a3a", glow2: "#ffd76a", crystal: "#ffe0b8", flame: "#ff9a4e" } },
  { key: "swamp", name: "幽暗森林與沼澤遺跡", fieldBg: "#0c1a16", tile: ["#2e4a3a", "#263f32"], wall: "#3a5a4a", dungeon: ["#3a5c50", "#2f4e44"], accent: "#6effc8", wash: "rgba(40,200,160,.09)", river: ["#1e6e5a", "#175a4a", "#0e4034"], start: ["#6e7e72", "#5f7064"], outpost: ["#4e5e54", "#3f4e44"], grass: "#3a7a58", flowerCols: ["#6effc8", "#a8ffd8", "#ffd76a", "#8ae8b8"],
    rock: ["#4a5a52", "#55665c", "#62746a"], rockMoss: "rgba(110,255,200,.75)", trunk: "#2e3a30", canopy: ["#1e3a2e", "#26503c", "#2e6248", "#3a7a58"], ruin: ["#4e5e54", "#3f4e44", "#5e7062"], ruinGlow: "#6effc8", cart: ["#4e5240", "#5e6650", "rgba(138,154,124,.9)"], campStone: "#5a6a62",
    ent: { stone: "#3c4c44", stoneDark: "#2e3c34", glow: "#2ee6a8", glow2: "#ffd76a", crystal: "#d8ffe9", flame: "#6effc8" } },
  { key: "snow", name: "霜雪高地與白石要塞", fieldBg: "#16283e", tile: ["#dcecf8", "#c4dcee"], wall: "#8ab0cc", dungeon: ["#465e76", "#3a5066"], accent: "#bfe8ff", wash: "rgba(180,220,255,.10)", river: ["#a8cce4", "#8ab4d4", "#6a96bc"], start: ["#c8d6e8", "#b4c6da"], outpost: ["#d8dde4", "#c2c9d4"], grass: "#a8cce8", flowerCols: ["#ffffff", "#bfe8ff", "#ffd76a", "#d8ecfa"],
    rock: ["#a8c4dc", "#bcd4e8", "#d4e6f4"], rockMoss: "rgba(255,255,255,.9)", trunk: "#3a3a44", canopy: ["#2e4e5a", "#38606e", "#427282", "#5a8a9a"], ruin: ["#d8dde4", "#c2c9d4", "#e8ecf2"], ruinGlow: "#9fe4ff", cart: ["#6a7a8a", "#8496aa", "rgba(238,244,250,.95)"], campStone: "#b8c6d4",
    ent: { stone: "#7a92aa", stoneDark: "#5e768e", glow: "#9fe4ff", glow2: "#ffd76a", crystal: "#ffffff", flame: "#bfe8ff" } }
];
function biomeGroup1045(floor) { const f = +floor || 1; return f <= 5 ? 0 : f <= 10 ? 1 : f <= 15 ? 2 : 3; }
function biomeForFloor1045(floor) { return BIOME_1045[biomeGroup1045(floor)]; }
function shade1045(hex, amt) {
  const n = parseInt(String(hex).slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, v + amt));
  return "#" + [c(n >> 16 & 255), c(n >> 8 & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
function rgba1045(hex, a) {
  const n = parseInt(String(hex).slice(1), 16);
  return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
}
/* ===== 10-4-1 庫倫諾夫河橋城鎮：蜿蜒河道（不可穿越）＋雙橋串聯兩岸 =====
   河道中心線 y = 9.7 + sin((x-2)/24*2PI - 0.4)，半寬 0.95；北岸為商店街
   （道具/武具/鍛造 NPC 與攤位），南岸為廣場/傳送門/出生點。主石橋 x=15.8、
   西木橋 x=5.8 橋面可通行，其餘河面 walkable/isWall 一律阻擋。 */
var TOWN_RIVER_1041 = { halfWidth: 0.95, bridges: [{ x: 15.8, half: 1.05, kind: "stone", label: "庫倫諾夫主石橋" }, { x: 5.8, half: 0.8, kind: "wood", label: "西木橋" }, { x: 23.8, half: 0.8, kind: "wood", label: "東木橋" }] /* 10-4-2：新增東木橋串聯鍛造北岸與南岸，三橋動線 */ };
/* ===== 10-6-6 初始城鎮地圖放大兩倍（專案定案指令）=====
   判讀：F1 金山街世界尺寸長寬各 x2（28x28 -> 56x56，面積 4 倍），不是畫面 zoom。
   放射主城/河道三橋/環形水道五橋/大道/街區/NPC 商店/出生/傳送門/出城口/碰撞/小地圖
   座標與半徑同步 x2（建築繪製與碰撞半徑依元件放大 1.35~1.7 倍填補街區，角色/NPC 本體
   與移動速度/數值不改，走完主城時間變長為地圖變大的自然結果）。其他樓層城鎮維持 28x28。 */
var TOWN_SCALE_1066 = 2;
function townScale1066(floor) { return (+floor === 1) ? TOWN_SCALE_1066 : 1; }
function townConfig1066(floor) {
  const T = SCENE_CONFIG.town, k = townScale1066(floor);
  if (k === 1) return T;
  const pt = (p) => ({ ...p, x: p.x * k, y: p.y * k });
  return { ...T, map: { w: T.map.w * k, h: T.map.h * k }, spawn: pt(T.spawn), portal: pt(T.portal), exit: pt(T.exit),
    storySpots: { questBlack: pt(T.storySpots.questBlack), story: pt(T.storySpots.story) },
    plaza: { ...T.plaza, cx: T.plaza.cx * k, cy: T.plaza.cy * k, r: T.plaza.r * k },
    shopStreet: { ...T.shopStreet, maxY: T.shopStreet.maxY * k },
    training: { ...T.training, maxX: T.training.maxX * k, minY: T.training.minY * k },
    stalls: T.stalls.map(pt), buildings: T.buildings.map(pt), furnace: pt(T.furnace),
    dummies: T.dummies.map(pt), lamps: T.lamps.map(pt), flowerbeds: T.flowerbeds.map(pt) };
}
function townRiverBridges1066(floor) { const k = townScale1066(floor); return TOWN_RIVER_1041.bridges.map((b) => ({ ...b, x: b.x * k, half: b.half * k })); }
function townRiverCenterY1041(x, floor) { const k = townScale1066(floor); return k * (9.7 + Math.sin((x / k - 2) / 24 * Math.PI * 2 - 0.4)); }
function townBridgeAt1041(x, y, floor) {
  const k = townScale1066(floor), c = townRiverCenterY1041(x, floor);
  return townRiverBridges1066(floor).find((b) => Math.abs(x - b.x) <= b.half && Math.abs(y - c) <= 2.35 * k) || null;
}
function townRiverAt1041(x, y, floor) { const k = townScale1066(floor); return Math.abs(y - townRiverCenterY1041(x, floor)) < TOWN_RIVER_1041.halfWidth * k && !townBridgeAt1041(x, y, floor); }
/* ===== 10-6-5 金山街放射圓形主城＋野外非正方形有機地形（專案定案規格）=====
   主城（僅第1層 TOWN）：以中央傳送門廣場 (16,17.5) 為圓心，環形水道半徑5.2
   （半寬0.55，不可涉水），僅五座橋（北往主石橋/南往出城/東北往夜月薰/
   西北往白鳥奏/西南往訓練場）可跨；放射大道由廣場連各橋與功能點。
   野外（FIELD，F4水都維持既有橋面水域不疊加）：有機邊界（四邊波浪內縮＋
   東北/西南山角）＋蜿蜒河道（中心線 x=21+5.5sin，半寬0.85）僅三座石橋
   （y=8.5/21/33.5）可過；出生點(2,2)與迷宮入口前庭不受邊界阻擋。 */
var RADIAL_TOWN_1065 = { cx: 32, cy: 35, ringR: 11.2, ringHalf: 1.1, bridgeHalfAng: 0.19,
  bridgeAng: [-Math.PI / 2, Math.PI / 2, -0.52, Math.PI + 0.39, Math.PI - 0.42],
  roads: [[32, 35, 31.6, 19.4], [32, 35, 32, 53], [32, 35, 45, 27.6], [32, 35, 10, 26], [32, 35, 12, 44], [32, 35, 40, 33]] }; /* 10-6-6：圓心/環徑/半寬/大道端點全 x2（橋角寬不變、弧長隨半徑 x2） */
function townRingBridgeAt1065(x, y) {
  const dx = x - RADIAL_TOWN_1065.cx, dy = y - RADIAL_TOWN_1065.cy;
  if (Math.abs(Math.hypot(dx, dy) - RADIAL_TOWN_1065.ringR) > 3.0) return false; /* 10-6-6 x2 */
  const a = Math.atan2(dy, dx);
  return RADIAL_TOWN_1065.bridgeAng.some((b) => { let d = Math.abs(a - b) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d; return d <= RADIAL_TOWN_1065.bridgeHalfAng; });
}
function townRingCanalAt1065(x, y) {
  const d = Math.hypot(x - RADIAL_TOWN_1065.cx, y - RADIAL_TOWN_1065.cy);
  return Math.abs(d - RADIAL_TOWN_1065.ringR) < RADIAL_TOWN_1065.ringHalf && !townRingBridgeAt1065(x, y);
}
function _segDist1065(x, y, x1, y1, x2, y2) {
  const vx = x2 - x1, vy = y2 - y1, t = Math.max(0, Math.min(1, ((x - x1) * vx + (y - y1) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - (x1 + vx * t), y - (y1 + vy * t));
}
function townRadialRoadAt1065(x, y) { return RADIAL_TOWN_1065.roads.some((r) => _segDist1065(x, y, r[0], r[1], r[2], r[3]) < 1.7); } /* 10-6-6 路寬 x2 */
var FIELD_SHAPE_1065 = { riverBridgesY: [8.5, 21, 33.5], riverHalf: 0.85, bridgeHalf: 1.05 };
function fieldRiverCenterX1065(y) { return 21 + 5.5 * Math.sin((y - 3) / 36 * Math.PI * 2 * 1.15 + 0.4); }
function fieldRiverBridgeAt1065(x, y) { return Math.abs(x - fieldRiverCenterX1065(y)) <= 2.4 && FIELD_SHAPE_1065.riverBridgesY.some((by) => Math.abs(y - by) <= FIELD_SHAPE_1065.bridgeHalf); }
function fieldRiverAt1065(floor, x, y) { return floor !== 4 && Math.abs(x - fieldRiverCenterX1065(y)) < FIELD_SHAPE_1065.riverHalf && !fieldRiverBridgeAt1065(x, y); }
function fieldShapeBlocked1065(floor, x, y) {
  if (floor === 4) return false; /* F4 水都橋面網格維持既有，不疊加有機邊界 */
  if (Math.hypot(x - 2, y - 2) <= 2.8) return false; /* 出生台 */
  const left = 0.7 + 1.7 * Math.pow(Math.max(0, Math.sin(y * 0.42 + 1.3)), 2);
  const right = 41.3 - 1.7 * Math.pow(Math.max(0, Math.sin(y * 0.37 + 4.0)), 2);
  const top = 0.7 + 1.7 * Math.pow(Math.max(0, Math.sin(x * 0.40 + 2.6)), 2);
  const bottom = 41.3 - 1.7 * Math.pow(Math.max(0, Math.sin(x * 0.34 + 0.7)), 2);
  if (x < left || x > right || y < top || y > bottom) return true;
  if (x - y > 27 && x > 31) return true; /* 東北山角 */
  if (y - x > 27 && y > 31) return true; /* 西南山角 */
  return false;
}
function fieldPathAt1065(x, y) { return Math.abs(y - (x + 2.5 * Math.sin(x * 0.30))) < 0.9; }

function townSolidRadius1041(kind) {
  return { stall: 1.05, workshop: 1.05, building: 1.1, lakeHouse: 1.1, krumlovHouse: 1.1, caravanHouse379: 1.1, castleKeep1047: 1.15, castleTower1047: 1.0, harborDock1047: 0.7, cliffFace1047: 0.9, furnace: 0.8, lamp: 0.34, lantern: 0.34, crystalLamp: 0.34, goldPillar: 0.5, sakuraTree: 0.55, iceCrystal: 0.5, glowShroom: 0.45, cathedral1065: 1.55, clockTower1065: 0.8, colonnade1065: 0.32, cart1065: 0.58, barrel1065: 0.36, crate1065: 0.42, bench1065: 0.4, wallTower1065: 0.85, signpost1065: 0.3, fence1065: 0.34, cliff1065: 1.0, pine1065: 0.45 }[kind] || 0;
}
var FLOOR_THEMES = { "1": { name: "翡翠原野", fieldBgColor: "#12261c", tileMainColor: "#2e6e3e", tileSubColor: "#2a6339", wallColor: "#5a6a8a", dungeonMainColor: "#33333f", dungeonSubColor: "#2c2c38", weatherEffect: "none", weatherLabel: "無", landmark: "grassland", accent: "#7bc47f" }, "2": { name: "西部峽谷", fieldBgColor: "#2a1e14", tileMainColor: "#8a6a44", tileSubColor: "#7a5c38", wallColor: "#6e5238", dungeonMainColor: "#3a322a", dungeonSubColor: "#322a24", weatherEffect: "none", weatherLabel: "無", landmark: "canyon", accent: "#d8a86a" }, "3": { name: "精靈古林", fieldBgColor: "#10241e", tileMainColor: "#24503e", tileSubColor: "#1e4434", wallColor: "#2e5a44", dungeonMainColor: "#26332c", dungeonSubColor: "#202b25", weatherEffect: "none", weatherLabel: "無", landmark: "forest", accent: "#5ac8a0" }, "4": { name: "水鏡之都", fieldBgColor: "#0a1e3a", tileMainColor: "#14467e", tileSubColor: "#0f3a6e", wallColor: "#2a5a8a", dungeonMainColor: "#16383e", dungeonSubColor: "#122e34", weatherEffect: "none", weatherLabel: "無", landmark: "gondola", accent: "#4dc3ff", bridgeColor: "#b8bcc6", bridgeAlt: "#a4a8b4" }, "5": { name: "星落廢都", fieldBgColor: "#1c1626", tileMainColor: "#4a4258", tileSubColor: "#3e3850", wallColor: "#5a506e", dungeonMainColor: "#1e1c26", dungeonSubColor: "#17151f", weatherEffect: "none", weatherLabel: "無", landmark: "flagAltar", accent: "#5a8aff" }, "6": { name: "機巧城", fieldBgColor: "#241a10", tileMainColor: "#6e5a34", tileSubColor: "#4a4238", wallColor: "#8a6a34", dungeonMainColor: "#5e4e2e", dungeonSubColor: "#3e3830", weatherEffect: "none", weatherLabel: "無", landmark: "gear", accent: "#ffd76a" }, "7": { name: "鬥技之層", fieldBgColor: "#2e2010", tileMainColor: "#c8a05e", tileSubColor: "#b8904e", wallColor: "#7a4a34", dungeonMainColor: "#4e2c22", dungeonSubColor: "#40241c", weatherEffect: "sand", weatherLabel: "沙塵", landmark: "weaponRack", accent: "#e85a3a", maxParticles: 70 }, "8": { name: "霜雪之層", fieldBgColor: "#16283e", tileMainColor: "#dcecf8", tileSubColor: "#a8cce8", wallColor: "#7ab0d8", dungeonMainColor: "#1e3a56", dungeonSubColor: "#182e46", weatherEffect: "snow", weatherLabel: "飄雪", landmark: "iceCrystal", accent: "#bfe8ff", maxParticles: 90, iceSlide: true }, "9": { name: "蒼翠之層聖壇", fieldBgColor: "#0e2418", tileMainColor: "#1e5a3e", tileSubColor: "#184c34", wallColor: "#3a2a56", dungeonMainColor: "#2a1e3e", dungeonSubColor: "#221834", weatherEffect: "none", weatherLabel: "無", landmark: "twinSwords", accent: "#ffd76a" }, "10": { name: "櫻吹之層", fieldBgColor: "#2a1620", tileMainColor: "#8a7a6a", tileSubColor: "#7a6a5c", wallColor: "#6e4a34", dungeonMainColor: "#5e4632", dungeonSubColor: "#4e3a2a", weatherEffect: "sakura", weatherLabel: "櫻花雨", landmark: "torii", accent: "#ffb8d8", maxParticles: 80, carpetColor: "#7a2434" } };
Object.assign(FLOOR_THEMES, FLOOR_THEMES_F11_20);
/* 10-4-5：F1-F20 地面/背景/牆/迷宮色依四大群系重繪，群內以樓層序微調明暗 */
for (let _f1045 = 1; _f1045 <= 20; _f1045++) {
  const _th1045 = FLOOR_THEMES[_f1045], _bp1045 = biomeForFloor1045(_f1045), _v1045 = ((_f1045 - 1) % 5 - 2) * 4;
  if (!_th1045) continue;
  _th1045.fieldBgColor = _bp1045.fieldBg;
  _th1045.tileMainColor = shade1045(_bp1045.tile[0], _v1045);
  _th1045.tileSubColor = shade1045(_bp1045.tile[1], _v1045);
  _th1045.wallColor = _bp1045.wall;
  _th1045.dungeonMainColor = _bp1045.dungeon[0];
  _th1045.dungeonSubColor = _bp1045.dungeon[1];
  _th1045.accent = _bp1045.accent;
  _th1045.biome1045 = _bp1045.key;
}
var STORY_SCRIPTS = [
  { id: "STORY_MAIN_BEATER", cat: "main", title: "先鋒之名", speaker: "PARTNER_BLACK_BLADE", trigger: { targetType: "npc", targetId: "questBlack", floorId: 1, floorMode: "exact", scene: "TOWN", requireBoss: 1 }, lines: ["波琳：「第一層領主倒下後，『先鋒之名』就黏上我了，孤高的代價也一起。」", "隊長：「被誤解也要背著走嗎？」", "波琳：「比起讓緋紅誓約互相猜忌，這樣比較好。」"], choice: { prompt: "如何回應？", options: [{ label: "「我陪你背。」", setFlag: "beater_ally", reply: ["波琳：「……謝了。別死在我前面。」"] }, { label: "「真相總會被看見。」", setFlag: "beater_truth", reply: ["波琳：「但願如此。在那之前，先活下去。」"] }] }, setFlags: ["main_beater"] },
  { id: "STORY_MAIN_MOONLIT", cat: "main", title: "記憶守護者的影子", speaker: "squad", trigger: { targetType: "npc", targetId: "squad", floorId: 3, floorMode: "min", scene: "TOWN", requireBoss: 2, requireFlags: ["main_beater"] }, lines: ["白鳥奏：「聽說有支小公會在陷阱房全滅，只剩一人活著。」", "隊長：「活下來的人，會一直責怪自己吧。」", "白鳥奏：「所以緋紅誓約才更不能輕忽任何一間房。」"], choice: null, setFlags: ["main_moonlit"] },
  { id: "STORY_MAIN_PARTNER_TAMER", cat: "main", title: "艾波與小龍", note375: "F8交接定位：緹娜觸發救援（f8_tina_rescue_triggered），救回轉交艾波（f8_apple_dudu_bound）；F14不重演嘟嘟瀕死", speaker: "PARTNER_TAMER", trigger: { targetType: "npc", targetId: "questPartnerTamer", floorId: 8, floorMode: "exact", scene: null }, lines: ["艾波：「小龍受了傷，我不敢一個人穿過雪原。」", "隊長：「跟緊我，我們一起回城鎮。」", "艾波：「謝謝你……我會努力不拖後腿的！」"], choice: { prompt: "如何安撫她？", options: [{ label: "遞上回復藥水", setFlag: "partner_tamer_potion", reply: ["艾波：「先給小龍喝……它睜開眼睛了！」"] }, { label: "「你已經很勇敢了。」", setFlag: "partner_tamer_brave", reply: ["艾波：「嗯！我、我會加油的！」"] }] }, setFlags: ["main_partner_tamer"] },
  { id: "STORY_MAIN_SAFEZONE", cat: "main", title: "城鎮事件", speaker: "npc_info", trigger: { targetType: "npc", targetId: "npc_info", floorId: 5, floorMode: "min", scene: "TOWN", requireBoss: 4, requireFlags: ["main_moonlit"] }, lines: ["夜月薰：「城鎮本該是絕對安全區，卻有人在鎮上倒下。」", "隊長：「是試煉規則被鑽了漏洞？」", "夜月薰：「八成。情報費先欠著，查清楚再說。」"], choice: null, setFlags: ["main_safezone"] },
  { id: "STORY_MAIN_PARTNER_SMITH", cat: "main", title: "鍛造師艾莉兒", speaker: "forge", trigger: { targetType: "npc", targetId: "forge", floorId: 6, floorMode: "min", scene: "TOWN", requireFlags: ["main_safezone"] }, lines: ["鐵原凪：「好劍不是敲出來的，是託付出來的。」", "隊長：「聽說有位鍛造師為了稀有金屬去了龍巢。」", "鐵原凪：「艾莉兒那丫頭……手藝和膽子一樣大。」"], choice: { prompt: "委託什麼？", options: [{ label: "保養武器", setFlag: "partner_smith_maintain", reply: ["鐵原凪：「交給我，敲完跟新的一樣。」"] }, { label: "打聽稀有金屬", setFlag: "partner_smith_metal", reply: ["鐵原凪：「上層礦脈有貨，命比礦貴，記住。」"] }] }, setFlags: ["main_partner_smith"] },
  { id: "STORY_MAIN_DUAL", cat: "main", title: "黑刀流曝光", speaker: "squad", trigger: { targetType: "npc", targetId: "squad", floorId: 10, floorMode: "min", scene: "TOWN", requireBoss: 8, requireFlags: ["main_partner_smith"] }, lines: ["白鳥奏：「領主戰有人同時揮動兩把劍，全場都看呆了。」", "隊長：「雙刃共鳴……終於藏不住了。」", "白鳥奏：「緋紅誓約的希望，又多了一分。」"], choice: null, setFlags: ["main_dual"] },
  { id: "STORY_MAIN_PARTNER_GUIDE", cat: "main", title: "星璃的笑容", speaker: "squad", trigger: { targetType: "npc", targetId: "squad", floorId: 11, floorMode: "min", scene: "TOWN", requireBoss: 10, requireFlags: ["main_dual"] }, lines: ["白鳥奏：「下層森林裡，有個失去記憶的小女孩被玩家收留。」", "隊長：「在這種世界，還能守護孩子的笑容嗎？」", "白鳥奏：「能。所以我們更要把這座城冒險完。」"], choice: { prompt: "留下什麼？", options: [{ label: "留一顆糖果", setFlag: "npc_guide_candy", reply: ["白鳥奏：「我會轉交。孩子一定會笑的。」"] }, { label: "留一句話：「等我們回來。」", setFlag: "npc_guide_promise", reply: ["白鳥奏：「約定，我記下了。」"] }] }, setFlags: ["main_npc_guide"] },
  { id: "STORY_MAIN_HEATHCLIFF", cat: "main", title: "黑咲玲奈・黑塔化身的真面目", speaker: "squad" /* 3-6-7 觸發NPC與台詞皆白鳥奏,原speaker星璃串角 */, trigger: { targetType: "npc", targetId: "squad", floorId: 17, floorMode: "min", scene: "TOWN", requireBoss: 16, requireFlags: ["main_npc_guide"] }, lines: ["白鳥奏：「F17試煉之後，星璃說想跟你們一起走。」", "隊長：「系統保護……難道她就是黑咲玲奈本人？」", "白鳥奏：「決戰那天，答案會自己站出來。」"], choice: null, setFlags: ["main_heathcliff"] },
  { id: "STORY_RESIDENT_NPC_INFO", cat: "resident", title: "情報販子夜月薰", speaker: "npc_info", trigger: { targetType: "npc", targetId: "npc_info", floorId: 2, floorMode: "min", scene: "TOWN", notProxy: true }, lines: ["夜月薰：「情報就是命，先鋒者。想知道什麼，先付 金幣。」", "隊長：「領主弱點，開個價。」", "夜月薰：「爽快。委託做完，情報免費送你。」"], choice: null, setFlags: ["resident_npc_info"] },
  { id: "STORY_RESIDENT_DARKELF", cat: "resident", title: "艾利", speaker: "PARTNER_03", trigger: { targetType: "npc", targetId: "storyElf", floorId: 4, floorMode: "exact", scene: "TOWN" }, lines: ["艾利：「你的劍，沒有迷惘。」", "隊長：「害怕也沒關係，我們一起走。」", "艾利：「那麼，請不要丟下我。」"], choice: null, setFlags: ["resident_darkelf"] },
  { id: "STORY_RESIDENT_TAMER", cat: "resident", title: "馴獸使的約定", speaker: "PARTNER_TAMER", trigger: { targetType: "npc", targetId: "questPartnerTamer", floorId: 8, floorMode: "exact", scene: "TOWN", requireFlags: ["main_partner_tamer"] }, lines: ["艾波：「小龍說，它喜歡你身上的味道。」", "隊長：「那我們就是夥伴了。」", "艾波：「嗯！討伐領主後，正式組隊！」"], choice: null, setFlags: ["resident_tamer"] },
  { id: "STORY_RESIDENT_PARTNER_GUIDE", cat: "resident", title: "星璃的守護", speaker: "PARTNER_GUIDE", trigger: { targetType: "npc", targetId: "questPaladin", floorId: 17, floorMode: "exact", scene: "TOWN" }, lines: ["星璃：「守護重要的人，就是我的力量。」", "隊長：「把背後交給你了。」", "星璃：「放心前進，我會一直陪著你。」"], choice: null, setFlags: ["resident_partner_guide"] },
  { id: "STORY_PARTNER_BLACK", cat: "partner", title: "波琳・夜話", speaker: "PARTNER_BLACK_BLADE", trigger: { targetType: "npc", targetId: "bond_PARTNER_BLACK_BLADE", floorId: 5, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_BLACK_BLADE" }, lines: ["波琳：「睡不著的時候，我就擦劍。」", "隊長：「明天還要冒險，早點休息。」", "波琳：「嗯。有你在，比較安心。」"], choice: null, setFlags: ["partner_black"] },
  { id: "STORY_PARTNER_RAPIER", cat: "partner", title: "艾比・清晨", speaker: "PARTNER_RAPIER", trigger: { targetType: "npc", targetId: "bond_PARTNER_RAPIER", floorId: 3, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_RAPIER" }, lines: ["艾比：「清晨的訓練，不許遲到。」", "隊長：「你的速度，我追得上嗎？」", "艾比：「追不上，就跟緊一點。」"], choice: null, setFlags: ["partner_rapier"] },
  { id: "STORY_PARTNER_DARKELF", cat: "partner", title: "艾利・月下", speaker: "PARTNER_03", trigger: { targetType: "npc", targetId: "bond_PARTNER_03", floorId: 4, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_03" }, lines: ["艾利：「月光下的運河，好像沒那麼可怕了。」", "隊長：「戰爭結束後，帶我看看。」", "艾利：「約好了，人類。」"], choice: null, setFlags: ["partner_darkelf"] },
  { id: "STORY_PARTNER_PARTNER_MERCHANT", cat: "partner", title: "商隊鐵壁・豪爽女商人的帳本", speaker: "PARTNER_MERCHANT_AXE", trigger: { targetType: "npc", targetId: "bond_PARTNER_MERCHANT_AXE", floorId: 6, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_MERCHANT_AXE" }, lines: ["緹娜：「帳本上欠的，都是人情。」", "隊長：「你的店，救過不少新手。」", "緹娜：「哈哈，賺錢其次，活著優先。」"], choice: null, setFlags: ["partner_partner_merchant"] },
  { id: "STORY_PARTNER_PARTNER_SAMURAI", cat: "partner", title: "薇琪・公會的旗", speaker: "PARTNER_KATANA", trigger: { targetType: "npc", targetId: "bond_PARTNER_KATANA", floorId: 7, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_KATANA" }, lines: ["薇琪：「我的公會，一個都不能少。」", "隊長：「你這個會長，當得很稱職。」", "薇琪：「那當然！走，喝一杯去！」"], choice: null, setFlags: ["partner_partner_samurai"] },
  { id: "STORY_PARTNER_PARTNER_TAMER", cat: "partner", title: "艾波・小龍的午睡", speaker: "PARTNER_TAMER", trigger: { targetType: "npc", targetId: "bond_PARTNER_TAMER", floorId: 8, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_TAMER" }, lines: ["艾波：「噓，小龍睡著了。」", "隊長：「雪原的風，今天很溫柔。」", "艾波：「因為有大家在呀。」"], choice: null, setFlags: ["partner_partner_tamer"] },
  { id: "STORY_PARTNER_PARTNER_GUIDE", cat: "partner", title: "星璃・約定", speaker: "PARTNER_GUIDE", trigger: { targetType: "npc", targetId: "bond_PARTNER_GUIDE", floorId: 17, floorMode: "exact", scene: "TOWN", requirePartner: "PARTNER_GUIDE" }, lines: ["星璃：「約定，要說給重要的人聽。」", "隊長：「是說給並肩的人聽的。」", "星璃：「嗯，約好了喔。」"], choice: null, setFlags: ["partner_guide_bond"] },
  { id: "STORY_SIDE_FISHER", cat: "side", title: "釣魚王的傳說", speaker: "sideFisher" /* 3-6-7 原squad串角 */, trigger: { targetType: "npc", targetId: "sideFisher", floorId: 11, floorMode: "exact", scene: "TOWN" }, lines: ["潮見澪：「湖裡那條魚，我守了三年。」", "隊長：「需要幫手嗎？」", "潮見澪：「釣竿給你，耐心自己帶。」"], choice: null, setFlags: ["side_fisher"] },
  { id: "STORY_SIDE_HERBALIST", cat: "side", title: "靈魂之花", speaker: "sideHerbalist" /* 3-6-7 原squad串角 */, trigger: { targetType: "npc", targetId: "sideHerbalist", floorId: 14, floorMode: "exact", scene: "TOWN" }, lines: ["採藥人：「靈魂之花，只開在思念最深的地方。」", "隊長：「我去找找看。」", "採藥人：「小心彼岸花林，孩子。」"], choice: null, setFlags: ["side_herbalist"] },
  { id: "STORY_SIDE_SHOPKEEPER", cat: "side", title: "千尋屋小春的補給哲學", speaker: "shopItem", trigger: { targetType: "npc", targetId: "shopItem", floorId: 1, floorMode: "min", scene: "TOWN", requireBoss: 1 }, lines: ["千尋屋小春：「藥水提前喝、水晶隨身帶，老話了。」", "隊長：「第一層領主倒下了，你的補給功不可沒。」", "千尋屋小春：「少來，活著回來買東西就是報答。」"], choice: { prompt: "買點什麼？", options: [{ label: "補滿藥水", setFlag: "shopkeeper_potions", reply: ["千尋屋小春：「好，給你挑最新鮮的。」"] }, { label: "聊聊上層行情", setFlag: "shopkeeper_market", reply: ["千尋屋小春：「上層物價漲，金幣省著點花。」"] }] }, setFlags: ["side_shopkeeper"] }
];
/* 3-7-4 分類收斂：展示分組（npc/side→支線、resident/partner→夥伴）＋重複前綴 ID alias（舊存檔旗標不改名）＋選項微後果預留 */
var STORY_ID_ALIAS_374 = { STORY_PARTNER_PARTNER_GUIDE: "STORY_PARTNER_GUIDE", STORY_PARTNER_PARTNER_MERCHANT: "STORY_PARTNER_MERCHANT", STORY_PARTNER_PARTNER_SAMURAI: "STORY_PARTNER_SAMURAI", STORY_PARTNER_PARTNER_TAMER: "STORY_PARTNER_TAMER", partner_partner_guide: "partner_guide", partner_partner_merchant: "partner_merchant", partner_partner_samurai: "partner_samurai", partner_partner_tamer: "partner_tamer", starburst16: "starburst16（內部相容 key，成就／奧義共用，保留）" };
for (const _ss374 of STORY_SCRIPTS) {
  _ss374.displayGroup374 = (_ss374.cat === "npc" || _ss374.cat === "side") ? "支線" : ((_ss374.cat === "resident" || _ss374.cat === "partner") ? "夥伴" : _ss374.cat);
  if (STORY_ID_ALIAS_374[_ss374.id]) _ss374.alias374 = STORY_ID_ALIAS_374[_ss374.id];
  if (_ss374.choice && _ss374.choice.options) for (const _op374 of _ss374.choice.options) _op374.effect374 = /藥水|補給|保養/.test(_op374.label) ? "補給提示" : (/情報|打聽|行情/.test(_op374.label) ? "路線／折扣提醒" : "閒聊池權重微調");
}
var FLOOR_STORY_THEMES = { 1: "開服先鋒者", 2: "整編", 3: "記憶守護者開組隊", 4: "水都", 5: "城鎮推理", 6: "機巧城", 7: "鬥技場", 8: "凍原", 9: "蒼翠之層", 10: "櫻吹之層", 11: "湖畔星璃", 12: "假情報", 13: "毒氣迷宮", 14: "追憶之層", 15: "水晶龍掉裝", 16: "繁華之層", 17: "緋紅誓約星璃", 18: "異常永久陣亡", 19: "蒼炎魔王・巴爾", 20: "緋紅天守終戰" };
var MEDAL_CONFIG = {};
for (let _f = 1;_f <= 20; _f++) {
  const _rate = Math.round((0.12 + (_f - 1) * (0.08 / 19)) * 100) / 100;
  MEDAL_CONFIG[_f] = { floor: _f, itemId: "MEDAL_F" + _f, name: "第 " + _f + " 層紀念章（" + FLOOR_STORY_THEMES[_f] + "）", rate: _rate, pity: 8, exchangeCol: 2000 * _f };
  ITEM_CONFIG["MEDAL_F" + _f] = { id: "MEDAL_F" + _f, name: MEDAL_CONFIG[_f].name, price: 0, undroppable: true, medalFloor: _f };
}
Object.assign(ITEM_CONFIG, {
  ACC_PARTNER_SMITH_CHARM: { id: "ACC_PARTNER_SMITH_CHARM", name: "艾莉兒的鍛造錘飾", slot: "ACCESSORY", price: 12000, str: 8, hpBonus: 120 },
  ACC_PARTNER_GUIDE_HAIRPIN: { id: "ACC_PARTNER_GUIDE_HAIRPIN", name: "星璃的白色髮飾", slot: "ACCESSORY", price: 30000, str: 6, hpBonus: 300 },
  ACC_PARTNER_03_BADGE: { id: "ACC_PARTNER_03_BADGE", name: "艾利的記憶守護者徽章", slot: "ACCESSORY", price: 8000, str: 5, hpBonus: 150 },
  MAT_BLACKCAT_BELL: { id: "MAT_BLACKCAT_BELL", name: "古林鈴鐺", price: 0, undroppable: true }
});
{
  const _q2 = MAIN_QUESTS.find((q) => q.floor === 2);
  if (_q2 && !_q2.rewardItem)
    _q2.rewardItem = "ACC_PARTNER_SMITH_CHARM";
  const _q11 = MAIN_QUESTS.find((q) => q.floor === 11);
  if (_q11 && !_q11.rewardItem)
    _q11.rewardItem = "ACC_PARTNER_GUIDE_HAIRPIN";
}
var CHARACTER_STORY_LINES = [
  { id: "LINE_NOVICE_F1", charId: "NOVICE", floor: 1, requireBoss: 1, title: "新手的第一課", lines: ["新手隊長：「先鋒者宣言那天，我才知道活下去要靠夥伴。」", "隊長：「第一層的教訓，一輩子都忘不了。」", "新手隊長：「走吧，下一層還有更多人在等我們。」"] },
  { id: "LINE_BLACK_F1", charId: "PARTNER_BLACK_BLADE", floor: 1, requireBoss: 1, title: "先鋒者的背影", lines: ["波琳：「仇恨衝我來就好，你們活下去。」", "隊長：「一個人背太重了。」", "波琳：「……習慣了。但謝謝。」"] },
  { id: "LINE_BLACK_F3", charId: "PARTNER_BLACK_BLADE", floor: 3, requireBoss: 3, title: "孤高餘韻", lines: ["波琳：「記憶守護者的事，我一直沒能放下。艾利的笑容，還在眼前。」", "隊長：「帶著他們的份，一起活下去。」", "波琳：「嗯。組隊吧——這次，我不會再讓任何人倒下。」"] },
  { id: "LINE_BLACK_F15", charId: "PARTNER_BLACK_BLADE", floor: 15, requireBoss: 14, title: "黑刀流的代價", lines: ["波琳：「黑刀流曝光後，所有目光都盯著我。」", "隊長：「力量越大，責任越重。」", "波琳：「暗影之刃與夜幕之刃，會斬開這座城。」"] },
  { id: "LINE_FLASH_F2", charId: "PARTNER_RAPIER", floor: 2, requireTeam: true, title: "迷宮救援與羈絆進階", note374: "前置：F2 救援入隊、F3 羈絆進階（Plan A）", lines: ["艾比：「唉呦，迷宮裡被你救下那天，我就決定跟你組隊 XD~~~~」", "隊長：「F2 入隊、F3 羈絆進階，早就正式編隊了。」", "艾比：「啊昂昂，約好了。換位的時機交給我 @@」"] },
  { id: "LINE_FLASH_F9", charId: "PARTNER_RAPIER", floor: 9, requireBoss: 8, title: "蒼翠之層前的約定", lines: ["艾比：「蒼翠之層的聖壇，聽說很美。」", "隊長：「打完這一層，一起去看。」", "艾比：「不許食言喔。」"] },
  { id: "LINE_FLASH_F17", charId: "PARTNER_RAPIER", floor: 17, requireBoss: 16, title: "緋紅誓約的疾風", lines: ["艾比：「緋紅誓約的副團長星璃，讓我很不安。」", "隊長：「我會盯著她。」", "艾比：「有你在，我就安心。」"] },
  { id: "LINE_HEAVY_F3", charId: "PARTNER_SMITH", floor: 4, requireBoss: 3, title: "鍛造師的鍛錘", note374: "前置：F3 相遇、F4 水都連動；無羈絆三幕，改以工坊委託推進", lines: ["艾莉兒：「已查核：3／3。F3 野外那一戰，你的劍合規。」", "隊長：「你的鍛錘，也救了我一命。」", "艾莉兒：「已查核：18／20。工坊委託交給我推進，背後也交給我。」"] },
  { id: "LINE_DARKELF_F4", charId: "PARTNER_03", floor: 7, requireBoss: 6, title: "艾利的約定", note375: "索引核對：與 LINE_PARTNER_SAMURAI_F4 同為 floor7/requireBoss6（ID 為舊名保留相容）", lines: ["艾利：「水都一別，機巧城又見。」", "隊長：「我們會一起活著回去。」", "艾利：「嗯，我的劍，與你同在。」"] },
  { id: "LINE_PARTNER_MERCHANT_F5", charId: "PARTNER_MERCHANT_AXE", floor: 5, requireBoss: 4, title: "商人的情報網", lines: ["緹娜：「鼻，收到。城鎮事件的情報，我這邊也有線索。」", "隊長：「你的店，真是緋紅誓約的後勤。」", "緹娜：「中層玩家活下去，比賺錢重要。嘟嘟我也會顧。」"] },
  { id: "LINE_PARTNER_MERCHANT_F6", charId: "PARTNER_MERCHANT_AXE", floor: 7, requireBoss: 6, title: "機巧城連動", lines: ["緹娜：「雙頭炎冰魔像倒下，機巧城的商路通了。」", "隊長：「正式入隊吧，緹娜。」", "緹娜：「哈哈，盾牌與帳本，一起帶上。」"] },
  { id: "LINE_PARTNER_MERCHANT_F13", charId: "PARTNER_MERCHANT_AXE", floor: 13, requireBoss: 12, title: "毒氣迷宮前幕", lines: ["緹娜：「毒氣迷宮的防毒物資，我全包了。」", "隊長：「緋紅誓約欠你太多。」", "緹娜：「活著回來，就是最好的回報。」"] },
  { id: "LINE_PARTNER_SAMURAI_F4", charId: "PARTNER_KATANA", floor: 7, requireBoss: 6, title: "古跡守護者的邀約", note374: "前置：F7 鬥技之層解鎖薇琪後", lines: ["薇琪：「阿～組隊開放了！如果加入古跡守護者，那就並肩 XD」", "隊長：「公會的旗，你扛得很好。」", "薇琪：「那就並肩作戰吧，夥伴！」"] },
  { id: "LINE_PARTNER_SAMURAI_F7", charId: "PARTNER_KATANA", floor: 7, requireBoss: 6, title: "鬥技場的太刀", lines: ["薇琪：「鬥技場的百獸霸王・雷歐，見識我的太刀！」", "隊長：「公會的大家都在看著。」", "薇琪：「一個都不能少——這就是武士道！」"] },
  { id: "LINE_PARTNER_SAMURAI_F16", charId: "PARTNER_KATANA", floor: 16, requireBoss: 15, title: "繁華之層的酒", lines: ["薇琪：「繁華之層的酒館，冒險完來一杯？」", "隊長：「影刃會殘黨還沒清完。」", "薇琪：「清完再喝，約好了！」"] },
  { id: "LINE_PARTNER_TAMER_F8", charId: "PARTNER_TAMER", floor: 8, requireBoss: 7, title: "雪原的小龍", lines: ["艾波：「嘟嘟在雪原受了傷，多虧你救了我們。」", "隊長：「靈魂之花會治好它的。」", "艾波：「討伐極冰女帝後，正式組隊！」"] },
  { id: "LINE_PARTNER_TAMER_F12", charId: "PARTNER_TAMER", floor: 12, requireBoss: 11, title: "假情報與小龍", lines: ["艾波：「假情報害好多人受傷，嘟嘟也嚇壞了。」", "隊長：「情報要驗證，不能輕信。」", "艾波：「嗯！我也會學著分辨。」"] },
  { id: "LINE_PARTNER_GUIDE_F19", charId: "PARTNER_GUIDE", floor: 19, requireBoss: 18, title: "緋紅天守前的彙整", lines: ["星璃：「F17 試煉之後，我們離回家更近了。」", "隊長：「蒼炎魔王・巴爾與緋紅天守，只剩最後兩步。」", "星璃：「一起走向解放吧。」"] }
];
STORY_SCRIPTS.push({ id: "STORY_NPC_PARTNER_SMITH_FORGE", cat: "npc", title: "艾莉兒的鍛造錘飾", speaker: "forge", trigger: { targetType: "npc", targetId: "forge", floorId: 2, floorMode: "min", scene: "TOWN", requireBoss: 2 }, lines: ["鐵原凪：「艾莉兒托我轉交這個錘飾——她說好劍要配好主人。」", "隊長：「替我謝謝她。龍巢那趟，我陪她去。」", "鐵原凪：「哈哈，那丫頭聽到一定很高興。」"], choice: null, setFlags: ["npc_partner_smith_charm"] }, { id: "STORY_NPC_PARTNER_GUIDE_HAIRPIN", cat: "npc", title: "星璃的白色髮飾", speaker: "squad", trigger: { targetType: "npc", targetId: "squad", floorId: 11, floorMode: "exact", scene: "TOWN", requireBoss: 10 }, lines: ["白鳥奏：「星璃托我把白色髮飾交給你，說是幸運符。」", "隊長：「告訴她，等我們冒險完，就帶她去看真正的湖。」", "白鳥奏：「約定，我記下了。」"], choice: null, setFlags: ["npc_guide_hairpin"] }, { id: "STORY_NPC_PARTNER_03_BADGE", cat: "npc", title: "艾利的記憶守護者徽章", speaker: "squad", trigger: { targetType: "npc", targetId: "squad", floorId: 3, floorMode: "min", scene: "TOWN", requireBoss: 3 }, lines: ["白鳥奏：「記憶守護者的遺物整理好了。艾利的徽章，交給你保管。」", "隊長：「冬祭夜的約定，我不會忘。」", "白鳥奏：「帶著他們的份，活下去。」"], choice: null, setFlags: ["npc_partner_03_badge"] });
STORY_LOG_CONFIG.totalChapters = 240;
STORY_LOG_CONFIG.chaptersPerFloor = 12;
STORY_LOG_CONFIG.batch = 4;
var EQUIP_SLOTS = ["WEAPON", "OFFHAND", "HELM", "ARMOR", "GLOVES", "BOOTS"];
var EQUIP_SLOT_NAMES = { WEAPON: "主武器", OFFHAND: "副手/盾牌", HELM: "頭盔", ARMOR: "胸甲", GLOVES: "護手/手套", BOOTS: "靴子/護腿" };
var RARITY_TIERS = { white: { name: "普通", color: "#e8ecf8", maxUpgrade: 5, matId: "BOAR_TUSK", matCount: 2 }, blue: { name: "精良", color: "#4da3ff", maxUpgrade: 8, matId: "ORE_STEEL", matCount: 2 }, purple: { name: "稀有", color: "#b26bff", maxUpgrade: 12, matId: "ORE_MITHRIL", matCount: 2 }, gold: { name: "傳說", color: "#ffd76a", maxUpgrade: 15, matId: "MAT_LEGEND_CORE", matCount: 1 } };
var POTION_TIERS_1023 = ["POTION_HP_SMALL", "POTION_HP_MID", "POTION_HP_LARGE", "POTION_HP_ELIXIR"];

/* 10-2-5 裝備稀有度三來源分表＋樓層掉落池：野外基準 F1 70/22/6/2 → F20 25/27/28/20 線性插值；迷宮白-6 藍紫金各+2；首領白-12 各+4 */
var RARITY_KEYS_1025 = ["white", "blue", "purple", "gold"];
function rarityWeightsFor(floor, source) {
  const f = Math.max(1, Math.min(20, Math.round(floor || 1))), t = (f - 1) / 19;
  const base = [70 + (25 - 70) * t, 22 + (27 - 22) * t, 6 + (28 - 6) * t, 2 + (20 - 2) * t];
  const shift = source === "boss" ? 4 : source === "dungeon" ? 2 : 0;
  const w = [Math.max(0, base[0] - shift * 3), Math.max(0, base[1] + shift), Math.max(0, base[2] + shift), Math.max(0, base[3] + shift)];
  const sum = w.reduce((a, b) => a + b, 0) || 1;
  const out = {};
  RARITY_KEYS_1025.forEach((k, i) => out[k] = w[i] / sum * 100);
  return out;
}
function rollRarity(floor, source, rng) {
  const w = rarityWeightsFor(floor, source);
  let r = (rng ? rng() : Math.random()) * 100;
  for (const k of RARITY_KEYS_1025) { r -= w[k]; if (r < 0) return k; }
  return "gold";
}
/* 樓層裝備池：F1-F20 x 白藍紫金 x 7 部位，稀有度寫入欄位（不再只靠價格推導，修 F8-F20 紫裝歸零） */
var DROP_GEAR_SLOTS_1025 = ["WEAPON", "OFFHAND", "HELM", "ARMOR", "GLOVES", "BOOTS", "ACCESSORY"];
(function buildDropGear1025() {
  const slotName = { WEAPON: "劍", OFFHAND: "盾", HELM: "盔", ARMOR: "甲", GLOVES: "手套", BOOTS: "靴", ACCESSORY: "徽章" };
  /* 10-3 秘銀系列辨識度：紫裝依樓層段加前綴形容（ID 不變、存檔相容），同部位跨層不再同名撞車 */
  const mithrilTag = (f) => f <= 5 ? "初鍛" : f <= 10 ? "精煉" : f <= 13 ? "湖畔" : f <= 16 ? "影紋" : f <= 19 ? "聖銀" : "解放";
  const tier = { white: { pre: "制式", mult: 1, price: 300, sell: (f) => 40 + f * 10 }, blue: { pre: "精鋼", mult: 1.35, price: 1200, sell: (f) => 150 + f * 40 }, purple: { pre: "秘銀", mult: 1.8, price: 4500, sell: (f) => 600 + f * 120 }, gold: { pre: "傳說", mult: 2.4, price: 12000, sell: (f) => 2000 + f * 400 } };
  for (let f = 1; f <= 20; f++)
    for (const rk of RARITY_KEYS_1025) {
      const T = tier[rk];
      for (const slot of DROP_GEAR_SLOTS_1025) {
        const id = "DROP_F" + f + "_" + rk.toUpperCase() + "_" + slot;
        const it = { id, name: "F" + f + " " + (rk === "purple" ? mithrilTag(f) + T.pre : T.pre) + slotName[slot], slot, rarity: rk, floor: f, price: T.price, sellPrice: T.sell(f) };
        if (slot === "WEAPON") it.atk = Math.round((6 + f * 2.2) * T.mult);
        else if (slot === "ARMOR") { it.def = Math.round((1.5 + f * 0.55) * T.mult); it.hpBonus = Math.round((15 + f * 12) * T.mult); }
        else if (slot === "ACCESSORY") { it.str = Math.round((2 + f * 0.8) * T.mult); it.hpBonus = Math.round((5 + f * 6) * T.mult); }
        else { it.def = Math.round((0.8 + f * 0.32) * T.mult); it.hpBonus = Math.round((6 + f * 5) * T.mult); if (slot === "GLOVES") it.str = Math.round((1 + f * 0.4) * T.mult); }
        ITEM_CONFIG[id] = it;
      }
    }
})();
function rollEquipmentDrop(floor, source, rng) {
  const f = Math.max(1, Math.min(20, Math.round(floor || 1)));
  const rk = rollRarity(f, source, rng);
  const slot = DROP_GEAR_SLOTS_1025[Math.floor((rng ? rng() : Math.random()) * DROP_GEAR_SLOTS_1025.length)];
  return "DROP_F" + f + "_" + rk.toUpperCase() + "_" + slot;
}
function equipmentDropChance(cfg, scene) {
  if (cfg && cfg.isElite) return 0.4;
  return scene === "LABYRINTH" ? 0.15 : 0.1;
}
function forgeTierFor(id, nextLv) { const t = upgradeTier(nextLv), r = RARITY_TIERS[rarityOfItem(id)]; return Object.assign({}, t, { reqMat: r.matId, matCount: r.matCount, rarity: rarityOfItem(id) }); }
function forgeMatDropsForFloor(floor) { const f = Math.max(1, Math.min(20, floor || 1)), out = [{ itemId: "BOAR_TUSK", chance: 0.35, min: 1, max: 2 }]; if (f >= 2) out.push({ itemId: "ORE_STEEL", chance: f >= 6 ? 0.4 : 0.25, min: 1, max: 2 }); if (f >= 3) out.push({ itemId: "ORE_MITHRIL", chance: f >= 11 ? 0.4 : 0.2, min: 1, max: 2 }); if (f >= 16) out.push({ itemId: "MAT_LEGEND_CORE", chance: 0.18, min: 1, max: 1 }); return out; }
function upgradeKey(who, slot, id) { return who + ":" + slot + ":" + id; }
function getUpgradeLv(who, slot, id) { if (!S.player || !id) return 0; S.player.upgrades = S.player.upgrades || {}; const k = upgradeKey(who, slot, id); if (S.player.upgrades[k] == null && S.player.upgrades[id] != null) S.player.upgrades[k] = S.player.upgrades[id]; return S.player.upgrades[k] || 0; }
function setUpgradeLv(who, slot, id, lv) { S.player.upgrades = S.player.upgrades || {}; S.player.upgrades[upgradeKey(who, slot, id)] = Math.max(0, lv); return S.player.upgrades[upgradeKey(who, slot, id)]; }
function rarityOfItem(id) {
  if (!id)
    return "white";
  const it = typeof ITEM_CONFIG !== "undefined" && ITEM_CONFIG[id] || {};
  if (it.rarity && RARITY_TIERS[it.rarity])
    return it.rarity;
  const p = it.price || 0;
  if (/HOLY|BLACK_BLADE|LEGEND|妖刀/.test(id + (it.name || "")) || p >= 8000)
    return "gold";
  if (/MITHRIL|ELF|RAIKO|TITAN|KATANA|秘銀|精靈/.test(id + (it.name || "")) || p >= 3000)
    return "purple";
  if (/STEEL|DARK|鋼|暗/.test(id + (it.name || "")) || p >= 800)
    return "blue";
  return "white";
}

/* 10-2-6 結構派平衡層：奇蹟上限／保底降階／額外三件分段／拆解回收／後期金幣斜率 */
var BALANCE_1026 = {
  version: "10-2-6",
  miracle: { hpRatio: 0.20, perBattle: 1 },
  bossGuaranteeDowngradeFloors: [6, 10],
  extraGuaranteeStages: [{ min: 1, max: 10, count: 0 }, { min: 11, max: 13, count: 1 }, { min: 14, max: 16, count: 2 }, { min: 17, max: 20, count: 3 }],
  economy: { monster: [0.62, 0.40], boss: [0.52, 0.34], quest: [0.55, 0.38], sell: [0.60, 0.42], chest: [0.55, 0.38] },
  earlySoloBoss: { maxFloor: 2, damageMult: 0.72, f2HpMult: 0.85 }
};
/* ===== 10-3 成就系統（100 項）：註冊表 + 事件鉤子 + 存檔遷移 =====
   獎勵防通膨：稱號/徽章/少量分材/重鑄胚子，不直接發放大量 金幣。
   #100 僅檢查前 99 項解鎖數（排除自身），解鎖後不重入。 */
var ACH_CATS_103 = ["探索與地圖", "狩獵與討伐", "經濟與貿易", "鍛造與拆解", "切換與協作", "委託與劇情", "裝備與收藏", "生存與資源", "挑戰與彩蛋", "終極成就"];
/* [id, 分類idx, 名稱, 條件, 獎勵, 統計key, 目標] */
var ACH_DEFS_103 = [
  [1,0,"初踏黑塔","進入 F1 並完成首次移動","探索者徽章","moved",1],
  [2,0,"前鋒起步","抵達 F5","稱號：前鋒見習","maxFloor",5],
  [3,0,"中層行者","抵達 F10","傳送手續費減免提示","maxFloor",10],
  [4,0,"迷宮探勘者","累計進入迷宮 10 次","初階分材 ×2","dungeonEntries",10],
  [5,0,"菁英獵手","累計擊殺菁英怪 15 隻","中階分材 ×1","eliteKills",15],
  [6,0,"湖畔旅人","造訪 F11 相關區域","稱號：湖畔客","visited11",1],
  [7,0,"高層遠征隊","抵達 F15","中階分材 ×2","maxFloor",15],
  [8,0,"頂層曙光","抵達 F20","稱號：登峰者","maxFloor",20],
  [9,0,"不走回頭路","連續 5 層未回城即推進","探索者徽章","maxNoTownStreak",5],
  [10,0,"全域踏破","單輪走過 F1–F20 所有樓層","稱號：黑塔旅人","floorsVisitedCount",20],
  [11,0,"地圖全開","解鎖 F1–F20 全部樓層與傳送節點","稱號：活地圖","unlockedFloor",20],
  [12,1,"初試鋒芒","累計擊殺魔物 50 隻","初階分材 ×2","kills",50],
  [13,1,"草原清道夫","累計擊殺魔物 200 隻","初階分材 ×3","kills",200],
  [14,1,"緋紅誓約主力","累計擊殺魔物 500 隻","中階分材 ×2","kills",500],
  [15,1,"百戰屠戮者","累計擊殺魔物 1,000 隻","稱號：百戰者","kills",1000],
  [16,1,"殺豬英雄","累計擊殺野豬／霜火兔系魔物 100 隻","稱號：殺豬英雄","pigKills",100],
  [17,1,"豬群噩夢","累計擊殺野豬／霜火兔系魔物 300 隻","中階分材 ×2","pigKills",300],
  [18,1,"首領初見","擊敗任一樓層首領","討伐徽章","bossKills",1],
  [19,1,"層主討伐者","累計擊殺首領 10 次","中階分材 ×2","bossKills",10],
  [20,1,"樓層黑塔守護者","累計擊殺首領 20 次","高階分材 ×1","bossKills",20],
  [21,1,"最後一擊","觸發首領最後一擊獎勵 5 次","稱號：終結者","lastHitRewards",5],
  [22,1,"無傷壓制","單場首領戰隊伍全員存活通關","稱號：零損討伐","bossNoDownClear",1],
  [23,2,"第一桶金","累計獲得 100k 金幣","商會徽章","colEarned",100000],
  [24,2,"小康商人","累計獲得 500k 金幣","稱號：行商","colEarned",500000],
  [25,2,"資產百萬","累計獲得 1,000k 金幣","中階分材 ×1","colEarned",1000000],
  [26,2,"商會大亨","累計獲得 3,000k 金幣","稱號：商會巨賈","colEarned",3000000],
  [27,2,"家財萬貫","單次持有或累計達 6,000k 金幣","稱號：家財萬貫","colPeak",6000000],
  [28,2,"拍賣行常客","累計出售裝備／道具 30 次","初階分材 ×2","sells",30],
  [29,2,"清倉專家","累計出售裝備／道具 100 次","中階分材 ×1","sells",100],
  [30,2,"寶箱開鎖師","開啟 F1–F20 全部樓層迷宮寶箱 20 次","重鑄胚子 ×1","chests",20],
  [31,2,"精打細算","單層淨賺為正且藥水花費低於門檻","稱號：節流達人","frugalFloor",1],
  [32,2,"逆風翻盤","結餘低於 50k 時仍推進至下一層","徽章：背水一戰","comebackClear",1],
  [33,2,"財政穩健","通關 F20 且結餘維持在合理區間","稱號：帳本守護者","stableFinance",1],
  [34,3,"鐵砧初體驗","完成首次裝備強化","重鑄胚子 ×1","forgeCount",1],
  [35,3,"職人學徒","累計強化 10 次","初階分材 ×2","forgeCount",10],
  [36,3,"錘聲不息","累計強化 30 次","中階分材 ×2","forgeCount",30],
  [37,3,"強化魔人","累計強化／重鑄 80 次","稱號：強化魔人","forgeCount",80],
  [38,3,"拆解回收員","累計拆解裝備 10 件","傳說核心 ×1","salvageCount",10],
  [39,3,"資源再生師","累計拆解裝備 30 件","重鑄胚子 ×2","salvageCount",30],
  [40,3,"廢鐵變黃金","累計拆解裝備 60 件","傳說核心 ×2","salvageCount",60],
  [41,3,"胚子大師","使用重鑄胚子完成保護／重鑄 10 次","稱號：重鑄匠師","embryoUse",10],
  [42,3,"零降級奇蹟","連續 5 次強化未發生降級","徽章：歐氣鐵匠","maxNoDownStreak",5],
  [43,3,"滿級神兵","任一槽位強化達標上限","稱號：神兵鑄造者","forgeMaxed",1],
  [44,3,"全槽精煉","穿戴中裝備全數完成至少一次強化","稱號：百煉成鋼","allSlotsForged",1],
  [45,4,"默契起點","首次完成 換位切換","羈絆徽章","switchCount",1],
  [46,4,"換陣節奏","累計 換位50 次","初階分材 ×2","switchCount",50],
  [47,4,"雙人華爾滋","累計 換位150 次","中階分材 ×2","switchCount",150],
  [48,4,"換陣大師","累計 換位300 次","稱號：換陣大師","switchCount",300],
  [49,4,"搭檔後盾","救援／拉起倒地搭檔 5 次","稱號：可靠夥伴","rescueCount",5],
  [50,4,"斧盾雙璧","搭檔裝備重型武器並通關 1 層","羈絆徽章","axePartnerClear",1],
  [51,4,"爆發接力","單場戰鬥同時觸發技能爆發與 換位爆發","中階分材 ×1","burstRelay",1],
  [52,4,"零倒地同行","連續 5 層搭檔零倒地","稱號：鐵壁搭檔","maxPartnerSafeStreak",5],
  [53,4,"戰技連攜","累計施放戰技 100 次","初階分材 ×2","skillCount",100],
  [54,4,"奧義解放","累計施放終極技能／奧義 30 次","中階分材 ×1","ultCount",30],
  [55,4,"攻守一體","單次首領戰完成 10 次以上有效 換位","稱號：攻守雙修","boss換位Max",10],
  [56,5,"情報網連線","承接首個主線或支線委託","徽章：情報通","questAccepted",1],
  [57,5,"跑腿小幫手","完成 3 個委託","初階分材 ×1","questDone",3],
  [58,5,"委託常客","完成 8 個委託","中階分材 ×1","questDone",8],
  [59,5,"委託達人","完成全部主線與支線委託","稱號：委託達人","allQuestsDone",1],
  [60,5,"鍛造真相","完成 F2 鍛造事件相關委託","紀念徽章","questF2Done",1],
  [61,5,"古林追憶","完成 F3 相關委託","稱號：古林同行者","questF3Done",1],
  [62,5,"湖畔傳說","完成 F11 釣魚／湖畔委託","重鑄胚子 ×1","questF11Done",1],
  [63,5,"採藥人信賴","完成採集類委託 5 次","初階分材 ×2","gatherQuestDone",5],
  [64,5,"治安維護者","完成討伐／巡邏類委託 5 次","中階分材 ×1","patrolQuestDone",5],
  [65,5,"解放見證人","完成 F20 黑塔紀念委託","稱號：解放見證者","questF20Done",1],
  [66,5,"劇情全閱","完整走完主線節點不中斷","稱號：物語編年史","allMainDone",1],
  [67,6,"藍裝普及","同時穿戴 6 件以上藍色品質裝備","初階分材 ×1","equipBlue",6],
  [68,6,"紫裝共鳴","同時穿戴 3 件以上紫色品質裝備","中階分材 ×1","equipPurple",3],
  [69,6,"紫裝陣容","同時穿戴 6 件以上紫色品質裝備","重鑄胚子 ×1","equipPurple",6],
  [70,6,"金光閃閃","首次穿戴金色品質裝備","徽章：金耀初現","equipGold",1],
  [71,6,"半壁江山","同時穿戴 6 件金色裝備","中階分材 ×2","equipGold",6],
  [72,6,"金裝主力","同時穿戴 10 件金色裝備","高階分材 ×1","equipGold",10],
  [73,6,"滿貫金裝","12 槽全數穿戴金色裝備","稱號：全金陣容","equipGold",12],
  [74,6,"招牌收藏家","取得任一首領招牌裝備","稱號：銘印收藏家","signatureOwned",1],
  [75,6,"後期解鎖","在 F11–F20 取得分段新增裝備 1 件","重鑄胚子 ×1","lateGearCount",1],
  [76,6,"三件齊鳴","在 F17–F20 集齊 3 類分段新增裝備","高階分材 ×1","lateGearTypes",3],
  [77,6,"圖鑑半百","累計登錄 50 種不同裝備／道具","稱號：圖鑑編纂者","dexCount",50],
  [78,7,"藥罐子","累計使用藥水 50 罐","初階分材 ×1","potionUse",50],
  [79,7,"續戰專家","累計使用藥水 150 罐","中階分材 ×1","potionUse",150],
  [80,7,"補血海","累計使用藥水 300 罐","重鑄胚子 ×1","potionUse",300],
  [81,7,"奇蹟見證","觸發奇蹟復活水晶 1 次","徽章：奇蹟生還","miracleUse",1],
  [82,7,"絕處逢生","單輪累計觸發奇蹟復活水晶 10 次","稱號：先鋒者覺醒","miracleUse",10],
  [83,7,"死裡逃生","血量低於 10% 後成功擊殺首領","稱號：刀尖起舞","lowHpBossKill",1],
  [84,7,"節制之刃","單次通關樓層不使用任何復活水晶","徽章：純粹討伐","noReviveClear",1],
  [85,7,"頂級饗宴","使用頂級藥水 20 罐","高階分材 ×1","topPotionUse",20],
  [86,7,"穩如泰山","單場首領戰結束時血量高於 70%","稱號：鋼鐵防線","bossHighHpClear",1],
  [87,7,"存檔無憂","完成一次存檔→讀檔往返（或舊存檔遷移）驗證","系統徽章","migrated",1],
  [88,7,"雙端制霸","分別在桌面與手機端完成推進","稱號：跨端旅人","dualDevice",1],
  [89,8,"孤狼速通","全程 0 次 換位仍推進至 F10 以上","稱號：孤狼","loneWolf10",1],
  [90,8,"極限衝刺","全程 0 次 換位通關 F20","稱號：疾風孤狼","loneWolf20",1],
  [91,8,"混沌試煉","在低容錯狀態下完成 5 層推進","徽章：混沌行者","lowHpClearFloors",5],
  [92,8,"苦行僧","低花費／少購藥條件下完成 5 層","徽章：苦行僧","asceticFloors",5],
  [93,8,"屬性偏科","單一主屬性配點佔比超過 70%","稱號：偏執流派","statSkew",1],
  [94,8,"均衡之道","四維／攻防成長分佈平均","稱號：調和者","statBalanced",1],
  [95,8,"深夜討伐","在裝置當地時間 00:00–05:59 完成一次樓層討伐","彩蛋徽章","nightClear",1],
  [96,8,"種子旅人","聊天輸入 /seed 數字 指定 RNG 種子並通關 F20","測試徽章","seedRun",1],
  [97,8,"破千連擊","累計造成總傷害達 1,000,000","稱號：毀滅之刃","totalDamage",1000000],
  [98,8,"逆轉勝","團滅邊緣靠搭檔與藥水反殺首領","稱號：絕地反擊","comebackBossKill",1],
  [99,8,"百鍊成神","角色等級達 150 以上並通關 F20","稱號：頂點劍士","apexClear",1],
  [100,9,"成就非凡","解鎖 #001–#099 全部 99 項成就","終極稱號：成就非凡＋專屬邊框／特效","achUnlocked99",99]
].map(function (a) { return { id: a[0], cat: a[1], name: a[2], cond: a[3], reward: a[4], key: a[5], target: a[6] }; });
var ACH_MAT_103 = { "初階分材": "ORE_STEEL", "中階分材": "ORE_MITHRIL", "高階分材": "MAT_LEGEND_CORE", "傳說核心": "MAT_LEGEND_CORE", "重鑄胚子": "MAT_REFORGE_EMBRYO" };
function achEnsure() {
  if (typeof S === "undefined" || !S.player) return null;
  var p = S.player;
  if (!p.achievements || typeof p.achievements !== "object" || Array.isArray(p.achievements)) p.achievements = {};
  if (!Array.isArray(p.titles)) p.titles = [];
  if (!p.achStats || typeof p.achStats !== "object" || Array.isArray(p.achStats)) p.achStats = {};
  if (!p.bossMaxHit || typeof p.bossMaxHit !== "object" || Array.isArray(p.bossMaxHit)) p.bossMaxHit = {};
  var st = p.achStats;
  if (st._seeded103 !== 1) {
    st._seeded103 = 1;
    st.kills = Math.max(st.kills || 0, p.kills || 0);
    st.bossKills = Math.max(st.bossKills || 0, Object.keys(p.bossCleared || {}).filter(function (k) { return p.bossCleared[k]; }).length);
    st.chests = Math.max(st.chests || 0, Object.keys(p.chestOpened || {}).filter(function (k) { return p.chestOpened[k]; }).length);
    st.maxFloor = Math.max(st.maxFloor || 0, p.floor || 1, p.unlocked || 1);
    st.colEarned = Math.max(st.colEarned || 0, p.col || 0);
    st.colPeak = Math.max(st.colPeak || 0, p.col || 0);
    st._lastCol= p.col || 0;
    st.floorsVisited = st.floorsVisited || {};
    st.floorsVisited[p.floor || 1] = 1;
    if (p.unlocked) for (var f = 1; f <= Math.min(20, p.unlocked); f++) st.floorsVisited[f] = 1;
  }
  return st;
}
function achStat(key) { var st = achEnsure(); return st ? (+st[key] || 0) : 0; }
function achBump(key, n) { var st = achEnsure(); if (st) st[key] = (+st[key] || 0) + (n == null ? 1 : n); }
function achMax(key, v) { var st = achEnsure(); if (st && v > (+st[key] || 0)) st[key] = v; }
function achUnlockedCount(exclude100) {
  if (!S.player || !S.player.achievements) return 0;
  var n = 0;
  for (var i = 0; i < ACH_DEFS_103.length; i++) {
    var d = ACH_DEFS_103[i];
    if (exclude100 && d.id === 100) continue;
    if (S.player.achievements[d.id] && S.player.achievements[d.id].unlockedAt) n++;
  }
  return n;
}
function achGrantReward(d) {
  var p = S.player, r = d.reward;
  var tm = r.match(/稱號：([^＋]+)/);
  if (tm && !p.titles.includes(tm[1])) p.titles.push(tm[1]);
  if (/徽章/.test(r) && !tm) { var bn = r.replace(/^徽章：/, ""); if (!p.titles.includes(bn)) p.titles.push(bn); }
  for (var k in ACH_MAT_103) {
    if (r.indexOf(k) === 0) {
      var m = r.match(/×(\d+)/), n = m ? +m[1] : 1;
      if (ITEM_CONFIG[ACH_MAT_103[k]]) addItem(ACH_MAT_103[k], n);
    }
  }
}
/* 10-3-3 委託防呆：狀態集合判定。只認已知主線樓層(1-20)/已知支線 ID，
   狀態正規化 available/active/ready/done（舊格式 done/accepted 布林相容），
   未知 ID、重複鍵、亂序完成都不灌水；採集/巡邏以明確 ID 集合計數，
   巡邏集合保留 SMILING|REMNANT 判定（SIDE_SMILING_REMNANT）並納入夜月薰討伐委託樓層集合。 */
var QUEST_STATES_1033 = ["available", "active", "ready", "done"];
function questStateOf(v) {
  if (!v || typeof v !== "object") return "";
  if (QUEST_STATES_1033.includes(v.state)) return v.state;
  if (v.done) return "done";
  if (v.accepted) return "active";
  return "";
}
var GATHER_SIDE_IDS_1033 = new Set(["SIDE_FISHING_KING", "SIDE_FISHING_FIRST", "SIDE_SOUL_FLOWER", "SIDE_SOUL_FLOWER_F8", "SIDE_NAP_BENTO", "SIDE_XMAS_BLACKCAT", "SIDE_SAFEZONE_REASONING"]);
var PATROL_SIDE_IDS_1033 = new Set(["SIDE_SMILING_REMNANT", "SIDE_RABBIT_FESTIVAL"]);
function questSets1033(p) {
  var mainDone = new Set(), sideDone = new Set(), gather = new Set(), patrol = new Set(), accepted = false;
  var mq = (p && p.mainQuests) || {}, sq = (p && p.sideQuests) || {};
  for (var mf in mq) {
    var f = +mf;
    if (!(f >= 1 && f <= 20)) continue;
    var ms = questStateOf(mq[mf]);
    if (ms === "active" || ms === "ready" || ms === "done") accepted = true;
    if (ms === "done") mainDone.add(f);
  }
  var known = new Set((typeof SIDE_QUESTS !== "undefined" ? SIDE_QUESTS : []).map(function (q) { return q.id; }));
  for (var sid in sq) {
    if (!known.has(sid)) continue;
    var ss = questStateOf(sq[sid]);
    if (ss === "active" || ss === "ready" || ss === "done") accepted = true;
    if (ss !== "done") continue;
    sideDone.add(sid);
    if (GATHER_SIDE_IDS_1033.has(sid)) gather.add(sid);
    if (PATROL_SIDE_IDS_1033.has(sid) || /SMILING|REMNANT/.test(sid)) patrol.add(sid);
  }
  var aq = (p && p.npcInfoQuests) || {};
  for (var af in aq) {
    var aff = +af;
    if (aff >= 1 && aff <= 20 && questStateOf(aq[af]) === "done") patrol.add("NPC_INFO_" + aff);
  }
  return { mainDone: mainDone, sideDone: sideDone, gather: gather, patrol: patrol, accepted: accepted,
    mainTotal: (typeof MAIN_QUESTS !== "undefined" ? MAIN_QUESTS.length : 20),
    sideTotal: known.size };
}
function achSyncDerived() {
  var st = achEnsure(); if (!st) return;
  var p = S.player;
  st.kills = Math.max(st.kills || 0, p.kills || 0);
  st.maxFloor = Math.max(st.maxFloor || 0, p.floor || 1);
  st.unlockedFloor = Math.max(st.unlockedFloor || 0, p.unlocked || 1);
  st.floorsVisited = st.floorsVisited || {};
  st.floorsVisited[p.floor || 1] = 1;
  st.floorsVisitedCount = Object.keys(st.floorsVisited).length;
  if ((p.floor || 1) >= 11) st.visited11 = 1;
  if (p.scene && p.scene !== "TOWN") st.moved = 1;
  var col = p.col || 0;
  if (st._lastCol!= null && col > st._lastCol) st.colEarned = (st.colEarned || 0) + (col - st._lastCol);
  st._lastCol= col;
  st.colPeak = Math.max(st.colPeak || 0, col, st.colEarned || 0);
  /* 裝備稀有度（隊長+搭檔 12 槽） */
  var counts = { blue: 0, purple: 0, gold: 0 }, eqs = [p.equip];
  if (p.partnerId && p.charStates && p.charStates[p.partnerId]) eqs.push(p.charStates[p.partnerId].equip);
  var forgedAll = true, anyEquip = false, lateTypes = {};
  eqs.forEach(function (eq) {
    if (!eq) return;
    ["WEAPON","OFFHAND","HELM","ARMOR","GLOVES","BOOTS","ACCESSORY"].forEach(function (slot) {
      var id = eq[slot]; if (!id || !ITEM_CONFIG[id]) return;
      anyEquip = true;
      var rk = rarityOfItem(id); if (counts[rk] != null) counts[rk]++;
      var who = eq === p.equip ? "leader" : "partner";
      if (!(getUpgradeLv(who, slot, id) > 0)) forgedAll = false;
      if (getUpgradeLv(who, slot, id) >= forgeMaxLv(slot, id)) st.forgeMaxed = 1;
      var it = ITEM_CONFIG[id];
      if (it.floor >= 11 && it.floor <= 20) { st.lateGearCount = Math.max(st.lateGearCount || 0, 1); if (it.floor >= 17) lateTypes[slot] = 1; }
    });
  });
  st.equipBlue = counts.blue; st.equipPurple = counts.purple; st.equipGold = counts.gold;
  if (anyEquip && forgedAll) st.allSlotsForged = 1;
  st.lateGearTypes = Math.max(st.lateGearTypes || 0, Object.keys(lateTypes).length);
  /* 圖鑑 / 招牌 / 後期裝備（背包+穿戴種類） */
  var dex = {};
  for (var bid in (p.bag || {})) if (p.bag[bid] > 0) dex[bid] = 1;
  eqs.forEach(function (eq) { if (eq) for (var sl in eq) if (eq[sl]) dex[eq[sl]] = 1; });
  st.dexCount = Math.max(st.dexCount || 0, Object.keys(dex).length);
  for (var did in dex) {
    var dit = ITEM_CONFIG[did]; if (!dit) continue;
    if (/ACC_|WPN_BLACK_BLADE|WPN_HOLY|WPN_RAIKO|WPN_ELF/.test(did) && rarityOfItem(did) === "gold") st.signatureOwned = 1;
    if (dit.floor >= 11 && dit.floor <= 20 && dit.slot) { st.lateGearCount = Math.max(st.lateGearCount || 0, 1); if (dit.floor >= 17) lateTypes[dit.slot] = 1; }
  }
  st.lateGearTypes = Math.max(st.lateGearTypes || 0, Object.keys(lateTypes).length);
  /* 委託（10-3-3 集合判定：嚴格以已知 ID/樓層集合重算，不再以 sideDone 總數灌水採集/巡邏） */
  var _qs = questSets1033(p);
  if (_qs.accepted) st.questAccepted = 1;
  st.questF2Done = _qs.mainDone.has(2) ? 1 : 0;
  st.questF3Done = _qs.mainDone.has(3) ? 1 : 0;
  st.questF11Done = _qs.sideDone.has("SIDE_FISHING_KING") ? 1 : 0;
  st.questF20Done = _qs.sideDone.has("SIDE_LIBERATION_MEMORIAL") ? 1 : 0;
  st.gatherQuestDone = _qs.gather.size;
  st.patrolQuestDone = _qs.patrol.size;
  st.questDone = _qs.mainDone.size + _qs.sideDone.size;
  st.allMainDone = _qs.mainTotal && _qs.mainDone.size >= _qs.mainTotal ? 1 : 0;
  st.allQuestsDone = _qs.mainTotal && _qs.sideTotal && _qs.mainDone.size >= _qs.mainTotal && _qs.sideDone.size >= _qs.sideTotal ? 1 : 0;
  /* 屬性分佈 */
  var stats = p.stats || {}, vals = ["str","agi","vit","dex"].map(function (k) { return +stats[k] || 0; });
  var tot = vals.reduce(function (a, b) { return a + b; }, 0);
  if (tot >= 20) {
    if (Math.max.apply(null, vals) / tot > 0.7) st.statSkew = 1;
    var avg = tot / 4;
    if (vals.every(function (v) { return Math.abs(v - avg) <= Math.max(3, avg * 0.35); })) st.statBalanced = 1;
  }
  if ((st.switchCount || 0) === 0 && (st.maxFloor || 0) >= 10) st.loneWolf10 = 1;
  if ((st.switchCount || 0) === 0 && p.bossCleared && p.bossCleared[20]) st.loneWolf20 = 1;
  if ((p.level || 1) >= 150 && p.bossCleared && p.bossCleared[20]) st.apexClear = 1;
  if (p.bossCleared && p.bossCleared[20] && col >= 500000 && col <= 8000000) st.stableFinance = 1;
  if (st.deviceDesktop && st.deviceMobile) st.dualDevice = 1;
  st.achUnlocked99 = achUnlockedCount(true);
}
var _achChecking103 = false;
function achCheck(source) {
  if (_achChecking103 || typeof S === "undefined" || !S.player) return [];
  _achChecking103 = true;
  var newly = [];
  try {
    achSyncDerived();
    var p = S.player;
    for (var i = 0; i < ACH_DEFS_103.length; i++) {
      var d = ACH_DEFS_103[i];
      var rec = p.achievements[d.id] || (p.achievements[d.id] = { unlockedAt: null, progress: 0, claimed: false });
      var prog = d.id === 100 ? achUnlockedCount(true) : Math.min(d.target, achStat(d.key));
      rec.progress = Math.max(rec.progress || 0, prog);
      if (!rec.unlockedAt && prog >= d.target) {
        rec.unlockedAt = Date.now(); rec.progress = d.target; rec.claimed = true;
        achGrantReward(d);
        newly.push(d);
        if (typeof logMsg === "function") logMsg("system", "🏆 成就解鎖 #" + String(d.id).padStart(3, "0") + "「" + d.name + "」獎勵：" + d.reward);
      }
    }
    if (newly.length) {
      var last = newly[newly.length - 1];
      S.bannerColor = "#ffd76a";
      S.banner = "🏆 成就解鎖「" + last.name + "」" + (newly.length > 1 ? " 等 " + newly.length + " 項" : "") + "（" + achUnlockedCount(false) + "/100）";
      S.bannerT = Math.max(S.bannerT || 0, 3.5);
      var mb = document.getElementById("menuAch");
      if (mb) mb.textContent = "🏆 成就（" + achUnlockedCount(false) + "/100）";
    }
  } catch (e) { /* 成就層不得中斷主流程 */ }
  _achChecking103 = false;
  return newly;
}
function achEvent(kind, data) {
  var st = achEnsure(); if (!st) return;
  data = data || {};
  var p = S.player;
  try {
    if (kind === "scene") {
      st.maxFloor = Math.max(st.maxFloor || 0, data.floor || p.floor || 1);
      st.floorsVisited = st.floorsVisited || {}; st.floorsVisited[data.floor || p.floor || 1] = 1;
      if (data.scene === "LABYRINTH") achBump("dungeonEntries");
      if (data.scene !== "TOWN") st.moved = 1;
      if (data.scene === "TOWN") st._townSinceClear = 1;
      if (data.scene === "BOSS") { st._boss換位es = 0; st._bossPotionUsed = 0; st._bossLowHp = (p.hp / Math.max(1, maxHp())) < 0.1 ? 1 : 0; }
      if (typeof window !== "undefined") { if (window.innerWidth <= 560) st.deviceMobile = 1; else st.deviceDesktop = 1; }
      if (st._curFloor !== (data.floor || p.floor)) {
        st._curFloor = data.floor || p.floor;
        st._floorColStart = p.col || 0; st._floorPotionSpend = 0; st._floorPotionUse = 0; st._floorReviveUsed = 0; st._partnerDownThisFloor = 0;
      }
    } else if (kind === "kill") {
      var cfg = data.cfg || {};
      if (cfg.isElite) achBump("eliteKills");
      if (/BOAR|RABBIT/.test(cfg.id || "") || /野豬|霜火兔/.test(cfg.name || "")) achBump("pigKills");
    } else if (kind === "bossClear") {
      achBump("bossKills");
      if (data.firstClear) achBump("lastHitRewards");
      var ratio = p.hp / Math.max(1, maxHp());
      if (!S.partner || !S.partner.down) st.bossNoDownClear = 1;
      if (ratio > 0.7) st.bossHighHpClear = 1;
      if (st._bossLowHp || ratio < 0.1) st.lowHpBossKill = 1;
      if (!st._floorReviveUsed) st.noReviveClear = 1;
      if ((st._boss換位es || 0) >= 10) achMax("boss換位Max", st._boss換位es);
      if (st._bossLowHp && st._bossPotionUsed && S.partner && !S.partner.down) st.comebackBossKill = 1;
      if (ratio < 0.3) { st._lowHpFloors = st._lowHpFloors || {}; st._lowHpFloors[data.floor] = 1; st.lowHpClearFloors = Object.keys(st._lowHpFloors).length; }
      if ((st._floorPotionUse || 0) <= 2) { st._asceticFloors = st._asceticFloors || {}; st._asceticFloors[data.floor] = 1; st.asceticFloors = Object.keys(st._asceticFloors).length; }
      if ((p.col || 0) > (st._floorColStart || 0) && (st._floorPotionSpend || 0) < Math.max(1000, ((p.col || 0) - (st._floorColStart || 0)) * 0.2)) st.frugalFloor = 1;
      if ((p.col || 0) < 50000 && (data.floor || 0) < 20) st.comebackClear = 1;
      if (achNightClearAt()) { /* 10-3-4 #095：裝置當地時區 00:00-05:59，記錄時區供跨端核對 */
        st.nightClear = 1;
        st.nightClearHour = new Date().getHours();
        try { st.nightClearTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "local"; } catch (e2) { st.nightClearTz = "local"; }
      }
      if ((data.floor || 0) >= 20 && S._seedRunSeed) st.seedRun = 1;
      if (S.partner && CHARACTER_ROSTER[S.partner.id] && CHARACTER_ROSTER[S.partner.id].preferredWeapon === "AXE") st.axePartnerClear = 1;
      if (!st._townSinceClear) { st._noTownStreak = (st._noTownStreak || 0) + 1; achMax("maxNoTownStreak", st._noTownStreak); }
      else st._noTownStreak = 0;
      st._townSinceClear = 0;
      if (!st._partnerDownThisFloor) { st._partnerSafeStreak = (st._partnerSafeStreak || 0) + 1; achMax("maxPartnerSafeStreak", st._partnerSafeStreak); }
      else st._partnerSafeStreak = 0;
      st._partnerDownThisFloor = 0;
      if (typeof window !== "undefined") { if (window.innerWidth <= 560) st.deviceMobile = 1; else st.deviceDesktop = 1; }
    } else if (kind === "sell") achBump("sells");
    else if (kind === "salvage") achBump("salvageCount");
    else if (kind === "forge") {
      achBump("forgeCount");
      if (data.protectUsed) achBump("embryoUse");
      if (!data.down) { st._noDownStreak = (st._noDownStreak || 0) + 1; achMax("maxNoDownStreak", st._noDownStreak); }
      else st._noDownStreak = 0;
      if (data.lv != null && data.max != null && data.lv >= data.max) st.forgeMaxed = 1;
    } else if (kind === "switch") {
      achBump("switchCount");
      if (p.scene === "BOSS") { st._boss換位es = (st._boss換位es || 0) + 1; achMax("boss換位Max", st._boss換位es); if (st._bossSkillUsed) st.burstRelay = 1; }
    } else if (kind === "skill") {
      achBump("skillCount");
      if (p.scene === "BOSS") { st._bossSkillUsed = 1; if ((st._boss換位es || 0) > 0) st.burstRelay = 1; }
    } else if (kind === "ult") { achBump("ultCount"); achBump("skillCount"); }
    else if (kind === "potion") {
      achBump("potionUse"); st._floorPotionUse = (st._floorPotionUse || 0) + 1;
      if (p.scene === "BOSS") st._bossPotionUsed = 1;
      if (/TOP|頂級|POTION_HP_4|_XL|_MAX/.test(data.id || "") || (ITEM_CONFIG[data.id] && (ITEM_CONFIG[data.id].heal || 0) >= 4000)) achBump("topPotionUse");
    } else if (kind === "rescue") { achBump("rescueCount"); achBump("potionUse"); }
    else if (kind === "miracle") { achBump("miracleUse"); st._floorReviveUsed = 1; }
    else if (kind === "revive") st._floorReviveUsed = 1;
    else if (kind === "chest") achBump("chests");
    else if (kind === "damage") achBump("totalDamage", Math.max(0, Math.round(data.dmg || 0)));
    else if (kind === "buy") { if (/POTION/.test(data.id || "")) st._floorPotionSpend = (st._floorPotionSpend || 0) + (data.price || 0); }
    else if (kind === "partnerDown") st._partnerDownThisFloor = 1;
    else if (kind === "seedRun") st.seedRun = 1;
  } catch (e) {}
  achCheck(kind);
}
/* F10 首領最大單擊修正：逐層記錄實際承受單擊最大值，只升不降、存檔保留，
   不再因重進領主房/切場景重置（10-2-6 報表 F10=76 異常口徑）。 */
function achBossHit(real) {
  var st = achEnsure(); if (!st) return;
  var f = S.player.floor || 1;
  if (real > (S.player.bossMaxHit[f] || 0)) S.player.bossMaxHit[f] = real;
  if ((S.player.hp / Math.max(1, maxHp())) < 0.1) st._bossLowHp = 1;
}
/* 10-3-4 #095 時區判定：以裝置當地時間為準（getHours），00:00<=h<06:00。
   when 可傳 Date/毫秒供測試覆蓋各時區邊界；跨端換時區以新裝置當地時間判定，已解鎖不回收。 */
function achNightClearAt(when) {
  var d = when == null ? new Date() : new Date(when);
  if (isNaN(d.getTime())) return false;
  var h = d.getHours();
  return h >= 0 && h < 6;
}
function achRegistryCheck103() {
  var ids = ACH_DEFS_103.map(function (d) { return d.id; });
  return {
    count: ACH_DEFS_103.length,
    unique: new Set(ids).size === ids.length,
    has100: ids.includes(100),
    miracleRatio: BALANCE_1026.miracle.hpRatio,
    unlocked: achUnlockedCount(false),
    unlocked99: achUnlockedCount(true)
  };
}
var ACH_ICON_219=["ach_explore","ach_hunt","ach_economy","ach_forge","ach_teamwork","ach_quest","ach_equipment","ach_survival","ach_challenge","ach_ultimate"];
function openAchievements() {
  achCheck("open");
  var p = S.player, unlocked = achUnlockedCount(false);
  var h = '<div class="achScroll3711" style="overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding-right:4px;padding-bottom:16px;text-align:left">'; /* 3-7-11 捲動區與底部關閉列分離 */
  h += '<h2><img class="bbhAchBadge219" data-icon219="currency_medal" src="./assets/ui/icons/currency_medal.png" alt=""> 成就（' + unlocked + '/100）</h2>';
  h += "<p>獎勵以稱號／徽章／少量分材／重鑄胚子為主，不發放大量 金幣。已獲得稱號：" + (p.titles.length ? p.titles.join("、") : "（尚無）") + "</p>";
  var reg = achRegistryCheck103();
  h += "<p>註冊表：" + reg.count + " 條、ID " + (reg.unique ? "無重複" : "重複！") + "；奇蹟復活水晶回血 " + Math.round(reg.miracleRatio * 100) + "% HP（單場上限 1 次）。</p>";
  /* 10-6-4：首領最大單擊整段移出成就面板，改藏版本資訊面板按鈕（ui_core openVersion，數據照舊讀 p.bossMaxHit） */
  ACH_CATS_103.forEach(function (cat, ci) {
    h += '<h3><img class="bbhAchBadge219" data-icon219="' + ACH_ICON_219[ci] + '" src="./assets/ui/icons/' + ACH_ICON_219[ci] + '.png" alt=""> ' + cat + "</h3>";
    ACH_DEFS_103.filter(function (d) { return d.cat === ci; }).forEach(function (d) {
      var rec = p.achievements[d.id] || {}, done = !!rec.unlockedAt;
      var prog = Math.min(d.target, rec.progress || 0);
      h += '<div class="bbhAchRow219" style="padding:6px 8px;margin:4px 0;border:1px solid ' + (done ? "#ffd76a" : "#33415e") + ';border-radius:8px;opacity:' + (done ? "1" : ".75") + '">'
        + '<img class="bbhAchBadge219" data-icon219="' + ACH_ICON_219[ci] + '" data-ach-cat="' + ci + '" src="./assets/ui/icons/' + ACH_ICON_219[ci] + '.png" alt=""' + (done ? "" : ' style="filter:grayscale(1)"') + '>'
        + '<div>' + (done ? "🏆" : "🔒") + " <b>#" + String(d.id).padStart(3, "0") + " " + d.name + "</b>　" + prog.toLocaleString() + "/" + d.target.toLocaleString()
        + "<br><small>" + d.cond + "｜獎勵：" + d.reward + (done ? "｜" + new Date(rec.unlockedAt).toLocaleDateString() : "") + "</small></div></div>";
    });
  });
  h += '</div><div class="panelFoot3711"><button data-close="1">關閉</button></div>';
  showPanel(h);
  var cb = document.querySelector("[data-close]");
  if (cb) cb.onclick = closePanel;
}

ITEM_CONFIG.MAT_REFORGE_EMBRYO = { id: "MAT_REFORGE_EMBRYO", name: "重鑄胚子", price: 0, sellPrice: 0, undroppable: true };
for (const _pid of ["ACC_PARTNER_SMITH_CHARM", "ACC_PARTNER_GUIDE_HAIRPIN", "ACC_PARTNER_03_BADGE"])
  if (ITEM_CONFIG[_pid]) ITEM_CONFIG[_pid].rarity = "purple";
function _floor1026(floor) { return Math.max(1, Math.min(20, Math.round(floor || 1))); }
function colMultiplierFor(floor, source) {
  const f = _floor1026(floor);
  if (f <= 10) return 1;
  const range = BALANCE_1026.economy[source] || BALANCE_1026.economy.monster;
  return range[0] + (range[1] - range[0]) * ((f - 11) / 9);
}
function scaledCol(amount, floor, source) { return Math.max(0, Math.round((amount || 0) * colMultiplierFor(floor, source))); }
function questRewardCol(q) { return scaledCol(q && q.rewardCol|| 0, q && q.floor || 1, "quest"); }
function sellPriceFor(id) {
  const it = ITEM_CONFIG[id];
  if (!it) return 0;
  if (id === "MAT_REFORGE_EMBRYO") return 0;
  const base = it.sellPrice != null ? it.sellPrice : Math.floor((it.price || 0) / 2);
  const floor = it.floor || (typeof S !== "undefined" && S.player && S.player.floor) || 1;
  return scaledCol(base, floor, "sell");
}
function bossExtraGuaranteeCount(floor) {
  const f = _floor1026(floor);
  const st = BALANCE_1026.extraGuaranteeStages.find((x) => f >= x.min && f <= x.max);
  return st ? st.count : 0;
}
function bossGuaranteeDowngrades(floor) { const f = _floor1026(floor); return f >= 6 && f <= 10; }
function downgradeGuaranteedItem(itemId, floor) {
  const f = _floor1026(floor), it = ITEM_CONFIG[itemId];
  if (!it || !it.slot || !bossGuaranteeDowngrades(f) || rarityOfItem(itemId) !== "gold") return itemId;
  return "DROP_F" + f + "_PURPLE_" + it.slot;
}
function capGuaranteedRarityItem(itemId, floor) {
  const f = _floor1026(floor), it = ITEM_CONFIG[itemId];
  if (!it || !it.slot || !bossGuaranteeDowngrades(f) || rarityOfItem(itemId) !== "gold") return itemId;
  return "DROP_F" + f + "_PURPLE_" + it.slot;
}
function uniqueGuaranteedItem(itemId, floor, existingIds) {
  const f = _floor1026(floor), it = ITEM_CONFIG[itemId], existing = new Set(existingIds || []);
  if (!it || !it.slot || !existing.has(itemId)) return itemId;
  const slots = ["BOOTS", "GLOVES", "HELM", "OFFHAND", "ARMOR", "WEAPON", "ACCESSORY"];
  const rarity = rarityOfItem(itemId) === "gold" && !bossGuaranteeDowngrades(f) ? "GOLD" : "PURPLE";
  for (let i = 0; i < slots.length; i++) {
    const cand = "DROP_F" + f + "_" + rarity + "_" + slots[(f + i) % slots.length];
    if (!existing.has(cand)) return cand;
  }
  return itemId;
}
function bossLastAttackItemFor(floor, existingIds) {
  const f = _floor1026(floor);
  const base = downgradeGuaranteedItem(BOSS_CONFIG[f].lastAttackBonus.itemId, f);
  if (!(existingIds || []).includes(base)) return base;
  return uniqueGuaranteedItem(f >= 17 ? "DROP_F" + f + "_GOLD_ACCESSORY" : "DROP_F" + f + "_PURPLE_ACCESSORY", f, existingIds);
}
function equipmentOwnedCount(id) {
  if (typeof S === "undefined" || !S.player || !id) return 0;
  let n = S.player.bag && S.player.bag[id] || 0;
  const eqs = [S.player.equip];
  if (S.player.partnerId && S.player.charStates && S.player.charStates[S.player.partnerId]) eqs.push(S.player.charStates[S.player.partnerId].equip);
  for (const eq of eqs) if (eq) for (const slot in eq) if (eq[slot] === id) n++;
  return n;
}
function isDuplicateOrLowGold(id) {
  const it = ITEM_CONFIG[id];
  if (!it || !it.slot || rarityOfItem(id) !== "gold" || typeof S === "undefined" || !S.player) return false;
  if (equipmentOwnedCount(id) > 1) return true;
  if (it.floor && it.floor <= (S.player.floor || 1) - 3) return true;
  const curIds = [S.player.equip && S.player.equip[it.slot]];
  if (S.player.partnerId && S.player.charStates && S.player.charStates[S.player.partnerId] && S.player.charStates[S.player.partnerId].equip)
    curIds.push(S.player.charStates[S.player.partnerId].equip[it.slot]);
  const curPowers = curIds.filter(Boolean).map((x) => typeof equipPower === "function" ? equipPower(x) : 0);
  return curPowers.length > 0 && curPowers.every((p) => p >= (typeof equipPower === "function" ? equipPower(id) : 0));
}
function salvageYieldFor(id, opts) {
  const it = ITEM_CONFIG[id];
  if (!it || !it.slot) return [];
  const rk = rarityOfItem(id), rt = RARITY_TIERS[rk];
  if (rk === "gold") {
    const out = [{ matId: "MAT_LEGEND_CORE", count: 1 }];
    if ((opts && opts.duplicate) || isDuplicateOrLowGold(id)) out.push({ matId: "MAT_REFORGE_EMBRYO", count: 1 });
    else out.push({ matId: "ORE_MITHRIL", count: 2 });
    return out;
  }
  return [{ matId: rt.matId, count: rt.matCount }];
}
function salvageYieldText(id, opts) { return salvageYieldFor(id, opts).map((y) => ITEM_CONFIG[y.matId].name + " x" + y.count).join("＋"); }
function grantQuestRewardItem(itemId, label) {
  const it = ITEM_CONFIG[itemId];
  if (!it) return { converted: false, text: "" };
  if (it.slot && equipmentOwnedCount(itemId) > 0) {
    const yields = salvageYieldFor(itemId, { duplicate: true });
    for (const y of yields) addItem(y.matId, y.count);
    const text = it.name + "（已持有，轉拆解素材：" + salvageYieldText(itemId, { duplicate: true }) + "）";
    logMsg("drop", (label || "任務獎勵") + "去重：" + text);
    return { converted: true, text };
  }
  addItem(itemId, 1);
  logMsg("drop", "獲得 " + it.name);
  return { converted: false, text: it.name };
}
function beginBattle(kind) {
  if (typeof S === "undefined") return;
  if (!S._battleActive) {
    S._battleActive = true;
    S._battleKind = kind || "field";
    S._battleSeq = (S._battleSeq || 0) + 1;
    if (S.player) S.player.miracleBattleUsed = 0;
  }
  S._battleLastAggroAt = S.time || 0;
}
function endBattle() {
  if (typeof S === "undefined") return;
  S._battleActive = false;
  S._battleKind = null;
  if (S.player) S.player.miracleBattleUsed = 0;
}
function noteBattleAggro() { beginBattle(S.player && S.player.scene === "BOSS" ? "boss" : "field"); }
function miracleBattleState() {
  return { active: !!(typeof S !== "undefined" && S._battleActive), kind: typeof S !== "undefined" ? S._battleKind || null : null, used: typeof S !== "undefined" && S.player ? S.player.miracleBattleUsed || 0 : 0, limit: BALANCE_1026.miracle.perBattle, hpRatio: BALANCE_1026.miracle.hpRatio };
}
var SLOT_ITEMS_1022 = { OFFHAND: { id: "OFFHAND_SHIELD", name: "守護者盾牌", slot: "OFFHAND", def: 6, hpBonus: 40, price: 600 }, HELM: { id: "HELM_IRON", name: "鐵製頭盔", slot: "HELM", def: 4, hpBonus: 30, price: 500 }, GLOVES: { id: "GLOVES_LEATHER", name: "皮革護手", slot: "GLOVES", def: 2, str: 3, price: 400 }, BOOTS: { id: "BOOTS_TRAVEL", name: "旅人靴子", slot: "BOOTS", def: 2, hpBonus: 20, price: 400 } };
for (const _k in SLOT_ITEMS_1022)
  ITEM_CONFIG[SLOT_ITEMS_1022[_k].id] = SLOT_ITEMS_1022[_k];

/* 10-5-5 搭檔替換：舊 ID -> 新 ID（PARTNER_MERCHANT_AXE 明確保留，不在此表） */
var PARTNER_REPLACEMENT_1055 = {}; /* STEP8: 同上 */
/* STEP2: 舊存檔字串深層遷移表（道具/劇情/欄位/稱號 exact match；upgrades 鍵另做子字串） */
var BBH_LEGACY_STRING_MAP = {}; /* STEP8: 舊IP遷移表移除（Steam版無IP殘留；bbh存檔不受影響，JSON匯入保留） */
function bbhMigrateLegacyStrings(v, depth) {
  if (!v || typeof v !== "object" || (depth || 0) > 12) return v;
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { if (typeof v[i] === "string" && (BBH_LEGACY_STRING_MAP[v[i]] || PARTNER_REPLACEMENT_1055[v[i]])) v[i] = BBH_LEGACY_STRING_MAP[v[i]] || PARTNER_REPLACEMENT_1055[v[i]]; else bbhMigrateLegacyStrings(v[i], (depth || 0) + 1); } return v; }
  for (const k of Object.keys(v)) {
    let nk = BBH_LEGACY_STRING_MAP[k] || PARTNER_REPLACEMENT_1055[k] || k;
    if (nk === k && k.includes(":")) { for (const ok in BBH_LEGACY_STRING_MAP) if (nk.includes(ok)) nk = nk.split(ok).join(BBH_LEGACY_STRING_MAP[ok]); for (const ok in PARTNER_REPLACEMENT_1055) if (nk.includes(ok)) nk = nk.split(ok).join(PARTNER_REPLACEMENT_1055[ok]); }
    if (nk !== k) { if (!Object.prototype.hasOwnProperty.call(v, nk)) v[nk] = v[k]; delete v[k]; }
    const val = v[nk];
    if (typeof val === "string" && (BBH_LEGACY_STRING_MAP[val] || PARTNER_REPLACEMENT_1055[val])) v[nk] = BBH_LEGACY_STRING_MAP[val] || PARTNER_REPLACEMENT_1055[val];
    else bbhMigrateLegacyStrings(val, (depth || 0) + 1);
  }
  return v;
}
function migratePartnerIds1055(player) {
  if (!player || typeof player !== "object") return player;
  bbhMigrateLegacyStrings(player); /* STEP2 深層舊 ID/欄位遷移 */
  const mapId = (id) => PARTNER_REPLACEMENT_1055[id] || id;
  const mapArr = (arr) => Array.isArray(arr) ? [...new Set(arr.map(mapId))] : arr;
  player.unlockedChars = mapArr(player.unlockedChars);
  player.deadChars = mapArr(player.deadChars);
  if (player.leaderId) player.leaderId = mapId(player.leaderId);
  if (player.partnerId) player.partnerId = mapId(player.partnerId);
  for (const field of ["charStates", "bondStories"]) {
    const obj = player[field];
    if (obj && typeof obj === "object" && !Array.isArray(obj)) {
      for (const oldId in PARTNER_REPLACEMENT_1055) {
        const newId = PARTNER_REPLACEMENT_1055[oldId];
        if (Object.prototype.hasOwnProperty.call(obj, oldId)) {
          if (!Object.prototype.hasOwnProperty.call(obj, newId)) obj[newId] = obj[oldId];
          delete obj[oldId];
        }
      }
    }
  }
  if (player.storyLines && typeof player.storyLines === "object") {
    for (const k in player.storyLines) {
      const v = player.storyLines[k];
      if (v && typeof v === "object" && v.charId) v.charId = mapId(v.charId);
    }
  }
  if (player.upgrades && typeof player.upgrades === "object") {
    for (const k of Object.keys(player.upgrades)) {
      const parts = k.split(":");
      if (parts.length >= 3 && PARTNER_REPLACEMENT_1055[parts[0]]) {
        const nk = [PARTNER_REPLACEMENT_1055[parts[0]], ...parts.slice(1)].join(":");
        if (!Object.prototype.hasOwnProperty.call(player.upgrades, nk)) player.upgrades[nk] = player.upgrades[k];
        delete player.upgrades[k];
      }
    }
  }
  return player;
}

export { ENABLE_DV_GM, DV_GM_DEV_KEY, dvGmEnabled, CONFIG, VERSION_INFO, CAPE_COLORS, ONBOARDING_FLOW, FLOOR_CONFIG, MONSTER_CONFIG, BOSS_CONFIG, ITEM_CONFIG, UPGRADE_CONFIG, VFX_CONFIG, VFX_SKILL_OF, VFX_ULT_OF, MIN_RECOVERY_TIME, MAX_MOVE_SPEED, SPEED_MULT, WEAPON_TYPES, WEAPON_TYPE_OF, LOOT_TABLES, RABBIT_CFG, CHARACTER_ROSTER, PARTNER_REPLACEMENT_1055, migratePartnerIds1055, SHOP_CONFIG, EQUIP_FLOOR, SIGNATURE_GEAR, BOSS_DROPS, NPC_INFO_QUEST_CONFIG, NPC_CONFIG, CHAR_STYLE, MAIN_QUESTS, STORY_LOG_CONFIG, mergeStoryChapters, CHAT_CONFIG, TOWER_MASTER_GUIDE_STEPS, ASSET_CONFIG, LANDMARK_LAYOUT, TOWER_MASTER_OPENING_LINES, DIALOGUE_PORTRAITS, DIALOGUE_PORTRAIT_ALIASES, TUTORIAL_Q0, TOWER_MASTER_OPENING_FOCUS, INITIAL_QUEST_GUIDE, SCENE_CONFIG, TOWN_THEMES, townThemeForFloor, BIOME_1045, biomeGroup1045, biomeForFloor1045, shade1045, rgba1045, TOWN_RIVER_1041, TOWN_SCALE_1066, townScale1066, townConfig1066, townRiverBridges1066, townRiverCenterY1041, townBridgeAt1041, townRiverAt1041, townSolidRadius1041, RADIAL_TOWN_1065, townRingBridgeAt1065, townRingCanalAt1065, townRadialRoadAt1065, FIELD_SHAPE_1065, fieldRiverCenterX1065, fieldRiverBridgeAt1065, fieldRiverAt1065, fieldShapeBlocked1065, fieldPathAt1065, FLOOR_THEMES, STORY_SCRIPTS, FLOOR_STORY_THEMES, MEDAL_CONFIG, CHARACTER_STORY_LINES, EQUIP_SLOTS, EQUIP_SLOT_NAMES, RARITY_TIERS, POTION_TIERS_1023, RARITY_KEYS_1025, rarityWeightsFor, rollRarity, DROP_GEAR_SLOTS_1025, rollEquipmentDrop, equipmentDropChance, forgeTierFor, forgeMatDropsForFloor, upgradeKey, getUpgradeLv, setUpgradeLv, rarityOfItem, BALANCE_1026, ACH_CATS_103, ACH_DEFS_103, ACH_MAT_103, achEnsure, achStat, achBump, achMax, achUnlockedCount, achGrantReward, QUEST_STATES_1033, questStateOf, GATHER_SIDE_IDS_1033, PATROL_SIDE_IDS_1033, questSets1033, achSyncDerived, _achChecking103, achCheck, achEvent, achBossHit, achNightClearAt, achRegistryCheck103, openAchievements, _floor1026, colMultiplierFor, scaledCol, questRewardCol, sellPriceFor, bossExtraGuaranteeCount, bossGuaranteeDowngrades, downgradeGuaranteedItem, capGuaranteedRarityItem, uniqueGuaranteedItem, bossLastAttackItemFor, equipmentOwnedCount, isDuplicateOrLowGold, salvageYieldFor, salvageYieldText, grantQuestRewardItem, beginBattle, endBattle, noteBattleAggro, miracleBattleState, SLOT_ITEMS_1022, CHARACTER_STORIES, SIDE_QUESTS, STORY_ID_ALIAS_374 };

/* 2-2 2026-12-30 16:52 槽位對齊（內部ID保留存檔相容）：player_00男主/heroine_01波琳/02艾比/03艾莉兒/04緹娜/05艾利/06艾波/07薇琪/pet_01嘟嘟常駐/星璃支線NPC/npc_architect_f黑咲玲奈 */
var SLOT_MAP_2_1 = { player_00:"NOVICE", heroine_01:"PARTNER_BLACK_BLADE", heroine_02:"PARTNER_RAPIER", heroine_03:"PARTNER_SMITH", heroine_04:"PARTNER_MERCHANT_AXE", heroine_05:"PARTNER_03", heroine_06:"PARTNER_TAMER", heroine_07:"PARTNER_KATANA", pet_01:"MASCOT.tangtang", side_npc_xingli:"PARTNER_GUIDE", npc_architect_f:"ADMIN" };

// 10-5-7（承接 10-5-6；原 10-5-3R）
// gameplay_core.js — 玩法系統（根目錄）：移動/戰技/怪物領主 AI/換位/任務/經濟/鍛造/GM（由 10-5-3 託管單檔 bundle gameplay_core 區段拆出，數值不改）。

import { NPC_INFO_QUEST_CONFIG, BALANCE_1026, BOSS_CONFIG, BOSS_DROPS, CHARACTER_ROSTER, CHARACTER_STORIES, CHARACTER_STORY_LINES, CONFIG, FLOOR_THEMES, ITEM_CONFIG, LANDMARK_LAYOUT, LOOT_TABLES, MAIN_QUESTS, MAX_MOVE_SPEED, MEDAL_CONFIG, MIN_RECOVERY_TIME, MONSTER_CONFIG, NPC_CONFIG, POTION_TIERS_1023, RABBIT_CFG, RARITY_TIERS, SCENE_CONFIG, SHOP_CONFIG, SIDE_QUESTS, SIGNATURE_GEAR, SPEED_MULT, STORY_SCRIPTS, TOWN_RIVER_1041, townConfig1066, townScale1066, townRiverBridges1066, TUTORIAL_Q0, UPGRADE_CONFIG, VFX_CONFIG, VFX_SKILL_OF, VFX_ULT_OF, WEAPON_TYPES, WEAPON_TYPE_OF, achBossHit, achEvent, beginBattle, biomeForFloor1045, bossExtraGuaranteeCount, bossGuaranteeDowngrades, bossLastAttackItemFor, capGuaranteedRarityItem, downgradeGuaranteedItem, endBattle, equipmentDropChance, forgeMatDropsForFloor, forgeTierFor, getUpgradeLv, grantQuestRewardItem, noteBattleAggro, questRewardCol, questStateOf, rarityOfItem, rarityWeightsFor, rollEquipmentDrop, salvageYieldFor, salvageYieldText, scaledCol, sellPriceFor, setUpgradeLv, townRiverCenterY1041, townSolidRadius1041, fieldRiverAt1065, fieldShapeBlocked1065, FIELD_SHAPE_1065, fieldRiverCenterX1065, townThemeForFloor, uniqueGuaranteedItem, dvGmEnabled } from './data/index.js?v=step8-1230';
import { S, SoundSynth, TileAssets, angDiff, clamp, dist, fogActive, hasLOS, hash2, joyVec, keys, line, mouseWorld, moveEntity, mulberry, save, screenToWorld, trapPhaseAt, walkable } from './engine_core.js?v=step8-1230';
import { closePanel, ensureSprintButton, logMsg, npcLines, openEquipShop, openForge, openGate, openItemShop, openNpcHub, openShop, openSquad, openStoryModal, dlgHeroSideHtml365, rarityOf, requestFloor, showLocationWatermark, showPanel, start黑咲玲奈Guide, shopkeeperWink105, syncBbhMenuLocks, updatePatch6UI, showBossClear1064 } from './ui_core.js?v=step8-1230';

function vfxForSkill(slot) {
  const wt = WEAPON_TYPE_OF[S.player.equip.WEAPON] || "SWORD";
  return VFX_CONFIG.SKILL_VFX[VFX_SKILL_OF[wt][slot - 1]];
}
function spawnSkillVfx(cfg) {
  if (!cfg)
    return;
  S.player._vfxCfg = cfg;
  S.vfxFx.push({ x: S.player.x, y: S.player.y, face: S.player.face, cfg, t: 0, dur: 0.38 });
  if (S.vfxFx.length > 24)
    S.vfxFx.shift();
}
function weaponGlowColor() {
  const lv = weaponUpgradeLv(), g = VFX_CONFIG.SYSTEM_VFX.WEAPON_GLOW_TIERS;
  return lv >= 13 ? "#ffd76a" : lv >= 10 ? g.TIER_10 : lv >= 7 ? g.TIER_7 : lv >= 4 ? g.TIER_4 : null;
}
function weaponMaxUpgradeLv(wid) {
  if (wid === "WPN_BLACK_BLADE" && S.player && S.player.blackBladePlus20)
    return 20;
  return wid === UPGRADE_CONFIG.holyWeaponId ? UPGRADE_CONFIG.holyMaxLevel : UPGRADE_CONFIG.maxLevel;
}
function updateVfx(dt) {
  for (const f of S.vfxFx)
    f.t += dt;
  S.vfxFx = S.vfxFx.filter((f) => f.t < f.dur);
  S.switchFlashT = Math.max(0, S.switchFlashT - dt);
}
function weaponType() {
  return WEAPON_TYPES[WEAPON_TYPE_OF[S.player.equip.WEAPON] || "SWORD"];
}
function leader() {
  return CHARACTER_ROSTER[S.player.leaderId] || CHARACTER_ROSTER.NOVICE;
}
function equipOfChar(charId) {
  if (!charId || !S.player)
    return { WEAPON: null, ARMOR: null, ACCESSORY: null };
  if (charId === S.player.leaderId)
    return S.player.equip;
  const cs = S.player.charStates && S.player.charStates[charId];
  return cs && cs.equip || { WEAPON: null, ARMOR: null, ACCESSORY: null };
}
function signatureActive(charId) {
  const sig = SIGNATURE_GEAR[charId];
  if (!sig || !S.player)
    return false;
  if (charId !== S.player.leaderId && charId !== S.player.partnerId)
    return false;
  return equipOfChar(charId)[sig.slot] === sig.itemId;
}
function activeSignatures() {
  return [S.player.leaderId, S.player.partnerId].filter((id) => id && signatureActive(id)).map((id) => ({ charId: id, charName: CHARACTER_ROSTER[id].name, ...SIGNATURE_GEAR[id] }));
}
function skillDamageMult() {
  return signatureActive("PARTNER_BLACK_BLADE") ? 1.25 : 1;
}
function equipPower(id) {
  const it = ITEM_CONFIG[id];
  if (!it || !it.slot)
    return 0;
  if (it.slot === "WEAPON")
    return Math.round((it.atk || 0) * (1 + UPGRADE_CONFIG.atkPerLevelPct * getUpgradeLv("leader", "WEAPON", id)));
  if (it.slot !== "ACCESSORY")
    return Math.round((it.def || 0) * 8 + (it.hpBonus || 0) / 10 + (it.str || 0) * 6);
  return Math.round((it.str || 0) * 6 + ({ ACC_WIND_BOOTS: 30, ACC_SHADOW_EMBLEM: 40, ACC_TANGTANG_AMULET: 50 }[id] || 0));
}
function isUpgradeEquip(id, charId) {
  const it = ITEM_CONFIG[id];
  if (!it || !it.slot)
    return false;
  const cur = equipOfChar(charId || S.player.leaderId)[it.slot];
  if (cur === id)
    return false;
  return equipPower(id) > (cur ? equipPower(cur) : 0);
}
function itemDesc(id) {
  const it = ITEM_CONFIG[id];
  if (!it)
    return "";
  const special = { ACC_WIND_BOOTS: "移動速度+10%", ACC_SHADOW_EMBLEM: "暴擊率+20%", ACC_BERSERKER_CHARM: "攻擊+10%", ARMOR_COAT_OF_MIDNIGHT: "暴擊率+8%", POTION_HP_SMALL: "固定回復 200 HP（搭檔力竭時改為復活搭檔50% HP）", POTION_HP_MID: "固定回復 1200 HP（搭檔力竭時改為復活搭檔50% HP）", POTION_HP_LARGE: "固定回復 2500 HP（搭檔力竭時改為復活搭檔50% HP）", POTION_HP_ELIXIR: "固定回復 4000 HP（搭檔力竭時改為復活搭檔50% HP）", MAT_LEGEND_CORE: "金色（傳說）裝備強化材料，F16–F20 掉落／拆解金裝取得；重複或低裝等金裝另得重鑄胚子", CRYSTAL_TELEPORT: "傳送回城鎮（領主房禁用）", CRYSTAL_ANTIDOTE: "解除中毒", POTION_ATK_BUFF: "攻擊+25%，持續30秒", REVIVE_CRYSTAL: "死亡時自動消耗，以20% HP復活（單場戰鬥上限1次）", REVIVE_CRYSTAL_NORMAL: "7層以上死亡當下彈窗使用，滿血復活", REVIVE_CRYSTAL_ADVANCED: "城鎮編隊所事後復活已陣亡夥伴", RAGOUT_RABBIT_MEAT: "食用永久HP+50，或商店出售2000 金幣", PROTECT_STONE: "武器強化失敗時抵銷降級", MAT_REFORGE_EMBRYO: "重複／低裝等金裝拆解取得；鍛造勾選保護時可代保護石抵銷降級", ema_blank_2027: "祈願少女支線〈星祭之夜的約定〉任務道具:寫下新年願望的空白繪馬,不可販賣" };
  let d = [];
  if (it.atk)
    d.push("ATK " + it.atk);
  if (it.def)
    d.push("DEF " + it.def);
  if (it.hpBonus)
    d.push("HP上限+" + it.hpBonus);
  if (it.str)
    d.push("STR+" + it.str);
  if (special[id])
    d.push(special[id]);
  for (const cid in SIGNATURE_GEAR)
    if (SIGNATURE_GEAR[cid].itemId === id)
      d.push("【" + CHARACTER_ROSTER[cid].name + "專屬・" + SIGNATURE_GEAR[cid].name + "】" + SIGNATURE_GEAR[cid].desc);
  if (it.slot)
    d.push("綜合戰力 " + equipPower(id));
  return d.join("／") || "素材／消耗品";
}
function healFullParty(reason) {
  if (!S.player)
    return false;
  syncPartner();
  S.player.hp = maxHp();
  S.player.poison = 0;
  S.player.stun = 0;
  S.player.slowT = 0;
  if (S.partner) {
    S.partner.hp = partnerMaxHp();
    S.partner.down = false;
    S.player._partnerHp = S.partner.hp;
    S.player._partnerDown = false;
  }
  if (S.player.charStates) {
    for (const id in S.player.charStates)
      S.player.charStates[id].hpRatio = 1;
  }
  floater(S.player, "✚ FULL HEAL", FLOATER_1043.colors.heal, "heal"); /* 10-4-3：回血翠綠 */
  if (S.partner)
    floater(S.partner, "✚ FULL HEAL", FLOATER_1043.colors.heal, "heal");
  spawnSkillVfx({ trailColor: "#3ddc5a", coreColor: "#bfffc9", hitstopSec: 0, shakeIntensity: 0 });
  if (SoundSynth.playHeal)
    SoundSynth.playHeal();
  return true;
}
function bossReqLevel(floor) {
  return floor * 4 - 2;
}
function partnerMaxHp() {
  const c = CHARACTER_ROSTER[S.player.partnerId];
  return c ? Math.ceil((c.baseHp + (S.player.level - 1) * 30) * 2.5 * (newYearEquipped35() ? 1.05 : 1)) : 0; /* 3-5 新年套裝搭檔HP+5% */
}
function ensureTeamState() {
  const p = S.player;
  if (!p)
    return false;
  if (p.teamUnlocked == null)
    p.teamUnlocked = !!(p.partnerId || p.bossCleared && p.bossCleared[3] || (p.unlocked || 1) > 3 || p.mainQuests && p.mainQuests[3] && p.mainQuests[3].state === "done");
  if (!p.teamUnlocked && (p.bossCleared && p.bossCleared[3] || p.mainQuests && p.mainQuests[3] && p.mainQuests[3].state === "done"))
    p.teamUnlocked = true;
  return !!p.teamUnlocked;
}
var TEAM_LOCK_TEXT = "組隊/換位將於第 3 層記憶守護者事件後開放（F1-F2 單人冒險；艾比 PARTNER_RAPIER 於 F2 迷宮相遇、艾莉兒 PARTNER_SMITH 於 F3 野外相遇，F3 後正式編隊）";
function unlockChar(id, msg) {
  if (!CHARACTER_ROSTER[id])
    return false;
  S.player.unlockedChars = S.player.unlockedChars || ["NOVICE"];
  if (S.player.unlockedChars.includes(id))
    return false;
  S.player.unlockedChars.push(id);
  /* 10-3-1 成就專攻修復：新解鎖角色立即初始化 charStates，編入搭檔後雙人裝備不崩 */
  S.player.charStates = S.player.charStates || {};
  if (!S.player.charStates[id])
    S.player.charStates[id] = { hpRatio: 1, equip: { WEAPON: null, OFFHAND: null, HELM: null, ARMOR: null, GLOVES: null, BOOTS: null, ACCESSORY: null } };
  S.bannerColor = null;
  S.banner = "【劇情】" + msg + " 解鎖角色：" + CHARACTER_ROSTER[id].name + "！" + (ensureTeamState() ? "回城按P或編隊鈕編隊" : "（" + TEAM_LOCK_TEXT + "）");
  S.bannerT = 6;
  save(true);
  return true;
}
function syncPartner() {
  if (!ensureTeamState()) {
    S.partner = null;
    return;
  }
  if (!S.player.partnerId || S.player.partnerId === S.player.leaderId || (S.player.deadChars || []).includes(S.player.partnerId)) {
    if (S.player.partnerId === S.player.leaderId)
      S.player.partnerId = null;
    S.partner = null;
    return;
  }
  if (!S.partner || S.partner.id !== S.player.partnerId)
    S.partner = { id: S.player.partnerId, x: S.player.x + 1, y: S.player.y, hp: S.player._partnerHp != null ? clamp(S.player._partnerHp, 0, partnerMaxHp()) : partnerMaxHp(), face: 0, atkCd: 0, flash: 0, down: !!S.player._partnerDown, z: 0, stuckT: 0 };
  if (S.player.scene === "TOWN") {
    S.partner.hp = partnerMaxHp();
    S.partner.down = false;
    S.player._partnerHp = S.partner.hp;
    S.player._partnerDown = false;
  }
}
function ensureCharStates() {
  const p = S.player;
  p.charStates = p.charStates || {};
  for (const id of [p.leaderId, p.partnerId]) {
    if (!id)
      continue;
    if (!p.charStates[id])
      p.charStates[id] = { hpRatio: 1, equip: id === p.leaderId ? Object.assign({}, p.equip) : { WEAPON: null, ARMOR: null, ACCESSORY: null } };
    if (!p.charStates[id].equip)
      p.charStates[id].equip = id === p.leaderId ? Object.assign({}, p.equip) : { WEAPON: null, ARMOR: null, ACCESSORY: null };
  }
  return p.charStates;
}
function syncCharState() {
  const p = S.player;
  ensureCharStates();
  p.charStates[p.leaderId] = { hpRatio: clamp(p.hp / maxHp(), 0, 1), equip: Object.assign({}, p.equip) };
  if (p.partnerId)
    p.charStates[p.partnerId] = { hpRatio: S.partner ? clamp(S.partner.hp / Math.max(1, partnerMaxHp()), 0, 1) : (p.charStates[p.partnerId] && p.charStates[p.partnerId].hpRatio) != null ? p.charStates[p.partnerId].hpRatio : 1, equip: p.charStates[p.partnerId] && p.charStates[p.partnerId].equip || { WEAPON: null, ARMOR: null, ACCESSORY: null } };
  return p.charStates;
}
function _preferredWeaponId(charId) {
  const wt = CHARACTER_ROSTER[charId].preferredWeapon;
  const owned = Object.keys(WEAPON_TYPE_OF).filter((id) => WEAPON_TYPE_OF[id] === wt && S.player.bag[id] > 0);
  if (owned.length)
    return owned.sort((a, b) => (ITEM_CONFIG[b].atk || 0) - (ITEM_CONFIG[a].atk || 0))[0];
  return { SWORD: "WPN_TRAINING_SWORD", RAPIER: "WPN_KNIGHT_RAPIER", AXE: "WPN_HEAVY_BATTLEAXE", KATANA: "WPN_YOKAI_KATANA" }[wt] || "WPN_TRAINING_SWORD";
}
function trySwap() {
  const rej = (m) => {
    S.bannerColor = null;
    S.banner = m;
    S.bannerT = 2;
    return false;
  };
  if (S.player.dead || S.paused)
    return false;
  if (S.player.scene === "TOWN")
    return rej("換位只能在野外/迷宮/領主房使用");
  if (!ensureTeamState())
    return rej("\uD83D\uDD12 " + TEAM_LOCK_TEXT);
  if (!S.player.partnerId)
    return rej("尚無搭檔：解鎖角色後回城按P或編隊鈕編隊");
  if (!S.partner || S.partner.down || S.partner.hp <= 0)
    return rej("搭檔力竭中，回城或使用回復藥水可復活（Q 已鎖定）");
  if ((S.player.switchCd || 0) > 0)
    return rej("換位冷卻中 " + S.player.switchCd.toFixed(1) + "秒");
  if (S.player.stun > 0 || S.player.state !== "idle")
    return rej("戰技硬直中無法 換位（防取消硬直）");
  if (!walkable(S.partner.x, S.partner.y) || !walkable(S.player.x, S.player.y) || !hasLOS(S.player, S.partner))
    return rej("換位失敗：目標位置不可站立或隔牆");
  syncCharState();
  const oldLeader = S.player.leaderId, newLeader = S.player.partnerId;
  const oldHpRatio = clamp(S.player.hp / maxHp(), 0, 1), newHpRatio = clamp(S.partner.hp / Math.max(1, partnerMaxHp()), 0, 1);
  const px = S.player.x, py = S.player.y, pf = S.player.face;
  S.player.x = S.partner.x;
  S.player.y = S.partner.y;
  S.player.face = S.partner.face;
  S.partner.x = px;
  S.partner.y = py;
  S.partner.face = pf;
  S.player.leaderId = newLeader;
  S.player.partnerId = oldLeader;
  S.partner.id = oldLeader;
  const cs = ensureCharStates();
  S.player.equip = Object.assign({ WEAPON: null, ARMOR: null, ACCESSORY: null }, cs[newLeader] && cs[newLeader].equip || {});
  if (WEAPON_TYPE_OF[S.player.equip.WEAPON] !== CHARACTER_ROSTER[newLeader].preferredWeapon) {
    const wid = _preferredWeaponId(newLeader);
    if (S.player.bag[wid] > 0) {
      addItem(wid, -1);
      if (S.player.equip.WEAPON)
        addItem(S.player.equip.WEAPON, 1);
      S.player.equip.WEAPON = wid;
    }
  }
  S.player.hp = Math.max(1, Math.round(maxHp() * newHpRatio));
  S.partner.hp = Math.max(1, Math.round(partnerMaxHp() * oldHpRatio));
  S.partner.down = false;
  S.player._partnerHp = S.partner.hp;
  S.player._partnerDown = false;
  S.player.switchCd = 10;
  achEvent("switch", {});
  SoundSynth.playSwap();
  S.player.iframes = Math.max(S.player.iframes, 1.2);
  S.partner.iframes = 1.2;
  S.player.swing = 0.4;
  S.player.swingKind = "skill2";
  const c = CHARACTER_ROSTER[newLeader], sk = c.switchSkill;
  S.switchFlashT = VFX_CONFIG.SYSTEM_VFX.SWITCH_FLASH.duration;
  floater(S.player, "SWITCH!! " + sk.name, VFX_CONFIG.SYSTEM_VFX.SWITCH_FLASH.color);
  floater(S.partner, "✦", "#ffd76a");
  S.bannerColor = null;
  S.banner = "SWITCH! 控制權互換 → " + c.name + " " + sk.name;
  S.bannerT = 2.5;
  for (const m of [...S.monsters])
    if (m.hp > 0 && dist(S.player, m) <= 2.6 && hasLOS(S.player, m))
      hitMonster(m, Math.round(playerAtk() * sk.mult * 0.4), true, 0.3);
  if (sk.buff === "atk")
    S.player.buffAtkT = 5;
  if (sk.buff === "crit")
    S.player.buffCritT = 5;
  if (sk.buff === "shield") {
    S.player.buffShieldT = 4;
    S.player.tauntT = 4;
  }
  if (sk.buff === "allStats") {
    S.player.buffAllT = 8;
    floater(S.player, "全屬性 +15%（8秒）", "#b8a8ff");
  }
  if (sk.buff === "heal") { const _hb1043 = S.player.hp; S.player.hp = Math.min(maxHp(), S.player.hp + maxHp() * (signatureActive("PARTNER_TAMER") ? 0.3 : 0.15)); healFloater1043(S.player, S.player.hp - _hb1043); } /* 10-4-3 */
  if (sk.buff === "flame") {
    S.player.buffAtkT = 6;
    for (const m of [...S.monsters])
      if (m.hp > 0 && dist(S.player, m) <= 3.2)
        m.burnT = 3;
    floater(S.player, "迴旋槍陣！灼燒周圍敵人", "#ff9a3d");
  }
  if (sk.buff === "dragonHeal") {
    const _dbl = signatureActive("PARTNER_TAMER");
    S.player.hot = Math.max(S.player.hot || 0, (_dbl ? 4 : 2) * (bondDone("PARTNER_TAMER") ? 1.25 : 1));
    floater(S.player, "疾風撲擊！持續回復 HP" + (_dbl ? "（嘟嘟的祝福：治療翻倍）" : ""), "#7be495");
  }
  S.player._partnerSamuraiFirstStrike = newLeader === "PARTNER_KATANA" && signatureActive("PARTNER_KATANA");
  if (S.player._partnerSamuraiFirstStrike)
    floater(S.player, "【極速居合】首擊必暴2.5倍", "#ffd76a");
  syncCharState();
  updatePatch6UI();
  save(true);
  return true;
}
function tryUlt(keyboard) {
  const rej = (m) => {
    S.bannerColor = null;
    S.banner = m;
    S.bannerT = 2;
    return false;
  };
  if (S.player.dead || S.paused)
    return false;
  if ((S.player.ultCd || 0) > 0)
    return rej("奧義冷卻中 " + S.player.ultCd.toFixed(1) + "秒");
  if (S.player.stun > 0 || S.player.state !== "idle")
    return rej("目前狀態無法施放奧義");
  const u0 = leader().ult;
  let u = S.player.leaderId === "PARTNER_BLACK_BLADE" && S.player.starburst16 ? Object.assign({}, u0, { hits: 16, name: "黑刀・破界連斬（16連斬完全體）" }) : S.player.leaderId === "PARTNER_BLACK_BLADE" && S.player.dualBlades ? Object.assign({}, u0, { hits: 12, name: "黑刀流奧義．蒼星連流擊" }) : Object.assign({}, u0);
  if (signatureActive("PARTNER_BLACK_BLADE"))
    u.hits += 2;
  S.player.ultCd = u.cd;
  achEvent("ult", {});
  SoundSynth.playSkill();
  if (keyboard)
    aimNearest();
  spawnSkillVfx(VFX_CONFIG.SKILL_VFX[VFX_ULT_OF[S.player.leaderId] || "ULT_STARBURST_STREAM"]);
  S.player.swing = 0.4;
  S.player.swingKind = "skill2";
  S.player.state = "sonicStun";
  S.player.t = getComputedStats().recovery;
  floater(S.player, u.name + "!", "#ffd76a");
  let hitAny = false;
  for (let h = 0;h < u.hits; h++)
    for (const m of [...S.monsters])
      if (m.hp > 0 && dist(S.player, m) <= u.range + 0.000000001 && hasLOS(S.player, m) && angDiff(Math.atan2(m.y - S.player.y, m.x - S.player.x), S.player.face) <= u.angle + 0.000000001) {
        hitAny = true;
        hitMonster(m, Math.round(playerAtk() * u.mult * (u.crit ? 1.5 : 1)), true, h === u.hits - 1 ? weaponType().knockback : 0, !!u.crit, h === u.hits - 1);
        if (u.stun && !m.isBoss)
          m.stunT = Math.max(m.stunT || 0, u.stun);
      }
  for (let h = 0;h < u.hits; h++)
    for (const d of dummiesInArc(u.range, u.angle)) {
      hitAny = true;
      hitDummy(d, Math.round(playerAtk() * u.mult * (u.crit ? 1.5 : 1)), true);
    }
  if (u.heal && hitAny) { const _hb1043 = S.player.hp; S.player.hp = Math.min(maxHp(), S.player.hp + maxHp() * u.heal); healFloater1043(S.player, S.player.hp - _hb1043); } /* 10-4-3 */
  save(true);
  return true;
}
function partnerPathStep(dt) {
  if (!S.map.walls)
    return false;
  const sx = Math.floor(S.partner.x), sy = Math.floor(S.partner.y), tx = Math.floor(S.player.x), ty = Math.floor(S.player.y);
  if (sx === tx && sy === ty)
    return false;
  const prev = {}, q = [[sx, sy]];
  prev[sx + "," + sy] = null;
  while (q.length) {
    const [x, y] = q.shift();
    if (x === tx && y === ty)
      break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + "," + ny;
      if (nx >= 0 && ny >= 0 && ny < S.map.h && nx < S.map.w && S.map.walls[ny][nx] === 0 && !(k in prev)) {
        prev[k] = [x, y];
        q.push([nx, ny]);
      }
    }
  }
  if (!(tx + "," + ty in prev))
    return false;
  let cur = [tx, ty], path = [cur];
  while (prev[cur[0] + "," + cur[1]]) {
    cur = prev[cur[0] + "," + cur[1]];
    path.push(cur);
  }
  path.reverse();
  const nxt = path[Math.min(1, path.length - 1)], gx = nxt[0] + 0.5, gy = nxt[1] + 0.5, a = Math.atan2(gy - S.partner.y, gx - S.partner.x);
  S.partner.face = a;
  moveEntity(S.partner, Math.cos(a) * 5.1 * dt, Math.sin(a) * 5.1 * dt);
  return true;
}
function updatePartner(dt) {
  syncPartner();
  if (!S.partner)
    return;
  S.partner.flash = Math.max(0, (S.partner.flash || 0) - dt);
  S.partner.atkCd -= dt;
  S.partner.swing = Math.max(0, (S.partner.swing || 0) - dt);
  S.partner.iframes = Math.max(0, (S.partner.iframes || 0) - dt);
  if (S.partner.down || S.player.dead)
    return;
  const d = dist(S.player, S.partner);
  if (d > 8) {
    S.partner.x = S.player.x + 1;
    S.partner.y = S.player.y;
    if (!walkable(S.partner.x, S.partner.y)) {
      S.partner.x = S.player.x;
      S.partner.y = S.player.y;
    }
    S.partner.stuckT = 0;
    return;
  }
  const bossWind = S.monsters.find((m) => m.hp > 0 && m.isBoss && m.windup);
  if (bossWind && S.player.scene !== "TOWN" && dist(S.partner, bossWind) < 7.5) {
    const sk = bossWind.windup.sk;
    if (sk.telegraphType === "FULL" && bossWind.safeZone) {
      const a = Math.atan2(bossWind.safeZone.y - S.partner.y, bossWind.safeZone.x - S.partner.x);
      moveEntity(S.partner, Math.cos(a) * 5.7 * dt, Math.sin(a) * 5.7 * dt);
    } else {
      const base = Math.atan2(S.partner.y - bossWind.y, S.partner.x - bossWind.x);
      const a = base + 0.6;
      moveEntity(S.partner, Math.cos(a) * 5.7 * dt, Math.sin(a) * 5.7 * dt);
    }
    S.player._partnerHp = S.partner.hp;
    return;
  }
  const danger = S.monsters.find((m) => m.hp > 0 && m.windup && partnerInTelegraph(m, m.windup.sk));
  if (danger && S.player.scene !== "TOWN") {
    const sk = danger.windup.sk;
    if (sk.telegraphType === "FULL" && danger.safeZone) {
      const a = Math.atan2(danger.safeZone.y - S.partner.y, danger.safeZone.x - S.partner.x);
      S.partner.face = a;
      moveEntity(S.partner, Math.cos(a) * 5.7 * dt, Math.sin(a) * 5.7 * dt);
    } else {
      const base = Math.atan2(S.partner.y - danger.y, S.partner.x - danger.x);
      const a = sk.telegraphType === "CONE" ? base + Math.PI / 2 : base;
      moveEntity(S.partner, Math.cos(a) * 5.7 * dt, Math.sin(a) * 5.7 * dt);
    }
    S.player._partnerHp = S.partner.hp;
    return;
  }
  const wt = WEAPON_TYPES[CHARACTER_ROSTER[S.partner.id].preferredWeapon];
  const target = S.monsters.filter((m) => m.hp > 0 && !m.isRabbit && hasLOS(S.partner, m) && dist(m, S.player) <= 5.5 && !(m.isBoss && S.time - (S.player._lastBossHit || -99) > 6)).sort((a, b) => dist(S.partner, a) - dist(S.partner, b))[0];
  if (S.player.scene !== "TOWN" && target && dist(S.partner, target) < 6 && d <= 5) {
    S.partner.face = Math.atan2(target.y - S.partner.y, target.x - S.partner.x);
    if (dist(S.partner, target) > wt.range * 0.85)
      moveEntity(S.partner, Math.cos(S.partner.face) * 4.8 * dt, Math.sin(S.partner.face) * 4.8 * dt);
    else if (S.partner.atkCd <= 0) {
      S.partner.atkCd = wt.atkCd;
      S.partner.swing = 0.18;
      for (const m of [...S.monsters])
        if (m.hp > 0 && !m.isRabbit && !(m.isBoss && S.time - (S.player._lastBossHit || -99) > 6) && dist(S.partner, m) <= wt.range + 0.000000001 && hasLOS(S.partner, m) && angDiff(Math.atan2(m.y - S.partner.y, m.x - S.partner.x), S.partner.face) <= wt.angle + 0.000000001)
          hitMonster(m, Math.max(1, Math.round(playerAtk() * 0.4 * (wt.normalCoef || 1) * (m.isBoss && S.time - (S.player._lastBossHit || -99) > 6 ? 0.2 : 1))), false, wt.knockback, true);
    }
  } else if (d > 1.4) {
    const ox = S.partner.x, oy = S.partner.y;
    const _bank1041 = (e) => Math.sign(e.y - townRiverCenterY1041(e.x, S.player.floor)); /* 10-6-6 F1 河道 x2 */
    if (S.player.scene === "TOWN" && _bank1041(S.partner) !== _bank1041(S.player) && Math.abs(S.partner.y - townRiverCenterY1041(S.partner.x, S.player.floor)) > 0.4 * townScale1066(S.player.floor)) { /* 10-4-1：搭檔跨岸先走橋面路點，不涉水不卡岸 */
      const _b1041 = townRiverBridges1066(S.player.floor).slice().sort((a, b) => Math.abs(a.x - S.partner.x) + Math.abs(a.x - S.player.x) - (Math.abs(b.x - S.partner.x) + Math.abs(b.x - S.player.x)))[0];
      const _a1041 = Math.atan2(townRiverCenterY1041(_b1041.x, S.player.floor) - S.partner.y, _b1041.x - S.partner.x);
      S.partner.face = _a1041;
      moveEntity(S.partner, Math.cos(_a1041) * 5.1 * dt, Math.sin(_a1041) * 5.1 * dt);
    } else if (!partnerPathStep(dt)) {
      const a = Math.atan2(S.player.y - S.partner.y, S.player.x - S.partner.x);
      S.partner.face = a;
      moveEntity(S.partner, Math.cos(a) * 5.1 * dt, Math.sin(a) * 5.1 * dt);
      if (Math.hypot(S.partner.x - ox, S.partner.y - oy) < 3.4 * dt * 0.3)
        moveEntity(S.partner, -Math.sin(a) * 5.1 * dt, Math.cos(a) * 5.1 * dt);
    }
    if (Math.hypot(S.partner.x - ox, S.partner.y - oy) < 0.01 && d > 3) {
      S.partner.stuckT = (S.partner.stuckT || 0) + dt;
      if (S.partner.stuckT > 3) {
        S.partner.x = S.player.x + 1;
        S.partner.y = S.player.y;
        if (!walkable(S.partner.x, S.partner.y)) {
          S.partner.x = S.player.x;
          S.partner.y = S.player.y;
        }
        S.partner.stuckT = 0;
      }
    } else
      S.partner.stuckT = 0;
  }
  if (S.player.scene !== "TOWN" && !(S.partner.iframes > 0)) {
    for (const m of S.monsters)
      if (m.hp > 0 && !m.isRabbit && dist(S.partner, m) < 1.1) {
        const _cd1043 = m.cfg.svda.str * 1.2 * dt;
        S.partner.hp -= _cd1043;
        S.partner._hurtAcc1043 = (S.partner._hurtAcc1043 || 0) + _cd1043; /* 10-4-3：接觸持續傷害每0.6秒聚合一筆受擊跳字，不逐幀爆量 */
        S.partner._hurtAccT1043 = (S.partner._hurtAccT1043 || 0) + dt;
        if (S.partner._hurtAccT1043 >= 0.6) { hurtFloater1043(S.partner, S.partner._hurtAcc1043); S.partner._hurtAcc1043 = 0; S.partner._hurtAccT1043 = 0; }
        S.partner.flash = 0.1;
        if (S.partner.hp <= 0) {
          S.partner.hp = 0;
          S.partner.down = true; achEvent("partnerDown", {});
    if (S.player.scene === "BOSS" && S._bossBattle1065) S._bossBattle1065.dead++; /* 10-6-5 Dead 統計 */
          S.player._partnerHp = 0;
          S.player._partnerDown = true;
          S.bannerColor = null;
          S.banner = CHARACTER_ROSTER[S.partner.id].name + " 力竭倒地！回城自動復活";
          S.bannerT = 3;
          save(true);
        }
        break;
      }
  }
  S.player._partnerHp = S.partner.hp;
  S.player._partnerDown = S.partner.down;
}
function partnerInTelegraph(m, sk) {
  if (!S.partner)
    return false;
  const px = S.player.x, py = S.player.y;
  S.player.x = S.partner.x;
  S.player.y = S.partner.y;
  const r = telegraphHit(m, sk);
  S.player.x = px;
  S.player.y = py;
  return r;
}
function damagePartner(dmg) {
  if (S.godMode)
    return;
  if (!S.partner || S.partner.down || S.partner.iframes > 0 || S.player.scene === "TOWN")
    return;
  const _pd1043 = Math.max(1, Math.round(dmg * 0.6));
  S.partner.hp -= _pd1043;
  hurtFloater1043(S.partner, _pd1043); /* 10-4-3：搭檔受擊鮮紅跳字（原無跳字） */
  S.partner.flash = 0.15;
  if (S.partner.hp <= 0) {
    S.partner.hp = 0;
    S.partner.down = true; achEvent("partnerDown", {});
    S.bannerColor = null;
    S.banner = CHARACTER_ROSTER[S.partner.id].name + " 力竭倒地！回城自動復活";
    S.bannerT = 3;
  }
  S.player._partnerHp = S.partner.hp;
  S.player._partnerDown = S.partner.down;
  save(true);
}
function newPlayer() {
  return {
    x: 14,
    y: 22,
    z: 0,
    hp: 150,
    level: 1,
    exp: 0,
    col: 100,
    playerName: "先鋒者", name: "先鋒者", onboarding: { step: "INTRO_BEACH", introChoice: null }, /* 3-3 */
    capeColor: "deepBlue",
    hasSeenIntro: false,
    hasSeenFieldGuide: false,
    kills: 0,
    floor: 1,
    unlocked: 1,
    scene: "TOWN",
    equip: { WEAPON: "WPN_TRAINING_SWORD", ARMOR: null, ACCESSORY: null },
    bag: { POTION_HP_SMALL: 3, CRYSTAL_TELEPORT: 1 },
    stats: { str: 0, agi: 0, vit: 0, dex: 0 },
    freePoints: 0,
    upgrades: {},
    permHp: 0,
    skill1Cd: 0,
    skill2Cd: 0,
    state: "idle",
    t: 0,
    face: 0,
    atkCd: 0,
    dodgeCd: 0,
    potionCd: 0,
    iframes: 0,
    stun: 0,
    poison: 0,
    hot: 0,
    sonicHits: null,
    dead: false,
    lost: null,
    cleared: false,
    unlockedChars: ["NOVICE"],
    deadChars: [],
    leaderId: "NOVICE",
    partnerId: null,
    switchCd: 0,
    ultCd: 0,
    buffAtkT: 0,
    buffCritT: 0,
    buffShieldT: 0,
    buffAllT: 0,
    tauntT: 0,
    sprintT: 0,
    sprintCd: 0,
    powerT: 0,
    dualBlades: false,
    npcInfoIntel: {},
    npcInfoQuests: {},
    npcInfoUnlockedFloors: [],
    npcInfoUnlocked: false,
    slowT: 0,
    title: null,
    hasSeenGuide: false,
    mainQuests: {},
    tutorialQ0: null,
    charStates: {},
    rapierMet: false,
    chestOpened: {},
    bossCleared: {},
    mazeSeeds: {},
    bondStories: {},
    sideQuests: {},
    storyReadFlags: {},
    storyFlags: {},
    endingSeen: false,
    starburst16: false,
    blackBladePlus20: false,
    teamUnlocked: false,
    medalPity: {},
    storyLines: {},
    miracleBattleUsed: 0,
    achievements: {},
    titles: [],
    achStats: {},
    bossMaxHit: {},
    floorDeaths: {},
    _earlySupportGranted: false,
    guild: { name: "緋紅誓約", palette: "crimson_white" }, contractFlags: {}, floorTrial: {}, version31: "3-1",
    newYearQuest: { stage: 0, seed: null, card: false, unlocked: false, equipped: false, spots: {}, lastFortuneDate: null, lastFortune: null }, /* 3-5/3-6 */
    eventNewYear: { hasInvitationCard: false, cardPrice: 2027, currentStage: 0, completedStages: [], stagePositions: {}, outfitUnlocked: false, equippedOutfit: "default", lastFortuneDate: null }, /* 3-6 */
    album: { unlockedIds: [], unlockDates: {}, selectedCoverId: null }, /* 3-6-8 紀念相簿 */
    prayerQuestStep: 0, prayerWish: null, shioriPhotoReady: false, /* 3-6-8 祈願支線 */
    quest_prayer_photo_2027: { id: "quest_prayer_photo_2027", step: 0, wish: null, shioriPhotoReady: false, done: false }
  };
}
function weaponUpgradeLv() {
  return S.player.equip.WEAPON ? getUpgradeLv("leader", "WEAPON", S.player.equip.WEAPON) : 0;
}
function getComputedStats() {
  const st = S.player.stats || { str: 0, agi: 0, vit: 0, dex: 0 };
  const w = S.player.equip.WEAPON ? ITEM_CONFIG[S.player.equip.WEAPON] : null;
  const a = S.player.equip.ARMOR ? ITEM_CONFIG[S.player.equip.ARMOR] : null;
  const acc = S.player.equip.ACCESSORY ? ITEM_CONFIG[S.player.equip.ACCESSORY] : null;
  const _extra = ["OFFHAND", "HELM", "GLOVES", "BOOTS"].map((sl) => S.player.equip[sl] ? ITEM_CONFIG[S.player.equip[sl]] : null).filter(Boolean);
  const _exDef = _extra.reduce((s, x) => s + (x.def || 0), 0), _exHp = _extra.reduce((s, x) => s + (x.hpBonus || 0), 0), _exStr = _extra.reduce((s, x) => s + (x.str || 0), 0);
  let atk = 8 + Math.round((w ? w.atk : 0) * (1 + UPGRADE_CONFIG.atkPerLevelPct * weaponUpgradeLv())) + (S.player.level - 1) * 3 + (acc ? acc.str || 0 : 0) + _exStr + st.str * 2;
  if (S.player.equip.ACCESSORY === "ACC_BERSERKER_CHARM")
    atk = Math.round(atk * 1.1);
  const ld = typeof leader === "function" ? leader() : CHARACTER_ROSTER.NOVICE;
  atk += ld.baseSvda.str - 8 + Math.round((ld.growthPerLv.str - 2) * (S.player.level - 1) * 0.5);
  if (S.player.leaderId === "PARTNER_BLACK_BLADE" && bondDone("PARTNER_BLACK_BLADE"))
    atk += 15;
  if (S.player.buffAtkT > 0)
    atk = Math.round(atk * 1.3);
  if (S.player.powerT > 0)
    atk = Math.round(atk * 1.25);
  let crit = st.agi * 0.015;
  if (S.player.leaderId === "PARTNER_RAPIER" && bondDone("PARTNER_RAPIER"))
    crit += 0.1;
  if (signatureActive("PARTNER_RAPIER"))
    crit += 0.2;
  if (S.player.equip.ACCESSORY === "ACC_SHADOW_EMBLEM")
    crit += 0.2;
  if (S.player.equip.ARMOR === "ARMOR_COAT_OF_MIDNIGHT")
    crit += 0.08;
  crit += (ld.baseSvda.agi - 8) * 0.005 + (ld.growthPerLv.agi - 2) * (S.player.level - 1) * 0.002;
  if (S.player.buffCritT > 0)
    crit += 0.4;
  crit = Math.min(0.75, crit + (typeof weaponType === "function" ? weaponType().critBonus : 0));
  const slider = parseFloat((document.getElementById("stun") || { value: 0.6 }).value);
  const _bondAll = S.player.leaderId === "PARTNER_03" && bondDone("PARTNER_03") ? 1.05 : 1;
  const _ny35 = newYearEquipped35(); /* 3-5 新年套裝：全屬性+3%（_all）、HP淨+5% */
  const _all = (S.player.buffAllT > 0 ? 1.15 : 1) * (signatureActive("PARTNER_03") ? 1.15 : 1) * _bondAll * (_ny35 ? 1.03 : 1);
  return {
    atk: Math.round(atk * _all),
    def: Math.round(((a ? a.def || 0 : 0) + _exDef + st.vit + Math.max(0, ld.baseSvda.vit - 10) + (S.player.leaderId === "PARTNER_SMITH" ? 4 : S.player.leaderId === "PARTNER_MERCHANT_AXE" ? 7 : 0)) * _all * (signatureActive("PARTNER_SMITH") ? 1.2 : 1)) + (S.player.leaderId === "PARTNER_GUIDE" && bondDone("PARTNER_GUIDE") ? 25 : 0),
    maxHp: Math.round((ld.baseHp + (S.player.permHp || 0) + (S.player.level - 1) * 20 + (ld.growthPerLv.vit - 2) * (S.player.level - 1) * 6 + (a ? a.hpBonus || 0 : 0) + _exHp + st.vit * 20 + (S.player.leaderId === "PARTNER_MERCHANT_AXE" && bondDone("PARTNER_MERCHANT_AXE") ? 150 : 0)) * _all * (_ny35 ? 1.05 / 1.03 : 1)),
    crit: Math.min(0.85, crit * _all),
    moveSpeed: Math.min(MAX_MOVE_SPEED, ld.moveSpeed * SPEED_MULT * _all * (S.player.slowT > 0 && !S.godMode ? 0.55 : 1) * (S.player.buffCritT > 0 ? 1.15 : 1) * (S.player.equip.ACCESSORY === "ACC_WIND_BOOTS" ? 1.1 : 1) * (1 + st.agi * 0.01)),
    recovery: Math.max(MIN_RECOVERY_TIME, (slider - st.dex * 0.02 - (ld.baseSvda.dex - 8) * 0.005 - (ld.growthPerLv.dex - 2) * (S.player.level - 1) * 0.004) * (S.player.leaderId === "PARTNER_BLACK_BLADE" ? 0.85 : 1))
  };
}
function maxHp() {
  return getComputedStats().maxHp;
}
function playerAtk() {
  return getComputedStats().atk;
}
function critRate() {
  return getComputedStats().crit;
}
function playerDef() {
  return getComputedStats().def;
}
function addItem(id, n) {
  S.player.bag[id] = (S.player.bag[id] || 0) + (n || 1);
}
function gainExp(n) {
  logMsg("system", "獲得經驗值 +" + n);
  S.player.exp += n;
  let need = 500 * S.player.level, _lvUp = false;
  while (S.player.exp >= need && S.player.level < 999) { /* 10-3-2：Lv999 上限 clamp */
    S.player.exp -= need;
    S.player.level++;
    _lvUp = true;
    S.player.freePoints = (S.player.freePoints || 0) + 3;
    floater(S.player, "LEVEL UP! Lv" + S.player.level + " 自由點+3（C配點）", "#ffd76a");
    S.bannerColor = null;
    S.banner = "升級！獲得3點自由屬性點，按C配點";
    S.bannerT = 3;
    logMsg("system", "升級！Lv" + S.player.level + "，獲得 3 點自由屬性點（點頭像或按 C 配點）");
    need = 500 * S.player.level;
  }
  if (S.player.level >= 999) { S.player.level = 999; S.player.exp = Math.min(S.player.exp, 500 * 999 - 1); }
  if (_lvUp) {
    SoundSynth.playLevelUp();
    healFullParty("levelup");
    logMsg("system", "升級全回復：隊長與搭檔 HP 100% 回滿、力竭解除");
  }
}
/* 10-4-3：三色跳字（玩家輸出亮白/技能金黃/暴擊亮金加大描邊、玩家與搭檔受擊鮮紅橘紅、回血翠綠）＋共用上限淘汰（全域24、單體6，低優先舊字先淘汰，連擊/圍毆不爆量堆疊） */
var FLOATER_1043 = { max: 24, perEntity: 6, life: 1.2,
  colors: { out: "#ffffff", skill: "#ffd76a", crit: "#ffd21f", hurt: "#ff2e1f", heal: "#2ee66b" },
  sizes: { out: 15, skill: 16, crit: 21, hurt: 18, heal: 16, misc: 14 },
  prio: { crit: 5, hurt: 4, heal: 3, skill: 2, out: 2, misc: 1 } };
function floaterKind1043(color, kind) {
  if (kind && FLOATER_1043.sizes[kind]) return kind;
  var c = String(color || "").toLowerCase();
  if (c === "#ff7b7b" || c === "#ff5c5c" || c === "#ff2e1f" || c === "#ff5a1f") return "hurt";
  if (c === "#7be495" || c === "#3ddc5a" || c === "#2ee66b") return "heal";
  return "misc";
}
function floaterEvict1043(list) { /* 淘汰最低優先、最舊的一筆（list 為 S.floaters 的子集參考） */
  var worst = null;
  for (const f of list) if (!worst || f.prio < worst.prio || (f.prio === worst.prio && f.t > worst.t)) worst = f;
  if (worst) S.floaters.splice(S.floaters.indexOf(worst), 1);
  return worst;
}
function floater(e, text, color, kind) {
  if (!e || !S.floaters) return null;
  kind = floaterKind1043(color, kind);
  var same = S.floaters.filter((f) => f.ent === e);
  while (same.length >= FLOATER_1043.perEntity) { floaterEvict1043(same); same = S.floaters.filter((f) => f.ent === e); }
  while (S.floaters.length >= FLOATER_1043.max) floaterEvict1043(S.floaters);
  var slot = same.length % 4; /* 同體錯位輪替，避免連擊/圍毆完全重疊 */
  var f = { ent: e, x: e.x, y: e.y, z: 1.6 + slot * 0.55, ox: (slot % 2 ? 1 : -1) * (6 + slot * 5) + (Math.random() * 10 - 5),
    text: String(text), color: FLOATER_1043.colors[kind] || color || "#fff", kind: kind,
    size: FLOATER_1043.sizes[kind] || 14, prio: FLOATER_1043.prio[kind] || 1, t: 0, life: FLOATER_1043.life };
  S.floaters.push(f);
  return f;
}
function outFloater1043(e, amt, crit, isSkill) { /* 玩家輸出：普攻亮白、技能金黃、暴擊亮金加大字 */
  return floater(e, (crit ? "暴擊 -" : "-") + amt, crit ? FLOATER_1043.colors.crit : isSkill ? FLOATER_1043.colors.skill : FLOATER_1043.colors.out, crit ? "crit" : isSkill ? "skill" : "out");
}
function hurtFloater1043(e, amt, label) { /* 怪物傷害（玩家/搭檔受擊）：鮮紅 */
  if (!(amt > 0)) return null;
  return floater(e, (label || "") + "-" + Math.max(1, Math.round(amt)), FLOATER_1043.colors.hurt, "hurt");
}
function healFloater1043(e, amt, prefix) { /* 回血/恢復：翠綠 */
  if (!(amt > 0)) return null;
  return floater(e, (prefix || "✚ +") + Math.round(amt) + " HP", FLOATER_1043.colors.heal, "heal");
}
function makeMonster(cfg, x, y) {
  return { cfg, x, y, home: { x, y }, hp: cfg.stats.maxHp, state: "roam", t: Math.random() * 2, tx: x, ty: y, cd: 0, cds: {}, windup: null, face: 0, z: 0, flash: 0, stunT: 0, enraged: false, charge: null };
}
function genMaze(seed) {
  const rnd = mulberry(seed), W2 = 64, H2 = 64, g = Array.from({ length: H2 }, () => Array(W2).fill(1)), rooms = [];
  for (let i = 0;i < 16; i++) {
    const rw = 5 + Math.floor(rnd() * 5), rh = 5 + Math.floor(rnd() * 5), rx = 1 + Math.floor(rnd() * (W2 - rw - 2)), ry = 1 + Math.floor(rnd() * (H2 - rh - 2));
    for (let y = ry;y < ry + rh; y++)
      for (let x = rx;x < rx + rw; x++)
        g[y][x] = 0;
    rooms.push({ x: rx + rw / 2, y: ry + rh / 2, rx, ry, rw, rh });
  }
  for (let i = 1;i < rooms.length; i++) {
    let x = Math.floor(rooms[i - 1].x), y = Math.floor(rooms[i - 1].y);
    const tx = Math.floor(rooms[i].x), ty = Math.floor(rooms[i].y);
    while (x !== tx) {
      g[y][x] = 0;
      x += Math.sign(tx - x);
    }
    while (y !== ty) {
      g[y][x] = 0;
      y += Math.sign(ty - y);
    }
    g[y][x] = 0;
  }
  const start = { x: Math.floor(rooms[0].x), y: Math.floor(rooms[0].y) };
  let far = rooms[0], fd = -1;
  for (const r of rooms) {
    const d = Math.hypot(r.x - start.x, r.y - start.y);
    if (d > fd) {
      fd = d;
      far = r;
    }
  }
  const bossDoor = { x: Math.floor(far.x), y: Math.floor(far.y) };
  let chest = rooms[1], cd = 1e9;
  for (const r of rooms.slice(1)) {
    const d = Math.abs(Math.hypot(r.x - start.x, r.y - start.y) - fd / 2);
    if (d < cd) {
      cd = d;
      chest = r;
    }
  }
  const chestPos = { x: Math.floor(chest.x), y: Math.floor(chest.y) };
  return { grid: g, w: W2, h: H2, start, bossDoor, chest: chestPos, rooms, mimic: rnd() < SCENE_CONFIG.dungeon.chest.mimicChance };
}
function bfsReachable(g, sx, sy, tx, ty) {
  if (g[ty][tx] !== 0 || g[sy][sx] !== 0)
    return false;
  const seen = new Set([sx + "," + sy]), q = [[sx, sy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === tx && y === ty)
      return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + "," + ny;
      if (nx >= 0 && ny >= 0 && ny < g.length && nx < g[0].length && g[ny][nx] === 0 && !seen.has(k)) {
        seen.add(k);
        q.push([nx, ny]);
      }
    }
  }
  return false;
}
function mazeConnected(m) {
  return bfsReachable(m.grid, m.start.x, m.start.y, m.chest.x, m.chest.y) && bfsReachable(m.grid, m.start.x, m.start.y, m.bossDoor.x, m.bossDoor.y);
}
/* ===== 10-4 野外佈局：不可穿越物件／據點群聚／隨機迷宮入口 =====
   每次進入野外重新生成：迷宮入口隨機挑合法位置（距出生點 >=24 格、
   避開回城陣/石柱/地標/劇情 NPC/阻擋物，F4 水都只落在橋面）；
   8 個據點（篝火x3/遺跡x3/壞馬車x2）＋巨石x5/巨樹x5 共 18 個
   不可穿越物件；生成後以 BFS 連通性驗證（出生點可達入口與每個
   據點），不過就整組重擲，杜絕入口/據點被圍死卡死。42x42 不變。 */
var FIELD_OBSTACLE_104 = {
  boulder: { r: 0.85, label: "巨石" },
  giantTree: { r: 0.72, label: "巨樹" },
  ruins: { r: 1, label: "遺跡" },
  brokenCart: { r: 0.92, label: "壞馬車" },
  campfire: { r: 0.46, label: "篝火營地" }
};
function _fieldReserved104(floor) {
  const pts = [{ x: 2, y: 2, r: 3.4 }, { x: 3, y: 3, r: 3.4 }, { x: 3.6, y: 1.6, r: 1.4 }];
  for (const q of SCENE_CONFIG.field.pillars)
    pts.push({ x: q.x, y: q.y, r: 1.7 });
  const lm = LANDMARK_LAYOUT[floor];
  if (lm && lm.scene === "FIELD")
    pts.push({ x: lm.x, y: lm.y, r: (lm.collisionR || 0.8) + 1.3 });
  if (floor === 3)
    pts.push({ x: 35, y: 24.5, r: 2.2 });
  if (floor === 8)
    pts.push({ x: 21, y: 21, r: 2.2 });
  return pts;
}
function _fieldWater104(floor, x, y, lab) { /* F4 水都：橋面＋出生台＋入口前庭以外皆水域（與 sceneZoneAt 同口徑） */
  if (floor !== 4)
    return false;
  if (Math.hypot(x - 2, y - 2) <= 2.6)
    return false;
  if (lab && Math.hypot(x - lab.x, y - lab.y) <= 3.6)
    return false;
  return !(Math.abs(x - 21) <= 1.3 || Math.abs(y - 21) <= 1.3 || Math.abs(y - 3) <= 1.3 || Math.abs(y - 39) <= 1.3 || Math.abs(x - 39) <= 1.3);
}
function _sampleFieldPoint104(floor) {
  if (floor === 4) { /* 水都只沿橋面取樣，偏橋緣留出通路 */
    const segs = [["v", 21], ["h", 21], ["h", 3], ["h", 39], ["v", 39]];
    const sg = segs[Math.floor(Math.random() * segs.length)];
    const t = 3 + Math.random() * 36, off = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.35);
    return sg[0] === "v" ? { x: sg[1] + off, y: t } : { x: t, y: sg[1] + off };
  }
  return { x: 3.2 + Math.random() * 35.6, y: 3.2 + Math.random() * 35.6 };
}
function _fieldLayoutConnected104(floor, lab, obstacles, camps) {
  const lm = LANDMARK_LAYOUT[floor];
  const blocked = (cx, cy) => {
    const x = cx + 0.5, y = cy + 0.5;
    if (_fieldWater104(floor, x, y, lab))
      return true;
    if (fieldRiverAt1065(floor, x, y)) /* 10-6-5：蜿蜒河道僅石橋可過 */
      return true;
    if (fieldShapeBlocked1065(floor, x, y) && Math.hypot(x - lab.x, y - lab.y) > 3.2) /* 10-6-5：有機邊界山壁（入口前庭豁免同 walkable） */
      return true;
    for (const o of obstacles)
      if (Math.hypot(x - o.x, y - o.y) < o.r + 0.32)
        return true;
    for (const q of SCENE_CONFIG.field.pillars)
      if (Math.hypot(x - q.x, y - q.y) < 1.07)
        return true;
    if (lm && lm.scene === "FIELD" && Math.hypot(x - lm.x, y - lm.y) < (lm.collisionR || 0.8) + 0.32)
      return true;
    return false;
  };
  const seen = new Set(["3,3"]), q = [[3, 3]];
  while (q.length) {
    const [cx, cy] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, k = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= 42 || ny >= 42 || seen.has(k) || blocked(nx, ny))
        continue;
      seen.add(k);
      q.push([nx, ny]);
    }
  }
  const reachNear = (pt, r) => {
    for (let cy = 0;cy < 42; cy++)
      for (let cx = 0;cx < 42; cx++)
        if (seen.has(cx + "," + cy) && Math.hypot(cx + 0.5 - pt.x, cy + 0.5 - pt.y) <= r)
          return true;
    return false;
  };
  if (!reachNear(lab, 1.8))
    return false;
  for (const c of camps)
    if (!reachNear(c, 3.4))
      return false;
  return true;
}
function genFieldLayout104(floor) {
  floor = +floor || 1;
  const reserved = _fieldReserved104(floor);
  const campKinds = ["campfire", "ruins", "brokenCart", "campfire", "ruins", "campfire", "brokenCart", "ruins"];
  const pureKinds = ["boulder", "giantTree", "boulder", "giantTree", "boulder", "giantTree", "boulder", "giantTree", "boulder", "giantTree"];
  for (let attempt = 0;attempt < 90; attempt++) {
    const relax = attempt >= 45 ? 0.82 : 1;
    let lab = null;
    for (let k = 0;k < 320 && !lab; k++) {
      const p = floor === 4 ? _sampleFieldPoint104(4) : { x: 4.5 + Math.random() * 33, y: 4.5 + Math.random() * 33 };
      if (Math.hypot(p.x - 3, p.y - 3) < 24 * relax)
        continue;
      if (reserved.some((r) => Math.hypot(p.x - r.x, p.y - r.y) < r.r + 1.2))
        continue;
      if (_fieldWater104(floor, p.x, p.y, null))
        continue;
      if (fieldRiverAt1065(floor, p.x, p.y) || fieldShapeBlocked1065(floor, p.x, p.y)) /* 10-6-5：入口不落河道/山壁邊界 */
        continue;
      if (floor !== 4 && FIELD_SHAPE_1065.riverBridgesY.some((by) => Math.hypot(p.x - fieldRiverCenterX1065(by), p.y - by) < 2.2)) /* 10-6-5：入口不壓石橋 */
        continue;
      lab = { x: +p.x.toFixed(2), y: +p.y.toFixed(2) };
    }
    if (!lab)
      continue;
    const obstacles = [], camps = [];
    const place = (kind, isCamp) => {
      const base = FIELD_OBSTACLE_104[kind];
      const r = floor === 4 ? Math.min(base.r, 0.58) : base.r;
      for (let k = 0;k < 280; k++) {
        const p = _sampleFieldPoint104(floor);
        if (p.x < 2.6 || p.y < 2.6 || p.x > 39.4 || p.y > 39.4)
          continue;
        if (Math.hypot(p.x - 3, p.y - 3) < (isCamp ? 9 : 5.5) * relax)
          continue;
        if (Math.hypot(p.x - lab.x, p.y - lab.y) < (isCamp ? 5 : 3.2) * relax)
          continue;
        if (reserved.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.r + r * 0.6))
          continue;
        if (_fieldWater104(floor, p.x, p.y, lab))
          continue;
        if (fieldRiverAt1065(floor, p.x, p.y) || fieldShapeBlocked1065(floor, p.x, p.y)) /* 10-6-5：據點/障礙不落河道/山壁邊界 */
          continue;
        if (floor !== 4 && FIELD_SHAPE_1065.riverBridgesY.some((by) => Math.hypot(p.x - fieldRiverCenterX1065(by), p.y - by) < r + 1.7)) /* 10-6-5：據點/障礙不壓石橋橋面 */
          continue;
        if (obstacles.some((o) => Math.hypot(p.x - o.x, p.y - o.y) < (isCamp && o.campId != null ? 8 * relax : Math.max(3.1 * relax, (o.r + r) * 1.7))))
          continue;
        const ob = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), kind, r, label: base.label, campId: isCamp ? camps.length : null };
        obstacles.push(ob);
        if (isCamp)
          camps.push({ id: camps.length, x: ob.x, y: ob.y, kind, label: base.label + "據點" });
        return true;
      }
      return false;
    };
    let ok = true;
    for (const kind of campKinds)
      if (!place(kind, true)) { ok = false; break; }
    if (ok)
      for (const kind of pureKinds)
        if (!place(kind, false)) { ok = false; break; }
    if (!ok)
      continue;
    if (!_fieldLayoutConnected104(floor, lab, obstacles, camps))
      continue;
    return { lab, obstacles, camps, attempts: attempt + 1, fallback: false };
  }
  /* 保底佈局：90 次重擲仍失敗時使用（固定分散、避開出生點與中央地標，F4 沿橋面） */
  const fbCamps = floor === 4 ? [[21.7, 10, "campfire"], [10, 21.7, "ruins"], [32, 20.3, "brokenCart"], [20.3, 32, "campfire"], [38.3, 12, "ruins"], [12, 38.3, "campfire"], [30, 38.3, "brokenCart"], [38.3, 30, "ruins"]] : [[12, 8, "campfire"], [30, 10, "ruins"], [10, 24, "brokenCart"], [25, 19, "campfire"], [34, 28, "ruins"], [16, 34, "campfire"], [28, 36, "brokenCart"], [36, 16, "ruins"]];
  const fbPure = floor === 4 ? [[20.3, 15, "boulder"], [15, 20.3, "giantTree"], [26, 21.7, "boulder"], [21.7, 27, "giantTree"], [38.3, 21, "boulder"]] : [[18, 12, "boulder"], [8, 16, "giantTree"], [32, 20, "boulder"], [20, 28, "giantTree"], [12, 31, "boulder"]];
  const obstacles = [], camps = [];
  for (const [x, y, kind] of fbCamps) {
    const ob = { x, y, kind, r: floor === 4 ? Math.min(FIELD_OBSTACLE_104[kind].r, 0.58) : FIELD_OBSTACLE_104[kind].r, label: FIELD_OBSTACLE_104[kind].label, campId: camps.length };
    obstacles.push(ob);
    camps.push({ id: camps.length, x, y, kind, label: FIELD_OBSTACLE_104[kind].label + "據點" });
  }
  for (const [x, y, kind] of fbPure)
    obstacles.push({ x, y, kind, r: floor === 4 ? Math.min(FIELD_OBSTACLE_104[kind].r, 0.58) : FIELD_OBSTACLE_104[kind].r, label: FIELD_OBSTACLE_104[kind].label, campId: null });
  return { lab: { x: 38, y: 38 }, obstacles, camps, attempts: 90, fallback: true };
}
function spawnFieldMonsters() { /* 10-4：以據點為中心群聚刷新（8 據點 x 3 隻，總數/組成不變） */
  S.monsters = [];
  const pool = Object.values(MONSTER_CONFIG).filter((m) => m.floor === S.player.floor && (m.zone === "FIELD" || m.zone === "BOTH"));
  if (!pool.length)
    return;
  const camps = S.map.camps && S.map.camps.length ? S.map.camps : null;
  const lab = S.map.labEntrance104 || { x: 38, y: 38 };
  for (let i = 0;i < 24; i++) {
    const cfg = pool[i % pool.length];
    let x = 21, y = 21, ok = false, camp = null;
    if (camps) {
      camp = camps[i % camps.length];
      const slot = Math.floor(i / camps.length), perCamp = Math.ceil(24 / camps.length);
      for (let k = 0;k < 180 && !ok; k++) {
        const ang = slot / perCamp * Math.PI * 2 + camp.id * 0.7 + (Math.random() * 2 - 1) * 0.75;
        const rad = 1.7 + Math.random() * 1.7;
        x = camp.x + Math.cos(ang) * rad;
        y = camp.y + Math.sin(ang) * rad;
        if (Math.hypot(x - 3, y - 3) < 6 || Math.hypot(x - lab.x, y - lab.y) < 3)
          continue;
        if (S.monsters.some((m) => Math.hypot(m.x - x, m.y - y) < 0.85))
          continue;
        if (walkable(x, y))
          ok = true;
      }
      for (let k = 0;k < 180 && !ok; k++) { /* 據點周邊擴大半徑找合法點（F4 橋面等窄地形） */
        const ang = Math.random() * Math.PI * 2, rad = 1.4 + Math.random() * 3.4;
        x = camp.x + Math.cos(ang) * rad;
        y = camp.y + Math.sin(ang) * rad;
        if (Math.hypot(x - 3, y - 3) >= 6 && walkable(x, y))
          ok = true;
      }
    }
    if (!ok) {
      for (let k = 0;k < 240; k++) {
        x = 3.5 + Math.random() * 35;
        y = 3.5 + Math.random() * 35;
        if (Math.hypot(x - 3, y - 3) < 6 || Math.hypot(x - lab.x, y - lab.y) < 3.5)
          continue;
        if (walkable(x, y)) {
          ok = true;
          break;
        }
      }
    }
    if (!ok) {
      x = 21;
      y = 6 + i * 1.3;
      if (!walkable(x, y)) {
        x = 6 + i * 1.3;
        y = 21;
      }
    }
    const m = makeMonster(cfg, x, y); /* home=出生點，仇恨/脫戰 leash 沿用既有 AI */
    if (camp) {
      m.campId = camp.id;
      m.campKind = camp.kind;
      m.campLabel = camp.label;
    }
    S.monsters.push(m);
  }
}
function revealFog() {
  if (!fogActive() || !S.map.walls)
    return;
  const cx = Math.floor(S.player.x), cy = Math.floor(S.player.y);
  for (let dy = -4;dy <= 4; dy++)
    for (let dx = -4;dx <= 4; dx++) {
      if (Math.hypot(dx, dy) <= 4) {
        const x = cx + dx, y = cy + dy;
        if (x >= 0 && y >= 0 && x < S.map.w && y < S.map.h)
          S.fogSeen.add(x + "," + y);
      }
    }
  S.lastFogCell = cx + "," + cy;
}
function townDecor(floor) {
  const T = SCENE_CONFIG.town, th = townThemeForFloor(floor || S.player && S.player.floor || 1), f = +floor || S.player && S.player.floor || 1;
  /* 10-4-1 庫倫諾夫彩色山牆／橘瓦屋：上方一排填補留白＋北岸河畔一排＋南岸兩棟，
     避開攤位/NPC/橋面引道，保留北岸沿河步道與 NPC 互動空間 */
  const houses1041 = [{ x: 3, y: 2.2 }, { x: 11, y: 2.2 }, { x: 19, y: 2.2 }, { x: 26, y: 2.2 }, { x: 4.6, y: 7 }, { x: 9.8, y: 7.6 }, { x: 12.6, y: 7.4 }, { x: 18.4, y: 6.2 }, { x: 20.9, y: 5.9 }, { x: 2.3, y: 12.8 }, { x: 25.9, y: 13.8 }].map((h, i) => ({ ...h, kind: "krumlovHouse", palette: i % 6, gable: i % 3 }));
  houses1041[10] = { x: 25.9, y: 13.8, kind: "caravanHouse379", label: "緹娜的商隊房屋" }; /* 3-7-9 情報官夜月薰(22.5,13.8)旁房屋改商隊房子圖 */
  if (f <= 10) { /* 10-4-7 三大主城①河橋城堡 F1-10：北排兩棟改城堡主樓＋哨塔（碰撞同房屋） */
    houses1041[4] = { x: 4.6, y: 7, kind: "castleTower1047", label: "河橋城堡哨塔" };
    houses1041[7] = { x: 18.4, y: 6.2, kind: "castleKeep1047", label: "河橋城堡" };
  }
  const out = [
    ...T.stalls.map((s) => ({ ...s })),
    { ...T.furnace },
    ...T.buildings.map((b, i) => ({ x: b.x, y: b.y, kind: "krumlovHouse", palette: (i + 1) % 6, gable: i % 3 })), /* 10-4-2：城鎮建築全面庫倫諾夫化，不再產生 building/lakeHouse 灰屋 */
    ...houses1041,
    { x: 15.8, y: 12.35, kind: "arch1041", label: "河橋拱門" },
    ...T.lamps.map((l) => ({ x: l.x, y: l.y, kind: th.lampKind })),
    ...T.flowerbeds.map((fl) => ({ x: fl.x, y: fl.y, kind: "flowerbed" }))
  ];
  if (f >= 6 && f <= 10) { /* 10-4-5：秋楓城鎮落葉花圃＋楓樹（sakuraTree 依群系改楓紅） */
    out.push({ x: 11, y: 13.8, kind: "flowerbed" }, { x: 20, y: 13.8, kind: "flowerbed" }, { x: 16, y: 24.5, kind: "flowerbed" }, { x: 5, y: 16, kind: "sakuraTree" }, { x: 27, y: 16, kind: "sakuraTree" }, { x: 9, y: 25, kind: "sakuraTree" }, { x: 23, y: 25, kind: "sakuraTree" });
  }
  if (f >= 11 && f <= 15) { /* 10-4-5：沼澤城鎮發光蕈岩取代冰晶 */
    out.push({ x: 11, y: 8, kind: "glowShroom" }, { x: 19.5, y: 13.2, kind: "glowShroom" }, { x: 6, y: 17, kind: "glowShroom" }, { x: 26, y: 17, kind: "glowShroom" });
    /* 10-4-7 三大主城②懸崖港灣 F11-15：北岸岩壁＋河面帆船＋南岸碼頭 */
    out.push({ x: 7, y: 1.1, kind: "cliffFace1047" }, { x: 15, y: 1.1, kind: "cliffFace1047" }, { x: 23, y: 1.1, kind: "cliffFace1047" },
      { x: 8.6, y: 10.4, kind: "harborBoat1047" }, { x: 20.4, y: 9.0, kind: "harborBoat1047" },
      { x: 8.6, y: 12.3, kind: "harborDock1047", label: "懸崖港灣碼頭" }, { x: 20.4, y: 12.6, kind: "harborDock1047" });
  }
  if (f >= 16) {
    out.push({ x: 11.5, y: 14, kind: "goldPillar" }, { x: 20.5, y: 14, kind: "goldPillar" }, { x: 11.5, y: 21, kind: "goldPillar" }, { x: 20.5, y: 21, kind: "goldPillar" });
  }
  if (f === 1) { /* 10-6-5 金山街放射圓形主城元件（僅 F1；碰撞走 townSolids1041 半徑表） */
    out.push({ x: 14, y: 2.0, kind: "cathedral1065", label: "黑鋼大聖堂" });
    out.push({ x: 24, y: 4.2, kind: "clockTower1065", label: "鐘樓" });
    for (let i = 0; i <= 8; i++) { /* 半圓柱廊 r3.6 南半，正南大道留缺口 */
      const a = i * Math.PI / 8;
      if (Math.abs(a - Math.PI / 2) < 0.01) continue;
      out.push({ x: +(16 + Math.cos(a) * 3.6).toFixed(2), y: +(17.5 + Math.sin(a) * 3.6).toFixed(2), kind: "colonnade1065" });
    }
    out.push(
      { x: 3.2, y: 18.6, kind: "krumlovHouse", palette: 0, gable: 1 },
      { x: 25.5, y: 19, kind: "krumlovHouse", palette: 1, gable: 2 },
      { x: 22.6, y: 23.6, kind: "krumlovHouse", palette: 2, gable: 0 },
      { x: 8, y: 25.8, kind: "krumlovHouse", palette: 3, gable: 1 },
      { x: 20, y: 25.8, kind: "krumlovHouse", palette: 4, gable: 2 },
      { x: 26.2, y: 11.2, kind: "krumlovHouse", palette: 5, gable: 0 },
      { x: 12.8, y: 23.8, kind: "stall", awning: "#c63a2e", label: "露天市集" },
      { x: 19.2, y: 23.8, kind: "stall", awning: "#2e6e8a", label: "露天市集" },
      { x: 21.8, y: 20.8, kind: "cart1065", label: "貨運馬車" },
      { x: 13.9, y: 24.9, kind: "barrel1065" },
      { x: 11.6, y: 24.6, kind: "crate1065" },
      { x: 18.6, y: 20.9, kind: "bench1065" },
      { x: 13.4, y: 20.9, kind: "bench1065" },
      { x: 12.9, y: 16.1, kind: "barrel1065" },
      { x: 19.1, y: 15.9, kind: "crate1065" },
      { x: 17.4, y: 23.6, kind: "signpost1065", label: "中央廣場" },
      { x: 9.8, y: 17.2, kind: "fence1065" },
      { x: 1.6, y: 1.6, kind: "wallTower1065", label: "城牆塔樓" },
      { x: 26.4, y: 1.6, kind: "wallTower1065", label: "城牆塔樓" },
      { x: 1.6, y: 26.4, kind: "wallTower1065", label: "城牆塔樓" },
      { x: 26.4, y: 26.4, kind: "wallTower1065", label: "城牆塔樓" },
      { x: 25.5, y: 22.75, kind: "torii368", label: "初詣鳥居" } /* 3-6-8 F1右下石塔(52.8,52.8)旁正面硃紅鳥居 x2後(51,45.5),柱體碰撞見enterScene,參道向南不擋傳送門主通道 */
    );
  }
  if (f === 1) { /* 10-6-6：F1 主城地圖 x2，全部街區元件座標 x2；繪製/碰撞依元件放大填補（角色本體不放大） */
    const _ds1066 = { cathedral1065: 1.7, clockTower1065: 1.6, colonnade1065: 1.6, wallTower1065: 1.6, krumlovHouse: 1.5, caravanHouse379: 1.5, stall: 1.5, furnace: 1.5, castleKeep1047: 1.5, castleTower1047: 1.5, arch1041: 1.6 };
    for (const d of out) { d.x *= 2; d.y *= 2; d.scale1066 = _ds1066[d.kind] || 1.35; }
  }
  return out;
}
function fieldDecor(floor) {
  const F = SCENE_CONFIG.field, rnd = mulberry(9000 + floor * 131), out = [{ ...F.signpost }];
  const kinds = floor >= 4 ? ["rubble", "flower", "rubble"] : ["grass", "grass", "flower", "rubble"];
  for (let i = 0;i < F.decorCount; i++) {
    const x = 1.2 + rnd() * 39.6, y = 1.2 + rnd() * 39.6;
    if (Math.hypot(x - 2, y - 2) < 2.4 || Math.hypot(x - 38, y - 38) < 2.6)
      continue;
    if (fieldRiverAt1065(floor, x, y) || fieldShapeBlocked1065(floor, x, y)) /* 10-6-5：裝飾不落河道/山壁 */
      continue;
    const k = kinds[Math.floor(rnd() * kinds.length)];
    out.push({ x, y, kind: k, color: biomeForFloor1045(floor).flowerCols[i % 4] });
  }
  out.push({ x: 32.5, y: 34, kind: "brokenPillar" }, { x: 34.5, y: 31, kind: "brokenPillar" }, { x: 30.5, y: 36, kind: "brokenPillar" }, { x: 28, y: 33, kind: "brokenPillar" }, { x: 35, y: 27, kind: "brokenPillar" });
  if (floor !== 4) { /* 10-6-5 野外非正方形地形元件（F4 水都維持既有橋面水域不疊加；碰撞由 enterScene 依剩餘 decor 登記） */
    out.push(
      { x: 1.2, y: 10, kind: "cliff1065" }, { x: 1.4, y: 22, kind: "cliff1065" }, { x: 1.2, y: 34, kind: "cliff1065" },
      { x: 40.8, y: 12, kind: "cliff1065" }, { x: 40.6, y: 26, kind: "cliff1065" },
      { x: 12, y: 1.2, kind: "cliff1065" }, { x: 26, y: 1.4, kind: "cliff1065" },
      { x: 14, y: 40.8, kind: "cliff1065" }, { x: 30, y: 40.6, kind: "cliff1065" },
      { x: 3.4, y: 14, kind: "pine1065" }, { x: 36, y: 6, kind: "pine1065" }, { x: 6, y: 36, kind: "pine1065" },
      { x: 38, y: 34, kind: "pine1065" }, { x: 10, y: 4.6, kind: "pine1065" },
      { x: 10.5, y: 12.8, kind: "cart1065", label: "停放馬車" },
      { x: 31.5, y: 35.8, kind: "cart1065", label: "停放馬車" },
      { x: 13.2, y: 11.4, kind: "crate1065" }, { x: 14.1, y: 12.2, kind: "barrel1065" },
      { x: 6.5, y: 8.2, kind: "signpost1065", label: "山谷土路" },
      { x: 28.5, y: 28.6, kind: "fence1065" }
    );
  }
  const lm = (FLOOR_THEMES[floor] || {}).landmark;
  if (lm === "gondola")
    out.push({ x: 29, y: 14, kind: "gondola", label: "貢多拉小船" }, { x: 26, y: 28, kind: "gondola" });
  else if (lm === "flagAltar")
    out.push({ x: 12, y: 14, kind: "brokenColumn" }, { x: 30, y: 16, kind: "brokenColumn" }, { x: 14, y: 30, kind: "brokenColumn" }, { x: 28, y: 28, kind: "brokenColumn" });
  else if (lm === "gear")
    out.push({ x: 12, y: 14, kind: "gearFloor" }, { x: 30, y: 28, kind: "gearFloor" }, { x: 28, y: 12, kind: "gearFloor" });
  else if (lm === "weaponRack")
    out.push({ x: 12, y: 12, kind: "weaponRack", label: "武器架" }, { x: 30, y: 14, kind: "weaponRack", label: "武器架" }, { x: 14, y: 30, kind: "weaponRack" }, { x: 28, y: 28, kind: "weaponRack" });
  else if (lm === "iceCrystal")
    out.push({ x: 12, y: 25, kind: "iceCrystal" }, { x: 30, y: 18, kind: "iceCrystal" }, { x: 16, y: 32, kind: "iceCrystal" }, { x: 28, y: 30, kind: "iceCrystal" });
  else if (lm === "twinSwords")
    out.push({ x: 12, y: 14, kind: "brokenColumn" }, { x: 30, y: 28, kind: "brokenColumn" });
  else if (lm === "torii")
    out.push({ x: 14, y: 26, kind: "sakuraTree" }, { x: 28, y: 14, kind: "sakuraTree" }, { x: 30, y: 28, kind: "sakuraTree" }, { x: 12, y: 16, kind: "sakuraTree" });
  return out;
}
function dungeonDecor(m, floor) {
  const out = [], D = SCENE_CONFIG.dungeon;
  floor = floor || S.player && S.player.floor || 1;
  for (let y = 1;y < m.h - 1; y++)
    for (let x = 1;x < m.w - 1; x++) {
      if (m.grid[y][x] !== 1)
        continue;
      const open = m.grid[y + 1][x] === 0 || m.grid[y - 1][x] === 0 || m.grid[y][x + 1] === 0 || m.grid[y][x - 1] === 0;
      if (open && Math.floor(hash2(x, y) * D.torchEvery) === 0)
        out.push({ x: x + 0.5, y: y + 0.5, kind: "torch" });
    }
  out.push({ x: m.start.x - 1.5, y: m.start.y + 0.5, kind: "blueLamp" }, { x: m.start.x + 2.5, y: m.start.y + 0.5, kind: "blueLamp" });
  if (floor === 6) {
    let _p = 0;
    for (let y = 1;y < m.h - 1 && _p < 10; y++)
      for (let x = 1;x < m.w - 1 && _p < 10; x++) {
        if (m.grid[y][x] !== 1)
          continue;
        const open = m.grid[y + 1][x] === 0 || m.grid[y - 1][x] === 0;
        if (open && Math.floor(hash2(x * 3, y * 7) * 7) === 0) {
          out.push({ x: x + 0.5, y: y + 0.5, kind: "steamPipe" });
          _p++;
        }
      }
  }
  return out.filter((d) => d.x > 0.6 && d.y > 0.6 && d.x < m.w - 0.6 && d.y < m.h - 0.6);
}
function dungeonTraps(m) {
  const T = SCENE_CONFIG.dungeon.trap, cands = [];
  for (let y = 1;y < m.h - 1; y++)
    for (let x = 1;x < m.w - 1; x++) {
      if (m.grid[y][x] !== 0)
        continue;
      const corridor = m.grid[y][x - 1] === 1 && m.grid[y][x + 1] === 1 || m.grid[y - 1][x] === 1 && m.grid[y + 1][x] === 1;
      if (!corridor)
        continue;
      if (Math.hypot(x - m.start.x, y - m.start.y) < 4 || Math.hypot(x - m.chest.x, y - m.chest.y) < 3 || Math.hypot(x - m.bossDoor.x, y - m.bossDoor.y) < 3)
        continue;
      cands.push({ x: x + 0.5, y: y + 0.5, phase: hash2(x * 3, y * 7) * T.periodSec, lastHitCycle: -1 });
    }
  cands.sort((a, b) => hash2(a.x, a.y) - hash2(b.x, b.y));
  const picked = [];
  for (const c of cands) {
    if (picked.length >= T.maxTraps)
      break;
    if (picked.some((q) => Math.hypot(q.x - c.x, q.y - c.y) < 3))
      continue;
    picked.push(c);
  }
  return picked;
}
function hitDummy(d, dmg, isSkill) {
  const crit = Math.random() < critRate();
  const real = Math.max(1, Math.round(dmg * (crit ? S.player.equip.WEAPON === "WPN_KNIGHT_RAPIER" ? 1.75 : 1.5 : 1)));
  d.hp = Infinity;
  SoundSynth.playHit(crit);
  d.wobbleT = 0.45;
  d.hits = (d.hits || 0) + 1;
  d.lastDamage = real;
  d.totalDamage = (d.totalDamage || 0) + real;
  outFloater1043(d, real, crit, isSkill); /* 10-4-3：輸出三色（白/金/暴擊亮金） */
  return real;
}
function dummiesInArc(range, angle) {
  return (S.map.props || []).filter((q) => q.kind === "dummy" && dist(S.player, q) <= range + 0.000000001 && hasLOS(S.player, q) && angDiff(Math.atan2(q.y - S.player.y, q.x - S.player.x), S.player.face) <= angle + 0.000000001);
}
function updateTraps(dt) {
  if (S.player.scene !== "LABYRINTH" || !S.map.traps || S.player.dead)
    return 0;
  let hits = 0;
  const T = SCENE_CONFIG.dungeon.trap;
  for (const tr of S.map.traps) {
    const ph = trapPhaseAt(tr, S.time);
    tr.phaseNow = ph.phase;
    if (ph.phase !== "spike" || tr.lastHitCycle === ph.cycle)
      continue;
    if (Math.floor(S.player.x) !== Math.floor(tr.x) || Math.floor(S.player.y) !== Math.floor(tr.y))
      continue;
    tr.lastHitCycle = ph.cycle;
    if (S.godMode || S.player.state === "dodge" || (S.player.sprintT || 0) > 0 || S.player.iframes > 0)
      continue;
    const dmg = Math.max(1, Math.round(maxHp() * T.damagePct));
    S.player.hp = Math.max(0, S.player.hp - dmg);
    S.player.slowT = Math.max(S.player.slowT || 0, T.slowSec);
    S.player.iframes = Math.max(S.player.iframes || 0, 0.35);
    S.shake = Math.max(S.shake, 0.25);
    hurtFloater1043(S.player, dmg, "地刺 "); /* 10-4-3：受擊鮮紅跳字 */
    hits++;
    if (S.player.hp <= 0)
      onPlayerDeath();
    else
      save(true);
  }
  return hits;
}
function landmarkForFloor(floor, scene) {
  const f = +floor || 1;
  if (scene === "TOWN") {
    const P = townConfig1066(f).portal; /* 10-6-6 F1 傳送門 (32,35) */
    return { floor: f, assetFloor: 1, scene, x: P.x, y: P.y, width: 160, scale: 1, collisionR: 0.8, name: "第 " + f + " 層城鎮中央傳送門", geometryKind: "portal", kind: "portal", label: "第 " + f + " 層中央傳送門（E）", color: "#00E5FF" };
  }
  const cfg = LANDMARK_LAYOUT[f];
  if (!cfg || cfg.scene !== scene)
    return null;
  return { floor: f, scene, x: cfg.x, y: cfg.y, width: cfg.width, scale: cfg.scale, collisionR: cfg.collisionR, name: cfg.name, geometryKind: cfg.geometryKind, kind: "landmark", label: cfg.name, color: "#00E5FF" };
}
function enterScene(scene, floor, opts) {
  endBattle();
  S.autoPath = null;
  const _prevScene = S.player.scene;
  if (_prevScene === "FIELD" && S.player.floor === 1 && scene !== "FIELD" && !S.player.hasSeenFieldGuide) {
    S.player.hasSeenFieldGuide = true;
  }
  S.player.scene = scene;
  if (S._mimic376 && scene !== "LABYRINTH") resetMimic376("scene"); /* 3-7-6 封閉房離場/重登重置回安全狀態,未領取保留 */
  else if (!S._mimic376 && S.player.storyFlags && S.player.storyFlags.f3_mimic_room_locked) S.player.storyFlags.f3_mimic_room_locked = false; /* 重登殘留鎖旗標清掉 */
  S._sceneLockUntil34 = Date.now() + 900; /* 3-4 場景切換鎖：防出城後E連觸回城抖動 */
  if (floor)
    S.player.floor = floor;
  achEvent("scene", { scene: scene, floor: S.player.floor });
  S.monsters = [];
  S.floaters = [];
  S.sprintTrail = [];
  if (scene === "TOWN") {
    if (!S.player.equip.WEAPON)
      S.player.equip.WEAPON = "WPN_TRAINING_SWORD";
    S.player.poison = 0;
    const T = townConfig1066(S.player.floor); /* 10-6-6：F1 56x56、出生/傳送門/出口/木樁/劇情點 x2 */
    S.map = { w: T.map.w, h: T.map.h, walls: null, pillars: [], decor: townDecor(S.player.floor), traps: [], landmarks: [landmarkForFloor(S.player.floor, "TOWN")], props: [landmarkForFloor(S.player.floor, "TOWN"), ...T.dummies.map((d) => ({ x: d.x, y: d.y, label: "訓練木樁", kind: "dummy", hp: Infinity, wobbleT: 0, hits: 0, totalDamage: 0 })), ...NPC_CONFIG.TOWN_NPCS.filter((n) => (!n.requiresBossClear || S.player.bossCleared && S.player.bossCleared[n.requiresBossClear]) && (n.kind !== "npc_info" || S.player.floor >= 2)).map((n) => ({ x: n.gridPos.x * townScale1066(S.player.floor), y: n.gridPos.y * townScale1066(S.player.floor), /* 10-6-6 NPC/商店位置 x2 */ label: n.name + "（E）", kind: n.kind, color: n.indicatorColor, resident: n.kind === "npc_info" })), { x: T.exit.x, y: T.exit.y, label: "出城光柱 → 野外（E）", kind: "exit" }] };
    /* 10-4-1：城鎮物件統一碰撞（建築/山牆屋/攤位/熔爐/路燈/拱門雙柱不可穿越，拱門中央可通行） */
    S.map.townSolids1041 = [...(S.map.decor || []).filter((d) => townSolidRadius1041(d.kind) > 0).map((d) => ({ x: d.x, y: d.y, r: townSolidRadius1041(d.kind) * (d.scale1066 || 1), kind: d.kind })), { x: 14.85 * townScale1066(S.player.floor), y: 12.35 * townScale1066(S.player.floor), r: 0.34 * (S.player.floor === 1 ? 1.6 : 1), kind: "archPillar" }, { x: 16.75 * townScale1066(S.player.floor), y: 12.35 * townScale1066(S.player.floor), r: 0.34 * (S.player.floor === 1 ? 1.6 : 1), kind: "archPillar" }]; /* 10-6-6 碰撞實體跟新尺度 */
    if (S.player.floor === 1)
      S.map.props.push({ x: 45, y: 27.6, label: "夜月薰・情報（E）" /* 3-6-10 名牌/小圖對應:本人白鳥奏 spriteKind=squad(npc_broker_kanade),kind 保留 npc_info 情報功能 */, kind: "npc_info", color: "#FFD76A", resident: true /* 3-6-11 情報本人夜月薰,白鳥奏主線回報分開 */ });
    if (S.player.floor === 8) /* 10-3-1 成就專攻修復：解鎖後仍駐守，駐守劇情不永久錯過 */
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "艾波（E）", kind: "questPartnerTamer", color: "#e88ab0", resident: true, charId: "PARTNER_TAMER" });
    if ([1, 3, 5, 9, 10].includes(S.player.floor))
      S.map.props.push({ x: T.storySpots.questBlack.x, y: T.storySpots.questBlack.y, label: "波琳（E）", kind: "questBlack", color: "#8a9ac2" });
    if (S.player.floor === 4) /* 10-3-1 成就專攻修復：同上 */
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "艾利（E）", kind: "storyElf", color: "#8aa8d8", resident: true, charId: "PARTNER_03" });
    if (S.player.floor === 9)
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "艾利（E）", kind: "questElf9", color: "#8aa8d8" });
    if (S.player.floor === 6)
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "緹娜（E）", kind: "questAxe6", color: "#e8c98a" });
    if (S.player.floor === 7)
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "薇琪（E）", kind: "questPartnerSamurai", color: "#ff8a65" });
    if ([9, 10].includes(S.player.floor))
      S.map.props.push({ x: T.storySpots.story.x + 3 * townScale1066(S.player.floor), y: T.storySpots.story.y - 2.8 * townScale1066(S.player.floor), label: "艾比（E）" /* 10-4-2：西側廣場分區 */, kind: "questRapier", color: "#FF4081" });
    if (S.player.floor === 10)
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "緹娜（E）", kind: "questAxe6", color: "#e8c98a" });
    for (const _bs of CHARACTER_STORIES) {
      if (S.player.floor === _bs.floor && (S.player.bossCleared && S.player.bossCleared[_bs.floor]) && (S.player.unlockedChars || []).includes(_bs.charId))
        S.map.props.push({ x: T.storySpots.story.x - 3.2 * townScale1066(S.player.floor), y: T.storySpots.story.y - 3.4 * townScale1066(S.player.floor), label: "\uD83D\uDC9E " /* 10-4-2：羈絆 NPC 西側分區，不擠右下 */ + _bs.name + "（E）", kind: "bond_" + _bs.charId, color: "#ff7ab8", bondCharId: _bs.charId });
    }
    { let _sqi = 0; /* 10-3-3：同層多支線 NPC 固定錯開座標（不貼地圖邊緣），其後再做全域避讓 */
      const _sqOff = [[-2.8, -2.2], [2.8, -2.6], [-3, 1.8], [0, -4.2]]; /* 10-4-2：支線 NPC 西/中分區錯開，右下不留標籤 */
      for (const _sq of SIDE_QUESTS) {
        if (S.player.floor === _sq.floor && sideQuestAvailable(_sq)) {
          const _o = _sqOff[Math.min(_sqi++, _sqOff.length - 1)];
          S.map.props.push({ x: T.storySpots.story.x + _o[0] * townScale1066(S.player.floor), y: T.storySpots.story.y + _o[1] * townScale1066(S.player.floor), label: _sq.npcName + "（E）", kind: _sq.npcKind, color: "#7be495", sideQuestId: _sq.id });
        }
      } }
    if (S.player.floor === 17) /* 10-3-1 成就專攻修復：同上 */
      S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y, label: "星璃（E）", kind: "questPaladin", color: "#f2b8d0", resident: true, charId: "PARTNER_GUIDE" });
    {
      const _q = currentQuest();
      const _tgt = _q && _q.floor === S.player.floor ? questTarget(_q) : null;
      if (_tgt && _tgt.scene === "TOWN" && !S.map.props.some((p) => p.kind === _tgt.kind))
        S.map.props.push({ x: T.storySpots.story.x, y: T.storySpots.story.y - 2.5 * townScale1066(S.player.floor), label: (_q.npcName || "任務NPC") + "（E）", kind: _tgt.kind, color: "#ffd76a", questEnsure: true });
    }
    { /* 10-3-3 NPC 座標錯開回歸鎖定：支線/羈絆/駐守/劇情 NPC 與所有城鎮 prop 間距 >=1.15，
         重疊時以確定性偏移環避讓（功能 NPC/傳送門/木樁不移動）；解鎖後駐守 NPC 不消失（resident） */
      const _movable = S.map.props.filter((p) => p.sideQuestId || p.bondCharId || p.resident || /^(quest|story|bond_)/.test(p.kind || ""));
      const _ring = [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4], [1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4], [2.8, 0], [-2.8, 0], [0, 2.8], [0, -2.8], [2.8, 1.4], [-2.8, 1.4], [2.8, -1.4], [-2.8, -1.4]];
      for (const _p of _movable) {
        const _minD = (x, y) => Math.min(...S.map.props.filter((q) => q !== _p).map((q) => Math.hypot(q.x - x, q.y - y)));
        if (_minD(_p.x, _p.y) >= 1.15 && walkable(_p.x, _p.y)) continue; /* 10-4-1：NPC 不落河道/建築碰撞圈 */
        for (const [_dx, _dy] of _ring) {
          const _nx = clamp(_p.x + _dx, 1, T.map.w - 1), _ny = clamp(_p.y + _dy, 1, T.map.h - 1);
          if (_minD(_nx, _ny) >= 1.15 && walkable(_nx, _ny)) { _p.x = _nx; _p.y = _ny; break; }
        }
      }
    }
    if (S.player.floor === 1) { /* 3-5 主城可見性：F1 地圖x2後 squad/gate 原座標在手機等角視野外（出生28,44起算螢幕偏移>500px），
       移至出生點/中央水池南側廣場；小緋商人駐中央水池（噴泉）西南旁，三者進城即在視野內 */
      for (const [_kind35, _x35, _y35] of [["squad", 24.8, 40.8], ["gate", 30.6, 42.2]]) {
        const _p35 = S.map.props.find((p) => p.kind === _kind35);
        if (_p35) { const _c35 = _placeClear35(_x35, _y35); _p35.x = _c35.x; _p35.y = _c35.y; }
      }
      /* 3-6-1 熱修：3-6 駐點(29.0,41.8)正落在柱廊柱(29.24,41.66)碰撞圈(r0.51)內，被 _placeClear35 推到(29.4,42.49)貼柱，
         手機真機只露右緣一角且被柱遮。新駐點(27.7,42.5)：出生(28,44)正前方開闊處 sx=+38px、sy=-29px（螢幕x≈233/390），
         離柱1.75/長椅1.14/gate NPC 2.87，_placeClear35 不再推位；徘徊半徑0.3（見 updateNpcWander31）不逛出初始視野、不被柱擋。 */
      const _mc35 = _placeClear35(27.7, 42.5);
      S.map.props.push({ x: _mc35.x, y: _mc35.y, label: "神祕商人・小緋（E）", kind: "xiaofeiMerchant", color: "#ff5c7a", resident: true });
      /* 3-6-8 鳥居地標(51,45.5):雙柱世界座標±(1.15,-1.15)碰撞r0.42、繪馬架/石燈籠小碰撞,
         中央與參道(向南至53.5,48)可通行互動,不擋傳送門(32,35)與南大道主通道(x=32) */
      S.map.townSolids1041.push(
        { x: 52.15, y: 44.35, r: 0.42, kind: "toriiPillar368" },
        { x: 49.85, y: 46.65, r: 0.42, kind: "toriiPillar368" },
        { x: 52.63, y: 43.87, r: 0.40, kind: "emaRack368" },
        { x: 53.0, y: 44.63, r: 0.32, kind: "stoneLantern368" },
        { x: 50.13, y: 47.5, r: 0.32, kind: "stoneLantern368" });
      S.map.props.push({ x: 51, y: 45.5, label: "初詣鳥居（E）", kind: "torii368", color: "#ff6a4a", resident: true });
      /* 3-6-8 祈願少女巡邏改鳥居參道附近(52.4,46.9,半徑0.75),與小緋(27.7,42.5)東西錯開;
         承3-6-1參道巡邏,駐點由中央廣場東側移至鳥居參道 */
      S.map.props.push({ x: 52.4, y: 46.9, label: "祈願少女（E）", kind: "nyPray361", color: "#ffb8d8", resident: true });
    }
    if (opts && opts.spawn === "plaza") {
      S.player.x = T.portal.x;
      S.player.y = T.portal.y + 3.5 * townScale1066(S.player.floor); /* 10-6-6 廣場落點 x2 */
    } else {
      S.player.x = T.spawn.x;
      S.player.y = T.spawn.y;
    }
    { const _st375 = duduStage375(), _a375 = _duduAnchor375(); /* 3-7-5 駐點prop */
      if (_st375 === "relic") S.map.props.push({ x: _a375.x - 1.1, y: _a375.y - 0.6, label: "冒險者遺物箱（E）", kind: "duduRelic375", color: "#c9a86a", resident: true });
      else S.map.props.push({ x: 24.4 * townScale1066(S.player.floor), y: 15.4 * townScale1066(S.player.floor), /* 3-7-9 商隊房屋門口(情報官旁房屋25.9,13.8前) */ label: _st375 === "rescue" ? "緹娜的商隊房屋・尋回中（E）" : _st375 === "apple" ? "緹娜的商隊房屋・回訪點（E）" : "緹娜的商隊房屋（E）", kind: "duduCaravan375", color: "#e8c98a", resident: true });
      if (_st375 === "apple" && !S.map.props.some((p) => p.kind === "questPartnerTamer"))
        S.map.props.push({ x: _a375.x + 1.2, y: _a375.y - 0.6, label: "艾波（E）", kind: "questPartnerTamer", color: "#e88ab0", resident: true, charId: "PARTNER_TAMER" }); }
    if (S.player.floor === 3) { const _bc376 = _placeClear35(T.spawn.x - 3.4 * townScale1066(3), T.spawn.y + 1.6 * townScale1066(3), 0.9); /* 3-7-6 F3主城角落/林緣公告旁短劇NPC,不搶白鳥/夜月席次 */
      S.map.props.push({ x: _bc376.x, y: _bc376.y, label: "鈴鐺旅人・夜影（E）", kind: "blackcat376", color: "#23202e", resident: true }); }
    resetDuduHome35(); /* 3-5/3-7-5 進主城嘟嘟回階段錨點，進城即可見 */
  } else if (scene === "FIELD") {
    const _lm = landmarkForFloor(S.player.floor, "FIELD");
    const _layout104 = genFieldLayout104(S.player.floor); /* 10-4：隨機迷宮入口＋不可穿越物件＋據點群聚（每次生成重擲） */
    const _decor104 = fieldDecor(S.player.floor).filter((d) => d.kind === "signpost" || Math.hypot(d.x - _layout104.lab.x, d.y - _layout104.lab.y) > 2.4 && !_layout104.obstacles.some((o) => Math.hypot(d.x - o.x, d.y - o.y) < o.r + 0.9));
    const _sign104 = _decor104.find((d) => d.kind === "signpost");
    if (_sign104) { /* 路標方向同步本次隨機入口 */
      const _a104 = Math.atan2(_layout104.lab.y - _sign104.y, _layout104.lab.x - _sign104.x);
      _sign104.label = "路標：迷宮 " + ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"][Math.round((_a104 + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8];
    }
    S.map = { w: 42, h: 42, walls: null, pillars: SCENE_CONFIG.field.pillars.map((p) => ({ ...p })), decor: _decor104, traps: [], landmarks: _lm ? [_lm] : [], obstacles: _layout104.obstacles, camps: _layout104.camps, labEntrance104: _layout104.lab, fieldLayout104: _layout104, props: [{ x: 2, y: 2, label: "回城鎮傳送陣（E）", kind: "town" }, { x: _layout104.lab.x, y: _layout104.lab.y, label: "迷宮入口（E）", kind: "lab" }] };
    /* 10-6-5：野外地形元件碰撞（山壁/松樹/馬車/木箱/酒桶/路碑/柵欄不可穿越；decorOnly 不重複繪製） */
    for (const _d1065 of _decor104) {
      const _r1065 = townSolidRadius1041(_d1065.kind);
      if (_r1065 > 0) S.map.obstacles.push({ x: _d1065.x, y: _d1065.y, r: _r1065, kind: _d1065.kind, label: _d1065.label || "", campId: null, decorOnly1065: true });
    }
    S.lastLabEntrance = { floor: S.player.floor, x: _layout104.lab.x, y: _layout104.lab.y };
    if (S.player.floor === 3)
      S.map.props.push({ x: 35, y: 24.5, label: "孤軍奮戰的巨斧戰士（E）", kind: "storyAxe", color: "#FF9100" });
    if (S.player.floor === 8) /* 10-3-1 成就專攻修復：同上 */
      S.map.props.push({ x: 21, y: 21, label: "艾波（E）", kind: "questPartnerTamer", color: "#e88ab0" });
    S.player.x = 3;
    S.player.y = 3;
    if (opts && opts.spawn === "labEntrance") { /* 10-4：入口每次生成隨機，撤退石階返回本次入口旁合法點（不卡進阻擋物） */
      let _placed104 = false;
      for (const [_dx104, _dy104] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7], [0, -2.3], [0, 2.3], [-2.3, 0], [2.3, 0]]) {
        const _nx104 = clamp(_layout104.lab.x + _dx104, 0.7, 41.3), _ny104 = clamp(_layout104.lab.y + _dy104, 0.7, 41.3);
        if (walkable(_nx104, _ny104)) {
          S.player.x = _nx104;
          S.player.y = _ny104;
          _placed104 = true;
          break;
        }
      }
      if (!_placed104) {
        S.player.x = 3;
        S.player.y = 3;
      }
    }
    spawnFieldMonsters();
    maybeSpawnLost();
  } else if (scene === "LABYRINTH") {
    S.fogSeen = new Set;
    S.lastFogCell = "";
    const _labProp = S.map.props.find((q) => q.kind === "lab");
    if (_labProp)
      S.lastLabEntrance = { floor: S.player.floor, x: _labProp.x, y: _labProp.y };
    S.player.mazeSeeds = S.player.mazeSeeds || {};
    if (S.player.mazeSeeds[S.player.floor] == null)
      S.player.mazeSeeds[S.player.floor] = Date.now() % 1e5;
    let m, tries = 0;
    do {
      m = genMaze(S.player.mazeSeeds[S.player.floor] + tries * 7919);
      tries++;
    } while (!mazeConnected(m) && tries < 50);
    S.map = { w: m.w, h: m.h, walls: m.grid, pillars: [], decor: dungeonDecor(m, S.player.floor), traps: dungeonTraps(m), landmarks: [], stairsArmed: false, props: [{ x: m.start.x + 0.5, y: m.start.y + 0.5, label: "撤退石階（按 E 返回野外）", kind: "field" }], chest: { x: m.chest.x + 0.5, y: m.chest.y + 0.5, opened: !!(S.player.chestOpened && S.player.chestOpened[S.player.floor]), mimic: !!m.mimic }, water: new Set, bossDoor: { x: m.bossDoor.x + 0.5, y: m.bossDoor.y + 0.5 }, seed: m };
    S.player.x = m.start.x + 0.5;
    S.player.y = m.start.y + 0.5;
    if (S.player.floor === 4) {
      const _keep = new Set([m.start.x + "," + m.start.y, m.chest.x + "," + m.chest.y, m.bossDoor.x + "," + m.bossDoor.y, ...m.rooms.map((r) => Math.floor(r.x) + "," + Math.floor(r.y))]);
      const _reach = () => {
        const seen = new Set([m.start.x + "," + m.start.y]), q = [[m.start.x, m.start.y]];
        while (q.length) {
          const [cx, cy] = q.shift();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx, ny = cy + dy, k = nx + "," + ny;
            if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen.has(k) || m.grid[ny][nx] === 1 || S.map.water.has(k))
              continue;
            seen.add(k);
            q.push([nx, ny]);
          }
        }
        return seen.has(m.chest.x + "," + m.chest.y) && seen.has(m.bossDoor.x + "," + m.bossDoor.y);
      };
      for (let y = 1;y < m.h - 1; y++)
        for (let x = 1;x < m.w - 1; x++) {
          if (m.grid[y][x] !== 0 || _keep.has(x + "," + y))
            continue;
          if (hash2(x * 7 + 4, y * 13 + 4) < 0.16) {
            S.map.water.add(x + "," + y);
            if (!_reach())
              S.map.water.delete(x + "," + y);
          }
        }
    }
    revealFog();
    const pool = Object.values(MONSTER_CONFIG).filter((c) => c.floor === S.player.floor && (c.zone === "DUNGEON" || c.zone === "BOTH"));
    {
      let _spawned = 0;
      const _rooms = m.rooms.slice(2);
      for (let ri = 0;ri < _rooms.length && _spawned < 23; ri++) {
        const r = _rooms[ri], cnt = ri < 9 ? 2 : 1;
        for (let k = 0;k < cnt && _spawned < 23; k++) {
          let { x: mx, y: my } = r;
          for (let tr = 0;tr < 30; tr++) {
            const ox = (Math.random() * 2 - 1) * 1.6, oy = (Math.random() * 2 - 1) * 1.6;
            if (walkable(r.x + ox, r.y + oy)) {
              mx = r.x + ox;
              my = r.y + oy;
              break;
            }
          }
          if (pool.length && walkable(mx, my)) {
            S.monsters.push(makeMonster(pool[Math.floor(Math.random() * pool.length)], mx, my));
            _spawned++;
          }
        }
      }
    }
    if (pool.length) {
      const _elite = pool.find((c) => c.isElite) || pool[0];
      const _gc = JSON.parse(JSON.stringify(_elite));
      _gc.isElite = true;
      _gc.name = _elite.name + "（寶藏守衛）";
      _gc.stats.maxHp = Math.round(_elite.stats.maxHp * 1.4);
      let _gx = m.chest.x + 2.5, _gy = m.chest.y + 0.5;
      if (!walkable(_gx, _gy)) {
        _gx = m.chest.x + 0.5;
        _gy = m.chest.y + 2.5;
      }
      if (!walkable(_gx, _gy)) {
        _gx = m.chest.x + 0.5;
        _gy = m.chest.y + 0.5;
      }
      const _guard = makeMonster(_gc, _gx, _gy);
      _guard.isChestGuard = true;
      S.monsters.push(_guard);
    }
    { /* 2-20 刺客隨機每層迷宮出現＋F11起第二個寶箱（神秘寶箱→寶箱房） */
      const _rooms220 = m.rooms.slice(1);
      const _pos220 = [];
      for (let i = 0; i < assassinCount220(S.player.floor) && _rooms220.length; i++) {
        const _r220 = _rooms220[Math.floor(Math.random() * _rooms220.length)];
        _pos220.push({ x: _r220.x + (Math.random() * 2 - 1), y: _r220.y + (Math.random() * 2 - 1) });
      }
      spawnAssassins220(_pos220);
      if (S.player.floor >= 11 && _rooms220.length) {
        const _cr220 = _rooms220[Math.floor(Math.random() * _rooms220.length)];
        S.map.props.push({ x: _cr220.x, y: _cr220.y, label: "神秘寶箱（E）", kind: "chestRoom220", opened: false });
      }
    }
    placeDualChest376(m); /* 3-7-6 F3-F20雙寶箱(F3真+假/F4+主+副) */
    if (S.player.floor === 2) {
      const _bd = S.map.bossDoor;
      const _cands = m.rooms.slice(1).filter((r) => Math.hypot(r.x - _bd.x, r.y - _bd.y) > 4 && Math.hypot(r.x - S.map.chest.x, r.y - S.map.chest.y) > 3);
      const _room = (_cands.length ? _cands : m.rooms.slice(1)).sort((a, b) => Math.hypot(b.x - _bd.x, b.y - _bd.y) - Math.hypot(a.x - _bd.x, a.y - _bd.y))[0];
      if (_room) {
        let { x: _ax, y: _ay } = _room;
        for (const [_dx, _dy] of [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [0, 0]]) {
          if (walkable(_room.x + _dx, _room.y + _dy) && Math.hypot(_room.x + _dx - _bd.x, _room.y + _dy - _bd.y) > 3.5) {
            _ax = _room.x + _dx;
            _ay = _room.y + _dy;
            break;
          }
        }
        S.map.props.push({ x: _ax, y: _ay, label: "艾比（E）", kind: "storyRapier", color: "#FF4081" });
      }
    }
    if (S.player.floor === 3 && m.rooms[2])
      S.map.props.push({ x: m.rooms[2].x, y: m.rooms[2].y, label: "夜精靈女騎士（E）", kind: "storyElf", color: "#b8a8ff" });
    if (S.player.floor === 6 && m.rooms[1])
      S.map.props.push({ x: m.rooms[1].x, y: m.rooms[1].y, label: "緹娜（E）", kind: "questAxe6", color: "#e8c98a" });
    maybeSpawnLost();
  } else if (scene === "BOSS") {
    if (!BOSS_CONFIG[S.player.floor]) {
      S.bannerColor = null;
      S.banner = "第 " + S.player.floor + " 層領主不存在（1~20 層）";
      S.bannerT = 3;
      enterScene("TOWN", Math.min(S.player.floor, CONFIG.PLAYABLE_FLOOR));
      return;
    }
    S.map = { w: 18, h: 18, walls: null, pillars: [{ x: 5, y: 5 }, { x: 13, y: 5 }, { x: 5, y: 13 }, { x: 13, y: 13 }], decor: [], traps: [], landmarks: [], props: [] };
    S.player.x = 9;
    S.player.y = 15;
    const _bcfg = BOSS_CONFIG[S.player.floor];
    beginBattle("boss");
    /* 10-6-5 Congratulations 結算統計（進房起算；Dead=隊長陣亡次數+搭檔力竭次數） */
    S._bossBattle1065 = { start: performance.now(), maxHit: 0, dead: 0, lastAttacker: null, mvp: null };
    const b = makeMonster(_bcfg, 7.5, 6);
    if (S.player.floor === 2 && !S.player.partnerId) { b.hp = Math.round(b.hp * BALANCE_1026.earlySoloBoss.f2HpMult); b.cfg = JSON.parse(JSON.stringify(b.cfg)); b.cfg.stats.maxHp = b.hp; }
    b.isBoss = true;
    if (_bcfg.summonSkill) b.cds[_bcfg.summonSkill.id] = 6; /* 3-7-13 召喚初始CD 6s,之後CD 50s */
    S.monsters = [b];
    if (_bcfg.twin) {
      const b2 = makeMonster(_bcfg.twin, 10.5, 6);
      b2.isBoss = true;
      if (_bcfg.twin.summonSkill) b2.cds[_bcfg.twin.summonSkill.id] = 14; /* 3-7-13 雙子召喚錯開 */
      S.monsters.push(b2);
    }
    S.bannerColor = null;
    S.banner = _bcfg.twin ? _bcfg.name + " 與 " + _bcfg.twin.name + " — 雙子領主：須在 10 秒內先後擊殺，否則互復活！" : _bcfg.name + " — " + _bcfg.title;
    S.bannerT = 3.5;
    SoundSynth.playBossWarning();
    if (S.player.partnerId) {
      for (const b2 of S.monsters) {
        b2.hp = Math.round(b2.hp * ({ 1: 1.2, 2: 1.35, 3: 1.7, 4: 1.8, 5: 2, 6: 2, 7: 2, 8: 2, 9: 1.6, 10: 2 }[S.player.floor] || 1.5));
        b2.cfg = JSON.parse(JSON.stringify(b2.cfg));
        b2.cfg.stats.maxHp = b2.hp;
      }
    }
  }
  {
    const _q2 = currentQuest();
    const _t2 = _q2 && _q2.floor === S.player.floor ? questTarget(_q2) : null;
    if (_t2 && _t2.scene === scene && scene !== "TOWN" && !S.map.props.some((p) => p.kind === _t2.kind)) {
      let _px = S.player.x + 1.5, _py = S.player.y;
      if (scene === "LABYRINTH" && S.map.seed && S.map.seed.rooms[1]) {
        _px = S.map.seed.rooms[1].x;
        _py = S.map.seed.rooms[1].y;
      }
      if (!walkable(_px, _py)) {
        _px = S.player.x;
        _py = S.player.y;
      }
      S.map.props.push({ x: _px, y: _py, label: (_q2.npcName || "任務NPC") + "（E）", kind: _t2.kind, color: "#ffd76a", questEnsure: true });
    }
  }
  S.player.x = clamp(S.player.x, 0.6, S.map.w - 0.6);
  S.player.y = clamp(S.player.y, 0.6, S.map.h - 0.6);
  syncPartner();
  if (S.partner) {
    S.partner.x = S.player.x + 1;
    S.partner.y = S.player.y;
    if (!walkable(S.partner.x, S.partner.y)) {
      let placed = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) {
        if (walkable(S.player.x + dx, S.player.y + dy)) {
          S.partner.x = S.player.x + dx;
          S.partner.y = S.player.y + dy;
          placed = true;
          break;
        }
      }
      if (!placed) {
        S.partner.x = S.player.x;
        S.partner.y = S.player.y;
      }
    }
    if (scene === "TOWN") {
      S.partner.hp = partnerMaxHp();
      S.partner.down = false;
      S.player._partnerHp = S.partner.hp;
      S.player._partnerDown = false;
    }
  }
  if (scene === "TOWN")
    healFullParty("town");
  TileAssets.loadFloor(S.player.floor);
  ensureQuestState();
  updateQuestMarkers();
  if (typeof ensureSprintButton === "function")
    ensureSprintButton();
  if (typeof syncBbhMenuLocks === "function")
    syncBbhMenuLocks();
  if (!S.onboardingActive)
    showLocationWatermark(scene, S.player.floor);
  placeXiaofeiQuest35(); /* 3-5 當前階段小緋落點（未買卡/未到階段不出現） */
  save(true);
  if (scene === "TOWN" && S.player.floor === 1 && !S.onboardingActive && !S.player.hasSeenIntro && typeof start黑咲玲奈Guide === "function")
    start黑咲玲奈Guide();
}
function maybeSpawnLost() {
  if (S.player.lost && S.player.lost.floor === S.player.floor && S.player.lost.scene === S.player.scene) {
    let lx = S.player.lost.x, ly = S.player.lost.y;
    if (S.map.walls) {
      let best = null, bd = 1e9;
      for (let y = 0;y < S.map.h; y++)
        for (let x = 0;x < S.map.w; x++)
          if (S.map.walls[y][x] === 0) {
            const d = (x + 0.5 - lx) ** 2 + (y + 0.5 - ly) ** 2;
            if (d < bd) {
              bd = d;
              best = { x: x + 0.5, y: y + 0.5 };
            }
          }
      if (best) {
        lx = best.x;
        ly = best.y;
      }
    }
    S.map.props.push({ x: lx, y: ly, label: "遺失光點：" + ITEM_CONFIG[S.player.lost.itemId].name, kind: "lost" });
  }
}
function buyItem(id, after, qty1066) { /* 10-6-6：道具商店數量（消耗品 1~99；裝備單件 qty 恆 1） */
  qty1066 = qty1066 == null ? 1 : qty1066;
  const it = ITEM_CONFIG[id];
  if (!it)
    return false;
  const _now = Date.now();
  if (S._buyLockUntil && _now < S._buyLockUntil)
    return false;
  let unlock = 1;
  for (const k in SHOP_CONFIG) {
    const list = SHOP_CONFIG[k].itemsForSale || [];
    const e = list.find((x) => x.itemId === id);
    if (e)
      unlock = e.unlockFloor;
  }
  if (S.player.unlocked < unlock) {
    S.bannerColor = null;
    S.banner = it.name + " 需解鎖第 " + unlock + " 層";
    S.bannerT = 2;
    return false;
  }
  if (it.slot && S.player.equip[it.slot] === id) {
    S.bannerColor = null;
    S.banner = "已裝備 " + it.name;
    S.bannerT = 1.5;
    return false;
  }
  if (!Number.isInteger(qty1066) || qty1066 < 1 || qty1066 > 99 || (it.slot && qty1066 !== 1)) {
    S.bannerColor = null;
    S.banner = "購買數量不合法";
    S.bannerT = 1.5;
    return false;
  }
  const _total1066 = it.price * qty1066;
  if (S.player.col < _total1066) {
    S.bannerColor = null;
    S.banner = "金幣不足";
    S.bannerT = 1.5;
    return false;
  }
  S._buyLockUntil = _now + 350;
  S.player.col -= _total1066;
  achEvent("buy", { id: id, price: _total1066, qty: qty1066 });
  if (it.slot) {
    const old = S.player.equip[it.slot];
    if (old)
      addItem(old, 1);
    S.player.equip[it.slot] = id;
    S.player.hp = Math.min(S.player.hp, maxHp());
  } else
    addItem(id, qty1066);
  S.bannerColor = null;
  S.banner = "已購買 " + it.name + (qty1066 > 1 ? " x" + qty1066 : "") + (it.slot ? "（已自動裝備，舊裝備回背包）" : "");
  S.bannerT = 2.5;
  logMsg("system", "購買 " + it.name + (qty1066 > 1 ? " x" + qty1066 : "") + "，-" + _total1066 + " 金幣");
  tutorialOnBuy(id);
  save(true);
  (after || openShop)();
  shopkeeperWink105(); /* 10-5 成交：千尋屋小春 A槽切 wink */
  return true;
}
function sellItem(id, after) {
  const it = ITEM_CONFIG[id];
  if (it && it.questItem) { S.bannerColor = "#ff7b7b"; S.banner = it.name + " 是任務道具，不可販賣"; S.bannerT = 2; return false; } /* 3-6-8 */
  if (!it || (S.player.bag[id] || 0) <= 0) {
    S.bannerColor = null;
    S.banner = "沒有可出售的 " + (it ? it.name : id);
    S.bannerT = 1.5;
    return false;
  }
  const price = sellPriceFor(id);
  addItem(id, -1);
  S.player.col += price;
  achEvent("sell", { col: price });
  S.bannerColor = null;
  S.banner = "出售 " + it.name + "，+" + price + " 金幣";
  S.bannerT = 2;
  logMsg("system", "出售 " + it.name + "，+" + price + " 金幣");
  save(true);
  (after || (() => openEquipShop("sell")))();
  return true;
}
function alchemy(i) {
  const r = SHOP_CONFIG.ITEM_SHOP.alchemyRecipes[i];
  if (!r)
    return false;
  if ((S.player.bag[r.reqMat] || 0) < r.reqCount || S.player.col < r.colCost) {
    S.bannerColor = null;
    S.banner = "煉金材料或 金幣 不足（需 " + ITEM_CONFIG[r.reqMat].name + " x" + r.reqCount + " + " + r.colCost + " 金幣）";
    S.bannerT = 2;
    return false;
  }
  addItem(r.reqMat, -r.reqCount);
  S.player.col -= r.colCost;
  addItem(r.outputItemId, r.outputCount);
  S.bannerColor = null;
  S.banner = "煉金成功：" + ITEM_CONFIG[r.outputItemId].name + " x" + r.outputCount;
  S.bannerT = 2.5;
  logMsg("system", "素材煉金：獲得 " + ITEM_CONFIG[r.outputItemId].name + " x" + r.outputCount);
  save(true);
  openItemShop("alchemy");
  shopkeeperWink105(); /* 10-5 煉金成交同切 wink */
  return true;
}
function salvageEquip(id) {
  const it = ITEM_CONFIG[id];
  if (!it || !it.slot || it.undroppable || (S.player.bag[id] || 0) <= 0) {
    S.bannerColor = null;
    S.banner = "此物品無法拆解";
    S.bannerT = 1.5;
    return false;
  }
  const yields = salvageYieldFor(id);
  addItem(id, -1);
  achEvent("salvage", { id: id });
  for (const y of yields) addItem(y.matId, y.count);
  S.bannerColor = null;
  S.banner = "拆解 " + it.name + " → " + salvageYieldText(id);
  S.bannerT = 2.5;
  logMsg("system", "裝備拆解：" + it.name + " → " + salvageYieldText(id));
  save(true);
  openForge("salvage");
  return true;
}
function tryUpgrade(useProtect) {
  const wid = S.player.equip.WEAPON;
  if (!wid)
    return false;
  const lv = weaponUpgradeLv();
  if (lv >= weaponMaxUpgradeLv(wid))
    return false;
  const tier = forgeTierFor(wid, lv + 1);
  if (!tier)
    return false;
  if (S.player.col < tier.colCost || (S.player.bag[tier.reqMat] || 0) < tier.matCount) {
    S.bannerColor = null;
    S.banner = "金幣或材料不足";
    S.bannerT = 2;
    return false;
  }
  if (useProtect && (S.player.bag.PROTECT_STONE || 0) <= 0) {
    S.bannerColor = null;
    S.banner = "保護石不足";
    S.bannerT = 2;
    return false;
  }
  S.player.col -= tier.colCost;
  addItem(tier.reqMat, -tier.matCount);
  S.player.upgrades = S.player.upgrades || {};
  if (Math.random() < tier.successRate) {
    setUpgradeLv("leader", "WEAPON", wid, lv + 1);
    S.bannerColor = null;
    S.banner = "強化成功！" + ITEM_CONFIG[wid].name + " +" + (lv + 1);
  } else {
    if (useProtect && !tier.noDowngrade) {
      addItem("PROTECT_STONE", -1);
      S.bannerColor = null;
      S.banner = "強化失敗，保護石抵銷降級（維持 +" + lv + "）";
    } else if (useProtect && tier.noDowngrade) {
      S.bannerColor = null;
      S.banner = "強化失敗，維持 +" + lv + "（高階不降級，保護石未消耗）";
    } else if (tier.noDowngrade) {
      S.bannerColor = null;
      S.banner = "強化失敗，維持 +" + lv + "（高階不降級）";
    } else {
      setUpgradeLv("leader", "WEAPON", wid, Math.max(0, lv - 1));
      S.bannerColor = null;
      S.banner = "強化失敗，降至 +" + getUpgradeLv("leader", "WEAPON", wid);
    }
  }
  S.bannerT = 3;
  window._forgeMsg = S.banner;
  questOnUpgrade();
  tutorialOnUpgrade();
  save(true);
  if (localStorage.getItem("bbh_manual_save_v1"))
    save(true, true);
  openForge("upgrade");
  return true;
}
function usePowerPotion() {
  if (S.player.dead || S.paused || (S.player.bag.POTION_ATK_BUFF || 0) <= 0)
    return false;
  addItem("POTION_ATK_BUFF", -1);
  S.player.powerT = 30;
  save(true);
  floater(S.player, "力量藥劑 ATK+25%（30秒）", "#ffab40");
  logMsg("system", "使用狂暴力量藥劑：攻擊 +25%，持續 30 秒");
  return true;
}
function useAntidote() {
  if (S.player.dead || S.paused || !S.player.bag.CRYSTAL_ANTIDOTE || !(S.player.poison > 0))
    return false;
  addItem("CRYSTAL_ANTIDOTE", -1);
  S.player.poison = 0;
  save(true);
  floater(S.player, "解毒", "#7be495");
  return true;
}
function npcHasQuest(kind) {
  const tut = tutorialQ0Step();
  if (tut && tut.kind === kind)
    return true;
  ensureQuestState();
  const q = currentQuest();
  if (!q)
    return false;
  const tgt = questTarget(q); /* 3-6-10 跨層回報/接取:同名NPC在任一層城鎮皆認(原樓層不符直接false=白鳥奏不理人) */
  return !!(tgt && tgt.kind === kind && S.player.scene === tgt.scene);
}
function openFunctionalNpc(p) {
  const kind = p.kind === "shop" ? "shopItem" : p.kind;
  const shopMap = {
    shopItem: ["\uD83C\uDFEA 開啟商店", () => openItemShop("buy")],
    shopEquip: ["\uD83C\uDFEA 開啟商店", () => openEquipShop("buy")],
    forge: ["\uD83D\uDD28 進入鍛造", () => openForge("upgrade")],
    squad: ["\uD83D\uDC65 進入編隊", () => openSquad()],
    gate: ["\uD83C\uDF00 進入傳送", () => openGate()],
    npc_info: ["\uD83D\uDDDE️ 情報委託 / 購買情報", () => openNpcInfoIntel()]
  };
  const sm = shopMap[kind];
  if (!sm)
    return false;
  logMsg("npc", npcLines[kind] || npcLines.shopItem || "");
  const _story = findStoryScriptForProp(p);
  return openNpcHub(kind, { /* 3-6-10 情報代理 hub 頭像/名字=白鳥奏(與名牌/小圖一致),情報功能不變 */
    greeting: undefined,
    hasQuest: npcHasQuest(kind),
    shopLabel: sm[0],
    shopWindow: kind === "shopItem" || kind === "shopEquip", /* 10-5 道具/武具商店走紅色獨立視窗 */
    onShop: sm[1],
    hasStory: !!_story,
    storyLabel: _story ? "\uD83D\uDCD6 劇情《" + _story.title + "》" : null,
    onStory: _story ? () => playStoryScript(_story.id, p) : null,
    onQuest: () => {
      if (tutorialInteract(p))
        return;
      if (questInteract(p))
        return;
      openStoryModal("任務", "目前沒有與我相關的未完成任務。需要補給或裝備的話，隨時歡迎。", [{ label: "\uD83C\uDFEA " + sm[0].replace(/^[^ ]+ /, ""), fn: sm[1] }, { label: "返回", fn: () => openFunctionalNpc(p) }], kind);
    }
  });
}
function openBlackSwordsman(p) {
  const chat = () => openStoryModal("波琳", "波琳：「跟緊我的劍。活下來，我們再談以後的事。」<br>隊長：「緋紅誓約必須團結——我不會讓任何人白白送死。」<br>波琳：「情報我會分享，練功點也一樣。準備好就接下任務吧。」", [{ label: "✨ 接取任務", fn: () => {
    if (!questInteract(p))
      openBlackSwordsman(p);
  } }], "PARTNER_BLACK_BLADE", { commission: { name: "波琳的委託", objective: "與波琳確認當前主線任務（無相關任務時返回選單）", reward: "主線劇情推進／夥伴情報" } });
  return openNpcHub("PARTNER_BLACK_BLADE", {
    hasQuest: npcHasQuest("questBlack"),
    shopLabel: "\uD83D\uDCAC 聊天 / 情報",
    greeting: "波琳：「跟緊我的劍。活下來，我們再談以後的事。」",
    onShop: chat,
    onQuest: () => {
      if (questInteract(p))
        return;
      chat();
    }
  });
}

/* ===== 2-20 刺客機制＋寶箱房＋嘟嘟主城走動（Chen 新規格）=====
   刺客：每層迷宮隨機出現 F1-5 一隻、F6-10 兩隻、F11-15 三隻、F16-20 四隻，
   用現有刺客怪圖/數值（影縫忍殺者/影刃刺客 clone，不改核心數值）。
   寶箱房：F11 起迷宮兩個寶箱，其中一個（神秘寶箱）傳送到房間有二十隻刺客，
   打完才出現出口回到原本位置。嘟嘟：主城隨機走動、偶爾停下，點她喵一聲
   （WebAudio 合成）隨機贈金幣或生命藥水，一天限定三次（存檔記日期次數）。 */
function assassinCount220(floor) { return Math.ceil((+floor || 1) / 5); }
function assassinCfg220() {
  const base = S.player.floor >= 11 ? MONSTER_CONFIG.SMILING_ASSASSIN : MONSTER_CONFIG.ASSASSIN;
  const cfg = JSON.parse(JSON.stringify(base || MONSTER_CONFIG.ASSASSIN));
  cfg.floor = S.player.floor;
  return cfg;
}
function spawnAssassins220(positions) {
  let n = 0;
  for (const pos of positions) {
    if (!walkable(pos.x, pos.y)) continue;
    const m = makeMonster(assassinCfg220(), pos.x, pos.y);
    m.isAssassin220 = true;
    S.monsters.push(m);
    n++;
  }
  return n;
}
function enterChestRoom220() {
  if (S._chestRoom220) return false;
  S._chestRoom220 = { map: S.map, monsters: S.monsters, x: S.player.x, y: S.player.y,
                      fogSeen: S.fogSeen, lastFogCell: S.lastFogCell, cleared: false };
  const W2 = 18, H2 = 18, grid = [];
  for (let y = 0; y < H2; y++) { grid.push([]); for (let x = 0; x < W2; x++) grid[y].push(x === 0 || y === 0 || x === W2 - 1 || y === H2 - 1 ? 1 : 0); }
  S.map = { w: W2, h: H2, walls: grid, pillars: [], decor: [], traps: [], landmarks: [], props: [],
            chest: null, bossDoor: null, water: new Set, seed: null, chestRoom220: true };
  S.fogSeen = new Set; S.lastFogCell = "";
  S.player.x = 9; S.player.y = 15.5;
  if (S.partner) { S.partner.x = 8; S.partner.y = 15.5; }
  S.monsters = [];
  const pos = [];
  for (let i = 0; i < 20; i++) pos.push({ x: 2.5 + (i % 5) * 3.2, y: 2.5 + Math.floor(i / 5) * 2.8 });
  spawnAssassins220(pos);
  revealFog();
  S.bannerColor = "#ff5c5c";
  S.banner = "⚠ 神秘寶箱是陷阱！二十隻刺客包圍——打完才會出現出口！";
  S.bannerT = 3.5;
  logMsg("monster", "寶箱房：二十隻刺客現身，打完出現出口");
  return true;
}
function exitChestRoom220() {
  const r = S._chestRoom220;
  if (!r || !r.cleared) return false;
  S.map = r.map; S.monsters = r.monsters; S.fogSeen = r.fogSeen; S.lastFogCell = r.lastFogCell;
  S.player.x = r.x; S.player.y = r.y;
  if (S.partner) { S.partner.x = r.x + 1; S.partner.y = r.y; }
  S._chestRoom220 = null;
  revealFog();
  S.bannerColor = null;
  S.banner = "離開寶箱房，回到原本位置。";
  S.bannerT = 2.5;
  save(true);
  return true;
}
function checkChestRoom220() {
  const r = S._chestRoom220;
  if (!r || r.cleared) return false;
  if (S.monsters.some((m) => m.isAssassin220 && m.hp > 0)) return false;
  r.cleared = true;
  S.map.props.push({ x: 9, y: 2.5, label: "出口（按 E 回到原本位置）", kind: "chestRoomExit220" });
  S.bannerColor = null;
  S.banner = "刺客全滅！出口出現了（房間上方，按 E 離開）。";
  S.bannerT = 3.5;
  logMsg("system", "寶箱房刺客全滅，出口出現");
  return true;
}

/* ===== 3-1 NPC小範圍走動（主城）;3-6-4 擴及野外/迷宮+admin =====
   檢查發現野外/迷宮劇情NPC(storyAxe/questPartnerTamer/storyRapier/storyElf/questAxe6)與
   小緋尋訪身影在非主城場景永遠靜止單幀;改為三場景皆小範圍徘徊播多幀走路:
   主城半徑不變,野外/迷宮半徑0.55錨點踱步(受困/任務NPC不離開原地太遠、靠近玩家停下回待機),
   目標與每步皆 walkable 檢查不穿牆。BOSS 房無 NPC prop 不受影響。不改數值/冷卻/存檔。 */
var NPC_WANDER31 = ["shopItem","shopEquip","forge","squad","gate","npc_info","admin","xiaofeiMerchant","xiaofeiQuest","xiaofeiTeaser36","nyPray361", /* 3-6-1 祈願少女參道巡邏;3-6-4 admin 黑咲玲奈加入徘徊 */ /* 3-5/3-6 小緋錨點小範圍徘徊、靠近停下 */"blackcat376","sideHerbalist","sideCaravan","sideDetective","sideSnowHerbalist","sideFisher10","sideFisher","sideRabbitFest","sideBento","sideRemnant","sideLiberation"];
function npcWanderKind32(kind) { /* 3-2 走動擴及女主/劇情/羈絆 NPC */ return !!kind && (NPC_WANDER31.includes(kind) || /^(quest|story|bond_)/.test(kind)); }
function updateNpcWander31(dt) {
  if (!S.player || !["TOWN","FIELD","LABYRINTH"].includes(S.player.scene) || S.paused || S.player.dead || !S.map || !S.map.props) return;
  for (const p of S.map.props) {
    if (!npcWanderKind32(p.kind)) continue;
    if (!p._w31) p._w31 = { hx:p.x, hy:p.y, tx:null, ty:null, wait:Math.random()*3, moving:false, faceX:1 };
    const w=p._w31;
    if (dist(S.player,p)<1.15) { w.moving=false; continue; } /* 3-2 靠近停下距離縮小，只貼近才停 */
    if (w.wait>0) { w.wait-=dt; w.moving=false; continue; }
    if (w.tx==null) {
      for (let k=0;k<16;k++) {
        const _wr36 = S.player.scene !== "TOWN" ? 0.55 /* 3-6-4 野外/迷宮錨點踱步0.55 */
          : p.kind === "xiaofeiMerchant" ? 0.3 : (p.kind === "xiaofeiQuest" || p.kind === "xiaofeiTeaser36") ? 0.55 : p.kind === "nyPray361" ? 0.75 : 1.3; /* 3-6-1 商人小緋徘徊0.3不逛出出生視野/不貼柱；祈願少女巡邏0.75 */
        const nx=w.hx+(Math.random()*2-1)*_wr36, ny=w.hy+(Math.random()*2-1)*_wr36;
        if (walkable(nx,ny)) { w.tx=nx; w.ty=ny; break; }
      }
      if (w.tx==null) { w.wait=2; continue; }
    }
    const dx=w.tx-p.x, dy=w.ty-p.y, dd=Math.hypot(dx,dy);
    if (dd<0.08) { w.tx=null; w.ty=null; w.wait=0.8+Math.random()*2; w.moving=false; continue; } /* 3-2 等待縮短，走動更可見 */
    const sp=0.55*dt, nx=p.x+dx/dd*Math.min(sp,dd), ny=p.y+dy/dd*Math.min(sp,dd);
    if (walkable(nx,ny)) { p.x=nx; p.y=ny; w.moving=true; if (Math.abs(dx)>0.01) w.faceX=dx; }
    else { w.tx=null; w.ty=null; w.wait=1; w.moving=false; }
  }
}

/* ===== 3-7-5 嘟嘟狀態機（階段式交接，覆蓋3-7-4永久改掛草案）=====
   F1 relic：遺物箱旁未命名流浪貓，僅讀故事不開任務、不綁定角色。
   F2-F7 tina：緹娜商隊房屋收留取名嘟嘟常駐（F6緹娜入隊不中斷）。
   F8 rescue：進F8緹娜觸發救援，商隊房屋暫停常駐（尋回中/空帳本）。
   F8後 apple：救援完成（boss8）轉交艾波使魔照顧，商隊房屋改回訪點。
   舊存檔以 unlocked/bossCleared 推導補旗標，存檔key/數值不變。 */
var DUDU375_LINES = {
  relic: ["旁白：「主城角落放著一只蒙塵的冒險者遺物箱，旁側的流浪貓守在原地等主人歸來。」","系統：「已記錄遺物箱背景故事（f1_relic_lore_seen）。此階段不開啟收養或救援委託。」"],
  tina: ["緹娜：「鼻，收到。這箱遺物跟這隻貓我先收進商隊房屋顧著，順便幫牠取名叫嘟嘟。」","旁白：「物種過渡註記——商隊帳本先以流浪貓登錄，待後續歷練與異變交會後再定調使魔形態。」","系統：「嘟嘟常駐於緹娜的商隊房屋（f2_tina_caravan_adopted）。」"],
  rescue: ["緹娜：「鼻，收到……不好，商隊房屋外的嘟嘟被魔獸擄走、捲進雪原了！先去把牠救回來。」","艾波：「報告~ 救回來之後，嘟嘟的日常照料跟暖爐就交給我吧 ^^」","系統：「商隊房屋暫停嘟嘟常駐（尋回中／空帳本），接續凍原尋跡與冰窟救治。」"],
  apple: ["艾波：「報告~ 嘟嘟的日常照料跟暖爐交給我，牠現在是我的使魔夥伴 ^^」","緹娜：「鼻，收到。商隊房屋留著，偶爾帶牠回來探望就好。」","系統：「f8_apple_dudu_bound：嘟嘟改在艾波身旁常駐，商隊房屋改為回訪點。」"]
};
function ensureDuduState375() {
  if (!S.player) return "relic";
  ensureStoryState();
  const f = S.player.storyFlags, un = S.player.unlocked || 1, bc = S.player.bossCleared || {};
  if (bc[8] || f.f8_apple_dudu_bound) { f.f8_apple_dudu_bound = true; f.f8_tina_rescue_triggered = true; f.f2_tina_caravan_adopted = true; return "apple"; }
  if (un >= 8) { f.f2_tina_caravan_adopted = true; f.f8_tina_rescue_triggered = true; return "rescue"; }
  if (un >= 2 || f.f2_tina_caravan_adopted) { f.f2_tina_caravan_adopted = true; return "tina"; }
  return "relic";
}
function duduStage375() { return ensureDuduState375(); }
function duduLabel375() { return duduStage375() === "relic" ? "流浪貓（點我）" : "嘟嘟（點我）"; }
function _duduAnchor375() {
  const st = duduStage375(), T = townConfig1066(S.player.floor), k = townScale1066(S.player.floor);
  if (st === "apple") { const ap = (S.map && S.map.props || []).find((p) => p.kind === "questPartnerTamer"); if (ap) return _placeClear35(ap.x + 1.6, ap.y + 0.8, 0.9); }
  if (st === "tina") return _placeClear35(23.6 * k, 15.8 * k, 0.9); /* 3-7-9 商隊房屋門口/窗邊(情報官旁) */
  if (st === "relic") return _placeClear35(T.spawn.x - 4.2 * k, T.spawn.y - 2.0 * k, 0.9); /* 主城角落遺物箱 */
  return _duduHome35();
}
function openDudu375() {
  const st = duduStage375();
  if (st === "apple") unlockAlbum368("dudu_finale_album_650315"); /* 3-7-7 轉交後首次互動拿到最終章紀念照(Toast,防重複) */
  if (st === "relic") S.player.storyFlags.f1_relic_lore_seen = true;
  const lines = DUDU375_LINES[st];
  openStoryModal(st === "relic" ? "冒險者遺物箱" : st === "rescue" ? "緹娜的商隊房屋（尋回中）" : st === "apple" ? "艾波與嘟嘟" : "緹娜的商隊房屋",
    lines.join("<br>"), [{ label: "知道了", fn: () => {} }], st === "apple" ? "PARTNER_TAMER" : st === "relic" ? null : "PARTNER_MERCHANT_AXE", { lines });
  save(true);
  return true;
}
function _duduClear32(x, y) { /* 3-2 嘟嘟避開建築/柱群遮擋區：可走且離實體 > 半徑+1.2 */
  if (!walkable(x, y)) return false;
  for (const p of (S.map && S.map.townSolids1041) || []) if (Math.hypot(x-p.x, y-p.y) < (p.r||0.7)+1.2) return false;
  return true;
}
function _duduHome35() { /* 3-5 家點：出生點與傳送門之間空曠處，進城（出生/廣場落點）手機視野內可見 */
  const T = townConfig1066(S.player.floor), k = townScale1066(S.player.floor);
  const hx = T.spawn.x + (k === 2 ? -1.2 : 0.5), hy = (T.portal.y + T.spawn.y) / 2 + (k === 2 ? 2.3 : 0);
  if (S.map && S.map.props) { const c = _placeClear35(hx, hy, 0.9); return { x: c.x, y: c.y }; }
  return { x: hx, y: hy };
}
function resetDuduHome35() {
  if (!S.player || S.player.scene !== "TOWN") return;
  if (duduStage375() === "rescue") { S.dudu220 = null; return; } /* 3-7-5 F8救援中暫停常駐 */
  const h = _duduAnchor375();
  S.dudu220 = { x: h.x, y: h.y, tx: null, ty: null, wait: 0.6, face: 0, moving: false, hx35: h.x, hy35: h.y, stage375: duduStage375() };
}
function ensureDudu220() {
  if (S.player && S.player.scene === "TOWN" && duduStage375() === "rescue") { S.dudu220 = null; return null; }
  if (!S.dudu220 || S.dudu220.stage375 !== duduStage375()) resetDuduHome35();
  return S.dudu220;
}
function updateDudu220(dt) {
  if (!S.player || S.player.scene !== "TOWN" || S.paused) return;
  let d = ensureDudu220();
  if (!d) return; /* 3-7-5 救援中無常駐嘟嘟 */
  if (S.map && (d.x < 1 || d.y < 1 || d.x > S.map.w-1 || d.y > S.map.h-1 || !walkable(d.x, d.y))) { S.dudu220 = null; d = ensureDudu220(); } /* DV1：跨樓層出界/卡實體自動重生 */
  /* 3-1 到主角旁邊開始滾 */
  d.rolling31 = dist(S.player, d) < 1.9;
  if (d.rolling31) { d.moving = false; d.tx = null; d.ty = null; return; }
  if (d.wait > 0) { d.wait -= dt; d.moving = false; return; }
  if (d.tx == null) {
    const _home35 = { x: d.hx35 != null ? d.hx35 : d.x, y: d.hy35 != null ? d.hy35 : d.y };
    const _rad35 = S.player.floor === 1 ? 3.4 : 2.6; /* 3-5 家點周邊徘徊，不再逛到視野外 */
    for (let k = 0; k < 48; k++) {
      const nx = clamp(_home35.x + (Math.random() * 2 - 1) * _rad35, 1.5, S.map.w - 1.5);
      const ny = clamp(_home35.y + (Math.random() * 2 - 1) * _rad35, 1.5, S.map.h - 1.5);
      if (_duduClear32(nx, ny)) { d.tx = nx; d.ty = ny; break; } /* 3-2 目標避開遮擋區 */
    }
    if (d.tx == null) { d.wait = 1.5; return; }
    d._age32 = 0; d._best32 = Math.hypot(d.tx-d.x, d.ty-d.y); d._stall32 = 0;
  }
  d._age32 = (d._age32 || 0) + dt; /* DV1：目標年齡+無進展偵測，環渠/河道邊緣不永久卡死 */
  { const _dd32 = Math.hypot(d.tx-d.x, d.ty-d.y);
    if (_dd32 < (d._best32 ?? 1e9) - 0.05) { d._best32 = _dd32; d._stall32 = 0; } else d._stall32 = (d._stall32 || 0) + dt;
    if (d._age32 > 14 || d._stall32 > 4) { d.tx = null; d.ty = null; d.wait = 0.5; d.moving = false; return; } }
  const dx = d.tx - d.x, dy = d.ty - d.y, dd = Math.hypot(dx, dy);
  if (dd < 0.15) { d.tx = null; d.ty = null; d.wait = 1 + Math.random() * 3.5; d.moving = false; return; }
  const sp = 1.35 * dt;
  const nx = d.x + dx / dd * Math.min(sp, dd), ny = d.y + dy / dd * Math.min(sp, dd);
  if (walkable(nx, ny)) { d.x = nx; d.y = ny; d.face = Math.atan2(dy, dx); d.moving = true; }
  else { /* 3-2 避障滑動：試垂直方向繞柱，不直接卡住取消 */
    const px = -dy/dd*Math.min(sp,dd), py = dx/dd*Math.min(sp,dd);
    if (walkable(d.x+px, d.y+py)) { d.x += px; d.y += py; d.moving = true; }
    else if (walkable(d.x-px, d.y-py)) { d.x -= px; d.y -= py; d.moving = true; }
    else { d.tx = null; d.ty = null; d.wait = 0.8; d.moving = false; }
  }
}
function meow220() {
  try {
    if (!SoundSynth.unlock()) return false;
    const ac = SoundSynth.ctx, t0 = ac.currentTime;
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(620, t0);
    osc.frequency.exponentialRampToValueAtTime(1150, t0 + 0.14);
    osc.frequency.exponentialRampToValueAtTime(520, t0 + 0.42);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t0); osc.stop(t0 + 0.5);
    return true;
  } catch (e) { return false; }
}

/* ===== 3-7-6 F3夜鈴團短劇NPC+假寶箱封閉房+F3-F20雙寶箱 =====
   夜鈴線維持待確認留白,不綁入隊角色;高壓/封閉房零顏文字。
   旗標: f3_blackcat_npc_seen/f3_blackcat_field_done/f3_mimic_room_locked/
   f3_blackcat_echo_seen/floor_dual_chest_rule + chestOpenedDual獨立旗標。 */
var BLACKCAT376_LINES = {
  seen: ["夜影：「最近古林裡多了批穿黑衣的刺客，專挑貪箱子的冒險者下手——傳聞都管那套叫『夜鈴團』的局。」","系統：「已記錄夜鈴團與迷宮殺人事件傳聞。先去野外清幾隻刺客摸清暗號，再進迷宮留意假寶箱。」"],
  field: ["旁白：「野外影縫忍殺者退散後，地上遺留半截泛著冷光的鈴鐺。」","系統：「取得夜鈴暗號線索；其餘刺客將分布於 F3 迷宮各地與伏擊房。」"],
  echo: ["夜影：「鈴鐺聲停了。夜鈴團的局破了——至於那道剪影是誰，傳聞還沒給答案。」","系統：「夜鈴線維持待確認；古林鈴鐺已記錄於冬祭古林追憶。」"]
};
function ensureBlackcat376() {
  ensureStoryState();
  const f = S.player.storyFlags;
  S.player.chestOpenedDual = S.player.chestOpenedDual && typeof S.player.chestOpenedDual === "object" ? S.player.chestOpenedDual : {};
  if ((S.player.floor || 1) >= 3 || (S.player.unlocked || 1) >= 3) f.floor_dual_chest_rule = true;
  if (f.f3_blackcat_echo_seen) { f.f3_blackcat_npc_seen = true; f.f3_blackcat_field_done = true; }
  return f;
}
function openBlackcat376() {
  const f = ensureBlackcat376();
  let lines;
  if (!f.f3_blackcat_npc_seen) { f.f3_blackcat_npc_seen = true; lines = BLACKCAT376_LINES.seen; }
  else if (!f.f3_blackcat_field_done) lines = ["夜影：「暗號還沒摸清。去野外清掉影縫忍殺者——已清 " + Math.min(3, f.f3_blackcat_field_kills || 0) + "／3，留意他們身上的鈴鐺。」","系統：「野外清剿完成後，再進迷宮留意假寶箱。」"];
  else if (!f.f3_blackcat_echo_seen) lines = ["夜影：「暗號對上了。迷宮裡有兩個寶箱——其中一個是局。開箱前，先想好退路。」","系統：「F3 迷宮雙寶箱：1 真箱＋1 假箱，假箱觸發封閉房。」"];
  else lines = BLACKCAT376_LINES.echo;
  openStoryModal("鈴鐺旅人・夜影", lines.join("<br>"), [{ label: "知道了", fn: () => {} }], null, { lines });
  save(true); return true;
}
function blackcatOnKill376(m) {
  if (!S.player || !m || !m.cfg) return;
  const f = ensureBlackcat376();
  if (m.isMimic376) { setTimeout(checkMimic376, 0); return; }
  if (S.player.floor === 3 && S.player.scene === "FIELD" && m.cfg.id === "ASSASSIN" && f.f3_blackcat_npc_seen && !f.f3_blackcat_field_done) {
    f.f3_blackcat_field_kills = (f.f3_blackcat_field_kills || 0) + 1;
    if (f.f3_blackcat_field_kills >= 3) {
      f.f3_blackcat_field_done = true;
      S.bannerColor = null; S.banner = "取得夜鈴暗號線索：半截泛著冷光的鈴鐺。"; S.bannerT = 3.5;
      logMsg("system", BLACKCAT376_LINES.field.join(" "));
    } else { S.bannerColor = null; S.banner = "夜鈴團野外清剿 " + f.f3_blackcat_field_kills + "／3"; S.bannerT = 2; }
    save(true);
  }
}
function placeDualChest376(m) {
  const fl = S.player.floor;
  if (fl < 3 || !m || !m.rooms) return null;
  const f = ensureBlackcat376(); f.floor_dual_chest_rule = true;
  if (fl === 3 && S.map.chest) S.map.chest.mimic = false; /* F3主箱=真箱,假箱為第二箱 */
  const key = fl + "_sub";
  const cands = m.rooms.slice(1).filter((r) => Math.hypot(r.x - S.map.chest.x, r.y - S.map.chest.y) > 3 && Math.hypot(r.x - m.bossDoor.x, r.y - m.bossDoor.y) > 3 && Math.hypot(r.x - m.start.x, r.y - m.start.y) > 3);
  const room = (cands.length ? cands : m.rooms.slice(1)).sort((a,b)=>Math.hypot(b.x-S.map.chest.x,b.y-S.map.chest.y)-Math.hypot(a.x-S.map.chest.x,a.y-S.map.chest.y))[0];
  if (!room) return null;
  let x = room.x, y = room.y;
  for (const [dx,dy] of [[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5],[2.5,0],[0,2.5]]) if (walkable(room.x+dx, room.y+dy)) { x = room.x+dx; y = room.y+dy; break; }
  const p = { x, y, label: fl === 3 ? "寶箱（E）" : "副寶箱（E）", kind: "dualChest376", color: "#ffd76a",
    opened: !!S.player.chestOpenedDual[key], dualKey376: key, fake376: fl === 3 };
  S.map.props.push(p); return p;
}
function openDualChest376(p) {
  const f = ensureBlackcat376(), fl = S.player.floor, key = p.dualKey376 || (fl + "_sub");
  if (p.opened || S.player.chestOpenedDual[key]) { p.opened = true; S.bannerColor = null; S.banner = "寶箱已開過"; S.bannerT = 1.5; return true; }
  if (fl === 3 && p.fake376 && !f.f3_blackcat_echo_seen) return triggerMimic376(p); /* 未領取:清場才設旗標 */
  p.opened = true; S.player.chestOpenedDual[key] = true; achEvent("chest", {});
  if (fl >= 4 && Math.random() < 0.15) { /* 副箱低機率伏兵(風險箱) */
    spawnAssassins220([{x:p.x+1.5,y:p.y},{x:p.x-1.5,y:p.y}]);
    S.bannerColor = "#ff5c5c"; S.banner = "⚠ 副寶箱是陷阱！伏兵現身！"; S.bannerT = 3; save(true); return true;
  }
  const col = scaledCol(80 * fl, fl, "chest");
  S.player.col += col; addItem("POTION_HP_SMALL", 1);
  S.bannerColor = null; S.banner = "副寶箱！金幣 +" + col + "、藥水 x1"; S.bannerT = 2.5; save(); return true;
}
function triggerMimic376(p) {
  const f = ensureBlackcat376();
  if (S._mimic376 && S._mimic376.locked) return true;
  f.f3_mimic_room_locked = true;
  S._mimic376 = { locked: true, wave: 1, x: p.x, y: p.y, prop: p, safeX: S.player.x, safeY: S.player.y };
  const spawnWave = (n, tag) => { let c = 0;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = p.x + Math.cos(a) * 2.2, y = p.y + Math.sin(a) * 2.2;
      if (!walkable(x, y)) continue;
      const mm = makeMonster(assassinCfg220(), x, y); mm.isMimic376 = true; mm.isAssassin220 = false; S.monsters.push(mm); c++; }
    return c; };
  S._mimic376.spawnWave = spawnWave;
  const n1 = spawnWave(3, 1);
  S.bannerColor = "#ff5c5c"; S.banner = "⚠️ 結界啟動，傳送水晶暫時無法使用。全滅房內刺客後解除封鎖。"; S.bannerT = 4;
  logMsg("system", "假寶箱封閉房：鐵柵／結界落下，刺客第一波現身（" + n1 + " 隻）");
  logMsg("npc", "波琳：「別碰那箱子——晚了。封鎖陣啟動，先清兩翼。」");
  logMsg("npc", "艾比：「傳送水晶被干擾了，先顧好背後。」");
  save(true); return true;
}
function checkMimic376() {
  const r = S._mimic376; if (!r || !r.locked) return false;
  if (S.monsters.some((m) => m.isMimic376 && m.hp > 0)) return false;
  if (r.wave === 1) { r.wave = 2; const n2 = r.spawnWave(3, 2);
    S.bannerColor = "#ff5c5c"; S.banner = "第二波刺客現身（" + n2 + " 隻）——結界尚未解除。"; S.bannerT = 3.5;
    logMsg("system", "假寶箱封閉房：刺客第二波現身"); return true; }
  const f = ensureBlackcat376();
  r.locked = false; f.f3_mimic_room_locked = false; f.f3_blackcat_echo_seen = true;
  f.f3_blackcat_npc_seen = true; f.f3_blackcat_field_done = true;
  if (r.prop) r.prop.opened = true;
  S.player.chestOpenedDual["3_sub"] = true; achEvent("chest", {});
  let bellMsg = "";
  if (!(S.player.bag.MAT_BLACKCAT_BELL > 0)) { addItem("MAT_BLACKCAT_BELL", 1); bellMsg = "、古林鈴鐺 x1"; }
  const col = scaledCol(450, 3, "chest"); S.player.col += col; addItem("POTION_HP_SMALL", 2);
  S.bannerColor = null; S.banner = "封鎖解除！金幣 +" + col + "、藥水 x2" + bellMsg; S.bannerT = 4;
  if (unlockAlbum368("heidao_3_7_8_maze_finale_648dbe")) { S.banner = "封鎖解除！金幣 +" + col + "、藥水 x2" + bellMsg + "｜📸 迷宮篇最終紀念照已收錄相簿"; S.bannerT = 5; } /* 3-7-8 清場拿到紀念照,合併Banner不蓋獎勵 */
  logMsg("system", "旁白：「門開一瞬，石柱旁閃過一道夜鈴剪影，鈴鐺輕響後歸於沉寂。」");
  S._mimic376 = null; save(true); return true;
}
function resetMimic376(reason) {
  const r = S._mimic376;
  if (S.player && S.player.storyFlags) S.player.storyFlags.f3_mimic_room_locked = false;
  if (r && r.prop && !(S.player.chestOpenedDual || {})["3_sub"]) r.prop.opened = false; /* 未領取保留,可重觸發 */
  S.monsters = (S.monsters || []).filter((m) => !m.isMimic376);
  S._mimic376 = null;
  logMsg("system", "假寶箱封閉房重置（" + reason + "）：回安全狀態，未領取獎勵保留");
  return true;
}
function blackcatState376() { const f = ensureBlackcat376(); return { seen: !!f.f3_blackcat_npc_seen, fieldKills: f.f3_blackcat_field_kills || 0,
  fieldDone: !!f.f3_blackcat_field_done, locked: !!f.f3_mimic_room_locked, echo: !!f.f3_blackcat_echo_seen,
  dualRule: !!f.floor_dual_chest_rule, chestOpenedDual: { ...(S.player.chestOpenedDual || {}) },
  mimicActive: !!(S._mimic376 && S._mimic376.locked), wave: S._mimic376 ? S._mimic376.wave : 0 }; }

function clickDudu220() {
  if (!S.player || S.player.scene !== "TOWN") return false;
  if (duduStage375() === "relic" || duduStage375() === "rescue") return openDudu375(); /* 3-7-5 F1僅故事不開任務/不贈禮 */
  const d = ensureDudu220();
  if (!d) return openDudu375();
  meow220();
  d.wait = Math.max(d.wait, 1.2);
  const today = new Date().toLocaleDateString("sv-SE");
  if (!S.player.duduGift220 || S.player.duduGift220.date !== today)
    S.player.duduGift220 = { date: today, count: 0 };
  if (S.player.duduGift220.count >= 3) {
    S.bannerColor = null;
    S.banner = "嘟嘟：「喵～」今天的禮物已經送完三次了，明天再來找我玩。";
    S.bannerT = 2.5;
    logMsg("npc", "嘟嘟喵了一聲（今日贈禮已達三次上限）");
    return true;
  }
  S.player.duduGift220.count++;
  let msg;
  if (Math.random() < 0.5) {
    const col = 80 + Math.floor(Math.random() * 220) + S.player.floor * 20;
    S.player.col += col;
    msg = "嘟嘟：「喵！」叼來了 " + col + " 金幣（今日第 " + S.player.duduGift220.count + "/3 次）";
  } else {
    addItem("POTION_HP_MID", 1);
    msg = "嘟嘟：「喵！」送你一瓶中級生命藥水（今日第 " + S.player.duduGift220.count + "/3 次）";
  }
  S.bannerColor = null; S.banner = msg; S.bannerT = 3;
  logMsg("npc", msg);
  floater(d, "喵！", "#ffb8d8");
  save(true);
  return true;
}

/* ===== 3-5 神祕商人小緋＋新年邀請卡任務＋新年套裝 =====
   定價 2027 金幣：2027 新年年份梗；約等於 F1~F2 數場討伐/主線獎勵量級，
   新手需稍作累積、中後期玩家無負擔，節日活動不設高門檻。
   套裝加成：全屬性（攻/防/暴擊/移速）+3%、HP 上限 +5%（隊長與搭檔），
   僅在計算層套用，不改基礎數值表/冷卻。 */
var NEWYEAR_CARD_PRICE35 = 2027;
var NEWYEAR_STAGE_GIFT35 = 202; /* 每階段小緋贈禮 金幣，五階段共 1010，約回收半張卡價 */
var NY_FORTUNES36 = [
  { name: "大吉", line: "塔羅牌閃閃發亮——今天做什麼都會順順利利，記得把好運分給身邊的人喔。" },
  { name: "中吉", line: "穩穩的好運氣。一步一步來，驚喜會在轉角等你。" },
  { name: "星運", line: "星星為你留了一道光。今晚抬頭看看，答案就在星空裡。" }
];
function _fortuneCls365(name) { return name === "大吉" ? "nyFortune365-gold" : name === "中吉" ? "nyFortune365-pink" : "nyFortune365-star"; } /* 3-6-5 占卜卡配色:大吉金/中吉粉/星運紫藍 */
function _nyDateOk36(v) { return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null; }
function _nyToday36() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function ensureNewYear35() {
  if (!S.player) return { stage: 0, seed: null, card: false, unlocked: false, equipped: false, spots: {}, lastFortuneDate: null, lastFortune: null };
  let q = S.player.newYearQuest;
  if (!q || typeof q !== "object" || Array.isArray(q))
    q = S.player.newYearQuest = { stage: 0, seed: null, card: false, unlocked: false, equipped: false, spots: {}, lastFortuneDate: null, lastFortune: null };
  /* 3-6 eventNewYear 同步：event 側僅拉回較高「進度」（stage/card/unlocked/spots/占卜日，3-5 進度保留、亂值淨化）；
     穿戴狀態以 newYearQuest.equipped 為唯一權威，event.equippedOutfit 只是下方寫回的鏡像——
     絕不由舊 event 回拉 equipped，否則切回原套裝（equipped=false）會被舊值 new_year 拉回 true（DV7 FAIL 修復） */
  const ev0 = S.player.eventNewYear;
  if (ev0 && typeof ev0 === "object" && !Array.isArray(ev0)) {
    const evStage = clamp(Math.floor(+ev0.currentStage) || 0, 0, 6);
    if (evStage > (Math.floor(+q.stage) || 0)) q.stage = evStage;
    if (ev0.hasInvitationCard) q.card = true;
    if (ev0.outfitUnlocked) q.unlocked = true;
    if ((!q.spots || !Object.keys(q.spots).length) && ev0.stagePositions && typeof ev0.stagePositions === "object" && !Array.isArray(ev0.stagePositions)) q.spots = ev0.stagePositions;
    if (!q.lastFortuneDate) q.lastFortuneDate = _nyDateOk36(ev0.lastFortuneDate);
  }
  q.stage = clamp(Math.floor(+q.stage) || 0, 0, 6);
  q.seed = q.seed != null && Number.isFinite(+q.seed) ? Math.floor(+q.seed) : null;
  q.card = !!q.card || q.stage > 0;
  q.unlocked = !!q.unlocked || q.stage >= 6;
  if (q.unlocked) q.stage = 6;
  q.equipped = !!q.equipped && q.unlocked;
  if (!q.spots || typeof q.spots !== "object" || Array.isArray(q.spots)) q.spots = {};
  q.lastFortuneDate = _nyDateOk36(q.lastFortuneDate);
  q.lastFortune = NY_FORTUNES36.some((f) => f.name === q.lastFortune) ? q.lastFortune : null;
  /* 同步寫回 eventNewYear（規格欄位） */
  const done36 = q.unlocked ? [1, 2, 3, 4, 5] : Array.from({ length: Math.max(0, Math.min(5, q.stage - 1)) }, (_, i) => i + 1);
  S.player.eventNewYear = { hasInvitationCard: q.card, cardPrice: NEWYEAR_CARD_PRICE35, currentStage: q.stage, completedStages: done36, stagePositions: q.spots, outfitUnlocked: q.unlocked, equippedOutfit: q.equipped ? "new_year" : "default", lastFortuneDate: q.lastFortuneDate };
  return q;
}
function newYearEquipped35() { return !!(S.player && ensureNewYear35().equipped); }
function newYearHint35() {
  const q = ensureNewYear35();
  if (q.stage >= 1 && q.stage <= 5)
    return "🎍【新年任務】小緋在第 " + q.stage + " 層某處等你（城鎮／野外／迷宮隨機，確切位置保密）・進度 " + (q.stage - 1) + "/5";
  if (q.unlocked)
    return "🎍【新年套裝】已解鎖" + (q.equipped ? "・穿戴中（全屬性+3%／HP+5%）" : "・至雙人裝備（G）切換穿戴");
  if (!q.card && S.player.floor <= 5)
    return "🎍【新年活動】到第 1 層主城中央水池找神祕商人小緋，購買新年邀請卡（2027 金幣）"; /* 3-6 未買卡引導 */
  return "";
}
function _genNewYearSpots35(seed) {
  const rnd = mulberry(seed >>> 0);
  const scenes = ["TOWN", "FIELD", "LABYRINTH"];
  for (let i = scenes.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [scenes[i], scenes[j]] = [scenes[j], scenes[i]]; }
  const spots = {};
  for (let f = 1; f <= 5; f++)
    spots[f] = { scene: scenes[(f - 1) % 3], u: 0.12 + rnd() * 0.76, v: 0.12 + rnd() * 0.76 };
  return spots; /* 種子決定場景輪替順序＋歸一化座標，存檔固定；落點進場時解析最近可走點 */
}
function _placeClear35(x, y, minPropDist) {
  const ok = (nx, ny) => walkable(nx, ny) && (S.map.props || []).every((p) => Math.hypot(p.x - nx, p.y - ny) >= (minPropDist || 1.15));
  if (ok(x, y)) return { x, y };
  for (const r of [0.8, 1.4, 2, 2.8, 3.6])
    for (let a = 0; a < 12; a++) {
      const nx = clamp(x + Math.cos(a / 12 * Math.PI * 2) * r, 1, S.map.w - 1);
      const ny = clamp(y + Math.sin(a / 12 * Math.PI * 2) * r, 1, S.map.h - 1);
      if (ok(nx, ny)) return { x: nx, y: ny };
    }
  return { x, y };
}
function placeXiaofeiQuest35() {
  if (!S.player || !S.map || !S.map.props) return false;
  S.map.props = S.map.props.filter((p) => p.kind !== "xiaofeiQuest" && p.kind !== "xiaofeiTeaser36" && p.kind !== "nyMemorial36");
  const q = ensureNewYear35();
  /* 3-6-10 初詣紀念方框互動點已移除(紀念大圖已入相簿 side_newyear_group_2027,相簿內觀看);上方 filter 清除舊 prop */
  /* 3-6 未買卡提示身影：F1~F5 任一場景隨機點出現小緋身影（僅引導購卡、不推進任務）。
     效能：進場時最多 40 次隨機取樣＋粗掃保底各一次，不逐幀運算；避玩家出生點與既有 NPC/prop。 */
  if (!q.card && S.player.floor >= 1 && S.player.floor <= 5) {
    let _tp36 = null;
    for (let _i36 = 0; _i36 < 40 && !_tp36; _i36++) {
      const _x36 = 1.5 + Math.random() * (S.map.w - 3), _y36 = 1.5 + Math.random() * (S.map.h - 3);
      if (!walkable(_x36, _y36) || dist(S.player, { x: _x36, y: _y36 }) < 5) continue;
      if ((S.map.props || []).some((p) => Math.hypot(p.x - _x36, p.y - _y36) < 1.8)) continue;
      _tp36 = { x: _x36, y: _y36 };
    }
    if (!_tp36)
      for (let _gy36 = 1.5; _gy36 < S.map.h - 1 && !_tp36; _gy36 += 1)
        for (let _gx36 = 1.5; _gx36 < S.map.w - 1; _gx36 += 1)
          if (walkable(_gx36, _gy36) && dist(S.player, { x: _gx36, y: _gy36 }) >= 4 && !(S.map.props || []).some((p) => Math.hypot(p.x - _gx36, p.y - _gy36) < 1.5)) { _tp36 = { x: _gx36, y: _gy36 }; break; }
    if (_tp36) S.map.props.push({ x: _tp36.x, y: _tp36.y, label: "小緋的身影（E）", kind: "xiaofeiTeaser36", color: "#ff9db4", resident: true });
    return !!_tp36;
  }
  /* 未到該階段／已完成：正式尋訪小緋不出現（買卡後改為正式盲找） */
  if (q.stage < 1 || q.stage > 5 || S.player.floor !== q.stage) return false;
  const spot = q.spots[q.stage];
  if (!spot || spot.scene !== S.player.scene) return false;
  const tx = spot.u * S.map.w, ty = spot.v * S.map.h;
  let best = null, bestScore = 1e18;
  for (let r = 0; r <= 14 && !best; r += 0.7) {
    const n = r === 0 ? 1 : 16;
    for (let a = 0; a < n; a++) {
      const nx = clamp(tx + Math.cos(a / n * Math.PI * 2) * r, 1, S.map.w - 1);
      const ny = clamp(ty + Math.sin(a / n * Math.PI * 2) * r, 1, S.map.h - 1);
      if (!walkable(nx, ny)) continue;
      if (dist(S.player, { x: nx, y: ny }) < 4) continue; /* 不貼出生點，需實際尋找 */
      if ((S.map.props || []).some((p) => Math.hypot(p.x - nx, p.y - ny) < 1.3)) continue;
      const score = Math.hypot(nx - tx, ny - ty);
      if (score < bestScore) { bestScore = score; best = { x: nx, y: ny }; }
    }
  }
  if (!best) { /* 保底：全圖掃描最近可走點，保證任務可完成 */
    for (let gy = 1; gy < S.map.h - 1; gy += 0.5)
      for (let gx = 1; gx < S.map.w - 1; gx += 0.5) {
        if (!walkable(gx, gy) || dist(S.player, { x: gx, y: gy }) < 3) continue;
        const score = Math.hypot(gx - tx, gy - ty);
        if (score < bestScore) { bestScore = score; best = { x: gx, y: gy }; }
      }
  }
  if (!best) return false;
  S.map.props.push({ x: best.x, y: best.y, label: "小緋（E）", kind: "xiaofeiQuest", color: "#ff5c7a", resident: true });
  return true;
}
function _xiaofeiDlg35(title, bodyHtml, buttonsHtml) {
  showPanel("<h2>" + title + '</h2><div class="yuiDlg35"><figure class="dlgSide365 dlgNpc365 dlgTalk365" data-side365="npc"><img src="./assets/events/new_year_3_6/ny_half_lg_xiaofei.png" alt="小緋" onerror="this.onerror=null;this.src=\'./assets/npcs/npc_yui_merchant_bust.png\'"><figcaption>小緋</figcaption></figure><div class="yuiTxt35">' + bodyHtml + "</div>" + dlgHeroSideHtml365().replace('class="dlgSide365 dlgHero365"', 'class="dlgSide365 dlgHero365 dlgDim365"') + "</div>" + buttonsHtml); /* 3-6-5 小緋左搖動/男主右微暗 */
}
function openXiaofeiMerchant35() {
  const q = ensureNewYear35();
  let body = "<p>小緋：「新年快樂呀，先鋒者。我是小緋，紅白小精靈神祕商人——塔羅牌說，你今年會走遍前五層喔。」</p>";
  /* 3-6 每日占卜：買卡後每日首次與小緋商人對話免費抽運勢，同日不重抽，不影響購卡 */
  if (q.card) {
    const _today36 = _nyToday36();
    if (q.lastFortuneDate !== _today36) {
      const _f36 = NY_FORTUNES36[Math.floor(Math.random() * NY_FORTUNES36.length)];
      q.lastFortuneDate = _today36; q.lastFortune = _f36.name;
      ensureNewYear35(); save(true);
      body += '<p class="nyFortune36 ' + _fortuneCls365(_f36.name) + '">🔮 <b>今日占卜【' + _f36.name + "】</b><br>小緋：「" + _f36.line + "」</p>"; /* 3-6-5 移除占卜卡小頭像,依運勢配色 */
      logMsg("npc", "小緋每日占卜：" + _f36.name);
    } else if (q.lastFortune) {
      const _f36 = NY_FORTUNES36.find((f) => f.name === q.lastFortune);
      body += '<p class="nyFortune36 ' + _fortuneCls365(q.lastFortune) + '">🔮 <b>今日占卜【' + q.lastFortune + "】</b>" + (_f36 ? "・小緋：「" + _f36.line + "」（明天再來抽新的喔）" : "") + "</p>";
    }
  }
  let btns = "";
  if (!q.card) {
    body += '<p><img src="./assets/events/new_year_3_6/ny_icon_invitation.png" alt="" class="nyIcon36">🎍 <b>新年邀請卡</b>：' + NEWYEAR_CARD_PRICE35 + " 金幣（持有 " + S.player.col + " 金幣）<br>持卡後，我會在第 1~5 層各留下一道身影；逐層找到我，就能解鎖<b>新年套裝</b>（全屬性+3%／HP+5%）。提示只會告訴你哪一層，位置要自己找喔。買卡後每天來找我，還能免費占卜一次。</p>";
    btns += '<button id="nyBuy35">購買新年邀請卡（' + NEWYEAR_CARD_PRICE35 + " 金幣）</button>";
  } else if (q.stage >= 1 && q.stage <= 5) {
    body += "<p>🎍 新年任務進行中（" + (q.stage - 1) + "/5）：我的身影正在<b>第 " + q.stage + " 層</b>某處等你。城鎮、野外、迷宮都有可能——塔羅牌只說到這裡。</p>";
  } else if (q.unlocked) {
    body += '<p><img src="./assets/events/new_year_3_6/ny_icon_outfit.png" alt="" class="nyIcon36">🎍 五層都找到我啦，新年套裝已經是你的了。到雙人裝備（G）就能切換原套裝／新年套裝，和服很適合大家喔。穿上套裝後，記得去水池旁看初詣紀念大圖。</p>';
  }
  { const _pq368 = ensurePrayer368(); /* 3-6-8 支線傳話:step2 回小緋傳話 -> shioriPhotoReady */
    if (_pq368.step === 2) {
      body += '<p class="nyFortune36">🎍 小緋眨眨眼：「繪馬上的願望是『' + PRAYER_WISH368[_pq368.wish] + '』呀——交給我，我這就把話傳給鳥居參道的祈願少女。她點頭之後，你再去找她拍照喔。」</p>';
      btns += '<button id="prayTell368">請小緋傳話給祈願少女</button>';
    } else if (_pq368.step === 3) {
      body += '<p>🎍 小緋：「話已經傳到啦——快去 F1 右下鳥居參道找祈願少女拍照吧！」</p>';
    } else if (_pq368.step >= 4) {
      body += '<p>🎍 小緋：「星祭之夜的約定完成了呢，那張雙人紀念卡拍得真好看。」</p>';
    }
  }
  btns += '<button data-close="1">離開</button>';
  _xiaofeiDlg35("神祕商人・小緋", body, btns);
  const buy = document.getElementById("nyBuy35");
  if (buy) buy.onclick = () => {
    if (S.player.col < NEWYEAR_CARD_PRICE35) {
      S.bannerColor = "#ff5c5c";
      S.banner = "小緋：「金幣還差一點喔，需要 " + NEWYEAR_CARD_PRICE35 + " 金幣。」（持有 " + S.player.col + "）";
      S.bannerT = 3;
      logMsg("npc", "小緋：新年邀請卡需要 " + NEWYEAR_CARD_PRICE35 + " 金幣，金幣不足");
      return;
    }
    S.player.col -= NEWYEAR_CARD_PRICE35;
    q.card = true; q.stage = 1;
    q.seed = (Date.now() % 2147483647) ^ Math.floor(Math.random() * 1e9);
    q.spots = _genNewYearSpots35(q.seed);
    ensureNewYear35(); /* 3-6 同步 eventNewYear */
    placeXiaofeiQuest35();
    S.bannerColor = null;
    S.banner = "🎍 獲得新年邀請卡！小緋的身影在第 1 層某處等你（進度 0/5）";
    S.bannerT = 4;
    logMsg("system", "購買新年邀請卡 -" + NEWYEAR_CARD_PRICE35 + " 金幣，新年任務開始：第 1 層尋找小緋");
    save(true);
    openXiaofeiMerchant35();
  };
  const tell368 = document.getElementById("prayTell368");
  if (tell368) tell368.onclick = () => {
    if (S.player.prayerQuestStep !== 2) return;
    S.player.shioriPhotoReady = true;
    S.player.prayerQuestStep = 3; ensurePrayer368();
    S.bannerColor = null; S.banner = "🎍 小緋已傳話——回鳥居參道找祈願少女拍照"; S.bannerT = 4;
    logMsg("system", "支線〈星祭之夜的約定〉：小緋傳話完成 shioriPhotoReady=true");
    save(true); openXiaofeiMerchant35();
  };
  { const dc = document.querySelector("[data-close]"); if (dc) dc.onclick = closePanel; }
  return true;
}
function openXiaofeiQuest35() {
  const q = ensureNewYear35();
  if (q.stage < 1 || q.stage > 5 || S.player.floor !== q.stage) return false;
  const lines = [
    "小緋：「找到我啦！第 1 層的新年祝福送給你——下一道身影在第 2 層喔。」",
    "小緋：「第 2 層也找到了，塔羅牌說你運勢正旺。下一站，第 3 層。」",
    "小緋：「過半啦！第 3 層的祝福收好——第 4 層見。」",
    "小緋：「只差最後一層了。第 5 層，我會穿著最漂亮的紅白裝等你。」",
    "小緋：「五層全制霸！新年套裝正式解鎖——到雙人裝備（G）換上和服吧，新年快樂！」"
  ];
  _xiaofeiDlg35("小緋・新年任務（" + q.stage + "/5）",
    "<p>" + lines[q.stage - 1] + "</p><p>🎁 小緋的贈禮：" + NEWYEAR_STAGE_GIFT35 + " 金幣</p>",
    '<button id="nyClaim35">領取新年祝福</button><button data-close="1">先等等</button>');
  const claim = document.getElementById("nyClaim35");
  if (claim) claim.onclick = () => {
    S.player.col += NEWYEAR_STAGE_GIFT35;
    const doneStage = q.stage;
    q.stage++;
    if (q.stage > 5) { q.stage = 6; q.unlocked = true; }
    ensureNewYear35(); /* 3-6 同步 eventNewYear */
    if (q.unlocked) unlockAlbum368("side_newyear_group_2027"); /* 3-6-8 相簿:初詣五階段完成解鎖紀念照 */
    placeXiaofeiQuest35();
    S.bannerColor = null;
    S.banner = q.unlocked
      ? "🎍 新年任務完成！解鎖【新年套裝】（雙人裝備 G 切換，全屬性+3%／HP+5%）"
      : "🎍 第 " + doneStage + " 層祝福領取（+" + NEWYEAR_STAGE_GIFT35 + " 金幣）・下一道身影在第 " + q.stage + " 層（進度 " + doneStage + "/5）";
    S.bannerT = 4.5;
    logMsg("system", S.banner);
    save(true);
    closePanel();
  };
  { const dc = document.querySelector("[data-close]"); if (dc) dc.onclick = closePanel; }
  return true;
}

function openXiaofeiTeaser36() { /* 3-6 未買卡身影：只引導回 F1 水池購卡，不推進任務 */
  const q = ensureNewYear35();
  if (q.card) { placeXiaofeiQuest35(); return false; }
  _xiaofeiDlg35("小緋的身影",
    "<p>小緋：「哎呀，被你發現啦——不過這只是我的身影喔。想參加新年活動的話，到<b>第 1 層主城中央水池</b>找我本人，購買<b>新年邀請卡</b>（" + NEWYEAR_CARD_PRICE35 + " 金幣）吧。」</p><p>🎍 持卡後，我會在第 1~5 層各留下一道身影，逐層找到我就能解鎖新年套裝；買卡後每天還能免費占卜一次。</p>",
    '<button data-close="1">知道了</button>');
  { const dc = document.querySelector("[data-close]"); if (dc) dc.onclick = closePanel; }
  return true;
}
function openNyMemorial36() { /* 3-6 初詣七人紀念大圖全螢幕（可關閉、無 blur） */
  const q = ensureNewYear35();
  if (!q.equipped) return false;
  let ov = document.getElementById("nyMemorial36");
  if (ov) ov.remove();
  ov = document.createElement("div");
  ov.id = "nyMemorial36";
  ov.innerHTML = '<img src="./assets/events/new_year_3_6/ny_banner_main.webp" alt="初詣七人紀念大圖"><button id="nyMemorialClose36" type="button">關閉 ✕</button>';
  document.body.appendChild(ov);
  const close36 = () => { ov.remove(); document.removeEventListener("keydown", onKey36); };
  const onKey36 = (e) => { if (e.key === "Escape") close36(); };
  document.addEventListener("keydown", onKey36);
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.id === "nyMemorialClose36") close36(); });
  return true;
}

/* ===== 3-6-9 紀念相簿 album{unlockedIds[],unlockDates{},selectedCoverId} =====
   專案定案決定:目錄只留2張支線特典 side_newyear_group_2027(初詣五階段完成,紀念大圖)/
   album_prayer_duo_2027(祈願支線拍照,初詣紀念卡);關卡20/角色7先移除,慢慢討論再加。
   舊存檔 unlockedIds 內的 stage/char 舊id 由 ensureAlbum368/migrateSave 過濾,不報錯。
   七女順序表保留供圖連結核對:char01~07=Abby/Apple/Ariel/Elly/Pauline/Tina/Vicky。 */
var ALBUM_CHARS368 = [
  ["abby","艾比","PARTNER_RAPIER",1],["apple","艾波","PARTNER_TAMER",2],
  ["ariel","艾莉兒","PARTNER_SMITH",3],["elly","艾利","PARTNER_03",4],
  ["pauline","波琳","PARTNER_BLACK_BLADE",5],["tina","緹娜","PARTNER_MERCHANT_AXE",6],
  ["vicky","薇琪","PARTNER_KATANA",7]];
var ALBUM_CATALOG368 = [
  { id: "side_newyear_group_2027", cat: "side", title: "初詣七人紀念大圖",
    img: "./assets/events/new_year_3_6/ny_banner_main.webp",
    cond: "完成初詣五階段（逐層尋訪小緋，解鎖新年套裝）", note: "五層尋訪完成後，七位夥伴在鳥居前的初詣紀念大圖。" },
  { id: "album_prayer_duo_2027", cat: "side", title: "星祭之夜的約定・初詣雙人紀念卡",
    img: "./assets/events/new_year_3_6/album_prayer_duo_2027.webp",
    cond: "完成祈願少女支線〈星祭之夜的約定〉拍照", note: "鳥居與提燈之下，和祈願少女一起留下的初詣雙人紀念卡。願望，已經送到了。" },
  { id: "dudu_finale_album_650315", cat: "side", title: "嘟嘟篇最終章・河谷暮色紀念照",
    img: "./assets/events/dudu_finale/dudu_finale_album_650315.webp",
    cond: "完成第 8 層嘟嘟救援，嘟嘟轉交艾波照料後", note: "艾波、緹娜與嘟嘟在河谷暮色下的最終章紀念照。遺物箱與提燈都在，旅途告一段落，陪伴還在繼續。" },
  { id: "heidao_3_7_8_maze_finale_648dbe", cat: "side", title: "迷宮篇最終紀念照・假寶箱封閉房",
    img: "./assets/events/maze_finale/heidao_3-7-8_maze_finale_648dbe.webp",
    cond: "完成第 3 層假寶箱封閉房清場（兩波刺客全滅、結界解除）", note: "波琳與艾比中戰損仍掌控全局，癱坐在石室地上往上看著鏡頭。紫電寶箱、散落戰利品與暗處夜影剪影——局破了，節奏還在我們手裡。" }
]; /* 3-7-8 迷宮篇最終紀念照收錄相簿 */
function ensureAlbum368() {
  if (!S.player) return { unlockedIds: [], unlockDates: {}, selectedCoverId: null };
  let a = S.player.album;
  if (!a || typeof a !== "object" || Array.isArray(a))
    a = S.player.album = { unlockedIds: [], unlockDates: {}, selectedCoverId: null };
  if (!Array.isArray(a.unlockedIds)) a.unlockedIds = [];
  if (!a.unlockDates || typeof a.unlockDates !== "object" || Array.isArray(a.unlockDates)) a.unlockDates = {};
  const valid = new Set(ALBUM_CATALOG368.map((e) => e.id));
  a.unlockedIds = [...new Set(a.unlockedIds.filter((id) => valid.has(id)))];
  if (!a.unlockedIds.includes(a.selectedCoverId)) a.selectedCoverId = a.unlockedIds[0] || null;
  return a;
}
function unlockAlbum368(id, opts) { /* 回傳true=本次新解鎖;已解鎖防重複Toast/彈窗 */
  const entry = ALBUM_CATALOG368.find((e) => e.id === id);
  if (!entry || !S.player) return false;
  const a = ensureAlbum368();
  if (a.unlockedIds.includes(id)) return false;
  a.unlockedIds.push(id);
  if (!a.unlockDates[id]) a.unlockDates[id] = _nyToday36();
  if (!a.selectedCoverId) a.selectedCoverId = id;
  if (!(opts && opts.silent)) {
    S._albumToast368 = S._albumToast368 || {};
    if (!S._albumToast368[id]) { /* 同一張本工作階段只Toast一次 */
      S._albumToast368[id] = 1;
      S.bannerColor = null;
      S.banner = "📸 相簿新照片解鎖【" + entry.title + "】（選單→冒險與成就→紀念相簿）";
      S.bannerT = 4;
      logMsg("system", "紀念相簿解鎖：" + entry.title + "（" + a.unlockedIds.length + "/" + ALBUM_CATALOG368.length + "）");
    }
  }
  save(true);
  return true;
}
function syncAlbumFromProgress368() { /* 依目前進度靜默補解鎖(不Toast),回傳新增張數 */
  if (!S.player) return 0;
  let added = 0;
  const grant = (id) => { if (unlockAlbum368(id, { silent: true })) added++; };
  /* 3-6-9 只同步2張支線特典;關卡/角色舊解鎖已由 ensureAlbum368 過濾 */
  if (ensureNewYear35().unlocked) grant("side_newyear_group_2027");
  if ((S.player.prayerQuestStep || 0) >= 4) grant("album_prayer_duo_2027");
  if (duduStage375() === "apple") grant("dudu_finale_album_650315"); /* 3-7-7 F8轉交完成補解鎖 */
  if (S.player.storyFlags && S.player.storyFlags.f3_blackcat_echo_seen) grant("heidao_3_7_8_maze_finale_648dbe"); /* 3-7-8 F3假寶箱清場補解鎖 */
  return added;
}

/* ===== 3-6-8 祈願少女支線 quest_prayer_photo_2027〈星祭之夜的約定〉 =====
   前置:解鎖新年套裝。步驟 prayerQuestStep:0未開始→1已領ema_blank_2027(待選願望)
   →2已選願望prayerWish(might/bond/path,待回小緋傳話)→3 shioriPhotoReady=true(待拍照)→4完成。
   未達前置給提示不推進;狀態存prayerQuestStep/prayerWish/shioriPhotoReady+migrate補預設。 */
var PRAYER_WISH368 = { might: "力量——劍鋒所向，無往不利", bond: "羈絆——珍惜的人都健康安穩", path: "前路——每一次出發都能平安歸來" };
function ensurePrayer368() {
  if (!S.player) return { step: 0, wish: null, ready: false };
  const p = S.player;
  p.prayerQuestStep = clamp(Math.floor(+p.prayerQuestStep) || 0, 0, 4);
  if (!PRAYER_WISH368[p.prayerWish]) p.prayerWish = null;
  if (p.prayerQuestStep >= 2 && !p.prayerWish) p.prayerQuestStep = 1;
  p.shioriPhotoReady = !!p.shioriPhotoReady || p.prayerQuestStep >= 3;
  if (p.prayerQuestStep >= 3) p.shioriPhotoReady = true;
  p.quest_prayer_photo_2027 = { id: "quest_prayer_photo_2027", step: p.prayerQuestStep, wish: p.prayerWish, shioriPhotoReady: p.shioriPhotoReady, done: p.prayerQuestStep >= 4 };
  return { step: p.prayerQuestStep, wish: p.prayerWish, ready: p.shioriPhotoReady };
}
function _prayDlg368(body, btns) {
  showPanel('<h2>祈願少女〈星祭之夜的約定〉</h2><div class="yuiDlg35"><figure class="dlgSide365 dlgNpc365 dlgTalk365" data-side365="npc"><img src="./assets/events/new_year_3_6/ny_pray_half_lg.png" alt="祈願少女" onerror="this.onerror=null;this.src=\'./assets/events/new_year_3_6/ny_pray_full_lg.png\'"><figcaption>祈願少女</figcaption></figure><div class="yuiTxt35">' + body + "</div>" + dlgHeroSideHtml365().replace('class="dlgSide365 dlgHero365"', 'class="dlgSide365 dlgHero365 dlgDim365"') + "</div>" + btns);
  const dc = document.querySelector("[data-close]"); if (dc) dc.onclick = closePanel;
}
function openNyPray361() { /* 3-6-1 祈願少女對話;3-6-8 擴充支線〈星祭之夜的約定〉五步 */
  const q = ensureNewYear35();
  const pq = ensurePrayer368();
  let body = "<p>祈願少女：「新年快樂。初詣的鐘聲響過之後，我在鳥居參道邊為大家祈願平安——願你今年的每一次出發，都能平安歸來。」</p>"
    + "<p>⛩️ 她輕輕搖了搖手中的破魔矢與繪馬：「心願不用說出口喔，放在心裡，神明也會聽見的。」</p>";
  if (q.equipped)
    body += '<p class="nyFortune36">✨ 祈願少女眼睛一亮：「哇……這身新年和服好漂亮！紅白配色和參道的燈火好相襯，簡直像從初詣繪卷裡走出來的一樣。」</p>';
  let btns = "";
  if (!q.unlocked) { /* 前置未達:提示不推進 */
    body += '<p class="nyFortune36">🎍 祈願少女：「星祭之夜，我想和穿著新年套裝的你一起在鳥居前留影。先完成初詣五階段、解鎖<b>新年套裝</b>再來找我吧——到 F1 主城中央水池找小緋購買新年邀請卡，逐層尋訪她喔。」</p>';
    btns = '<button data-close="1">收下祝福</button>';
  } else if (pq.step === 0) {
    body += "<p>🎍 祈願少女：「你已經完成初詣了呢。星祭之夜的約定——這塊<b>空白繪馬</b>送給你。寫下願望，再請小緋把話傳給我，我們就在這座鳥居前一起拍照留念，好嗎？」</p>";
    btns = '<button id="prayEma368">領取空白繪馬（ema_blank_2027）</button><button data-close="1">先等等</button>';
  } else if (pq.step === 1) {
    body += "<p>🎍 祈願少女：「繪馬還空著呢。今年，你想許下什麼願望？」</p>";
    btns = Object.keys(PRAYER_WISH368).map((w) => '<button data-pray-wish368="' + w + '">許願：' + PRAYER_WISH368[w] + "</button>").join("") + '<button data-close="1">再想想</button>';
  } else if (pq.step === 2) {
    body += "<p>🎍 祈願少女：「願望寫好了——『" + PRAYER_WISH368[pq.wish] + "』。請把繪馬交給<b>小緋</b>，請她把話傳給我；等她點頭，我們就在鳥居前拍照。」</p><p>（小緋在 F1 主城中央水池旁）</p>";
    btns = '<button data-close="1">去找小緋傳話</button>';
  } else if (pq.step === 3) {
    body += "<p>📸 祈願少女：「小緋把你的願望傳給我了——『" + PRAYER_WISH368[pq.wish] + "』。來，站到鳥居與提燈之間，笑一個——星祭之夜的約定，完成了喔。」</p>";
    btns = '<button id="prayPhoto368">📸 一起拍照（解鎖紀念卡）</button><button data-close="1">先等等</button>';
  } else {
    body += "<p>📸 祈願少女：「那張初詣雙人紀念卡，我有好好收在相簿裡喔。願望是『" + PRAYER_WISH368[pq.wish] + "』——今年，也一起平安前進吧。」</p>";
    btns = '<button data-close="1">收下祝福</button>';
  }
  _prayDlg368(body, btns);
  const ema = document.getElementById("prayEma368");
  if (ema) ema.onclick = () => {
    if (!ensureNewYear35().unlocked) return; /* 前置守門 */
    if (!(S.player.bag.ema_blank_2027 > 0)) addItem("ema_blank_2027", 1);
    S.player.prayerQuestStep = 1; ensurePrayer368();
    S.bannerColor = null; S.banner = "🎍 獲得【空白繪馬・2027】——再與祈願少女對話選擇願望"; S.bannerT = 4;
    logMsg("system", "支線〈星祭之夜的約定〉：領取空白繪馬 ema_blank_2027");
    save(true); openNyPray361();
  };
  document.querySelectorAll("[data-pray-wish368]").forEach((b) => b.onclick = () => {
    if (S.player.prayerQuestStep !== 1) return;
    S.player.prayerWish = b.dataset.prayWish368;
    S.player.prayerQuestStep = 2; ensurePrayer368();
    S.bannerColor = null; S.banner = "🎍 願望寫好了——回 F1 中央水池找小緋傳話"; S.bannerT = 4;
    logMsg("system", "支線〈星祭之夜的約定〉：許願 " + S.player.prayerWish + "（" + PRAYER_WISH368[S.player.prayerWish] + "）");
    save(true); openNyPray361();
  });
  const photo = document.getElementById("prayPhoto368");
  if (photo) photo.onclick = () => { /* 3-6-10 先秀紀念卡大圖燈箱,確認後才 step4+入相簿(燈箱期間相簿未解鎖) */
    if (S.player.prayerQuestStep !== 3 || !S.player.shioriPhotoReady) return;
    openPrayPhotoLightbox3610();
  };
  return true;
}
function openPrayPhotoLightbox3610() { /* 3-6-10 祈願拍照紀念卡大圖燈箱 */
  const entry = ALBUM_CATALOG368.find((e) => e.id === "album_prayer_duo_2027");
  let ov = document.getElementById("prayPhotoLight3610");
  if (ov) ov.remove();
  ov = document.createElement("div");
  ov.id = "prayPhotoLight3610";
  ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "初詣雙人紀念卡大圖");
  ov.innerHTML = '<figure class="prayLightFig3610"><img src="' + (entry ? entry.img : "./assets/events/new_year_3_6/album_prayer_duo_2027.webp") + '" alt="星祭之夜的約定・初詣雙人紀念卡">'
    + '<figcaption>📸 ' + (entry ? entry.title : "初詣雙人紀念卡") + '</figcaption></figure>'
    + '<button id="prayPhotoKeep3610" type="button">收入相簿 ✕</button>';
  document.body.appendChild(ov);
  const keep = () => {
    ov.remove(); document.removeEventListener("keydown", onKey);
    if (S.player.prayerQuestStep !== 3) return;
    S.player.prayerQuestStep = 4; ensurePrayer368();
    unlockAlbum368("album_prayer_duo_2027");
    S.bannerColor = null; S.banner = "📸 支線〈星祭之夜的約定〉完成！初詣雙人紀念卡已收入相簿"; S.bannerT = 4.5;
    logMsg("system", "支線〈星祭之夜的約定〉完成：紀念卡燈箱確認後解鎖相簿 album_prayer_duo_2027");
    save(true); openNyPray361();
  };
  const onKey = (e) => { if (e.key === "Escape" || e.key === "Enter") keep(); };
  document.addEventListener("keydown", onKey);
  ov.addEventListener("click", (e) => { if (e.target === ov || e.target.id === "prayPhotoKeep3610") keep(); });
  const btn = document.getElementById("prayPhotoKeep3610");
  if (btn) try { btn.focus({ preventScroll: true }); } catch (_) {}
  return true;
}
function openTorii368() { /* 3-6-8 鳥居參道互動:祝福+支線提示,不推進任務 */
  const pq = ensurePrayer368();
  const hint = pq.step >= 4 ? "繪馬架上，你的願望正輕輕搖晃。"
    : pq.step === 3 ? "祈願少女就在參道旁等你拍照喔。"
    : pq.step === 2 ? "帶著寫好願望的繪馬，去中央水池找小緋傳話吧。"
    : ensureNewYear35().unlocked ? "祈願少女在參道旁巡邏——和她聊聊星祭之夜的約定吧。"
    : "完成初詣五階段、解鎖新年套裝後，祈願少女有個約定想和你完成。";
  showPanel('<h2>⛩️ 初詣鳥居</h2><p>硃紅鳥居立在石塔旁，注連繩下紙垂輕搖，提燈映著參道石板，繪馬架上掛滿新年的願望。</p><p class="nyFortune36">🎍 ' + hint + '</p><button data-close="1">雙手合十，離開參道</button>');
  const dc = document.querySelector("[data-close]"); if (dc) dc.onclick = closePanel;
  return true;
}

function interact() {
  if (S.player.dead || S.paused)
    return false;
  const sorted = [...S.map.props].sort((a, b) => dist(S.player, a) - dist(S.player, b));
  for (const p of sorted) {
    /* 10-4-4：迷宮入口(lab)/出口(field)放寬至 2.6 格、360 度觸發且不要求視線
       （門前/門上/門後皆可按 E）；其餘互動維持原範圍與 LOS。 */
    const _gate1044 = p.kind === "lab" || p.kind === "field" || p.kind === "portal" || p.kind === "bossNext3713" || p.kind === "bossTown3713"; /* 10-4-6 B2：傳送門光暈邊緣 2.9 格內按 E 只進門;3-7-13 打王後雙門同 gate 範圍 */
    const _range = p.kind === "portal" ? 2.9 : _gate1044 ? 2.6 : p.kind === "questPartnerTamer" || p.kind === "storyRapier" ? 2.2 : p.kind === "xiaofeiMerchant" || p.kind === "xiaofeiQuest" || p.kind === "xiaofeiTeaser36" || p.kind === "nyMemorial36" || p.kind === "nyPray361" || p.kind === "torii368" ? 2.0 : 1.6; /* 3-5/3-6/3-6-1 小緋/紀念點/祈願少女互動距2.0 */
    if (dist(S.player, p) < _range && (_gate1044 || hasLOS(S.player, p))) {
      if (p.kind === "xiaofeiMerchant") {
        openXiaofeiMerchant35();
      } else if (p.kind === "xiaofeiQuest") {
        openXiaofeiQuest35();
      } else if (p.kind === "xiaofeiTeaser36") {
        openXiaofeiTeaser36();
      } else if (p.kind === "nyMemorial36") {
        openNyMemorial36();
      } else if (p.kind === "nyPray361") {
        openNyPray361();
      } else if (p.kind === "blackcat376") {
        openBlackcat376(); /* 3-7-6 */
      } else if (p.kind === "dualChest376") {
        openDualChest376(p); /* 3-7-6 */
      } else if (p.kind === "duduRelic375" || p.kind === "duduCaravan375") {
        openDudu375(); /* 3-7-5 */
      } else if (p.kind === "torii368") {
        openTorii368();
      } else if (p.kind === "bossNext3713" || p.kind === "bossTown3713") { /* 3-7-13 打完王雙門:玩家自選,不自動傳送 */
        const _now3713 = Date.now();
        if ((S._exitLockUntil && _now3713 < S._exitLockUntil) || (S._sceneLockUntil34 && _now3713 < S._sceneLockUntil34))
          return true;
        S._exitLockUntil = _now3713 + 900;
        if (p.kind === "bossNext3713") requestFloor(S.player.floor + 1, "TOWN"); /* F15+ 警告照舊,取消留在原地門還在 */
        else enterScene("TOWN", S.player.floor);
      } else if (p.kind === "portal") {
        logMsg("npc", "中央傳送門：選擇要傳送的樓層。");
        openGate();
      } else if (["shop", "shopItem", "shopEquip", "forge", "squad", "gate", "npc_info"].includes(p.kind)) {
        openFunctionalNpc(p);
      } else if (tutorialInteract(p)) {} else if (questInteract(p)) {} else if (tryStoryScript(p)) {} else if (p.kind && p.kind.startsWith("bond_")) {
        openBondStory(p.bondCharId);
      } else if (p.sideQuestId) {
        openSideQuest(p.sideQuestId);
      } else if (p.kind === "questPaladin") {
        openNpcChat367(p.kind); /* 3-6-7 banner改正確立繪對話 */
      } else if (p.kind === "storyRapier") {
        const _near = S.monsters.filter((m) => m.hp > 0 && dist(p, m) < 6);
        if (_near.length) {
          S.bannerColor = "#ff5c5c";
          S.banner = "艾比：「先清光周圍的怪物（剩 " + _near.length + " 隻），再來救我！」";
          S.bannerT = 3;
          logMsg("npc", "艾比：先清光周圍怪物！");
        } else {
          const ev = NPC_CONFIG.EVENT_NPCS.STORY_UNLOCK_RAPIER;
          S.player.rapierMet = true;
          for (const line of ev.dialogue)
            logMsg("npc", ev.name + "：" + line);
          const already = (S.player.unlockedChars || []).includes("PARTNER_RAPIER");
          const bossDone = !!(S.player.bossCleared && S.player.bossCleared[2]);
          openStoryModal(ev.name, ev.dialogue.map((d) => "艾比：" + d).join("<br>") + (already ? "<br>（已是你的隊友）" : bossDone ? "" : "<br>討伐第 2 層領主後，艾比將正式加入小隊。"), [already ? { label: "（已是你的隊友）", fn: () => {} } : bossDone ? { label: "邀請組隊（解鎖 艾比）", fn: () => unlockChar("PARTNER_RAPIER", "第2層迷宮救援") } : { label: "離開", fn: () => {} }], "PARTNER_RAPIER", { lines: ev.dialogue.map((d) => "艾比：" + d) }); /* 3-6-7 純文字面板改艾比立繪對話 */
          save(true);
        }
      } else if (p.kind === "questPartnerTamer") {
        if (questInteract(p)) {} else {
          const _done = !!(S.player.bossCleared && S.player.bossCleared[8]);
          const already = (S.player.unlockedChars || []).includes("PARTNER_TAMER");
          openStoryModal("艾波", "緹娜：「鼻，收到……不好，商隊房屋外的嘟嘟被魔獸擄走、捲進雪原了！先去把牠救回來。」<br>艾波：「報告~ 救回來之後，嘟嘟的日常照料跟暖爐就交給我吧 ^^」<br>隊長：「跟著我。討伐極冰女帝之後，你就正式入隊。」", [already ? { label: "（已是你的隊友）", fn: () => {} } : _done ? { label: "邀請組隊（解鎖 艾波）", fn: () => unlockChar("PARTNER_TAMER", "雪原營地救援") } : { label: "知道了，繼續冒險", fn: () => {} }], "BEAST_TAMER");
        }
      } else if (p.kind === "storyAxe" || p.kind === "storyElf") {
        const ev = p.kind === "storyRapier" ? NPC_CONFIG.EVENT_NPCS.STORY_UNLOCK_RAPIER : p.kind === "storyAxe" ? NPC_CONFIG.EVENT_NPCS.STORY_UNLOCK_AXE : NPC_CONFIG.EVENT_NPCS.STORY_UNLOCK_ELF;
        for (const line of ev.dialogue)
          logMsg("npc", ev.name + "：" + line);
        const already = (S.player.unlockedChars || []).includes(ev.rewardAction.charId);
        openStoryModal(ev.name, ev.dialogue.join("<br>") + (already ? "<br>（已是你的隊友）" : ""), [already ? { label: "（已是你的隊友）", fn: () => {} } : { label: "邀請組隊（解鎖 " + CHARACTER_ROSTER[ev.rewardAction.charId].name + "）", fn: () => unlockChar(ev.rewardAction.charId, ev.name + " 加入隊伍") }], p.kind, { lines: ev.dialogue }); /* 3-6-7 純文字面板改本人立繪對話 */
      } else if (p.kind === "questBlack") {
        openBlackSwordsman(p);
      } else if (p.kind === "questElf9" || p.kind === "questRapier" || p.kind === "questAxe6" || p.kind === "questPartnerSamurai") {
        openNpcChat367(p.kind); /* 3-6-7 */
      } else if (p.kind === "chestRoom220") {
        if (!p.opened) { p.opened = true; enterChestRoom220(); }
        else { S.bannerColor = null; S.banner = "神秘寶箱已開啟過。"; S.bannerT = 1.5; }
      } else if (p.kind === "chestRoomExit220") {
        exitChestRoom220();
      } else if (p.kind === "exit" || p.kind === "town" || p.kind === "lab" || p.kind === "field") {
        const _now = Date.now(); /* 3-4 出城/回城/迷宮門統一900ms切換鎖，標籤不抖動、不誤觸FULL HEAL回城 */
        if ((S._exitLockUntil && _now < S._exitLockUntil) || (S._sceneLockUntil34 && _now < S._sceneLockUntil34))
          return true;
        S._exitLockUntil = _now + 900;
        if (p.kind === "exit") requestFloor(S.player.floor);
        else if (p.kind === "town") enterScene("TOWN");
        else if (p.kind === "lab") enterScene("LABYRINTH");
        else enterScene("FIELD", null, { spawn: "labEntrance" });
      } else if (p.kind === "quest") {
        const bc = S.player.bossCleared || {};
        const tf = Array.from({ length: 20 }, (_, i) => i + 1).find((f) => !bc[f]);
        S.bannerColor = null;
        S.banner = tf ? "任務：擊敗第 " + tf + " 層領主「" + BOSS_CONFIG[tf].name + "」" + (tf < 20 ? "，解鎖第 " + (tf + 1) + " 層" : "，完成最終決戰、獲得《黑塔黑塔守護者》稱號") : "任務完成：黑塔解放！《黑塔黑塔守護者》自由探索、打寶強化或重刷領主";
        S.bannerT = 2.5;
      } else if (p.kind === "lost" && S.player.lost) {
        addItem(S.player.lost.itemId, 1);
        S.bannerColor = null;
        S.banner = "撿回 " + ITEM_CONFIG[S.player.lost.itemId].name;
        S.bannerT = 2;
        S.player.lost = null;
        S.map.props = S.map.props.filter((q) => q !== p);
        save();
      }
      return true;
    }
  }
  if (S.player.scene === "TOWN" && S.dudu220 && dist(S.player, S.dudu220) < 1.6)
    return clickDudu220();
  if (S.map.chest && !S.map.chest.opened && dist(S.player, S.map.chest) < 1.4) {
    S.map.chest.opened = true;
    S.player.chestOpened = S.player.chestOpened || {};
    if (S.player.chestOpened[S.player.floor]) {
      S.bannerColor = null;
      S.banner = "寶箱已開過";
      S.bannerT = 1.5;
      return true;
    }
    S.player.chestOpened[S.player.floor] = true;
    ensureBlackcat376(); S.player.chestOpenedDual[S.player.floor + "_main"] = true; /* 3-7-6 雙箱獨立旗標 */
    achEvent("chest", {});
    if (S.map.chest.mimic) {
      const _pool = Object.values(MONSTER_CONFIG).filter((c) => c.floor === S.player.floor && (c.zone === "DUNGEON" || c.zone === "BOTH"));
      const _base = _pool.find((c) => c.isElite) || _pool[0];
      if (_base) {
        const _mc = JSON.parse(JSON.stringify(_base));
        _mc.id = "MIMIC_CHEST";
        _mc.name = "迷宮擬態寶箱怪";
        _mc.isElite = true;
        _mc.color = "#c9932e";
        _mc.stats.maxHp = Math.round(_base.stats.maxHp * 1.2);
        const _mm = makeMonster(_mc, S.map.chest.x, S.map.chest.y);
        _mm.isMimic = true;
        S.monsters.push(_mm);
      }
      S.bannerColor = "#ff5c5c";
      S.banner = "⚠ 寶箱是擬態怪！迷宮擬態寶箱怪現身！";
      S.bannerT = 3.5;
      logMsg("monster", "寶箱擬態怪現身（12% 機率）");
      save(true);
      return true;
    }
    const col = scaledCol(150 * S.player.floor, S.player.floor, "chest");
    S.player.col += col;
    addItem("POTION_HP_SMALL", 2);
    S.bannerColor = null;
    S.banner = "寶箱！金幣 +" + col + "、藥水 x2";
    S.bannerT = 2.5;
    save();
    return true;
  }
  if (S.map.bossDoor && dist(S.player, S.map.bossDoor) < 1.6) {
    const _req = bossReqLevel(S.player.floor);
    if (!S.godMode && S.player.level < _req) {
      S.bannerColor = "#ff3b30";
      S.banner = "【戰力不足】需達到 Lv." + _req + " 才可挑戰本層領主！";
      S.bannerT = 3.5;
      logMsg("system", "【戰力不足】需達到 Lv." + _req + " 才可挑戰本層領主！（目前 Lv" + S.player.level + "）");
      showPanel('<h2 class="warn">【戰力不足】需達到 Lv.' + _req + " 才可挑戰本層領主！</h2><p>目前等級 Lv" + S.player.level + '，領主前哨大門鎖定。先練功升級再來挑戰（GM 無敵模式可無視）。</p><button data-close="1">離開</button>');
      { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
      return true;
    }
    showPanel('<h2 class="warn">樓層領主之門</h2><p>' + npcInfoIntelText(S.player.floor) + "</p><p>" + BOSS_CONFIG[S.player.floor].name + " 就在門後。最低挑戰等級 Lv" + _req + "（目前 Lv" + S.player.level + "），備妥藥水；傳送水晶在 Boss 房內禁用。死亡後果：" + (CONFIG.FLOOR_RULES[S.player.floor] === "SAFE" ? "零損失滿血回城" : CONFIG.FLOOR_RULES[S.player.floor] === "DROP_EQUIP" ? "隨機掉一件穿戴裝備（可重返撿回一次，訓練劍保底）" : "主控角色永久陣亡（新手隊長不永久陣亡，復活水晶可救）") + '。</p><button id="bossYes">推開大門</button><button id="bossNo" data-close="1">再準備一下</button>');
    document.getElementById("bossYes").onclick = () => {
      closePanel();
      enterScene("BOSS");
    };
    { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
    return true;
  }
  if (pickupNearestDrop())
    return true;
  return false;
}
function pickupNearestDrop(range) {
  if (!S.player || S.player.dead)
    return false;
  const r = range || 2.6;
  let best = null, bd = 1e9;
  for (const d of S.groundDrops) {
    if (d.scene !== S.player.scene || d.floor !== S.player.floor)
      continue;
    const dd = dist(S.player, d);
    if (dd < r && dd < bd) {
      bd = dd;
      best = d;
    }
  }
  if (!best)
    return false;
  addItem(best.itemId, best.n);
  logMsg("drop", "獲得 " + ITEM_CONFIG[best.itemId].name + " x" + best.n);
  floater(S.player, "獲得 " + ITEM_CONFIG[best.itemId].name + " x" + best.n, "#ffd76a");
  S.groundDrops = S.groundDrops.filter((x) => x !== best);
  save();
  return true;
}
function ensureBondState() {
  const p = S.player;
  if (!p)
    return;
  p.bondStories = p.bondStories && typeof p.bondStories === "object" ? p.bondStories : {};
  for (const s of CHARACTER_STORIES)
    if (!p.bondStories[s.charId])
      p.bondStories[s.charId] = { act: 0, done: false };
  return p.bondStories;
}
function bondDone(charId) {
  ensureBondState();
  return !!(S.player.bondStories[charId] && S.player.bondStories[charId].done);
}
function openNpcChat367(kind) { /* 3-6-7 無任務/劇情時劇情NPC也有正確立繪對話(舊版questRapier/questAxe6/questPartnerSamurai點了無反應,questElf9/questPaladin僅banner) */
  const map367 = { questRapier: "PARTNER_RAPIER", questAxe6: "PARTNER_MERCHANT_AXE", questPartnerSamurai: "PARTNER_KATANA", questElf9: "PARTNER_03", questPaladin: "PARTNER_GUIDE" };
  const charId = map367[kind];
  if (!charId) return false;
  const story = CHARACTER_STORIES.find((s) => s.charId === charId);
  const name = CHARACTER_ROSTER[charId].name;
  let line = story && story.casualChats.length ? story.casualChats[Math.floor(Math.random() * story.casualChats.length)] : name + "：「一起活著回去吧。」";
  if (kind === "questElf9") line = "艾利：「前面的路，我們一起走。不要丟下我喔。」";
  if (kind === "questPaladin") line = "星璃：「守護重要的人，就是我的力量。我會一直陪著你。」";
  logMsg("npc", line);
  openStoryModal(name, line, [{ label: "離開", fn: () => {} }], charId, { lines: [line] });
  return true;
}
function openBondStory(charId) {
  ensureBondState();
  const story = CHARACTER_STORIES.find((s) => s.charId === charId);
  if (!story)
    return false;
  const st = S.player.bondStories[charId];
  if (st.done) {
    openStoryModal(story.name, "\uD83D\uDC9E《" + story.title + "》已完成。" + story.rewardDesc + "。", [{ label: "離開", fn: () => {} }], charId); /* 3-6-7 speaker直傳,防別名掃描串角 */
    return true;
  }
  if (!story.requiredLeaders.includes(S.player.leaderId)) {
    const chat = story.casualChats[Math.floor(Math.random() * story.casualChats.length)];
    openStoryModal(story.name, chat + "<br><small>（羈絆《" + story.title + "》需以 " + story.requiredLeaders.map((id) => CHARACTER_ROSTER[id].name).join(" 或 ") + " 為主控隊長對話推進，目前第 " + (st.act + 1) + "/3 幕）</small>", [{ label: "離開", fn: () => {} }], charId, { lines: [chat] }); /* 3-6-7 */
    return true;
  }
  const act = story.acts[st.act];
  st.act++;
  if (st.act >= 3) {
    st.done = true;
    /* 3-6-9 相簿角色照已移除目錄,羈絆完成不再解鎖相簿(舊存檔char過濾相容) */
    logMsg("system", "羈絆完成《" + story.title + "》：" + story.rewardDesc);
    SoundSynth.playLevelUp();
  }
  openStoryModal(story.name + " \uD83D\uDC9E《" + story.title + "》第 " + st.act + "/3 幕", act.join("<br>") + (st.done ? "<br><b>✨ " + story.rewardDesc + "</b>" : ""), [{ label: st.done ? "完成羈絆" : "繼續", fn: () => {} }], charId, { lines: act }); /* 3-6-7 艾比幕內波琳台詞不再奪走左立繪 */
  save(true);
  return true;
}
function sideQuestAvailable(q) {
  if (!q)
    return false;
  if (q.requireBoss && !(S.player.bossCleared && S.player.bossCleared[q.requireBoss]))
    return false;
  return true;
}
function ensureStoryLineState() {
  const p = S.player;
  if (!p)
    return {};
  p.storyLines = p.storyLines && typeof p.storyLines === "object" && !Array.isArray(p.storyLines) ? p.storyLines : {};
  return p.storyLines;
}
function storyLineAvailable(seg) {
  if (!seg || !S.player)
    return false;
  ensureStoryLineState();
  if (S.player.storyLines[seg.id])
    return false;
  if ((S.player.unlocked || 1) < seg.floor)
    return false;
  if (seg.requireBoss && !(S.player.bossCleared && S.player.bossCleared[seg.requireBoss]))
    return false;
  if (seg.requireTeam && !ensureTeamState())
    return false;
  const prev = CHARACTER_STORY_LINES.filter((s) => s.charId === seg.charId && s.id !== seg.id);
  const idx = CHARACTER_STORY_LINES.filter((s) => s.charId === seg.charId).indexOf(seg);
  if (idx > 0 && !S.player.storyLines[CHARACTER_STORY_LINES.filter((s) => s.charId === seg.charId)[idx - 1].id])
    return false;
  return true;
}
function storyLineLockReason(seg) {
  ensureStoryLineState();
  if (S.player.storyLines[seg.id])
    return "已完成";
  if ((S.player.unlocked || 1) < seg.floor)
    return "需解鎖第 " + seg.floor + " 層";
  if (seg.requireBoss && !(S.player.bossCleared && S.player.bossCleared[seg.requireBoss]))
    return "需通關第 " + seg.requireBoss + " 層";
  if (seg.requireTeam && !ensureTeamState())
    return "需 F3 記憶守護者後組隊開放";
  return "需完成前一段故事線";
}
function openStoryLine(id) {
  const seg = CHARACTER_STORY_LINES.find((s) => s.id === id);
  if (!seg)
    return false;
  if (!storyLineAvailable(seg)) {
    S.bannerColor = null;
    S.banner = "\uD83D\uDD12 故事線《" + seg.title + "》：" + storyLineLockReason(seg);
    S.bannerT = 3;
    return false;
  }
  const c = CHARACTER_ROSTER[seg.charId];
  openStoryModal(c.name + " \uD83D\uDCD6《" + seg.title + "》", seg.lines.join("<br>"), [{ label: "完成故事線", fn: () => {
    ensureStoryLineState();
    S.player.storyLines[seg.id] = true;
    logMsg("system", "故事線完成《" + seg.title + "》");
    save(true);
  } }], seg.charId, { lines: seg.lines });
  return true;
}
function ensureMedalState() {
  const p = S.player;
  if (!p)
    return {};
  p.medalPity = p.medalPity && typeof p.medalPity === "object" && !Array.isArray(p.medalPity) ? p.medalPity : {};
  return p.medalPity;
}
function medalStatus(floor) {
  const cfg = MEDAL_CONFIG[floor];
  ensureMedalState();
  return { floor, owned: (S.player.bag[cfg.itemId] || 0) > 0, count: S.player.bag[cfg.itemId] || 0, rate: cfg.rate, pity: S.player.medalPity[floor] || 0, pityMax: cfg.pity, exchangeCol: cfg.exchangeCol, name: cfg.name };
}
function medalOnEliteKill(cfg, scene) {
  if (!cfg || !cfg.isElite || cfg.isBoss)
    return false;
  const f = cfg.floor;
  if (!MEDAL_CONFIG[f])
    return false;
  ensureMedalState();
  const mc = MEDAL_CONFIG[f];
  if ((S.player.bag[mc.itemId] || 0) > 0) {
    S.player.medalPity[f] = 0;
    return false;
  }
  S.player.medalPity[f] = (S.player.medalPity[f] || 0) + 1;
  const pityHit = S.player.medalPity[f] >= mc.pity;
  if (pityHit || Math.random() < mc.rate) {
    addItem(mc.itemId, 1);
    S.player.medalPity[f] = 0;
    S.bannerColor = "#ffd76a";
    S.banner = "\uD83C\uDFC5 紀念章入手：" + mc.name + (pityHit ? "（累計保底）" : "（菁英掉落）");
    S.bannerT = 4;
    logMsg("drop", "紀念章：" + mc.name + (pityHit ? "（累計 " + mc.pity + " 擊保底）" : "（掉率 " + Math.round(mc.rate * 100) + "%）"));
    save(true);
    return true;
  }
  return false;
}
function exchangeMedal(floor) {
  const cfg = MEDAL_CONFIG[floor];
  if (!cfg)
    return false;
  if ((S.player.bag[cfg.itemId] || 0) > 0) {
    S.bannerColor = null;
    S.banner = "已持有 " + cfg.name;
    S.bannerT = 2;
    return false;
  }
  if (S.player.col < cfg.exchangeCol) {
    S.bannerColor = "#ff7b7b";
    S.banner = "兌換 " + cfg.name + " 需 " + cfg.exchangeCol+ " 金幣（持有 " + S.player.col + "）";
    S.bannerT = 3;
    return false;
  }
  S.player.col -= cfg.exchangeCol;
  addItem(cfg.itemId, 1);
  ensureMedalState();
  S.player.medalPity[floor] = 0;
  S.bannerColor = "#ffd76a";
  S.banner = "\uD83C\uDFC5 兌換入手：" + cfg.name;
  S.bannerT = 3.5;
  logMsg("drop", "手冊兌換紀念章：" + cfg.name + "（-" + cfg.exchangeCol+ " 金幣）");
  save(true);
  return true;
}
function ensureSideState() {
  const p = S.player;
  if (!p)
    return;
  p.sideQuests = p.sideQuests && typeof p.sideQuests === "object" && !Array.isArray(p.sideQuests) ? p.sideQuests : {};
  /* 10-3-3：已知支線狀態正規化（舊 done/accepted 布林、無效值 -> available），未知 ID 保留不計數 */
  for (const q of SIDE_QUESTS)
    p.sideQuests[q.id] = { state: questStateOf(p.sideQuests[q.id]) || "available" };
  return p.sideQuests;
}
function openSideQuest(id) {
  ensureSideState();
  const q = SIDE_QUESTS.find((x) => x.id === id);
  if (!q)
    return false;
  const st = S.player.sideQuests[id];
  if (!sideQuestAvailable(q)) {
    openStoryModal(q.npcName, "\uD83D\uDD12《" + q.title + "》尚未開放：需通關第 " + q.requireBoss + " 層後再來。", [{ label: "離開", fn: () => {} }], q.npcKind); /* 10-5 A槽支線NPC小圖 */
    return true;
  }
  const have = S.player.bag[q.objective.id] || 0;
  if (st.state === "done") {
    openStoryModal(q.npcName, "\uD83C\uDFA3《" + q.title + "》已完成，謝謝你，先鋒者。", [{ label: "離開", fn: () => {} }], q.npcKind); /* 10-5 A槽支線NPC小圖 */
    return true;
  }
  if (st.state === "available") {
    openStoryModal(q.npcName, "\uD83C\uDFA3《" + q.title + "》<br>" + q.desc + "<br>目標：" + q.objective.label, [{ label: "接取支線", fn: () => {
      st.state = "active";
      logMsg("system", "接取支線《" + q.title + "》");
      save(true);
    } }, { label: "離開", fn: () => {} }], q.npcKind); /* 10-5 A槽支線NPC小圖 */
    return true;
  }
  if (have >= q.objective.n) {
    addItem(q.objective.id, -q.objective.n);
    st.state = "done";
    const _rewardCol= questRewardCol(q);
    S.player.col += _rewardCol;
    const _rewardItem = grantQuestRewardItem(q.rewardItem, "支線《" + q.title + "》");
    SoundSynth.playLevelUp();
    logMsg("system", "支線《" + q.title + "》完成：+" + _rewardCol+ " 金幣、" + _rewardItem.text);
    openStoryModal(q.npcName, "\uD83C\uDFA3《" + q.title + "》完成！獎勵 " + _rewardCol+ " 金幣＋" + _rewardItem.text + "。", [{ label: "收下獎勵", fn: () => {} }], q.npcKind); /* 10-5 A槽支線NPC小圖 */
    save(true);
    return true;
  }
  openStoryModal(q.npcName, "\uD83C\uDFA3《" + q.title + "》進行中：" + q.objective.label + "（目前 " + have + "/" + q.objective.n + "）", [{ label: "離開", fn: () => {} }], q.npcKind); /* 10-5 A槽支線NPC小圖 */
  return true;
}
function ensureNpcInfoState() {
  const p = S.player;
  if (!p)
    return;
  p.npcInfoIntel = p.npcInfoIntel && typeof p.npcInfoIntel === "object" && !Array.isArray(p.npcInfoIntel) ? p.npcInfoIntel : {};
  p.npcInfoQuests = p.npcInfoQuests && typeof p.npcInfoQuests === "object" && !Array.isArray(p.npcInfoQuests) ? p.npcInfoQuests : {};
  p.npcInfoUnlockedFloors = Array.isArray(p.npcInfoUnlockedFloors) ? [...new Set(p.npcInfoUnlockedFloors.map((f) => +f).filter((f) => f >= 1 && f <= 20))] : [];
  for (let f = 1;f <= 20; f++)
    if (p.npcInfoIntel[f] && !p.npcInfoUnlockedFloors.includes(f))
      p.npcInfoUnlockedFloors.push(f);
  for (const f of p.npcInfoUnlockedFloors) {
    p.npcInfoIntel[f] = true;
    if (!p.npcInfoQuests[f] || p.npcInfoQuests[f].state !== "done")
      p.npcInfoQuests[f] = { state: "done", stage: npcInfoStages(f).length, counts: p.npcInfoQuests[f] && p.npcInfoQuests[f].counts || { field: 0, elite: 0 } };
  }
}
function npcInfoStages(floor) {
  const mat = NPC_INFO_QUEST_CONFIG.materialByFloor[floor];
  const st = [{ type: "field", need: NPC_INFO_QUEST_CONFIG.fieldKills, label: "清第 " + floor + " 層野外小怪 " + NPC_INFO_QUEST_CONFIG.fieldKills + " 隻" }];
  if (floor % 2 === 1)
    st.push({ type: "collect", need: NPC_INFO_QUEST_CONFIG.collectCount, itemId: mat, label: "收集 " + ITEM_CONFIG[mat].name + " x" + NPC_INFO_QUEST_CONFIG.collectCount + "（持有即計、不消耗）" });
  st.push({ type: "elite", need: NPC_INFO_QUEST_CONFIG.eliteKills, label: "迷宮擊敗菁英怪 " + NPC_INFO_QUEST_CONFIG.eliteKills + " 隻" });
  return st;
}
function npcInfoUnlocked(floor) {
  ensureNpcInfoState();
  return S.player.npcInfoUnlockedFloors.includes(+floor);
}
function bossDropText(floor) {
  const d = BOSS_DROPS[floor];
  if (!d)
    return "";
  const pc = (c) => Math.round(c * 100) + "%";
  const _w = rarityWeightsFor(floor, "boss");
  const _extra = bossExtraGuaranteeCount(floor);
  const _down = bossGuaranteeDowngrades(floor);
  const _sigName = _down ? ITEM_CONFIG[downgradeGuaranteedItem(d.signature.itemId, floor)].name + "（保底降階；招牌【" + ITEM_CONFIG[d.signature.itemId].name + "】" + pc(d.signature.chance) + "機率）" : ITEM_CONFIG[d.signature.itemId].name;
  const _extraNames = ["S級裝【" + ITEM_CONFIG[uniqueGuaranteedItem(downgradeGuaranteedItem(d.sGear.itemId, floor), floor, [downgradeGuaranteedItem(d.signature.itemId, floor)])].name + "】", "稀有度裝1件（白" + _w.white.toFixed(1) + "% 藍" + _w.blue.toFixed(1) + "% 紫" + _w.purple.toFixed(1) + "% 金" + _w.gold.toFixed(1) + "%" + (_down ? "，保底金降紫" : "") + "）", "最後一擊裝【" + ITEM_CONFIG[bossLastAttackItemFor(floor, [downgradeGuaranteedItem(d.signature.itemId, floor), downgradeGuaranteedItem(d.sGear.itemId, floor)])].name + "】"];
  return "領主掉落：專屬【" + _sigName + "】" + (_down ? "" : pc(d.signature.chance)) + "／稀有材料【" + ITEM_CONFIG[d.rareMat.itemId].name + "】x" + d.rareMat.count + " " + pc(d.rareMat.chance) + "／額外三件分段開放 " + _extra + "/3" + (_extra ? "（首通保底：" + _extraNames.slice(0, _extra).join("＋") + "；重打擲機率）" : "（F11 起分段開放）") + (_extra < 3 ? "；未開放類別不掉落" : "");
}
function npcInfoStageProgress(floor) {
  ensureNpcInfoState();
  const q = S.player.npcInfoQuests[floor];
  if (!q)
    return null;
  const stages = npcInfoStages(floor), st = stages[q.stage];
  if (!st)
    return { done: true, label: "情報已解鎖" };
  let cur = 0;
  if (st.type === "collect")
    cur = Math.min(st.need, S.player.bag[st.itemId] || 0);
  else
    cur = Math.min(st.need, q.counts && q.counts[st.type] || 0);
  return { stage: q.stage + 1, total: stages.length, label: st.label, cur, need: st.need, done: false };
}
function npcInfoAcceptQuest(floor) {
  floor = +floor || S.player.floor;
  ensureNpcInfoState();
  if (npcInfoUnlocked(floor)) {
    S.bannerColor = null;
    S.banner = "第 " + floor + " 層情報已解鎖";
    S.bannerT = 2;
    return false;
  }
  const q = S.player.npcInfoQuests[floor];
  if (q && q.state === "active")
    return false;
  S.player.npcInfoQuests[floor] = { state: "active", stage: 0, counts: { field: 0, elite: 0 } };
  logMsg("npc", "夜月薰：接下第 " + floor + " 層情報委託——" + npcInfoStages(floor).map((x) => x.label).join(" → "));
  S.bannerColor = null;
  S.banner = "接下夜月薰第 " + floor + " 層情報委託";
  S.bannerT = 3;
  save(true);
  npcInfoSync();
  return true;
}
function _npcInfoUnlock(floor, how) {
  ensureNpcInfoState();
  if (!S.player.npcInfoUnlockedFloors.includes(floor))
    S.player.npcInfoUnlockedFloors.push(floor);
  S.player.npcInfoIntel[floor] = true;
  S.player.npcInfoQuests[floor] = { state: "done", stage: npcInfoStages(floor).length, counts: S.player.npcInfoQuests[floor] && S.player.npcInfoQuests[floor].counts || { field: 0, elite: 0 } };
  S.bannerColor = "#ffd76a";
  S.banner = "\uD83D\uDDDE️ 第 " + floor + " 層領主情報解鎖！弱點/狂暴/精準掉率已公開（" + how + "）";
  S.bannerT = 4;
  logMsg("npc", npcInfoIntelText(floor));
  save(true);
}
function npcInfoSync() {
  if (!S.player || !S.player.npcInfoQuests)
    return false;
  ensureNpcInfoState();
  let changed = false;
  for (let f = 1;f <= 20; f++) {
    const q = S.player.npcInfoQuests[f];
    if (!q || q.state !== "active")
      continue;
    const stages = npcInfoStages(f);
    let guard = 0;
    while (q.stage < stages.length && guard++ < 5) {
      const st = stages[q.stage];
      const cur = st.type === "collect" ? S.player.bag[st.itemId] || 0 : q.counts && q.counts[st.type] || 0;
      if (cur >= st.need) {
        q.stage++;
        changed = true;
        logMsg("system", "夜月薰委託（第 " + f + " 層）階段完成：" + st.label + (q.stage < stages.length ? "，下一階段：" + stages[q.stage].label : ""));
      } else
        break;
    }
    if (q.stage >= stages.length) {
      _npcInfoUnlock(f, "委託完成");
      changed = true;
    }
  }
  if (changed)
    save(true);
  return changed;
}
function npcInfoOnKill(cfg, scene) {
  if (!cfg || cfg.floor == null)
    return;
  ensureNpcInfoState();
  const f = cfg.floor, q = S.player.npcInfoQuests[f];
  if (!q || q.state !== "active")
    return;
  const st = npcInfoStages(f)[q.stage];
  if (!st)
    return;
  q.counts = q.counts || { field: 0, elite: 0 };
  if (st.type === "field" && scene === "FIELD" && !cfg.isElite)
    q.counts.field = (q.counts.field || 0) + 1;
  if (st.type === "elite" && scene === "LABYRINTH" && cfg.isElite)
    q.counts.elite = (q.counts.elite || 0) + 1;
  npcInfoSync();
}
function npcInfoIntelText(tf) {
  const b = BOSS_CONFIG[tf];
  if (!b)
    return null;
  if (!npcInfoUnlocked(tf))
    return "【夜月薰情報】第 " + tf + " 層領主「" + b.name + "」弱點：？？？情報未解鎖／狂暴：？？？情報未解鎖／掉率：？？？情報未解鎖（找城鎮夜月薰接情報委託免費解鎖，或300 金幣購買）";
  const weak = { 1: "弱點：狂暴後改握雙手長槍，突刺後有硬直，繞背輸出。", 2: "弱點：內環重擊與外環震波交替，站位在內外環之間的安全帶。", 3: "弱點：全屏腐化花粉有安全區，先看地面提示再輸出；毒霧圈勿久站。", 4: "弱點：水柱噴發有地面預警圈，海浪推擠時貼近內環可減少位移；狂暴衝鋒後硬直。", 5: "弱點：落石與地震波皆為範圍預警，保留閃避給砸地；幽靈小怪須用戰技打全額。", 6: "弱點：雙頭炎冰魔像冰火吐息交替，冰後必火、火後必冰，依序預判站位。", 7: "弱點：雷歐咆哮會暈眩，聽到蓄力立刻拉開距離；爪擊後繞背輸出。", 8: "弱點：極冰女帝・尤米爾追蹤冰錐會鎖定，保留閃避無敵幀躲；結冰減速時勿貪刀。", 9: "弱點：雙子艾爾與諾亞須在 10 秒內先後擊殺，否則互復活（50% HP）；先壓低兩者血量再收尾。", 10: "弱點：雷牙櫻花劍氣風暴站內圈安全區；紅血極速拔刀前搖極短，貼身走位勿直線後退。" }[tf] || "弱點：觀察紅色預警範圍，狂暴後保留閃避。";
  return "【夜月薰情報】第 " + tf + " 層領主「" + b.name + "」（" + b.title + "）HP " + b.stats.maxHp + "，血量剩 25%（約 " + Math.round(b.stats.maxHp * 0.25) + "）進入狂暴（攻擊 x1.4、一般與狂暴技能同時可用）：" + b.enrage.bannerText + " 領主另會召喚本層野外怪各一隻助戰（召喚物無掉落）。" + weak + " " + bossDropText(tf); /* 3-7-13 */
}
function npcInfoPanelHeadHtml() {
  return `<div class="npcInfoPanelHead"><img class="npcInfoPanelPortrait dlgTalk365" data-side365="npc" src="./assets/npcs/npc_info_kaoru.png" alt="夜月薰" onerror="this.style.display='none'"><div><h2>夜月薰</h2><p>喲，先鋒者。情報可是要收費的喔——接委託免費，童叟無欺。</p></div>` + dlgHeroSideHtml365().replace('class="dlgSide365 dlgHero365"', 'class="dlgSide365 dlgHero365 dlgDim365"') + `</div>`; /* 3-6-5 NPC左搖動/男主右微暗 */
}
function buyNpcInfoIntel(floor) {
  const tf = +floor || S.player.floor;
  ensureNpcInfoState();
  if (npcInfoUnlocked(tf)) {
    showPanel(npcInfoPanelHeadHtml() + "<h2>夜月薰</h2><p>" + npcInfoIntelText(tf) + '</p><p>（已解鎖情報，免費重看）</p><button data-close="1">離開</button>');
    { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
    return true;
  }
  if (S.player.col < NPC_INFO_QUEST_CONFIG.price) {
    S.bannerColor = null;
    S.banner = "情報需 " + NPC_INFO_QUEST_CONFIG.price + " 金幣，金幣不足（或接委託免費解鎖）";
    S.bannerT = 2.5;
    logMsg("npc", "夜月薰：300 金幣，少一枚都不行喔。接委託倒是免費。");
    return false;
  }
  S.player.col -= NPC_INFO_QUEST_CONFIG.price;
  _npcInfoUnlock(tf, "300 金幣購買");
  showPanel(npcInfoPanelHeadHtml() + "<h2>夜月薰</h2><p>" + npcInfoIntelText(tf) + "</p><p>（已支付 300 金幣，持有 " + S.player.col + ' 金幣）</p><button data-close="1">離開</button>');
  { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
  return true;
}
function openNpcInfoIntel() {
  ensureNpcInfoState();
  npcInfoSync();
  const tf = S.player.floor;
  const q = S.player.npcInfoQuests[tf], prog = npcInfoStageProgress(tf), unlocked = npcInfoUnlocked(tf);
  let h = npcInfoPanelHeadHtml() + "<h2>夜月薰</h2><p>喲，先鋒者。本層（第 " + tf + " 層）領主情報：" + (unlocked ? "已解鎖。" : "？？？情報未解鎖——接委託免費解鎖，或300 金幣直接買。") + "（持有 " + S.player.col + " 金幣）</p>";
  if (unlocked)
    h += "<p>" + npcInfoIntelText(tf) + "</p>";
  else if (q && q.state === "active" && prog)
    h += "<p>委託進行中（階段 " + prog.stage + "/" + prog.total + "）：" + prog.label + "（" + prog.cur + "/" + prog.need + "）</p><p>全部階段：" + npcInfoStages(tf).map((x) => x.label).join(" → ") + "</p>";
  else
    h += "<p>委託（" + npcInfoStages(tf).length + "階段）：" + npcInfoStages(tf).map((x) => x.label).join(" → ") + '</p><button id="npcInfoAccept">\uD83D\uDCDC 接取情報委託（免費）</button>';
  if (!unlocked)
    h += '<button id="npcInfoBuy">購買情報（300 金幣）</button>';
  h += "<h3>各層情報狀態</h3>";
  for (let f = 1;f <= 20; f++)
    h += "<p>第 " + f + " 層「" + BOSS_CONFIG[f].name + "」：" + (npcInfoUnlocked(f) ? bossDropText(f) : "？？？情報未解鎖") + "</p>";
  h += '<button data-close="1">離開</button>';
  showPanel(h);
  const ab = document.getElementById("npcInfoAccept");
  if (ab)
    ab.onclick = () => {
      npcInfoAcceptQuest(tf);
      openNpcInfoIntel();
    };
  const bb = document.getElementById("npcInfoBuy");
  if (bb)
    bb.onclick = () => buyNpcInfoIntel(tf);
  { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
}
function rollBossDrops(floor, firstClear, rng) {
  const d = BOSS_DROPS[floor];
  if (!d)
    return [];
  const _rng = rng || Math.random;
  const out = [];
  const push = (itemId, count, chance, extra) => out.push(Object.assign({ itemId, count: count || 1, chance }, extra || {}));
  const rollChance = (e, count, extra) => { if (_rng() < e.chance) push(e.itemId, count, e.chance, extra); };
  if (firstClear && bossGuaranteeDowngrades(floor)) {
    push(downgradeGuaranteedItem(d.signature.itemId, floor), 1, 1, { guarantee: "signature-downgraded" });
    rollChance(d.signature, 1, { signatureChance: true });
  } else if (firstClear) push(d.signature.itemId, 1, 1, { guarantee: "signature" });
  else rollChance(d.signature, 1, { signatureChance: true });
  if (firstClear) push(d.rareMat.itemId, d.rareMat.count, 1, { guarantee: "rareMat" });
  else rollChance(d.rareMat, d.rareMat.count);
  const _extra = bossExtraGuaranteeCount(floor);
  // 額外保底三件順序：1=S裝、2=稀有度裝、3=最後一擊裝（最後一擊裝由 killMonster 依同一開放數發放）
  if (_extra >= 1) {
    if (firstClear) push(uniqueGuaranteedItem(downgradeGuaranteedItem(d.sGear.itemId, floor), floor, out.map((x) => x.itemId)), 1, 1, { guarantee: "extra1-sGear" });
    else rollChance({ itemId: downgradeGuaranteedItem(d.sGear.itemId, floor), chance: d.sGear.chance }, 1, { extra: "sGear-chance" });
  }
  if (_extra >= 2) {
    if (firstClear) push(uniqueGuaranteedItem(capGuaranteedRarityItem(rollEquipmentDrop(floor, "boss", _rng), floor), floor, out.map((x) => x.itemId)), 1, 1, { rarityRoll: true, guarantee: "extra2-rarity" });
    else if (_rng() < 0.35) push(rollEquipmentDrop(floor, "boss", _rng), 1, 0.35, { rarityRoll: true, extra: "rarity-chance" });
  }
  const merged = [];
  for (const e of out) {
    const ex = merged.find((x) => x.itemId === e.itemId);
    if (ex) {
      ex.count += e.count;
      if (e.rarityRoll)
        ex.rarityRoll = true;
    }
    else
      merged.push(Object.assign({}, e));
  }
  return merged;
}
function pickPotionId(forceId) {
  if (forceId)
    return POTION_TIERS_1023.includes(forceId) && (S.player.bag[forceId] || 0) > 0 ? forceId : null;
  const owned = POTION_TIERS_1023.filter((id) => (S.player.bag[id] || 0) > 0);
  if (!owned.length)
    return null;
  if (S.partner && S.partner.down)
    return owned[0];
  const missing = Math.max(0, maxHp() - S.player.hp);
  return owned.find((id) => ITEM_CONFIG[id].heal >= missing) || owned[owned.length - 1];
}
function usePotion(forceId) {
  if (S.player.dead || S.paused || S.player.potionCd > 0)
    return false;
  const pid = pickPotionId(forceId);
  if (!pid)
    return false;
  if (S.partner && S.partner.down) {
    addItem(pid, -1);
    S.player.potionCd = 8;
    S.partner.down = false;
    S.partner.hp = Math.ceil(partnerMaxHp() * 0.5);
    healFloater1043(S.partner, S.partner.hp, "復活 +"); /* 10-4-3 */
    S.player._partnerHp = S.partner.hp;
    S.player._partnerDown = false;
    S.bannerColor = "#7be495";
    achEvent("rescue", { id: pid });
    S.banner = CHARACTER_ROSTER[S.partner.id].name + " 以" + ITEM_CONFIG[pid].name + "復活（50% HP）";
    S.bannerT = 3;
    save(true);
    return true;
  }
  if (S.player.hp >= maxHp())
    return false;
  const heal = ITEM_CONFIG[pid].heal || 200, before = S.player.hp;
  addItem(pid, -1);
  S.player.hp = Math.min(maxHp(), S.player.hp + heal);
  S.player.potionCd = 8;
  achEvent("potion", { id: pid });
  save(true);
  healFloater1043(S.player, Math.ceil(S.player.hp - before), ITEM_CONFIG[pid].name + " +"); /* 10-4-3：藥水回血翠綠 +HP */
  return true;
}
function useCrystal() {
  if (S.player.dead || S.paused)
    return false;
  if (S._mimic376 && S._mimic376.locked) { /* 3-7-6 假寶箱封閉房禁傳送 */
    S.bannerColor = "#ff5c5c"; S.banner = "⚠️ 結界啟動，傳送水晶暫時無法使用。全滅房內刺客後解除封鎖。"; S.bannerT = 2.5; return false;
  }
  if (S.player.scene === "BOSS") {
    S.bannerColor = null;
    S.banner = "Boss 房內禁用傳送水晶！";
    S.bannerT = 2;
    return false;
  }
  if (!S.player.bag.CRYSTAL_TELEPORT)
    return false;
  addItem("CRYSTAL_TELEPORT", -1);
  enterScene("TOWN");
  return true;
}
function damagePlayer(dmg, src) {
  if (S.godMode || S._revivePrompt)
    return;
  if (S.player.iframes > 0 || S.player.dead || S.player.scene === "TOWN")
    return;
  noteBattleAggro();
  let real = Math.max(1, Math.round(dmg - playerDef()));
  if (S.player.scene === "BOSS" && S.player.floor <= BALANCE_1026.earlySoloBoss.maxFloor && !S.player.partnerId)
    real = Math.max(1, Math.round(real * BALANCE_1026.earlySoloBoss.damageMult));
  if (S.player.buffShieldT > 0)
    real = Math.max(1, Math.round(real * 0.5));
  if (S.player.leaderId === "NOVICE" && S.player.hp < maxHp() * 0.3)
    real = Math.max(1, Math.round(real * 0.8));
  S.player.hp = Math.max(0, S.player.hp - real);
  if (S.player.scene === "BOSS") achBossHit(real);
  S.player.iframes = Math.max(S.player.iframes || 0, 0.35);
  if (S.player.hp > 0)
    save(true);
  S.shake = 0.25;
  hurtFloater1043(S.player, real); /* 10-4-3：玩家被怪物命中鮮紅 -HP 跳字（野外/迷宮/領主一致，城鎮無怪不觸發） */
  if (S.player.hp <= 0)
    onPlayerDeath();
}
function onPlayerDeath() {
  if (S.godMode) {
    S.player.hp = maxHp();
    S.player.dead = false;
    return;
  }
  if (S.player.dead || S._revivePrompt)
    return;
  if (!S._battleActive) beginBattle(S.player.scene === "BOSS" ? "boss" : "field");
  if ((S.player.bag.REVIVE_CRYSTAL || 0) > 0 && (S.player.miracleBattleUsed || 0) < BALANCE_1026.miracle.perBattle) {
    addItem("REVIVE_CRYSTAL", -1);
    S.player.miracleBattleUsed = (S.player.miracleBattleUsed || 0) + 1;
    achEvent("miracle", {});
    S.player.hp = Math.ceil(maxHp() * BALANCE_1026.miracle.hpRatio);
    S.player.iframes = Math.max(S.player.iframes || 0, 2);
    S.player.poison = 0;
    S.bannerColor = null;
    S.banner = "奇蹟復活水晶發動！以 20% HP 復活（本場 " + S.player.miracleBattleUsed + "/1，剩 " + (S.player.bag.REVIVE_CRYSTAL || 0) + " 顆）";
    S.bannerT = 3.5;
    logMsg("system", "奇蹟復活水晶發動（20% HP，單場上限1次），免於死亡");
    floater(S.player, "REVIVE!", "#ffd76a");
    save(true);
    return;
  }
  if ((S.player.bag.REVIVE_CRYSTAL || 0) > 0 && (S.player.miracleBattleUsed || 0) >= BALANCE_1026.miracle.perBattle)
    logMsg("system", "奇蹟復活水晶本場已觸發 1 次，上限已達，不再消耗");
  if (S.player.scene === "BOSS" && S._bossBattle1065) S._bossBattle1065.dead++; /* 10-6-5 Dead 統計（奇蹟復活不計） */
  const rule = CONFIG.FLOOR_RULES[S.player.floor];
  if (rule === "PERMADEATH" && S.player.leaderId !== "NOVICE" && (S.player.bag.REVIVE_CRYSTAL_NORMAL || 0) > 0) {
    S._revivePrompt = true;
    S.player.hp = 0;
    S.player.iframes = 999;
    S.paused = true;
    showPanel('<h2 class="warn">\uD83D\uDC80 ' + leader().name + " HP 歸零！</h2><p>永久陣亡樓層：使用「一般復活水晶」（持有 x" + S.player.bag.REVIVE_CRYSTAL_NORMAL + '）可原地滿血復活；放棄則正式永久陣亡。</p><button id="reviveUse">使用一般復活水晶（滿血復活）</button><button id="reviveGiveUp">放棄（永久陣亡）</button>');
    document.getElementById("reviveUse").onclick = () => {
      addItem("REVIVE_CRYSTAL_NORMAL", -1);
      S._revivePrompt = false;
      S.player.dead = false;
      S.player.hp = maxHp();
      S.player.iframes = 2;
      S.player.poison = 0;
      S.paused = false;
      document.getElementById("overlay").style.display = "none";
      S.bannerColor = "#7be495";
      S.banner = "一般復活水晶發動！" + leader().name + " 滿血復活（剩 " + (S.player.bag.REVIVE_CRYSTAL_NORMAL || 0) + " 顆）";
      S.bannerT = 3.5;
      logMsg("system", "一般復活水晶發動，滿血復活");
      floater(S.player, "REVIVE!", "#ffd76a");
      save(true);
    };
    document.getElementById("reviveGiveUp").onclick = () => {
      S._revivePrompt = false;
      document.getElementById("overlay").style.display = "none";
      finalizeDeath();
    };
    return;
  }
  finalizeDeath();
}
function finalizeDeath() {
  if (S._mimic376) resetMimic376("death"); /* 3-7-6 團滅重置回房外安全點(回城),未領取保留 */
  const rule = CONFIG.FLOOR_RULES[S.player.floor];
  endBattle();
  S.player.floorDeaths = S.player.floorDeaths || {};
  S.player.floorDeaths[S.player.floor] = (S.player.floorDeaths[S.player.floor] || 0) + 1;
  S.player.dead = true;
  window._allowStale = true;
  let deadCharName = null;
  if (rule === "PERMADEATH" && S.player.leaderId !== "NOVICE") {
    deadCharName = leader().name;
    S.player.deadChars = S.player.deadChars || [];
    if (!S.player.deadChars.includes(S.player.leaderId))
      S.player.deadChars.push(S.player.leaderId);
    if (S.player.partnerId === S.player.leaderId)
      S.player.partnerId = null;
    S.player.leaderId = "NOVICE";
    if (S.player.partnerId === "NOVICE")
      S.player.partnerId = null;
    if (S.partner && S.partner.id !== S.player.partnerId)
      S.partner = null;
  }
  save(true);
  let lostName = "（無裝備可掉）";
  S.player.lost = null;
  if (rule === "DROP_EQUIP") {
    const droppable = ["WEAPON", "ARMOR", "ACCESSORY"].filter((s) => S.player.equip[s] && !ITEM_CONFIG[S.player.equip[s]].undroppable);
    if (droppable.length) {
      const slot = droppable[Math.floor(Math.random() * droppable.length)];
      const id = S.player.equip[slot];
      S.player.equip[slot] = null;
      S.player.lost = { itemId: id, floor: S.player.floor, scene: S.player.scene === "BOSS" ? "FIELD" : S.player.scene, x: clamp(S.player.x, 2, S.map.w - 2), y: clamp(S.player.y, 2, S.map.h - 2) };
      lostName = ITEM_CONFIG[id].name;
    }
    if (!S.player.equip.WEAPON)
      S.player.equip.WEAPON = "WPN_TRAINING_SWORD";
  }
  syncCharState();
  save(true);
  try {
    if (localStorage.getItem("bbh_manual_save_v1"))
      save(true, true);
  } catch (e) {}
  window._allowStale = false;
  const _deathSeq = S._panelSeq || 0;
  const _showDeath = () => {
    if (!S.player.dead)
      return;
    const _ov = document.getElementById("overlay");
    if ((S._panelSeq || 0) !== _deathSeq && _ov && _ov.style.display !== "none") {
      setTimeout(_showDeath, 400);
      return;
    }
    S._deathPanelShown = true;
    if (rule === "SAFE") {
      showPanel("<h2>【第 " + S.player.floor + ' 層新手保護生效】</h2><p>零損失返回城鎮，滿血回城。</p><button id="ok">返回城鎮</button>');
      document.getElementById("ok").onclick = () => {
        closePanel();
        respawnTown();
      };
    } else if (rule === "DROP_EQUIP") {
      showPanel('<h2 class="gold">【第 ' + S.player.floor + " 層懲罰】裝備遺失</h2><p>遺失了：" + lostName + (S.player.lost ? "（死亡地點有遺失光點，可重返撿回一次）" : "") + "</p>" + (S.player.equip.WEAPON === "WPN_TRAINING_SWORD" ? "<p>回城已配發訓練用鐵劍，不會卡關。</p>" : "") + '<button id="ok">返回城鎮</button>');
      document.getElementById("ok").onclick = () => {
        closePanel();
        respawnTown();
      };
    } else {
      showPanel('<h2 class="warn">YOU ARE DEAD</h2><p>' + (deadCharName ? deadCharName + " 在第 " + S.player.floor + " 層永久陣亡，已列入陣亡名單。主控切回新手隊長。" : "新手隊長主角光環：重傷回城，不永久陣亡。") + '</p><button id="ok">返回城鎮</button>');
      document.getElementById("ok").onclick = () => {
        closePanel();
        respawnTown();
      };
    }
  };
  setTimeout(_showDeath, 900);
}
function respawnTown() {
  endBattle();
  if (S.player.floor <= 2 && S.player.floorDeaths && S.player.floorDeaths[S.player.floor] >= 2 && !S.player._earlySupportGranted) {
    S.player._earlySupportGranted = true;
    addItem("POTION_HP_SMALL", 5);
    logMsg("system", "緋紅誓約支援：F1–F2 單人連續倒地，補給初級回復藥水 x5；領主傷害支援持續生效");
  }
  S._deathPanelShown = false;
  if (!S.player.equip.WEAPON)
    S.player.equip.WEAPON = "WPN_TRAINING_SWORD";
  S.player.dead = false;
  S.paused = false;
  document.getElementById("overlay").style.display = "none";
  S.player.hp = maxHp();
  S.player.poison = 0;
  S.player.hot = 0;
  enterScene("TOWN");
}
function spawnRabbit(x, y) {
  const _ex = S.monsters.find((m) => m.cfg.id === "RAGOUT_RABBIT" && m.hp > 0);
  if (_ex)
    return _ex;
  x = clamp(x, 2, S.map.w - 2);
  y = clamp(y, 2, S.map.h - 2);
  if (S.map.walls && S.map.walls[Math.floor(y)] && S.map.walls[Math.floor(y)][Math.floor(x)] === 1) {
    let best = null, bd = 1e9;
    for (let yy = 0;yy < S.map.h; yy++)
      for (let xx = 0;xx < S.map.w; xx++)
        if (S.map.walls[yy][xx] === 0) {
          const d = (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2;
          if (d < bd) {
            bd = d;
            best = { x: xx + 0.5, y: yy + 0.5 };
          }
        }
    if (best) {
      x = best.x;
      y = best.y;
    }
  }
  const r = makeMonster(RABBIT_CFG, x, y);
  r.isRabbit = true;
  r.fleeT = 8;
  S.monsters.push(r);
  S.bannerColor = null;
  S.banner = "✨ 稀有奇遇怪「霜火兔」出現！8秒內用戰技追上牠";
  S.bannerT = 3;
  return r;
}

/* ===== 3-7-13 首領召喚 + 打王後雙傳送門 ===== */
function bossFieldKinds3713(floor) { /* 該層野外怪種類:zone FIELD 或 BOTH(3-7-12 多怪改 BOTH,野外刷得到即計) */
  return Object.values(MONSTER_CONFIG).filter((c) => c.floor === floor && (c.zone === "FIELD" || c.zone === "BOTH"));
}
function bossSummon3713(m) { /* 召喚該層野外怪各一隻;場上已有同種召喚物存活不重召,只補齊缺種(上限=種類數,防無限刷) */
  const floor = (m.cfg && m.cfg.floor) || S.player.floor;
  const kinds = bossFieldKinds3713(floor);
  const alive = S.monsters.filter((x) => x.hp > 0 && x._bossSummon3713);
  const spawned = [];
  kinds.forEach((base, i) => {
    if (alive.some((x) => x.cfg.id === base.id)) return; /* 已有同種存活:不重召 */
    const cfg = JSON.parse(JSON.stringify(base));
    cfg.stats.maxHp = Math.max(1, Math.round(base.stats.maxHp * 0.6)); /* 召喚物 HP 60% */
    cfg.stats.exp = Math.max(1, Math.ceil(base.stats.exp * 0.1)); /* 經驗 10% 防刷 */
    cfg.stats.colMin = 0; cfg.stats.colMax = 0; /* 無金幣 */
    cfg.lootTable = []; /* 無掉落 */
    const a = (i / Math.max(1, kinds.length)) * Math.PI * 2 + 0.6;
    const sx = clamp(m.x + Math.cos(a) * 2.6, 1.5, S.map.w - 1.5), sy = clamp(m.y + Math.sin(a) * 2.6, 1.5, S.map.h - 1.5);
    const add = makeMonster(cfg, sx, sy);
    add._bossSummon3713 = true;
    add.home = { x: sx, y: sy };
    S.monsters.push(add);
    spawned.push(base.id);
    floater(add, "召喚：" + base.name, "#c9a8ff");
  });
  if (spawned.length) logMsg("monster", m.cfg.name + " 召喚本層野外怪助戰：" + spawned.map((id) => MONSTER_CONFIG[id].name).join("、"));
  return spawned;
}
function spawnBossPortals3713(floor) { /* 打完王留在原地:下一層門(左)+本層城鎮門(右);F20 無下一層只開城鎮門(中央) */
  S.map.props = (S.map.props || []).filter((q) => q.kind !== "bossNext3713" && q.kind !== "bossTown3713");
  if (floor < CONFIG.PLAYABLE_FLOOR)
    S.map.props.push({ x: 6, y: 12, label: "第 " + (floor + 1) + " 層傳送門（E）", kind: "bossNext3713", color: "#ffd76a" });
  S.map.props.push(floor < CONFIG.PLAYABLE_FLOOR
    ? { x: 12, y: 6, label: "第 " + floor + " 層城鎮傳送門（E）", kind: "bossTown3713", color: "#7be495" }
    : { x: 9, y: 9, label: "第 " + floor + " 層城鎮傳送門（E）", kind: "bossTown3713", color: "#7be495" });
  return S.map.props.filter((q) => q.kind === "bossNext3713" || q.kind === "bossTown3713");
}
function killMonster(m) {
  S.player.kills++;
  if (m.isAssassin220) setTimeout(checkChestRoom220, 0); /* 2-20 寶箱房打完出出口 */
  blackcatOnKill376(m); /* 3-7-6 野外清剿/封閉房分波 */
  achEvent("kill", { cfg: m.cfg, isBoss: m.isBoss });
  const cfg = m.cfg;
  if (!m._bossSummon3713) questOnKill(cfg.id); /* 3-7-13 召喚物不計主線/收集進度防刷 */
  if (!m.isBoss && !m.isRabbit && !m._bossSummon3713)
    medalOnEliteKill(cfg, S.player.scene);
  if (!m.isBoss && !m.isRabbit && !m._bossSummon3713)
    npcInfoOnKill(cfg, S.player.scene);
  if (m.isBoss) {
    const _floorCfg = BOSS_CONFIG[S.player.floor] || cfg;
    if (cfg.twinGroup) {
      const _other = S.monsters.find((x) => x !== m && x.isBoss && x.cfg.twinGroup === cfg.twinGroup);
      if (_other && _other.hp > 0) {
        _other._twinReviveT = 10;
        _other._fallenTwin = m;
        S.bannerColor = "#ff5c5c";
        S.banner = "【雙子領主】" + cfg.name + " 倒下！10 秒內擊殺 " + _other.cfg.name + "，否則雙子互復活！";
        S.bannerT = 4;
        logMsg("monster", "雙子領主：10 秒內擊殺另一位，否則互復活");
        return;
      }
      if (_other)
        _other._twinReviveT = 0;
    }
    S.player.bossCleared = S.player.bossCleared || {};
    const firstClear = !S.player.bossCleared[S.player.floor];
    S.player.bossCleared[S.player.floor] = true;
    { /* 3-6-12 主線順序鎖:僅當前主線已接且正處討伐步驟才計完成;未接/未到步驟秒王不跳進度 */
      ensureQuestState();
      const _q3612 = currentQuest(), _st3612 = _q3612 && S.player.mainQuests[_q3612.floor];
      const _s3612 = _q3612 && _st3612 && _st3612.state === "active" ? currentStep(_q3612) : null;
      const _oi3612 = _s3612 ? (_s3612.objectives || []).findIndex((o) => o.type === "boss" && o.floor === S.player.floor) : -1;
      if (_q3612 && _q3612.floor === S.player.floor && _oi3612 >= 0) {
        _st3612.counts[_st3612.step + ":" + _oi3612] = 1;
        syncQuestProgress(_q3612, true);
      } else if (_q3612 && _q3612.floor === S.player.floor && _st3612 && _st3612.state !== "done" && _st3612.state !== "ready") {
        logMsg("system", "【主線討伐已記錄】第 " + S.player.floor + " 層領主已討伐；主線前置步驟仍須依序完成，推進到討伐步驟時自動計入，不必再打一次。"); /* 3-7-13 修打兩次王 */
        S._bossSkipBlocked3612 = { floor: S.player.floor, state: _st3612.state, step: _st3612.step };
      }
    }
    /* 3-6-9 相簿關卡照已移除目錄,Boss首通不再解鎖相簿(舊存檔stage過濾相容) */
    achEvent("bossClear", { floor: S.player.floor, firstClear: firstClear });
    ensureQuestState();
    updateQuestMarkers();
    const _bonus = _floorCfg.lastAttackBonus;
    const _bossCol= scaledCol(_floorCfg.stats.colReward * (firstClear ? 1 : 0.25), S.player.floor, "boss");
    const _bonusCol= firstClear ? scaledCol(_bonus.bonusCol, S.player.floor, "boss") : 0;
    S.player.col += _bossCol+ _bonusCol;
    const _extraGuarantees = bossExtraGuaranteeCount(S.player.floor);
    const _drops = rollBossDrops(S.player.floor, firstClear);
    const _bonusItemId = bossLastAttackItemFor(S.player.floor, _drops.map((_d) => _d.itemId));
    let _bonusItemGranted = false;
    if (firstClear && _extraGuarantees >= 3) { addItem(_bonusItemId, 1); _bonusItemGranted = true; }
    for (const _d of _drops) {
      addItem(_d.itemId, _d.count);
      logMsg("drop", "領主掉落：" + ITEM_CONFIG[_d.itemId].name + " x" + _d.count + (firstClear ? "（首通保底）" : "（掉率" + Math.round(_d.chance * 100) + "%）"));
    }
    if (_drops.length)
      floater(S.player, "掉落：" + _drops.map((_d) => ITEM_CONFIG[_d.itemId].name).join("、"), "#ffd76a");
    gainExp(_floorCfg.stats.exp + (_floorCfg.twin ? _floorCfg.twin.stats.exp : 0));
    if (_bossCol+ _bonusCol> 0) logMsg("drop", "金幣 +" + (_bossCol+ _bonusCol)); /* 10-6-4 擊殺首領掉落金幣行（實際入帳總額） */
    if (S.player.floor < CONFIG.PLAYABLE_FLOOR)
      S.player.unlocked = Math.max(S.player.unlocked, S.player.floor + 1);
    if (S.player.floor === 5 && firstClear && !S.player.dualBlades) {
      S.player.dualBlades = true;
      setTimeout(() => {
        S.bannerColor = null;
        S.banner = "【通關獎勵】波琳「黑刀流奧義」解鎖：T 奧義段數 8 → 12 段！";
        S.bannerT = 5;
        logMsg("system", "黑刀流奧義解鎖：波琳奧義 12 段");
        save(true);
      }, 2800);
    }
    if (S.player.floor === 9 && firstClear) {
      grantQuestRewardItem("WPN_HOLY_RAPIER", "F9 領主擊殺");
      setTimeout(() => {
        S.bannerColor = null;
        S.banner = "【通關獎勵】聖潔細劍入手！強化上限提升至 +15（其他武器 +10）";
        S.bannerT = 5;
        logMsg("system", "聖潔細劍入手，強化上限 +15");
        save(true);
      }, 2800);
    }
    if (S.player.floor === 10 && firstClear) {
      S.sakuraRainT = 8;
      setTimeout(() => {
        S.bannerColor = null;
        S.banner = "黑咲玲奈再度現身：「上層試煉，開始了。」第 11 層已解鎖！";
        S.bannerT = 6;
        logMsg("system", "黑咲玲奈宣告上層試煉開始，第 11 層解鎖");
        save(true);
      }, 2800);
    }
    if (S.player.floor === 17 && firstClear)
      setTimeout(() => unlockChar("PARTNER_GUIDE", "F17試煉後星璃加入"), 2600);
    if (S.player.floor === 20 && firstClear) {
      S.player.cleared = true;
      S.sakuraRainT = 12;
      setTimeout(() => {
        S.bannerColor = null;
        S.banner = "\uD83C\uDF38\uD83C\uDF86 黑咲玲奈宣告契約履行完畢！回城結算最終主線";
        S.bannerT = 7;
        logMsg("system", "擊敗黑咲玲奈・黑塔化身，黑塔解放");
        save(true);
      }, 2800);
    }
    const _unlockMap = { 1: "PARTNER_BLACK_BLADE", 6: "PARTNER_MERCHANT_AXE", 7: "PARTNER_KATANA", 8: "PARTNER_TAMER" };
    if (S.player.floor === 2 && S.player.rapierMet && firstClear)
      setTimeout(() => unlockChar("PARTNER_RAPIER", "第2層迷宮救援＋討伐領主"), 2600);
    if (_unlockMap[S.player.floor] && firstClear)
      setTimeout(() => unlockChar(_unlockMap[S.player.floor], "擊敗" + cfg.name + "後並肩作戰"), 2600);
    if (S.player.floor === 3 && firstClear) {
      S.player.teamUnlocked = true;
      setTimeout(() => {
        S.bannerColor = "#7be495";
        S.banner = "\uD83D\uDC65 記憶守護者事件完成：組隊/換位正式開放！回城按P或編隊鈕編入搭檔（艾比 PARTNER_RAPIER／艾莉兒 PARTNER_SMITH）";
        S.bannerT = 6;
        logMsg("system", "F3 記憶守護者後組隊/換位開放");
        save(true);
      }, 2800);
    }
    if (S.player.floor === 1 && firstClear)
      logMsg("system", "波琳「先鋒者宣言」：沒錯，我就是先鋒者。仇恨就衝著我來——你們，活下去！");
    S.bannerColor = null;
    S.banner = (S.player.floor === 1 && firstClear ? "【先鋒者宣言】波琳把仇恨全攬到自己身上！擊敗 " + cfg.name + "，傳送門已開啟" : S.player.floor >= CONFIG.PLAYABLE_FLOOR ? "\uD83C\uDF38\uD83C\uDF86 黑塔解放！擊敗 " + cfg.name + "，世界恢復和平！城鎮傳送門已開啟" : "擊敗 " + cfg.name + "！" + (firstClear ? "已解鎖第 " + (S.player.floor + 1) + " 層，下一層／本層城鎮傳送門已開啟，留在原地自行選擇" + (S.player.floor === 2 ? "；城鎮夜月薰已解鎖" : "") : "重刷獎勵已入帳，下一層／本層城鎮傳送門已開啟")) /* 3-7-13 雙門自選 */ + (firstClear ? " 首殺獎勵：" + (_bonusItemGranted ? ITEM_CONFIG[_bonusItemId].name + "＋" : "額外三件未開放最後一擊裝（" + _extraGuarantees + "/3），") + _bonusCol+ "金幣已入包" : "");
    S.bannerT = 5;
    endBattle();
    { /* 3-7-13:留在原地開雙門(重打王同樣開門);殘存召喚物消散,不擋玩家選門;解鎖角色/橫幅/存檔流程不變 */
      for (const _add3713 of S.monsters) if (_add3713._bossSummon3713 && _add3713.hp > 0) { _add3713.hp = 0; floater(_add3713, "召喚物消散", "#c9a8ff"); }
      spawnBossPortals3713(S.player.floor);
      logMsg("system", S.player.floor < CONFIG.PLAYABLE_FLOOR ? "傳送門已開啟：左邊前往第 " + (S.player.floor + 1) + " 層、右邊返回本層城鎮，靠近按 E 自行選擇。" : "城鎮傳送門已開啟：靠近按 E 返回城鎮結算。");
    }
    save(true);
    /* 10-6-4：結算完成後跳恭喜視窗（半身圖），3-7-13 確認後留在原地選傳送門；
       原 2.5 秒自動回城改由視窗確認承接（F20 回城結算）；玩家已死則照舊回城流程不跳窗。 */
    const _clearFloor1064 = S.player.floor, _clearBoss1064 = cfg.name;
    const _bb1065 = S._bossBattle1065 || { start: performance.now(), maxHit: 0, dead: 0, lastAttacker: null, mvp: null };
    const _battleSec1065 = Math.max(0, Math.round((performance.now() - _bb1065.start) / 1000));
    const _rank1065 = _battleSec1065 <= 180 && _bb1065.dead === 0 ? "S" : _battleSec1065 <= 360 ? "A" : _battleSec1065 <= 600 ? "B" : "C"; /* 本作評級口徑（用時+死亡），非數值改動 */
    const _stats1065 = { battleSec: _battleSec1065, maxDamage: _bb1065.maxHit || 0, member: S.player.partnerId && S.player.partnerId !== S.player.leaderId ? 2 : 1, dead: _bb1065.dead || 0, mvp: _bb1065.mvp || _bb1065.lastAttacker || (S.player.playerName || "無名先鋒者"), lastAttack: _bb1065.lastAttacker || (S.player.playerName || "無名先鋒者"), rank: _rank1065 };
    setTimeout(() => {
      if (S.player.dead) return;
      if (typeof showBossClear1064 === "function") showBossClear1064({ floor: _clearFloor1064, bossName: _clearBoss1064, firstClear: firstClear, stats1065: _stats1065 });
      else if (S.player.scene === "BOSS") enterScene("TOWN");
    }, 900);
    return;
  }
  const col = m._bossSummon3713 ? 0 : scaledCol(cfg.stats.colMin + Math.random() * (cfg.stats.colMax - cfg.stats.colMin), S.player.floor, "monster"); /* 3-7-13 召喚物無金幣/掉落防刷 */
  S.player.col += col;
  gainExp(cfg.stats.exp); /* 召喚物 exp 已於召喚時壓至 10% */
  floater(m, "EXP+" + cfg.stats.exp + (col > 0 ? " 金幣+" + col : ""), "#ffd76a");
  for (const l of m._bossSummon3713 ? [] : LOOT_TABLES[cfg.id] || cfg.lootTable || [])
    if (Math.random() < l.chance) {
      const n = l.min + Math.floor(Math.random() * (l.max - l.min + 1));
      if (S.groundDrops.length < 60)
        S.groundDrops.push({ itemId: l.itemId, n, x: m.x + (Math.random() - 0.5), y: m.y + (Math.random() - 0.5), scene: S.player.scene, floor: S.player.floor });
      else
        addItem(l.itemId, n);
      if (rarityOf(l.itemId) === "gold")
        save(true);
    }
  if (!m.isBoss && cfg.id !== "RAGOUT_RABBIT" && !m._bossSummon3713) /* 3-7-13 */
    for (const l of forgeMatDropsForFloor(S.player.floor))
      if (Math.random() < l.chance) {
        const n = l.min + Math.floor(Math.random() * (l.max - l.min + 1));
        if (S.groundDrops.length < 60)
          S.groundDrops.push({ itemId: l.itemId, n, x: m.x + (Math.random() - 0.5), y: m.y + (Math.random() - 0.5), scene: S.player.scene, floor: S.player.floor });
        else
          addItem(l.itemId, n);
      }
  if (cfg.id !== "RAGOUT_RABBIT" && !m._bossSummon3713 && (S.player.scene === "FIELD" || S.player.scene === "LABYRINTH") && Math.random() < equipmentDropChance(cfg, S.player.scene)) {
    const _gid = rollEquipmentDrop(S.player.floor, S.player.scene === "LABYRINTH" ? "dungeon" : "field");
    if (S.groundDrops.length < 60)
      S.groundDrops.push({ itemId: _gid, n: 1, x: m.x + (Math.random() - 0.5), y: m.y + (Math.random() - 0.5), scene: S.player.scene, floor: S.player.floor });
    else
      addItem(_gid, 1);
    logMsg("drop", "裝備掉落：" + ITEM_CONFIG[_gid].name + "（" + RARITY_TIERS[rarityOfItem(_gid)].name + "）");
  }
  if (cfg.id !== "RAGOUT_RABBIT" && !m._bossSummon3713 && (S.player.scene === "FIELD" || S.player.scene === "LABYRINTH") && !S.monsters.some((x) => x.cfg.id === "RAGOUT_RABBIT" && x.hp > 0) && Math.random() < 0.005)
    spawnRabbit(m.x + 2, m.y);
  if (col > 0) logMsg("drop", "金幣 +" + col); /* 10-6-4 擊殺怪物掉落金幣行（實際入帳數，經驗/掉落訊息下方） */
  save();
}
function hitMonster(m, dmg, isSonic, kb, noCrit, finalHit) {
  if (m.hp <= 0)
    return;
  if (m.isBoss && !noCrit)
    S.player._lastBossHit = S.time;
  let real = m.isRabbit ? isSonic ? 999 : 1 : dmg, critHit = false;
  if (S.player._partnerSamuraiFirstStrike && !noCrit && !m.isRabbit) {
    S.player._partnerSamuraiFirstStrike = false;
    critHit = true;
    real = Math.round(real * 2.5);
    floater(m, "【極速居合】必暴2.5倍!", "#ffd76a");
  } else if (!noCrit && !m.isRabbit && Math.random() < critRate()) {
    critHit = true;
    real = Math.round(real * (S.player.equip.WEAPON === "WPN_KNIGHT_RAPIER" ? 1.75 : 1.5)); /* 10-4-3：暴擊併入亮金大字跳字，不另堆一筆 */
  }
  if (m.cfg.passive && m.cfg.passive.ghostReduction && !isSonic)
    real = Math.max(1, Math.round(real * (1 - m.cfg.passive.ghostReduction)));
  if (m.cfg.passive && m.cfg.passive.frontBlockReduction && !isSonic && angDiff(Math.atan2(S.player.y - m.y, S.player.x - m.x), m.face) < Math.PI / 4)
    real = Math.round(dmg * (1 - m.cfg.passive.frontBlockReduction));
  m.hp -= real;
  if (m.isBoss && S._bossBattle1065) { /* 10-6-5：Max Damage/Last Attack/MVP（MVP=打出最大單擊者） */
    const _atkName1065 = S.player.leaderId === "NOVICE" || !CHARACTER_ROSTER[S.player.leaderId] ? (S.player.playerName || "無名先鋒者") : CHARACTER_ROSTER[S.player.leaderId].name;
    S._bossBattle1065.lastAttacker = _atkName1065;
    if (real > S._bossBattle1065.maxHit) { S._bossBattle1065.maxHit = real; S._bossBattle1065.mvp = _atkName1065; }
  }
  achEvent("damage", { dmg: real });
  m.flash = 0.1;
  SoundSynth.playHit(critHit);
  if (finalHit || critHit || isSonic) {
    const _vc2 = S.player._vfxCfg;
    S.hitstopT = Math.max(S.hitstopT, isSonic && _vc2 ? _vc2.hitstopSec : 0.04);
    S.shake = Math.max(S.shake, isSonic && _vc2 ? Math.min(0.3, _vc2.shakeIntensity / 50) : 0.12);
  }
  outFloater1043(m, real, critHit, isSonic); /* 10-4-3：普攻亮白/技能金黃/暴擊亮金大字描邊 */
  if (!m.isBoss) {
    const a = Math.atan2(m.y - S.player.y, m.x - S.player.x);
    const k = kb == null ? Math.max(0.08, weaponType().knockback) : kb;
    moveEntity(m, Math.cos(a) * k, Math.sin(a) * k);
  }
  if (m.hp <= 0)
    killMonster(m);
  else if (m.isBoss && !m.enraged && m.hp <= m.cfg.stats.maxHp * 0.25) {
    m.enraged = true;
    S.bannerColor = null;
    S.banner = m.cfg.enrage.bannerText;
    S.bannerT = 3.5;
    S.shake = 0.5;
  }
}
function telegraphHit(m, sk) {
  const d = dist(m, S.player), a = Math.atan2(S.player.y - m.y, S.player.x - m.x);
  if (sk.telegraphType === "CIRCLE")
    return d <= sk.telegraphRadius;
  if (sk.telegraphType === "CONE")
    return d <= sk.telegraphRadius && angDiff(a, m.face) <= sk.telegraphAngle * Math.PI / 360;
  if (sk.telegraphType === "LINE") {
    const along = Math.cos(a - m.face) * d, perp = Math.abs(Math.sin(a - m.face) * d);
    return along > 0 && along <= sk.telegraphLength && perp <= sk.telegraphWidth / 2 + 0.000000001;
  }
  if (sk.telegraphType === "RING")
    return d > sk.innerSafeRadius && d <= sk.outerDangerRadius;
  if (sk.telegraphType === "FULL")
    return !(m.safeZone && dist(S.player, m.safeZone) <= sk.safeZoneRadius);
  return false;
}
function updateMonster(m, dt) {
  if (m.hp <= 0)
    return;
  m.flash = Math.max(0, m.flash - dt);
  m.cd -= dt;
  if (m._twinReviveT > 0) {
    m._twinReviveT -= dt;
    if (m._twinReviveT <= 0 && m._fallenTwin && m._fallenTwin.hp <= 0) {
      const _f = m._fallenTwin;
      _f.hp = Math.round(_f.cfg.stats.maxHp * 0.5);
      _f.enraged = false;
      _f.windup = null;
      _f.charge = null;
      _f.stunT = 0;
      m._fallenTwin = null;
      S.bannerColor = "#ff5c5c";
      S.banner = "【雙子領主】" + _f.cfg.name + " 被雙子羈絆復活（50% HP）！";
      S.bannerT = 4;
      logMsg("monster", _f.cfg.name + " 互復活（50% HP）");
    }
  }
  if (m.burnT > 0) {
    m.burnT -= dt;
    const _bd1043 = Math.max(1, Math.round(m.cfg.stats.maxHp * 0.02)) * dt * 3;
    m.hp -= _bd1043;
    m._burnAcc1043 = (m._burnAcc1043 || 0) + _bd1043; /* 10-4-3：灼燒每1秒聚合一筆金黃輸出跳字 */
    m._burnAccT1043 = (m._burnAccT1043 || 0) + dt;
    if (m._burnAccT1043 >= 1) { floater(m, "灼燒 -" + Math.max(1, Math.round(m._burnAcc1043)), FLOATER_1043.colors.skill, "skill"); m._burnAcc1043 = 0; m._burnAccT1043 = 0; }
    if (m.hp <= 0) {
      killMonster(m);
      return;
    }
  }
  if (!m.isBoss && !m.isRabbit && S.player && dist(m, S.player) > 18) {
    m.sleeping = true;
    m.windup = null;
    m.charge = null;
    return;
  }
  m.sleeping = false;
  if (m.isRabbit) {
    m.fleeT -= dt;
    if (m.fleeT <= 0) {
      m.hp = 0;
      floater(m, "\uD83D\uDCA8 霜火兔逃走了", "#ccc");
      logMsg("monster", "霜火兔逃走了……下次用戰技追上牠！");
      S.monsters = S.monsters.filter((x) => x !== m);
      return;
    }
    const a = Math.atan2(m.y - S.player.y, m.x - S.player.x);
    for (const off of [0, 1.05, -1.05, 2.1, -2.1, 3.14]) {
      const { x: ox, y: oy } = m, aa = a + off;
      if (!walkable(m.x + Math.cos(aa) * 0.5, m.y + Math.sin(aa) * 0.5))
        continue;
      moveEntity(m, Math.cos(aa) * m.cfg.stats.moveSpeed * SPEED_MULT * dt, Math.sin(aa) * m.cfg.stats.moveSpeed * SPEED_MULT * dt);
      if (Math.hypot(m.x - ox, m.y - oy) >= m.cfg.stats.moveSpeed * SPEED_MULT * dt * 0.3)
        break;
    }
    return;
  }
  if (m.charge) {
    const c = m.charge;
    c.t -= dt;
    moveEntity(m, c.dx * 13.5 * dt, c.dy * 13.5 * dt);
    if (!c.hit && dist(m, S.player) < 0.9) {
      c.hit = true;
      damagePlayer(m.cfg.svda.str * 3 * c.sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */, m);
    }
    if (S.partner && !c.hitP && dist(m, S.partner) < 0.9) {
      c.hitP = true;
      damagePartner(m.cfg.svda.str * 3 * c.sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */);
    }
    if (c.t <= 0) {
      m.charge = null;
      if (c.sk.postRecoveryStun)
        m.stunT = c.sk.postRecoveryStun;
    }
    return;
  }
  if (m.stunT > 0) {
    m.stunT -= dt;
    return;
  }
  if (m.cfg.id === "RED_AMBUSHER" && m.hp < m.cfg.stats.maxHp * 0.4 && (m._potions || 0) < 2 && (m._potionCd || 0) <= 0) {
    m._potions = (m._potions || 0) + 1;
    m._potionCd = 6;
    m.hp = Math.min(m.cfg.stats.maxHp, m.hp + m.cfg.stats.maxHp * 0.25);
    floater(m, "\uD83E\uDDEA 血染伏擊者喝藥水（" + m._potions + "/2）", "#7be495");
    logMsg("monster", "血染伏擊者喝下回復藥水（剩 " + (2 - m._potions) + " 瓶）");
  }
  if (m._potionCd > 0)
    m._potionCd -= dt;
  const d = dist(m, S.player), skills = m.isBoss ? [...(m.cfg.summonSkill ? [m.cfg.summonSkill] : []), ...m.cfg.normal.skills, ...(m.enraged ? m.cfg.enrage.skills : [])] : m.cfg.skills; /* 3-7-13 狂暴技能池=一般+狂暴同時可用,各自CD照常;召喚不計配額 */
  for (const k in m.cds)
    m.cds[k] -= dt;
  if (m.windup) {
    m.windup.t -= dt;
    if (m.windup.t <= 0) {
      const sk = m.windup.sk;
      m.windup = null;
      m.cds[sk.id] = sk.cooldown;
      if (m.isBoss) m._skillGap3713 = 0.9; /* 3-7-13 首領施放間隔,多技能不無縫連放 */
      if (m.cfg.alternateElements && sk.element)
        m._elem = sk.element === "ICE" ? "FIRE" : "ICE";
      if (sk.effect === "SELF_DESTRUCT") {
        if (telegraphHit(m, sk))
          damagePlayer(m.cfg.svda.str * 3 * sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */, m);
        floater(m, "\uD83D\uDCA5 機關自爆！", "#ff9a3d");
        logMsg("monster", "發條自爆偶自爆了！");
        m.hp = 0;
        m.windup = null;
        return;
      } else if (sk.effect === "HOMING_ICE") {
        if (dist(m, S.player) <= 9) {
          damagePlayer(m.cfg.svda.str * 3 * sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */, m);
          if (!S.godMode && !(S.player.iframes > 0)) {
            S.player.slowT = Math.max(S.player.slowT || 0, 2.5);
            floater(S.player, "❄ 追蹤冰錐命中！結冰減速", "#a8d8f0");
          }
        }
      } else if (sk.effect === "SUMMON") {
        if (m.isBoss) bossSummon3713(m); /* 3-7-13 該層野外怪各一隻,補齊缺種 */
        else for (let i = 0;i < 2; i++)
          S.monsters.push(makeMonster(MONSTER_CONFIG.SLIME, m.x + 1 - i * 2, m.y + 1));
      } else if (sk.effect === "CHARGE") {
        const a = m.face;
        m.charge = { dx: Math.cos(a), dy: Math.sin(a), t: sk.telegraphLength / 13.5, sk, hit: false };
      } else if (sk.effect === "TELEPORT_BEHIND") {
        m.x = S.player.x - Math.cos(S.player.face) * 1;
        m.y = S.player.y - Math.sin(S.player.face) * 1;
        m.face = S.player.face;
        if (dist(m, S.player) < 1.8)
          damagePlayer(m.cfg.svda.str * 3 * sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */, m);
      } else {
        if (S.partner && partnerInTelegraph(m, sk))
          damagePartner(m.cfg.svda.str * 3 * sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */);
        if (telegraphHit(m, sk)) {
          damagePlayer(m.cfg.svda.str * 3 * sk.dmgMultiplier * (m.enraged ? 1.4 : 1) /* 3-7-13 狂暴攻擊x1.4 */, m);
          if (!(S.player.iframes > 0) && !S.godMode) {
            if (sk.effect === "POISON")
              S.player.poison = 5;
            if (sk.effect === "BURN") {
              S.player.poison = Math.max(S.player.poison || 0, 4);
              floater(S.player, "\uD83D\uDD25 灼燒！", "#ff9a3d");
            }
            if (sk.effect === "FREEZE") {
              S.player.slowT = Math.max(S.player.slowT || 0, 2.5);
              floater(S.player, "❄ 結冰減速！", "#a8d8f0");
            }
            if (sk.effect === "ROAR") {
              S.player.stun = Math.max(S.player.stun, 1.1);
              floater(S.player, "\uD83E\uDD81 咆哮暈眩！", "#ffd76a");
            }
            if (sk.effect === "STUN" && !(S.player.leaderId === "PARTNER_SMITH" && S.player.state !== "idle" && S.player.leaderId !== "PARTNER_MERCHANT_AXE"))
              S.player.stun = Math.max(S.player.stun, 0.8);
            if (sk.effect === "KNOCKBACK" || sk.effect === "WAVE" || sk.effect === "QUAKE" || sk.effect === "PILLAR" || sk.effect === "ROCKFALL") {
              const a = Math.atan2(S.player.y - m.y, S.player.x - m.x);
              const kb2 = sk.effect === "WAVE" ? 2.2 : sk.effect === "QUAKE" ? 1.8 : sk.effect === "KNOCKBACK" ? 1.2 : 0.8;
              moveEntity(S.player, Math.cos(a) * kb2, Math.sin(a) * kb2);
              if (sk.effect === "QUAKE")
                S.player.stun = Math.max(S.player.stun, 0.7);
              if (sk.effect === "PILLAR" || sk.effect === "ROCKFALL")
                S.shake = Math.max(S.shake, 0.45);
            }
            if (sk.effect === "PULL") {
              const a = Math.atan2(m.y - S.player.y, m.x - S.player.x);
              moveEntity(S.player, Math.cos(a) * 2.2, Math.sin(a) * 2.2);
              floater(S.player, "被長舌拉近!", "#a8e063");
            }
          }
        }
      }
      if (sk.postRecoveryStun && sk.effect !== "CHARGE")
        m.stunT = sk.postRecoveryStun;
    }
    return;
  }
  const aggro = m.isBoss ? 99 : m.cfg.aiRanges.aggroRadius;
  if (d < aggro && S.player.scene !== "TOWN") {
    noteBattleAggro();
    const tgt = S.player.tauntT > 0 && S.partner && !S.partner.down ? S.partner : S.player;
    m.face = Math.atan2(tgt.y - m.y, tgt.x - m.x);
    const _pool = m.isBoss && m.cfg.alternateElements ? skills.filter((s) => !s.element || s.element === (m._elem || "ICE")) : skills;
    if (m.isBoss && m._skillGap3713 > 0) m._skillGap3713 -= dt; /* 3-7-13 施放間隔中先移動不選招 */
    let sk = null;
    if (!m.isBoss) sk = _pool.find((s) => d <= s.triggerRange && (m.cds[s.id] || 0) <= 0);
    else if (!(m._skillGap3713 > 0)) { /* 3-7-13 首領輪替:自上次施放下一招起找 CD 好且距離內的招,確保全池都會施放 */
      const _start3713 = (m._skillIdx3713 || 0) % Math.max(1, _pool.length);
      for (let _i3713 = 0; _i3713 < _pool.length; _i3713++) {
        const _cand3713 = _pool[(_start3713 + _i3713) % _pool.length];
        if (d > _cand3713.triggerRange || (m.cds[_cand3713.id] || 0) > 0) continue;
        if (_cand3713.effect === "SUMMON") { /* 召喚物種類全存活時不施放召喚(不浪費CD) */
          const _kinds3713 = bossFieldKinds3713(m.cfg.floor || S.player.floor);
          const _alive3713 = S.monsters.filter((x) => x.hp > 0 && x._bossSummon3713);
          if (_kinds3713.length && _kinds3713.every((c) => _alive3713.some((x) => x.cfg.id === c.id))) continue;
        }
        sk = _cand3713;
        m._skillIdx3713 = (_start3713 + _i3713 + 1) % _pool.length;
        break;
      }
    }
    if (sk) {
      if (sk.id === "SAVAGE_CHARGE")
        logMsg("monster", "突進牙豬刨著地面，準備衝鋒！");
      m.windup = { sk, t: sk.windupTime };
      if (sk.telegraphType === "FULL")
        m.safeZone = { x: 2 + Math.random() * (S.map.w - 4), y: 2 + Math.random() * (S.map.h - 4) };
      return;
    }
    const pref = m.cfg.aiRanges && m.cfg.aiRanges.preferredCombatDist;
    const speed = m.cfg.stats.moveSpeed * SPEED_MULT * (m.enraged ? m.cfg.enrage.speedMultiplier || 1 : 1);
    if (pref && d < pref - 0.5) {
      if (dist(m, m.home) >= m.cfg.aiRanges.leashRadius * 0.8) {
        const od = m.orbitDir || (m.orbitDir = (m.home.x + m.home.y) % 2 < 1 ? 1 : -1);
        moveEntity(m, -Math.sin(m.face) * od * speed * dt, Math.cos(m.face) * od * speed * dt);
      } else
        moveEntity(m, -Math.cos(m.face) * speed * dt, -Math.sin(m.face) * speed * dt);
    } else if (d > (skills[0] ? Math.min(skills[0].triggerRange, 2) : 1.2)) {
      const { x: _ox, y: _oy } = m;
      moveEntity(m, Math.cos(m.face) * speed * dt, Math.sin(m.face) * speed * dt);
      if (Math.hypot(m.x - _ox, m.y - _oy) < speed * dt * 0.3) { /* 10-4：被巨石/巨樹等阻擋時側移繞行（原僅領主），不穿模不卡死 */
        const _ad104 = m._avoidDir104 || (m._avoidDir104 = (m.home.x + m.home.y) % 2 < 1 ? 1 : -1);
        moveEntity(m, -Math.sin(m.face) * _ad104 * speed * dt, Math.cos(m.face) * _ad104 * speed * dt);
      }
    }
    if (!m.isBoss && dist(m, m.home) > m.cfg.aiRanges.leashRadius) {
      const ha = Math.atan2(m.home.y - m.y, m.home.x - m.x);
      moveEntity(m, Math.cos(ha) * speed * dt, Math.sin(ha) * speed * dt);
      m.hp = Math.min(m.cfg.stats.maxHp, m.hp + m.cfg.stats.maxHp * 0.02 * dt);
    }
  } else {
    m.t -= dt;
    if (m.t <= 0) {
      m.t = 1 + Math.random() * 2;
      const r = m.cfg.aiRanges ? m.cfg.aiRanges.roamRadius : 2;
      for (let _rk104 = 0;_rk104 < 6; _rk104++) { /* 10-4：巡邏目標避開不可穿越物件/水域 */
        m.tx = m.home.x + (Math.random() * 2 - 1) * r;
        m.ty = m.home.y + (Math.random() * 2 - 1) * r;
        if (walkable(m.tx, m.ty))
          break;
      }
    }
    const dd = Math.hypot(m.tx - m.x, m.ty - m.y);
    if (dd > 0.2) {
      m.face = Math.atan2(m.ty - m.y, m.tx - m.x);
      moveEntity(m, Math.cos(m.face) * m.cfg.stats.moveSpeed * SPEED_MULT * 0.4 * dt, Math.sin(m.face) * m.cfg.stats.moveSpeed * SPEED_MULT * 0.4 * dt);
    }
  }
}
function tryDodge() {
  if (S.paused || S.player.dead)
    return;
  if (S.player.dodgeCd > 0 || S.player.state !== "idle" || S.player.stun > 0)
    return;
  S.player.state = "dodge";
  SoundSynth.playDodge();
  if (signatureActive("PARTNER_RAPIER")) {
    floater(S.player, "【疾風流星】傷害光影!", "#ff8ab0");
    for (const m of [...S.monsters])
      if (m.hp > 0 && dist(S.player, m) <= 2.2 && hasLOS(S.player, m))
        hitMonster(m, Math.round(playerAtk() * 0.3), true, 0, true);
  }
  spawnSkillVfx({ trailColor: VFX_CONFIG.SYSTEM_VFX.DODGE_AFTERIMAGE.color, coreColor: "#00E5FF", hitstopSec: 0.04, shakeIntensity: 6 });
  S.player.t = 0.22;
  S.player.iframes = 0.3;
  S.player.dodgeCd = 0.9;
  let dx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0) + joyVec.x, dy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0) + joyVec.y;
  if (!dx && !dy) {
    dx = Math.cos(S.player.face);
    dy = Math.sin(S.player.face);
    const iso0 = { x: dx, y: dy };
    S.player.dodgeDir = iso0;
    return;
  }
  const iso = screenToWorld(dx, dy * 2), l = Math.hypot(iso.x, iso.y) || 1;
  S.player.dodgeDir = { x: iso.x / l, y: iso.y / l };
}
function trySprint() {
  if (S.paused || S.player.dead)
    return false;
  if (S.player.scene === "TOWN")
    return true;
  if ((S.player.sprintCd || 0) > 0 || S.player.stun > 0)
    return false;
  S.player.sprintT = 1;
  S.player.sprintCd = 3;
  SoundSynth.playDodge();
  floater(S.player, "疾跑!", "#4dd0e1");
  return true;
}
function aimNearest() {
  let best = null, bd = 3.5;
  for (const m of S.monsters) {
    if (m.hp <= 0 || !hasLOS(S.player, m))
      continue;
    const d = dist(S.player, m);
    if (d <= bd) {
      bd = d;
      best = m;
    }
  }
  if (!best)
    for (const q of S.map.props || []) {
      if (q.kind !== "dummy")
        continue;
      const d = dist(S.player, q);
      if (d <= bd) {
        bd = d;
        best = q;
      }
    }
  if (best)
    S.player.face = Math.atan2(best.y - S.player.y, best.x - S.player.x);
  return best;
}
function tryAttack(keyboard) {
  if (S.player.atkCd > 0 || S.player.state !== "idle" || S.player.stun > 0)
    return;
  const wt = weaponType();
  S.player.atkCd = wt.atkCd;
  SoundSynth.playSlash();
  if (keyboard)
    aimNearest();
  else {
    const mw = mouseWorld();
    S.player.face = Math.atan2(mw.y - S.player.y, mw.x - S.player.x);
  }
  S.player.swing = 0.18;
  S.player.swingKind = "atk";
  for (const m of [...S.monsters]) {
    if (m.hp > 0 && dist(S.player, m) <= wt.range + 0.000000001 && hasLOS(S.player, m) && angDiff(Math.atan2(m.y - S.player.y, m.x - S.player.x), S.player.face) <= wt.angle + 0.000000001) {
      hitMonster(m, Math.round(playerAtk() * (wt.normalCoef || 1)), false);
      if (S.player.leaderId === "PARTNER_RAPIER" && m.hp > 0 && Math.random() < 0.2)
        hitMonster(m, Math.round(playerAtk() * 0.5), false);
    }
  }
  for (const d of dummiesInArc(wt.range, wt.angle)) {
    hitDummy(d, Math.round(playerAtk() * (wt.normalCoef || 1)), false);
    if (S.player.leaderId === "PARTNER_RAPIER" && Math.random() < 0.2)
      hitDummy(d, Math.round(playerAtk() * 0.5), false);
  }
  if (signatureActive("PARTNER_SMITH") && Math.random() < 0.3) {
    floater(S.player, "【大地粉碎】範圍震波!", "#e8c98a");
    spawnSkillVfx({ trailColor: "#e8c98a", coreColor: "#fff2d8", hitstopSec: 0.03, shakeIntensity: 8, shape: "SPIN_RING_360" });
    for (const m of [...S.monsters])
      if (m.hp > 0 && dist(S.player, m) <= 2.6 && hasLOS(S.player, m))
        hitMonster(m, Math.round(playerAtk() * 0.5), true, 0.4, true);
  }
}
function trySonic(keyboard) {
  if (S.player.state !== "idle" || S.player.stun > 0 || (S.player.skill1Cd || 0) > 0)
    return;
  S.player.skill1Cd = weaponType().skill1.cd * (S.player.leaderId === "PARTNER_KATANA" && bondDone("PARTNER_KATANA") ? 0.9 : 1);
  achEvent("skill", {});
  if (keyboard)
    aimNearest();
  else {
    const mw = mouseWorld();
    S.player.face = Math.atan2(mw.y - S.player.y, mw.x - S.player.x);
  }
  S.player.swingKind = "atk";
  SoundSynth.playSkill();
  spawnSkillVfx(vfxForSkill(1));
  S.player.state = "sonicWindup";
  S.player.t = weaponType().skill1.windup;
  S.player.sonicHits = new Set;
}
function trySkill2(keyboard) {
  if (S.player.state !== "idle" || S.player.stun > 0 || (S.player.skill2Cd || 0) > 0)
    return false;
  const sk = weaponType().skill2;
  S.player.skill2Cd = sk.cd;
  achEvent("skill", {});
  SoundSynth.playSkill();
  if (keyboard)
    aimNearest();
  spawnSkillVfx(vfxForSkill(2));
  S.player.swing = 0.3;
  S.player.swingKind = "skill2";
  S.player.state = "sonicStun";
  S.player.t = getComputedStats().recovery;
  floater(S.player, sk.name + "!", "#ffd76a");
  for (let h = 0;h < sk.hits; h++)
    for (const m of [...S.monsters]) {
      if (m.hp > 0 && dist(S.player, m) <= sk.range + 0.000000001 && hasLOS(S.player, m) && angDiff(Math.atan2(m.y - S.player.y, m.x - S.player.x), S.player.face) <= sk.angle + 0.000000001) {
        hitMonster(m, Math.round(playerAtk() * sk.mult * skillDamageMult()), true, h === sk.hits - 1 ? weaponType().knockback : 0, false, h === sk.hits - 1);
        if (sk.stun && !m.isBoss)
          m.stunT = Math.max(m.stunT || 0, sk.stun);
      }
    }
  for (let h = 0;h < sk.hits; h++)
    for (const d of dummiesInArc(sk.range, sk.angle))
      hitDummy(d, Math.round(playerAtk() * sk.mult * skillDamageMult()), true);
  return true;
}
function updatePlayer(dt) {
  const _dtR = Math.min(Math.max(+dt || 0, 0), 0.25);
  if (!S.player.dead && S.player.hp > 0 && isFinite(S.player.hp)) {
    const _mh = maxHp();
    if (isFinite(_mh) && _mh > 0)
      S.player.hp = Math.min(_mh, S.player.hp + _mh * 0.001 * _dtR);
  }
  if (S.partner && !S.partner.down && S.partner.hp > 0 && isFinite(S.partner.hp)) {
    const _pm = partnerMaxHp();
    if (isFinite(_pm) && _pm > 0)
      S.partner.hp = Math.min(_pm, S.partner.hp + _pm * 0.001 * _dtR);
  }
  S.player.slowT = Math.max(0, (S.player.slowT || 0) - dt);
  for (const q of S.map.props || [])
    if (q.kind === "dummy" && q.wobbleT > 0)
      q.wobbleT = Math.max(0, q.wobbleT - dt);
  updateTraps(dt);
  if (S.godMode) {
    S.player.hp = maxHp();
    S.player.poison = 0;
    S.player.stun = 0;
    S.player.slowT = 0;
    if (S.partner && !S.partner.down)
      S.partner.hp = partnerMaxHp();
  }
  if (S.player.scene !== "TOWN")
    S.player.sprintT = Math.max(0, (S.player.sprintT || 0) - dt);
  S.player.sprintCd = Math.max(0, (S.player.sprintCd || 0) - dt);
  S.player.powerT = Math.max(0, (S.player.powerT || 0) - dt);
  for (const tr of S.sprintTrail)
    tr.t += dt;
  S.sprintTrail = S.sprintTrail.filter((tr) => tr.t < 0.45);
  S.player.switchCd = Math.max(0, (S.player.switchCd || 0) - dt);
  S.player.ultCd = Math.max(0, (S.player.ultCd || 0) - dt);
  S.player.buffAtkT = Math.max(0, (S.player.buffAtkT || 0) - dt);
  S.player.buffCritT = Math.max(0, (S.player.buffCritT || 0) - dt);
  S.player.buffShieldT = Math.max(0, (S.player.buffShieldT || 0) - dt);
  S.player.buffAllT = Math.max(0, (S.player.buffAllT || 0) - dt);
  S.player.tauntT = Math.max(0, (S.player.tauntT || 0) - dt);
  updatePartner(dt);
  S.player.skill1Cd = Math.max(0, (S.player.skill1Cd || 0) - dt);
  S.player.skill2Cd = Math.max(0, (S.player.skill2Cd || 0) - dt);
  S.player.atkCd -= dt;
  S.player.dodgeCd -= dt;
  S.player.potionCd = Math.max(0, (S.player.potionCd || 0) - dt);
  S.player.iframes -= dt;
  S.player.swing = Math.max(0, (S.player.swing || 0) - dt);
  for (const d of [...S.groundDrops]) {
    if (!S.player.dead && d.scene === S.player.scene && d.floor === S.player.floor && dist(S.player, d) < 3 && dist(S.player, d) >= 1.2) {
      const a = Math.atan2(S.player.y - d.y, S.player.x - d.x);
      d.x += Math.cos(a) * 6 * dt;
      d.y += Math.sin(a) * 6 * dt;
    }
    if (!S.player.dead && d.scene === S.player.scene && d.floor === S.player.floor && dist(S.player, d) < 1.2) {
      addItem(d.itemId, d.n);
      logMsg("drop", "獲得 " + ITEM_CONFIG[d.itemId].name + " x" + d.n);
      floater(S.player, "獲得 " + ITEM_CONFIG[d.itemId].name + " x" + d.n, rarityOf(d.itemId) === "gold" ? "#ffd76a" : rarityOf(d.itemId) === "blue" ? "#7bc4ff" : "#fff");
      S.groundDrops = S.groundDrops.filter((x) => x !== d);
      save();
    }
  }
  if (signatureActive("PARTNER_TAMER") && !S.player.dead && S.player.scene !== "TOWN") {
    S._tangtangRegenT = (S._tangtangRegenT || 0) + dt;
    if (S._tangtangRegenT >= 5) {
      S._tangtangRegenT = 0;
      if (S.player.hp < maxHp()) {
        const _h = Math.max(1, Math.round(maxHp() * 0.02)), _hb1043 = S.player.hp;
        S.player.hp = Math.min(maxHp(), S.player.hp + _h);
        healFloater1043(S.player, S.player.hp - _hb1043, "【嘟嘟的祝福】+"); /* 10-4-3：回血翠綠（實際回復量） */
      }
    }
  }
  npcInfoSync();
  if (S.player.poison > 0 && !S.godMode && !S.player.dead && S.player.scene !== "TOWN") {
    S.player.poison -= dt;
    const _po1043 = maxHp() * 0.04 * dt;
    S.player.hp = Math.max(0, S.player.hp - _po1043);
    S._poisonAcc1043 = (S._poisonAcc1043 || 0) + _po1043; /* 10-4-3：中毒持續傷害每0.8秒聚合鮮紅跳字 */
    S._poisonAccT1043 = (S._poisonAccT1043 || 0) + dt;
    if (S._poisonAccT1043 >= 0.8) { hurtFloater1043(S.player, S._poisonAcc1043, "中毒 "); S._poisonAcc1043 = 0; S._poisonAccT1043 = 0; }
    if (S.player.hp <= 0)
      onPlayerDeath();
  }
  if (S.player.hot > 0) {
    S.player.hot -= dt;
    const _hb1043 = S.player.hp;
    S.player.hp = Math.min(maxHp(), S.player.hp + maxHp() * 0.5 / 3 * dt);
    S._hotAcc1043 = (S._hotAcc1043 || 0) + (S.player.hp - _hb1043); /* 10-4-3：持續回復每0.8秒聚合翠綠跳字 */
    S._hotAccT1043 = (S._hotAccT1043 || 0) + dt;
    if (S._hotAccT1043 >= 0.8) { healFloater1043(S.player, S._hotAcc1043); S._hotAcc1043 = 0; S._hotAccT1043 = 0; }
  }
  if (S.player.dead)
    return;
  if (S.player.stun > 0) {
    S.player.stun -= dt;
    return;
  }
  if (S.player.state === "dodge") {
    S.player.t -= dt;
    moveEntity(S.player, S.player.dodgeDir.x * 7 * dt, S.player.dodgeDir.y * 7 * dt);
    if (S.player.t <= 0)
      S.player.state = "idle";
    return;
  }
  if (S.player.state === "sonicWindup") {
    S.player.t -= dt;
    if (S.player.t <= 0) {
      S.player.state = "sonicDash";
      S.player.t = weaponType().skill1.dashTime;
      S.player.dashTotal = S.player.t;
    }
    return;
  }
  if (S.player.state === "sonicDash") {
    S.player.t -= dt;
    S.player.z = Math.sin(((S.player.dashTotal || 0.2) - S.player.t) / (S.player.dashTotal || 0.2) * Math.PI) * 0.7;
    moveEntity(S.player, Math.cos(S.player.face) * weaponType().skill1.speed * dt, Math.sin(S.player.face) * weaponType().skill1.speed * dt);
    for (const m of S.monsters)
      if (m.hp > 0 && dist(S.player, m) <= (weaponType().skill1.aoe ? 2.2 : 1.2) && hasLOS(S.player, m) && !S.player.sonicHits.has(m)) {
        S.player.sonicHits.add(m);
        hitMonster(m, Math.round(playerAtk() * weaponType().skill1.mult * skillDamageMult()), true, null, false, true);
      }
    for (const d of S.map.props || [])
      if (d.kind === "dummy" && dist(S.player, d) <= (weaponType().skill1.aoe ? 2.2 : 1.2) && !S.player.sonicHits.has(d)) {
        S.player.sonicHits.add(d);
        hitDummy(d, Math.round(playerAtk() * weaponType().skill1.mult * skillDamageMult()), true);
      }
    if (S.player.t <= 0) {
      S.player.z = 0;
      S.player.state = "sonicStun";
      S.player.t = getComputedStats().recovery;
    }
    return;
  }
  if (S.player.state === "sonicStun") {
    S.player.t -= dt;
    if (S.player.t <= 0)
      S.player.state = "idle";
    return;
  }
  let sx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0) + joyVec.x, sy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0) + joyVec.y;
  if (Math.abs(sx) + Math.abs(sy) > 0.15) {
    if (S.autoPath)
      cancelAutoPath("manual");
  } else if (S.autoPath) {
    S.iceVel.x = 0;
    S.iceVel.y = 0;
    updateAutoPath(dt);
    return;
  }
  const _sp = getComputedStats().moveSpeed * (S.player.sprintT > 0 || S.player.scene === "TOWN" ? 2 : 1);
  const _ice = S.player.scene === "FIELD" && !!(FLOOR_THEMES[S.player.floor] && FLOOR_THEMES[S.player.floor].iceSlide);
  if (_ice) {
    let tx = 0, ty = 0;
    if (sx || sy) {
      const iso = screenToWorld(sx, sy * 2), l = Math.hypot(iso.x, iso.y) || 1;
      tx = iso.x / l * _sp;
      ty = iso.y / l * _sp;
      S.player.face = Math.atan2(iso.y, iso.x);
      if (S.player.sprintT > 0) {
        S.sprintTrail.push({ x: S.player.x, y: S.player.y, t: 0 });
        if (S.sprintTrail.length > 24)
          S.sprintTrail.shift();
      }
    }
    const k = Math.min(1, dt * (sx || sy ? 4.2 : 3.6));
    S.iceVel.x += (tx - S.iceVel.x) * k;
    S.iceVel.y += (ty - S.iceVel.y) * k;
    const _vl = Math.hypot(S.iceVel.x, S.iceVel.y), _cap = _sp * 1.05;
    if (_vl > _cap) {
      S.iceVel.x *= _cap / _vl;
      S.iceVel.y *= _cap / _vl;
    }
    if (_vl < 0.04 && !(sx || sy)) {
      S.iceVel.x = 0;
      S.iceVel.y = 0;
    } else
      moveEntity(S.player, S.iceVel.x * dt, S.iceVel.y * dt);
  } else {
    S.iceVel.x = 0;
    S.iceVel.y = 0;
    if (sx || sy) {
      const iso = screenToWorld(sx, sy * 2), l = Math.hypot(iso.x, iso.y), sp = _sp;
      if (S.player.sprintT > 0) {
        S.sprintTrail.push({ x: S.player.x, y: S.player.y, t: 0 });
        if (S.sprintTrail.length > 24)
          S.sprintTrail.shift();
      }
      moveEntity(S.player, iso.x / l * sp * dt, iso.y / l * sp * dt);
      S.player.face = Math.atan2(iso.y, iso.x);
    }
  }
}
function gmFullClear() {
  if (!dvGmEnabled()) return false; /* STEP7 正式版封鎖 */
  const p = S.player;
  ensureQuestState();
  for (const q of MAIN_QUESTS) {
    p.mainQuests[q.floor] = { state: "done", counts: {} };
  }
  p.unlocked = CONFIG.MAX_FLOOR;
  p.bossCleared = p.bossCleared || {};
  for (let f = 1;f <= CONFIG.MAX_FLOOR; f++)
    p.bossCleared[f] = true;
  p.cleared = true;
  p.dualBlades = true;
  p.title = "前線緋紅誓約英雄";
  ensureNpcInfoState();
  for (let f = 1;f <= 20; f++) {
    if (!p.npcInfoUnlockedFloors.includes(f))
      p.npcInfoUnlockedFloors.push(f);
    p.npcInfoIntel[f] = true;
    p.npcInfoQuests[f] = { state: "done", stage: npcInfoStages(f).length, counts: { field: 99, elite: 99 } };
  }
  for (const cid in SIGNATURE_GEAR)
    addItem(SIGNATURE_GEAR[cid].itemId, 1);
  p.unlockedChars = Object.keys(CHARACTER_ROSTER);
  p.deadChars = [];
  p.teamUnlocked = true;
  p.level = Math.max(p.level, 50);
  p.freePoints = (p.freePoints || 0) + 100;
  addItem("WPN_HOLY_RAPIER", 1);
  addItem("WPN_YOKAI_KATANA", 1);
  addItem("ARMOR_SAKURA_HAORI", 1);
  addItem("ACC_SAKURA_CREST", 1);
  p.equip.WEAPON = "WPN_HOLY_RAPIER";
  p.equip.ARMOR = "ARMOR_SAKURA_HAORI";
  p.equip.ACCESSORY = "ACC_SAKURA_CREST";
  p.upgrades = p.upgrades || {};
  p.upgrades.WPN_HOLY_RAPIER = 15;
  p.upgrades.WPN_YOKAI_KATANA = 10;
  addItem("ORE_MITHRIL", 999);
  addItem("ORE_STEEL", 999);
  addItem("ORE_IRON", 999);
  addItem("PROTECT_STONE", 99);
  addItem("POTION_HP_SMALL", 99);
  addItem("CRYSTAL_TELEPORT", 99);
  addItem("REVIVE_CRYSTAL", 9);
  p.col += 999999;
  p.hp = maxHp();
  if (S.partner) {
    S.partner.hp = partnerMaxHp();
    S.partner.down = false;
  }
  S.bannerColor = null;
  S.banner = "\uD83C\uDFC6 GM 一鍵假設全破關：1~20 傳送門、全角色（" + Object.keys(CHARACTER_ROSTER).length + " 位）、頂級神裝與大量礦石已發放";
  S.bannerT = 5;
  logMsg("gm", "\uD83C\uDFC6 一鍵假設全破關完成");
  save(true);
  return true;
}
function toggleGodMode() {
  if (!dvGmEnabled()) return false; /* STEP7 正式版封鎖 */
  S.godMode = !S.godMode;
  if (S.godMode) {
    S.player.hp = maxHp();
    S.player.poison = 0;
    S.player.stun = 0;
    S.player.slowT = 0;
    if (S.partner) {
      S.partner.hp = partnerMaxHp();
      S.partner.down = false;
    }
  }
  S.bannerColor = null;
  S.banner = S.godMode ? "\uD83D\uDEE1️ 無敵模式 ON：主角+搭檔鎖血霸體、免疫傷害與異常（不寫存檔）" : "\uD83D\uDEE1️ 無敵模式 OFF";
  S.bannerT = 3.5;
  logMsg("gm", "\uD83D\uDEE1️ 無敵模式 " + (S.godMode ? "ON" : "OFF"));
  return S.godMode;
}
function gmKillAll() {
  if (!dvGmEnabled()) return false; /* STEP7 正式版封鎖 */
  let killed = 0, enraged = 0;
  for (const m of [...S.monsters]) {
    if (m.hp <= 0)
      continue;
    if (m.isBoss) {
      const cap = Math.round(m.cfg.stats.maxHp * 0.25);
      if (m.hp > cap)
        m.hp = cap;
      if (!m.enraged) {
        m.enraged = true;
        enraged++;
      }
      floater(m, "⚡ 狂暴！", "#ff5c5c");
    } else {
      hitMonster(m, 9999999, true, 0, true);
      killed++;
    }
  }
  S.bannerColor = null;
  S.banner = "⚡ 秒殺全場：清空小怪 " + killed + " 隻" + (enraged ? "，領主打入狂暴（25% HP）" : "");
  S.bannerT = 4;
  logMsg("gm", "⚡ 秒殺全場：小怪 " + killed + " 隻" + (enraged ? "、領主狂暴" : ""));
  save(true);
  return { killed, enraged };
}
function questSteps(q) {
  return q.steps || [];
}
function currentStep(q) {
  if (!q)
    return null;
  const st = S.player.mainQuests[q.floor];
  if (!st || st.state !== "active")
    return null;
  return questSteps(q)[st.step] || null;
}
function _stepObjDone(q, si) {
  const s = questSteps(q)[si];
  if (!s)
    return true;
  return s.objectives.every((o, oi) => questObjectiveProgress(q, o, oi, si) >= questObjectiveTarget(o));
}
function questObjectiveProgress(q, o, i, si) {
  const st = S.player.mainQuests[q.floor];
  const key = (si == null ? st.step : si) + ":" + i;
  if (o.type === "TALK_TO_NPC")
    return Math.min(1, st.counts && st.counts[key] || 0);
  if (o.type === "kill" || o.type === "upgrade")
    return Math.min(o.n, st.counts && st.counts[key] || 0);
  if (o.type === "collect")
    return Math.min(o.n, S.player.bag[o.id] || 0);
  if (o.type === "boss") /* 3-7-13 修打兩次王:討伐事實(bossCleared)推進到討伐步驟自動計入;前置步驟仍依序完成,不跳進度 */
    return (st.counts && st.counts[key] >= 1) || (S.player.bossCleared && S.player.bossCleared[o.floor]) ? 1 : 0;
  return 0;
}
function questObjectiveTarget(o) {
  return o.type === "boss" || o.type === "TALK_TO_NPC" ? 1 : o.n;
}
function questStepText(q) {
  const st = S.player.mainQuests[q.floor];
  const s = currentStep(q);
  if (!s)
    return questProgressText(q);
  const _scene3712 = { TOWN: "城鎮", FIELD: "野外", LABYRINTH: "迷宮", BOSS: "領主房" }[s.scene] || "";
  const prog = s.objectives.map((o, oi) => o.label + (_scene3712 && !/城鎮|野外|迷宮|領主房/.test(o.label) ? "（" + _scene3712 + "）" : "") + " (" + questObjectiveProgress(q, o, oi, st.step) + "/" + questObjectiveTarget(o) + ")").join("、"); /* 3-7-12 追蹤補場景提示 */
  return "步驟 " + (st.step + 1) + "/" + questSteps(q).length + "【" + s.title + "】" + prog;
}
function questProgressText(q) {
  const st = S.player.mainQuests[q.floor];
  if (st.state === "ready")
    return "目標完成，回去找「" + (q.returnName || q.npcName) + "」回報領獎";
  if (st.state === "done")
    return "主線已完成";
  if (st.state === "active")
    return questStepText(q);
  return "尋找「" + q.npcName + "」接取任務";
}
function syncQuestProgress(q, notify) {
  const st = S.player.mainQuests[q.floor];
  if (!st || st.state !== "active")
    return false;
  const _syncCid = () => {
    const _cs = currentStep(q);
    st.chapterId = _cs ? _cs.id : null;
  };
  /* 3-6-12 鎖定順序:移除 bossCleared 直接跳 ready;只能由下方 while 逐步推進(未接/未到討伐步驟秒王不計) */
  let moved = false;
  const _doneSteps = [];
  while (st.step < questSteps(q).length && _stepObjDone(q, st.step)) {
    const _ds3713 = questSteps(q)[st.step];
    (_ds3713.objectives || []).forEach((o, oi) => { if (o.type === "boss" && S.player.bossCleared && S.player.bossCleared[o.floor]) st.counts[st.step + ":" + oi] = 1; }); /* 3-7-13 已討伐自動計入留痕 */
    _doneSteps.push(_ds3713);
    st.step++;
    moved = true;
  }
  if (moved && notify)
    for (const _ds of _doneSteps)
      for (const _l of _ds.completeDialogue || [])
        logMsg("npc", _l);
  if (st.step >= questSteps(q).length) {
    st.state = "ready";
    moved = true;
    if (notify) {
      S.bannerColor = "#3ddc5a";
      S.banner = "【主線】《" + q.title + "》目標完成，回去找 " + (q.returnName || q.npcName) + " 回報！";
      S.bannerT = 4;
      logMsg("system", "主線《" + q.title + "》可回報領獎");
    }
  } else if (moved && notify) {
    const s = currentStep(q);
    S.bannerColor = "#ffd76a";
    S.banner = "【主線推進】《" + q.title + "》步驟 " + (st.step + 1) + "/" + questSteps(q).length + "【" + s.title + "】" + s.label;
    S.bannerT = 4;
    logMsg("system", "主線《" + q.title + "》推進至【" + s.title + "】");
  }
  _syncCid();
  if (moved) {
    updateQuestMarkers();
    updatePatch6UI();
    save(true);
  }
  return moved;
}
function ensureQuestState() {
  const p = S.player;
  if (!p)
    return;
  p.mainQuests = p.mainQuests && typeof p.mainQuests === "object" ? p.mainQuests : {};
  for (const q of MAIN_QUESTS) {
    const cleared = !!(p.bossCleared && p.bossCleared[q.floor]);
    let st = p.mainQuests[q.floor];
    if (!st) {
      st = p.mainQuests[q.floor] = { state: "available", step: 0, counts: {}, rewarded: false, _v: q.floor <= 5 ? 3 : q.floor <= 10 ? 4 : 5 }; /* 3-6-12 未接前置不計完成 */
    }
    st.counts = st.counts && typeof st.counts === "object" ? st.counts : {};
    if (q.floor >= 11 && (st._v || 0) < 6) {
      const _oldIds = ["Q" + q.floor + "_1", "Q" + q.floor + "_2", "Q" + q.floor + "_3", "Q" + q.floor + "_4", "Q" + q.floor + "_5"];
      const _newIdx = (id) => id === "Q" + q.floor + "_5" ? 11 : questSteps(q).findIndex((s) => s.id === id);
      const _oldCounts = st.counts;
      st.counts = {};
      for (const k of Object.keys(_oldCounts)) {
        const _si = +k.split(":")[0], _oi = k.split(":")[1];
        const _ni = _newIdx(_oldIds[_si]);
        if (_ni >= 0)
          st.counts[_ni + ":" + _oi] = _oldCounts[k];
      }
      if (st.state === "done") {
        st.step = 12;
        st.rewarded = true;
      } else if (st.state === "ready") {
        st.step = 12;
        st.state = "ready";
      } else if (st.state === "active") {
        const _doneOld = Math.min(5, Math.max(0, Math.floor(st.step) || 0));
        for (let _oi2 = 0;_oi2 < _doneOld; _oi2++) {
          const _ni2 = _newIdx(_oldIds[_oi2]);
          const _s2 = questSteps(q)[_ni2];
          if (_s2)
            _s2.objectives.forEach((o, oi) => {
              st.counts[_ni2 + ":" + oi] = o.type === "TALK_TO_NPC" ? 1 : o.n || 1;
            });
        }
        st.step = 0;
        while (st.step < questSteps(q).length && _stepObjDone(q, st.step))
          st.step++;
        if (st.step >= questSteps(q).length)
          st.state = "ready";
      } else {
        st.step = 0;
        st.state = "available"; /* 3-6-12 */
      }
      st._v = 6;
    }
    if (st.chapterId) {
      const _ci = questSteps(q).findIndex((s) => s.id === st.chapterId);
      if (_ci >= 0 && st.state === "active")
        st.step = _ci;
    }
    if (q.floor >= 6 && q.floor <= 10 && (st._v || 0) < 4 && st.step != null) {
      const _oldLen6 = { 6: 3, 7: 3, 8: 3, 9: 2, 10: 2 }[q.floor] || 3;
      if (st.state === "done") {
        st.step = 12;
        st.rewarded = true;
      } else if (st.state === "ready") {
        st.step = 12;
        st.state = "ready";
      } else if (st.state === "active") {
        st.step = Math.max(0, Math.min(11, Math.round((st.step || 0) / _oldLen6 * 12)));
        st.counts = {};
      } else {
        st.step = 0;
        st.state = "available"; /* 3-6-12 */
      }
      st._v = 4;
    }
    if (q.floor <= 5 && (st._v || 0) < 3) {
      const _oldLen = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 3 }[q.floor] || 3;
      if (st.state === "done") {
        st.step = 12;
        st.rewarded = true;
      } else if (st.state === "ready") {
        st.step = 12;
        st.state = "ready";
      } else if (st.state === "active") {
        st.step = Math.max(0, Math.min(11, Math.round((st.step || 0) / _oldLen * 12)));
        st.counts = {};
      } else {
        st.step = 0;
        st.state = "available"; /* 3-6-12 */
      }
      st._v = 3;
    }
    if (st.step == null) {
      const old = st.counts;
      st.counts = {};
      let ai = 0;
      questSteps(q).forEach((s, si) => s.objectives.forEach((o, oi) => {
        if (o.type === "TALK_TO_NPC")
          return;
        if (old[ai] != null)
          st.counts[si + ":" + oi] = old[ai];
        ai++;
      }));
      if (st.state === "done") {
        st.step = questSteps(q).length;
        st.rewarded = true;
      } else if (st.state === "ready") {
        st.step = questSteps(q).length;
        st.state = "ready";
      } else if (st.state === "active") {
        st.step = 0;
        while (st.step < questSteps(q).length && _stepObjDone(q, st.step))
          st.step++;
        if (st.step >= questSteps(q).length)
          st.state = "ready";
      } else {
        st.step = 0;
        st.state = "available"; /* 3-6-12 */
      }
      st._v = 2;
    }
    st.step = Math.max(0, Math.min(questSteps(q).length, Math.floor(st.step) || 0));
    if (st.state === "done") {
      st.step = questSteps(q).length;
      st.rewarded = true;
    } else if (st.state === "ready")
      st.step = questSteps(q).length;
    else if (st.state === "active")
      syncQuestProgress(q, false);
    /* 3-6-12 available+已秒王不再自動 ready,必須接取並逐步推進 */
    {
      const _cs2 = questSteps(q)[st.step];
      st.chapterId = st.state === "active" && _cs2 ? _cs2.id : null;
    }
  }
  return p.mainQuests;
}
function currentQuest() {
  ensureQuestState();
  return MAIN_QUESTS.find((q) => S.player.mainQuests[q.floor].state !== "done") || null;
}
function questBump(type, id) {
  ensureQuestState();
  const q = currentQuest();
  if (!q)
    return;
  const st = S.player.mainQuests[q.floor];
  if (st.state !== "active")
    return;
  const s = currentStep(q);
  if (!s)
    return;
  let changed = false;
  s.objectives.forEach((o, oi) => {
    if (o.type === type && (!id || o.id === id)) {
      const k = st.step + ":" + oi;
      st.counts[k] = Math.min(o.n, (st.counts[k] || 0) + 1);
      changed = true;
    }
  });
  if (changed) {
    if (!syncQuestProgress(q, true)) {
      updateQuestMarkers();
      save(true);
    }
  }
}
function questOnKill(id) {
  ensureQuestState();
  const q = currentQuest();
  if (q && S.player.mainQuests[q.floor].state === "active") {
    const s = currentStep(q);
    if (s) {
      for (const o of s.objectives)
        if (o.type === "collect" && o.from === id && !String(o.id).startsWith("MEDAL_F") && (S.player.bag[o.id] || 0) < o.n) {
          addItem(o.id, 1);
          logMsg("drop", "任務材料：" + ITEM_CONFIG[o.id].name + " (" + Math.min(o.n, S.player.bag[o.id]) + "/" + o.n + ")");
        }
    }
  }
  ensureSideState();
  for (const _sq of SIDE_QUESTS) {
    const _ss = S.player.sideQuests[_sq.id];
    if (_ss && _ss.state === "active" && _sq.objective.from === id && (S.player.bag[_sq.objective.id] || 0) < _sq.objective.n) {
      addItem(_sq.objective.id, 1);
      logMsg("drop", "支線材料：" + ITEM_CONFIG[_sq.objective.id].name);
    }
  }
  questBump("kill", id);
  if (q)
    syncQuestProgress(q, true);
}
function questOnUpgrade() {
  questBump("upgrade", null);
}
function questMonsterTargetIds() {
  const ids = new Set;
  if (!S.player)
    return [];
  try {
    ensureQuestState();
    const q = currentQuest();
    if (q && S.player.mainQuests[q.floor].state === "active") {
      const s = currentStep(q);
      if (s)
        s.objectives.forEach((o, oi) => {
          if (questObjectiveProgress(q, o, oi) >= questObjectiveTarget(o))
            return;
          if (o.type === "kill" && o.id)
            ids.add(o.id);
          if (o.type === "collect" && o.from)
            ids.add(o.from);
        });
    }
    ensureNpcInfoState();
    for (let f = 1;f <= 20; f++) {
      const aq = S.player.npcInfoQuests && S.player.npcInfoQuests[f];
      if (aq && aq.state === "active") {
        const st = npcInfoStages(f)[aq.stage];
        if (!st)
          continue;
        for (const c of Object.values(MONSTER_CONFIG)) {
          if (c.floor !== f)
            continue;
          if (st.type === "field" && (c.zone === "FIELD" || c.zone === "BOTH") && !c.isElite)
            ids.add(c.id);
          if (st.type === "elite" && (c.zone === "DUNGEON" || c.zone === "BOTH") && c.isElite)
            ids.add(c.id);
          if (st.type === "collect" && (c.zone === "FIELD" || c.zone === "BOTH"))
            ids.add(c.id);
        }
      }
    }
    ensureSideState();
    for (const sq of SIDE_QUESTS) {
      const ss = S.player.sideQuests[sq.id];
      if (ss && ss.state === "active" && (S.player.bag[sq.objective.id] || 0) < sq.objective.n && sq.objective.from)
        ids.add(sq.objective.from);
    }
  } catch (e) {}
  return [...ids];
}
function isQuestTargetMonster(m) {
  if (!m || m.hp <= 0 || !m.cfg)
    return false;
  return questMonsterTargetIds().includes(m.cfg.id);
}
function questGuideTarget() {
  if (!S.player)
    return null;
  const tut = tutorialQ0Step();
  if (tut)
    return { targetType: "npc", type: "npc", targetId: tut.kind, kind: tut.kind, scene: "TOWN", floorId: 1, floor: 1, label: tut.npcName || "任務NPC", mark: "!" };
  ensureQuestState();
  const q = currentQuest();
  if (q) {
    const st = S.player.mainQuests[q.floor];
    if (st.state === "available")
      return { targetType: "npc", type: "npc", targetId: q.npcKind, kind: q.npcKind, scene: q.scene, floorId: q.floor, floor: q.floor, label: q.npcName, npcName: q.npcName, mark: "!" };
    if (st.state === "ready") {
      const rk = q.returnKind || q.npcKind;
      return { targetType: "npc", type: "npc", targetId: rk, kind: rk, scene: q.returnScene || q.scene, floorId: q.floor, floor: q.floor, label: q.returnName || q.npcName, npcName: q.returnName || q.npcName, mark: "★" };
    }
    if (st.state === "active") {
      const s = currentStep(q);
      if (s) {
        const talkObj = s.objectives.find((o, oi) => o.type === "TALK_TO_NPC" && questObjectiveProgress(q, o, oi) < questObjectiveTarget(o));
        const npcId = talkObj ? talkObj.npcKind || s.npcKind : null;
        if (npcId)
          return { targetType: "npc", type: "npc", targetId: npcId, kind: npcId, scene: s.scene || talkObj && talkObj.scene || "TOWN", floorId: q.floor, floor: q.floor, label: s.npcName || talkObj && talkObj.npcName || q.npcName, npcName: talkObj && talkObj.npcName || s.npcName || q.npcName, mark: "?" };
        const ids = [];
        let boss = false, upgrade = false;
        s.objectives.forEach((o, oi) => {
          if (questObjectiveProgress(q, o, oi) >= questObjectiveTarget(o))
            return;
          if (o.type === "kill" && o.id)
            ids.push(o.id);
          if (o.type === "collect" && o.from)
            ids.push(o.from);
          if (o.type === "boss")
            boss = true;
          if (o.type === "upgrade")
            upgrade = true;
        });
        if (ids.length)
          return { targetType: "monster", type: "monster", targetId: ids[0], ids, scene: s.scene || "FIELD", floorId: q.floor, floor: q.floor, label: "任務目標怪" };
        if (boss)
          return { targetType: "bossDoor", type: "bossDoor", targetId: "bossDoor", scene: "LABYRINTH", floorId: q.floor, floor: q.floor, label: "領主大門" };
        if (upgrade)
          return { targetType: "npc", type: "npc", targetId: "forge", kind: "forge", scene: "TOWN", floorId: q.floor, floor: q.floor, label: "鐵原凪", mark: "?" };
      }
    }
  }
  ensureNpcInfoState();
  for (let f = 1;f <= 20; f++) {
    const aq = S.player.npcInfoQuests && S.player.npcInfoQuests[f];
    if (aq && aq.state === "active") {
      const st = npcInfoStages(f)[aq.stage];
      if (st)
        return { targetType: "monster", type: "monster", targetId: questMonsterTargetIds()[0] || null, ids: questMonsterTargetIds(), scene: st.type === "elite" ? "LABYRINTH" : "FIELD", floorId: f, floor: f, label: "夜月薰情報委託" };
    }
  }
  ensureSideState();
  for (const sq of SIDE_QUESTS) {
    const ss = S.player.sideQuests[sq.id];
    if (ss && ss.state === "active")
      return { targetType: "monster", type: "monster", targetId: sq.objective.from, ids: [sq.objective.from], scene: "FIELD", floorId: sq.floor, floor: sq.floor, label: "支線《" + sq.title + "》" };
  }
  return null;
}
function _autoObstacle(x, y, excludeKind) {
  for (const d of S.map.decor || []) {
    const r = (d.kind === "stall" || d.kind === "workshop" || d.kind === "building" || d.kind === "lakeHouse" || d.kind === "krumlovHouse" ? 1.15 : d.kind === "furnace" || d.kind === "goldPillar" ? 0.85 : 0) * (d.scale1066 || 1); /* 10-6-6 */
    if (r && Math.hypot(x - d.x, y - d.y) < r)
      return true;
  }
  for (const p of S.map.props || []) {
    if (p.kind === excludeKind)
      continue;
    if (p.kind === "dummy" && Math.hypot(x - p.x, y - p.y) < 0.75)
      return true;
    if (p.kind && p.kind !== "exit" && p.kind !== "town" && p.kind !== "lab" && p.kind !== "portal" && p.kind !== "lost" && Math.hypot(x - p.x, y - p.y) < 0.7)
      return true;
  }
  return false;
}
function autoWalkableCell(cx, cy, excludeKind) {
  const x = cx + 0.5, y = cy + 0.5;
  return cx >= 0 && cy >= 0 && cx < S.map.w && cy < S.map.h && walkable(x, y) && !_autoObstacle(x, y, excludeKind);
}
function findPathAStar(sx, sy, tx, ty, excludeKind) {
  const W = S.map.w, H = S.map.h;
  const start = { x: clamp(Math.floor(sx), 0, W - 1), y: clamp(Math.floor(sy), 0, H - 1) };
  let goal = { x: clamp(Math.floor(tx), 0, W - 1), y: clamp(Math.floor(ty), 0, H - 1) };
  if (!autoWalkableCell(goal.x, goal.y, excludeKind)) {
    let best = null, bd = 1e9;
    for (let r = 1;r <= 4 && !best; r++)
      for (let dy = -r;dy <= r; dy++)
        for (let dx = -r;dx <= r; dx++) {
          const gx = goal.x + dx, gy = goal.y + dy;
          if (autoWalkableCell(gx, gy, excludeKind)) {
            const d = dx * dx + dy * dy;
            if (d < bd) {
              bd = d;
              best = { x: gx, y: gy };
            }
          }
        }
    if (!best)
      return null;
    goal = best;
  }
  if (start.x === goal.x && start.y === goal.y)
    return [{ x: tx, y: ty }];
  const key = (x, y) => y * W + x, open = [], gScore = new Map, came = new Map, closed = new Set;
  const h = (x, y) => {
    const dx = Math.abs(x - goal.x), dy = Math.abs(y - goal.y);
    return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy);
  };
  const push = (node) => {
    open.push(node);
    let i = open.length - 1;
    while (i > 0) {
      const p = i - 1 >> 1;
      if (open[p].f <= open[i].f)
        break;
      [open[p], open[i]] = [open[i], open[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = open[0], last = open.pop();
    if (open.length) {
      open[0] = last;
      let i = 0;
      for (;; ) {
        let l = 2 * i + 1, r = l + 1, m = i;
        if (l < open.length && open[l].f < open[m].f)
          m = l;
        if (r < open.length && open[r].f < open[m].f)
          m = r;
        if (m === i)
          break;
        [open[m], open[i]] = [open[i], open[m]];
        i = m;
      }
    }
    return top;
  };
  gScore.set(key(start.x, start.y), 0);
  push({ x: start.x, y: start.y, f: h(start.x, start.y) });
  const dirs = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  while (open.length) {
    const cur = pop(), ck = key(cur.x, cur.y);
    if (closed.has(ck))
      continue;
    closed.add(ck);
    if (cur.x === goal.x && cur.y === goal.y) {
      const cells = [];
      let k = ck, { x: cx, y: cy } = cur;
      while (k != null) {
        cells.push({ x: cx + 0.5, y: cy + 0.5 });
        const prev = came.get(k);
        if (prev == null)
          break;
        cx = prev % W;
        cy = Math.floor(prev / W);
        k = prev;
      }
      cells.reverse();
      cells.push({ x: tx, y: ty });
      const los = (a, b) => {
        const d = Math.hypot(b.x - a.x, b.y - a.y), steps = Math.max(1, Math.ceil(d / 0.25));
        for (let i = 1;i < steps; i++) {
          const x = a.x + (b.x - a.x) * i / steps, y = a.y + (b.y - a.y) * i / steps;
          if (!walkable(x, y) || _autoObstacle(x, y, excludeKind))
            return false;
        }
        return true;
      };
      const smooth = [cells[0]];
      let i0 = 0;
      while (i0 < cells.length - 1) {
        let j = cells.length - 1;
        while (j > i0 + 1 && !los(cells[i0], cells[j]))
          j--;
        smooth.push(cells[j]);
        i0 = j;
      }
      return smooth.slice(1);
    }
    for (const [dx, dy, cost] of dirs) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!autoWalkableCell(nx, ny, excludeKind))
        continue;
      if (dx && dy && (!autoWalkableCell(cur.x + dx, cur.y, excludeKind) || !autoWalkableCell(cur.x, cur.y + dy, excludeKind)))
        continue;
      const nk = key(nx, ny), ng = (gScore.get(ck) || 0) + cost;
      if (ng < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, ng);
        came.set(nk, ck);
        push({ x: nx, y: ny, f: ng + h(nx, ny) });
      }
    }
  }
  return null;
}
function cancelAutoPath(reason) {
  if (!S.autoPath)
    return false;
  S.autoPath = null;
  if (reason === "manual") {
    S.bannerColor = null;
    S.banner = "\uD83E\uDDED 自動尋路已中斷（手動操作）";
    S.bannerT = 1.6;
  }
  return true;
}
function _ringPoint(cx, cy, r) {
  let best = null, bd = 1e9;
  for (let i = 0;i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (x < 0.7 || y < 0.7 || x > S.map.w - 0.7 || y > S.map.h - 0.7 || !walkable(x, y))
      continue;
    const d = Math.hypot(x - S.player.x, y - S.player.y);
    if (d < bd) {
      bd = d;
      best = { x, y };
    }
  }
  return best || { x: cx, y: cy + r };
}
function startAutoPath() {
  if (!S.player || S.player.dead || S.paused)
    return false;
  if (S.autoPath) {
    cancelAutoPath();
    S.bannerColor = null;
    S.banner = "\uD83E\uDDED 自動尋路已取消";
    S.bannerT = 1.6;
    return "cancelled";
  }
  if (S.player.scene === "LABYRINTH") {
    S.bannerColor = "#ff9a3d";
    S.banner = "\uD83E\uDDED 迷宮戰爭迷霧中無法自動尋路，請自行探索（撤退石階可返回野外）";
    S.bannerT = 3;
    logMsg("system", "迷宮迷霧禁用自動尋路");
    return false;
  }
  if (S.player.scene === "BOSS") {
    S.bannerColor = null;
    S.banner = "\uD83E\uDDED 領主房內無法自動尋路";
    S.bannerT = 2;
    return false;
  }
  const tgt = questGuideTarget();
  if (!tgt || !tgt.targetType) {
    S.bannerColor = null;
    S.banner = "\uD83E\uDDED 目前沒有可導引的任務目標";
    S.bannerT = 2;
    return false;
  }
  if (tgt.targetType === "npc" && (!tgt.targetId || tgt.targetId === "portal")) {
    S.bannerColor = "#ff5c5c";
    S.banner = "\uD83E\uDDED 任務目標資料異常（NPC目標不可為傳送門）";
    S.bannerT = 2.5;
    return false;
  }
  let dest = null, label = tgt.label || "任務目標", excludeKind = null, transit = null, targetProp = null, targetMonster = null;
  const crossFloor = tgt.floorId != null && tgt.floorId !== S.player.floor, crossScene = tgt.scene && tgt.scene !== S.player.scene;
  if (crossFloor || crossScene) {
    const goalDesc = "任務目標「" + (tgt.label || "") + "」在第 " + tgt.floorId + " 層" + ({ TOWN: "城鎮", FIELD: "野外", LABYRINTH: "迷宮", BOSS: "領主房" }[tgt.scene] || tgt.scene || "");
    if (S.player.scene === "TOWN") {
      if (!crossFloor && (tgt.scene === "FIELD" || tgt.scene === "LABYRINTH" || tgt.scene === "BOSS")) {
        const p = S.map.props.find((q) => q.kind === "exit");
        if (!p)
          return false;
        dest = _ringPoint(p.x, p.y, 1.5);
        transit = { targetType: "portal", targetId: "exit", label: "出城光柱（按E前往野外）" };
      } else {
        const p = S.map.props.find((q) => q.kind === "portal");
        if (!p)
          return false;
        dest = _ringPoint(p.x, p.y, 1.8);
        transit = { targetType: "portal", targetId: "portal", label: "第 " + S.player.floor + " 層中央傳送門（按E選擇樓層）" };
      }
    } else if (S.player.scene === "FIELD") {
      if (!crossFloor && tgt.scene === "LABYRINTH") {
        const p = S.map.props.find((q) => q.kind === "lab");
        if (!p)
          return false;
        dest = _ringPoint(p.x, p.y, 1.5);
        transit = { targetType: "portal", targetId: "lab", label: "迷宮入口（按E進入）" };
      } else {
        const p = S.map.props.find((q) => q.kind === "town");
        if (!p)
          return false;
        dest = _ringPoint(p.x, p.y, 1.5);
        transit = { targetType: "portal", targetId: "town", label: "回城傳送陣（按E回城）" };
      }
    }
    if (transit)
      label = transit.label + "，" + goalDesc;
  } else if (tgt.targetType === "npc") {
    const _cands = S.map.props.filter((q) => q.kind === tgt.targetId && q.kind !== "portal" && q.kind !== "exit" && q.kind !== "town" && q.kind !== "lab");
    const p = tgt.npcName && _cands.find((q) => q.name && q.name.includes(tgt.npcName) || q.label && q.label.includes(tgt.npcName)) || _cands[0] || null;
    if (!p) {
      S.autoPath = null;
      S.bannerColor = "#ff5c5c";
      S.banner = "\uD83E\uDDED 目標NPC「" + (tgt.npcName || tgt.label || tgt.targetId) + "」遺失／未生成，已中止導航（不改指傳送門）";
      S.bannerT = 3;
      logMsg("system", "尋路中止：目標NPC未生成 " + tgt.targetId);
      return false;
    }
    targetProp = p;
    excludeKind = tgt.targetId;
    dest = _ringPoint(p.x, p.y, 1.4);
  } else if (tgt.targetType === "monster") {
    const alive = S.monsters.filter((m) => m.hp > 0 && tgt.ids.includes(m.cfg.id));
    if (!alive.length) {
      S.bannerColor = "#ff9a3d";
      S.banner = "\uD83E\uDDED 任務目標怪已清完，重新進出野外可刷新怪物";
      S.bannerT = 3;
      return false;
    }
    let bestM = alive[0], bestC = -1;
    for (const m of alive) {
      const c = alive.filter((o) => Math.hypot(o.x - m.x, o.y - m.y) <= 6).length;
      if (c > bestC || c === bestC && dist(S.player, m) < dist(S.player, bestM)) {
        bestC = c;
        bestM = m;
      }
    }
    targetMonster = alive.reduce((a, m) => dist(S.player, m) < dist(S.player, a) ? m : a, alive[0]);
    dest = _ringPoint(bestM.x, bestM.y, 2.6);
  } else if (tgt.targetType === "bossDoor") {
    S.bannerColor = null;
    S.banner = "\uD83E\uDDED 領主大門在迷宮深處，先前往迷宮入口";
    S.bannerT = 2.5;
    return false;
  }
  if (!dest)
    return false;
  if (transit) {
    if (Math.hypot(dest.x - S.player.x, dest.y - S.player.y) < 0.9) {
      S.bannerColor = "#ffd76a";
      S.banner = "\uD83E\uDDED 已抵達中繼點：" + label + "（尚未抵達任務目標）";
      S.bannerT = 3;
      return true;
    }
  } else if (targetProp) {
    if (dist(S.player, targetProp) <= 1.6) {
      S.bannerColor = "#3ddc5a";
      S.banner = "\uD83E\uDDED 已在任務目標附近：" + label + "（按E對話）";
      S.bannerT = 2.5;
      return true;
    }
  } else if (targetMonster) {
    if (dist(S.player, targetMonster) <= 2.6) {
      S.bannerColor = "#3ddc5a";
      S.banner = "\uD83E\uDDED 已在任務目標附近：" + label;
      S.bannerT = 2.5;
      return true;
    }
  }
  const path = findPathAStar(S.player.x, S.player.y, dest.x, dest.y, excludeKind);
  if (!path || !path.length) {
    S.bannerColor = "#ff5c5c";
    S.banner = "\uD83E\uDDED 找不到可達路徑，請手動移動一段再試";
    S.bannerT = 2.5;
    return false;
  }
  S.autoPath = {
    path,
    i: 0,
    label,
    dest,
    excludeKind,
    stuckT: 0,
    lastX: S.player.x,
    lastY: S.player.y,
    replans: 0,
    targetType: tgt.targetType,
    targetId: tgt.targetId,
    floorId: tgt.floorId,
    isTransit: !!transit,
    transitLabel: transit ? transit.label : null
  };
  S.bannerColor = "#ffd76a";
  S.banner = "\uD83E\uDDED 自動尋路前往：" + label + "（WASD/搖桿可中斷）";
  S.bannerT = 2.5;
  logMsg("system", "自動尋路：" + label);
  return true;
}
function updateAutoPath(dt) {
  const ap = S.autoPath;
  if (!ap)
    return false;
  if (S.player.dead || S.paused) {
    S.autoPath = null;
    return false;
  }
  const wp = ap.path[ap.i];
  if (!wp) {
    S.autoPath = null;
    return false;
  }
  const dx = wp.x - S.player.x, dy = wp.y - S.player.y, d = Math.hypot(dx, dy);
  if (d < (ap.i >= ap.path.length - 1 ? 0.12 : 0.28)) {
    ap.i++;
    if (ap.i >= ap.path.length) {
      S.autoPath = null;
      if (!ap.isTransit && ap.targetType === "npc") {
        const _p = (S.map.props || []).find((q) => q.kind === ap.targetId && q.kind !== "portal");
        if (!_p || dist(S.player, _p) > 2.2) {
          S.bannerColor = "#ff5c5c";
          S.banner = "\uD83E\uDDED 目標NPC「" + ap.label + "」遺失／未在附近，已中止導航（不改指傳送門）";
          S.bannerT = 3;
          logMsg("system", "尋路抵達複核失敗：" + ap.targetId);
          return true;
        }
      }
      S.bannerColor = "#3ddc5a";
      S.banner = (ap.isTransit ? "\uD83E\uDDED 已抵達中繼點：" : "\uD83E\uDDED 已抵達任務目標：") + ap.label + (ap.isTransit ? "（尚未抵達任務目標）" : "");
      S.bannerT = 2.5;
      logMsg("system", "自動尋路抵達：" + ap.label);
      return true;
    }
    return true;
  }
  const sp = getComputedStats().moveSpeed * (S.player.scene === "TOWN" ? 2 : 1);
  S.player.face = Math.atan2(dy, dx);
  moveEntity(S.player, dx / d * Math.min(d, sp * dt), dy / d * Math.min(d, sp * dt));
  ap.stuckT += dt;
  if (ap.stuckT > 2.5) {
    const moved = Math.hypot(S.player.x - ap.lastX, S.player.y - ap.lastY);
    ap.stuckT = 0;
    ap.lastX = S.player.x;
    ap.lastY = S.player.y;
    if (moved < 0.15) {
      if (ap.replans < 1) {
        ap.replans++;
        const p2 = findPathAStar(S.player.x, S.player.y, ap.dest.x, ap.dest.y, ap.excludeKind);
        if (p2 && p2.length) {
          ap.path = p2;
          ap.i = 0;
          return true;
        }
      }
      S.autoPath = null;
      S.bannerColor = "#ff9a3d";
      S.banner = "\uD83E\uDDED 自動尋路受阻已停止，請手動移動";
      S.bannerT = 2.5;
      return false;
    }
  }
  return true;
}
function questTarget(q) {
  const st = S.player.mainQuests[q.floor];
  const mk = (id, scene, mark) => ({ targetType: "npc", targetId: id, kind: id, scene, floorId: q.floor, floor: q.floor, mark });
  if (st.state === "available")
    return mk(q.npcKind, q.scene, "!");
  if (st.state === "ready")
    return mk(q.returnKind || q.npcKind, q.returnScene || q.scene, "★");
  if (st.state === "active") {
    const s = currentStep(q);
    if (s) {
      const talkObj = s.objectives.find((o) => o.type === "TALK_TO_NPC");
      const id = s.npcKind || talkObj && talkObj.npcKind;
      if (id)
        return mk(id, s.scene || talkObj && talkObj.scene, "?");
    }
  }
  return null;
}
function updateQuestMarkers() {
  if (!S.map || !S.map.props)
    return;
  ensureQuestState();
  ensureStoryState();
  const _tut = tutorialQ0Step();
  if (_tut) {
    const here = S.player.floor === 1 && S.player.scene === "TOWN";
    for (const p of S.map.props)
      p.questMark = here && p.kind === _tut.kind && p.kind !== "portal" ? "!" : null;
    S.guideTargetKind = here ? _tut.kind : null;
    return null;
  }
  const q = currentQuest();
  const tgt = q ? questTarget(q) : null;
  for (const p of S.map.props) {
    p.questMark = null;
    if (tgt && p.kind !== "portal" && p.kind === tgt.targetId && S.player.scene === tgt.scene) /* 3-6-10 跨層同名NPC也標★/!/？ */
      p.questMark = tgt.mark;
    else if (findStoryScriptForProp(p))
      p.questMark = "✦";
  }
  S.guideTargetKind = tgt && S.player.scene === tgt.scene ? tgt.targetId : null; /* 3-6-10 跨層尋路指向同名NPC */
  return q;
}
function claimQuestReward(q) {
  const st = S.player.mainQuests[q.floor];
  if (st.state === "done" || st.rewarded || st._claiming)
    return false;
  st._claiming = true;
  st.rewarded = true;
  st.state = "done";
  SoundSynth.playLevelUp();
  st.step = questSteps(q).length;
  const _mainRewardCol= questRewardCol(q);
  S.player.col += _mainRewardCol;
  logMsg("system", "主線獎勵：" + _mainRewardCol+ " 金幣");
  if (q.rewardChar)
    unlockChar(q.rewardChar, "主線《" + q.title + "》完成");
  if (q.rewardItem)
    grantQuestRewardItem(q.rewardItem, "主線《" + q.title + "》");
  if (q.rewardFlag === "dualBlades")
    S.player.dualBlades = true;
  if (q.rewardFlag === "npcInfoIntel")
    S.player.npcInfoUnlocked = true;
  if (q.rewardFlag === "heroTitle") {
    S.player.title = "前線緋紅誓約英雄";
    S.player.cleared = true;
    S.sakuraRainT = Math.max(S.sakuraRainT, 8);
  }
  if (q.rewardFlag === "blackBladePlus20") {
    S.player.blackBladePlus20 = true;
    if (!(S.player.bag.WPN_BLACK_BLADE > 0 || S.player.equip.WEAPON === "WPN_BLACK_BLADE"))
      addItem("WPN_BLACK_BLADE", 1);
    logMsg("system", "神劍《暗影之刃》完成，強化上限開放至 +20");
  }
  if (q.rewardFlag === "starburst16") {
    S.player.starburst16 = true;
    S.player.dualBlades = true;
    logMsg("system", "波琳覺醒《黑刀・破界連斬（16連斬完全體）》");
  }
  if (q.rewardFlag === "liberatorTitle") {
    S.player.title = "黑塔守護者";
    S.player.cleared = true;
    S.player.endingSeen = true;
    S.sakuraRainT = Math.max(S.sakuraRainT, 12);
    showPanel('<h2>\uD83C\uDF38 通關結局</h2><p>黑咲玲奈再度現身，微笑著宣告：</p><p>「契約履行完畢，先鋒者。二十層樓層試煉全數通過——黑塔的權限，自今日起與你們共享。」</p><p>全城煙火與櫻花雨中，你獲得稱號《黑塔守護者》！</p><button data-close="1">迎接和平的世界</button>');
    { const _dc1046 = document.querySelector("[data-close]"); if (_dc1046) _dc1046.onclick = closePanel; } /* 10-4-6 B5：空值守門，pageerror=0 */
  }
  if (q.floor === 3 && !ensureTeamState()) {
    S.player.teamUnlocked = true;
    logMsg("system", "F3 記憶守護者後組隊/換位開放");
  }
  st.chapterId = null;
  delete st._claiming;
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function _questExtra(p) {
  return p.kind === "squad" ? [{ label: "\uD83D\uDC65 開啟小隊編制所", fn: () => openSquad() }] : p.kind === "npc_info" ? [{ label: "\uD83D\uDDDE️ 夜月薰情報委託", fn: () => openNpcInfoIntel() }] : p.kind === "shopItem" ? [{ label: "\uD83D\uDED2 開啟道具商店", fn: () => openItemShop("buy") }] : p.kind === "shopEquip" ? [{ label: "⚔️ 開啟武具商店", fn: () => openEquipShop("buy") }] : p.kind === "forge" ? [{ label: "\uD83D\uDD28 開啟鍛造工坊", fn: () => openForge("upgrade") }] : [];
}
function questInteract(p) {
  ensureQuestState();
  const q = currentQuest();
  if (!q)
    return false;
  const st = S.player.mainQuests[q.floor];
  if (S.player.floor !== q.floor) { /* 3-6-10 跨層:僅接取/回報/對話目標同名NPC可互動(如第5層找白鳥奏回報第4層主線),其餘仍擋 */
    const _s3610 = st.state === "active" ? currentStep(q) : null;
    const _talk3610 = _s3610 && (_s3610.npcKind || ((_s3610.objectives || []).find((o) => o.type === "TALK_TO_NPC") || {}).npcKind);
    const _ok3610 = (st.state === "available" && p.kind === q.npcKind) ||
      (st.state === "ready" && p.kind === (q.returnKind || q.npcKind)) ||
      (st.state === "active" && _talk3610 && p.kind === _talk3610);
    if (!_ok3610)
      return false;
  }
  const extra = _questExtra(p);
  if (st.state === "available" && p.kind === q.npcKind) /* 3-7-12 接取不綁場景,同kind任意場景可推進防卡關 */ {
    const lines = q.acceptLines && q.acceptLines.length ? q.acceptLines : [q.npcName + "：「" + q.accept + "」"];
    lines.forEach((l) => logMsg("npc", l));
    openStoryModal("【主線】《" + q.title + "》", lines.join("<br>") + "<br><br>故事流程：" + questSteps(q).map((s) => "【" + s.title + "】").join(" ➔ ") + "<br>獎勵：" + questRewardCol(q) + " 金幣、" + q.rewardNote, [{ label: "✨ 接取任務", fn: () => {
      st.state = "active";
      st.step = 0;
      syncQuestProgress(q, false);
      updateQuestMarkers();
      updatePatch6UI();
      save(true);
      const s = currentStep(q);
      S.bannerColor = null;
      S.banner = "【主線接取】《" + q.title + "》" + (s ? " 步驟 1/" + questSteps(q).length + "【" + s.title + "】" + s.label : "（可直接回報）");
      S.bannerT = 4;
      logMsg("system", "接取主線《" + q.title + "》");
    } }, ...extra], p.kind, { lines, commission: { name: "第 " + q.floor + " 層主線《" + q.title + "》（" + questSteps(q).length + " 章）", objective: questSteps(q).map((s) => "【" + s.title + "】").join(" ➔ "), reward: questRewardCol(q) + " 金幣、" + q.rewardNote } });
    return true;
  }
  if (st.state === "active") {
    const s = currentStep(q);
    if (s && s.type === "TALK_TO_NPC" && p.kind === s.npcKind) /* 3-7-12 對話目標不綁場景(Q6_9城鎮緹娜也可推進) */ {
      const lines = s.dialogue && s.dialogue.length ? s.dialogue : [s.npcName + "：「……」"];
      lines.forEach((l) => logMsg("npc", l));
      openStoryModal("【主線對話】《" + s.title + "》", lines.join("<br>"), [{ label: "\uD83D\uDCAC 完成對話，推進劇情", fn: () => {
        st.counts[st.step + ":0"] = 1;
        syncQuestProgress(q, true);
        updateQuestMarkers();
        updatePatch6UI();
        save(true);
      } }, ...extra], p.kind, { lines });
      return true;
    }
    if (s && s.npcKind && p.kind === s.npcKind) {
      openStoryModal("【主線進行中】《" + s.title + "》", (s.npcName || q.npcName) + "：「任務還沒完成喔——" + questStepText(q) + "」", [{ label: "知道了，繼續冒險", fn: () => {} }, ...extra], p.kind);
      return true;
    }
    if (p.kind === q.npcKind) {
      openStoryModal("【主線進行中】《" + q.title + "》", q.npcName + "：「任務還沒完成喔——目前進度：" + questStepText(q) + "」", [{ label: "知道了，繼續冒險", fn: () => {} }, ...extra], p.kind);
      return true;
    }
    return false;
  }
  if (st.state === "ready" && p.kind === (q.returnKind || q.npcKind)) /* 3-7-12 回報不綁場景 */ {
    const lines = q.completeLines && q.completeLines.length ? q.completeLines : [q.npcName + "：「" + q.complete + "」"];
    lines.forEach((l) => logMsg("npc", l));
    openStoryModal("【主線完成】《" + q.title + "》", lines.join("<br>") + "<br><br>獎勵：" + questRewardCol(q) + " 金幣、" + q.rewardNote, [{ label: "\uD83C\uDF81 完成並領獎", fn: () => {
      if (claimQuestReward(q)) {
        S.bannerColor = "#ffd76a";
        S.banner = "【主線完成】《" + q.title + "》獎勵已入帳！";
        S.bannerT = 4;
      }
    } }, ...extra], p.kind, { lines, commission: { name: "第 " + q.floor + " 層主線《" + q.title + "》結算", objective: "目標已達成，向 " + (q.returnName || q.npcName) + " 回報", reward: questRewardCol(q) + " 金幣、" + q.rewardNote } });
    return true;
  }
  return false;
}
function _gmFillStep(q, si) {
  const st = S.player.mainQuests[q.floor];
  const s = questSteps(q)[si];
  if (!s)
    return;
  s.objectives.forEach((o, oi) => {
    if (o.type === "TALK_TO_NPC")
      st.counts[si + ":" + oi] = 1;
    else if (o.type === "kill" || o.type === "upgrade")
      st.counts[si + ":" + oi] = o.n;
    else if (o.type === "collect" && (S.player.bag[o.id] || 0) < o.n)
      addItem(o.id, o.n - (S.player.bag[o.id] || 0));
    else if (o.type === "boss") {
      S.player.bossCleared = S.player.bossCleared || {};
      S.player.bossCleared[o.floor] = true;
      st.counts[si + ":" + oi] = 1; /* 3-6-12 GM推進同步計數 */
      S.player.unlocked = Math.max(S.player.unlocked, Math.min(CONFIG.MAX_FLOOR, o.floor + 1));
    }
  });
}
function gmAdvanceQuestStep() {
  if (!dvGmEnabled()) return false; /* STEP7 正式版封鎖 */
  ensureQuestState();
  const q = currentQuest();
  if (!q) {
    S.bannerColor = null;
    S.banner = "主線已全數完成";
    S.bannerT = 3;
    return false;
  }
  const st = S.player.mainQuests[q.floor];
  if (st.state === "available") {
    st.state = "active";
    st.step = 0;
    syncQuestProgress(q, false);
    S.bannerColor = "#ffd76a";
    S.banner = "⏭ 接取主線《" + q.title + "》";
    S.bannerT = 3.5;
  } else if (st.state === "active") {
    const s = currentStep(q);
    _gmFillStep(q, st.step);
    if (s && s.type === "BOSS")
      syncQuestProgress(q, true);
    else
      syncQuestProgress(q, true);
    S.bannerColor = "#ffd76a";
    S.banner = "⏭ 推進主線《" + q.title + "》" + (st.state === "ready" ? "（可回報結算）" : " 步驟 " + (st.step + 1) + "/" + questSteps(q).length);
    S.bannerT = 3.5;
  } else if (st.state === "ready") {
    claimQuestReward(q);
    S.bannerColor = "#ffd76a";
    S.banner = "⏭ 結算主線《" + q.title + "》獎勵已入帳";
    S.bannerT = 3.5;
  }
  logMsg("system", "GM 推進主線《" + q.title + "》至 " + st.state + " step " + st.step);
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function gmCompleteQuest() {
  if (!dvGmEnabled()) return false; /* STEP7 正式版封鎖 */
  ensureQuestState();
  const q = currentQuest();
  if (!q) {
    S.bannerColor = null;
    S.banner = "主線已全數完成";
    S.bannerT = 3;
    return false;
  }
  const st = S.player.mainQuests[q.floor];
  questSteps(q).forEach((s, si) => _gmFillStep(q, si));
  st.step = questSteps(q).length;
  st.state = "ready";
  const ok = claimQuestReward(q);
  S.bannerColor = "#ffd76a";
  S.banner = "⏩ 一鍵完成主線《" + q.title + "》";
  S.bannerT = 4;
  logMsg("system", "GM 一鍵完成主線《" + q.title + "》");
  return ok;
}
function ensureTutorialQ0() {
  const p = S.player;
  if (!p)
    return null;
  if (!p.tutorialQ0 || typeof p.tutorialQ0 !== "object") {
    const veteran = p.hasSeenIntro || p.hasSeenGuide || p.level > 1 || (p.kills || 0) > 0 || p.floor > 1 || p.bossCleared && Object.keys(p.bossCleared).length;
    p.tutorialQ0 = { step: veteran ? 4 : 0, done: !!veteran, skipped: false, rewarded: veteran ? { start: true, equip: true, forge: true } : {}, talked: {} };
  }
  p.tutorialQ0.rewarded = p.tutorialQ0.rewarded || {};
  p.tutorialQ0.talked = p.tutorialQ0.talked || {};
  return p.tutorialQ0;
}
function tutorialQ0Step() {
  const t = ensureTutorialQ0();
  return !t || t.done || t.step >= 4 ? null : TUTORIAL_Q0.steps[t.step];
}
function tutorialQ0Text() {
  const s = tutorialQ0Step();
  return s ? "【新手教學 " + s.id + "】《" + s.title + "》" + s.label : null;
}
function _tutBanner(txt) {
  S.bannerColor = "#ffd76a";
  S.banner = txt;
  S.bannerT = 4;
  logMsg("system", txt);
}
function startTutorialQ0() {
  const t = ensureTutorialQ0();
  if (!t || t.done)
    return false;
  if (!t.rewarded.start) {
    t.rewarded.start = true;
    S.player.col += TUTORIAL_Q0.startCol;
    logMsg("system", "系統贈送啟動資金 " + TUTORIAL_Q0.startCol+ " 金幣");
  }
  S.guideTargetKind = TUTORIAL_Q0.steps[t.step].kind;
  const skip = document.getElementById("guideSkip");
  if (skip) {
    skip.hidden = false;
    skip.textContent = "⏭️ 跳過教學";
  }
  _tutBanner("【新手教學 Q0_1】《補給的準備》找千尋屋小春購買 1 瓶初級回復藥水");
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function _tutAdvance() {
  const t = ensureTutorialQ0();
  t.step++;
  if (t.step >= 4) {
    t.done = true;
    S.guideTargetKind = null;
    const sk = document.getElementById("guideSkip");
    if (sk)
      sk.hidden = true;
    _tutBanner("【新手教學完成】前往找白鳥奏接取第 1 層主線 Q1_1");
  } else {
    S.guideTargetKind = TUTORIAL_Q0.steps[t.step].kind;
    const s = TUTORIAL_Q0.steps[t.step];
    _tutBanner("【新手教學 " + s.id + "】《" + s.title + "》" + s.label);
  }
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function tutorialOnBuy(id) {
  const t = ensureTutorialQ0();
  if (!t || t.done || t.step !== 0 || id !== "POTION_HP_SMALL")
    return false;
  logMsg("system", "Q0_1 完成：已親手購買初級回復藥水");
  return _tutAdvance();
}
function tutorialOnEquip() {
  const t = ensureTutorialQ0();
  if (!t || t.done || t.step !== 1)
    return false;
  if (S.player.equip.WEAPON === "WPN_STEEL_SWORD" && S.player.equip.ARMOR === "ARMOR_CLOTH_TUNIC") {
    logMsg("system", "Q0_2 完成：新手布衣與精鋼長劍已穿戴");
    return _tutAdvance();
  }
  return false;
}
function tutorialOnUpgrade() {
  const t = ensureTutorialQ0();
  if (!t || t.done || t.step !== 2)
    return false;
  if (weaponUpgradeLv() >= 1) {
    logMsg("system", "Q0_3 完成：武器已強化至 +" + weaponUpgradeLv());
    return _tutAdvance();
  }
  return false;
}
function tutorialBankruptcyGuard() {
  const t = ensureTutorialQ0();
  if (!t || t.done)
    return 0;
  let granted = 0;
  if (t.step === 0) {
    const price = ITEM_CONFIG.POTION_HP_SMALL.price;
    if (S.player.col < price) {
      granted = price - S.player.col;
      S.player.col += granted;
      logMsg("system", "【教學保底】千尋屋小春先賒你 " + granted + " 金幣，買藥水的錢湊齊了");
    }
  }
  if (t.step === 2 && weaponUpgradeLv() < 1) {
    const cost = UPGRADE_CONFIG.tiers[0].colCost;
    if (S.player.col < cost) {
      granted = cost - S.player.col;
      S.player.col += granted;
      logMsg("system", "【教學保底】鐵原凪免除差額 " + granted + " 金幣，強化費用湊齊了");
    }
    if ((S.player.bag.BOAR_TUSK || 0) < UPGRADE_CONFIG.tiers[0].matCount && t.rewarded.forge) {
      addItem("BOAR_TUSK", UPGRADE_CONFIG.tiers[0].matCount - (S.player.bag.BOAR_TUSK || 0));
      logMsg("system", "【教學保底】鐵原凪補上野豬獠牙，材料湊齊了");
    }
  }
  if (granted)
    save(true);
  return granted;
}
function tutorialInteract(p) {
  const t = ensureTutorialQ0();
  if (!t || t.done)
    return false;
  const s = TUTORIAL_Q0.steps[t.step];
  if (!s || p.kind !== s.kind)
    return false;
  tutorialBankruptcyGuard();
  if (t.step === 0) {
    openStoryModal("【新手教學 Q0_1】《補給的準備》", "千尋屋小春：「還沒買到『初級回復藥水』嗎？點擊下方按鈕打開補給站選購一瓶吧！（持有 " + S.player.col + " 金幣）」", [{ label: "✨ 接取任務", fn: () => openItemShop("buy") }], "shopItem", { commission: { name: "Q0_1【補給的準備】", objective: "親手購買 1 瓶「初級回復藥水」", reward: "啟動資金 200 金幣（已發放）" } });
    return true;
  }
  if (t.step === 1) {
    if (!t.rewarded.equip) {
      t.rewarded.equip = true;
      t.talked.equip = true;
      addItem("ARMOR_CLOTH_TUNIC", 1);
      addItem("WPN_STEEL_SWORD", 1);
      save(true);
    }
    openStoryModal("【新手教學 Q0_2】《武裝的整備》", "鍛冶屋柚葉：「新手布衣和精鋼長劍都給你了——打開雙人裝備（G鍵），點隊長的武器與防具格，把兩件裝備親手穿戴上去，別光著身子出城！」", [{ label: "✨ 接取任務", fn: () => {
      if (typeof window !== "undefined" && window.__openEquip)
        window.__openEquip();
    } }], "shopEquip", { commission: { name: "Q0_2【武裝的整備】", objective: "打開雙人裝備（G）穿戴新手布衣與精鋼長劍", reward: "新手布衣＋精鋼長劍（已贈送）" } });
    return true;
  }
  if (t.step === 2) {
    if (!t.rewarded.forge) {
      t.rewarded.forge = true;
      t.talked.forge = true;
      addItem("BOAR_TUSK", 2);
      S.player.col += TUTORIAL_Q0.forgeCol;
      save(true);
      tutorialBankruptcyGuard();
    }
    openStoryModal("【新手教學 Q0_3】《鍛造的奧秘》", "鐵原凪：「野豬獠牙和 金幣 都齊了——打開鐵匠鋪，親手把武器強化到 +1，敲一次你就懂了！（持有 " + S.player.col + " 金幣）」", [{ label: "✨ 接取任務", fn: () => openForge("upgrade") }], "forge", { commission: { name: "Q0_3【鍛造的奧秘】", objective: "親手將武器強化至 +1", reward: "野豬獠牙 x2＋150 金幣（已贈送）" } });
    return true;
  }
  if (t.step === 3) {
    openStoryModal("【新手教學 Q0_4】《踏上冒險之路》", "白鳥奏：「補給、武裝、鍛造——你已經是個合格的先鋒者了。第 1 層主線 Q1_1，正式交給你！」", [{ label: "\uD83C\uDF81 完成並領獎", fn: () => {
      _tutAdvance();
    } }], "squad", { commission: { name: "Q0_4【踏上冒險之路】", objective: "向白鳥奏報到，正式接取第 1 層主線 Q1_1", reward: "新手教學完成，開啟主線" } });
    return true;
  }
  return false;
}
function skipTutorialQ0() {
  const t = ensureTutorialQ0();
  if (!t || t.done)
    return false;
  if (!t.rewarded.start) {
    t.rewarded.start = true;
    S.player.col += TUTORIAL_Q0.startCol;
  }
  if (!t.rewarded.equip) {
    t.rewarded.equip = true;
    if (S.player.equip.WEAPON !== "WPN_STEEL_SWORD" && !(S.player.bag.WPN_STEEL_SWORD > 0))
      addItem("WPN_STEEL_SWORD", 1);
    if (S.player.equip.ARMOR !== "ARMOR_CLOTH_TUNIC" && !(S.player.bag.ARMOR_CLOTH_TUNIC > 0))
      addItem("ARMOR_CLOTH_TUNIC", 1);
  }
  if (!t.rewarded.forge) {
    t.rewarded.forge = true;
    addItem("BOAR_TUSK", 2);
    S.player.col += TUTORIAL_Q0.forgeCol;
  }
  if ((S.player.bag.POTION_HP_SMALL || 0) < 1)
    addItem("POTION_HP_SMALL", 1);
  t.step = 4;
  t.done = true;
  t.skipped = true;
  S.guideTargetKind = null;
  if (S.map && S.map.props)
    for (const p of S.map.props)
      p.questMark = null;
  const sk = document.getElementById("guideSkip");
  if (sk)
    sk.hidden = true;
  _tutBanner("已跳過教學，全套新手獎勵已發放——找白鳥奏接取 Q1_1");
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function ensureStoryState() {
  const p = S.player;
  if (!p)
    return null;
  p.storyReadFlags = p.storyReadFlags && typeof p.storyReadFlags === "object" && !Array.isArray(p.storyReadFlags) ? p.storyReadFlags : {};
  p.storyFlags = p.storyFlags && typeof p.storyFlags === "object" && !Array.isArray(p.storyFlags) ? p.storyFlags : {};
  for (const k of Object.keys(p.storyReadFlags))
    if (!STORY_SCRIPTS.some((s) => s.id === k))
      delete p.storyReadFlags[k];
  /* 3-7-3 旗標拼字整理：新舊雙寫 alias，舊存檔不遺失 */
  const _flagAlias373 = [["shopkeepere_potions","shopkeeper_potions"],["shopkeepere_market","shopkeeper_market"],["side_shopkeepere","side_shopkeeper"],["npc_npc_guide_hairpin","npc_guide_hairpin"],["resident_paladin","resident_partner_guide"],["partner_paladin","partner_guide_bond"]];
  for (const [a,b] of _flagAlias373) if (p.storyFlags[a] || p.storyFlags[b]) { p.storyFlags[a]=true; p.storyFlags[b]=true; }
  return p;
}
function _storyFlagOn(f) {
  ensureStoryState();
  return !!(S.player.storyFlags[f] || S.player[f]);
}
function storyScriptAvailable(s, p) {
  if (!s || !S.player)
    return false;
  ensureStoryState();
  if (S.player.storyReadFlags[s.id])
    return false;
  const tr = s.trigger;
  if (p) {
    if (p.kind !== tr.targetId || p.kind === "portal")
      return false;
    if (tr.notProxy && p.proxy)
      return false;
  }
  if (tr.floorMode === "min") {
    if (S.player.floor < tr.floorId)
      return false;
  } else if (S.player.floor !== tr.floorId)
    return false;
  if (tr.scene && S.player.scene !== tr.scene)
    return false;
  if (tr.requireBoss && !(S.player.bossCleared && S.player.bossCleared[tr.requireBoss]))
    return false;
  for (const f of tr.requireFlags || [])
    if (!_storyFlagOn(f))
      return false;
  if (tr.requirePartner && !(S.player.leaderId === tr.requirePartner || S.player.partnerId === tr.requirePartner || (S.player.unlockedChars || []).includes(tr.requirePartner)))
    return false;
  if (tr.requireUnlocked && !(S.player.unlockedChars || []).includes(tr.requireUnlocked))
    return false;
  return true;
}
function findStoryScriptForProp(p) {
  if (!p || p.kind === "portal")
    return null;
  return STORY_SCRIPTS.find((s) => storyScriptAvailable(s, p)) || null;
}
function storyReadCount() {
  ensureStoryState();
  return Object.keys(S.player.storyReadFlags).length;
}
function _finishStoryScript(s, extraFlags) {
  ensureStoryState();
  S.player.storyReadFlags[s.id] = true;
  for (const f of s.setFlags || [])
    S.player.storyFlags[f] = true;
  for (const f of extraFlags || [])
    if (f)
      S.player.storyFlags[f] = true;
  logMsg("system", "劇情《" + s.title + "》已完成（" + storyReadCount() + "/" + STORY_SCRIPTS.length + "）");
  updateQuestMarkers();
  updatePatch6UI();
  save(true);
  return true;
}
function playStoryScript(id, p) {
  const s = STORY_SCRIPTS.find((x) => x.id === id);
  if (!s)
    return false;
  if (S.gateWarnOpen)
    return false;
  if (p && !storyScriptAvailable(s, p))
    return false;
  if (!p && S.player.storyReadFlags[s.id])
    return false;
  const title = "\uD83D\uDCD6【劇情】《" + s.title + "》";
  if (s.choice) {
    const buttons = s.choice.options.map((o) => ({ label: o.label, fn: () => {
      openStoryModal(title, (o.reply || []).join("<br>"), [{ label: "完成劇情", fn: () => _finishStoryScript(s, [o.setFlag]) }], s.speaker, { lines: o.reply || [] });
    } }));
    openStoryModal(title, s.lines.concat([s.choice.prompt]).join("<br>"), buttons, s.speaker, { lines: s.lines.concat([s.choice.prompt]) });
  } else {
    openStoryModal(title, s.lines.join("<br>"), [{ label: "完成劇情", fn: () => _finishStoryScript(s) }], s.speaker, { lines: s.lines });
  }
  return true;
}
function tryStoryScript(p) {
  if (S.gateWarnOpen)
    return false;
  const s = findStoryScriptForProp(p);
  return s ? playStoryScript(s.id, p) : false;
}
function ensureEquipSlots(p) {
  if (!p)
    return p;
  const eq = p.equip || p;
  for (const sl of ["WEAPON", "OFFHAND", "HELM", "ARMOR", "GLOVES", "BOOTS"])
    if (!(sl in eq))
      eq[sl] = null;
  if (p.upgrades)
    for (const sl of ["WEAPON", "OFFHAND", "HELM", "ARMOR", "GLOVES", "BOOTS"])
      delete p.upgrades[sl];
  return p;
}
function forgeEquipOf(who) {
  if (!S.player)
    return null;
  if (who === "partner") {
    if (!S.player.partnerId)
      return null;
    ensureCharStates();
    const cs = S.player.charStates[S.player.partnerId];
    if (!cs.equip)
      cs.equip = { WEAPON: null, ARMOR: null, ACCESSORY: null };
    ensureEquipSlots(cs.equip);
    return cs.equip;
  }
  ensureEquipSlots(S.player);
  return S.player.equip;
}
function forgeMaxLv(slot, id) {
  return slot === "WEAPON" ? weaponMaxUpgradeLv(id) : RARITY_TIERS[rarityOfItem(id)].maxUpgrade;
}
function forgeUpgradeSlot(who, slot, useProtect, rand) {
  const eq = forgeEquipOf(who);
  if (!eq)
    return { ok: false, reason: "no-char" };
  const id = eq[slot];
  if (!id)
    return { ok: false, reason: "empty-slot" };
  S.player.upgrades = S.player.upgrades || {};
  const lv = getUpgradeLv(who, slot, id), max = forgeMaxLv(slot, id);
  if (lv >= max)
    return { ok: false, reason: "max", lv, max, itemId: id };
  const tier = forgeTierFor(id, lv + 1);
  if (!tier)
    return { ok: false, reason: "max", lv, max, itemId: id };
  if (S.player.col < tier.colCost)
    return { ok: false, reason: "col", lv, itemId: id, need: tier.colCost, have: S.player.col };
  if ((S.player.bag[tier.reqMat] || 0) < tier.matCount)
    return { ok: false, reason: "mat", lv, itemId: id, need: tier.matCount, have: S.player.bag[tier.reqMat] || 0, matId: tier.reqMat };
  if (useProtect && (S.player.bag.PROTECT_STONE || 0) + (S.player.bag.MAT_REFORGE_EMBRYO || 0) <= 0)
    return { ok: false, reason: "protect", lv, itemId: id };
  S.player.col -= tier.colCost;
  addItem(tier.reqMat, -tier.matCount);
  const r = rand == null ? Math.random() : rand;
  let success = false, down = false, protectUsed = false;
  if (r < tier.successRate) {
    success = true;
    setUpgradeLv(who, slot, id, lv + 1);
    S.banner = "強化成功！" + ITEM_CONFIG[id].name + " +" + (lv + 1);
  } else if (useProtect && !tier.noDowngrade) {
    const _protectId = (S.player.bag.PROTECT_STONE || 0) > 0 ? "PROTECT_STONE" : "MAT_REFORGE_EMBRYO";
    addItem(_protectId, -1);
    protectUsed = true;
    S.banner = "強化失敗，" + ITEM_CONFIG[_protectId].name + "抵銷降級（維持 +" + lv + "）";
  } else if (tier.noDowngrade) {
    S.banner = "強化失敗，維持 +" + lv + "（高階不降級" + (useProtect ? "，保護石未消耗" : "") + "）";
  } else if (lv > 0) {
    setUpgradeLv(who, slot, id, lv - 1);
    down = true;
    S.banner = "強化失敗，降至 +" + (lv - 1);
  } else
    S.banner = "強化失敗，維持 +0";
  S.bannerColor = null;
  S.bannerT = 3;
  if (typeof window !== "undefined")
    window._forgeMsg = S.banner;
  questOnUpgrade();
  tutorialOnUpgrade();
  syncCharState();
  save(true);
  if (typeof localStorage !== "undefined" && localStorage.getItem("bbh_manual_save_v1"))
    save(true, true);
  achEvent("forge", { down: down, protectUsed: protectUsed, lv: getUpgradeLv(who, slot, id), max: max });
  return { ok: true, success, down, protectUsed, lv: getUpgradeLv(who, slot, id), max, itemId: id, slot, who, matId: tier.reqMat, matCount: tier.matCount, colCost: tier.colCost };
}

export { ensureNewYear35, newYearEquipped35, newYearHint35, placeXiaofeiQuest35, openXiaofeiMerchant35, openXiaofeiQuest35, openXiaofeiTeaser36, openNyMemorial36, openNyPray361, resetDuduHome35, assassinCount220, assassinCfg220, spawnAssassins220, enterChestRoom220, exitChestRoom220, checkChestRoom220, ensureDudu220, updateDudu220, meow220, clickDudu220, duduStage375, duduLabel375, openDudu375, DUDU375_LINES, ensureBlackcat376, openBlackcat376, blackcatOnKill376, placeDualChest376, openDualChest376, triggerMimic376, checkMimic376, resetMimic376, blackcatState376, BLACKCAT376_LINES, updateNpcWander31, vfxForSkill, spawnSkillVfx, weaponGlowColor, weaponMaxUpgradeLv, updateVfx, weaponType, leader, equipOfChar, signatureActive, activeSignatures, skillDamageMult, equipPower, isUpgradeEquip, itemDesc, healFullParty, bossReqLevel, partnerMaxHp, ensureTeamState, TEAM_LOCK_TEXT, unlockChar, syncPartner, ensureCharStates, syncCharState, _preferredWeaponId, trySwap, tryUlt, partnerPathStep, updatePartner, partnerInTelegraph, damagePartner, newPlayer, weaponUpgradeLv, getComputedStats, maxHp, playerAtk, critRate, playerDef, addItem, gainExp, FLOATER_1043, floaterKind1043, floaterEvict1043, floater, outFloater1043, hurtFloater1043, healFloater1043, makeMonster, genMaze, bfsReachable, mazeConnected, FIELD_OBSTACLE_104, _fieldReserved104, _fieldWater104, _sampleFieldPoint104, _fieldLayoutConnected104, genFieldLayout104, spawnFieldMonsters, revealFog, townDecor, fieldDecor, dungeonDecor, dungeonTraps, hitDummy, dummiesInArc, updateTraps, landmarkForFloor, enterScene, maybeSpawnLost, buyItem, sellItem, alchemy, salvageEquip, tryUpgrade, usePowerPotion, useAntidote, npcHasQuest, openFunctionalNpc, openBlackSwordsman, interact, pickupNearestDrop, ensureBondState, bondDone, openBondStory, sideQuestAvailable, ensureStoryLineState, storyLineAvailable, storyLineLockReason, openStoryLine, ensureMedalState, medalStatus, medalOnEliteKill, exchangeMedal, ensureSideState, openSideQuest, ensureNpcInfoState, npcInfoStages, npcInfoUnlocked, bossDropText, npcInfoStageProgress, npcInfoAcceptQuest, _npcInfoUnlock, npcInfoSync, npcInfoOnKill, npcInfoIntelText, npcInfoPanelHeadHtml, buyNpcInfoIntel, openNpcInfoIntel, rollBossDrops, pickPotionId, usePotion, useCrystal, damagePlayer, onPlayerDeath, finalizeDeath, respawnTown, spawnRabbit, killMonster, hitMonster, telegraphHit, updateMonster, tryDodge, trySprint, aimNearest, tryAttack, trySonic, trySkill2, updatePlayer, gmFullClear, toggleGodMode, gmKillAll, questSteps, currentStep, _stepObjDone, questObjectiveProgress, questObjectiveTarget, questStepText, questProgressText, syncQuestProgress, ensureQuestState, currentQuest, questBump, questOnKill, questOnUpgrade, questMonsterTargetIds, isQuestTargetMonster, questGuideTarget, _autoObstacle, autoWalkableCell, findPathAStar, cancelAutoPath, _ringPoint, startAutoPath, updateAutoPath, questTarget, updateQuestMarkers, claimQuestReward, _questExtra, questInteract, _gmFillStep, gmAdvanceQuestStep, gmCompleteQuest, ensureTutorialQ0, tutorialQ0Step, tutorialQ0Text, _tutBanner, startTutorialQ0, _tutAdvance, tutorialOnBuy, tutorialOnEquip, tutorialOnUpgrade, tutorialBankruptcyGuard, tutorialInteract, skipTutorialQ0, ensureStoryState, _storyFlagOn, storyScriptAvailable, findStoryScriptForProp, storyReadCount, _finishStoryScript, playStoryScript, tryStoryScript, ensureEquipSlots, forgeEquipOf, forgeMaxLv, forgeUpgradeSlot , ALBUM_CATALOG368, ALBUM_CHARS368, PRAYER_WISH368, ensureAlbum368, unlockAlbum368, syncAlbumFromProgress368, ensurePrayer368, openTorii368 };

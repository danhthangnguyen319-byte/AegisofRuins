// Trung tâm cấu hình duy nhất cho đấu trường, nhân vật, boss, chiến đấu, camera và đồ họa

export const ARENA = {
  radius: 18.5,
  playerMaxRadius: 17.6,
  bossMaxRadius: 16.5,
  edgeGlowStart: 14.8,
  floorThickness: 2.4,
  cameraMinHeight: 0.72,
  // 6 cột đá cổ bên trong rìa đấu trường có thể bị boss lao trúng làm vỡ
  pillars: [
    { angle: 0.45, radius: 13.6, colRadius: 1.0, height: 5.8, breakable: true },
    { angle: 1.5, radius: 13.8, colRadius: 1.0, height: 5.2, breakable: true },
    { angle: 2.58, radius: 13.6, colRadius: 1.0, height: 6.1, breakable: true },
    { angle: 3.62, radius: 13.8, colRadius: 1.0, height: 5.5, breakable: true },
    { angle: 4.72, radius: 13.6, colRadius: 1.0, height: 5.9, breakable: true },
    { angle: 5.75, radius: 13.8, colRadius: 1.0, height: 5.3, breakable: true },
  ],
};

export const PLAYER = {
  maxHp: 100,
  maxStamina: 100,
  staminaRegenRate: 36,
  staminaRegenDelay: 0.6,
  hitRadius: 0.65,
  height: 2.0,
  moveSpeed: 7.4,
  sprintSpeed: 10.1,
  sprintStaminaCost: 14,
  sprintJoystickThreshold: 0.88,
  acceleration: 19.0,
  turnSpeed: 16.5,

  dash: {
    speed: 19.5,
    duration: 0.22,
    cooldown: 0.85,
    iFrames: 0.28,
    staminaCost: 26,
  },

  parry: {
    duration: 0.35, // Mở thế thủ 0.35s
    cooldown: 0.62,
    staminaCost: 12,
    stunBossDuration: 1.5, // Boss choáng 1.5s
    hitstop: 0.068,
    shake: 0.46,
  },

  comboResetTime: 0.85,
  inputBufferTime: 0.16, // ~150ms bộ đệm thao tác cho Đánh / Lướt / Phản đòn

  combo: [
    {
      index: 0,
      name: 'attack1',
      baseDamage: 24,
      multiplier: 1.0,
      range: 4.0,
      arcDeg: 118,
      forwardStep: 2.8,
      windup: 0.1,
      active: 0.12,
      recovery: 0.18,
      slashColor: 0x008b7a, // Xanh ngọc đậm nổi bật trên đá sáng
      slashCoreColor: 0xe6fff9,
      slashRadius: 2.95,
      hitstop: 0.04,
      shake: 0.18,
    },
    {
      index: 1,
      name: 'attack2',
      baseDamage: 26,
      multiplier: 1.0,
      range: 4.1,
      arcDeg: 124,
      forwardStep: 3.0,
      windup: 0.1,
      active: 0.12,
      recovery: 0.19,
      slashColor: 0x0066ff, // Xanh lam điện sắc nét
      slashCoreColor: 0xe0f4ff,
      slashRadius: 3.05,
      hitstop: 0.04,
      shake: 0.22,
    },
    {
      index: 2,
      name: 'attack3',
      baseDamage: 28,
      multiplier: 1.6, // Nhịp 3 gây 1.6x sát thương (~45)
      range: 4.6,
      arcDeg: 136,
      forwardStep: 5.4,
      windup: 0.18,
      active: 0.14,
      recovery: 0.28,
      slashColor: 0xe67e00, // Vàng hổ phách rực kèm vòng sóng đất
      slashCoreColor: 0xfff3b0,
      slashRadius: 3.65,
      hitstop: 0.048,
      shake: 0.45,
    },
  ],

  brawler: {
    baseDamage: 18,
    range: 3.15,
    arcDeg: 102,
    forwardStep: 2.35,
    windup: 0.065,
    active: 0.095,
    recovery: 0.125,
    hitstop: 0.032,
    shake: 0.14,
    finisherMultiplier: 1.38,
  },

  skill: {
    cooldown: 4.0,
    staminaCost: 32,
    distance: 9.8,
    duration: 0.24,
    iFrames: 0.3,
    damage: 54,
    width: 2.8,
    afterimageCount: 3, // Đúng 3 bóng tàn ảnh mờ màu xanh lam ngọc
    afterimageLife: 0.38,
    hitstop: 0.045,
    shake: 0.5,
  },

  perfectDodge: {
    slowMoDuration: 0.18, // Thời gian thực
    slowMoScale: 0.2,
    empowerMultiplier: 2.0,
    empowerDuration: 6.0,
    windowPad: 0.95,
    minTelegraphProgress: 0.38,
  },

  hitStunDuration: 0.22,
};

export const BOSS = {
  name: 'VỆ THẦN TÀN TÍCH',
  maxHp: 900,
  hitRadius: 2.1,
  chestHeight: 3.35,
  phase2Threshold: 0.5,
  phaseTransitionDuration: 1.2,
  stunDamageMultiplier: 1.5, // Boss nhận 1.5x sát thương khi choáng
  pillarStunDuration: 2.0,   // Húc vỡ cột đá choáng 2.0s

  approachSpeed: { p1: 4.2, p2: 5.25 },
  turnSpeed: { p1: 3.2, p2: 4.6 },
  idleDuration: { p1: 0.55, p2: 0.35 },
  telegraphDuration: { p1: 0.65, p2: 0.5 },
  recoverDuration: { p1: 0.95, p2: 0.68 },
  phase2ChainGap: 0.36,

  attacks: {
    sweep: {
      id: 'sweep',
      engageRange: 8.2,
      radius: 8.6,
      arcDeg: 146,
      damage: 24,
      duration: 0.36,
      activeStart: 0.06,
      activeEnd: 0.26,
      shake: 0.48,
    },
    charge: {
      id: 'charge',
      engageRange: 14.0,
      length: 16.5,
      width: 3.8,
      speed: 25.0,
      damage: 28,
      duration: 0.52,
      activeStart: 0.05,
      activeEnd: 0.46,
      shake: 0.58,
    },
    slam: {
      id: 'slam',
      engageRange: 10.5,
      telegraphRadius: 5.0,
      maxWaveRadius: 18.8,
      ringSpeed: 14.5,
      ringWidth: 1.45,
      slamDamage: 30,
      waveDamage: 20,
      duration: 0.44,
      impactTime: 0.14,
      shake: 0.72,
    },
  },
};

export const JUICE = {
  hitstop: 0.04, // 40ms
  flashDuration: 0.09,
  shakeDecay: 2.35,
  maxShakeOffset: 0.42,
  maxShakeRoll: 0.028,
  endBeatDuration: 0.65,
};

export const CAMERA = {
  mouseSensitivity: 0.0046,
  touchSensitivity: 0.0062,
  dragThresholdPx: 6,
  clickMaxMs: 200,
  pitchMin: -0.25,
  pitchMax: 0.85,
  defaultPitch: 0.17,
  distance: 5.4,
  heightOffset: 2.48,
  shoulderOffset: 0.72,
  lookAheadDist: 9.0,
  lookHeight: 1.72,
  dampPos: 12.0,
  dampRot: 13.5,
  dampLock: 10.5,
  fovNormal: 64,
  fovSprint: 66,
  fovDash: 69,
};

export const GRAPHICS = {
  HIGH: {
    id: 'HIGH',
    label: 'Cao',
    pixelRatioCap: 1.75, // Siêu nét ở mức Cao, vẫn an toàn trên GPU di động mới
    fixedPixelRatio: null,
    shadowsEnabled: true,
    shadowMapSize: 2048,
    textureSize: 1024,
    sparkPoolSize: 96,
    dustPoolSize: 64,
    debrisPoolSize: 48,
    burstScale: 1.0,
    useStandardMaterial: true,
    fogEnabled: true,
    fogDensity: 0.0052,
    sunbeamsVisible: 4,
    showSunFlare: true,
    showDustMotes: true,
    rimLightIntensity: 1.15,
    afterimagesEnabled: true,
    contactShadowOpacity: 0.22,
  },
  LOW: {
    id: 'LOW',
    label: 'Thấp',
    pixelRatioCap: 0.75, // Cố định 0.75 giữ ~40+ FPS cho máy tính đời cũ 4 GB RAM
    fixedPixelRatio: 0.75,
    shadowsEnabled: false,
    shadowMapSize: 512,
    textureSize: 256,
    sparkPoolSize: 44,
    dustPoolSize: 28,
    debrisPoolSize: 24,
    burstScale: 0.5,
    useStandardMaterial: false,
    fogEnabled: false,
    fogDensity: 0,
    sunbeamsVisible: 1, // Chỉ giữ 1 dải tia nắng trắng-vàng rất nhẹ
    showSunFlare: false,
    showDustMotes: false,
    rimLightIntensity: 0.75,
    afterimagesEnabled: true,
    contactShadowOpacity: 0.48,
  },
};

export const STAGES = [
  {
    id: 1,
    name: 'Cổng Đá Trắng',
    bossName: 'VỆ THẦN CỔNG TRẮNG',
    accentHex: 0xd9e8f6,
    portalHex: 0x38bdf8,
    rimHex: 0xe3b14d,
    skyTop: 0x215b9c,
    skyMid: 0x619ed4,
    // Giảm 30% độ khó màn 1 để người chơi mới làm quen nhịp đỡ/né/combo
    hpMul: 0.7,
    dmgMul: 0.7,
    speedMul: 0.85,
    telegraphMul: 1.25,
    bossMaxHp: 630,
    waves: ['melee', 'charger', 'melee', 'charger', 'boss'],
  },
  {
    id: 2,
    name: 'Đài Gió Bạc',
    bossName: 'HỘ THẦN GIÓ BẠC',
    accentHex: 0x5eead4,
    portalHex: 0x14b8a6,
    rimHex: 0x2dd4bf,
    skyTop: 0x18526e,
    skyMid: 0x4b93a8,
    hpMul: 1.0,
    dmgMul: 1.0,
    speedMul: 1.0,
    telegraphMul: 1.0,
    bossMaxHp: 900,
    waves: ['melee', 'charger', 'melee', 'charger', 'boss'],
  },
  {
    id: 3,
    name: 'Điện Lôi Đình',
    bossName: 'LÔI ĐÌNH CHIẾN THẦN',
    accentHex: 0xc084fc,
    portalHex: 0xa855f7,
    rimHex: 0xfbbf24,
    skyTop: 0x253775,
    skyMid: 0x5768a8,
    hpMul: 1.32,
    dmgMul: 1.25,
    speedMul: 1.12,
    telegraphMul: 0.9,
    bossMaxHp: 1180,
    waves: ['melee', 'charger', 'melee', 'charger', 'boss'],
  },
];

export const MINIONS = {
  melee: {
    id: 'melee',
    name: 'Lính Cận Chiến',
    maxHp: 115,
    hitRadius: 0.95,
    chestHeight: 1.72,
    moveSpeed: 5.0,
    turnSpeed: 5.5,
    idleDuration: 0.42,
    telegraphDuration: 0.62,
    recoverDuration: 0.72,
    engageRange: 3.3,
    radius: 3.6,
    arcDeg: 112,
    damage: 14,
    duration: 0.28,
    activeStart: 0.05,
    activeEnd: 0.2,
    shake: 0.22,
    rewardCoins: 1,
  },
  charger: {
    id: 'charger',
    name: 'Lính Lao Nhanh',
    maxHp: 95,
    hitRadius: 0.9,
    chestHeight: 1.62,
    moveSpeed: 5.4,
    turnSpeed: 5.8,
    idleDuration: 0.4,
    telegraphDuration: 0.7,
    recoverDuration: 0.78,
    engageRange: 10.6,
    length: 11.8,
    width: 2.3,
    damage: 18,
    duration: 0.38,
    activeStart: 0.04,
    activeEnd: 0.34,
    shake: 0.3,
    rewardCoins: 1,
  },
  bossRewardCoins: 5,
};

export const ENCOUNTER_FX = {
  dissolveDuration: 0.75,
  portalDuration: 0.85,
  preBossHealRatio: 0.3,
};

export const HOTBAR_SLOTS = [
  { id: 'brawler', key: '1', label: 'Quyền', name: 'Cận chiến', kind: 'weapon', locked: false },
  { id: 'sword', key: '2', label: 'Kiếm', name: 'Kiếm cổ ngữ', kind: 'weapon', locked: false },
  { id: 'dash_slash', key: '3', label: 'Lao chém', name: 'Lao chém', kind: 'skill', locked: false },
  { id: 'locked_4', key: '4', label: 'Sắp mở', name: 'Ô trang bị', kind: 'locked', locked: true },
  { id: 'locked_plus', key: '+', label: 'Sắp mở', name: 'Ô mở rộng', kind: 'locked', locked: true },
];

export const STATS_CONFIG = {
  storageKey: 'tth_progress_v1',
  baseParryDamage: 18,
  branches: [
    { id: 'melee', label: 'Cận chiến', desc: 'Tăng sát thương Quyền, Lao chém & Phản đòn' },
    { id: 'defense', label: 'Sinh lực', desc: 'Tăng máu tối đa' },
    { id: 'energy', label: 'Thể lực', desc: 'Tăng thể lực tối đa & tốc độ hồi' },
    { id: 'sword', label: 'Kiếm', desc: 'Tăng sát thương combo 3 nhịp' },
  ],
  perPoint: {
    meleeBrawlerDmg: 4,
    meleeSkillDmg: 8,
    meleeParryDmg: 6,
    defenseHp: 20,
    energyStamina: 15,
    energyRegen: 4.5,
    swordComboBaseDmg: 5,
  },
};

export function createDefaultProgress() {
  return {
    coins: 0,
    stats: { melee: 0, defense: 0, energy: 0, sword: 0 },
  };
}

export function normalizeProgress(raw) {
  const def = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return def;
  const coins = Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : 0;
  const st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const clampLvl = (v) => (Number.isFinite(v) && v >= 0 ? Math.min(999, Math.floor(v)) : 0);
  return {
    coins,
    stats: {
      melee: clampLvl(st.melee),
      defense: clampLvl(st.defense),
      energy: clampLvl(st.energy),
      sword: clampLvl(st.sword),
    },
  };
}

export function loadProgress() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultProgress();
    const raw = window.localStorage.getItem(STATS_CONFIG.storageKey);
    if (!raw) return createDefaultProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    window.localStorage.setItem(STATS_CONFIG.storageKey, JSON.stringify(normalizeProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

export function totalSpentStatPoints(stats) {
  if (!stats) return 0;
  return (stats.melee || 0) + (stats.defense || 0) + (stats.energy || 0) + (stats.sword || 0);
}

export function computePlayerStats(stats) {
  const s = stats || {};
  const melee = Math.max(0, Math.floor(s.melee || 0));
  const defense = Math.max(0, Math.floor(s.defense || 0));
  const energy = Math.max(0, Math.floor(s.energy || 0));
  const sword = Math.max(0, Math.floor(s.sword || 0));
  const p = STATS_CONFIG.perPoint;
  return {
    maxHp: PLAYER.maxHp + defense * p.defenseHp,
    maxStamina: PLAYER.maxStamina + energy * p.energyStamina,
    staminaRegen: PLAYER.staminaRegenRate + energy * p.energyRegen,
    comboBonus: sword * p.swordComboBaseDmg,
    brawlerDamage: PLAYER.brawler.baseDamage + melee * p.meleeBrawlerDmg,
    skillDamage: PLAYER.skill.damage + melee * p.meleeSkillDmg,
    parryDamage: STATS_CONFIG.baseParryDamage + melee * p.meleeParryDmg,
  };
}

export function isTouchDevice() {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const hasTouchStart = 'ontouchstart' in window;
  const maxPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  return Boolean(coarse || hasTouchStart || maxPoints > 0);
}

export function detectDefaultGraphicsQuality() {
  // Thiết bị cảm ứng di động mặc định Cao; máy tính không cảm ứng mặc định Thấp
  return isTouchDevice() ? 'HIGH' : 'LOW';
}

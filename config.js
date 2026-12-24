// Trung tâm cấu hình duy nhất cho đấu trường, nhân vật, boss, trái năng lực, 25 màn chơi, camera và đồ họa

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
  sprintStaminaCost: 0,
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
    hitstop: 0.110,
    shake: 0.46,
  },

  slashRadiusScale: 1.35,
  comboResetTime: 0.85,
  inputBufferTime: 0.16, // ~150ms bộ đệm thao tác cho Đánh / Lướt / Phản đòn / Chiêu Trái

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
      slashColor: 0x008b7a,
      slashCoreColor: 0xe6fff9,
      slashRadius: 2.95,
      hitstop: 0.035,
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
      slashColor: 0x0066ff,
      slashCoreColor: 0xe0f4ff,
      slashRadius: 3.05,
      hitstop: 0.035,
      shake: 0.22,
    },
    {
      index: 2,
      name: 'attack3',
      baseDamage: 28,
      multiplier: 1.6,
      range: 4.6,
      arcDeg: 136,
      forwardStep: 5.4,
      windup: 0.18,
      active: 0.14,
      recovery: 0.28,
      slashColor: 0xe67e00,
      slashCoreColor: 0xfff3b0,
      slashRadius: 3.65,
      hitstop: 0.075,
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
    afterimageCount: 3,
    afterimageLife: 0.38,
    hitstop: 0.045,
    shake: 0.5,
  },

  perfectDodge: {
    slowMoDuration: 0.18,
    slowMoScale: 0.2,
    empowerMultiplier: 2.0,
    empowerDuration: 6.0,
    windowPad: 0.95,
    minTelegraphProgress: 0.38,
  },

  hitStunDuration: 0.22,
};

// Danh mục 5 Trái năng lực (Ô 3 — Tổng giá = 6 + 16 + 28 + 42 + 70 = 162 xu)
export const FRUITS = [
  {
    id: 'rubber',
    name: 'Cao Su',
    fullName: 'Trái Cao Su',
    icon: './assets/fruit-rubber.webp',
    price: 12,
    colorHex: 0xf43f5e,
    accentHex: 0xffd1dc,
    cssPrimary: '#fb7185',
    cssSecondary: '#9f1239',
    tagline: 'Cú đấm co giãn & quét rộng đẩy lùi',
    z: {
      id: 'z',
      name: 'Đấm Co Giãn',
      desc: 'Đấm vươn tầm ngắn về hướng ngắm hoặc mục tiêu khóa Q, đẩy lùi kẻ địch.',
      baseDamage: 38,
      meleeScaling: 9,
      cooldown: 3.5,
      staminaCost: 22,
      range: 8.2,
      width: 2.2,
      knockback: 4.4,
      hitstop: 0.065,
      shake: 0.34,
    },
    x: {
      id: 'x',
      name: 'Quét Vòng Tay',
      desc: 'Quét cánh tay hình quạt rộng phía trước kèm sóng chấn đẩy lùi.',
      baseDamage: 52,
      meleeScaling: 11,
      cooldown: 5.0,
      staminaCost: 28,
      range: 6.0,
      arcDeg: 170,
      knockback: 5.6,
      hitstop: 0.065,
      shake: 0.48,
    },
  },
  {
    id: 'lightning',
    name: 'Lôi Điện',
    fullName: 'Trái Lôi Điện',
    icon: './assets/fruit-lightning.webp',
    price: 28,
    colorHex: 0x38bdf8,
    accentHex: 0xfef08a,
    cssPrimary: '#38bdf8',
    cssSecondary: '#eab308',
    tagline: 'Lao sét gây choáng 0.5s & thiên lôi trụ',
    z: {
      id: 'z',
      name: 'Xung Kích Sét',
      desc: 'Lao điện xuyên qua mục tiêu, để lại vệt sét và làm choáng 0.5s.',
      baseDamage: 50,
      meleeScaling: 10,
      cooldown: 4.0,
      staminaCost: 24,
      distance: 9.8,
      width: 2.9,
      duration: 0.21,
      iFrames: 0.26,
      stunDuration: 0.5,
      hitstop: 0.065,
      shake: 0.44,
    },
    x: {
      id: 'x',
      name: 'Thiên Lôi Trụ',
      desc: 'Gọi cột sét khổng lồ giáng xuống mục tiêu khóa Q hoặc điểm phía trước.',
      baseDamage: 72,
      meleeScaling: 13,
      cooldown: 5.5,
      staminaCost: 32,
      castRange: 9.0,
      radius: 4.1,
      hitstop: 0.065,
      shake: 0.62,
    },
  },
  {
    id: 'flame',
    name: 'Hỏa Diệm',
    fullName: 'Trái Hỏa Diệm',
    icon: './assets/fruit-flame.webp',
    price: 46,
    colorHex: 0xf97316,
    accentHex: 0xfde047,
    cssPrimary: '#fb923c',
    cssSecondary: '#dc2626',
    tagline: 'Hỏa cầu nổ & vòng lửa thiêu đốt 3 nhịp',
    z: {
      id: 'z',
      name: 'Hỏa Cầu',
      desc: 'Phóng cầu lửa bay nhanh, phát nổ rực khi chạm địch hoặc mặt đất.',
      baseDamage: 62,
      meleeScaling: 11.5,
      cooldown: 4.5,
      staminaCost: 22,
      speed: 24.5,
      maxRange: 18.0,
      aoeRadius: 3.6,
      hitstop: 0.065,
      shake: 0.42,
    },
    x: {
      id: 'x',
      name: 'Vòng Lửa Bùng Nổ',
      desc: 'Bùng nổ vòng lửa quanh người, gây cháy 3 nhịp trong 3.0s.',
      baseDamage: 64,
      meleeScaling: 12,
      cooldown: 6.0,
      staminaCost: 32,
      radius: 5.5,
      burnTicks: 3,
      burnDuration: 3.0,
      burnTickDamage: 12,
      burnMeleeScaling: 2.2,
      hitstop: 0.065,
      shake: 0.54,
    },
  },
  {
    id: 'ice',
    name: 'Băng',
    fullName: 'Trái Băng',
    icon: './assets/fruit-ice.webp',
    price: 66,
    colorHex: 0x22d3ee,
    accentHex: 0xe0f2fe,
    cssPrimary: '#67e8f9',
    cssSecondary: '#0284c7',
    tagline: 'Tam tiễn băng & kết giới làm chậm 35%',
    z: {
      id: 'z',
      name: 'Tam Tiễn Băng',
      desc: 'Phóng 3 mảnh băng hình quạt, làm chậm 35% tốc độ địch trong 3.5s.',
      baseDamage: 27,
      meleeScaling: 4.8,
      cooldown: 4.5,
      staminaCost: 24,
      shardCount: 3,
      spreadDeg: 24,
      speed: 23.0,
      maxRange: 16.5,
      hitRadius: 1.05,
      slowFactor: 0.35,
      slowDuration: 3.5,
      hitstop: 0.065,
      shake: 0.32,
    },
    x: {
      id: 'x',
      name: 'Kết Giới Băng Giá',
      desc: 'Phủ sương băng trên mặt đất quanh người, gây sát thương và làm chậm 35% trong 3.5s.',
      baseDamage: 78,
      meleeScaling: 13.5,
      cooldown: 6.0,
      staminaCost: 30,
      radius: 5.8,
      decalDuration: 3.5,
      slowFactor: 0.35,
      slowDuration: 3.5,
      hitstop: 0.065,
      shake: 0.52,
    },
  },
  {
    id: 'dragon',
    name: 'Rồng',
    fullName: 'Trái Rồng',
    icon: './assets/fruit-dragon.webp',
    price: 90,
    colorHex: 0xf59e0b,
    accentHex: 0x34d399,
    cssPrimary: '#fbbf24',
    cssSecondary: '#b91c1c',
    tagline: 'Hơi thở hỏa long & thiên thạch rung chấn',
    z: {
      id: 'z',
      name: 'Long Hồn Phun Lửa',
      desc: 'Thổi luồng lửa rồng hình nón rộng phía trước, thiêu đốt liên tục.',
      baseDamage: 80,
      meleeScaling: 14,
      cooldown: 5.0,
      staminaCost: 28,
      range: 8.6,
      arcDeg: 96,
      burnTicks: 4,
      burnDuration: 3.2,
      burnTickDamage: 15,
      burnMeleeScaling: 2.6,
      hitstop: 0.065,
      shake: 0.56,
    },
    x: {
      id: 'x',
      name: 'Long Thiên Giáng',
      desc: 'Triệu hồi thiên thạch rồng giáng từ trời xuống nổ diện rộng và rung chấn mạnh.',
      baseDamage: 118,
      meleeScaling: 17.5,
      cooldown: 7.5,
      staminaCost: 38,
      castRange: 9.2,
      radius: 5.4,
      delay: 0.22,
      hitstop: 0.065,
      shake: 0.92,
    },
  },
];

export const FRUIT_BY_ID = Object.fromEntries(FRUITS.map((f) => [f.id, f]));

export function computeFruitSkillDamage(fruitId, key, meleeLevel = 0) {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit) return 0;
  const sk = fruit[key];
  if (!sk) return 0;
  const m = Math.max(0, Math.floor(meleeLevel || 0));
  return Math.round(sk.baseDamage + m * sk.meleeScaling);
}

export function computeFruitBurnTickDamage(fruitId, key, meleeLevel = 0) {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit) return 0;
  const sk = fruit[key];
  if (!sk || !sk.burnTickDamage) return 0;
  const m = Math.max(0, Math.floor(meleeLevel || 0));
  return Math.round(sk.burnTickDamage + m * (sk.burnMeleeScaling || 0));
}

// Danh mục 5 Thanh Kiếm lấy cảm hứng One Piece (Ô 2)
export const SWORDS = [
  {
    id: 'rune',
    name: 'Kiếm Cổ Ngữ',
    fullName: 'Kiếm Cổ Ngữ',
    icon: './assets/sword-rune.webp',
    price: 0,
    subtitle: 'Cân bằng · Chuẩn chiến binh',
    summary: 'Cân bằng · Chuẩn chiến binh',
    desc: 'Lưỡi kiếm khắc cổ ngữ cân bằng tốc độ, tầm đánh và sát thương.',
    damageMul: 1.0,
    speedMul: 1.0,
    rangeMul: 1.0,
    critChance: 0,
    critMultiplier: 1.0,
    hit3Wave: false,
    hit3Lightning: false,
    hit3StaminaCost: 0,
    bladeColor: 0xe2e8f0,
    edgeColor: 0x38bdf8,
    edgeEmissive: 0x14b8a6,
    scabbardColor: 0x1e293b,
    trimColor: 0xd6a23e,
    tsubaColor: 0xd6a23e,
    cssPrimary: '#38bdf8',
    auraOuterColor: 0x0d9488,
    auraInnerColor: 0xa7f3d0,
    slashColors: [0x00bfa5, 0x0284c7, 0x0f766e],
    slashBorderColors: [0x064e3b, 0x0c4a6e, 0x134e4a],
    sparkBorderColor: 0x047857,
    signature: 'rune',
  },
  {
    id: 'wado',
    name: 'Wado Bạch Kiếm',
    fullName: 'Wado Bạch Kiếm',
    icon: './assets/sword-wado.webp',
    price: 18,
    subtitle: '+15% tốc độ chém',
    summary: '+15% tốc độ chém',
    desc: 'Thân kiếm trắng tinh khiết, tăng +15% tốc độ vung cả 3 nhịp combo.',
    damageMul: 1.05,
    speedMul: 1.15,
    rangeMul: 1.02,
    critChance: 0,
    critMultiplier: 1.0,
    hit3Wave: false,
    hit3Lightning: false,
    hit3StaminaCost: 0,
    bladeColor: 0xf8fafc,
    edgeColor: 0x7dd3fc,
    edgeEmissive: 0x38bdf8,
    scabbardColor: 0xe2e8f0,
    trimColor: 0xcbd5e1,
    tsubaColor: 0xcbd5e1,
    cssPrimary: '#e2e8f0',
    auraOuterColor: 0x0284c7,
    auraInnerColor: 0xffffff,
    slashColors: [0x0284c7, 0x0ea5e9, 0x38bdf8],
    slashBorderColors: [0x082f49, 0x075985, 0x0c4a6e],
    sparkBorderColor: 0x0369a1,
    signature: 'wado',
  },
  {
    id: 'sandai',
    name: 'Sandai Huyết Quỷ',
    fullName: 'Sandai Huyết Quỷ',
    icon: './assets/sword-sandai.webp',
    price: 38,
    subtitle: '+18% sát thương · ~22% chí mạng',
    summary: '+18% sát thương · ~22% chí mạng',
    desc: 'Lưỡi kiếm ám tím đỏ, +18% sát thương và tỉ lệ ~22% chí mạng x1.5.',
    damageMul: 1.18,
    speedMul: 1.04,
    rangeMul: 1.04,
    critChance: 0.22,
    critMultiplier: 1.5,
    hit3Wave: false,
    hit3Lightning: false,
    hit3StaminaCost: 0,
    bladeColor: 0x452742,
    edgeColor: 0xf43f5e,
    edgeEmissive: 0xe11d48,
    scabbardColor: 0x7f1d1d,
    trimColor: 0xd97706,
    tsubaColor: 0xd97706,
    cssPrimary: '#f43f5e',
    auraOuterColor: 0xb91c1c,
    auraInnerColor: 0xfecdd3,
    slashColors: [0xdc2626, 0xb91c1c, 0xe11d48],
    slashBorderColors: [0x450a0a, 0x3b0712, 0x7f1d1d],
    sparkBorderColor: 0x991b1b,
    signature: 'sandai',
  },
  {
    id: 'shusui',
    name: 'Shusui Hắc Đao',
    fullName: 'Shusui Hắc Đao',
    icon: './assets/sword-shusui.webp',
    price: 60,
    subtitle: '+20% tầm chém · Đòn 3 bắn sóng kiếm',
    summary: '+20% tầm chém · Đòn 3 bắn sóng kiếm',
    desc: 'Hắc đao +20% tầm vung và đòn 3 phóng sóng kiếm đen-tím xuyên xa.',
    damageMul: 1.16,
    speedMul: 1.02,
    rangeMul: 1.2,
    critChance: 0,
    critMultiplier: 1.0,
    hit3Wave: true,
    hit3Lightning: false,
    hit3StaminaCost: 0,
    bladeColor: 0x18181b,
    edgeColor: 0xa855f7,
    edgeEmissive: 0x9333ea,
    scabbardColor: 0x1e1b2e,
    trimColor: 0x9333ea,
    tsubaColor: 0x9333ea,
    cssPrimary: '#a855f7',
    auraOuterColor: 0x6b21a8,
    auraInnerColor: 0xe9d5ff,
    slashColors: [0x18181b, 0x1e1b2e, 0x09090b],
    slashBorderColors: [0x581c87, 0x4c1d95, 0x6b21a8],
    sparkBorderColor: 0x6b21a8,
    signature: 'shusui',
  },
  {
    id: 'enma',
    name: 'Enma Lôi Hỏa',
    fullName: 'Enma Lôi Hỏa',
    icon: './assets/sword-enma.webp',
    price: 84,
    subtitle: '+32% sát thương · Đòn 3 giáng chớp (-4 TL)',
    summary: '+32% sát thương · Đòn 3 giáng chớp (-4 TL)',
    desc: 'Thần kiếm tím-vàng cực mạnh (+32% ST), đòn 3 bùng chớp vàng-tím (tốn thêm 4 Thể lực).',
    damageMul: 1.32,
    speedMul: 1.05,
    rangeMul: 1.08,
    critChance: 0.08,
    critMultiplier: 1.4,
    hit3Wave: false,
    hit3Lightning: true,
    hit3StaminaCost: 4,
    bladeColor: 0x2e1065,
    edgeColor: 0xfbbf24,
    edgeEmissive: 0xf59e0b,
    scabbardColor: 0x4c1d95,
    trimColor: 0xf59e0b,
    tsubaColor: 0xf59e0b,
    cssPrimary: '#fbbf24',
    auraOuterColor: 0x7e22ce,
    auraInnerColor: 0xfef08a,
    slashColors: [0x9333ea, 0xd97706, 0x7e22ce],
    slashBorderColors: [0x3b0764, 0x78350f, 0x4c1d95],
    sparkBorderColor: 0x7e22ce,
    signature: 'enma',
  },
];

export const SWORD_BY_ID = Object.fromEntries(SWORDS.map((s) => [s.id, s]));

export function computeSwordComboDamage(swordId, stepIndex, swordLevel = 0) {
  const step = PLAYER.combo[Math.max(0, Math.min(2, stepIndex || 0))];
  const sword = SWORD_BY_ID[swordId] || SWORD_BY_ID.rune;
  const lv = Math.max(0, Math.floor(swordLevel || 0));
  const comboBonus = lv * STATS_CONFIG.perPoint.swordComboBaseDmg;
  return Math.round((step.baseDamage + comboBonus) * step.multiplier * sword.damageMul);
}

export function getBossEvolutionSpec(stageIndex = 0) {
  const idx = Math.max(0, Math.floor(stageIndex || 0));
  let scale = 1.0;
  let tier = 0;
  if (idx >= 24) {
    tier = 5;
    scale = 1.55;
  } else if (idx >= 19) {
    tier = 4;
    scale = 1.36;
  } else if (idx >= 14) {
    tier = 3;
    scale = 1.25;
  } else if (idx >= 9) {
    tier = 2;
    scale = 1.16;
  } else if (idx >= 4) {
    tier = 1;
    scale = 1.08;
  }
  return {
    tier,
    scale,
    hasSpikes: idx >= 4,
    hasHaloAndHorns: idx >= 9,
    hasCapeAndDualCore: idx >= 14,
    hasWingsAndBaseAura: idx >= 19,
    hasCrownAndGrandAura: idx >= 24,
  };
}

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
    spikes: {
      id: 'spikes',
      engageRange: 13.8,
      laneLength: 16.5,
      laneWidth: 2.15,
      spreadDeg: 28,
      spikesPerLine: 6,
      damage: 22,
      telegraphDuration: 0.74,
      duration: 0.76,
      stepInterval: 0.085,
      shake: 0.46,
    },
    meteors: {
      id: 'meteors',
      engageRange: 14.8,
      zoneRadius: 7.4,
      meteorRadius: 2.5,
      count: 4,
      damage: 24,
      telegraphDuration: 0.85,
      duration: 1.08,
      dropLeadTime: 0.36,
      shake: 0.54,
    },
    half_arena: {
      id: 'half_arena',
      engageRange: 15.2,
      radius: 18.4,
      arcDeg: 180,
      damage: 30,
      telegraphDuration: 0.9,
      duration: 0.54,
      activeStart: 0.06,
      activeEnd: 0.44,
      shake: 0.72,
    },
    phantoms: {
      id: 'phantoms',
      engageRange: 15.5,
      laneLength: 19.5,
      laneWidth: 2.6,
      offsetRadius: 8.6,
      damage: 25,
      telegraphDuration: 0.82,
      duration: 0.56,
      activeStart: 0.06,
      activeEnd: 0.44,
      shake: 0.56,
    },
  },
};

export const JUICE = {
  hitstop: 0.035,
  hitstopTiers: {
    combo12: 0.035,
    combo3: 0.075,
    fruitSkill: 0.065,
    parry: 0.110,
  },
  targetShakeAmp: 0.068,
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
    pixelRatioCap: 1.75,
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
    slashTexSize: 512,
    windRibbonCount: 14,
    hitSparkCombo12: 7,
    hitSparkCombo3: 11,
    tangentNeedles: 5,
    oceanSpecular: true,
    enmaTubeSegs: 18,
    bloomEnabled: true,
    bloomThreshold: 1.05,
    bloomStrength: 0.24,
    bloomRadius: 0.35,
  },
  LOW: {
    id: 'LOW',
    label: 'Thấp',
    pixelRatioCap: 0.75,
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
    sunbeamsVisible: 1,
    showSunFlare: false,
    showDustMotes: false,
    rimLightIntensity: 0.75,
    afterimagesEnabled: true,
    contactShadowOpacity: 0.48,
    slashTexSize: 256,
    windRibbonCount: 7,
    hitSparkCombo12: 4,
    hitSparkCombo3: 6,
    tangentNeedles: 3,
    oceanSpecular: false,
    enmaTubeSegs: 8,
    bloomEnabled: false,
  },
};

export const ARENA_THEMES = {
  default: { id: 'default', label: 'Đấu Trường Đá Cổ' },
  stage5: { id: 'stage5', label: 'Đấu Trường Cột Đá Vỡ' },
  stage10: { id: 'stage10', label: 'Thiên Kính Đài' },
  stage15: { id: 'stage15', label: 'Hắc Thạch Điện' },
  stage20: { id: 'stage20', label: 'Bạch Kim Thánh Điện' },
  stage25: { id: 'stage25', label: 'Thái Dương Thần Điện' },
};

const STAGE_DEFS = [
  { name: 'Cổng Đá Trắng', bossName: 'VỆ THẦN CỔNG TRẮNG', accentHex: 0xd9e8f6, portalHex: 0x38bdf8, rimHex: 0xe3b14d, skyTop: 0x215b9c, skyMid: 0x619ed4 },
  { name: 'Đài Gió Bạc', bossName: 'HỘ THẦN GIÓ BẠC', accentHex: 0x5eead4, portalHex: 0x14b8a6, rimHex: 0x2dd4bf, skyTop: 0x18526e, skyMid: 0x4b93a8 },
  { name: 'Thềm Rêu Xưa', bossName: 'VỆ BINH RÊU XANH', accentHex: 0x86efac, portalHex: 0x22c55e, rimHex: 0x84cc16, skyTop: 0x1c5968, skyMid: 0x4e968f },
  { name: 'Hành Lang Đá Phủ', bossName: 'KỊ SĨ ĐÁ PHỦ', accentHex: 0xfca5a5, portalHex: 0xf97316, rimHex: 0xf59e0b, skyTop: 0x22558b, skyMid: 0x5e95c8 },
  { name: 'Đấu Trường Cột Đá Vỡ', bossName: 'CHIẾN TƯỚNG CỘT ĐÁ', mapTheme: 'stage5', accentHex: 0xfde047, portalHex: 0x65a30d, rimHex: 0xd97706, skyTop: 0x1f5c78, skyMid: 0x63a6ab },

  { name: 'Điện Lôi Đình', bossName: 'LÔI ĐÌNH CHIẾN THẦN', accentHex: 0xc084fc, portalHex: 0xa855f7, rimHex: 0xfbbf24, skyTop: 0x253775, skyMid: 0x5768a8 },
  { name: 'Đỉnh Sấm Sét', bossName: 'VỆ THẦN SẤM SÉT', accentHex: 0x7dd3fc, portalHex: 0x0ea5e9, rimHex: 0x38bdf8, skyTop: 0x1c4b82, skyMid: 0x4d8bc4 },
  { name: 'Sân Mây Xanh', bossName: 'HỘ THẦN MÂY XANH', accentHex: 0xbae6fd, portalHex: 0x06b6d4, rimHex: 0x67e8f9, skyTop: 0x175a8c, skyMid: 0x57a4d6 },
  { name: 'Vòng Đá Lam Ngọc', bossName: 'VỆ THẦN LAM NGỌC', accentHex: 0x99f6e4, portalHex: 0x0d9488, rimHex: 0x2dd4bf, skyTop: 0x185575, skyMid: 0x4b99b5 },
  { name: 'Thiên Kính Đài', bossName: 'THIÊN KÍNH HỘ THẦN', mapTheme: 'stage10', bonusCoins: 1, accentHex: 0x7dd3fc, portalHex: 0x38bdf8, rimHex: 0xbae6fd, skyTop: 0x18619e, skyMid: 0x6bb7ea },

  { name: 'Lò Dung Nham Nguội', bossName: 'HỘ THẦN HỎA THẠCH', accentHex: 0xfb923c, portalHex: 0xea580c, rimHex: 0xf59e0b, skyTop: 0x284d7d, skyMid: 0x648eb8 },
  { name: 'Pháo Đài Xích Đồng', bossName: 'CHIẾN THẦN XÍCH ĐỒNG', accentHex: 0xfdba74, portalHex: 0xd97706, rimHex: 0xfbbf24, skyTop: 0x294b76, skyMid: 0x6389b2 },
  { name: 'Tế Đàn Tro Tàn', bossName: 'VỆ THẦN TRO TÀN', accentHex: 0xf87171, portalHex: 0xdc2626, rimHex: 0xf97316, skyTop: 0x2c476e, skyMid: 0x6081a8 },
  { name: 'Cung Bát Quái Cổ', bossName: 'HỘ THẦN BÁT QUÁI', accentHex: 0xfacc15, portalHex: 0xca8a04, rimHex: 0xeab308, skyTop: 0x244875, skyMid: 0x5c85b2 },
  { name: 'Hắc Thạch Điện', bossName: 'HẮC THẠCH MA TƯỚNG', mapTheme: 'stage15', bonusCoins: 2, accentHex: 0xfbbf24, portalHex: 0xf59e0b, rimHex: 0xd97706, skyTop: 0x1d3557, skyMid: 0x4b6b94 },

  { name: 'Hàn Băng Thềm', bossName: 'VỆ THẦN HÀN BĂNG', accentHex: 0xa5f3fc, portalHex: 0x06b6d4, rimHex: 0x67e8f9, skyTop: 0x1c598c, skyMid: 0x68aedb },
  { name: 'Đài Sương Giá', bossName: 'HỘ THẦN SƯƠNG GIÁ', accentHex: 0xcffafe, portalHex: 0x0891b2, rimHex: 0x22d3ee, skyTop: 0x1a5682, skyMid: 0x63a8d4 },
  { name: 'Cột Băng Vĩnh Cửu', bossName: 'CHIẾN THẦN BĂNG CỰC', accentHex: 0x93c5fd, portalHex: 0x2563eb, rimHex: 0x60a5fa, skyTop: 0x1d4b8a, skyMid: 0x5c94cf },
  { name: 'Ngai Tuyết Tĩnh Lặng', bossName: 'VỆ THẦN TUYẾT SƠN', accentHex: 0xe0f2fe, portalHex: 0x0284c7, rimHex: 0x93c5fd, skyTop: 0x205996, skyMid: 0x6ba7db },
  { name: 'Bạch Kim Thánh Điện', bossName: 'BẠCH KIM THÁNH VỆ', mapTheme: 'stage20', bonusCoins: 3, accentHex: 0xf1f5f9, portalHex: 0x38bdf8, rimHex: 0xe2e8f0, skyTop: 0x1e5c9c, skyMid: 0x7ab6e8 },

  { name: 'Cửa Long Môn', bossName: 'HỘ THẦN LONG MÔN', accentHex: 0xfde047, portalHex: 0xeab308, rimHex: 0xf59e0b, skyTop: 0x205791, skyMid: 0x679fd4 },
  { name: 'Thềm Kim Long', bossName: 'CHIẾN TƯỚNG KIM LONG', accentHex: 0xfbbf24, portalHex: 0xd97706, rimHex: 0xfde047, skyTop: 0x22538a, skyMid: 0x6599cf },
  { name: 'Đài Phượng Hoàng', bossName: 'HỘ THẦN HỎA LONG', accentHex: 0xfb7185, portalHex: 0xe11d48, rimHex: 0xf59e0b, skyTop: 0x264b80, skyMid: 0x648fc4 },
  { name: 'Thánh Tích Cửu Thiên', bossName: 'CỬU THIÊN CHIẾN THẦN', accentHex: 0xfde68a, portalHex: 0xf59e0b, rimHex: 0xfbbf24, skyTop: 0x1e518f, skyMid: 0x659bd4 },
  { name: 'Thái Dương Thần Điện', bossName: 'THÁI DƯƠNG CHÍ TÔN', mapTheme: 'stage25', bonusCoins: 4, accentHex: 0xfff3b0, portalHex: 0xfbbf24, rimHex: 0xf59e0b, skyTop: 0x1b5da3, skyMid: 0x78b9ed },
];

const SAWTOOTH_CURVE = [0.90, 0.96, 1.02, 1.08, 1.14];

export const STAGES = STAGE_DEFS.map((def, idx) => {
  const id = idx + 1;
  const t = idx / (STAGE_DEFS.length - 1);
  // Đường cong tăng tiến mượt qua 5 tầng sức mạnh tương ứng 5 trái năng lực
  const baseHpMul = 0.70 + t * 2.15 + t * t * 1.45;
  const baseDmgMul = 0.70 + t * 1.10 + t * t * 0.55;
  // Nhịp độ khó răng cưa theo từng cụm 5 màn (Màn 1 giữ tiêu chuẩn 1.0x)
  const sawtoothScale = id === 1 ? 1.0 : SAWTOOTH_CURVE[(id - 1) % 5];
  // Mốc Màn 20 (+10% cộng dồn -> 1.254x) và Màn 25 (+20% cộng dồn -> 1.368x)
  const milestoneScale = id === 20 ? 1.10 : id === 25 ? 1.20 : 1.0;
  const hpMul = +(baseHpMul * sawtoothScale * milestoneScale).toFixed(3);
  const dmgMul = +(baseDmgMul * sawtoothScale * milestoneScale).toFixed(3);
  const speedMul = +(0.85 + t * 0.37).toFixed(2);
  const telegraphMul = +(1.25 - t * 0.43).toFixed(2);
  const bossMaxHp = Math.round(900 * hpMul);

  return {
    id,
    name: def.name,
    bossName: def.bossName,
    mapTheme: def.mapTheme || 'default',
    bonusCoins: def.bonusCoins || 0,
    accentHex: def.accentHex,
    portalHex: def.portalHex,
    rimHex: def.rimHex,
    skyTop: def.skyTop,
    skyMid: def.skyMid,
    hpMul,
    dmgMul,
    speedMul,
    telegraphMul,
    bossMaxHp,
    waves: ['melee', 'charger', 'melee', 'charger', 'boss'],
  };
});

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
  bossRewardCoins: 3,
};

export function getBossRewardCoins(stageIdx) {
  const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIdx))];
  return MINIONS.bossRewardCoins + (st?.bonusCoins || 0);
}

export const ENCOUNTER_FX = {
  dissolveDuration: 0.75,
  portalDuration: 0.85,
  preBossHealRatio: 0.3,
};

export const HOTBAR_SLOTS = [
  { id: 'brawler', key: '1', label: 'Quyền', name: 'Cận chiến', kind: 'weapon', locked: false },
  { id: 'sword', key: '2', label: 'Kiếm', name: 'Kiếm cổ ngữ', kind: 'weapon', locked: false },
  { id: 'fruit', key: '3', label: 'Trái', name: 'Trái năng lực', kind: 'fruit', locked: false },
  { id: 'locked_4', key: '4', label: 'Sắp mở', name: 'Ô trang bị', kind: 'locked', locked: true },
  { id: 'locked_plus', key: '+', label: 'Sắp mở', name: 'Ô mở rộng', kind: 'locked', locked: true },
];

export const STATS_CONFIG = {
  storageKey: 'tth_progress_v1',
  baseParryDamage: 18,
  branches: [
    { id: 'melee', label: 'Cận chiến', desc: 'Tăng sát thương Quyền, Trái (Z/X) & Phản đòn' },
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

export const DEV_CONFIG = {
  activeKey: 'aegis_dev_active',
  progressKey: 'aegis_dev_progress',
  backupKey: 'aegis_dev_real_backup',
  codeDigest: '561e3a7020c7b5aa',
  startingCoins: 999,
};

function hashAccessCode(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ (c + i * 31), 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function verifyDevAccessCode(rawInput) {
  const normalized = String(rawInput ?? '').trim();
  if (!normalized) return false;
  return hashAccessCode(normalized) === DEV_CONFIG.codeDigest;
}

export function isDevModeActive() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage) && window.localStorage.getItem(DEV_CONFIG.activeKey) === '1';
  } catch {
    return false;
  }
}

export function createDevProgress() {
  const allFruits = FRUITS.map((f) => f.id);
  const allSwords = SWORDS.map((s) => s.id);
  return normalizeProgress({
    coins: DEV_CONFIG.startingCoins,
    stats: { melee: 0, defense: 0, energy: 0, sword: 0 },
    ownedFruits: allFruits,
    equippedFruit: allFruits[0] || null,
    ownedSwords: allSwords,
    equippedSword: 'rune',
    unlockedStage: STAGES.length,
  });
}

export function createDefaultProgress() {
  return {
    coins: 0,
    stats: { melee: 0, defense: 0, energy: 0, sword: 0 },
    ownedFruits: [],
    equippedFruit: null,
    ownedSwords: ['rune'],
    equippedSword: 'rune',
    unlockedStage: 1,
  };
}

export function normalizeProgress(raw) {
  const def = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return def;
  const coins = Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : 0;
  const st = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const clampLvl = (v) => (Number.isFinite(v) && v >= 0 ? Math.min(999, Math.floor(v)) : 0);

  const validFruitIds = new Set(FRUITS.map((f) => f.id));
  const ownedFruits = Array.isArray(raw.ownedFruits)
    ? Array.from(new Set(raw.ownedFruits.filter((id) => typeof id === 'string' && validFruitIds.has(id))))
    : [];
  const equippedFruit =
    typeof raw.equippedFruit === 'string' && ownedFruits.includes(raw.equippedFruit)
      ? raw.equippedFruit
      : null;

  const validSwordIds = new Set(SWORDS.map((s) => s.id));
  const rawOwnedSwords = Array.isArray(raw.ownedSwords)
    ? raw.ownedSwords.filter((id) => typeof id === 'string' && validSwordIds.has(id))
    : [];
  const ownedSwords = Array.from(new Set(['rune', ...rawOwnedSwords]));
  const equippedSword =
    typeof raw.equippedSword === 'string' && ownedSwords.includes(raw.equippedSword)
      ? raw.equippedSword
      : 'rune';

  const unlockedStage =
    Number.isFinite(raw.unlockedStage) && raw.unlockedStage >= 1
      ? Math.min(STAGES.length, Math.floor(raw.unlockedStage))
      : 1;

  return {
    coins,
    stats: {
      melee: clampLvl(st.melee),
      defense: clampLvl(st.defense),
      energy: clampLvl(st.energy),
      sword: clampLvl(st.sword),
    },
    ownedFruits,
    equippedFruit,
    ownedSwords,
    equippedSword,
    unlockedStage,
  };
}

export function loadProgress() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return createDefaultProgress();
    if (isDevModeActive()) {
      const devRaw = window.localStorage.getItem(DEV_CONFIG.progressKey);
      if (!devRaw) return createDevProgress();
      return normalizeProgress(JSON.parse(devRaw));
    }
    const raw = window.localStorage.getItem(STATS_CONFIG.storageKey);
    if (!raw) return createDefaultProgress();
    return normalizeProgress(JSON.parse(raw));
  } catch {
    return isDevModeActive() ? createDevProgress() : createDefaultProgress();
  }
}

export function saveProgress(progress) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const key = isDevModeActive() ? DEV_CONFIG.progressKey : STATS_CONFIG.storageKey;
    window.localStorage.setItem(key, JSON.stringify(normalizeProgress(progress)));
    return true;
  } catch {
    return false;
  }
}

export function activateDevMode() {
  const devProgress = createDevProgress();
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (!isDevModeActive()) {
        const realRaw = window.localStorage.getItem(STATS_CONFIG.storageKey);
        window.localStorage.setItem(
          DEV_CONFIG.backupKey,
          JSON.stringify({ existed: realRaw !== null, raw: realRaw }),
        );
        window.localStorage.setItem(DEV_CONFIG.activeKey, '1');
      }
      window.localStorage.setItem(DEV_CONFIG.progressKey, JSON.stringify(devProgress));
    }
  } catch {
    // ignore storage errors
  }
  return devProgress;
}

export function deactivateDevMode() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const backupStr = window.localStorage.getItem(DEV_CONFIG.backupKey);
      if (backupStr) {
        try {
          const parsed = JSON.parse(backupStr);
          if (parsed && parsed.existed && typeof parsed.raw === 'string') {
            window.localStorage.setItem(STATS_CONFIG.storageKey, parsed.raw);
          } else {
            window.localStorage.removeItem(STATS_CONFIG.storageKey);
          }
        } catch {
          // keep existing storageKey intact if backup JSON somehow invalid
        }
      }
      window.localStorage.removeItem(DEV_CONFIG.activeKey);
      window.localStorage.removeItem(DEV_CONFIG.progressKey);
      window.localStorage.removeItem(DEV_CONFIG.backupKey);
    }
  } catch {
    // ignore storage errors
  }
  return loadProgress();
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
    meleeLevel: melee,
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
  return isTouchDevice() ? 'HIGH' : 'LOW';
}

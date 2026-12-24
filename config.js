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

export function basePlayerDamageMul(stageId = 1) {
  const s = Math.max(1, Math.min(25, Number(stageId) || 1));
  const t = (s - 1) / 24;
  return +(1 + t * 1.55 + t * t * 1.25).toFixed(3);
}

export function basePlayerDamage(stageId = 1) {
  return Math.round(PLAYER.combo[0].baseDamage * basePlayerDamageMul(stageId));
}

export function basePlayerMaxHP(stageId = 1) {
  const s = Math.max(1, Math.min(25, Number(stageId) || 1));
  const t = (s - 1) / 24;
  return Math.round(PLAYER.maxHp * (1 + t * 1.15 + t * t * 0.65));
}

export function basePlayerMaxStamina(stageId = 1) {
  const s = Math.max(1, Math.min(25, Number(stageId) || 1));
  const t = (s - 1) / 24;
  return Math.round(PLAYER.maxStamina * (1 + t * 0.45));
}

export function basePlayerStaminaRegen(stageId = 1) {
  const s = Math.max(1, Math.min(25, Number(stageId) || 1));
  const t = (s - 1) / 24;
  return +(PLAYER.staminaRegenRate * (1 + t * 0.35)).toFixed(1);
}

export function computeFruitSkillDamage(fruitId, key, stageOrMul = 1) {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit) return 0;
  const sk = fruit[key];
  if (!sk) return 0;
  const mul = stageOrMul > 0 && stageOrMul < 10 && !Number.isInteger(stageOrMul)
    ? stageOrMul
    : basePlayerDamageMul(stageOrMul || 1);
  return Math.round(sk.baseDamage * mul);
}

export function computeFruitBurnTickDamage(fruitId, key, stageOrMul = 1) {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit) return 0;
  const sk = fruit[key];
  if (!sk || !sk.burnTickDamage) return 0;
  const mul = stageOrMul > 0 && stageOrMul < 10 && !Number.isInteger(stageOrMul)
    ? stageOrMul
    : basePlayerDamageMul(stageOrMul || 1);
  return Math.round(sk.burnTickDamage * mul);
}

// Võ Quỷ Nguyệt Quyền (Ô 1 nâng cấp sau khi vượt Hầm Ngục 3 Tầng tại Màn 10)
export const DEMON_MOON = {
  id: 'demon_moon',
  name: 'Quỷ Nguyệt Quyền',
  shortName: 'Quỷ Nguyệt',
  cssPrimary: '#ff3a54',
  unlockStage: 10,
  icon: './assets/1000015474.png',
  palette: {
    obsidian: 0x140b12,
    crimson: 0xd91426,
    glowCrimson: 0xff2a44,
    silver: 0xe8f0ff,
  },
  combo: [
    {
      index: 0,
      name: 'demon1',
      baseDamage: 22,
      meleeScaling: 4.5,
      range: 3.35,
      arcDeg: 112,
      forwardStep: 2.5,
      windup: 0.055,
      active: 0.09,
      recovery: 0.12,
      hitstop: 0.035,
      shake: 0.18,
      soundRate: 1.0,
    },
    {
      index: 1,
      name: 'demon2',
      baseDamage: 25,
      meleeScaling: 5.0,
      range: 3.45,
      arcDeg: 116,
      forwardStep: 2.7,
      windup: 0.055,
      active: 0.09,
      recovery: 0.125,
      hitstop: 0.035,
      shake: 0.22,
      soundRate: 1.08,
    },
    {
      index: 2,
      name: 'demon3',
      baseDamage: 36,
      meleeScaling: 6.5,
      range: 3.75,
      arcDeg: 128,
      forwardStep: 3.6,
      windup: 0.08,
      active: 0.11,
      recovery: 0.16,
      hitstop: 0.075,
      shake: 0.44,
      soundRate: 0.88,
    },
  ],
  z: {
    id: 'z',
    name: 'Nguyệt Húc — Phá Không',
    shortName: 'Nguyệt Húc',
    desc: 'Lao tốc độ cao kèm luồng khí đỏ-bạc xoắn quanh người, khựng nhẹ khi chạm địch rồi bùng nổ đẩy lùi cực mạnh.',
    baseDamage: 74,
    meleeScaling: 13.0,
    cooldown: 4.2,
    staminaCost: 26,
    distance: 11.0,
    speed: 36.0,
    width: 2.8,
    stickDuration: 0.15,
    knockback: 8.5,
    hitstop: 0.065,
    shake: 0.68,
  },
  x: {
    id: 'x',
    name: 'Tứ Phương Nguyệt Ảnh',
    shortName: 'Nguyệt Ảnh',
    desc: 'Thoắt hiện chớp nhoáng 4 hướng quanh mục tiêu tung 4 đòn chéo đỏ-bạc, nhát cuối kích nổ sóng chấn.',
    baseDamage: 108,
    meleeScaling: 17.0,
    hitWeights: [0.22, 0.22, 0.22, 0.34],
    hitRates: [1.0, 1.07, 1.14, 0.9],
    cooldown: 6.5,
    staminaCost: 34,
    radius: 3.2,
    castRange: 10.5,
    totalDuration: 0.56,
    iFrames: 0.64,
    hitstopFinisher: 0.065,
    shake: 0.78,
  },
};

export function computeDemonMoonComboDamage(comboIdx, stageOrMul = 1) {
  const step = DEMON_MOON.combo[Math.max(0, Math.min(DEMON_MOON.combo.length - 1, comboIdx || 0))];
  const mul = stageOrMul > 0 && stageOrMul < 10 && !Number.isInteger(stageOrMul)
    ? stageOrMul
    : basePlayerDamageMul(stageOrMul || 1);
  return Math.round(step.baseDamage * mul);
}

export function computeDemonMoonSkillDamage(key, stageOrMul = 1) {
  const sk = DEMON_MOON[key];
  if (!sk) return 0;
  const mul = stageOrMul > 0 && stageOrMul < 10 && !Number.isInteger(stageOrMul)
    ? stageOrMul
    : basePlayerDamageMul(stageOrMul || 1);
  return Math.round(sk.baseDamage * mul);
}

// Hầm Ngục 3 Tầng huyền bí (nhận thử thách từ NPC Tông Sư tại Màn 10)
export const DUNGEON = {
  title: 'Hầm Ngục Quỷ Nguyệt',
  sanctuaryBridgeStartX: 16.5,
  sanctuaryBridgeEndX: 26.8,
  sanctuaryTerraceX: 29.8,
  sanctuaryTerraceZ: 0,
  sanctuaryTerraceRadius: 4.9,
  npcName: 'Tông Sư Quỷ Nguyệt',
  npcGreeting:
    'Ta là người giữ tàn tích Quỷ Nguyệt Quyền. Nếu muốn bước vào môn võ cấm kỵ này, hãy vượt qua Hầm Ngục 3 Tầng dưới lòng đất.',
  npcVictoryDialogue:
    'Khá lắm! Thân pháp và tâm khí của ngươi đã đủ gánh sức mạnh Quỷ Nguyệt. Từ giờ, Quỷ Nguyệt Quyền thuộc về ngươi!',
  unlockRewardLines: [
    'Combo 3 đòn Quỷ Nguyệt Quyền: tốc độ cao, vệt trăng khuyết đen-đỏ-bạc & lực đánh nặng.',
    'Chiêu Z — Nguyệt Húc: lao xoắn phá không, áp sát rồi kích nổ đẩy lùi cực mạnh.',
    'Chiêu X — Tứ Phương Nguyệt Ảnh: thoắt hiện 4 hướng quanh địch chém liên hoàn và kết liễu nổ chấn.',
  ],
  floor1: {
    title: 'Tầng 1 · Hành Lang Cổ',
    sub: 'Tiến tới cổng dịch chuyển cuối hành lang',
    corridorHalfWidth: 4.7,
    corridorStartZ: 6.5,
    corridorEndZ: -26.5,
    portalZ: -23.8,
    portalRadius: 2.3,
  },
  floor2: {
    title: 'Tầng 2 · Đấu Trường Bầy Quỷ Khuyển',
    sub: 'Hạ 5 Quỷ Khuyển (2 → 3) và Boss Tam Đầu Khuyển',
    arenaRadius: 17.6,
    waves: [2, 3],
    hound: {
      name: 'Quỷ Khuyển',
      maxHp: 215,
      damage: 22,
      moveSpeed: 6.4,
      hitRadius: 0.92,
      chestHeight: 1.05,
      engageRange: 4.8,
      lungeRange: 5.4,
      telegraphDuration: 0.52,
      lungeDuration: 0.28,
      recoverDuration: 0.66,
      rewardCoins: 2,
    },
    boss: {
      name: 'TAM ĐẦU KHUYỂN',
      maxHp: 1750,
      damage: 30,
      moveSpeed: 5.4,
      hitRadius: 1.55,
      chestHeight: 1.55,
      rewardCoins: 8,
    },
    portalZ: -13.2,
    portalRadius: 2.4,
  },
  floor3: {
    title: 'Tầng 3 · Võ Đài Trăng Máu',
    sub: 'Đánh bại Võ Sư Quỷ Nguyệt để lĩnh ngộ võ học',
    arenaRadius: 17.6,
    boss: {
      name: 'VÕ SƯ QUỶ NGUYỆT',
      maxHp: 2400,
      damage: 32,
      moveSpeed: 6.2,
      hitRadius: 0.85,
      chestHeight: 1.5,
      rewardCoins: 15,
    },
  },
};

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

export function computeSwordComboDamage(swordId, stepIndex, stageOrMul = 1) {
  const step = PLAYER.combo[Math.max(0, Math.min(2, stepIndex || 0))];
  const sword = SWORD_BY_ID[swordId] || SWORD_BY_ID.rune;
  const mul = stageOrMul > 0 && stageOrMul < 10 && !Number.isInteger(stageOrMul)
    ? stageOrMul
    : basePlayerDamageMul(stageOrMul || 1);
  return Math.round(step.baseDamage * step.multiplier * sword.damageMul * mul);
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

export const STORAGE_KEY = 'tth_progress_v1';

// Hệ thống 3 Thẻ Chúc Phúc theo cụm màn & tự co giãn Boss mềm
export const BLESSING_STAGES = [1, 5, 10, 15, 20, 25];
export const REROLL_COSTS = [50, 100, 150];

export const BLESSING_RARITIES = {
  common: { id: 'common', label: 'Phổ Thông', powerWeight: 0.12, cssClass: 'is-common' },
  rare: { id: 'rare', label: 'Hiếm', powerWeight: 0.24, cssClass: 'is-rare' },
  legendary: { id: 'legendary', label: 'Huyền Thoại', powerWeight: 0.42, cssClass: 'is-legendary' },
};

export const BLESSING_CARDS = [
  // 8 thẻ BUFF (mở từ Màn 1, quay ra Phổ Thông hoặc Hiếm)
  {
    id: 'power',
    type: 'buff',
    name: 'Cường Lực',
    icon: '⚔',
    minStage: 1,
    values: {
      common: { dmgMul: 1.15, desc: 'Tăng +15% sát thương mọi đòn đánh và kỹ năng.' },
      rare: { dmgMul: 1.28, desc: 'Tăng +28% sát thương mọi đòn đánh và kỹ năng.' },
    },
  },
  {
    id: 'haste',
    type: 'buff',
    name: 'Tốc Kích',
    icon: '⚡',
    minStage: 1,
    values: {
      common: { attackSpeedMul: 1.15, desc: 'Tăng +15% tốc độ vung đòn đánh thường.' },
      rare: { attackSpeedMul: 1.25, desc: 'Tăng +25% tốc độ vung đòn đánh thường.' },
    },
  },
  {
    id: 'crit',
    type: 'buff',
    name: 'Bạo Kích',
    icon: '✦',
    minStage: 1,
    values: {
      common: { critChance: 0.12, critDmgBonus: 0.25, desc: 'Tăng +12% tỉ lệ chí mạng và +25% sát thương chí mạng.' },
      rare: { critChance: 0.22, critDmgBonus: 0.45, desc: 'Tăng +22% tỉ lệ chí mạng và +45% sát thương chí mạng.' },
    },
  },
  {
    id: 'cdr',
    type: 'buff',
    name: 'Linh Hoạt',
    icon: '↻',
    minStage: 1,
    values: {
      common: { cdrMul: 0.85, desc: 'Giảm 15% thời gian hồi chiêu Z và X.' },
      rare: { cdrMul: 0.75, desc: 'Giảm 25% thời gian hồi chiêu Z và X.' },
    },
  },
  {
    id: 'vitality',
    type: 'buff',
    name: 'Sinh Khí',
    icon: '♥',
    minStage: 1,
    values: {
      common: { hpMul: 1.20, desc: 'Tăng +20% máu tối đa và hồi ngay phần tăng thêm.' },
      rare: { hpMul: 1.35, desc: 'Tăng +35% máu tối đa và hồi ngay phần tăng thêm.' },
    },
  },
  {
    id: 'lifesteal',
    type: 'buff',
    name: 'Hút Huyết',
    icon: '◆',
    minStage: 1,
    values: {
      common: { lifestealPct: 0.04, desc: 'Hồi 4% máu tối đa khi chí mạng hoặc hạ địch.' },
      rare: { lifestealPct: 0.07, desc: 'Hồi 7% máu tối đa khi chí mạng hoặc hạ địch.' },
    },
  },
  {
    id: 'bosshunter',
    type: 'buff',
    name: 'Thợ Săn Boss',
    icon: '♛',
    minStage: 1,
    values: {
      common: { bossDmgMul: 1.20, desc: 'Tăng +20% sát thương khi đánh trúng Boss.' },
      rare: { bossDmgMul: 1.35, desc: 'Tăng +35% sát thương khi đánh trúng Boss.' },
    },
  },
  {
    id: 'agility',
    type: 'buff',
    name: 'Nhẹ Bước',
    icon: '➤',
    minStage: 1,
    values: {
      common: { moveSpeedMul: 1.15, dashCdMul: 0.82, desc: 'Tăng +15% tốc chạy và giảm 18% hồi lướt.' },
      rare: { moveSpeedMul: 1.25, dashCdMul: 0.70, desc: 'Tăng +25% tốc chạy và giảm 30% hồi lướt.' },
    },
  },
  // 4 thẻ KỸ NĂNG (mở từ Màn 5 trở lên, luôn Huyền Thoại)
  {
    id: 'moon_wave',
    type: 'skill',
    name: 'Nguyệt Trảm',
    icon: '☽',
    minStage: 5,
    values: {
      legendary: { desc: 'Đòn đánh thường thứ 3 phóng sóng trăng khuyết tầm ngắn gây sát thương diện rộng.' },
    },
  },
  {
    id: 'dash_echo',
    type: 'skill',
    name: 'Tàn Ảnh Lướt',
    icon: '◌',
    minStage: 5,
    values: {
      legendary: { desc: 'Mỗi lần lướt để lại tàn ảnh phát nổ sau 0.6s gây sát thương diện rộng.' },
    },
  },
  {
    id: 'blood_mark',
    type: 'skill',
    name: 'Huyết Ấn',
    icon: '◉',
    minStage: 5,
    values: {
      legendary: { desc: 'Đòn trúng tích ấn đỏ; đủ 5 ấn phát nổ AoE dữ dội.' },
    },
  },
  {
    id: 'chain_lightning',
    type: 'skill',
    name: 'Lôi Liên',
    icon: '☈',
    minStage: 5,
    values: {
      legendary: { desc: 'Đòn chí mạng phóng tia sét nối tới tối đa 2 mục tiêu gần nhất.' },
    },
  },
];

export const BLESSING_BY_ID = Object.fromEntries(BLESSING_CARDS.map((c) => [c.id, c]));

export function getBlessingExpiryStage(sourceStage) {
  const s = Number(sourceStage) || 1;
  if (s < 5) return 5;
  if (s < 10) return 10;
  if (s < 15) return 15;
  if (s < 20) return 20;
  if (s < 25) return 25;
  return null;
}

export function getBlessingDurationLabel(sourceStage) {
  const s = Number(sourceStage) || 1;
  if (s < 5) return 'Hiệu lực: Màn 2–4';
  if (s < 10) return 'Hiệu lực: Màn 6–9';
  if (s < 15) return 'Hiệu lực: Màn 11–14';
  if (s < 20) return 'Hiệu lực: Màn 16–19';
  if (s < 25) return 'Hiệu lực: Màn 21–24';
  return 'Hiệu lực hết hành trình / cho lần chơi lại';
}

export function getBlessingMiniLabel(sourceStage) {
  const s = Number(sourceStage) || 1;
  if (s < 5) return 'M2–4';
  if (s < 10) return 'M6–9';
  if (s < 15) return 'M11–14';
  if (s < 20) return 'M16–19';
  if (s < 25) return 'M21–24';
  return '∞';
}

export function getBlessingCardView(activeOrPick) {
  if (!activeOrPick || typeof activeOrPick !== 'object') return null;
  const def = BLESSING_BY_ID[activeOrPick.id];
  if (!def) return null;
  const rarity = def.type === 'skill'
    ? 'legendary'
    : (activeOrPick.rarity === 'rare' ? 'rare' : 'common');
  const rarityMeta = BLESSING_RARITIES[rarity] || BLESSING_RARITIES.common;
  const val = def.values[rarity] || def.values.common || def.values.legendary || {};
  return {
    id: def.id,
    type: def.type,
    typeLabel: def.type === 'skill' ? 'KỸ NĂNG' : 'BUFF',
    rarity,
    rarityLabel: rarityMeta.label,
    cssClass: rarityMeta.cssClass,
    powerWeight: rarityMeta.powerWeight,
    icon: def.icon,
    name: def.name,
    desc: val.desc || '',
    stats: val,
    sourceStage: activeOrPick.sourceStage || 1,
    expiresBeforeStage: activeOrPick.expiresBeforeStage !== undefined
      ? activeOrPick.expiresBeforeStage
      : getBlessingExpiryStage(activeOrPick.sourceStage || 1),
    durationLabel: getBlessingDurationLabel(activeOrPick.sourceStage || 1),
    miniLabel: getBlessingMiniLabel(activeOrPick.sourceStage || 1),
  };
}

export function computeBlessingEffects(activeBlessing) {
  const fx = {
    dmgMul: 1,
    attackSpeedMul: 1,
    critChance: 0,
    critDmgBonus: 0,
    cdrMul: 1,
    hpMul: 1,
    lifestealPct: 0,
    bossDmgMul: 1,
    moveSpeedMul: 1,
    dashCdMul: 1,
    hasMoonWave: false,
    hasDashEcho: false,
    hasBloodMark: false,
    hasChainLightning: false,
    powerWeight: 0,
  };
  const view = getBlessingCardView(activeBlessing);
  if (!view) return fx;
  fx.powerWeight = view.powerWeight;
  const v = view.stats || {};
  if (v.dmgMul) fx.dmgMul = v.dmgMul;
  if (v.attackSpeedMul) fx.attackSpeedMul = v.attackSpeedMul;
  if (v.critChance) fx.critChance = v.critChance;
  if (v.critDmgBonus) fx.critDmgBonus = v.critDmgBonus;
  if (v.cdrMul) fx.cdrMul = v.cdrMul;
  if (v.hpMul) fx.hpMul = v.hpMul;
  if (v.lifestealPct) fx.lifestealPct = v.lifestealPct;
  if (v.bossDmgMul) fx.bossDmgMul = v.bossDmgMul;
  if (v.moveSpeedMul) fx.moveSpeedMul = v.moveSpeedMul;
  if (v.dashCdMul) fx.dashCdMul = v.dashCdMul;
  if (view.id === 'moon_wave') fx.hasMoonWave = true;
  if (view.id === 'dash_echo') fx.hasDashEcho = true;
  if (view.id === 'blood_mark') fx.hasBloodMark = true;
  if (view.id === 'chain_lightning') fx.hasChainLightning = true;
  return fx;
}

export function rollBlessingChoices(stageId = 1, currentIds = [], rng = Math.random) {
  const s = Math.max(1, Math.floor(Number(stageId) || 1));
  const buffPool = BLESSING_CARDS.filter((c) => c.type === 'buff');
  const skillPool = s >= 5 ? BLESSING_CARDS.filter((c) => c.type === 'skill') : [];
  const excluded = new Set(Array.isArray(currentIds) ? currentIds : []);
  const chosenIds = new Set();
  const picks = [];

  const rollRarity = (forceRarePlus = false) => {
    const r = rng();
    if (s < 5) {
      // Màn 1: 100% Buff, không có Huyền Thoại
      if (forceRarePlus) return 'rare';
      return r < 0.67 ? 'common' : 'rare';
    }
    if (forceRarePlus) {
      // >= Màn 10 đảm bảo có ít nhất 1 Hiếm+ mà không ép Kỹ năng
      return r < 0.72 ? 'rare' : 'legendary';
    }
    if (r < 0.60) return 'common';
    if (r < 0.90) return 'rare';
    return 'legendary';
  };

  const pickFrom = (pool) => {
    const fresh = pool.filter((c) => !chosenIds.has(c.id) && !excluded.has(c.id));
    const usable = fresh.length > 0 ? fresh : pool.filter((c) => !chosenIds.has(c.id));
    if (usable.length === 0) return null;
    const idx = Math.floor(rng() * usable.length) % usable.length;
    return usable[idx];
  };

  for (let i = 0; i < 3; i++) {
    let rarity = rollRarity(false);
    let card = null;
    if (rarity === 'legendary' && skillPool.length > 0) {
      card = pickFrom(skillPool);
      if (!card) rarity = 'rare';
    }
    if (!card) {
      if (rarity === 'legendary') rarity = 'rare';
      card = pickFrom(buffPool);
    }
    if (!card) break;
    chosenIds.add(card.id);
    picks.push({
      id: card.id,
      type: card.type,
      rarity: card.type === 'skill' ? 'legendary' : rarity,
      sourceStage: s,
      expiresBeforeStage: getBlessingExpiryStage(s),
    });
  }

  // Từ Màn 10 trở lên: đảm bảo có ít nhất 1 thẻ Hiếm hoặc Huyền Thoại
  if (s >= 10 && picks.length > 0 && !picks.some((p) => p.rarity === 'rare' || p.rarity === 'legendary')) {
    const slotIdx = Math.floor(rng() * picks.length) % picks.length;
    const newRarity = rollRarity(true);
    if (newRarity === 'legendary' && skillPool.length > 0) {
      const alt = pickFrom(skillPool);
      if (alt) {
        picks[slotIdx] = {
          id: alt.id,
          type: 'skill',
          rarity: 'legendary',
          sourceStage: s,
          expiresBeforeStage: getBlessingExpiryStage(s),
        };
      } else {
        picks[slotIdx].rarity = 'rare';
      }
    } else {
      picks[slotIdx].rarity = 'rare';
    }
  }

  return picks;
}

const FRUIT_POWER_WEIGHT = {
  rubber: 1.08,
  lightning: 1.16,
  flame: 1.24,
  ice: 1.32,
  dragon: 1.42,
};

export function getPlayerPower(state) {
  const prog = state?.progress || state || {};
  const ownedSwords = Array.isArray(prog.ownedSwords) ? prog.ownedSwords : ['rune'];
  const ownedFruits = Array.isArray(prog.ownedFruits) ? prog.ownedFruits : [];

  let bestSwordMul = 1.0;
  for (let i = 0; i < ownedSwords.length; i++) {
    const sw = SWORD_BY_ID[ownedSwords[i]];
    if (!sw) continue;
    const critFactor = sw.critChance ? 1 + sw.critChance * ((sw.critMultiplier || 1) - 1) : 1;
    const eff = sw.damageMul * (0.55 + (sw.speedMul || 1) * 0.45) * critFactor;
    if (eff > bestSwordMul) bestSwordMul = eff;
  }

  let bestFruitMul = 1.0;
  for (let i = 0; i < ownedFruits.length; i++) {
    const w = FRUIT_POWER_WEIGHT[ownedFruits[i]] || 1.0;
    if (w > bestFruitMul) bestFruitMul = w;
  }

  const styleMul = prog.hasDemonMoonStyle ? 1.35 : 1.0;
  const baseWeaponPower = Math.max(styleMul, bestSwordMul) * (1 + (bestFruitMul - 1) * 0.5);
  const view = getBlessingCardView(prog.activeBlessing);
  const blessingWeight = view ? view.powerWeight : 0;
  return +(baseWeaponPower * (1 + blessingWeight)).toFixed(3);
}

export function expectedPower(stageId = 1) {
  const s = Math.max(1, Math.min(25, Number(stageId) || 1));
  const t = (s - 1) / 24;
  return +(1.0 + t * 0.85).toFixed(3);
}

export function baseBossHP(stageId = 1) {
  const idx = Math.max(0, Math.min(STAGES.length - 1, Math.floor(Number(stageId) || 1) - 1));
  const st = STAGES[idx];
  const isMilestone = [10, 15, 20, 25].includes(st.id);
  return Math.round(st.bossMaxHp * (isMilestone ? 1.32 : 1.0));
}

export function computeScaledBossStats(stageId = 1, scalingState = null) {
  const s = Math.max(1, Math.min(STAGES.length, Math.floor(Number(stageId) || 1)));
  const pPower = getPlayerPower(scalingState);
  const ePower = expectedPower(s);
  const rawScale = Math.pow(Math.max(0.1, pPower / Math.max(0.5, ePower)), 0.55);
  const hpScale = Math.max(0.80, Math.min(1.60, rawScale));
  const bossHP = Math.round(baseBossHP(s) * hpScale);

  const prog = scalingState?.progress || scalingState || {};
  const bFx = computeBlessingEffects(prog.activeBlessing);
  const playerMaxHp = Number.isFinite(scalingState?.playerMaxHp) && scalingState.playerMaxHp > 0
    ? scalingState.playerMaxHp
    : Math.round(basePlayerMaxHP(s) * bFx.hpMul);
  const maxHeavyDamage = Math.max(12, Math.round(playerMaxHp * 0.38));

  return {
    stageId: s,
    playerPower: pPower,
    expectedPower: ePower,
    hpScale: +hpScale.toFixed(3),
    bossHP,
    playerMaxHp,
    maxHeavyDamage,
  };
}

// Giữ hằng số tương thích khóa lưu cũ (tth_progress_v1)
export const STATS_CONFIG = {
  storageKey: STORAGE_KEY,
  baseParryDamage: 18,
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
    ownedFruits: allFruits,
    equippedFruit: allFruits[0] || null,
    ownedSwords: allSwords,
    equippedSword: 'rune',
    unlockedStage: STAGES.length,
    hasDemonMoonStyle: false,
    activeBlessing: null,
  });
}

export function createDefaultProgress() {
  return {
    coins: 0,
    ownedFruits: [],
    equippedFruit: null,
    ownedSwords: ['rune'],
    equippedSword: 'rune',
    unlockedStage: 1,
    hasDemonMoonStyle: false,
    activeBlessing: null,
  };
}

export function normalizeActiveBlessing(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const def = BLESSING_BY_ID[raw.id];
  if (!def) return null;
  const rarity = def.type === 'skill'
    ? 'legendary'
    : (raw.rarity === 'rare' ? 'rare' : 'common');
  const sourceStage = BLESSING_STAGES.includes(Number(raw.sourceStage))
    ? Number(raw.sourceStage)
    : (def.minStage >= 5 ? 5 : 1);
  const expiresBeforeStage = raw.expiresBeforeStage === null
    ? null
    : getBlessingExpiryStage(sourceStage);
  return {
    id: def.id,
    type: def.type,
    rarity,
    sourceStage,
    expiresBeforeStage,
  };
}

export function normalizeProgress(raw) {
  const def = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return def;
  const coins = Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : 0;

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

  // An toàn với dữ liệu cũ: bỏ qua nhánh `stats` thủ công nếu còn trong localStorage
  return {
    coins,
    ownedFruits,
    equippedFruit,
    ownedSwords,
    equippedSword,
    unlockedStage,
    hasDemonMoonStyle: Boolean(raw.hasDemonMoonStyle),
    activeBlessing: normalizeActiveBlessing(raw.activeBlessing),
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

export function computePlayerStats(stageIdOrNull = 1, activeBlessing = null) {
  const stageId = typeof stageIdOrNull === 'number' && Number.isFinite(stageIdOrNull) ? stageIdOrNull : 1;
  const dmgMul = basePlayerDamageMul(stageId);
  const fx = computeBlessingEffects(activeBlessing);
  return {
    stageId,
    damageMul: dmgMul,
    maxHp: Math.round(basePlayerMaxHP(stageId) * fx.hpMul),
    maxStamina: basePlayerMaxStamina(stageId),
    staminaRegen: basePlayerStaminaRegen(stageId),
    comboBonus: 0,
    brawlerDamage: Math.round(PLAYER.brawler.baseDamage * dmgMul),
    skillDamage: Math.round(PLAYER.skill.damage * dmgMul),
    parryDamage: Math.round(STATS_CONFIG.baseParryDamage * dmgMul),
    blessingEffects: fx,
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

// Trung tâm cấu hình duy nhất cho đấu trường, nhân vật, boss, trái năng lực, 25 màn chơi, camera và đồ họa

export const FEEDBACK_FORM_CONFIG = {
  FORM_ACTION_URL:
    'https://docs.google.com/forms/d/e/1FAIpQLSdILCQIpFvk8TgseiGyTXgebUxjCvUVFqlKfPgw51vUXpLXPg/formResponse',
  FORM_VIEW_URL:
    'https://docs.google.com/forms/d/e/1FAIpQLSdILCQIpFvk8TgseiGyTXgebUxjCvUVFqlKfPgw51vUXpLXPg/viewform?usp=pp_url',
  ENTRY_MESSAGE: 'entry.125340135',
  ENTRY_META: '',
  COOLDOWN_MS: 60000,
  MAX_CHARS: 400,
  COOLDOWN_STORAGE_KEY: 'aorFeedbackLastSentAt',
  PENDING_STORAGE_KEY: 'aorFeedbackPendingDraft',
};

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
  icon: 'data:image/webp;base64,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',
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

// Skin Nhân Vật trong CỬA HÀNG SKILL (chỉ thay đổi ngoại hình + nội tại nhẹ, không vào thanh hotbar)
export const SKINS = [
  {
    id: 'knight',
    name: 'Hiệp Sĩ Tàn Tích',
    price: 0,
    icon: null,
    cssPrimary: '#94a3b8',
    subtitle: 'Trang phục mặc định',
    desc: 'Bộ giáp thép cổ ngữ nguyên bản của hiệp sĩ đấu trường.',
    moveSpeedMul: 1.0,
    rubberDmgMul: 1.0,
    demonMoonDmgMul: 1.0,
  },
  {
    id: 'luffy',
    name: 'Luffy Mũ rơm',
    price: 18,
    icon: 'data:image/webp;base64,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',
    iconFallback: './assets/1000015492.png',
    cssPrimary: '#f5c41a',
    subtitle: '+5% tốc chạy · +5% ST Trái Cao Su',
    desc: 'Mũ rơm vàng vành rộng, áo đỏ hở ngực sẹo chữ X, đai eo vàng bay gió và quần xanh bo bông trắng.',
    moveSpeedMul: 1.05,
    rubberDmgMul: 1.05,
    demonMoonDmgMul: 1.0,
  },
  {
    id: 'moon_master',
    name: 'Nguyệt Võ sư',
    price: 22,
    icon: 'data:image/webp;base64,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',
    iconFallback: './assets/1000015491.png',
    cssPrimary: '#ff3a54',
    subtitle: '+5% tốc chạy · +5% ST Quỷ Nguyệt Quyền',
    desc: 'Nón kasa ấn trăng khuyết, mắt đỏ rực, giáp vai đỏ 3 tầng, haori họa tiết lửa huyết & katana hông.',
    moveSpeedMul: 1.05,
    rubberDmgMul: 1.0,
    demonMoonDmgMul: 1.05,
  },
];

export const SKIN_BY_ID = Object.fromEntries(SKINS.map((s) => [s.id, s]));

// Kiếm kiểm thử DEV (chỉ xuất hiện ở Ô 4 khi bật DEV, không lưu vào localStorage thật)
export const DEV_SWORD = {
  id: 'dev_sword',
  name: 'Kiếm Vô Hạn',
  shortName: 'DEV',
  fullName: 'Kiếm Vô Hạn Sát Thương',
  damage: 999999,
  damageMul: 1,
  speedMul: 1.25,
  rangeMul: 1.22,
  critChance: 0,
  critMultiplier: 1.0,
  hit3Wave: false,
  hit3Lightning: false,
  bladeColor: 0x1e080d,
  edgeColor: 0xfacc15,
  edgeEmissive: 0xdc2626,
  scabbardColor: 0x450a0a,
  trimColor: 0xfacc15,
  tsubaColor: 0xfacc15,
  cssPrimary: '#facc15',
  auraOuterColor: 0xdc2626,
  auraInnerColor: 0xfef08a,
  slashColors: [0xfacc15, 0xdc2626, 0xf59e0b],
  slashBorderColors: [0x7f1d1d, 0x991b1b, 0x450a0a],
  sparkBorderColor: 0xfacc15,
  signature: 'dev_sword',
};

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
  fovFirstPerson: 60,
  firstPersonEyeHeight: 1.65,
  firstPersonNear: 0.1,
  defaultNear: 0.25,
};

export const GRAPHICS = {
  HIGH: {
    id: 'HIGH',
    label: 'Cao',
    pixelRatioCap: 1.5,
    fixedPixelRatio: null,
    shadowsEnabled: true,
    shadowMapSize: 1024,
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

export const IGRIS = {
  herald: {
    name: 'Sứ Giả Ngai Trống',
    terraceBridgeStartX: -16.5,
    terraceBridgeEndX: -26.8,
    terraceX: -29.8,
    terraceZ: 0,
    terraceRadius: 4.9,
    safePauseX: -16.0,
    stage5Kicker: 'BÍ ẨN MÀN 5 · ĐÀI ĐÁ PHƯƠNG TÂY',
    stage5Dialogue: [
      'Cậu còn quá yếu… Một ngai vàng trống vẫn đang chờ kẻ đủ tư cách bước qua bóng tối. Hãy gặp lại ta ở Màn 15…',
    ],
    stage15Kicker: 'LÂU ĐÀI CẤM VỰC · MÀN 15',
    stage15Dialogue: [
      'Ngai vàng trống đang thức giấc sau màn sương xanh thẫm. Chỉ huy Hồng Huyết vẫn quỳ gối canh giữ lời thề cũ.',
      'Hãy bước qua Hành Lang Cấm Vực và chứng minh cậu đủ tư cách khiến bóng tối cúi đầu.',
    ],
    stage15DialogueReturning: [
      'Cánh cổng xanh thẫm vẫn mở rộng chờ cậu tại phía cuối Hành Lang Cấm Vực. Hãy bước vào và đối mặt với Hồng Huyết Chỉ Huy.',
    ],
  },
  corridor: {
    name: 'HÀNH LANG CẤM VỰC',
    length: 60,
    width: 9.6,
    height: 17,
    spawnZ: 25.0,
    doorZ: -27.2,
    doorTriggerRadius: 3.4,
  },
  hall: {
    name: 'ĐẠI SẢNH NGAI VÀNG',
    length: 76,
    width: 22,
    height: 30,
    spawnZ: 28.5,
    daisZ: -24.5,
    throneZ: -30.5,
    introTriggerZ: 12.5,
  },
  boss: {
    name: 'IGRIS · HỒNG HUYẾT CHỈ HUY',
    height: 3.8,
    hitRadius: 1.38,
    chestHeight: 2.38,
    moveSpeed: 6.4,
    phase2Threshold: 0.5,
    heavyCapRatio: 0.38,
    rewardCoins: 45,
    telegraph: {
      pierce: 0.65,
      throwSword: 0.72,
      tempest: 0.76,
      lightning: 0.85,
      shadowStep: 0.60,
    },
    recovery: {
      pierce: 1.05,
      throwSword: 1.15,
      tempest: 1.32,
      lightning: 1.35,
      shadowStep: 1.05,
    },
  },
  arise: {
    attempts: [
      {
        step: 1,
        label: 'THẦN PHỤC (1/3)',
        chance: 0,
        text: 'Thần phục thất bại (0%) — Hắn vẫn trung thành với một ngai vàng trống.',
      },
      {
        step: 2,
        label: 'THẦN PHỤC (2/3)',
        chance: 0,
        text: 'Thần phục thất bại (0%) — Ý chí hiệp sĩ quá kiên định! Hãy gọi tên một vị vua thực thụ!',
      },
      {
        step: 3,
        label: 'THẦN PHỤC (3/3)',
        chance: 100,
        text: 'Lưỡi kiếm và lòng trung thành vĩnh cửu của thần… xin thuộc về Chủ Nhân.',
      },
    ],
  },
  ally: {
    name: 'Igris — Bóng Chỉ Huy',
    powerBonus: 0.22,
    followDist: 3.2,
    teleportDist: 13.0,
    attackRange: 5.2,
    reviveSeconds: 4.0,
  },
  palette: {
    bgDeep: 0x0a162d,
    fogBlue: 0x0e1d38,
    stoneDark: 0x263654,
    stoneMid: 0x2f4161,
    stoneHighlight: 0x405780,
    torchBlue: 0x1e88e5,
    torchGlow: 0xb3e5fc,
    runeViolet: 0x7c4dff,
    crimsonArmor: 0xd91426,
    crimsonBright: 0xff1f33,
    obsidianJoint: 0x0b0710,
    visorWhiteViolet: 0xf4dcff,
    shadowArmor: 0x0d0a16,
    shadowViolet: 0x7c4dff,
    shadowVioletGlow: 0xc084fc,
    carpetRed: 0x6e1423,
    goldTrim: 0xa8823c,
  },
};

export function computeIgrisBossStats(scalingState = null) {
  const scaled = computeScaledBossStats(15, scalingState);
  // Điều chỉnh HP mục tiêu trận đánh ~55–75 giây và khóa trần sát thương nặng <= 38% máu tối đa
  const maxHp = Math.round(scaled.bossHP * 1.18);
  const heavyDmg = Math.min(scaled.maxHeavyDamage, Math.max(14, Math.round(scaled.playerMaxHp * 0.34)));
  const lightDmg = Math.min(heavyDmg, Math.max(10, Math.round(scaled.playerMaxHp * 0.22)));
  return {
    ...scaled,
    maxHp,
    lightDmg,
    heavyDmg,
    maxHeavyDamage: scaled.maxHeavyDamage,
  };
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
  const shadowPowerBonus = prog.hasIgrisShadow ? IGRIS.ally.powerBonus : 0;
  return +(baseWeaponPower * (1 + blessingWeight) + shadowPowerBonus).toFixed(3);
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
  codeDigest: '5a0f18dc68c53f1f',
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
  const normalized = String(rawInput ?? '').trim().toUpperCase();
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
    ownedSkins: ['knight'],
    equippedSkin: 'knight',
    unlockedStage: STAGES.length,
    hasDemonMoonStyle: false,
    hasIgrisShadow: false,
    metIgrisHeraldStage5: false,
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
    ownedSkins: ['knight'],
    equippedSkin: 'knight',
    unlockedStage: 1,
    hasDemonMoonStyle: false,
    hasIgrisShadow: false,
    metIgrisHeraldStage5: false,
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

  const validSkinIds = new Set(SKINS.map((s) => s.id));
  const rawOwnedSkins = Array.isArray(raw.ownedSkins)
    ? raw.ownedSkins.filter((id) => typeof id === 'string' && validSkinIds.has(id))
    : [];
  const ownedSkins = Array.from(new Set(['knight', ...rawOwnedSkins]));
  const equippedSkin =
    typeof raw.equippedSkin === 'string' && ownedSkins.includes(raw.equippedSkin)
      ? raw.equippedSkin
      : 'knight';

  // An toàn với dữ liệu cũ: bỏ qua nhánh `stats` thủ công nếu còn trong localStorage
  return {
    coins,
    ownedFruits,
    equippedFruit,
    ownedSwords,
    equippedSword,
    ownedSkins,
    equippedSkin,
    unlockedStage,
    hasDemonMoonStyle: Boolean(raw.hasDemonMoonStyle),
    hasIgrisShadow: Boolean(raw.hasIgrisShadow),
    metIgrisHeraldStage5: Boolean(raw.metIgrisHeraldStage5),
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

export const BGM_CONFIG = {
  milestoneStages: [1, 5, 10, 15, 20, 25],
  tracks: {
    milestone: {
      key: 'milestone',
      src: './assets/final-battle.mp3',
      volume: 0.2,
      loop: true,
      restMs: 0,
    },
    normal: {
      key: 'normal',
      src: './assets/thin-ocarina.mp3',
      volume: 0.18,
      loop: false,
      restMs: 2700,
    },
  },
  crossfadeMs: 800,
  duckRatio: 0.6,
  duckHoldMs: 350,
  duckReleaseMs: 280,
  muteStorageKey: 'soundMuted',
};

export function getBgmTrackForStage(stageId = 1, inDungeon = false) {
  if (inDungeon) return 'milestone';
  const id = Math.floor(Number(stageId) || 1);
  return BGM_CONFIG.milestoneStages.includes(id) ? 'milestone' : 'normal';
}

export function detectRuntimeEnvironment() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isInIframe: false,
      isZalo: false,
      isMessenger: false,
      isFacebook: false,
      isInAppBrowser: false,
      isIOS: false,
      isAndroid: false,
      isSafari: false,
      isChrome: false,
      isMobile: false,
      browserLabel: 'Web',
      contextLabel: 'Direct',
    };
  }
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  const ua = String(navigator.userAgent || '');
  const isZalo = /zalo/i.test(ua);
  const isMessenger = /Messenger|FB_IAB.*Orca/i.test(ua);
  const isFacebook = !isMessenger && /FBAN|FBAV|Facebook/i.test(ua);
  const isInAppBrowser = isZalo || isMessenger || isFacebook;
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isChrome = /Chrome|CriOS|Edg/i.test(ua) && !isInAppBrowser;
  const isSafari = /Safari/i.test(ua) && !isChrome && !isInAppBrowser;
  const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);

  let browserLabel = 'Trình duyệt';
  if (isZalo) browserLabel = 'Zalo';
  else if (isMessenger) browserLabel = 'Messenger';
  else if (isFacebook) browserLabel = 'Facebook';
  else if (isChrome) browserLabel = 'Chrome';
  else if (isSafari) browserLabel = 'Safari';

  return {
    isInIframe,
    isZalo,
    isMessenger,
    isFacebook,
    isInAppBrowser,
    isIOS,
    isAndroid,
    isSafari,
    isChrome,
    isMobile,
    browserLabel,
    contextLabel: isInIframe ? 'itch.io/iframe' : 'Direct',
  };
}

export function formatRuntimeMetaLabel(unlockedStage = 1) {
  const env = detectRuntimeEnvironment();
  const stageNum = Math.max(1, Math.min(STAGES.length, Math.floor(Number(unlockedStage) || 1)));
  const deviceTag = env.isMobile ? 'Mobile' : 'PC';
  return `Update 7.6 | Màn mở cao nhất: ${stageNum}/${STAGES.length} | ${deviceTag} · ${env.browserLabel} | ${env.contextLabel}`;
}



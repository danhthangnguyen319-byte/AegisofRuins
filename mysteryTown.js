import * as THREE from 'three';

// ===== Cấu hình Thị Trấn Đêm Vĩnh Hằng (Cổng 1 — Khám phá cốt truyện bí ẩn, KHÔNG chiến đấu) =====
export const MYSTERY_TOWN_CONFIG = {
  storageStepKey: 'townMysteryStep',
  storageEndingsKey: 'townEndingsUnlocked',
  storageCluesKey: 'townCluesUnlocked',
  storageFlagsKey: 'townSubFlags',
  spawnX: 0,
  spawnZ: 15.5,
  plazaMinX: -30.2,
  plazaMaxX: 30.2,
  plazaMinZ: -30.6,
  plazaMaxZ: 27.4,
  archiveMinX: -4.8,
  archiveMaxX: 4.8,
  archiveMinZ: -33.2,
  archiveMaxZ: -21.0,
  wellX: 0,
  wellZ: 2.0,
  wellRadius: 2.35,
  towerDoorZ: -20.8,
  towerArchHalfW: 3.1,
  innNpcPos: { x: -70, z: -2.6 },
  innDoorPos: { x: -13.1, z: 7.2 },
  smithNpcPos: { x: 70, z: -2.4 },
  forgeDoorPos: { x: 13.1, z: 6.6 },
  stelePos: { x: 66.8, z: -1.6 },
  anvilPos: { x: 68.7, z: -2.4 },
  innInterior: { cx: -70, cz: 0, halfW: 5.1, halfD: 4.1, spawnX: -70, spawnZ: 3.1, exitPos: { x: -70, z: 4.15 } },
  forgeInterior: { cx: 70, cz: 0, halfW: 5.1, halfD: 4.1, spawnX: 70, spawnZ: 3.1, exitPos: { x: 70, z: 4.15 } },
  villageGatePos: { x: 0, z: 21.4 },
  warnerPos: { x: 14.6, z: 12.6 },
  warnerSteppedAsidePos: { x: 13.6, z: 11.4 },
  strangerPos: { x: 24.8, z: 6.4 },
  tinBaoLongPos: { x: -25.8, z: 3.4 },
  bookPos: { x: -1.8, z: -29.8 },
  riftPos: { x: 0.0, z: -33.8 },
  memoryPos: { x: 2.2, z: -30.5 },
  noticeBoardPos: { x: -6.4, z: 12.6 },
  benchNotePos: { x: 6.6, z: 12.2 },
  lanternNotePos: { x: -6.8, z: -9.8 },
};

export const TOWN_CLUE_ENTRIES = {
  frozen_midnight: {
    id: 'frozen_midnight',
    title: 'Đêm Dừng Ở 00:00',
    icon: '🕰',
    text: 'Lão Chủ Quán kể rằng vào đúng khoảnh khắc đồng hồ Tháp Chuông điểm 00:00, kim sắt khựng lại vĩnh viễn. Từ đó sương lạnh phủ kín thị trấn và bình minh chưa từng trở lại.',
  },
  silver_mirror: {
    id: 'silver_mirror',
    title: 'Mảnh Gương Bạc',
    icon: '🪞',
    text: 'Vật phẩm Kẻ Giữ Sương vớt được dưới đáy giếng. Mặt gương phản chiếu bóng một võ sư khoác áo rách bỏ xuống hầm sâu luyện tà quyền để tự chém đứt vòng lặp (Tông Sư Quỷ Nguyệt — Cổng 2, Màn 10).',
  },
  rune_puzzle_done: {
    id: 'rune_puzzle_done',
    title: 'Bia Đá 3 Ấn Ký',
    icon: '◈',
    text: 'Thứ tự phong ấn của Thợ Rèn Câm: Trăng (tỉnh thức trong đêm) → Kiếm (chặt đứt xiềng xích) → Ngai (giữ trọn lời thề cuối cùng).',
  },
  igris_letter: {
    id: 'igris_letter',
    title: 'Lá Thư Của Igris',
    icon: '✉',
    text: 'Nét chữ nắn nót: "Ta không bị xiềng xích. Ta tự nguyện quỳ trước Ngai Trống, chờ mệnh lệnh cuối cùng dù thế giới có lặp lại bao lần." (Nối thẳng tới Cổng 2, Màn 15). Cuối thư có một nét gạch chéo màu đỏ lạ.',
  },
  key_half_a: {
    id: 'key_half_a',
    title: 'Nửa Chìa Khóa Gãy',
    icon: '🗝',
    text: 'Lưỡi đồng xỉn màu giấu trong ngăn bí mật cạnh đe rèn. Vết gãy sắc gọn như bị chém bởi kiếm khí.',
  },
  red_slash_mark: {
    id: 'red_slash_mark',
    title: 'Dấu Gạch Đỏ Trên Thư',
    icon: '!',
    text: 'Lão Chủ Quán run rẩy nhận ra nét gạch đỏ trên Lá Thư Của Igris giống hệt chữ ký của kẻ lạ mặt từng bước qua Quán Trọ đúng đêm 00:00.',
  },
  key_half_b: {
    id: 'key_half_b',
    title: 'Nửa Chìa Khóa Còn Lại',
    icon: '🗝',
    text: 'Phần chuôi chìa khóa có khắc số "00:00", được Lão Chủ Quán giấu kín dưới quầy rượu suốt bao năm.',
  },
  tower_key: {
    id: 'tower_key',
    title: 'Chìa Khóa Tháp Chuông',
    icon: '⚷',
    text: 'Thợ Rèn Câm đã hàn liền hai mảnh chìa khóa bằng ngọn lửa than cuối cùng. Nó tỏa ánh ấm hổ phách xua tan sương mù trước Tháp Chuông.',
  },
  keeper_truth: {
    id: 'keeper_truth',
    title: 'Lời Chứng Của Kẻ Giữ Sương',
    icon: '✦',
    text: 'Quỷ Nguyệt chọn rơi xuống hầm sâu vì muốn phá vỡ vòng lặp. Igris chọn quỳ lại canh Ngai Trống vì giữ trọn lời thề. Khi hai sợi chỉ nối lại, màn sương trước Tháp Chuông đã tan.',
  },
  origin_book: {
    id: 'origin_book',
    title: 'Sổ Khởi Nguyên',
    icon: '📖',
    text: 'Những trang giấy viết dở tiết lộ sự thật lạnh người: Thị Trấn Đêm Vĩnh Hằng, 25 màn lặp lại, Quỷ Nguyệt và Igris đều là những mảnh bị đóng băng trong thế giới viết ra bởi một kẻ đứng ngoài: Admin Thăng.',
  },
  rift_whisper: {
    id: 'rift_whisper',
    title: 'Vết Nứt Đỏ–Trắng ??',
    icon: '??',
    text: 'Qua khe đá rách nát, ánh đỏ chớp giật vang lên giọng thì thầm của Admin Thăng: "À… ngươi lần ra tới tận đây rồi sao? Ra Cổng 3 gặp ta."',
  },
  lore_notice: {
    id: 'lore_notice',
    title: 'Bảng Tin Thị Trấn',
    icon: '📜',
    text: 'Thông báo cũ rách nát: "Đêm thứ 12 không có tiếng gà gáy. Ai nhìn thấy người đàn ông bịt mắt trắng có vệt đỏ đi qua quảng trường, xin lập tức đóng chặt cửa."',
  },
  lore_bench: {
    id: 'lore_bench',
    title: 'Chén Trà Nguội',
    icon: '☕',
    text: 'Một mẩu giấy kẹp dưới đĩa gốm bên ghế đá: "Tôi vẫn đợi đồng hồ điểm 00:01 để về nhà ăn tối. Đã bảy trăm đêm rồi trà vẫn chỉ nguội đến thế thôi."',
  },
  lore_lantern: {
    id: 'lore_lantern',
    title: 'Ghi Chép Người Tuần Đêm',
    icon: '🕯',
    text: 'Ánh đèn lồng trước Tháp Chuông không bao giờ cạn dầu. Phía sau cột đèn có khắc nhỏ: "Cửa chỉ mở cho kẻ nhớ rõ nỗi đau của cả võ sư lẫn hiệp sĩ."',
  },
};

export function readTownProgress() {
  let step = 1;
  let endings = [];
  let clues = [];
  let flags = {};
  try {
    const rawStep = Number(window.localStorage?.getItem(MYSTERY_TOWN_CONFIG.storageStepKey));
    if (Number.isFinite(rawStep) && rawStep >= 1 && rawStep <= 7) {
      step = Math.floor(rawStep);
    }
    const rawEndings = JSON.parse(window.localStorage?.getItem(MYSTERY_TOWN_CONFIG.storageEndingsKey) || '[]');
    if (Array.isArray(rawEndings)) {
      endings = Array.from(new Set(rawEndings.map((n) => Math.floor(Number(n))).filter((n) => n >= 1 && n <= 4)));
    }
    const rawClues = JSON.parse(window.localStorage?.getItem(MYSTERY_TOWN_CONFIG.storageCluesKey) || '[]');
    if (Array.isArray(rawClues)) {
      clues = Array.from(new Set(rawClues.filter((k) => typeof k === 'string' && TOWN_CLUE_ENTRIES[k])));
    }
    const rawFlags = JSON.parse(window.localStorage?.getItem(MYSTERY_TOWN_CONFIG.storageFlagsKey) || '{}');
    if (rawFlags && typeof rawFlags === 'object') {
      flags = rawFlags;
    }
  } catch {
    // ignore storage errors
  }
  return { step, endings, clues, flags };
}

export function saveTownProgress(progress) {
  try {
    window.localStorage?.setItem(MYSTERY_TOWN_CONFIG.storageStepKey, String(progress.step || 1));
    window.localStorage?.setItem(MYSTERY_TOWN_CONFIG.storageEndingsKey, JSON.stringify(progress.endings || []));
    window.localStorage?.setItem(MYSTERY_TOWN_CONFIG.storageCluesKey, JSON.stringify(progress.clues || []));
    window.localStorage?.setItem(MYSTERY_TOWN_CONFIG.storageFlagsKey, JSON.stringify(progress.flags || {}));
  } catch {
    // ignore storage errors
  }
}

export function resetTownStoryKeepEndings(currentProgress) {
  const endings = Array.isArray(currentProgress?.endings)
    ? Array.from(new Set([...currentProgress.endings, 4].filter((n) => n >= 1 && n <= 4))).sort((a, b) => a - b)
    : [4];
  const next = { step: 1, endings, clues: [], flags: {} };
  saveTownProgress(next);
  return next;
}

function seededRand(seedStart) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ===== Texture thủ tục Dark Fantasy Trung Cổ =====
function createCobbleTextures(maxAniso, isHigh) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');

  const rc = document.createElement('canvas');
  rc.width = size;
  rc.height = size;
  const rctx = rc.getContext('2d');

  ctx.fillStyle = '#141923';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(20,20,20)';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(230,230,230)';
  rctx.fillRect(0, 0, size, size);

  const rand = seededRand(44102);
  const rows = 14;
  const cols = 10;
  const rh = size / rows;
  const cw = size / cols;
  const shades = ['#2c3442', '#353e4e', '#262d39', '#3d4656', '#303947', '#424955'];

  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * cw * 0.48;
    for (let col = -1; col <= cols; col++) {
      const jitterX = (rand() - 0.5) * 4;
      const jitterY = (rand() - 0.5) * 3;
      const x = col * cw + ox + 3 + jitterX;
      const y = r * rh + 3 + jitterY;
      const w = cw - 6 + (rand() - 0.5) * 3;
      const h = rh - 6 + (rand() - 0.5) * 2;
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 7);
      ctx.fill();

      // Highlight ẩm nhẹ phản ánh đèn trên đá cuội
      ctx.fillStyle = 'rgba(180, 200, 228, 0.14)';
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, w - 4, h * 0.34, 4);
      ctx.fill();

      const bv = 165 + Math.floor(rand() * 70);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect(x + 1, y + 1, w - 2, h - 2, 6);
      bctx.fill();

      // Vũng ẩm xen kẽ đá khô (chỉ phát huy rõ trên HIGH)
      const wet = rand() > 0.56 ? 68 + Math.floor(rand() * 52) : 165 + Math.floor(rand() * 55);
      rctx.fillStyle = `rgb(${wet},${wet},${wet})`;
      rctx.beginPath();
      rctx.roundRect(x + 1, y + 1, w - 2, h - 2, 6);
      rctx.fill();
    }
  }

  for (let i = 0; i < 1600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(180,200,225,0.06)' : 'rgba(8,10,16,0.12)';
    ctx.fillRect(px, py, 2, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(20, 20);
  map.anisotropy = maxAniso;

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(20, 20);
    bumpMap.anisotropy = maxAniso;
  }

  const roughnessMap = isHigh ? new THREE.CanvasTexture(rc) : null;
  if (roughnessMap) {
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(20, 20);
    roughnessMap.anisotropy = maxAniso;
  }

  return { map, bumpMap, roughnessMap };
}

function createOakWoodTextures(maxAniso, isHigh, opts = {}) {
  const {
    base = '#5b3c26',
    plankA = '#66442c',
    plankB = '#513521',
    plankC = '#6f4b31',
    grainDark = 'rgba(22, 12, 6, 0.34)',
    grainLight = 'rgba(196, 148, 98, 0.14)',
    planks = 8,
    repeatX = 1,
    repeatY = 1,
    seed = 7102,
  } = opts;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');

  const rand = seededRand(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(145,145,145)';
  bctx.fillRect(0, 0, size, size);

  const pw = size / planks;
  const shades = [plankA, plankB, plankC];
  for (let p = 0; p < planks; p++) {
    const px = p * pw;
    const tone = shades[Math.floor(rand() * shades.length)];
    ctx.fillStyle = tone;
    ctx.fillRect(px + 2, 0, pw - 4, size);

    const bv = 152 + Math.floor(rand() * 44);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(px + 2, 0, pw - 4, size);

    // Sớ gỗ dọc uốn lượn rõ nét
    const fiberCount = Math.max(12, Math.floor(pw * 0.42));
    for (let f = 0; f < fiberCount; f++) {
      const fx = px + 4 + rand() * (pw - 8);
      const waveAmp = 1.5 + rand() * 3.2;
      const waveFreq = 0.014 + rand() * 0.018;
      const phase = rand() * Math.PI * 2;
      const isDark = rand() > 0.32;
      ctx.strokeStyle = isDark ? grainDark : grainLight;
      ctx.lineWidth = 1.0 + rand() * 1.4;
      bctx.strokeStyle = isDark ? 'rgb(96,96,96)' : 'rgb(198,198,198)';
      bctx.lineWidth = ctx.lineWidth;

      ctx.beginPath();
      bctx.beginPath();
      for (let y = 0; y <= size; y += 16) {
        const xx = fx + Math.sin(y * waveFreq + phase) * waveAmp;
        if (y === 0) {
          ctx.moveTo(xx, y);
          bctx.moveTo(xx, y);
        } else {
          ctx.lineTo(xx, y);
          bctx.lineTo(xx, y);
        }
      }
      ctx.stroke();
      bctx.stroke();
    }

    // Mắt gỗ tự nhiên & vệt sẫm tuổi gỗ
    if (rand() > 0.35) {
      const kx = px + pw * (0.28 + rand() * 0.44);
      const ky = 48 + rand() * (size - 96);
      const kr = 5 + rand() * 7;
      for (let ring = 3; ring >= 1; ring--) {
        ctx.strokeStyle = 'rgba(26, 14, 7, 0.38)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(kx, ky, kr * ring * 0.42, kr * ring * 0.95, 0.08, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(28, 16, 8, 0.58)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, kr * 0.35, kr * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mạch ghép ván & đinh sắt ở đầu ván
    ctx.fillStyle = 'rgba(12, 8, 5, 0.72)';
    ctx.fillRect(px, 0, 3, size);
    ctx.fillStyle = 'rgba(220, 175, 125, 0.14)';
    ctx.fillRect(px + 3, 0, 2, size);
    bctx.fillStyle = 'rgb(28,28,28)';
    bctx.fillRect(px, 0, 3, size);

    const seamY = ((p * 173 + 80) % (size - 40)) + 20;
    ctx.fillStyle = 'rgba(12, 8, 5, 0.68)';
    ctx.fillRect(px + 2, seamY, pw - 4, 3);
    bctx.fillStyle = 'rgb(30,30,30)';
    bctx.fillRect(px + 2, seamY, pw - 4, 3);
    for (const dx of [px + 10, px + pw - 10]) {
      ctx.fillStyle = '#181a1f';
      ctx.beginPath();
      ctx.arc(dx, seamY - 7, 2.3, 0, Math.PI * 2);
      ctx.arc(dx, seamY + 9, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = Math.min(4, maxAniso);

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(repeatX, repeatY);
    bumpMap.anisotropy = Math.min(4, maxAniso);
  }
  return { map, bumpMap };
}

function createTimberWallTextures(maxAniso, isHigh) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');
  const rand = seededRand(12031);

  // Vữa xám ấm cổ kính có độ sần tự nhiên & vết ẩm chân tường
  ctx.fillStyle = '#6c655c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(122,122,122)';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const sz = 1.5 + rand() * 3.5;
    const light = rand() > 0.5;
    ctx.fillStyle = light ? 'rgba(220,212,198,0.08)' : 'rgba(28,24,20,0.12)';
    ctx.fillRect(px, py, sz, sz);
    bctx.fillStyle = light ? 'rgb(142,142,142)' : 'rgb(102,102,102)';
    bctx.fillRect(px, py, sz, sz);
  }
  const dampGrad = ctx.createLinearGradient(0, size * 0.72, 0, size);
  dampGrad.addColorStop(0, 'rgba(24, 22, 20, 0)');
  dampGrad.addColorStop(1, 'rgba(20, 18, 16, 0.34)');
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, size * 0.72, size, size * 0.28);

  // Vẽ thanh gỗ sồi có sớ rõ nét cho khung Tudor
  const drawTimberBeam = (x1, y1, x2, y2, thickness) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(x1, y1);
    ctx.rotate(ang);
    ctx.fillStyle = '#332217';
    ctx.fillRect(0, -thickness * 0.5, len, thickness);
    ctx.fillStyle = 'rgba(220, 174, 124, 0.16)';
    ctx.fillRect(0, -thickness * 0.5, len, 3);
    ctx.fillStyle = 'rgba(10, 6, 4, 0.42)';
    ctx.fillRect(0, thickness * 0.5 - 3, len, 3);
    ctx.strokeStyle = 'rgba(14, 8, 4, 0.42)';
    ctx.lineWidth = 1.4;
    for (let g = -thickness * 0.35; g <= thickness * 0.35; g += 5) {
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(len, g + (rand() - 0.5) * 3);
      ctx.stroke();
    }
    ctx.restore();

    bctx.save();
    bctx.translate(x1, y1);
    bctx.rotate(ang);
    bctx.fillStyle = 'rgb(218,218,218)';
    bctx.fillRect(0, -thickness * 0.5, len, thickness);
    bctx.restore();
  };

  drawTimberBeam(0, 16, size, 16, 32);
  drawTimberBeam(0, size - 16, size, size - 16, 32);
  drawTimberBeam(16, 0, 16, size, 32);
  drawTimberBeam(size - 16, 0, size - 16, size, 32);
  drawTimberBeam(size * 0.5, 0, size * 0.5, size, 28);
  drawTimberBeam(0, size * 0.5, size, size * 0.5, 28);
  drawTimberBeam(22, 22, size * 0.5, size * 0.5, 22);
  drawTimberBeam(size - 22, 22, size * 0.5, size * 0.5, 22);
  drawTimberBeam(22, size - 22, size * 0.5, size * 0.5, 22);
  drawTimberBeam(size - 22, size - 22, size * 0.5, size * 0.5, 22);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(4, maxAniso);

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) bumpMap.anisotropy = Math.min(4, maxAniso);
  return { map, bumpMap };
}

function createStoneBlockTextures(maxAniso, isHigh, shades = ['#3a4352', '#454e5e', '#323a47', '#4d5666', '#404854'], seed = 8391) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');

  const rand = seededRand(seed);
  ctx.fillStyle = '#181d26';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(28,28,28)';
  bctx.fillRect(0, 0, size, size);

  const rows = 10;
  const cols = 5;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const jitterW = (rand() - 0.5) * 6;
      const x = col * cw + ox + 3;
      const y = r * rh + 3;
      const bw = cw - 6 + jitterW;
      const bh = rh - 6;

      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, 5);
      ctx.fill();

      // Mép đá vát sáng phía trên & tối phía dưới cho nổi khối rõ ngay cả ở Đồ họa Thấp
      ctx.fillStyle = 'rgba(210, 224, 245, 0.14)';
      ctx.fillRect(x + 2, y + 2, bw - 4, 4);
      ctx.fillStyle = 'rgba(8, 12, 20, 0.28)';
      ctx.fillRect(x + 2, y + bh - 5, bw - 4, 4);

      const bv = 165 + Math.floor(rand() * 68);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect(x + 2, y + 2, bw - 4, bh - 4, 4);
      bctx.fill();
    }
  }

  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(210,224,240,0.06)' : 'rgba(8,10,16,0.13)';
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.strokeStyle = 'rgba(12, 15, 22, 0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 3; s++) {
      cx += (rand() - 0.5) * 32;
      cy += (rand() - 0.5) * 24;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(4, maxAniso);

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = Math.min(4, maxAniso);
  }
  return { map, bumpMap };
}

function createSlateRoofTextures(maxAniso, isHigh) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');
  const rand = seededRand(5150);

  ctx.fillStyle = '#141b27';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(40,40,40)';
  bctx.fillRect(0, 0, size, size);

  const rowH = 26;
  const colW = 42;
  const shades = ['#253042', '#2d3a4e', '#1e2736', '#334054', '#26303d'];
  for (let row = 0, y = 0; y < size; row++, y += rowH) {
    const ox = (row % 2) * (colW * 0.5);
    for (let x = -colW; x < size + colW; x += colW) {
      const sx = x + ox + 1.5;
      const sy = y + 1.5;
      const sw = colW - 3;
      const sh = rowH - 2;
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, [2, 2, 7, 7]);
      ctx.fill();

      // Gờ mép dưới viên ngói nổi sáng nhẹ + bóng rãnh xếp lớp
      ctx.fillStyle = 'rgba(170, 200, 232, 0.16)';
      ctx.fillRect(sx + 2, sy + sh - 5, sw - 4, 3);
      ctx.fillStyle = 'rgba(8, 12, 18, 0.45)';
      ctx.fillRect(sx, sy, sw, 3);

      // Rêu ẩm nhẹ ngẫu nhiên
      if (rand() > 0.84) {
        ctx.fillStyle = 'rgba(64, 96, 78, 0.25)';
        ctx.fillRect(sx + 4, sy + sh - 8, sw * 0.45, 5);
      }

      const bv = 158 + Math.floor(rand() * 64);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, [2, 2, 6, 6]);
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2.5, 2.5);
  map.anisotropy = Math.min(4, maxAniso);

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(2.5, 2.5);
    bumpMap.anisotropy = Math.min(4, maxAniso);
  }
  return { map, bumpMap };
}

function createLeadedWindowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.68);
  g.addColorStop(0, '#ffeba8');
  g.addColorStop(0.45, '#f59e0b');
  g.addColorStop(0.82, '#b45309');
  g.addColorStop(1, '#451a03');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#1b1410';
  ctx.lineWidth = 6;
  for (let i = -size; i < size * 2; i += 40) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, size - 14, size - 14);
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 0);
  ctx.lineTo(size * 0.5, size);
  ctx.moveTo(0, size * 0.5);
  ctx.lineTo(size, size * 0.5);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSteleInscriptionTexture(maxAniso) {
  const w = 512;
  const h = 640;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#3a4556');
  bg.addColorStop(0.5, '#2b3342');
  bg.addColorStop(1, '#202633');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 34px "Be Vietnam Pro", sans-serif';
  ctx.fillText('BIA ĐÁ 3 ẤN KÝ', w * 0.5, 76);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 66px "Be Vietnam Pro", sans-serif';
  ctx.fillText('☾   →   ⚔   →   ♛', w * 0.5, 162);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 218);
  ctx.lineTo(w - 64, 218);
  ctx.stroke();

  const lines = [
    ['1. TRĂNG', 'Kẻ rơi vào đêm để thức tỉnh'],
    ['2. KIẾM', 'Lưỡi thép chặt đứt xiềng xích'],
    ['3. NGAI', 'Kẻ giữ trọn lời thề cuối cùng'],
  ];
  let yy = 285;
  for (const [head, sub] of lines) {
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 28px "Be Vietnam Pro", sans-serif';
    ctx.fillText(head, w * 0.5, yy);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText(sub, w * 0.5, yy + 36);
    yy += 108;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createOriginBookPagesTexture(maxAniso) {
  const w = 512;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#f4e7c5';
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createLinearGradient(w * 0.44, 0, w * 0.56, 0);
  g.addColorStop(0, 'rgba(90, 62, 34, 0)');
  g.addColorStop(0.5, 'rgba(72, 46, 22, 0.36)');
  g.addColorStop(1, 'rgba(90, 62, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(110, 74, 40, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, w * 0.5 - 22, h - 24);
  ctx.strokeRect(w * 0.5 + 10, 12, w * 0.5 - 22, h - 24);

  // Trang trái: chữ viết tay & biểu đồ vòng lặp 00:00
  ctx.fillStyle = '#3b2416';
  ctx.font = '700 22px "Be Vietnam Pro", serif';
  ctx.fillText('Sổ Khởi Nguyên', 30, 52);
  ctx.strokeStyle = '#5c3c24';
  ctx.lineWidth = 2.5;
  for (let y = 84; y <= 230; y += 24) {
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(w * 0.5 - 32 - (y % 48 === 0 ? 34 : 0), y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w * 0.25, 300, 40, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#991b1b';
  ctx.font = '900 22px monospace';
  ctx.fillText('00:00', w * 0.25 - 33, 308);

  // Trang phải: nét gạch đỏ ?? và tên Admin Thăng
  ctx.fillStyle = '#3b2416';
  ctx.font = '700 20px "Be Vietnam Pro", serif';
  ctx.fillText('25 Màn · Vòng Lặp', w * 0.5 + 28, 52);
  ctx.strokeStyle = '#5c3c24';
  ctx.lineWidth = 2.5;
  for (let y = 84; y <= 210; y += 24) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + 28, y);
    ctx.lineTo(w - 30 - (y % 48 === 0 ? 22 : 0), y);
    ctx.stroke();
  }
  ctx.fillStyle = '#b91c1c';
  ctx.font = '900 44px "Be Vietnam Pro", sans-serif';
  ctx.fillText('??', w * 0.75 - 24, 290);
  ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
  ctx.fillText('— Admin Thăng', w * 0.5 + 42, 342);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createWallArtTexture(kind = 'map') {
  const w = 256;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  if (kind === 'map') {
    ctx.fillStyle = '#dfc89f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#5c3d22';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = 'rgba(92, 61, 34, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 120);
    ctx.quadraticCurveTo(96, 62, 148, 98);
    ctx.quadraticCurveTo(192, 128, 226, 48);
    ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '900 22px serif';
    ctx.fillText('✕ 00:00', 112, 86);
    ctx.beginPath();
    ctx.arc(62, 56, 16, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0f172a');
    sky.addColorStop(1, '#1e293b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(185, 52, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    ctx.fillRect(108, 48, 38, 134);
    ctx.beginPath();
    ctx.moveTo(104, 52);
    ctx.lineTo(127, 16);
    ctx.lineTo(150, 52);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(42, 128, 18, 22);
    ctx.fillRect(72, 134, 14, 18);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createClockTexture(timeLabel = '00:00') {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const isReversed = timeLabel === '23:59';

  ctx.fillStyle = isReversed ? '#1a060b' : '#0f1624';
  ctx.fillRect(0, 0, size, size);

  const rad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 232);
  if (isReversed) {
    rad.addColorStop(0, '#ffd4db');
    rad.addColorStop(0.72, '#a33248');
    rad.addColorStop(1, '#300912');
  } else {
    rad.addColorStop(0, '#e2eefc');
    rad.addColorStop(0.75, '#9bb8d6');
    rad.addColorStop(1, '#31435a');
  }
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(cx, cy, 230, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isReversed ? '#28070e' : '#182232';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, 222, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 8;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
    ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
    ctx.stroke();
  }

  // Hai kim dừng chết ở 00:00 hoặc nháy ngược về 23:59
  ctx.strokeStyle = '#0e131d';
  ctx.lineCap = 'round';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  if (isReversed) ctx.lineTo(cx - 10, cy - 122);
  else ctx.lineTo(cx, cy - 122);
  ctx.stroke();

  ctx.lineWidth = 11;
  ctx.strokeStyle = isReversed ? '#ff1e42' : '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 20);
  if (isReversed) ctx.lineTo(cx - 26, cy - 174);
  else ctx.lineTo(cx, cy - 178);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '800 54px "Be Vietnam Pro", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isReversed ? '#ff1744' : '#7f1d1d';
  ctx.fillText(timeLabel, cx, cy + 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRiftCrackTexture() {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Quầng đỏ thẫm glitch xung quanh vết nứt
  const g = ctx.createRadialGradient(w * 0.5, h * 0.5, 16, w * 0.5, h * 0.5, 220);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.24, 'rgba(255, 34, 68, 0.85)');
  g.addColorStop(0.6, 'rgba(160, 12, 32, 0.34)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Các nhánh đá nứt gãy lởm chởm tỏa ra từ tâm vết rách
  const drawBolt = (pts, color, lw) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
      else ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  };

  const mainRift = [
    [256, 36], [238, 118], [278, 198], [228, 268], [272, 350], [244, 428], [256, 482],
  ];
  drawBolt(mainRift, 'rgba(255, 24, 58, 0.95)', 36);
  drawBolt(mainRift, '#ffffff', 16);

  const branch1 = [[238, 118], [156, 98], [96, 134]];
  const branch2 = [[278, 198], [362, 174], [420, 212]];
  const branch3 = [[228, 268], [134, 294], [84, 268]];
  const branch4 = [[272, 350], [358, 376], [412, 344]];
  for (const b of [branch1, branch2, branch3, branch4]) {
    drawBolt(b, 'rgba(255, 24, 58, 0.9)', 14);
    drawBolt(b, '#ffe4e6', 5);
  }

  // Ký hiệu ?? đỏ–trắng rực rỡ lơ lửng ngay giữa vết nứt
  ctx.font = '900 132px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff1e42';
  ctx.fillText('??', w * 0.5 - 6, h * 0.5 + 3);
  ctx.fillStyle = '#09090d';
  ctx.fillText('??', w * 0.5 + 5, h * 0.5 + 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('??', w * 0.5, h * 0.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(title, subtitle = '') {
  const w = 512;
  const h = 148;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1b1411';
  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 14);
  ctx.fill();
  ctx.strokeStyle = '#c89b54';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fef3c7';
  ctx.font = subtitle ? '800 38px "Be Vietnam Pro", sans-serif' : '800 44px "Be Vietnam Pro", sans-serif';
  ctx.fillText(title, w * 0.5, subtitle ? h * 0.42 : h * 0.52);
  if (subtitle) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText(subtitle, w * 0.5, h * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowSpriteTexture(innerHex = 'rgba(255, 192, 92, 0.95)', outerHex = 'rgba(255, 130, 28, 0)') {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerHex);
  g.addColorStop(0.45, innerHex.replace(/[\d.]+\)$/, '0.35)'));
  g.addColorStop(1, outerHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarkerTexture(symbol, bgColor, borderColor, textColor) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '900 72px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 68);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ===== Web Audio nhẹ cho không khí Thị Trấn Đêm Vĩnh Hằng (try/catch, tuân thủ mute) =====
export function playTownBellSfx(sound) {
  if (!sound || sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const freqs = [146.8, 220.0, 293.7, 441.5];
    const gains = [0.18, 0.08, 0.06, 0.03];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.992, now + 3.2);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gains[i], now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 3.3);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 3.4);
    }
  } catch {
    // ignore Web Audio failure
  }
}

export function playAnvilStrikeSfx(sound) {
  if (!sound || sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 4.5;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(bp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  } catch {
    // ignore
  }
}

export function playTownGlitchSfx(sound) {
  if (!sound || sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(95 + i * 140, now + i * 0.08);
      osc.frequency.linearRampToValueAtTime(52, now + i * 0.08 + 0.16);
      g.gain.setValueAtTime(0.001, now + i * 0.08);
      g.gain.linearRampToValueAtTime(0.09, now + i * 0.08 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.2);
    }
  } catch {
    // ignore
  }
}

export function playTownWhisperSfx(sound) {
  if (!sound || sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const dur = 1.1;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.45;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(540, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + dur);
    bp.Q.value = 3.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
  } catch {
    // ignore
  }
}

export function playTownDistortedBellSfx(sound) {
  if (!sound || sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const freqs = [98.0, 141.5, 203.0, 279.0];
    const gains = [0.22, 0.12, 0.08, 0.05];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.72, now + 3.8);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now);
      lp.frequency.exponentialRampToValueAtTime(140, now + 3.8);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gains[i], now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 4.0);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 4.1);
    }
  } catch {
    // ignore
  }
}

// ===== Texture khuôn mặt & trang phục NPC phân giải cao (512×512) =====
function createNpcFaceTexture(preset = 'innkeeper') {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const palettes = {
    innkeeper: { top: '#e2b693', mid: '#f1caa9', bot: '#d9aa86', iris: '#4a3222', brow: '#94a3b8' },
    blacksmith: { top: '#cf9e79', mid: '#e2b490', bot: '#c58f6a', iris: '#2a1f1b', brow: '#18181b' },
    keeper: { top: '#9fb0c4', mid: '#c8d6e5', bot: '#a6b7ca', iris: '#60a5fa', brow: '#475569' },
    warner: { top: '#cfa786', mid: '#e4be9d', bot: '#c69a77', iris: '#3a2b22', brow: '#3b2b20' },
    stranger: { top: '#d2dae4', mid: '#e6ecf2', bot: '#bfc9d6', iris: '#060911', brow: '#1e293b' },
    memory: { top: '#b8cbe0', mid: '#dce8f5', bot: '#9fb4cc', iris: '#bae6fd', brow: '#64748b' },
    tinbaolong: { top: '#ebbfa0', mid: '#f8d2b6', bot: '#dfa985', iris: '#1e293b', brow: '#141720' },
  };
  const pal = palettes[preset] || palettes.innkeeper;

  const skinGrad = ctx.createLinearGradient(0, 0, 0, size);
  skinGrad.addColorStop(0, pal.top);
  skinGrad.addColorStop(0.55, pal.mid);
  skinGrad.addColorStop(1, pal.bot);
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, size, size);

  if (preset === 'stranger') {
    // Mặt nạ trắng mờ cổ quái: hốc mắt sâu rợn nhẹ & vết nứt mảnh tinh tế
    const hoodShadow = ctx.createLinearGradient(0, 0, 0, size * 0.45);
    hoodShadow.addColorStop(0, 'rgba(8, 12, 22, 0.65)');
    hoodShadow.addColorStop(1, 'rgba(8, 12, 22, 0)');
    ctx.fillStyle = hoodShadow;
    ctx.fillRect(0, 0, size, size * 0.45);

    for (const sx of [-1, 1]) {
      const ex = size * 0.5 + sx * 86;
      const ey = size * 0.47;
      const sock = ctx.createRadialGradient(ex, ey, 8, ex, ey, 56);
      sock.addColorStop(0, 'rgba(4, 6, 12, 0.98)');
      sock.addColorStop(0.55, 'rgba(12, 18, 30, 0.86)');
      sock.addColorStop(1, 'rgba(30, 41, 59, 0)');
      ctx.fillStyle = sock;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 54, 42, sx * -0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#04070e';
      ctx.beginPath();
      ctx.ellipse(ex, ey + 2, 30, 20, sx * -0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    // Sống mũi & vết nứt phân nhánh sắc nét trên mặt nạ
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.48)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.46);
    ctx.lineTo(size * 0.485, size * 0.64);
    ctx.lineTo(size * 0.515, size * 0.66);
    ctx.stroke();

    const drawCrack = (pts, lw) => {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.stroke();
    };
    drawCrack([[152, 86], [176, 152], [156, 204], [184, 248]], 5);
    drawCrack([[176, 152], [218, 174]], 3);
    drawCrack([[358, 258], [326, 314], [344, 368]], 4.5);
    drawCrack([[326, 314], [292, 336]], 2.5);
    drawCrack([[256, 376], [238, 408]], 3);

    // Miệng mặt nạ khẽ khép lạnh lẽo
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.68)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(size * 0.43, size * 0.77);
    ctx.lineTo(size * 0.57, size * 0.77);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Đổ bóng dưới mép mũ/mũ trùm cho tự nhiên
  const topShade = ctx.createLinearGradient(0, 0, 0, size * (preset === 'keeper' ? 0.52 : 0.34));
  topShade.addColorStop(0, preset === 'keeper' ? 'rgba(10, 16, 28, 0.78)' : 'rgba(56, 34, 22, 0.36)');
  topShade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, size, size * 0.55);

  // Vết nhọ than & sẹo nhỏ trên má Thợ Rèn Câm
  if (preset === 'blacksmith') {
    const soot = ctx.createRadialGradient(340, 295, 6, 340, 295, 58);
    soot.addColorStop(0, 'rgba(24, 20, 18, 0.52)');
    soot.addColorStop(1, 'rgba(24, 20, 18, 0)');
    ctx.fillStyle = soot;
    ctx.fillRect(260, 220, 160, 150);

    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(156, 276);
    ctx.lineTo(192, 336);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 200, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(160, 276);
    ctx.lineTo(196, 336);
    ctx.stroke();
  }

  // Má ửng nhẹ
  for (const sx of [-1, 1]) {
    const blush = ctx.createRadialGradient(size * 0.5 + sx * 124, size * 0.62, 6, size * 0.5 + sx * 124, size * 0.62, 52);
    blush.addColorStop(0, preset === 'keeper' ? 'rgba(96, 130, 175, 0.22)' : 'rgba(210, 108, 92, 0.24)');
    blush.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = blush;
    ctx.fillRect(size * 0.5 + sx * 124 - 60, size * 0.62 - 60, 120, 120);
  }

  // Hai mắt sắc nét (củng mạc, tròng mắt có chiều sâu, con ngươi, điểm sáng, mí mắt)
  for (const sx of [-1, 1]) {
    const ex = size * 0.5 + sx * 86;
    const ey = size * 0.48;
    const openH = preset === 'warner' ? 28 : preset === 'tinbaolong' ? 27 : preset === 'innkeeper' ? 20 : 22;

    if (preset === 'innkeeper') {
      // Quầng mỏi mệt nhẹ dưới mắt
      ctx.strokeStyle = 'rgba(110, 74, 58, 0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ex, ey + 14, 34, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }

    ctx.fillStyle = preset === 'memory' ? '#e0f2fe' : '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 34, openH, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.iris;
    ctx.beginPath();
    ctx.arc(ex, ey + 1, preset === 'warner' ? 14 : preset === 'tinbaolong' ? 17 : 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, preset === 'warner' ? 7 : 8.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 5, ey - 5, preset === 'tinbaolong' ? 5.6 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    if (preset === 'tinbaolong') {
      ctx.beginPath();
      ctx.arc(ex + 6, ey + 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#181412';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 2, 36, openH + 1, 0, Math.PI + 0.15, Math.PI * 2 - 0.15);
    ctx.stroke();

    // Lông mày theo tính cách từng NPC
    ctx.strokeStyle = pal.brow;
    ctx.lineWidth = preset === 'innkeeper' || preset === 'blacksmith' ? 13 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (preset === 'warner') {
      ctx.moveTo(ex - sx * 36, ey - 46);
      ctx.quadraticCurveTo(ex, ey - 52, ex + sx * 32, ey - 32);
    } else if (preset === 'tinbaolong') {
      // Mày hơi nhướn lém lỉnh (một bên cao hơn nhẹ)
      const lift = sx > 0 ? 12 : 2;
      ctx.moveTo(ex - sx * 36, ey - 36 - lift * 0.3);
      ctx.quadraticCurveTo(ex, ey - 52 - lift, ex + sx * 34, ey - 38 - lift * 0.4);
    } else if (preset === 'blacksmith') {
      ctx.moveTo(ex - sx * 38, ey - 32);
      ctx.lineTo(ex + sx * 34, ey - 44);
    } else {
      ctx.moveTo(ex - sx * 36, ey - 38);
      ctx.quadraticCurveTo(ex, ey - 46, ex + sx * 34, ey - 36);
    }
    ctx.stroke();
  }

  // Sống mũi & cánh mũi
  ctx.strokeStyle = 'rgba(108, 68, 48, 0.45)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.47);
  ctx.lineTo(size * 0.492, size * 0.62);
  ctx.quadraticCurveTo(size * 0.5, size * 0.65, size * 0.525, size * 0.635);
  ctx.stroke();

  // Miệng & râu
  if (preset === 'innkeeper') {
    // Râu quai nón & ria mép muối tiêu tỉa gọn
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(size * 0.24, size * 0.68);
    ctx.quadraticCurveTo(size * 0.5, size * 0.99, size * 0.76, size * 0.68);
    ctx.lineTo(size * 0.84, size * 0.96);
    ctx.lineTo(size * 0.16, size * 0.96);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(size * 0.42, size * 0.73, 46, 15, -0.18, 0, Math.PI * 2);
    ctx.ellipse(size * 0.58, size * 0.73, 46, 15, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#5c3329';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.77, 26, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (preset === 'warner') {
    // Miệng hé lo âu
    ctx.fillStyle = '#4a1d1d';
    ctx.beginPath();
    ctx.ellipse(size * 0.5, size * 0.77, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c3f35';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (preset === 'blacksmith') {
    // Râu quai nón ngắn lún phún + miệng mím cương nghị
    ctx.fillStyle = 'rgba(24, 24, 28, 0.28)';
    ctx.fillRect(size * 0.26, size * 0.69, size * 0.48, size * 0.28);
    ctx.strokeStyle = '#4f2820';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(size * 0.41, size * 0.77);
    ctx.lineTo(size * 0.59, size * 0.76);
    ctx.stroke();
  } else if (preset === 'tinbaolong') {
    // Nụ cười tươi lém lỉnh đầy năng lượng
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.72, 34, 0.12, Math.PI - 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.72, 30, 0.18, Math.PI - 0.18);
    ctx.lineTo(size * 0.41, size * 0.735);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5c3329';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size * 0.5, size * 0.72, 35, 0.12, Math.PI - 0.12);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#4f3530';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(size * 0.43, size * 0.76);
    ctx.quadraticCurveTo(size * 0.5, size * 0.78, size * 0.57, size * 0.76);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNpcOutfitTexture(preset = 'innkeeper') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  if (preset === 'innkeeper') {
    // Áo sơ mi kem + áo ghi-lê nâu + tạp dề da có túi
    ctx.fillStyle = '#e5dbc7';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#4d3122';
    ctx.fillRect(24, 0, size - 48, size * 0.52);
    // Cổ chữ V áo sơ mi kem
    ctx.fillStyle = '#e8decb';
    ctx.beginPath();
    ctx.moveTo(size * 0.36, 0);
    ctx.lineTo(size * 0.5, size * 0.32);
    ctx.lineTo(size * 0.64, 0);
    ctx.closePath();
    ctx.fill();
    // Tạp dề da nâu ấm có túi & khuy đồng
    ctx.fillStyle = '#6e4328';
    ctx.fillRect(42, size * 0.34, size - 84, size * 0.66);
    ctx.strokeStyle = '#3b2112';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, size * 0.34, size - 84, size * 0.66);
    ctx.fillStyle = '#57331d';
    ctx.fillRect(size * 0.5 - 38, size * 0.56, 76, 48);
    ctx.strokeRect(size * 0.5 - 38, size * 0.56, 76, 48);
    ctx.fillStyle = '#d4a34a';
    for (const bx of [size * 0.32, size * 0.68]) {
      ctx.beginPath();
      ctx.arc(bx, size * 0.39, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === 'blacksmith') {
    // Áo tối màu + tạp dề da thợ rèn dày có đai chéo & đinh tán
    ctx.fillStyle = '#262830';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#4d2e1b';
    ctx.fillRect(36, 26, size - 72, size - 26);
    ctx.fillRect(48, 0, 26, 42);
    ctx.fillRect(size - 74, 0, 26, 42);
    ctx.strokeStyle = '#24140b';
    ctx.lineWidth = 5;
    ctx.strokeRect(36, 26, size - 72, size - 26);
    // Đai lưng & đinh tán đồng
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(0, size * 0.62, size, 24);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(size * 0.5 - 16, size * 0.6, 32, 28);
    ctx.fillStyle = '#b45309';
    for (const rx of [56, size - 56]) {
      ctx.beginPath();
      ctx.arc(rx, 42, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (preset === 'keeper') {
    // Áo choàng xanh xám rách nhiều lớp & dây đai giữ đèn
    ctx.fillStyle = '#1f2e44';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2b3d57';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(size * 0.5, size * 0.65);
    ctx.lineTo(size, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(size - 26, size);
    ctx.stroke();
    ctx.fillStyle = '#3b281c';
    ctx.fillRect(0, size * 0.66, size, 20);
  } else if (preset === 'warner') {
    // Áo choàng vải vá sờn nhiều miếng vá
    ctx.fillStyle = '#4c453a';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#625645';
    ctx.fillRect(36, 46, 56, 52);
    ctx.fillStyle = '#3a342c';
    ctx.fillRect(142, 118, 64, 58);
    ctx.strokeStyle = '#241f18';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(36, 46, 56, 52);
    ctx.strokeRect(142, 118, 64, 58);
    ctx.setLineDash([]);
    ctx.fillStyle = '#2f2419';
    ctx.fillRect(0, size * 0.66, size, 18);
  } else if (preset === 'stranger') {
    // Áo choàng hiệp sĩ xám đen rách tả tơi & dây đai chéo
    ctx.fillStyle = '#1e212a';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#2e3340';
    ctx.fillRect(32, 0, size - 64, size * 0.45);
    ctx.strokeStyle = '#090b10';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(size - 24, size * 0.72);
    ctx.stroke();
    ctx.fillStyle = '#101319';
    for (let x = 0; x < size; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, size);
      ctx.lineTo(x + 14, size - 34);
      ctx.lineTo(x + 28, size);
      ctx.fill();
    }
  } else if (preset === 'tinbaolong') {
    // Áo học việc Trung Cổ xanh trầm – kem hơi rộng + dây đeo túi + huy hiệu đồng nhỏ hình ??
    ctx.fillStyle = '#1e3a4c';
    ctx.fillRect(0, 0, size, size);
    // Áo sơ mi kem cổ mở
    ctx.fillStyle = '#e7dcc8';
    ctx.beginPath();
    ctx.moveTo(size * 0.34, 0);
    ctx.lineTo(size * 0.5, size * 0.34);
    ctx.lineTo(size * 0.66, 0);
    ctx.closePath();
    ctx.fill();
    // Viền kem & túi áo học việc
    ctx.fillStyle = '#274d64';
    ctx.fillRect(22, size * 0.14, size - 44, size * 0.86);
    ctx.strokeStyle = '#cbb999';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, size * 0.14, size - 48, size * 0.82);
    // Dây đeo chéo da nâu
    ctx.strokeStyle = '#5c3a21';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(size - 22, size * 0.82);
    ctx.stroke();
    // Đai lưng nâu + khóa đồng
    ctx.fillStyle = '#472c18';
    ctx.fillRect(0, size * 0.66, size, 20);
    ctx.fillStyle = '#d4a34a';
    ctx.fillRect(size * 0.5 - 16, size * 0.64, 32, 24);
    // Huy hiệu đồng nhỏ hình ?? bên ngực trái
    ctx.fillStyle = '#c8943a';
    ctx.beginPath();
    ctx.arc(size * 0.72, size * 0.31, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5c3a14';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#1b140d';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('??', size * 0.72, size * 0.32);
  } else {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ===== Hàm dựng NPC có tỉ lệ khớp đẹp, khuôn mặt CanvasTexture sắc nét & mũ/tóc/đạo cụ 3D =====
function buildDetailedTownNpc({
  trackGeo,
  trackMat,
  trackTex,
  preset = 'innkeeper',
  sleeveColor = 0x5c3b28,
  cloakColor = 0x2c1d15,
  pantsColor = 0x1e222b,
  skinColor = 0xe6be9e,
  translucent = false,
  glowTex = null,
  propType = 'none',
}) {
  const grp = new THREE.Group();
  const baseMatOpts = translucent ? { transparent: true, opacity: 0.54, depthWrite: false } : {};

  const faceTex = trackTex(createNpcFaceTexture(preset));
  const outfitTex = trackTex(createNpcOutfitTexture(preset));

  const torsoMat = trackMat(new THREE.MeshStandardMaterial({ map: outfitTex, roughness: 0.82, metalness: 0.06, ...baseMatOpts }));
  const sleeveMat = trackMat(new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.84, metalness: 0.05, ...baseMatOpts }));
  const cloakMat = trackMat(new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.88, metalness: 0.04, side: THREE.DoubleSide, ...baseMatOpts }));
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.88, metalness: 0.05, ...baseMatOpts }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, ...baseMatOpts }));
  const faceMat = trackMat(new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.68, ...baseMatOpts }));
  const bootMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.82, metalness: 0.12, ...baseMatOpts }));
  const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x768396, roughness: 0.36, metalness: 0.82 }));
  const bronzeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb88644, roughness: 0.38, metalness: 0.76 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 }));
  const lanternCoreMat = trackMat(new THREE.MeshBasicMaterial({ color: preset === 'keeper' ? 0xc7e6ff : 0xffcf6e, toneMapped: false }));

  if (!translucent) {
    const sh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.66, 18)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x05070d, transparent: true, opacity: 0.48, depthWrite: false })),
    );
    sh.rotation.x = -Math.PI * 0.5;
    sh.position.y = 0.03;
    grp.add(sh);
  }

  // Hai chân + giày ủng 3D
  const makeLeg = (px) => {
    const pivot = new THREE.Group();
    pivot.position.set(px, 0.82, 0);
    const upperLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.48, 0.25)), pantsMat);
    upperLeg.position.y = -0.24;
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.34, 0.28)), bootMat);
    boot.position.set(0, -0.64, 0.02);
    const sole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.08, 0.33)), bootMat);
    sole.position.set(0, -0.78, 0.04);
    pivot.add(upperLeg, boot, sole);
    return pivot;
  };
  const leftLegPivot = makeLeg(0.17);
  const rightLegPivot = makeLeg(-0.17);
  grp.add(leftLegPivot, rightLegPivot);

  // Thân áo nhiều lớp + vai/cổ áo + áo choàng
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.82, 0);

  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.84, 0.38)), torsoMat);
  torso.position.y = 0.42;
  torsoPivot.add(torso);

  // Cổ người nối thân với đầu
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10)), skinMat);
  neck.position.set(0, 0.90, 0);
  torsoPivot.add(neck);

  // Đai lưng & khăn/cổ áo nổi 3D
  const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.69, 0.1, 0.41)), bootMat);
  belt.position.set(0, 0.18, 0);
  torsoPivot.add(belt);

  if (preset === 'innkeeper') {
    const towel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.28, 0.07)), trackMat(new THREE.MeshStandardMaterial({ color: 0xe2dac8, roughness: 0.9 })));
    towel.position.set(-0.24, 0.08, 0.21);
    towel.rotation.z = 0.12;
    const pocket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.2, 0.05)), cloakMat);
    pocket.position.set(0.12, 0.24, 0.205);
    torsoPivot.add(towel, pocket);
  } else if (preset === 'keeper' || preset === 'warner' || preset === 'stranger') {
    const mantle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.56, 0.3, 10, 1, true)), cloakMat);
    mantle.position.set(0, 0.72, -0.02);
    torsoPivot.add(mantle);
    const cape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.98, 0.12)), cloakMat);
    cape.position.set(0, 0.34, -0.22);
    cape.rotation.x = 0.12;
    torsoPivot.add(cape);
    if (preset === 'stranger') {
      // Các dải áo rách tả tơi ở gấu áo choàng
      for (let i = -2; i <= 2; i++) {
        const shred = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.36, 4)), cloakMat);
        shred.position.set(i * 0.15, -0.22, -0.24);
        shred.rotation.x = Math.PI + 0.12;
        torsoPivot.add(shred);
      }
    }
  } else if (preset === 'tinbaolong') {
    // Áo choàng học việc xanh trầm phủ nhẹ sau lưng & huy hiệu đồng ?? nổi 3D trước ngực
    const shoulderTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.42)), cloakMat);
    shoulderTrim.position.set(0, 0.78, -0.01);
    const shortCape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.78, 0.1)), cloakMat);
    shortCape.position.set(0, 0.42, -0.22);
    shortCape.rotation.x = 0.16;
    const badge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 12)), bronzeMat);
    badge.rotation.x = Math.PI * 0.5;
    badge.position.set(0.16, 0.58, 0.2);
    torsoPivot.add(shoulderTrim, shortCape, badge);
  }

  // Đầu + khuôn mặt 6-mặt (mặt trước +Z dùng faceMat sắc nét)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.12, 0);
  const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];
  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.46, 0.44)), headMats);
  headPivot.add(head);

  // Tóc / mũ / mũ trùm 3D nhiều lớp tùy từng NPC
  if (preset === 'innkeeper') {
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
    for (const sx of [-1, 1]) {
      const sideHair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.24, 0.36)), hairMat);
      sideHair.position.set(sx * 0.23, 0.04, -0.04);
      headPivot.add(sideHair);
    }
    const backHair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.28, 0.1)), hairMat);
    backHair.position.set(0, 0.03, -0.22);
    const capCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.29, 0.18, 12)), cloakMat);
    capCrown.position.set(0, 0.26, -0.02);
    capCrown.rotation.x = -0.14;
    const capBrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.06, 0.28)), cloakMat);
    capBrim.position.set(0, 0.19, 0.18);
    capBrim.rotation.x = 0.18;
    headPivot.add(backHair, capCrown, capBrim);
  } else if (preset === 'blacksmith') {
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16171d, roughness: 0.82 }));
    const bandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 }));
    const hairCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.2, 0.48)), hairMat);
    hairCap.position.set(0, 0.2, -0.01);
    headPivot.add(hairCap);
    for (let i = -2; i <= 2; i++) {
      const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.22, 5)), hairMat);
      spike.position.set(i * 0.095, 0.31, -0.02 + Math.abs(i) * 0.03);
      spike.rotation.z = -i * 0.16;
      spike.rotation.x = -0.2;
      headPivot.add(spike);
    }
    const headband = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.1, 0.47)), bandMat);
    headband.position.set(0, 0.13, 0);
    const knot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.1, 0.1)), bandMat);
    knot.position.set(0, 0.13, -0.25);
    const tailL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.04)), bandMat);
    tailL.position.set(-0.06, 0.02, -0.26);
    tailL.rotation.z = 0.28;
    const tailR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.04)), bandMat);
    tailR.position.set(0.06, 0.02, -0.26);
    tailR.rotation.z = -0.28;
    headPivot.add(headband, knot, tailL, tailR);
  } else if (preset === 'tinbaolong') {
    // Tóc đen rối nhiều lớp năng động: mái xéo, mai hai bên, gáy & chóp tóc bồng bềnh
    const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x131620, roughness: 0.78 }));
    const hairBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.22, 0.49)), hairMat);
    hairBase.position.set(0, 0.2, -0.01);
    const backHair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.34, 0.1)), hairMat);
    backHair.position.set(0, 0.03, -0.23);
    headPivot.add(hairBase, backHair);
    for (const sx of [-1, 1]) {
      const sideLock = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.24, 5)), hairMat);
      sideLock.position.set(sx * 0.24, 0.04, 0.08);
      sideLock.rotation.z = Math.PI + sx * 0.18;
      headPivot.add(sideLock);
    }
    const bangSpecs = [
      { x: -0.14, y: 0.14, z: 0.23, rz: 0.42 },
      { x: -0.02, y: 0.15, z: 0.24, rz: 0.22 },
      { x: 0.11, y: 0.14, z: 0.23, rz: -0.34 },
    ];
    for (const bs of bangSpecs) {
      const bang = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.075, 0.21, 5)), hairMat);
      bang.position.set(bs.x, bs.y, bs.z);
      bang.rotation.x = 2.65;
      bang.rotation.z = bs.rz;
      headPivot.add(bang);
    }
    for (let i = -3; i <= 3; i++) {
      const crownSpike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.085, 0.24 + (i % 2 === 0 ? 0.05 : 0), 5)), hairMat);
      crownSpike.position.set(i * 0.068, 0.31, -0.04 + Math.cos(i) * 0.08);
      crownSpike.rotation.z = -i * 0.18;
      crownSpike.rotation.x = -0.22 + (i % 2) * 0.24;
      headPivot.add(crownSpike);
    }
  } else {
    // Mũ trùm 3D nhiều lớp cho Kẻ Giữ Sương / Người Dân Cảnh Báo / Kẻ Ngồi Cuối Ngõ / Bóng Ký Ức
    const hoodTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.14, 0.56)), cloakMat);
    hoodTop.position.set(0, 0.24, -0.01);
    hoodTop.rotation.x = 0.12;
    const hoodBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.5, 0.14)), cloakMat);
    hoodBack.position.set(0, 0.02, -0.22);
    const hoodL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.48, 0.48)), cloakMat);
    hoodL.position.set(-0.24, 0.02, -0.02);
    const hoodR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.48, 0.48)), cloakMat);
    hoodR.position.set(0.24, 0.02, -0.02);
    const hoodTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 0.36, 4)), cloakMat);
    hoodTip.position.set(0, 0.22, -0.28);
    hoodTip.rotation.x = -0.78;
    headPivot.add(hoodTop, hoodBack, hoodL, hoodR, hoodTip);
    if (preset === 'warner') {
      const scarf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.14, 0.48)), cloakMat);
      scarf.position.set(0, -0.2, 0.01);
      headPivot.add(scarf);
    }
  }
  torsoPivot.add(headPivot);

  // Hai tay có vai áo, cổ tay & bàn tay thật
  const makeArm = (px) => {
    const pivot = new THREE.Group();
    pivot.position.set(px, 0.76, 0);
    const shoulder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.25)), sleeveMat);
    shoulder.position.y = -0.06;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.42, 0.2)), preset === 'blacksmith' ? skinMat : sleeveMat);
    arm.position.y = -0.3;
    if (preset === 'blacksmith') {
      const bracer = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.22)), bootMat);
      bracer.position.y = -0.38;
      pivot.add(bracer);
    }
    const hand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.17, 0.15, 0.17)), skinMat);
    hand.position.y = -0.56;
    pivot.add(shoulder, arm, hand);
    return pivot;
  };
  const leftArmPivot = makeArm(0.46);
  const rightArmPivot = makeArm(-0.46);

  // Đạo cụ cầm tay chi tiết
  const attachHandheldLantern = (armPivot, trimMat, scale = 1.0) => {
    const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08 * scale, 0.015, 6, 12, Math.PI)), trimMat);
    handle.position.set(0, -0.62, 0.12);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14 * scale, 0.12 * scale, 4)), trimMat);
    cap.position.set(0, -0.69, 0.12);
    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.15 * scale, 0.22 * scale, 0.15 * scale)), lanternCoreMat);
    bulb.position.set(0, -0.82, 0.12);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18 * scale, 0.04 * scale, 0.18 * scale)), trimMat);
    base.position.set(0, -0.94, 0.12);
    armPivot.add(handle, cap, bulb, base);
    if (glowTex) {
      const sp = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.72 })),
      );
      sp.position.set(0, -0.82, 0.12);
      sp.scale.set(1.35 * scale, 1.35 * scale, 1);
      armPivot.add(sp);
    }
  };

  if (propType === 'inn_lantern_towel') {
    attachHandheldLantern(rightArmPivot, bronzeMat, 0.92);
    const cloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.34, 0.22)), trackMat(new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.9 })));
    cloth.position.set(0, -0.58, 0.1);
    leftArmPivot.add(cloth);
  } else if (propType === 'small_lantern') {
    attachHandheldLantern(rightArmPivot, ironMat, 0.85);
  } else if (propType === 'blacksmith_hammer') {
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.042, 0.76, 8)), woodMat);
    handle.position.set(0, -0.54, 0.25);
    handle.rotation.x = Math.PI * 0.45;
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.046, 0.046, 0.24, 8)), bootMat);
    grip.position.set(0, -0.52, 0.06);
    grip.rotation.x = Math.PI * 0.45;
    const collar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.14)), bronzeMat);
    collar.position.set(0, -0.59, 0.54);
    const hHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.18, 0.38)), ironMat);
    hHead.position.set(0, -0.60, 0.58);
    const peen = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.1)), ironMat);
    peen.position.set(0, -0.60, 0.79);
    rightArmPivot.add(handle, grip, collar, hHead, peen);
  } else if (propType === 'keeper_staff') {
    const staff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.046, 2.28, 8)), woodMat);
    staff.position.set(0, -0.08, 0.22);
    const crook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.32)), woodMat);
    crook.position.set(0, 1.04, 0.35);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.12, 4)), bronzeMat);
    cap.position.set(0, 0.94, 0.48);
    const bulb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.12, 0)), lanternCoreMat);
    bulb.position.set(0, 0.80, 0.48);
    leftArmPivot.add(staff, crook, cap, bulb);
    if (glowTex) {
      const sp = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: glowTex, color: 0x93c5fd, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 })),
      );
      sp.position.set(0, 0.80, 0.48);
      sp.scale.set(1.45, 1.45, 1);
      leftArmPivot.add(sp);
    }
  } else if (propType === 'tin_scroll_lantern') {
    // Tay phải cầm đèn lồng nhỏ hơi lệch, tay trái ôm cuộn giấy kiểm kê
    attachHandheldLantern(rightArmPivot, bronzeMat, 0.78);
    const scrollMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xead8b5, roughness: 0.76 }));
    const scroll = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.46, 10)), scrollMat);
    scroll.position.set(-0.08, -0.52, 0.18);
    scroll.rotation.x = 0.72;
    scroll.rotation.z = -0.35;
    const ribbon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.082, 0.082, 0.06, 10)), trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 })));
    ribbon.position.copy(scroll.position);
    ribbon.rotation.copy(scroll.rotation);
    leftArmPivot.add(scroll, ribbon);
  }

  torsoPivot.add(leftArmPivot, rightArmPivot);
  grp.add(torsoPivot);

  return { group: grp, torsoPivot, headPivot, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot };
}

// ===== Trình dựng toàn cảnh Thị Trấn Đêm Vĩnh Hằng =====
export function buildMysteryTownWorld({ scene, renderer, isHigh = true }) {
  const C = MYSTERY_TOWN_CONFIG;
  const root = new THREE.Group();
  root.name = 'MysteryTownRoot';
  const disposables = { geos: [], mats: [], texs: [] };

  const trackGeo = (g) => {
    disposables.geos.push(g);
    return g;
  };
  const trackMat = (m) => {
    disposables.mats.push(m);
    return m;
  };
  const trackTex = (t) => {
    disposables.texs.push(t);
    return t;
  };

  let maxAniso = 2;
  try {
    maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
  } catch {
    maxAniso = 1;
  }

  const makeMat = (stdOpts, lowOpts = null) =>
    trackMat(
      isHigh
        ? new THREE.MeshStandardMaterial(stdOpts)
        : new THREE.MeshLambertMaterial(lowOpts || { color: stdOpts.color, map: stdOpts.map || null, emissive: stdOpts.emissive || 0x000000, emissiveIntensity: stdOpts.emissiveIntensity || 0 }),
    );

  // Textures dùng chung
  const amberGlowTex = trackTex(createGlowSpriteTexture('rgba(255, 198, 96, 0.95)', 'rgba(255, 120, 20, 0)'));
  const moonGlowTex = trackTex(createGlowSpriteTexture('rgba(165, 216, 255, 0.9)', 'rgba(56, 130, 220, 0)'));
  const redGlowTex = trackTex(createGlowSpriteTexture('rgba(255, 58, 92, 0.9)', 'rgba(180, 12, 32, 0)'));
  const markerBangTex = trackTex(createMarkerTexture('!', '#facc15', '#fff8dc', '#1f1606'));
  const markerQuestTex = trackTex(createMarkerTexture('?', '#38bdf8', '#e0f2fe', '#062032'));

  const cobble = createCobbleTextures(maxAniso, isHigh);
  trackTex(cobble.map);
  if (cobble.bumpMap) trackTex(cobble.bumpMap);
  if (cobble.roughnessMap) trackTex(cobble.roughnessMap);

  const timberSet = createTimberWallTextures(maxAniso, isHigh);
  trackTex(timberSet.map);
  if (timberSet.bumpMap) trackTex(timberSet.bumpMap);

  const darkStoneSet = createStoneBlockTextures(maxAniso, isHigh, ['#36404f', '#414b5b', '#2e3643', '#495362', '#394350'], 8391);
  trackTex(darkStoneSet.map);
  if (darkStoneSet.bumpMap) trackTex(darkStoneSet.bumpMap);

  const towerStoneSet = createStoneBlockTextures(maxAniso, isHigh, ['#4a566b', '#56637a', '#3f4a5c', '#5d6b82', '#475264'], 9912);
  trackTex(towerStoneSet.map);
  if (towerStoneSet.bumpMap) trackTex(towerStoneSet.bumpMap);

  const roofSet = createSlateRoofTextures(maxAniso, isHigh);
  trackTex(roofSet.map);
  if (roofSet.bumpMap) trackTex(roofSet.bumpMap);

  const oakBeamSet = createOakWoodTextures(maxAniso, isHigh, {
    base: '#362317',
    plankA: '#3e291b',
    plankB: '#2d1c12',
    plankC: '#472f1f',
    planks: 6,
    seed: 3011,
  });
  trackTex(oakBeamSet.map);
  if (oakBeamSet.bumpMap) trackTex(oakBeamSet.bumpMap);

  const oakDoorSet = createOakWoodTextures(maxAniso, isHigh, {
    base: '#4b3120',
    plankA: '#553824',
    plankB: '#3f281a',
    plankC: '#5d3e28',
    planks: 6,
    seed: 3502,
  });
  trackTex(oakDoorSet.map);
  if (oakDoorSet.bumpMap) trackTex(oakDoorSet.bumpMap);

  const winTex = trackTex(createLeadedWindowTexture());

  const stoneMat = makeMat(
    { map: darkStoneSet.map, bumpMap: darkStoneSet.bumpMap || undefined, bumpScale: 0.06, roughness: 0.88, metalness: 0.08 },
    { map: darkStoneSet.map, color: 0xc2ccd9 },
  );
  const towerStoneMat = makeMat(
    { map: towerStoneSet.map, bumpMap: towerStoneSet.bumpMap || undefined, bumpScale: 0.06, roughness: 0.84, metalness: 0.1 },
    { map: towerStoneSet.map, color: 0xc8d3e6 },
  );
  const timberMat = makeMat(
    { map: timberSet.map, bumpMap: timberSet.bumpMap || undefined, bumpScale: 0.055, roughness: 0.84, metalness: 0.04 },
    { map: timberSet.map, color: 0xded8cc },
  );
  const darkWoodMat = makeMat(
    { map: oakBeamSet.map, bumpMap: oakBeamSet.bumpMap || undefined, bumpScale: 0.05, roughness: 0.84, metalness: 0.04 },
    { map: oakBeamSet.map, color: 0xd9cbb8 },
  );
  const doorWoodMat = makeMat(
    { map: oakDoorSet.map, bumpMap: oakDoorSet.bumpMap || undefined, bumpScale: 0.05, roughness: 0.8, metalness: 0.05 },
    { map: oakDoorSet.map, color: 0xe6d6c3 },
  );
  const roofMat = makeMat(
    { map: roofSet.map, bumpMap: roofSet.bumpMap || undefined, bumpScale: 0.07, roughness: 0.72, metalness: 0.14 },
    { map: roofSet.map, color: 0xbccce0 },
  );
  const winMat = trackMat(new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }));
  const lanternBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffcf6e, toneMapped: false }));
  const ironMat = makeMat({ color: 0x22262e, roughness: 0.42, metalness: 0.78 }, { color: 0x2e3440 });
  const darkStoneTex = darkStoneSet.map;

  // 1. Vòm trời đêm đầy mây xanh lạnh + trăng tròn mờ sau Tháp Chuông
  const skyUniforms = { uTime: { value: 0 } };
  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(220, 32, 20)),
    trackMat(
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 bot = vec3(0.06, 0.10, 0.16);
            vec3 mid = vec3(0.11, 0.17, 0.27);
            vec3 top = vec3(0.04, 0.07, 0.13);
            vec3 col = mix(bot, mid, smoothstep(0.32, 0.62, h));
            col = mix(col, top, smoothstep(0.62, 0.96, h));

            // Mây đêm xanh bạc trôi chậm
            float c1 = sin(d.x * 6.0 + uTime * 0.04 + d.z * 3.5) * 0.5 + 0.5;
            float c2 = cos(d.z * 7.5 - uTime * 0.03 + d.y * 5.0) * 0.5 + 0.5;
            float cloud = smoothstep(0.45, 0.92, c1 * c2) * smoothstep(0.45, 0.85, h);
            col += vec3(0.14, 0.20, 0.29) * cloud;

            // Quầng trăng lạnh phía Bắc sau Tháp Chuông
            vec3 moonDir = normalize(vec3(0.12, 0.42, -0.9));
            float m = max(0.0, dot(d, moonDir));
            col += vec3(0.55, 0.72, 0.92) * pow(m, 14.0) * 0.42;
            col += vec3(0.9, 0.95, 1.0) * smoothstep(0.9965, 0.999, m) * 0.9;

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    ),
  );
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  root.add(skyDome);

  // 2. Quảng trường lát đá cuội ẩm tối + vỉa hè hai bên
  const plazaMat = makeMat(
    {
      map: cobble.map,
      bumpMap: cobble.bumpMap || undefined,
      bumpScale: 0.07,
      roughnessMap: cobble.roughnessMap || undefined,
      roughness: isHigh ? 0.86 : 1.0,
      metalness: isHigh ? 0.22 : 0.05,
    },
    { map: cobble.map, color: 0xbac6d8 },
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(240, 240)), plazaMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = isHigh;
  root.add(ground);

  // Helper treo đèn lồng ấm với móc treo sắt rèn uốn cong & quầng sáng giả (lưu handle để chớp tắt đồng loạt khi Bad Ending)
  const lightPositions = [];
  const lanternBulbMats = [];
  const lanternSprites = [];
  const dynamicPointLights = [];
  const addLantern = (parent, x, y, z, scale = 1.0, addHalo = true, isLit = true) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const wallPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.06)), ironMat);
    wallPlate.position.set(0, 0.22, 0.02);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.76)), ironMat);
    arm.position.set(0, 0.34, 0.32);
    const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.48)), ironMat);
    brace.position.set(0, 0.2, 0.2);
    brace.rotation.x = -0.62;
    const hook = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6)), ironMat);
    hook.position.set(0, 0.24 * scale, 0.62);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24 * scale, 0.18 * scale, 4)), ironMat);
    cap.position.set(0, 0.14 * scale, 0.62);
    cap.rotation.y = Math.PI * 0.25;
    const bMat = isLit
      ? trackMat(new THREE.MeshBasicMaterial({ color: 0xffcf6e, toneMapped: false }))
      : trackMat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22 * scale, 0.32 * scale, 0.22 * scale)), bMat);
    bulb.position.set(0, -0.06 * scale, 0.62);
    const botPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26 * scale, 0.05 * scale, 0.26 * scale)), ironMat);
    botPlate.position.set(0, -0.23 * scale, 0.62);
    g.add(wallPlate, arm, brace, hook, cap, bulb, botPlate);
    if (isLit) lanternBulbMats.push(bMat);
    if (addHalo && isLit) {
      const spMat = trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: isHigh ? 0.72 : 0.58 }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(0, -0.06 * scale, 0.62);
      sp.scale.set(2.8 * scale, 2.8 * scale, 1);
      g.add(sp);
      lanternSprites.push({ mat: spMat, baseOpacity: spMat.opacity });
    }
    parent.add(g);
  };

  const addOakBarrel = (parent, bx, by, bz, scale = 1.0) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, by, bz);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.37 * scale, 0.34 * scale, 0.94 * scale, 12)), doorWoodMat);
    body.position.y = 0.47 * scale;
    const mid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.4 * scale, 0.4 * scale, 0.46 * scale, 12)), doorWoodMat);
    mid.position.y = 0.47 * scale;
    bGrp.add(body, mid);
    for (const hy of [0.18, 0.76]) {
      const hoop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.39 * scale, 0.39 * scale, 0.07 * scale, 12)), ironMat);
      hoop.position.y = hy * scale;
      bGrp.add(hoop);
    }
    parent.add(bGrp);
  };

  const addWoodCrate = (parent, cx, cy, cz, sz = 0.78) => {
    const cGrp = new THREE.Group();
    cGrp.position.set(cx, cy + sz * 0.5, cz);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz, sz, sz)), doorWoodMat);
    cGrp.add(box);
    for (const sy of [-sz * 0.42, sz * 0.42]) {
      const rim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz + 0.05, 0.09, sz + 0.05)), darkWoodMat);
      rim.position.y = sy;
      cGrp.add(rim);
    }
    const diag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sz * 1.12, 0.08, sz + 0.06)), darkWoodMat);
    diag.rotation.z = 0.76;
    cGrp.add(diag);
    parent.add(cGrp);
  };

  // Helper dựng 1 căn nhà Trung Cổ gỗ–đá mái dốc nhiều lớp khối 3D sắc nét
  const houseColliders = [];
  const addMedievalHouse = ({ x, z, rotY = 0, w = 7.4, d = 6.2, hBase = 3.2, hUpper = 3.4, signText = '', signSub = '', isInn = false, isForge = false, isRing2 = false, hasCrates = true }) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(x, 0, z);
    hGrp.rotation.y = rotY;

    // 1. Tầng trệt đá cổ có bệ chân tường nhô nhẹ
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.28, 0.34, d + 0.28)), towerStoneMat);
    plinth.position.y = 0.17;
    hGrp.add(plinth);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, hBase, d)), stoneMat);
    base.position.y = hBase * 0.5;
    base.castShadow = isHigh;
    base.receiveShadow = isHigh;
    hGrp.add(base);

    // 2. Tầng lầu khung gỗ Tudor hơi nhô ra ngoài + dầm gỗ sồi nổi 3D
    const uw = w + 0.5;
    const ud = d + 0.45;
    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(uw, hUpper, ud)), timberMat);
    upper.position.y = hBase + hUpper * 0.5;
    upper.castShadow = isHigh;
    upper.receiveShadow = isHigh;
    hGrp.add(upper);

    // Dầm ngang phân tầng + dầm đỉnh + 4 trụ gỗ góc nổi 3D + kèo đỡ tầng lầu
    const beltBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(uw + 0.2, 0.24, ud + 0.2)), darkWoodMat);
    beltBeam.position.y = hBase + 0.06;
    const topBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(uw + 0.2, 0.22, ud + 0.2)), darkWoodMat);
    topBeam.position.y = hBase + hUpper - 0.06;
    hGrp.add(beltBeam, topBeam);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, hUpper + 0.1, 0.24)), darkWoodMat);
        post.position.set(sx * (uw * 0.5 - 0.02), hBase + hUpper * 0.5, sz * (ud * 0.5 - 0.02));
        hGrp.add(post);
      }
      const corbel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.42, 0.34)), darkWoodMat);
      corbel.position.set(sx * (w * 0.34), hBase - 0.14, d * 0.5 + 0.12);
      hGrp.add(corbel);
    }

    // 3. Mái dốc lợp ngói đá phiến hai mặt + gờ sống mái + diềm gỗ đầu hồi
    const roofH = 3.2;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-(w + 1.35) * 0.5, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo((w + 1.35) * 0.5, 0);
    roofShape.closePath();
    const roofGeo = trackGeo(new THREE.ExtrudeGeometry(roofShape, { depth: d + 1.25, bevelEnabled: false }));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, hBase + hUpper, -(d + 1.25) * 0.5);
    roof.castShadow = isHigh;
    hGrp.add(roof);

    const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.26, d + 1.45)), darkWoodMat);
    ridge.position.set(0, hBase + hUpper + roofH + 0.02, 0);
    hGrp.add(ridge);

    const slopeLen = Math.hypot((w + 1.35) * 0.5, roofH) + 0.14;
    const slopeAng = Math.atan2(roofH, (w + 1.35) * 0.5);
    for (const sz of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const barge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(slopeLen, 0.22, 0.16)), darkWoodMat);
        barge.position.set(sx * (w + 1.35) * 0.25, hBase + hUpper + roofH * 0.5, sz * (d + 1.25) * 0.5);
        barge.rotation.z = -sx * slopeAng;
        hGrp.add(barge);
      }
    }

    // Ống khói đá giật cấp + mũ đá nhỏ
    const chim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.5, 0.95)), stoneMat);
    chim.position.set(w * 0.28, hBase + hUpper + 2.0, -d * 0.2);
    const chimCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.22, 1.18)), towerStoneMat);
    chimCap.position.set(w * 0.28, hBase + hUpper + 3.28, -d * 0.2);
    hGrp.add(chim, chimCap);

    // 4. Cửa gỗ vòm có khung nổi, bản lề sắt, tay nắm tròn & 2 bậc thềm đá
    const doorFrameL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.45, 0.26)), darkWoodMat);
    doorFrameL.position.set(-0.84, 1.225, d * 0.5 + 0.08);
    const doorFrameR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.45, 0.26)), darkWoodMat);
    doorFrameR.position.set(0.84, 1.225, d * 0.5 + 0.08);
    const doorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.24, 0.3)), darkWoodMat);
    doorLintel.position.set(0, 2.45, d * 0.5 + 0.09);
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 2.28, 0.16)), doorWoodMat);
    door.position.set(0, 1.16, d * 0.5 + 0.06);
    for (const hy of [0.68, 1.72]) {
      const hinge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 0.1, 0.04)), ironMat);
      hinge.position.set(-0.18, hy, d * 0.5 + 0.155);
      hGrp.add(hinge);
    }
    const doorRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08, 0.022, 6, 12)), ironMat);
    doorRing.position.set(0.5, 1.12, d * 0.5 + 0.17);
    const stepLow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.55, 0.16, 1.05)), stoneMat);
    stepLow.position.set(0, 0.08, d * 0.5 + 0.44);
    const stepHigh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 0.16, 0.72)), towerStoneMat);
    stepHigh.position.set(0, 0.22, d * 0.5 + 0.26);
    hGrp.add(doorFrameL, doorFrameR, doorLintel, door, doorRing, stepLow, stepHigh);

    // 5. Cửa sổ kính ô trám có khung gỗ nổi, bậu cửa, chấn song mảnh & cửa chớp
    const winGeo = trackGeo(new THREE.PlaneGeometry(1.32, 1.42));
    const winSpecs = [
      { wx: -w * 0.28, wy: hBase + hUpper * 0.5, wz: ud * 0.5 + 0.02, shutters: true },
      { wx: w * 0.28, wy: hBase + hUpper * 0.5, wz: ud * 0.5 + 0.02, shutters: true },
      { wx: -w * 0.28, wy: hBase * 0.56, wz: d * 0.5 + 0.02, shutters: false },
    ];
    for (const ws of winSpecs) {
      const wm = new THREE.Mesh(winGeo, winMat);
      wm.position.set(ws.wx, ws.wy, ws.wz + 0.02);
      const sill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.14, 0.26)), darkWoodMat);
      sill.position.set(ws.wx, ws.wy - 0.76, ws.wz + 0.08);
      const topTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.14, 0.18)), darkWoodMat);
      topTrim.position.set(ws.wx, ws.wy + 0.76, ws.wz + 0.05);
      const mulV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 1.42, 0.06)), darkWoodMat);
      mulV.position.set(ws.wx, ws.wy, ws.wz + 0.04);
      const mulH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.06, 0.06)), darkWoodMat);
      mulH.position.set(ws.wx, ws.wy, ws.wz + 0.04);
      hGrp.add(wm, sill, topTrim, mulV, mulH);
      if (ws.shutters) {
        for (const side of [-1, 1]) {
          const sh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 1.4, 0.08)), doorWoodMat);
          sh.position.set(ws.wx + side * 0.88, ws.wy, ws.wz + 0.04);
          hGrp.add(sh);
        }
      }
    }

    // Đèn lồng treo mặt tiền trên móc sắt uốn cong
    addLantern(hGrp, 1.4, 2.75, d * 0.5 + 0.04, 1.0, true);
    if (isInn) {
      addLantern(hGrp, -1.4, 2.75, d * 0.5 + 0.04, 1.05, true);
      // Mái che gỗ nhỏ trước cửa Quán Trọ
      const porchRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.16, 1.35)), darkWoodMat);
      porchRoof.position.set(0, 2.86, d * 0.5 + 0.62);
      porchRoof.rotation.x = 0.22;
      hGrp.add(porchRoof);
      for (const sx of [-1.05, 1.05]) {
        const strut = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.95)), darkWoodMat);
        strut.position.set(sx, 2.52, d * 0.5 + 0.44);
        strut.rotation.x = -0.52;
        hGrp.add(strut);
      }
      // Thùng gỗ đai sắt & thùng hàng ván gỗ ngoài hiên Quán Trọ (tránh chắn giữa cửa)
      addOakBarrel(hGrp, -w * 0.36, 0, d * 0.5 + 0.72, 1.0);
      addOakBarrel(hGrp, -w * 0.36 + 0.82, 0, d * 0.5 + 0.65, 0.94);
      addWoodCrate(hGrp, w * 0.34, 0, d * 0.5 + 0.62, 0.76);
      lightPositions.push({ x: x + Math.sin(rotY) * 4.5, y: 3.4, z: z + Math.cos(rotY) * 4.5, color: 0xffaa44, dist: 16 });
    } else if (isForge) {
      // Mái hiên lò rèn + bếp than đỏ hồng + đe sắt nhỏ + thùng gỗ
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 0.22, 3.2)), darkWoodMat);
      canopy.position.set(-0.4, 3.25, d * 0.5 + 1.85);
      canopy.rotation.x = 0.18;
      hGrp.add(canopy);
      for (const sx of [-2.2, 1.4]) {
        const cPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.95, 0.22)), darkWoodMat);
        cPost.position.set(sx, 1.475, d * 0.5 + 2.95);
        hGrp.add(cPost);
      }
      const forgeBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.15, 1.25)), stoneMat);
      forgeBase.position.set(1.65, 0.575, d * 0.5 + 1.65);
      const ember = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.25, 0.72)), trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b2b, toneMapped: false })));
      ember.position.set(1.65, 1.18, d * 0.5 + 1.65);
      const emberHalo = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, color: 0xff6b2b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 })),
      );
      emberHalo.position.set(1.65, 1.55, d * 0.5 + 1.65);
      emberHalo.scale.set(2.8, 2.4, 1);
      addOakBarrel(hGrp, -2.85, 0, d * 0.5 + 0.7, 0.95);
      hGrp.add(forgeBase, ember, emberHalo);
      lightPositions.push({ x: x + Math.sin(rotY) * 4.8, y: 2.8, z: z + Math.cos(rotY) * 4.8, color: 0xff7733, dist: 15 });
    } else if (hasCrates) {
      addWoodCrate(hGrp, -w * 0.34, 0, d * 0.5 + 0.56, 0.72);
      if (isRing2) {
        addOakBarrel(hGrp, w * 0.34, 0, d * 0.5 + 0.56, 0.9);
      }
    }

    if (signText) {
      const signBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 1.15)), ironMat);
      signBracket.position.set(0, 4.78, d * 0.5 + 0.55);
      for (const sx of [-1.2, 1.2]) {
        const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.48, 6)), ironMat);
        chain.position.set(sx, 4.55, d * 0.5 + 0.72);
        hGrp.add(chain);
      }
      const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.92, 1.2, 0.1)), darkWoodMat);
      signBoard.position.set(0, 4.08, d * 0.5 + 0.72);
      const sTex = trackTex(createSignTexture(signText, signSub));
      const signMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(3.76, 1.06)),
        trackMat(new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })),
      );
      signMesh.position.set(0, 4.08, d * 0.5 + 0.78);
      hGrp.add(signBracket, signBoard, signMesh);
    }

    root.add(hGrp);
    houseColliders.push({ x, z, rx: w * 0.5 + 0.52, rz: d * 0.5 + 0.52, rotY });
  };

  // === VÒNG 1: Quảng trường chính (giãn khe thoáng để đi dạo ra Vòng 2) ===
  // 2 khu vực chính: Quán Trọ Đèn Lồng (Tây) & Tiệm Rèn Cũ (Đông)
  addMedievalHouse({ x: -17.4, z: 7.2, rotY: Math.PI * 0.5, w: 8.2, d: 6.4, hBase: 3.4, hUpper: 3.6, signText: 'Quán Trọ Đèn Lồng', signSub: 'Khu vực 1', isInn: true });
  addMedievalHouse({ x: 17.4, z: 6.6, rotY: -Math.PI * 0.5, w: 8.2, d: 6.4, hBase: 3.4, hUpper: 3.3, signText: 'Tiệm Rèn Cũ', signSub: 'Khu vực 2', isForge: true });

  // Các căn nhà Vòng 1 chừa đường hẻm thông thoáng hai bên ra Vòng 2
  addMedievalHouse({ x: -17.8, z: -5.6, rotY: Math.PI * 0.5, w: 7.2, d: 5.8, hBase: 3.2, hUpper: 3.2 });
  addMedievalHouse({ x: 17.8, z: -5.6, rotY: -Math.PI * 0.5, w: 7.2, d: 5.8, hBase: 3.2, hUpper: 3.6 });
  addMedievalHouse({ x: -16.8, z: -15.6, rotY: Math.PI * 0.36, w: 7.0, d: 5.6, hBase: 3.5, hUpper: 3.8 });
  addMedievalHouse({ x: 16.8, z: -15.6, rotY: -Math.PI * 0.36, w: 7.0, d: 5.6, hBase: 3.5, hUpper: 3.5 });
  addMedievalHouse({ x: -17.6, z: 18.8, rotY: Math.PI * 0.5, w: 7.4, d: 5.8, hBase: 3.1, hUpper: 3.0 });
  addMedievalHouse({ x: 17.6, z: 18.8, rotY: -Math.PI * 0.5, w: 7.4, d: 5.8, hBase: 3.1, hUpper: 3.2, hasCrates: false });

  // 2 căn nhà nhỏ kiến trúc Trung Cổ đồng bộ lấp kín 2 khoảng trống hai bên sườn Tháp Chuông (không chặn cửa tháp!)
  addMedievalHouse({ x: -13.0, z: -22.2, rotY: 0.22, w: 6.6, d: 5.6, hBase: 3.1, hUpper: 3.1, hasCrates: true });
  addMedievalHouse({ x: 13.0, z: -22.2, rotY: -0.22, w: 6.6, d: 5.6, hBase: 3.1, hUpper: 3.1, hasCrates: true });

  // 2 căn nhà sườn Nam cạnh Cổng Làng
  addMedievalHouse({ x: -10.2, z: 25.0, rotY: Math.PI, w: 7.2, d: 5.8, hBase: 3.2, hUpper: 3.4, hasCrates: false });
  addMedievalHouse({ x: 10.2, z: 25.0, rotY: Math.PI, w: 7.2, d: 5.8, hBase: 3.2, hUpper: 3.4, hasCrates: false });

  // Tường đá thấp + hàng rào sắt nối kín khe giữa Tháp Chuông với 2 căn nhà cạnh tháp
  for (const sx of [-1, 1]) {
    const towerLink = new THREE.Group();
    towerLink.position.set(sx * 8.9, 0, -21.8);
    const lowWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.55, 0.72)), stoneMat);
    lowWall.position.y = 0.775;
    const capWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.2, 0.84)), towerStoneMat);
    capWall.position.y = 1.62;
    towerLink.add(lowWall, capWall);
    for (let bi = -2; bi <= 2; bi++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 1.35, 6)), ironMat);
      bar.position.set(bi * 0.45, 2.38, 0);
      towerLink.add(bar);
    }
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.1, 0.1)), ironMat);
    rail.position.y = 3.02;
    towerLink.add(rail);
    root.add(towerLink);
    houseColliders.push({ x: sx * 8.9, z: -21.8, rx: 1.45, rz: 0.55, rotY: 0 });
  }

  // === VÒNG 2: 12 căn nhà Trung Cổ sắc nét bao quanh Vòng 1 tạo đường phố phụ 4 hướng ===
  const ring2Specs = [
    // Phố Tây (vị trí Tin Bảo Long đứng góc ấm áp bên ngoài Quán Trọ)
    { x: -33.6, z: 14.2, rotY: Math.PI * 0.5, w: 7.8, d: 6.2, hBase: 3.3, hUpper: 3.4, isRing2: true },
    { x: -33.8, z: 1.5, rotY: Math.PI * 0.5, w: 7.8, d: 6.2, hBase: 3.2, hUpper: 3.6, isRing2: true },
    { x: -33.6, z: -11.2, rotY: Math.PI * 0.5, w: 8.0, d: 6.2, hBase: 3.5, hUpper: 3.5, isRing2: true },
    { x: -29.4, z: -23.6, rotY: Math.PI * 0.3, w: 7.6, d: 6.0, hBase: 3.4, hUpper: 3.7, isRing2: true },
    // Phố Đông (khung không gian mở phía sau Tiệm Rèn Cũ)
    { x: 33.8, z: 14.4, rotY: -Math.PI * 0.5, w: 7.8, d: 6.2, hBase: 3.2, hUpper: 3.4, isRing2: true },
    { x: 34.4, z: 1.5, rotY: -Math.PI * 0.5, w: 8.0, d: 6.4, hBase: 3.4, hUpper: 3.6, isRing2: true },
    { x: 33.6, z: -11.2, rotY: -Math.PI * 0.5, w: 7.8, d: 6.2, hBase: 3.3, hUpper: 3.5, isRing2: true },
    { x: 29.4, z: -23.6, rotY: -Math.PI * 0.3, w: 7.6, d: 6.0, hBase: 3.4, hUpper: 3.7, isRing2: true },
    // Phố Bắc & Phố Nam Vòng 2
    { x: -19.8, z: -34.0, rotY: 0.14, w: 8.2, d: 6.4, hBase: 3.6, hUpper: 3.8, isRing2: true, hasCrates: false },
    { x: 19.8, z: -34.0, rotY: -0.14, w: 8.2, d: 6.4, hBase: 3.6, hUpper: 3.8, isRing2: true, hasCrates: false },
    { x: -26.2, z: 26.8, rotY: Math.PI * 0.78, w: 7.8, d: 6.2, hBase: 3.2, hUpper: 3.3, isRing2: true },
    { x: 26.2, z: 26.8, rotY: -Math.PI * 0.78, w: 7.8, d: 6.2, hBase: 3.2, hUpper: 3.3, isRing2: true },
  ];
  for (const r2 of ring2Specs) {
    addMedievalHouse(r2);
  }

  // Hai cột đèn đường ấm tại Vòng 2 (KHÔNG thêm PointLight động để giữ FPS mượt trên Low/High)
  for (const lp of [{ x: -27.2, z: 4.7 }, { x: 25.4, z: -1.6 }]) {
    const r2PoleGrp = new THREE.Group();
    r2PoleGrp.position.set(lp.x, 0, lp.z);
    const poleMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 4.1, 8)), ironMat);
    poleMesh.position.y = 2.05;
    r2PoleGrp.add(poleMesh);
    addLantern(r2PoleGrp, 0, 3.85, 0, 0.96, true);
    root.add(r2PoleGrp);
  }

  // === VÒNG 3: Vành đai phố cổ 360° cực nhẹ FPS (InstancedMesh low-poly + material dùng chung) ===
  {
    const r3Rand = seededRand(33609);
    const r3Buildings = [];
    const pushLoop = (count, rx, rz, minH, maxH, seedOff) => {
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + seedOff;
        const jR = 1 + (r3Rand() - 0.5) * 0.08;
        const bx = Math.cos(ang) * rx * jR;
        const bz = Math.sin(ang) * rz * jR - 2.0;
        const bw = 8.4 + r3Rand() * 4.2;
        const bd = 7.4 + r3Rand() * 3.4;
        const hb = minH + r3Rand() * (maxH - minH);
        const hu = 3.2 + r3Rand() * 3.8;
        const hr = 2.8 + r3Rand() * 2.2;
        r3Buildings.push({ bx, bz, rotY: -ang + Math.PI * 0.5 + (r3Rand() - 0.5) * 0.25, bw, bd, hb, hu, hr, hasSpire: i % 4 === 1 });
      }
    };
    pushLoop(28, 47.5, 45.5, 3.6, 5.8, 0.08);
    pushLoop(36, 61.5, 59.0, 4.8, 8.2, 0.19);

    const n3 = r3Buildings.length;
    const r3StoneMat = trackMat(new THREE.MeshLambertMaterial({ map: darkStoneSet.map, color: 0x6f7c91 }));
    const r3TimberMat = trackMat(new THREE.MeshLambertMaterial({ map: timberSet.map, color: 0x878074 }));
    const r3RoofMat = trackMat(new THREE.MeshLambertMaterial({ map: roofSet.map, color: 0x4b5c73 }));
    const r3WinMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf4b259, side: THREE.DoubleSide }));

    const r3BoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
    const r3RoofGeo = trackGeo(new THREE.ConeGeometry(0.72, 1, 4));
    r3RoofGeo.rotateY(Math.PI * 0.25);
    const r3SpireBodyGeo = trackGeo(new THREE.CylinderGeometry(0.6, 0.72, 1, 4));
    const r3SpireTopGeo = trackGeo(new THREE.ConeGeometry(0.88, 1, 4));
    const r3WinGeo = trackGeo(new THREE.PlaneGeometry(1.15, 1.35));

    const r3BaseInst = new THREE.InstancedMesh(r3BoxGeo, r3StoneMat, n3);
    const r3UpperInst = new THREE.InstancedMesh(r3BoxGeo, r3TimberMat, n3);
    const r3RoofInst = new THREE.InstancedMesh(r3RoofGeo, r3RoofMat, n3);

    const spireList = r3Buildings.filter((b) => b.hasSpire);
    const r3SpireBodyInst = new THREE.InstancedMesh(r3SpireBodyGeo, r3StoneMat, spireList.length);
    const r3SpireTopInst = new THREE.InstancedMesh(r3SpireTopGeo, r3RoofMat, spireList.length);
    const r3WinInst = new THREE.InstancedMesh(r3WinGeo, r3WinMat, n3 * 2);

    const dummy = new THREE.Object3D();
    let spIdx = 0;
    let winIdx = 0;
    for (let i = 0; i < n3; i++) {
      const b = r3Buildings[i];
      dummy.position.set(b.bx, b.hb * 0.5, b.bz);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.bw, b.hb, b.bd);
      dummy.updateMatrix();
      r3BaseInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.bx, b.hb + b.hu * 0.5, b.bz);
      dummy.scale.set(b.bw + 0.5, b.hu, b.bd + 0.45);
      dummy.updateMatrix();
      r3UpperInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(b.bx, b.hb + b.hu + b.hr * 0.5, b.bz);
      dummy.scale.set(b.bw * 1.12, b.hr, b.bd * 1.12);
      dummy.updateMatrix();
      r3RoofInst.setMatrixAt(i, dummy.matrix);

      if (b.hasSpire && spIdx < spireList.length) {
        const sh = 9.0 + r3Rand() * 6.5;
        dummy.position.set(b.bx, b.hb + b.hu + sh * 0.4, b.bz);
        dummy.scale.set(3.2, sh, 3.2);
        dummy.updateMatrix();
        r3SpireBodyInst.setMatrixAt(spIdx, dummy.matrix);

        dummy.position.set(b.bx, b.hb + b.hu + sh * 0.9 + 2.8, b.bz);
        dummy.scale.set(2.9, 5.6, 2.9);
        dummy.updateMatrix();
        r3SpireTopInst.setMatrixAt(spIdx, dummy.matrix);
        spIdx++;
      }

      // 2 ô cửa sổ sáng ấm quay về phía tâm quảng trường
      const toCenterYaw = Math.atan2(-b.bx, -b.bz);
      for (const side of [-1, 1]) {
        const wOff = side * (b.bw * 0.22);
        const wx = b.bx + Math.cos(toCenterYaw) * wOff + Math.sin(toCenterYaw) * (b.bd * 0.52);
        const wz = b.bz - Math.sin(toCenterYaw) * wOff + Math.cos(toCenterYaw) * (b.bd * 0.52);
        dummy.position.set(wx, b.hb + b.hu * 0.52, wz);
        dummy.rotation.set(0, toCenterYaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        r3WinInst.setMatrixAt(winIdx++, dummy.matrix);
      }
    }
    r3BaseInst.instanceMatrix.needsUpdate = true;
    r3UpperInst.instanceMatrix.needsUpdate = true;
    r3RoofInst.instanceMatrix.needsUpdate = true;
    r3SpireBodyInst.instanceMatrix.needsUpdate = true;
    r3SpireTopInst.instanceMatrix.needsUpdate = true;
    r3WinInst.instanceMatrix.needsUpdate = true;
    root.add(r3BaseInst, r3UpperInst, r3RoofInst, r3SpireBodyInst, r3SpireTopInst, r3WinInst);
  }

  // 2B. CỔNG LÀNG TRUNG CỔ ở đầu Nam Quảng trường (kín đẹp khi quay lưng, có lối đi vòng từ Vòng 2)
  const vGateGrp = new THREE.Group();
  vGateGrp.position.set(0, 0, 22.8);
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 7.2, 2.2)), towerStoneMat);
    pillar.position.set(sx * 3.7, 3.6, 0);
    pillar.castShadow = isHigh;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.55, 2.5)), stoneMat);
    cap.position.set(sx * 3.7, 7.35, 0);
    vGateGrp.add(pillar, cap);

    // Tường đá thấp & hàng rào sắt nối kín sang 2 căn nhà sau lưng
    const wingWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 2.2, 1.1)), stoneMat);
    wingWall.position.set(sx * 6.0, 1.1, 0.35);
    vGateGrp.add(wingWall);
    for (let bi = 0; bi < 6; bi++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.4, 6)), ironMat);
      bar.position.set(sx * (4.6 + bi * 0.52), 3.1, 0.35);
      vGateGrp.add(bar);
    }
    const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.14, 0.16)), ironMat);
    topRail.position.set(sx * 5.9, 4.15, 0.35);
    vGateGrp.add(topRail);

    addLantern(vGateGrp, sx * 3.7, 4.6, -1.25, 1.0, true);
  }
  const archLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 2.1, 2.1)), towerStoneMat);
  archLintel.position.set(0, 6.2, 0);
  const archRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.1, 0.55, 2.6)), roofMat);
  archRoof.position.set(0, 7.45, 0);
  // Hai cánh cổng gỗ bọc sắt đóng chặt
  const gateDoorL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 5.15, 0.36)), darkWoodMat);
  gateDoorL.position.set(-1.42, 2.575, 0.12);
  const gateDoorR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 5.15, 0.36)), darkWoodMat);
  gateDoorR.position.set(1.42, 2.575, 0.12);
  for (let s = 0; s < 3; s++) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.18, 0.42)), ironMat);
    strap.position.set(0, 1.2 + s * 1.55, 0.12);
    vGateGrp.add(strap);
  }
  const vGateSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.6, 1.0)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Cổng Làng', 'Lối về Sảnh Chung')), side: THREE.DoubleSide })),
  );
  vGateSign.position.set(0, 6.05, -1.12);
  vGateSign.rotation.y = Math.PI;
  vGateGrp.add(archLintel, archRoof, gateDoorL, gateDoorR, vGateSign);
  root.add(vGateGrp);

  // 2C. KHOẢNG SÂN TỐI MỞ PHÍA SAU TIỆM RÈN CŨ (HÒA VÀO VÒNG 2 — BỎ HẲN TƯỜNG HẺM KÍN)
  // 1 chiếc đèn lồng ĐÃ TẮT ngay trên đầu Kẻ Ngồi Cuối Ngõ (viền sương xanh mờ cực khẽ)
  const deadLampPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 6)), ironMat);
  deadLampPole.position.set(26.2, 1.9, 5.2);
  root.add(deadLampPole);
  addLantern(root, 26.1, 3.55, 5.2, 0.92, false, false);
  const deadMistSprite = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: moonGlowTex, color: 0x60a5fa, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.18 })),
  );
  deadMistSprite.position.set(C.strangerPos.x, 1.2, C.strangerPos.z);
  deadMistSprite.scale.set(3.4, 3.0, 1);
  root.add(deadMistSprite);

  // Bảng hiệu nhỏ phát sáng nhẹ trước cửa Quán Trọ & Tiệm Rèn để dễ nhận biết lối vào nội thất
  const innDoorGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })),
  );
  innDoorGlow.position.set(C.innDoorPos.x - 0.8, 1.2, C.innDoorPos.z);
  innDoorGlow.scale.set(2.4, 2.4, 1);
  const forgeDoorGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, color: 0xff8a3d, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55 })),
  );
  forgeDoorGlow.position.set(C.forgeDoorPos.x + 0.8, 1.2, C.forgeDoorPos.z);
  forgeDoorGlow.scale.set(2.4, 2.4, 1);
  root.add(innDoorGlow, forgeDoorGlow);
  lanternSprites.push({ mat: innDoorGlow.material, baseOpacity: 0.55 }, { mat: forgeDoorGlow.material, baseOpacity: 0.55 });

  // 3. GIẾNG ĐÁ CỔ ngay giữa quảng trường
  const wellGrp = new THREE.Group();
  wellGrp.position.set(C.wellX, 0, C.wellZ);
  const wellDais = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.55, 0.24, 24)), stoneMat);
  wellDais.position.y = 0.12;
  wellDais.receiveShadow = isHigh;
  const wellWall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 1.72, 1.35, 20, 1, true)), stoneMat);
  wellWall.position.y = 0.91;
  const wellRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.66, 0.19, 8, 24)), towerStoneMat);
  wellRim.rotation.x = Math.PI * 0.5;
  wellRim.position.y = 1.56;
  const wellWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(1.48, 20)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x0b1628 })),
  );
  wellWater.rotation.x = -Math.PI * 0.5;
  wellWater.position.y = 0.65;
  const wellGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: moonGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.48 })),
  );
  wellGlow.position.set(0, 1.2, 0);
  wellGlow.scale.set(3.2, 2.2, 1);

  // Giá gỗ chữ A + ròng rọc + đèn lồng treo giếng
  for (const sx of [-1.8, 1.8]) {
    const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 3.25, 0.24)), darkWoodMat);
    post.position.set(sx, 1.8, 0);
    wellGrp.add(post);
  }
  const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.26, 0.26)), darkWoodMat);
  cross.position.set(0, 3.4, 0);
  const wellRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.65, 1.25, 4)), roofMat);
  wellRoof.position.set(0, 4.1, 0);
  wellRoof.rotation.y = Math.PI * 0.25;
  const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6)), darkWoodMat);
  rope.position.set(0, 2.3, 0);
  wellGrp.add(wellDais, wellWall, wellRim, wellWater, wellGlow, cross, wellRoof, rope);
  addLantern(wellGrp, 1.8, 2.75, 0.0, 1.0, true);
  root.add(wellGrp);
  lightPositions.push({ x: C.wellX + 1.8, y: 3.1, z: C.wellZ + 0.6, color: 0xffb347, dist: 16 });

  // 4. THÁP CHUÔNG ĐÁ (mặt đồng hồ dừng ở 00:00) + PHÒNG LƯU TRỮ BÍ MẬT bên trong
  const archiveStoneMat = makeMat({ map: darkStoneTex, color: 0xb6c0cf, roughness: 0.9, side: THREE.DoubleSide }, { map: darkStoneTex, color: 0x9aa4b3, side: THREE.DoubleSide });
  const archiveSideMat = makeMat({ map: darkStoneTex, color: 0x768191, roughness: 0.92, side: THREE.DoubleSide }, { map: darkStoneTex, color: 0x626b7a, side: THREE.DoubleSide });
  const towerGrp = new THREE.Group();
  towerGrp.position.set(0, 0, -24);

  // 2 trụ tháp bên trái/phải chừa vòm cửa dẫn thẳng vào Phòng Lưu Trữ (vách trong tại x = ±3.2)
  for (const sx of [-1, 1]) {
    const wallSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 12.5, 11.2)), archiveSideMat);
    wallSide.position.set(sx * 5.6, 6.25, -4.4);
    wallSide.castShadow = isHigh;
    wallSide.receiveShadow = isHigh;
    towerGrp.add(wallSide);

    const buttress = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 16.5, 2.2)), archiveStoneMat);
    buttress.position.set(sx * 4.4, 8.25, 1.4);
    towerGrp.add(buttress);
  }
  // Bức tường hậu Phòng Lưu Trữ & trần phòng (mặt trong trần DoubleSide không biến mất khi nhìn lên)
  const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 12.5, 1.4)), archiveStoneMat);
  backWall.position.set(0, 6.25, -10.2);
  const ceiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.2, 1.2, 11.2)), archiveStoneMat);
  ceiling.position.set(0, 8.2, -4.4);
  const archiveFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, 0.2, 12.0)), archiveStoneMat);
  archiveFloor.position.set(0, -0.02, -4.2);
  towerGrp.add(backWall, ceiling, archiveFloor);

  // Thân tháp cao vút phía trên Phòng Lưu Trữ + chóp nhọn Gothic
  const upperTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 17.5, 10.6)), towerStoneMat);
  upperTower.position.set(0, 20.8, -3.5);
  upperTower.castShadow = isHigh;
  towerGrp.add(upperTower);

  // 4 tháp nhọn góc Gothic giống ảnh minh họa
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.05, 6.2, 4)), roofMat);
      pin.position.set(sx * 4.6, 32.4, -3.5 + sz * 4.6);
      pin.rotation.y = Math.PI * 0.25;
      towerGrp.add(pin);
    }
  }
  const mainSpire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 10.0, 4)), roofMat);
  mainSpire.position.set(0, 34.4, -3.5);
  mainSpire.rotation.y = Math.PI * 0.25;
  towerGrp.add(mainSpire);

  // Mặt đồng hồ khổng lồ dừng chết ở 00:00 (có thể nháy ngược về 23:59 ở Bad Ending)
  const clockTex00 = trackTex(createClockTexture('00:00'));
  const clockTex2359 = trackTex(createClockTexture('23:59'));
  const clockMesh = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(3.25, 32)),
    trackMat(new THREE.MeshBasicMaterial({ map: clockTex00, toneMapped: false })),
  );
  clockMesh.position.set(0, 18.8, 1.88);
  towerGrp.add(clockMesh);

  // Biển chữ nhỏ trên vòm cửa Tháp Chuông
  const towerSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(5.6, 1.35)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Tháp Chuông 00:00', 'Phòng Lưu Trữ Bí Mật')), side: THREE.DoubleSide })),
  );
  towerSign.position.set(0, 9.6, 1.6);
  towerGrp.add(towerSign);

  // Phong ấn sương mù trước cửa Tháp Chuông (mở ra sau Bước 5)
  const fogSealGroup = new THREE.Group();
  const fogSealMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.6, 7.8)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x385882,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  fogSealMesh.position.set(0, 3.9, 2.9);
  const sealGlyph = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: moonGlowTex, color: 0x7dd3fc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.75 })),
  );
  sealGlyph.position.set(0, 3.4, 3.1);
  sealGlyph.scale.set(5.2, 5.2, 1);
  fogSealGroup.add(fogSealMesh, sealGlyph);
  towerGrp.add(fogSealGroup);

  // Khung vòm đá bên trong Phòng Lưu Trữ Bí Mật (DoubleSide giữ trần không biến mất)
  for (const az of [-0.6, -3.2, -5.8, -8.4]) {
    const ribL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 6.2, 0.48)), towerStoneMat);
    ribL.position.set(-3.0, 3.1, az);
    const ribR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 6.2, 0.48)), towerStoneMat);
    ribR.position.set(3.0, 3.1, az);
    const ribTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 0.48, 0.48)), towerStoneMat);
    ribTop.position.set(0, 6.3, az);
    towerGrp.add(ribL, ribR, ribTop);
  }

  // Kệ sách gỗ cao xếp nhiều gáy sách màu trầm dọc hai vách đá
  const bookTints = [0x6b1d24, 0x1e3a5f, 0x2f4f38, 0x5b3b24, 0x7c5b22, 0x3f2e4d];
  const bookMats = bookTints.map((c) => makeMat({ color: c, roughness: 0.78 }, { color: c }));
  const rBook = seededRand(9031);
  for (const sx of [-1, 1]) {
    for (const bz of [-1.8, -4.4]) {
      const caseGrp = new THREE.Group();
      caseGrp.position.set(sx * 2.94, 0, bz);
      const backP = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 3.45, 2.0)), darkWoodMat);
      backP.position.set(sx * 0.2, 1.725, 0);
      const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 2.12)), darkWoodMat);
      frameTop.position.set(0, 3.42, 0);
      caseGrp.add(backP, frameTop);
      for (const sz of [-0.96, 0.96]) {
        const sideP = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 3.4, 0.1)), darkWoodMat);
        sideP.position.set(0, 1.7, sz);
        caseGrp.add(sideP);
      }
      for (let sh = 0; sh < 4; sh++) {
        const sy = 0.35 + sh * 0.78;
        const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 1.94)), doorWoodMat);
        plank.position.set(0, sy, 0);
        caseGrp.add(plank);
        for (let bi = -7; bi <= 7; bi++) {
          if (rBook() < 0.16) continue;
          const bh = 0.34 + rBook() * 0.24;
          const bm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, bh, 0.095)), bookMats[Math.floor(rBook() * bookMats.length)]);
          bm.position.set(-sx * 0.02, sy + 0.04 + bh * 0.5, bi * 0.115);
          caseGrp.add(bm);
        }
      }
      towerGrp.add(caseGrp);
    }
  }

  // Nội thất PHÒNG LƯU TRỮ BÍ MẬT: Bàn làm việc chạm khắc, nhiều nến sáp chảy, lọ mực & lông ngỗng, cuộn giấy cổ, Sổ Khởi Nguyên mở trang
  const deskGrp = new THREE.Group();
  deskGrp.position.set(-1.8, 0, -5.8);
  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.14, 1.35)), doorWoodMat);
  deskTop.position.y = 1.02;
  const deskApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.26, 1.12)), darkWoodMat);
  deskApron.position.y = 0.84;
  deskGrp.add(deskTop, deskApron);
  for (const lx of [-1.1, 1.1]) {
    for (const lz of [-0.5, 0.5]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.96, 0.16)), darkWoodMat);
      leg.position.set(lx, 0.48, lz);
      deskGrp.add(leg);
    }
  }
  // Ngăn kéo & núm đồng
  for (const kx of [-0.6, 0.6]) {
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 8, 8)), trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.78 })));
    knob.position.set(kx, 0.84, 0.58);
    deskGrp.add(knob);
  }

  // Sổ Khởi Nguyên mở hai trang giấy ngà có chữ rõ nét
  const bookCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.08, 0.78)), trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55 })));
  bookCover.position.set(-0.08, 1.13, 0.04);
  bookCover.rotation.y = 0.22;
  const bookPagesTex = trackTex(createOriginBookPagesTexture(maxAniso));
  const bookPages = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.98, 0.06, 0.7)),
    trackMat(new THREE.MeshStandardMaterial({ map: bookPagesTex, roughness: 0.72, emissive: 0x2b1b0e, emissiveIntensity: 0.28 })),
  );
  bookPages.position.set(-0.08, 1.17, 0.04);
  bookPages.rotation.y = 0.22;
  deskGrp.add(bookCover, bookPages);

  // Lọ mực đen & lông ngỗng trắng
  const inkPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 10)), ironMat);
  inkPot.position.set(0.62, 1.16, 0.12);
  const quill = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.035, 0.42, 6)), trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })));
  quill.position.set(0.68, 1.32, 0.1);
  quill.rotation.z = -0.35;
  quill.rotation.x = 0.18;
  deskGrp.add(inkPot, quill);

  // Cuộn giấy cổ & con dấu sáp đỏ
  const parchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8d5b0, roughness: 0.8 }));
  const scrollOpen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.44)), parchMat);
  scrollOpen.rotation.x = -Math.PI * 0.5;
  scrollOpen.rotation.z = -0.18;
  scrollOpen.position.set(0.84, 1.1, -0.22);
  const scrollRollA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.46, 8)), parchMat);
  scrollRollA.rotation.x = Math.PI * 0.5;
  scrollRollA.rotation.z = -0.18;
  scrollRollA.position.set(0.56, 1.13, -0.27);
  const scrollRollB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 8)), parchMat);
  scrollRollB.rotation.z = Math.PI * 0.5;
  scrollRollB.rotation.y = 0.45;
  scrollRollB.position.set(-0.78, 1.14, -0.35);
  deskGrp.add(scrollOpen, scrollRollA, scrollRollB);

  // Nhiều nến sáp chảy trên bàn làm việc
  const candleWaxMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 }));
  const candleFlameMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd166, toneMapped: false }));
  const candleGlows = [];
  const addWaxCandle = (parent, cx, cy, cz, h = 0.34, r = 0.055, glowScale = 1.4) => {
    const holder = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 1.4, r * 1.6, 0.04, 10)), ironMat);
    holder.position.set(cx, cy + 0.02, cz);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.9, r, h, 10)), candleWaxMat);
    body.position.set(cx, cy + 0.04 + h * 0.5, cz);
    const drip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(r * 0.45, h * 0.45, r * 0.45)), candleWaxMat);
    drip.position.set(cx + r * 0.72, cy + 0.04 + h * 0.62, cz + r * 0.25);
    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r * 0.45, 0.09, 6)), candleFlameMat);
    flame.position.set(cx, cy + 0.08 + h, cz);
    const glow = new THREE.Sprite(
      trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.8 })),
    );
    glow.position.set(cx, cy + 0.14 + h, cz);
    glow.scale.set(glowScale, glowScale, 1);
    parent.add(holder, body, drip, flame, glow);
    candleGlows.push({ sprite: glow, baseScale: glowScale });
    return glow;
  };
  addWaxCandle(deskGrp, -0.92, 1.09, 0.24, 0.38, 0.058, 2.2);
  addWaxCandle(deskGrp, -0.78, 1.09, 0.36, 0.24, 0.048, 1.5);
  addWaxCandle(deskGrp, 1.04, 1.09, 0.28, 0.3, 0.052, 1.7);
  towerGrp.add(deskGrp);

  // Vết nứt đá phát sáng đỏ–trắng ?? trên bức tường sau Phòng Lưu Trữ (kèm mảnh đá nứt gãy xung quanh)
  const riftTex = trackTex(createRiftCrackTexture());
  const riftMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.5, 4.5)),
    trackMat(new THREE.MeshBasicMaterial({ map: riftTex, transparent: true, toneMapped: false, side: THREE.DoubleSide })),
  );
  riftMesh.position.set(0, 3.2, -9.38);
  const riftGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: redGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78 })),
  );
  riftGlow.position.set(0, 3.2, -9.1);
  riftGlow.scale.set(6.5, 6.5, 1);
  for (let si = 0; si < 6; si++) {
    const a = (si / 6) * Math.PI * 2 + 0.3;
    const shard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.85, 0.26)), stoneMat);
    shard.position.set(Math.cos(a) * 1.95, 3.2 + Math.sin(a) * 1.95, -9.34);
    shard.rotation.z = a + 0.4;
    towerGrp.add(shard);
  }
  towerGrp.add(riftMesh, riftGlow);
  root.add(towerGrp);

  // 5. Chi tiết phụ tăng chiều sâu Dark Fantasy (Bảng tin, ghế đá, cột đèn ghi chú, bóng mờ rìa phố)
  const boardGrp = new THREE.Group();
  boardGrp.position.set(C.noticeBoardPos.x, 0, C.noticeBoardPos.z);
  boardGrp.rotation.y = 0.45;
  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.5, 0.18)), darkWoodMat);
    p.position.set(sx, 1.25, 0);
    boardGrp.add(p);
  }
  const boardPanel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 1.35, 0.14)), darkWoodMat);
  boardPanel.position.y = 1.9;
  const boardTexMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.88, 1.1)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Bảng Tin Thị Trấn', 'Đêm thứ 12...')), side: THREE.DoubleSide })),
  );
  boardTexMesh.position.set(0, 1.9, 0.08);
  boardGrp.add(boardPanel, boardTexMesh);
  root.add(boardGrp);

  const benchGrp = new THREE.Group();
  benchGrp.position.set(C.benchNotePos.x, 0, C.benchNotePos.z);
  benchGrp.rotation.y = -0.4;
  const bSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.16, 0.65)), stoneMat);
  bSeat.position.y = 0.56;
  for (const sx of [-0.75, 0.75]) {
    const bl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.52, 0.55)), stoneMat);
    bl.position.set(sx, 0.26, 0);
    benchGrp.add(bl);
  }
  const teaCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.06, 0.14, 8)), trackMat(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })));
  teaCup.position.set(0.35, 0.71, 0);
  benchGrp.add(bSeat, teaCup);
  root.add(benchGrp);

  // Cột đèn lồng phía Bắc trước Tháp Chuông (có mẩu ghi chú người tuần đêm)
  const lampPost = new THREE.Group();
  lampPost.position.set(C.lanternNotePos.x, 0, C.lanternNotePos.z);
  const lpPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 4.4, 8)), ironMat);
  lpPole.position.y = 2.2;
  lampPost.add(lpPole);
  addLantern(lampPost, 0, 4.1, 0, 1.05, true);
  root.add(lampPost);
  lightPositions.push({ x: C.lanternNotePos.x, y: 4.2, z: C.lanternNotePos.z + 0.6, color: 0xffb347, dist: 16 });

  // Thêm đèn lồng đối xứng bên phải trước Tháp Chuông
  const lampPostR = new THREE.Group();
  lampPostR.position.set(-C.lanternNotePos.x, 0, C.lanternNotePos.z);
  const lpPoleR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 4.4, 8)), ironMat);
  lpPoleR.position.y = 2.2;
  lampPostR.add(lpPoleR);
  addLantern(lampPostR, 0, 4.1, 0, 1.05, true);
  root.add(lampPostR);

  // Đèn động giới hạn tối đa 4 nguồn trên đồ họa CAO (0 nguồn phụ trên THẤP)
  if (isHigh) {
    for (let i = 0; i < Math.min(4, lightPositions.length); i++) {
      const lp = lightPositions[i];
      const pl = new THREE.PointLight(lp.color, 18, lp.dist, 1.6);
      pl.position.set(lp.x, lp.y, lp.z);
      root.add(pl);
      dynamicPointLights.push({ light: pl, baseIntensity: 18 });
    }
    const riftPl = new THREE.PointLight(0xff2a48, 12, 11, 1.8);
    riftPl.position.set(0, 3.0, -31.8);
    root.add(riftPl);
  }

  // 3 bóng người mờ lướt thoáng trong sương rìa phố
  const phantoms = [];
  const phantomMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x0c1320, transparent: true, opacity: 0.42, depthWrite: false }));
  const phantomGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.46, 2.0, 8));
  for (let i = 0; i < 3; i++) {
    const pm = new THREE.Mesh(phantomGeo, phantomMat);
    const px = i === 0 ? -11.5 : i === 1 ? 10.5 : -10.8;
    const pz = i === 0 ? -15.5 : i === 1 ? -14.2 : 16.5;
    pm.position.set(px, 1.0, pz);
    root.add(pm);
    phantoms.push({ mesh: pm, baseX: px, baseZ: pz, phase: i * 2.1 });
  }

  // Hạt bụi sáng / đom đóm đêm bay nhẹ
  const moteCount = isHigh ? 130 : 42;
  const motePos = new Float32Array(moteCount * 3);
  const rMote = seededRand(8821);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rMote() - 0.5) * 38;
    motePos[i * 3 + 1] = 0.6 + rMote() * 9.5;
    motePos[i * 3 + 2] = -32 + rMote() * 54;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    trackMat(
      new THREE.PointsMaterial({
        color: 0xffd27d,
        size: isHigh ? 0.24 : 0.2,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  root.add(motes);

  // 6. Cột sáng dẫn đường dịu mắt + biếu tượng ! / ? nổi trên đầu NPC/điểm nhiệm vụ
  const beaconGroup = new THREE.Group();
  const beaconCol = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.58, 12, 16, 1, true)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })),
  );
  beaconCol.position.y = 6.0;
  const beaconRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.85, 1.2, 28)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })),
  );
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.y = 0.08;
  beaconGroup.add(beaconCol, beaconRing);
  root.add(beaconGroup);

  const markerSprite = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: markerBangTex, transparent: true, depthTest: false, depthWrite: false })),
  );
  markerSprite.scale.set(0.95, 0.95, 1);
  markerSprite.renderOrder = 30;
  root.add(markerSprite);

  // ===== 6B. NỘI THẤT RIÊNG BIỆT: Quán Trọ Đèn Lồng (-70,0,0) & Tiệm Rèn Cũ (70,0,0) =====
  // Đặt tách biệt ngoài phố để camera không bao giờ đâm xuyên mái/tường; mọi trần & tường dùng DoubleSide
  const oakFloorSet = createOakWoodTextures(maxAniso, isHigh, {
    base: '#5a3b25', plankA: '#66432b', plankB: '#4f3320', plankC: '#6f4a30', planks: 8, repeatX: 4, repeatY: 4, seed: 4120,
  });
  const oakWallSet = createOakWoodTextures(maxAniso, isHigh, {
    base: '#462d1e', plankA: '#523523', plankB: '#3b2518', plankC: '#5a3a27', planks: 8, repeatX: 3, repeatY: 1, seed: 5221,
  });
  const oakCeilSet = createOakWoodTextures(maxAniso, isHigh, {
    base: '#332015', plankA: '#3b2518', plankB: '#2a1a11', plankC: '#442b1c', planks: 8, repeatX: 3, repeatY: 3, seed: 6314,
  });
  [oakFloorSet, oakWallSet, oakCeilSet].forEach((s) => {
    trackTex(s.map);
    if (s.bumpMap) trackTex(s.bumpMap);
  });

  const warmWoodFloorMat = makeMat(
    { map: oakFloorSet.map, bumpMap: oakFloorSet.bumpMap || undefined, bumpScale: 0.055, roughness: 0.8, side: THREE.DoubleSide },
    { map: oakFloorSet.map, color: 0xdecbb8, side: THREE.DoubleSide },
  );
  const warmWoodWallMat = makeMat(
    { map: oakWallSet.map, bumpMap: oakWallSet.bumpMap || undefined, bumpScale: 0.055, roughness: 0.84, side: THREE.DoubleSide },
    { map: oakWallSet.map, color: 0xd6c2ae, side: THREE.DoubleSide },
  );
  const warmWoodCeilingMat = makeMat(
    { map: oakCeilSet.map, bumpMap: oakCeilSet.bumpMap || undefined, bumpScale: 0.05, roughness: 0.88, side: THREE.DoubleSide },
    { map: oakCeilSet.map, color: 0xc2ae9a, side: THREE.DoubleSide },
  );
  const stoneIntFloorMat = makeMat(
    { map: darkStoneSet.map, bumpMap: darkStoneSet.bumpMap || undefined, bumpScale: 0.06, color: 0x9aa4b3, roughness: 0.9, side: THREE.DoubleSide },
    { map: darkStoneSet.map, color: 0x8692a3, side: THREE.DoubleSide },
  );
  const stoneIntWallMat = makeMat(
    { map: darkStoneSet.map, bumpMap: darkStoneSet.bumpMap || undefined, bumpScale: 0.06, color: 0xc4cedc, roughness: 0.88, side: THREE.DoubleSide },
    { map: darkStoneSet.map, color: 0xaab4c4, side: THREE.DoubleSide },
  );
  const stoneIntCeilingMat = makeMat(
    { map: oakCeilSet.map, bumpMap: oakCeilSet.bumpMap || undefined, bumpScale: 0.05, color: 0x808896, roughness: 0.92, side: THREE.DoubleSide },
    { map: oakCeilSet.map, color: 0x6e7685, side: THREE.DoubleSide },
  );
  const beamDoubleMat = makeMat({ map: oakBeamSet.map, color: 0xbda892, roughness: 0.86, side: THREE.DoubleSide }, { map: oakBeamSet.map, color: 0x9e8874, side: THREE.DoubleSide });
  const brassMat = makeMat({ color: 0xd4a34a, roughness: 0.34, metalness: 0.8 }, { color: 0xd4a34a });

  // Nội thất Quán Trọ Đèn Lồng
  const innGrp = new THREE.Group();
  innGrp.position.set(C.innInterior.cx, 0, C.innInterior.cz);
  const innFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.4, 10.4)), warmWoodFloorMat);
  innFloor.rotation.x = -Math.PI * 0.5;
  const innCeiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 0.36, 10.4)), warmWoodCeilingMat);
  innCeiling.position.set(0, 4.78, 0);
  innGrp.add(innCeiling);
  for (const rz of [-3.2, -1.0, 1.2, 3.4]) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.24, 0.32)), beamDoubleMat);
    beam.position.set(0, 4.5, rz);
    innGrp.add(beam);
  }
  const innBackW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 4.8, 0.4)), warmWoodWallMat);
  innBackW.position.set(0, 2.4, -5.0);
  const innLeftW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 4.8, 10.4)), warmWoodWallMat);
  innLeftW.position.set(-6.0, 2.4, 0);
  const innRightW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 4.8, 10.4)), warmWoodWallMat);
  innRightW.position.set(6.0, 2.4, 0);
  const innFrontW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 4.8, 0.4)), warmWoodWallMat);
  innFrontW.position.set(0, 2.4, 5.0);

  // Quầy bar gỗ có mặt bàn vát cạnh, thanh đồng gác chân & cốc gỗ
  const barBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.3, 0.96, 0.86)), darkWoodMat);
  barBase.position.set(0, 0.48, -1.65);
  const barTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.65, 0.14, 1.12)), doorWoodMat);
  barTop.position.set(0, 1.02, -1.65);
  const barFootRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 6.2, 8)), brassMat);
  barFootRail.rotation.z = Math.PI * 0.5;
  barFootRail.position.set(0, 0.18, -1.06);
  for (const mx of [-2.1, -0.6, 1.6]) {
    const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.18, 10)), doorWoodMat);
    mug.position.set(mx, 1.18, -1.45);
    const handle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.11, 0.06)), doorWoodMat);
    handle.position.set(mx + 0.095, 1.18, -1.45);
    innGrp.add(mug, handle);
  }
  addOakBarrel(innGrp, -4.1, 0, -3.5, 1.15);
  innGrp.add(barBase, barTop, barFootRail);

  // Kệ tường 2 tầng đựng nhiều chai thủy tinh màu (có cổ chai) & cốc gỗ
  const shelfFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.8, 2.1, 0.36)), darkWoodMat);
  shelfFrame.position.set(0, 2.25, -4.62);
  innGrp.add(shelfFrame);
  const bottleColors = [0xf59e0b, 0x10b981, 0x38bdf8, 0xb91c1c, 0xa855f7];
  for (const sy of [1.65, 2.45]) {
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.09, 0.48)), doorWoodMat);
    ledge.position.set(0, sy, -4.46);
    innGrp.add(ledge);
    for (let bi = -3; bi <= 3; bi++) {
      if (bi === 0 && sy > 2) continue;
      const bMat = trackMat(new THREE.MeshStandardMaterial({
        color: bottleColors[Math.abs(bi + Math.round(sy)) % bottleColors.length],
        roughness: 0.25,
        metalness: 0.1,
        transparent: true,
        opacity: 0.88,
      }));
      const bBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10)), bMat);
      bBody.position.set(bi * 0.72, sy + 0.18, -4.42);
      const bNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.06, 0.14, 8)), bMat);
      bNeck.position.set(bi * 0.72, sy + 0.37, -4.42);
      innGrp.add(bBody, bNeck);
    }
  }

  // Tranh & bản đồ treo tường
  const mapArtTex = trackTex(createWallArtTexture('map'));
  const nightArtTex = trackTex(createWallArtTexture('night'));
  const mountWallArt = (ax, ay, az, rotY, tex) => {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 1.32, 0.08)), darkWoodMat);
    frame.position.set(ax, ay, az);
    frame.rotation.y = rotY;
    const art = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.5, 1.1)), trackMat(new THREE.MeshBasicMaterial({ map: tex })));
    art.position.set(ax + Math.sin(rotY) * 0.05, ay, az + Math.cos(rotY) * 0.05);
    art.rotation.y = rotY;
    innGrp.add(frame, art);
  };
  mountWallArt(-5.76, 2.55, -0.5, Math.PI * 0.5, mapArtTex);
  mountWallArt(5.76, 2.55, -0.5, -Math.PI * 0.5, nightArtTex);

  // 2 bộ bàn gỗ + ghế đẩu + cốc gỗ + nến sáp chảy
  for (const tx of [-3.7, 3.7]) {
    const tblTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.1, 1.04)), doorWoodMat);
    tblTop.position.set(tx, 0.72, 1.05);
    innGrp.add(tblTop);
    for (const lx of [-0.6, 0.6]) {
      for (const lz of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.68, 0.11)), darkWoodMat);
        leg.position.set(tx + lx, 0.34, 1.05 + lz);
        innGrp.add(leg);
      }
    }
    for (const sz of [2.05, 0.08]) {
      const seat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12)), doorWoodMat);
      seat.position.set(tx, 0.48, sz);
      const sBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.22, 0.44, 8)), darkWoodMat);
      sBase.position.set(tx, 0.22, sz);
      innGrp.add(seat, sBase);
    }
    const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.16, 10)), doorWoodMat);
    mug.position.set(tx - 0.32, 0.85, 1.2);
    innGrp.add(mug);
    addWaxCandle(innGrp, tx + 0.18, 0.77, 1.0, 0.22, 0.045, 1.5);
  }

  // Đèn lồng sắt treo trần bằng xích sắt
  for (const lx of [-2.8, 0, 2.8]) {
    const chain = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), ironMat);
    chain.position.set(lx, 4.3, -1.0);
    innGrp.add(chain);
    addLantern(innGrp, lx, 3.85, -1.62, 0.95, true);
  }
  const innExitDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.6, 0.18)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.52 })));
  innExitDoor.position.set(0, 1.3, 4.72);
  const innExitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.65)), trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Ra ngoài')), side: THREE.DoubleSide })));
  innExitSign.position.set(0, 3.05, 4.68);
  innExitSign.rotation.y = Math.PI;
  innGrp.add(innFloor, innBackW, innLeftW, innRightW, innFrontW, innExitDoor, innExitSign);
  if (isHigh) {
    const innPl = new THREE.PointLight(0xffb454, 18, 16, 1.4);
    innPl.position.set(0, 3.5, -0.5);
    innGrp.add(innPl);
  }
  root.add(innGrp);

  // Nội thất Tiệm Rèn Cũ
  const forgeGrp = new THREE.Group();
  forgeGrp.position.set(C.forgeInterior.cx, 0, C.forgeInterior.cz);
  const fFloor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(12.4, 10.4)), stoneIntFloorMat);
  fFloor.rotation.x = -Math.PI * 0.5;
  const fCeiling = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 0.36, 10.4)), stoneIntCeilingMat);
  fCeiling.position.set(0, 4.78, 0);
  forgeGrp.add(fCeiling);
  for (const rz of [-3.2, -1.0, 1.2, 3.4]) {
    const fBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.0, 0.24, 0.32)), beamDoubleMat);
    fBeam.position.set(0, 4.5, rz);
    forgeGrp.add(fBeam);
  }
  const fBackW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 4.8, 0.4)), stoneIntWallMat);
  fBackW.position.set(0, 2.4, -5.0);
  const fLeftW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 4.8, 10.4)), stoneIntWallMat);
  fLeftW.position.set(-6.0, 2.4, 0);
  const fRightW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 4.8, 10.4)), stoneIntWallMat);
  fRightW.position.set(6.0, 2.4, 0);
  const fFrontW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.4, 4.8, 0.4)), stoneIntWallMat);
  fFrontW.position.set(0, 2.4, 5.0);

  // Lò rèn gạch đá có lớp than hồng & hạt tàn lửa bay lên
  const furnace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 2.2, 1.9)), stoneMat);
  furnace.position.set(2.8, 1.1, -3.5);
  const hearthRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 0.22, 2.05)), towerStoneMat);
  hearthRim.position.set(2.8, 2.25, -3.5);
  const chimneyHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.15, 2.4, 1.4)), stoneIntWallMat);
  chimneyHood.position.set(2.8, 3.55, -3.5);
  forgeGrp.add(hearthRim, chimneyHood);
  const fEmber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 0.52, 0.45)), trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b2b, toneMapped: false })));
  fEmber.position.set(2.8, 1.0, -2.55);
  for (let gi = -2; gi <= 2; gi++) {
    const grateBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.08)), ironMat);
    grateBar.position.set(2.8 + gi * 0.34, 1.08, -2.35);
    forgeGrp.add(grateBar);
  }
  const fGlow = new THREE.Sprite(trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, color: 0xff702b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 })));
  fGlow.position.set(2.8, 1.35, -2.2);
  fGlow.scale.set(4.0, 3.6, 1);
  candleGlows.push({ sprite: fGlow, baseScale: 4.0 });

  // Hạt tàn lửa bay nhẹ từ lò rèn
  const sparkCount = isHigh ? 28 : 12;
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkBase = [];
  for (let si = 0; si < sparkCount; si++) {
    const sx = 2.15 + Math.random() * 1.3;
    const sy = 1.0 + Math.random() * 1.8;
    const sz = -2.65 + Math.random() * 0.45;
    sparkPos[si * 3] = sx;
    sparkPos[si * 3 + 1] = sy;
    sparkPos[si * 3 + 2] = sz;
    sparkBase.push({ sx, sy, sz, speed: 0.55 + Math.random() * 0.65, phase: Math.random() * 6.28 });
  }
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const forgeSparkPoints = new THREE.Points(
    sparkGeo,
    trackMat(new THREE.PointsMaterial({ color: 0xff9f38, size: 0.14, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })),
  );
  forgeGrp.add(forgeSparkPoints);

  // Đe sắt tạo dáng rõ (mũi nhọn + bệ gỗ đai sắt) tại vị trí khớp C.anvilPos (-1.3, 0, -2.4)
  const intAnvilBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.52, 0.58, 0.56, 12)), doorWoodMat);
  intAnvilBase.position.set(-1.3, 0.28, -2.4);
  const stumpBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12)), ironMat);
  stumpBand.position.set(-1.3, 0.46, -2.4);
  const anvilFoot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.14, 0.48)), ironMat);
  anvilFoot.position.set(-1.3, 0.63, -2.4);
  const anvilWaist = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.34)), ironMat);
  anvilWaist.position.set(-1.3, 0.76, -2.4);
  const anvilFace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.18, 0.44)), ironMat);
  anvilFace.position.set(-1.3, 0.9, -2.4);
  const anvilHorn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.54, 8)), ironMat);
  anvilHorn.rotation.z = -Math.PI * 0.5;
  anvilHorn.position.set(-0.65, 0.9, -2.4);
  forgeGrp.add(intAnvilBase, stumpBand, anvilFoot, anvilWaist, anvilFace, anvilHorn);

  // Thùng nước gỗ tôi kiếm cạnh đe
  addOakBarrel(forgeGrp, -2.45, 0, -3.45, 0.96);
  const quenchWater = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 12)), trackMat(new THREE.MeshBasicMaterial({ color: 0x0f2744 })));
  quenchWater.rotation.x = -Math.PI * 0.5;
  quenchWater.position.set(-2.45, 0.88, -3.45);
  forgeGrp.add(quenchWater);

  // Giá treo kiếm, kìm & búa trên tường sau
  const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 0.22, 0.2)), darkWoodMat);
  rack.position.set(-0.4, 2.5, -4.65);
  for (let ri = -1; ri <= 1; ri++) {
    const swBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.45, 0.05)), ironMat);
    swBlade.position.set(-0.9 + ri * 0.78, 2.25, -4.54);
    const swGuard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.09)), brassMat);
    swGuard.position.set(-0.9 + ri * 0.78, 2.84, -4.54);
    const swHilt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6)), doorWoodMat);
    swHilt.position.set(-0.9 + ri * 0.78, 3.02, -4.54);
    forgeGrp.add(swBlade, swGuard, swHilt);
  }
  const tongsA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.95, 0.05)), ironMat);
  tongsA.position.set(1.05, 2.35, -4.54);
  tongsA.rotation.z = 0.14;
  const tongsB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.95, 0.05)), ironMat);
  tongsB.position.set(1.12, 2.35, -4.54);
  tongsB.rotation.z = -0.14;
  forgeGrp.add(tongsA, tongsB);

  // Bia đá khắc 3 câu gợi ý & bảng 3 Ấn Ký (Trăng → Kiếm → Ngai) rõ nét tại C.stelePos (-3.2, 0, -1.6)
  const stelePlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.28, 0.76)), stoneMat);
  stelePlinth.position.set(-3.2, 0.14, -1.6);
  const intSteleBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 2.35, 0.48)), towerStoneMat);
  intSteleBody.position.set(-3.2, 1.38, -1.6);
  const steleCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.22, 0.56)), stoneMat);
  steleCap.position.set(-3.2, 2.62, -1.6);
  const steleTex = trackTex(createSteleInscriptionTexture(maxAniso));
  const intSteleSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.32, 1.65)),
    trackMat(new THREE.MeshBasicMaterial({ map: steleTex, side: THREE.DoubleSide })),
  );
  intSteleSign.position.set(-3.2, 1.48, -1.34);
  forgeGrp.add(stelePlinth, steleCap);

  // Cửa ra phát sáng nhẹ
  const forgeExitDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.6, 0.18)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.52 })));
  forgeExitDoor.position.set(0, 1.3, 4.72);
  const forgeExitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.65)), trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Ra ngoài')), side: THREE.DoubleSide })));
  forgeExitSign.position.set(0, 3.05, 4.68);
  forgeExitSign.rotation.y = Math.PI;
  forgeGrp.add(fFloor, fBackW, fLeftW, fRightW, fFrontW, furnace, fEmber, fGlow, rack, intSteleBody, intSteleSign, forgeExitDoor, forgeExitSign);
  if (isHigh) {
    const fPl = new THREE.PointLight(0xff8433, 20, 16, 1.4);
    fPl.position.set(2.0, 2.4, -1.6);
    forgeGrp.add(fPl);
  }
  root.add(forgeGrp);

  // 7. Dựng 5 NPC rõ mặt mũi & trang phục chi tiết + Bóng Ký Ức
  const innNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'innkeeper', sleeveColor: 0xe5dbc7, cloakColor: 0x3b281e, pantsColor: 0x262220, skinColor: 0xe6be9e,
    glowTex: amberGlowTex, propType: 'inn_lantern_towel',
  });
  innNpc.group.position.set(C.innNpcPos.x, 0, C.innNpcPos.z);
  innNpc.group.rotation.y = 0;
  root.add(innNpc.group);

  const smithNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'blacksmith', sleeveColor: 0x2b2d36, cloakColor: 0x1e1818, pantsColor: 0x1f242e, skinColor: 0xd9ad8b,
    propType: 'blacksmith_hammer',
  });
  smithNpc.group.position.set(C.smithNpcPos.x, 0, C.smithNpcPos.z);
  smithNpc.group.rotation.y = -0.3;
  root.add(smithNpc.group);

  const keeperNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'keeper', sleeveColor: 0x22334a, cloakColor: 0x172438, pantsColor: 0x111928, skinColor: 0xc8d6e5,
    glowTex: moonGlowTex, propType: 'keeper_staff',
  });
  keeperNpc.group.position.set(C.wellX + 3.4, 0, C.wellZ + 2.2);
  root.add(keeperNpc.group);

  const memoryNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'memory', sleeveColor: 0x94a3b8, cloakColor: 0x334155, pantsColor: 0x475569, skinColor: 0xe2e8f0,
    translucent: true,
  });
  memoryNpc.group.position.set(C.memoryPos.x, 0.2, C.memoryPos.z);
  memoryNpc.group.rotation.y = -0.5;
  root.add(memoryNpc.group);

  // Người Dân Cảnh Báo đứng chặn đầu ngõ tối sau Tiệm Rèn Cũ (KHÔNG icon !/?)
  const warnerNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'warner', sleeveColor: 0x52483c, cloakColor: 0x3c342b, pantsColor: 0x292522, skinColor: 0xd8b89a,
    glowTex: amberGlowTex, propType: 'small_lantern',
  });
  warnerNpc.group.position.set(C.warnerPos.x, 0, C.warnerPos.z);
  warnerNpc.group.rotation.y = -Math.PI * 0.5;
  root.add(warnerNpc.group);

  // Kẻ Ngồi Cuối Ngõ (ngồi ngay khoảng sân tối mở sau lưng Tiệm Rèn Cũ trong Vòng 2)
  const strangerNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'stranger', sleeveColor: 0x262932, cloakColor: 0x151820, pantsColor: 0x12151c, skinColor: 0xd4dce6,
  });
  strangerNpc.group.position.set(C.strangerPos.x, -0.45, C.strangerPos.z);
  strangerNpc.group.rotation.y = 0;
  strangerNpc.leftLegPivot.rotation.x = -1.25;
  strangerNpc.rightLegPivot.rotation.x = -1.25;
  strangerNpc.torsoPivot.rotation.x = 0.34;
  root.add(strangerNpc.group);

  // Tin Bảo Long (NPC phụ hài hước ở góc phố Vòng 2, thấp hơn player một chút, nhãn tên gọn khi lại gần)
  const tinNpc = buildDetailedTownNpc({
    trackGeo, trackMat, trackTex,
    preset: 'tinbaolong', sleeveColor: 0xe6dcc6, cloakColor: 0x1d3b4d, pantsColor: 0x232a36, skinColor: 0xf4cab0,
    glowTex: amberGlowTex, propType: 'tin_scroll_lantern',
  });
  tinNpc.group.scale.setScalar(0.9);
  tinNpc.group.position.set(C.tinBaoLongPos.x, 0, C.tinBaoLongPos.z);
  tinNpc.group.rotation.y = 1.15;
  root.add(tinNpc.group);

  const tinLabelCanvas = document.createElement('canvas');
  tinLabelCanvas.width = 256;
  tinLabelCanvas.height = 64;
  const tinLctx = tinLabelCanvas.getContext('2d');
  tinLctx.fillStyle = 'rgba(10, 18, 32, 0.84)';
  tinLctx.beginPath();
  tinLctx.roundRect(14, 10, 228, 44, 14);
  tinLctx.fill();
  tinLctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
  tinLctx.lineWidth = 3;
  tinLctx.stroke();
  tinLctx.fillStyle = '#f8fafc';
  tinLctx.font = 'bold 26px system-ui, sans-serif';
  tinLctx.textAlign = 'center';
  tinLctx.textBaseline = 'middle';
  tinLctx.fillText('Tin Bảo Long', 128, 33);
  const tinLabelTex = trackTex(new THREE.CanvasTexture(tinLabelCanvas));
  tinLabelTex.colorSpace = THREE.SRGBColorSpace;
  const tinLabelMat = trackMat(new THREE.SpriteMaterial({ map: tinLabelTex, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  const tinLabelSprite = new THREE.Sprite(tinLabelMat);
  tinLabelSprite.position.set(C.tinBaoLongPos.x, 2.55, C.tinBaoLongPos.z);
  tinLabelSprite.scale.set(2.15, 0.54, 1);
  tinLabelSprite.renderOrder = 25;
  root.add(tinLabelSprite);

  scene.add(root);

  // State hoạt ảnh & vùng hiện tại
  let activeZone = 'outdoor'; // 'outdoor' | 'inn' | 'forge'
  let warnerAllowed = false;
  let warnerX = C.warnerPos.x;
  let warnerZ = C.warnerPos.z;
  let strangerEndingProgress = 0; // 0 = sitting normal, >0 = standing up & walking out
  let keeperAngle = 0.6;
  let keeperCurrentX = C.wellX + Math.cos(keeperAngle) * 3.85;
  let keeperCurrentZ = C.wellZ + Math.sin(keeperAngle) * 3.85;
  let forgeAnimTimer = 0;
  let talkingNpcId = null;
  let unsealTimer = 0;
  let towerOpened = false;
  let lastHammerCycle = 0;
  let lastAnvilSparkFn = null;

  function setZone(zone) {
    activeZone = zone === 'inn' || zone === 'forge' ? zone : 'outdoor';
  }
  function getZone() {
    return activeZone;
  }
  function setWarnerAllowed(allowed) {
    warnerAllowed = Boolean(allowed);
    warnerX = warnerAllowed ? C.warnerSteppedAsidePos.x : C.warnerPos.x;
    warnerZ = warnerAllowed ? C.warnerSteppedAsidePos.z : C.warnerPos.z;
    warnerNpc.group.position.set(warnerX, 0, warnerZ);
  }
  function isWarnerAllowed() {
    return warnerAllowed;
  }
  function setAllLanternsFactor(factor) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    for (let i = 0; i < lanternBulbMats.length; i++) {
      lanternBulbMats[i].color.setRGB(1.0 * f + 0.08 * (1 - f), 0.81 * f + 0.08 * (1 - f), 0.43 * f + 0.1 * (1 - f));
    }
    for (let i = 0; i < lanternSprites.length; i++) {
      lanternSprites[i].mat.opacity = lanternSprites[i].baseOpacity * f;
    }
    for (let i = 0; i < dynamicPointLights.length; i++) {
      dynamicPointLights[i].light.intensity = dynamicPointLights[i].baseIntensity * f;
    }
  }
  function setClockMode(mode) {
    clockMesh.material.map = mode === '2359' ? clockTex2359 : clockTex00;
    clockMesh.material.needsUpdate = true;
  }
  function setStrangerEndingState(progress01) {
    strangerEndingProgress = THREE.MathUtils.clamp(progress01, 0, 1);
  }
  function getStrangerWorldPos() {
    return { x: strangerNpc.group.position.x, y: strangerNpc.group.position.y, z: strangerNpc.group.position.z };
  }

  function setTowerOpened(opened, instant = false) {
    towerOpened = Boolean(opened);
    if (towerOpened) {
      if (instant) {
        fogSealGroup.visible = false;
        unsealTimer = 0;
      } else {
        unsealTimer = 1.6;
      }
    } else {
      fogSealGroup.visible = true;
      fogSealMesh.material.opacity = 0.72;
      sealGlyph.material.opacity = 0.75;
    }
  }

  function triggerForgeAnim() {
    forgeAnimTimer = 2.4;
  }

  function setTalkingNpc(id) {
    talkingNpcId = id || null;
  }

  // CHỈ dẫn 6 bước chính (tuyệt đối KHÔNG đề cập ngõ tối / Người Dân Cảnh Báo / Kẻ Ngồi Cuối Ngõ!)
  function getObjectiveTarget(step) {
    const needInn = step === 1 || step === 4;
    const needForge = step === 3 || step === 5;
    const needWell = step === 2 || step === 6;

    if (activeZone === 'inn') {
      if (needInn) {
        return {
          x: C.innNpcPos.x,
          y: 2.75,
          z: C.innNpcPos.z,
          isTurnIn: step === 4,
          label: step === 1 ? 'Bước 1/6: Trò chuyện với Lão Chủ Quán' : 'Bước 4/6: Đưa Lá Thư Của Igris cho Lão Chủ Quán',
        };
      }
      return {
        x: C.innInterior.exitPos.x,
        y: 2.4,
        z: C.innInterior.exitPos.z,
        isTurnIn: false,
        label: 'Bước ra ngoài cửa Quán Trọ để tiếp tục hành trình',
      };
    }

    if (activeZone === 'forge') {
      if (needForge) {
        return {
          x: C.smithNpcPos.x,
          y: 2.75,
          z: C.smithNpcPos.z,
          isTurnIn: true,
          label: step === 3 ? 'Bước 3/6: Giải 3 Ấn Ký (Trăng → Kiếm → Ngai) với Thợ Rèn Câm' : 'Bước 5/6 (1/2): Nhờ Thợ Rèn Câm hàn Chìa Khóa Tháp Chuông',
        };
      }
      return {
        x: C.forgeInterior.exitPos.x,
        y: 2.4,
        z: C.forgeInterior.exitPos.z,
        isTurnIn: false,
        label: 'Bước ra ngoài cửa Tiệm Rèn để tiếp tục hành trình',
      };
    }

    if (needInn) {
      return {
        x: C.innDoorPos.x,
        y: 2.75,
        z: C.innDoorPos.z,
        isTurnIn: step === 4,
        label: step === 1 ? 'Bước 1/6: Vào Quán Trọ Đèn Lồng gặp Lão Chủ Quán' : 'Bước 4/6: Quay vào Quán Trọ Đèn Lồng gặp Lão Chủ Quán',
      };
    }
    if (needWell) {
      return {
        x: keeperCurrentX,
        y: 2.85,
        z: keeperCurrentZ,
        isTurnIn: step === 6,
        label: step === 2 ? 'Bước 2/6: Ra Giếng Đá Cổ hỏi Kẻ Giữ Sương' : 'Bước 5/6 (2/2): Mang Chìa Khóa ra Giếng Đá Cổ gặp Kẻ Giữ Sương',
      };
    }
    if (needForge) {
      return {
        x: C.forgeDoorPos.x,
        y: 2.75,
        z: C.forgeDoorPos.z,
        isTurnIn: true,
        label: step === 3 ? 'Bước 3/6: Vào Tiệm Rèn Cũ gặp Thợ Rèn Câm' : 'Bước 5/6 (1/2): Quay vào Tiệm Rèn Cũ hàn Chìa Khóa',
      };
    }
    return { x: C.bookPos.x, y: 2.3, z: C.bookPos.z, isTurnIn: false, label: 'Bước 6/6: Bước vào Tháp Chuông đọc Sổ Khởi Nguyên & khám phá vết nứt ??' };
  }

  const solidBoxColliders = [
    ...houseColliders,
    { x: 0, z: 22.8, rx: 8.1, rz: 1.65, rotY: 0 }, // Cổng Làng
  ];

  function pushOutObb(px, pz, col, pad = 0.52) {
    const dx = px - col.x;
    const dz = pz - col.z;
    const c = Math.cos(-col.rotY);
    const s = Math.sin(-col.rotY);
    const lx = dx * c - dz * s;
    const lz = dx * s + dz * c;
    const hx = col.rx + pad;
    const hz = col.rz + pad;
    if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
      const penX = hx - Math.abs(lx);
      const penZ = hz - Math.abs(lz);
      let nlx = lx;
      let nlz = lz;
      if (penX < penZ) {
        nlx = lx >= 0 ? hx : -hx;
      } else {
        nlz = lz >= 0 ? hz : -hz;
      }
      const c2 = Math.cos(col.rotY);
      const s2 = Math.sin(col.rotY);
      return { x: col.x + (nlx * c2 - nlz * s2), z: col.z + (nlx * s2 + nlz * c2) };
    }
    return { x: px, z: pz };
  }

  function clampBounds(x, z) {
    if (activeZone === 'inn') {
      return {
        x: THREE.MathUtils.clamp(x, C.innInterior.cx - C.innInterior.halfW, C.innInterior.cx + C.innInterior.halfW),
        z: THREE.MathUtils.clamp(z, -0.75, C.innInterior.halfD),
      };
    }
    if (activeZone === 'forge') {
      return {
        x: THREE.MathUtils.clamp(x, C.forgeInterior.cx - C.forgeInterior.halfW, C.forgeInterior.cx + C.forgeInterior.halfW),
        z: THREE.MathUtils.clamp(z, -1.65, C.forgeInterior.halfD),
      };
    }

    let cx = x;
    let cz = z;

    // Cho phép bước xuyên cổng Tháp Chuông vào Phòng Lưu Trữ Bí Mật sau khi sương mù tan
    const inTowerCorridor = Math.abs(cx) < C.towerArchHalfW && cz >= -34.2 && cz <= C.towerDoorZ + 0.5;
    if (towerOpened && inTowerCorridor) {
      const innerHalfW = cz <= -22.8 ? 2.75 : C.archiveMaxX;
      cx = THREE.MathUtils.clamp(cx, -innerHalfW, innerHalfW);
      cz = THREE.MathUtils.clamp(cz, C.archiveMinZ, C.plazaMaxZ);
      return { x: cx, z: cz };
    }

    // Biên đi bộ tự do bao trọn cả Vòng 1 & Vòng 2 (KHÔNG giật/tele ngược!)
    cx = THREE.MathUtils.clamp(cx, C.plazaMinX, C.plazaMaxX);
    cz = THREE.MathUtils.clamp(cz, C.plazaMinZ, C.plazaMaxZ);

    // Đẩy nhẹ khỏi thân Tháp Chuông (chừa cửa vòm khi đã mở phong ấn)
    if (!inTowerCorridor) {
      const resT = pushOutObb(cx, cz, { x: 0, z: -27.8, rx: 8.1, rz: 6.9, rotY: 0 }, 0.45);
      cx = resT.x;
      cz = resT.z;
    }

    // Đẩy nhẹ khỏi tường từng căn nhà Vòng 1 & Vòng 2 và Cổng Làng
    for (let i = 0; i < solidBoxColliders.length; i++) {
      const res = pushOutObb(cx, cz, solidBoxColliders[i], 0.45);
      cx = res.x;
      cz = res.z;
    }

    // Va chạm Giếng Đá Cổ
    const wdx = cx - C.wellX;
    const wdz = cz - C.wellZ;
    const wd = Math.hypot(wdx, wdz);
    if (wd < C.wellRadius && wd > 1e-4) {
      cx = C.wellX + (wdx / wd) * C.wellRadius;
      cz = C.wellZ + (wdz / wd) * C.wellRadius;
    }

    return { x: cx, z: cz };
  }

  function getWarnerTrigger(px, pz) {
    if (activeZone !== 'outdoor' || warnerAllowed) return false;
    return Math.hypot(px - warnerX, pz - warnerZ) <= 2.35;
  }

  function getNearestInteractable(px, pz, step) {
    let candidates = [];
    if (activeZone === 'inn') {
      candidates = [
        { id: 'innkeeper', x: C.innNpcPos.x, z: C.innNpcPos.z + 1.8, r: 4.0, label: 'Trò chuyện · Lão Chủ Quán' },
        { id: 'exit_inn', x: C.innInterior.exitPos.x, z: C.innInterior.exitPos.z, r: 2.8, label: 'Ra ngoài' },
      ];
    } else if (activeZone === 'forge') {
      candidates = [
        { id: 'blacksmith', x: C.smithNpcPos.x, z: C.smithNpcPos.z + 1.2, r: 4.0, label: 'Tương tác · Thợ Rèn Câm' },
        { id: 'stele', x: C.stelePos.x, z: C.stelePos.z + 0.8, r: 2.9, label: 'Đọc · Bia Đá 3 Ấn Ký' },
        { id: 'exit_forge', x: C.forgeInterior.exitPos.x, z: C.forgeInterior.exitPos.z, r: 2.8, label: 'Ra ngoài' },
      ];
    } else {
      candidates = [
        { id: 'enter_inn', x: C.innDoorPos.x, z: C.innDoorPos.z, r: 3.6, label: 'Vào quán trọ' },
        { id: 'enter_forge', x: C.forgeDoorPos.x, z: C.forgeDoorPos.z, r: 3.6, label: 'Vào tiệm rèn' },
        { id: 'keeper', x: keeperCurrentX, z: keeperCurrentZ, r: 4.4, label: 'Trò chuyện · Kẻ Giữ Sương' },
        { id: 'tin_bao_long', x: C.tinBaoLongPos.x, z: C.tinBaoLongPos.z, r: 3.8, label: 'Trò chuyện · Tin Bảo Long' },
        { id: 'village_gate', x: C.villageGatePos.x, z: C.villageGatePos.z, r: 4.2, label: 'Kiểm tra · Cổng Làng' },
        { id: 'notice_board', x: C.noticeBoardPos.x, z: C.noticeBoardPos.z, r: 3.0, label: 'Đọc · Bảng Tin Thị Trấn' },
        { id: 'bench_note', x: C.benchNotePos.x, z: C.benchNotePos.z, r: 2.9, label: 'Đọc · Mẩu Giấy Bên Chén Trà' },
        { id: 'lantern_note', x: C.lanternNotePos.x, z: C.lanternNotePos.z, r: 3.1, label: 'Đọc · Lời Nhắn Người Tuần Đêm' },
        { id: 'alley_stranger', x: C.strangerPos.x, z: C.strangerPos.z, r: 3.8, label: 'Nói chuyện · Kẻ Ngồi Cuối Ngõ' },
      ];
      if (!warnerAllowed) {
        candidates.push({ id: 'warner', x: warnerX, z: warnerZ, r: 3.3, label: 'Nói chuyện · Người Dân' });
      }
      if (!towerOpened) {
        candidates.push({ id: 'tower_seal', x: 0, z: C.towerDoorZ, r: 4.2, label: 'Kiểm tra · Cửa Tháp Chuông' });
      } else {
        candidates.push(
          { id: 'origin_book', x: C.bookPos.x, z: C.bookPos.z, r: 3.5, label: 'Đọc · Sổ Khởi Nguyên' },
          { id: 'rift_crack', x: C.riftPos.x, z: C.riftPos.z + 2.0, r: 4.0, label: 'Chạm · Vết Nứt Đỏ–Trắng ??' },
          { id: 'memory_shade', x: C.memoryPos.x, z: C.memoryPos.z, r: 3.4, label: 'Nghe · Bóng Ký Ức' },
        );
      }
    }

    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const cand = candidates[i];
      const d = Math.hypot(px - cand.x, pz - cand.z);
      if (d <= cand.r) {
        let priority = d;
        if (
          ((step === 1 || step === 4) && (cand.id === 'innkeeper' || cand.id === 'enter_inn')) ||
          ((step === 2 || step === 6) && cand.id === 'keeper') ||
          ((step === 3 || step === 5) && (cand.id === 'blacksmith' || cand.id === 'enter_forge'))
        ) {
          priority -= 1.2;
        }
        if (priority < bestScore) {
          bestScore = priority;
          best = cand;
        }
      }
    }
    return best;
  }

  function update(dt, elapsed, player, step, camPos = null, particles = null) {
    skyUniforms.uTime.value = elapsed;
    if (camPos) skyDome.position.copy(camPos);

    // 1. Lão Chủ Quán (trong nội thất Quán Trọ)
    innNpc.torsoPivot.position.y = 0.82 + Math.sin(elapsed * 2.1) * 0.02;
    innNpc.rightArmPivot.rotation.x = -0.35 + Math.sin(elapsed * 1.9) * 0.08;
    if (talkingNpcId === 'innkeeper') {
      innNpc.leftArmPivot.rotation.x = -0.65 + Math.sin(elapsed * 6.0) * 0.25;
      innNpc.headPivot.rotation.x = Math.sin(elapsed * 4.5) * 0.06;
    } else {
      innNpc.leftArmPivot.rotation.x = Math.sin(elapsed * 1.4) * 0.06;
      innNpc.headPivot.rotation.x = 0;
    }
    if (player && activeZone === 'inn') {
      const targetYaw = Math.atan2(player.x - C.innNpcPos.x, player.z - C.innNpcPos.z);
      innNpc.group.rotation.y += (((targetYaw - innNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4);
    }

    // 2. Thợ Rèn Câm (trong nội thất Tiệm Rèn)
    if (forgeAnimTimer > 0) {
      forgeAnimTimer = Math.max(0, forgeAnimTimer - dt);
      const swing = Math.sin(elapsed * 14);
      smithNpc.rightArmPivot.rotation.x = -1.25 + swing * 0.95;
      smithNpc.torsoPivot.rotation.x = 0.14 + Math.max(0, swing) * 0.12;
      if (swing > 0.92 && elapsed - lastHammerCycle > 0.35) {
        lastHammerCycle = elapsed;
        particles?.spawnSparks?.(C.anvilPos.x, 1.0, C.anvilPos.z, 8, 0xffaa33);
        lastAnvilSparkFn?.();
      }
    } else if (activeZone === 'forge' && talkingNpcId === 'blacksmith') {
      const targetYaw = player ? Math.atan2(player.x - C.smithNpcPos.x, player.z - C.smithNpcPos.z) : 0;
      smithNpc.group.rotation.y += (((targetYaw - smithNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4.5);
      smithNpc.rightArmPivot.rotation.x = -0.35;
      smithNpc.torsoPivot.rotation.x = 0.02;
      smithNpc.headPivot.rotation.x = Math.sin(elapsed * 5.2) * 0.12;
    } else {
      smithNpc.group.rotation.y += (((-0.45 - smithNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 3);
      const cyc = (elapsed * 1.4) % 1;
      smithNpc.rightArmPivot.rotation.x = cyc < 0.72 ? -1.1 - (cyc / 0.72) * 0.35 : -1.45 + ((cyc - 0.72) / 0.28) * 1.7;
      smithNpc.torsoPivot.rotation.x = cyc > 0.85 ? 0.12 : 0.03;
      if (activeZone === 'forge' && cyc > 0.9 && elapsed - lastHammerCycle > 0.65) {
        lastHammerCycle = elapsed;
        particles?.spawnSparks?.(C.anvilPos.x, 1.0, C.anvilPos.z, 4, 0xffa836);
      }
    }

    // 3. Kẻ Giữ Sương quanh Giếng Đá Cổ
    const kDist = player && activeZone === 'outdoor' ? Math.hypot(player.x - keeperCurrentX, player.z - keeperCurrentZ) : 99;
    if (talkingNpcId === 'keeper' || kDist < 4.5) {
      const targetYaw = towerOpened && talkingNpcId === 'keeper' ? Math.PI : player ? Math.atan2(player.x - keeperCurrentX, player.z - keeperCurrentZ) : 0;
      keeperNpc.group.rotation.y += (((targetYaw - keeperNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 4.5);
      keeperNpc.leftLegPivot.rotation.x *= 0.85;
      keeperNpc.rightLegPivot.rotation.x *= 0.85;
      keeperNpc.leftArmPivot.rotation.x = towerOpened && talkingNpcId === 'keeper' ? -1.15 : -0.2;
    } else {
      keeperAngle += dt * 0.26;
      const nextX = C.wellX + Math.cos(keeperAngle) * 3.85;
      const nextZ = C.wellZ + Math.sin(keeperAngle) * 3.85;
      const faceYaw = Math.atan2(nextX - keeperCurrentX, nextZ - keeperCurrentZ);
      keeperCurrentX = nextX;
      keeperCurrentZ = nextZ;
      keeperNpc.group.position.set(keeperCurrentX, 0, keeperCurrentZ);
      keeperNpc.group.rotation.y = faceYaw;
      const stride = Math.sin(elapsed * 4.2) * 0.32;
      keeperNpc.leftLegPivot.rotation.x = stride;
      keeperNpc.rightLegPivot.rotation.x = -stride;
      keeperNpc.leftArmPivot.rotation.x = -0.18 + Math.sin(elapsed * 2.1) * 0.08;
    }

    // 4. Người Dân Cảnh Báo: đèn hơi run, giơ tay ra hiệu ngăn khi người chơi tới gần
    const wDist = player && activeZone === 'outdoor' ? Math.hypot(player.x - warnerX, player.z - warnerZ) : 99;
    warnerNpc.rightArmPivot.rotation.x = -0.45 + Math.sin(elapsed * 14) * 0.05;
    if (wDist < 5.5 && !warnerAllowed) {
      warnerNpc.leftArmPivot.rotation.x = -1.25 + Math.sin(elapsed * 4.8) * 0.14;
      const targetYaw = player ? Math.atan2(player.x - warnerX, player.z - warnerZ) : -Math.PI * 0.5;
      warnerNpc.group.rotation.y += (((targetYaw - warnerNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 5);
    } else {
      warnerNpc.leftArmPivot.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
      warnerNpc.headPivot.rotation.y = warnerAllowed ? Math.sin(elapsed * 6.5) * 0.16 : 0;
    }

    // 5. Kẻ Ngồi Cuối Ngõ: ngồi co ro thở chậm, ngẩng đầu nhìn; đứng dậy bước đi khi Bad Ending
    if (strangerEndingProgress > 0) {
      const stand = Math.min(1, strangerEndingProgress / 0.35);
      const walk = Math.max(0, (strangerEndingProgress - 0.3) / 0.7);
      strangerNpc.group.position.set(
        C.strangerPos.x - walk * 0.4,
        THREE.MathUtils.lerp(-0.45, 0, stand),
        C.strangerPos.z + walk * 6.6,
      );
      strangerNpc.group.rotation.y = 0;
      strangerNpc.torsoPivot.rotation.x = THREE.MathUtils.lerp(0.34, 0, stand);
      const stride = Math.sin(elapsed * 5.2) * 0.35 * (walk > 0 ? 1 : 0);
      strangerNpc.leftLegPivot.rotation.x = THREE.MathUtils.lerp(-1.25, stride, stand);
      strangerNpc.rightLegPivot.rotation.x = THREE.MathUtils.lerp(-1.25, -stride, stand);
      strangerNpc.leftArmPivot.rotation.x = -stride * 0.7;
      strangerNpc.rightArmPivot.rotation.x = stride * 0.7;
      deadMistSprite.material.opacity = 0.12 + 0.25 * stand;
    } else {
      strangerNpc.group.position.set(C.strangerPos.x, -0.45, C.strangerPos.z);
      strangerNpc.torsoPivot.position.y = 0.82 + Math.sin(elapsed * 1.45) * 0.025;
      strangerNpc.headPivot.rotation.z = Math.sin(elapsed * 0.8) * 0.08;
      const sDist = player && activeZone === 'outdoor' ? Math.hypot(player.x - C.strangerPos.x, player.z - C.strangerPos.z) : 99;
      strangerNpc.headPivot.rotation.x = sDist < 4.5 ? -0.32 : 0.22;
      strangerNpc.leftLegPivot.rotation.x = -1.25;
      strangerNpc.rightLegPivot.rotation.x = -1.25;
      strangerNpc.torsoPivot.rotation.x = 0.34;
      deadMistSprite.material.opacity = 0.18 + Math.sin(elapsed * 1.9) * 0.04;
    }

    // 5B. Tin Bảo Long: nhún nhẹ năng động, thỉnh thoảng ngó trái–phải cảnh giới, hiện nhãn tên gọn khi lại gần
    const tDist = player && activeZone === 'outdoor' ? Math.hypot(player.x - C.tinBaoLongPos.x, player.z - C.tinBaoLongPos.z) : 99;
    tinNpc.torsoPivot.position.y = 0.82 + Math.abs(Math.sin(elapsed * 3.1)) * 0.032;
    tinNpc.rightArmPivot.rotation.x = -0.38 + Math.sin(elapsed * 2.6) * 0.08;
    if (talkingNpcId === 'tin_bao_long') {
      const targetYaw = player ? Math.atan2(player.x - C.tinBaoLongPos.x, player.z - C.tinBaoLongPos.z) : 1.15;
      tinNpc.group.rotation.y += (((targetYaw - tinNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 6);
      tinNpc.leftArmPivot.rotation.x = -0.55 + Math.sin(elapsed * 6.5) * 0.16;
      tinNpc.headPivot.rotation.y = Math.sin(elapsed * 3.5) * 0.1;
      tinNpc.headPivot.rotation.x = Math.sin(elapsed * 5.2) * 0.08;
    } else {
      tinNpc.group.rotation.y += (((1.15 - tinNpc.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 3);
      tinNpc.leftArmPivot.rotation.x = -0.42 + Math.sin(elapsed * 1.9) * 0.05;
      tinNpc.headPivot.rotation.y = Math.sin(elapsed * 1.25) * 0.36 + Math.sin(elapsed * 2.8) * 0.08;
      tinNpc.headPivot.rotation.x = Math.sin(elapsed * 1.7) * 0.06;
    }
    const wantLabelAlpha = activeZone === 'outdoor' && tDist < 12.5 && strangerEndingProgress === 0 ? 1 : 0;
    tinLabelMat.opacity += (wantLabelAlpha - tinLabelMat.opacity) * Math.min(1, dt * 6);
    tinLabelSprite.visible = tinLabelMat.opacity > 0.02;
    tinLabelSprite.position.y = 2.52 + Math.sin(elapsed * 2.5) * 0.04;

    // 6. Bóng Ký Ức, nến nội thất & tàn lửa lò rèn
    memoryNpc.group.position.y = 0.22 + Math.sin(elapsed * 2.2) * 0.14;
    memoryNpc.torsoPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
    for (let i = 0; i < candleGlows.length; i++) {
      const cg = candleGlows[i];
      const s = 1 + Math.sin(elapsed * 9 + i * 2.3) * 0.09;
      cg.sprite.scale.setScalar(cg.baseScale * s);
    }
    if (activeZone === 'forge') {
      const attr = sparkGeo.getAttribute('position');
      for (let si = 0; si < sparkBase.length; si++) {
        const sb = sparkBase[si];
        const lift = ((elapsed * sb.speed + sb.phase) % 1.9);
        attr.setXYZ(si, sb.sx + Math.sin(elapsed * 4 + sb.phase) * 0.14, 1.05 + lift, sb.sz + Math.cos(elapsed * 3.5 + sb.phase) * 0.08);
      }
      attr.needsUpdate = true;
    }

    // 7. Tan dần sương mù Tháp Chuông
    if (unsealTimer > 0) {
      unsealTimer = Math.max(0, unsealTimer - dt);
      const frac = unsealTimer / 1.6;
      fogSealMesh.material.opacity = 0.72 * frac;
      sealGlyph.material.opacity = 0.75 * frac;
      if (unsealTimer === 0) fogSealGroup.visible = false;
    }

    // 8. Vết nứt đỏ–trắng ?? nhịp nháy bí ẩn
    riftGlow.material.opacity = 0.65 + 0.26 * Math.sin(elapsed * 4.8);
    riftMesh.scale.setScalar(1 + Math.sin(elapsed * 2.5) * 0.03);

    // 9. Đom đóm & bóng mờ rìa phố
    motes.rotation.y += dt * 0.025;
    motes.position.y = Math.sin(elapsed * 0.7) * 0.28;
    for (let i = 0; i < phantoms.length; i++) {
      const p = phantoms[i];
      p.mesh.position.x = p.baseX + Math.sin(elapsed * 0.35 + p.phase) * 2.6;
    }

    // 10. Cột sáng dẫn đường & icon ! / ? (CHỈ bám nhiệm vụ chính, KHÔNG chỉ ngõ tối!)
    const obj = getObjectiveTarget(step);
    beaconGroup.visible = strangerEndingProgress === 0;
    markerSprite.visible = strangerEndingProgress === 0;
    beaconGroup.position.set(obj.x, 0, obj.z);
    beaconCol.material.color.setHex(obj.isTurnIn ? 0x38bdf8 : 0xfacc15);
    beaconRing.material.color.setHex(obj.isTurnIn ? 0x38bdf8 : 0xfacc15);
    const pulse = 0.92 + Math.sin(elapsed * 3.6) * 0.14;
    beaconRing.scale.set(pulse, pulse, 1);

    markerSprite.material.map = obj.isTurnIn ? markerQuestTex : markerBangTex;
    markerSprite.position.set(obj.x, obj.y + Math.sin(elapsed * 3.8) * 0.14, obj.z);
  }

  function setAnvilSparkCallback(fn) {
    lastAnvilSparkFn = typeof fn === 'function' ? fn : null;
  }

  function dispose() {
    if (root.parent) root.parent.remove(root);
    while (root.children.length > 0) root.remove(root.children[0]);
    for (let i = 0; i < disposables.geos.length; i++) disposables.geos[i]?.dispose?.();
    for (let i = 0; i < disposables.mats.length; i++) disposables.mats[i]?.dispose?.();
    for (let i = 0; i < disposables.texs.length; i++) disposables.texs[i]?.dispose?.();
    disposables.geos.length = 0;
    disposables.mats.length = 0;
    disposables.texs.length = 0;
  }

  function isInArchiveRoom(px, pz) {
    return (
      activeZone === 'outdoor' &&
      towerOpened &&
      Math.abs(px) < C.towerArchHalfW &&
      pz <= C.towerDoorZ - 0.55
    );
  }

  function clampFirstPersonCamera(camX, camZ) {
    if (activeZone === 'inn') {
      return {
        x: THREE.MathUtils.clamp(camX, C.innInterior.cx - 5.3, C.innInterior.cx + 5.3),
        z: THREE.MathUtils.clamp(camZ, -4.3, 4.3),
      };
    }
    if (activeZone === 'forge') {
      return {
        x: THREE.MathUtils.clamp(camX, C.forgeInterior.cx - 5.3, C.forgeInterior.cx + 5.3),
        z: THREE.MathUtils.clamp(camZ, -4.3, 4.3),
      };
    }
    return {
      x: THREE.MathUtils.clamp(camX, -2.7, 2.7),
      z: THREE.MathUtils.clamp(camZ, -32.95, C.towerDoorZ - 0.45),
    };
  }

  return {
    root,
    update,
    clampBounds,
    getNearestInteractable,
    getObjectiveTarget,
    getWarnerTrigger,
    setZone,
    getZone,
    isInArchiveRoom,
    clampFirstPersonCamera,
    setWarnerAllowed,
    isWarnerAllowed,
    setAllLanternsFactor,
    setClockMode,
    setStrangerEndingState,
    getStrangerWorldPos,
    setTowerOpened,
    triggerForgeAnim,
    setTalkingNpc,
    setAnvilSparkCallback,
    dispose,
  };
}

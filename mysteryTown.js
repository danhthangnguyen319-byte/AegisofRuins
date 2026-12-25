import * as THREE from 'three';

// ===== Cấu hình Thị Trấn Đêm Vĩnh Hằng (Cổng 1 — Khám phá cốt truyện bí ẩn, KHÔNG chiến đấu) =====
export const MYSTERY_TOWN_CONFIG = {
  storageStepKey: 'townMysteryStep',
  storageEndingsKey: 'townEndingsUnlocked',
  storageCluesKey: 'townCluesUnlocked',
  storageFlagsKey: 'townSubFlags',
  spawnX: 0,
  spawnZ: 15.5,
  plazaMinX: -19,
  plazaMaxX: 19,
  plazaMinZ: -21.5,
  plazaMaxZ: 21.5,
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
  innDoorPos: { x: -12.6, z: 7.4 },
  smithNpcPos: { x: 70, z: -2.4 },
  forgeDoorPos: { x: 12.6, z: 6.8 },
  stelePos: { x: 66.8, z: -1.6 },
  anvilPos: { x: 68.7, z: -2.4 },
  innInterior: { cx: -70, cz: 0, halfW: 5.1, halfD: 4.1, spawnX: -70, spawnZ: 3.1, exitPos: { x: -70, z: 4.15 } },
  forgeInterior: { cx: 70, cz: 0, halfW: 5.1, halfD: 4.1, spawnX: 70, spawnZ: 3.1, exitPos: { x: 70, z: 4.15 } },
  villageGatePos: { x: 0, z: 21.4 },
  warnerPos: { x: 13.5, z: 12.6 },
  warnerSteppedAsidePos: { x: 12.6, z: 10.7 },
  strangerPos: { x: 23.2, z: 5.2 },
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
  map.repeat.set(8, 8);
  map.anisotropy = maxAniso;

  const bumpMap = isHigh ? new THREE.CanvasTexture(bc) : null;
  if (bumpMap) {
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(8, 8);
    bumpMap.anisotropy = maxAniso;
  }

  const roughnessMap = isHigh ? new THREE.CanvasTexture(rc) : null;
  if (roughnessMap) {
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(8, 8);
    roughnessMap.anisotropy = maxAniso;
  }

  return { map, bumpMap, roughnessMap };
}

function createTimberWallTexture(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRand(12031);

  // Vữa xám ấm cổ kính
  ctx.fillStyle = '#5c5852';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(205,198,185,0.06)' : 'rgba(28,24,22,0.12)';
    ctx.fillRect(rand() * size, rand() * size, 3, 3);
  }

  // Khung gỗ sồi tối kiểu Tudor (viền + chữ X)
  ctx.fillStyle = '#251c16';
  ctx.fillRect(0, 0, size, 18);
  ctx.fillRect(0, size - 18, size, 18);
  ctx.fillRect(0, 0, 18, size);
  ctx.fillRect(size - 18, 0, 18, size);
  ctx.fillRect(size * 0.5 - 8, 0, 16, size);
  ctx.fillRect(0, size * 0.5 - 8, size, 16);

  ctx.strokeStyle = '#251c16';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(12, 12);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.moveTo(size - 12, 12);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.moveTo(12, size - 12);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.moveTo(size - 12, size - 12);
  ctx.lineTo(size * 0.5, size * 0.5);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createStoneBlockTexture(maxAniso, tint = '#39414e') {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRand(8391);
  ctx.fillStyle = '#1b2029';
  ctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rh = size / rows;
  const cw = size / cols;
  for (let r = 0; r < rows; r++) {
    const ox = (r % 2) * cw * 0.5;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + ox + 2;
      const y = r * rh + 2;
      ctx.fillStyle = tint;
      ctx.fillRect(x, y, cw - 4, rh - 4);
      const v = rand() > 0.5 ? 'rgba(200,218,240,0.09)' : 'rgba(10,14,22,0.18)';
      ctx.fillStyle = v;
      ctx.fillRect(x, y, cw - 4, rh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createSlateRoofTexture(maxAniso) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRand(5150);
  ctx.fillStyle = '#19212e';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 16) {
    const ox = ((y / 16) % 2) * 14;
    for (let x = -16; x < size + 16; x += 28) {
      ctx.fillStyle = rand() > 0.45 ? '#242e3d' : '#1d2635';
      ctx.fillRect(x + ox + 1, y + 1, 26, 14);
      ctx.fillStyle = 'rgba(148, 178, 212, 0.14)';
      ctx.fillRect(x + ox + 1, y + 1, 26, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createLeadedWindowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, 6, size * 0.5, size * 0.5, size * 0.65);
  g.addColorStop(0, '#ffd480');
  g.addColorStop(0.55, '#d97706');
  g.addColorStop(1, '#4a2308');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#1f1612';
  ctx.lineWidth = 4;
  for (let i = -size; i < size * 2; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);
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

// ===== Hàm dựng NPC có khớp hoạt ảnh sống động (KHÔNG đứng đơ) =====
function makeAnimatedNpc({ trackGeo, trackMat, bodyColor, cloakColor, skinColor, hatKind = 'hood', hasLantern = false, hasHammer = false, hasStaff = false, translucent = false, glowTex = null }) {
  const grp = new THREE.Group();
  const baseMatOpts = translucent ? { transparent: true, opacity: 0.56, depthWrite: false } : {};

  const bodyMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.85, metalness: 0.05, ...baseMatOpts }));
  const cloakMat = trackMat(new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.88, metalness: 0.04, ...baseMatOpts }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72, ...baseMatOpts }));
  const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8d99ae, roughness: 0.35, metalness: 0.78 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82 }));
  const lanternMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffc857, toneMapped: false }));

  // Bóng tròn dưới chân (chỉ cho NPC vật chất)
  if (!translucent) {
    const sh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.62, 16)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x05070d, transparent: true, opacity: 0.45, depthWrite: false })),
    );
    sh.rotation.x = -Math.PI * 0.5;
    sh.position.y = 0.03;
    grp.add(sh);
  }

  // Hai chân
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.16, 0.78, 0);
  const legGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.76, 0.24));
  const ll = new THREE.Mesh(legGeo, cloakMat);
  ll.position.y = -0.38;
  leftLegPivot.add(ll);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.16, 0.78, 0);
  const rl = new THREE.Mesh(legGeo, cloakMat);
  rl.position.y = -0.38;
  rightLegPivot.add(rl);
  grp.add(leftLegPivot, rightLegPivot);

  // Thân áo + áo choàng
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.78, 0);
  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.66, 0.82, 0.38)), bodyMat);
  torso.position.y = 0.41;
  torsoPivot.add(torso);

  const cape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.88, 0.14)), cloakMat);
  cape.position.set(0, 0.34, -0.2);
  cape.rotation.x = 0.1;
  torsoPivot.add(cape);

  // Đầu & mũ/nón trùm
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.02, 0);
  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.42, 0.4)), skinMat);
  headPivot.add(head);

  if (hatKind === 'hood') {
    const hood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.48, 0.48)), cloakMat);
    hood.position.set(0, 0.05, -0.04);
    headPivot.add(hood);
    const hoodTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.36, 4)), cloakMat);
    hoodTip.position.set(0, 0.24, -0.2);
    hoodTip.rotation.x = -0.65;
    headPivot.add(hoodTip);
  } else if (hatKind === 'cap') {
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.27, 0.16, 12)), cloakMat);
    cap.position.y = 0.24;
    headPivot.add(cap);
    const brim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.06, 0.52)), cloakMat);
    brim.position.set(0, 0.18, 0.05);
    headPivot.add(brim);
  } else if (hatKind === 'bandana') {
    const hair = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.22, 0.44)), cloakMat);
    hair.position.set(0, 0.18, -0.02);
    headPivot.add(hair);
  }
  torsoPivot.add(headPivot);

  // Hai tay
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.46, 0.72, 0);
  const armGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.62, 0.22));
  const la = new THREE.Mesh(armGeo, bodyMat);
  la.position.y = -0.26;
  leftArmPivot.add(la);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.46, 0.72, 0);
  const ra = new THREE.Mesh(armGeo, bodyMat);
  ra.position.y = -0.26;
  rightArmPivot.add(ra);

  if (hasLantern) {
    const lBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.26, 0.18)), lanternMat);
    lBox.position.set(0, -0.62, 0.14);
    rightArmPivot.add(lBox);
    if (glowTex) {
      const sp = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78 })),
      );
      sp.position.set(0, -0.62, 0.14);
      sp.scale.set(1.4, 1.4, 1);
      rightArmPivot.add(sp);
    }
  }

  if (hasHammer) {
    const handle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.72, 6)), woodMat);
    handle.position.set(0, -0.52, 0.24);
    handle.rotation.x = Math.PI * 0.45;
    const hHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.16, 0.34)), metalMat);
    hHead.position.set(0, -0.58, 0.56);
    rightArmPivot.add(handle, hHead);
  }

  if (hasStaff) {
    const staff = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 2.25, 6)), woodMat);
    staff.position.set(0, -0.1, 0.22);
    const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), trackMat(new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false })));
    orb.position.set(0, 1.08, 0.22);
    leftArmPivot.add(staff, orb);
    if (glowTex) {
      const sp = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: glowTex, color: 0x93c5fd, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 })),
      );
      sp.position.set(0, 1.08, 0.22);
      sp.scale.set(1.4, 1.4, 1);
      leftArmPivot.add(sp);
    }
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

  const wallTex = trackTex(createTimberWallTexture(maxAniso));
  const darkStoneTex = trackTex(createStoneBlockTexture(maxAniso, '#363f4e'));
  const towerStoneTex = trackTex(createStoneBlockTexture(maxAniso, '#465266'));
  const roofTex = trackTex(createSlateRoofTexture(maxAniso));
  const winTex = trackTex(createLeadedWindowTexture());

  const stoneMat = makeMat({ map: darkStoneTex, roughness: 0.88, metalness: 0.08 }, { map: darkStoneTex, color: 0xbac4d6 });
  const towerStoneMat = makeMat({ map: towerStoneTex, roughness: 0.84, metalness: 0.1 }, { map: towerStoneTex, color: 0xc2cde0 });
  const timberMat = makeMat({ map: wallTex, roughness: 0.84, metalness: 0.04 }, { map: wallTex, color: 0xd8d2c6 });
  const darkWoodMat = makeMat({ color: 0x2f2119, roughness: 0.86, metalness: 0.04 }, { color: 0x3b2a20 });
  const roofMat = makeMat({ map: roofTex, roughness: 0.72, metalness: 0.14 }, { map: roofTex, color: 0xb2c2d8 });
  const winMat = trackMat(new THREE.MeshBasicMaterial({ map: winTex, toneMapped: false }));
  const lanternBulbMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffcf6e, toneMapped: false }));
  const ironMat = makeMat({ color: 0x22262e, roughness: 0.42, metalness: 0.78 }, { color: 0x2e3440 });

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
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(96, 110)), plazaMat);
  ground.rotation.x = -Math.PI * 0.5;
  ground.receiveShadow = isHigh;
  root.add(ground);

  // Helper treo đèn lồng ấm kèm quầng sáng giả (lưu handle để chớp tắt đồng loạt khi Bad Ending)
  const lightPositions = [];
  const lanternBulbMats = [];
  const lanternSprites = [];
  const dynamicPointLights = [];
  const addLantern = (parent, x, y, z, scale = 1.0, addHalo = true, isLit = true) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.1, 0.72)), ironMat);
    arm.position.set(0, 0.24, 0.26);
    const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22 * scale, 0.18 * scale, 4)), ironMat);
    cap.position.set(0, 0.14 * scale, 0.56);
    const bMat = isLit
      ? trackMat(new THREE.MeshBasicMaterial({ color: 0xffcf6e, toneMapped: false }))
      : trackMat(new THREE.MeshBasicMaterial({ color: 0x1e293b }));
    const bulb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24 * scale, 0.34 * scale, 0.24 * scale)), bMat);
    bulb.position.set(0, -0.06 * scale, 0.56);
    g.add(arm, cap, bulb);
    if (isLit) lanternBulbMats.push(bMat);
    if (addHalo && isLit) {
      const spMat = trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: isHigh ? 0.72 : 0.58 }));
      const sp = new THREE.Sprite(spMat);
      sp.position.set(0, -0.06 * scale, 0.56);
      sp.scale.set(2.8 * scale, 2.8 * scale, 1);
      g.add(sp);
      lanternSprites.push({ mat: spMat, baseOpacity: spMat.opacity });
    }
    parent.add(g);
  };

  // Helper dựng 1 căn nhà Trung Cổ gỗ–đá mái dốc chi tiết
  const houseColliders = [];
  const addMedievalHouse = ({ x, z, rotY = 0, w = 7.4, d = 6.2, hBase = 3.2, hUpper = 3.4, signText = '', signSub = '', isInn = false, isForge = false }) => {
    const hGrp = new THREE.Group();
    hGrp.position.set(x, 0, z);
    hGrp.rotation.y = rotY;

    // Tầng trệt đá cổ
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, hBase, d)), stoneMat);
    base.position.y = hBase * 0.5;
    base.castShadow = isHigh;
    base.receiveShadow = isHigh;
    hGrp.add(base);

    // Tầng lầu khung gỗ Tudor hơi nhô ra ngoài
    const upper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.5, hUpper, d + 0.45)), timberMat);
    upper.position.y = hBase + hUpper * 0.5;
    upper.castShadow = isHigh;
    upper.receiveShadow = isHigh;
    hGrp.add(upper);

    // Mái dốc lợp ngói đá phiến hai mặt
    const roofH = 3.2;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-(w + 1.3) * 0.5, 0);
    roofShape.lineTo(0, roofH);
    roofShape.lineTo((w + 1.3) * 0.5, 0);
    roofShape.closePath();
    const roofGeo = trackGeo(new THREE.ExtrudeGeometry(roofShape, { depth: d + 1.2, bevelEnabled: false }));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, hBase + hUpper, -(d + 1.2) * 0.5);
    roof.castShadow = isHigh;
    hGrp.add(roof);

    // Ống khói đá
    const chim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.4, 0.95)), stoneMat);
    chim.position.set(w * 0.28, hBase + hUpper + 2.0, -d * 0.2);
    hGrp.add(chim);

    // Cửa gỗ vòm + bậc thềm đá mặt trước (+Z local)
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 2.25, 0.16)), darkWoodMat);
    door.position.set(0, 1.12, d * 0.5 + 0.06);
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.24, 0.95)), stoneMat);
    step.position.set(0, 0.12, d * 0.5 + 0.36);
    hGrp.add(door, step);

    // Cửa sổ kính ô trám ấm áp
    const winGeo = trackGeo(new THREE.PlaneGeometry(1.35, 1.45));
    const winPositions = [
      [-w * 0.28, hBase + hUpper * 0.5, d * 0.5 + 0.25],
      [w * 0.28, hBase + hUpper * 0.5, d * 0.5 + 0.25],
      [-w * 0.3, hBase * 0.56, d * 0.5 + 0.04],
    ];
    for (const [wx, wy, wz] of winPositions) {
      const wm = new THREE.Mesh(winGeo, winMat);
      wm.position.set(wx, wy, wz);
      hGrp.add(wm);
    }

    // Đèn lồng treo mặt tiền
    addLantern(hGrp, 1.4, 2.8, d * 0.5 + 0.05, 1.0, true);
    if (isInn) {
      addLantern(hGrp, -1.4, 2.8, d * 0.5 + 0.05, 1.05, true);
      // Thùng gỗ & bàn băng ngoài hiên Quán Trọ
      for (let b = 0; b < 2; b++) {
        const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.36, 0.95, 10)), darkWoodMat);
        barrel.position.set(-w * 0.36 + b * 0.85, 0.475, d * 0.5 + 0.85);
        hGrp.add(barrel);
      }
      lightPositions.push({ x: x + Math.sin(rotY) * 4.5, y: 3.4, z: z + Math.cos(rotY) * 4.5, color: 0xffaa44, dist: 16 });
    }

    if (isForge) {
      // Mái hiên lò rèn + bếp than đỏ hồng + đe sắt
      const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.22, 3.2)), darkWoodMat);
      canopy.position.set(-0.4, 3.25, d * 0.5 + 1.85);
      canopy.rotation.x = 0.18;
      hGrp.add(canopy);
      const forgeBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.8, 1.15, 1.25)), stoneMat);
      forgeBase.position.set(1.65, 0.575, d * 0.5 + 1.65);
      const ember = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.25, 0.72)), trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b2b, toneMapped: false })));
      ember.position.set(1.65, 1.18, d * 0.5 + 1.65);
      const emberHalo = new THREE.Sprite(
        trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, color: 0xff6b2b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.65 })),
      );
      emberHalo.position.set(1.65, 1.55, d * 0.5 + 1.65);
      emberHalo.scale.set(2.8, 2.4, 1);
      hGrp.add(forgeBase, ember, emberHalo);
      lightPositions.push({ x: x + Math.sin(rotY) * 4.8, y: 2.8, z: z + Math.cos(rotY) * 4.8, color: 0xff7733, dist: 15 });
    }

    if (signText) {
      const sTex = trackTex(createSignTexture(signText, signSub));
      const signMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(3.8, 1.08)),
        trackMat(new THREE.MeshBasicMaterial({ map: sTex, side: THREE.DoubleSide })),
      );
      signMesh.position.set(0, 4.15, d * 0.5 + 0.62);
      hGrp.add(signMesh);
    }

    root.add(hGrp);
    houseColliders.push({ x, z, rx: w * 0.54, rz: d * 0.54, rotY });
  };

  // Dựng ~12 căn nhà bao quanh quảng trường theo đúng bố cục Trung Cổ uốn sâu về Tháp Chuông
  // 2 khu vực chính: Quán Trọ Đèn Lồng (Tây) & Tiệm Rèn Cũ (Đông)
  addMedievalHouse({ x: -16.8, z: 7.4, rotY: Math.PI * 0.5, w: 8.2, d: 6.4, hBase: 3.4, hUpper: 3.6, signText: 'Quán Trọ Đèn Lồng', signSub: 'Khu vực 1', isInn: true });
  addMedievalHouse({ x: 16.8, z: 6.8, rotY: -Math.PI * 0.5, w: 8.2, d: 6.4, hBase: 3.4, hUpper: 3.3, signText: 'Tiệm Rèn Cũ', signSub: 'Khu vực 2', isForge: true });

  // Các căn nhà cảnh quan tạo chiều sâu phố đêm
  addMedievalHouse({ x: -17.2, z: -2.8, rotY: Math.PI * 0.5, w: 7.2, d: 5.8, hBase: 3.2, hUpper: 3.2 });
  addMedievalHouse({ x: 17.2, z: -2.6, rotY: -Math.PI * 0.5, w: 7.4, d: 5.8, hBase: 3.2, hUpper: 3.6 });
  addMedievalHouse({ x: -15.4, z: -13.2, rotY: Math.PI * 0.36, w: 7.4, d: 6.0, hBase: 3.5, hUpper: 3.8 });
  addMedievalHouse({ x: 15.4, z: -13.2, rotY: -Math.PI * 0.36, w: 7.4, d: 6.0, hBase: 3.5, hUpper: 3.5 });
  addMedievalHouse({ x: -16.8, z: 17.5, rotY: Math.PI * 0.5, w: 7.6, d: 6.0, hBase: 3.1, hUpper: 3.0 });
  addMedievalHouse({ x: 16.8, z: 18.2, rotY: -Math.PI * 0.5, w: 7.6, d: 6.0, hBase: 3.1, hUpper: 3.2 });
  // Hậu cảnh 4 căn phố xa cao hơn
  addMedievalHouse({ x: -25.0, z: -18.0, rotY: Math.PI * 0.25, w: 8.5, d: 7.0, hBase: 4.5, hUpper: 5.0 });
  addMedievalHouse({ x: 25.0, z: -18.0, rotY: -Math.PI * 0.25, w: 8.5, d: 7.0, hBase: 4.5, hUpper: 4.6 });
  addMedievalHouse({ x: -9.5, z: 24.5, rotY: Math.PI, w: 8.6, d: 6.2, hBase: 3.2, hUpper: 3.4 });
  addMedievalHouse({ x: 9.5, z: 24.5, rotY: Math.PI, w: 8.6, d: 6.2, hBase: 3.2, hUpper: 3.4 });

  // 2B. CỔNG LÀNG TRUNG CỔ bịt kín hoàn toàn khoảng trống phía sau điểm spawn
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

  // 2C. CON NGÕ TỐI CỤT PHÍA SAU TIỆM RÈN CŨ (ẨN HOÀN TOÀN — không mũi tên, không !)
  const alleyWallMat = makeMat({ map: darkStoneTex, color: 0x627084, roughness: 0.94, metalness: 0.06 }, { map: darkStoneTex, color: 0x4b5566 });
  const alleySouthWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.8, 4.2, 0.8)), alleyWallMat);
  alleySouthWall.position.set(20.0, 2.1, 14.4);
  const alleyEastWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 4.8, 13.8)), alleyWallMat);
  alleyEastWall.position.set(26.5, 2.4, 7.9);
  const alleyNorthDeadEnd = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 4.8, 0.9)), alleyWallMat);
  alleyNorthDeadEnd.position.set(23.2, 2.4, 1.45);
  const alleyInnerWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.7, 4.4, 8.8)), alleyWallMat);
  alleyInnerWall.position.set(20.0, 2.2, 6.2);
  root.add(alleySouthWall, alleyEastWall, alleyNorthDeadEnd, alleyInnerWall);

  // 1 chiếc đèn lồng ĐÃ TẮT ngay trên đầu Kẻ Ngồi Cuối Ngõ (viền sương xanh mờ cực khẽ)
  const deadLampPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 6)), ironMat);
  deadLampPole.position.set(25.6, 1.9, 4.4);
  root.add(deadLampPole);
  addLantern(root, 25.5, 3.55, 4.4, 0.92, false, false);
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

  // Nội thất PHÒNG LƯU TRỮ BÍ MẬT: Bàn nến, Sổ Khởi Nguyên & Vết Nứt Đỏ–Trắng ??
  const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.05, 1.4)), darkWoodMat);
  desk.position.set(-1.8, 0.525, -5.8);
  const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.72)), trackMat(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5, emissive: 0x2b080a, emissiveIntensity: 0.4 })));
  book.position.set(-1.8, 1.14, -5.8);
  book.rotation.y = 0.25;
  const candleStick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 0.46, 8)), trackMat(new THREE.MeshBasicMaterial({ color: 0xfef3c7 })));
  candleStick.position.set(-2.55, 1.28, -5.65);
  const candleGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 })),
  );
  candleGlow.position.set(-2.55, 1.62, -5.65);
  candleGlow.scale.set(2.4, 2.4, 1);
  towerGrp.add(desk, book, candleStick, candleGlow);

  // Vết nứt đá phát sáng đỏ–trắng ?? trên bức tường sau Phòng Lưu Trữ
  const riftTex = trackTex(createRiftCrackTexture());
  const riftMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(4.4, 4.4)),
    trackMat(new THREE.MeshBasicMaterial({ map: riftTex, transparent: true, toneMapped: false, side: THREE.DoubleSide })),
  );
  riftMesh.position.set(0, 3.2, -9.38);
  const riftGlow = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: redGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.78 })),
  );
  riftGlow.position.set(0, 3.2, -9.1);
  riftGlow.scale.set(6.5, 6.5, 1);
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
  // Đặt tách biệt ngoài phố để camera không bao giờ đâm xuyên mái/tường
  const warmWoodFloorMat = makeMat({ color: 0x4b3222, roughness: 0.82, side: THREE.DoubleSide }, { color: 0x5c3e2b, side: THREE.DoubleSide });
  const warmWoodWallMat = makeMat({ color: 0x3b2619, roughness: 0.86, side: THREE.DoubleSide }, { color: 0x4d3322, side: THREE.DoubleSide });
  const warmWoodCeilingMat = makeMat({ color: 0x2f1d13, roughness: 0.88, side: THREE.DoubleSide }, { color: 0x3c2519, side: THREE.DoubleSide });
  const stoneIntFloorMat = makeMat({ map: darkStoneTex, color: 0x8f99a8, roughness: 0.9, side: THREE.DoubleSide }, { map: darkStoneTex, color: 0x768191, side: THREE.DoubleSide });
  const stoneIntWallMat = makeMat({ map: darkStoneTex, color: 0xb6c0cf, roughness: 0.9, side: THREE.DoubleSide }, { map: darkStoneTex, color: 0x9aa4b3, side: THREE.DoubleSide });
  const stoneIntCeilingMat = makeMat({ map: darkStoneTex, color: 0x5c6675, roughness: 0.92, side: THREE.DoubleSide }, { map: darkStoneTex, color: 0x4e5766, side: THREE.DoubleSide });
  const beamDoubleMat = makeMat({ color: 0x28180f, roughness: 0.88, side: THREE.DoubleSide }, { color: 0x2d1b11, side: THREE.DoubleSide });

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
  // Quầy rượu gỗ + bình lọ
  const barCounter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 1.05, 0.95)), darkWoodMat);
  barCounter.position.set(0, 0.525, -1.65);
  const shelf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 1.8, 0.35)), darkWoodMat);
  shelf.position.set(0, 2.2, -4.6);
  for (let bi = -2; bi <= 2; bi++) {
    const bottle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.45, 8)), trackMat(new THREE.MeshBasicMaterial({ color: bi % 2 === 0 ? 0xf59e0b : 0x38bdf8 })));
    bottle.position.set(bi * 0.85, 2.35, -4.4);
    innGrp.add(bottle);
  }
  // 2 bộ bàn ghế gỗ + nến lập lòe
  const candleGlows = [];
  for (const tx of [-3.4, 3.4]) {
    const tbl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.72, 1.1)), darkWoodMat);
    tbl.position.set(tx, 0.36, 1.0);
    const stool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.46, 0.55)), warmWoodWallMat);
    stool.position.set(tx, 0.23, 2.05);
    const cnd = new THREE.Sprite(trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.72 })));
    cnd.position.set(tx, 1.05, 1.0);
    cnd.scale.set(1.5, 1.5, 1);
    innGrp.add(tbl, stool, cnd);
    candleGlows.push(cnd);
  }
  // Đèn lồng trần hổ phách & cửa ra phát sáng nhẹ
  for (const lx of [-2.8, 0, 2.8]) {
    addLantern(innGrp, lx, 3.85, -1.6, 0.95, true);
  }
  const innExitDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.6, 0.18)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.52 })));
  innExitDoor.position.set(0, 1.3, 4.72);
  const innExitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.65)), trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Ra ngoài')), side: THREE.DoubleSide })));
  innExitSign.position.set(0, 3.05, 4.68);
  innExitSign.rotation.y = Math.PI;
  innGrp.add(innFloor, innBackW, innLeftW, innRightW, innFrontW, barCounter, shelf, innExitDoor, innExitSign);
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
  // Lò rèn lửa cam ấm + ống khói nối lên trần
  const furnace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 2.2, 1.8)), towerStoneMat);
  furnace.position.set(2.8, 1.1, -3.5);
  const chimneyHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.55, 1.45)), stoneIntWallMat);
  chimneyHood.position.set(2.8, 3.45, -3.5);
  forgeGrp.add(chimneyHood);
  const fEmber = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 0.65, 0.4)), trackMat(new THREE.MeshBasicMaterial({ color: 0xff6b2b, toneMapped: false })));
  fEmber.position.set(2.8, 0.95, -2.55);
  const fGlow = new THREE.Sprite(trackMat(new THREE.SpriteMaterial({ map: amberGlowTex, color: 0xff702b, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.85 })));
  fGlow.position.set(2.8, 1.35, -2.2);
  fGlow.scale.set(4.2, 3.6, 1);
  candleGlows.push(fGlow);
  // Đe sắt trong phòng
  const intAnvilBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.55, 0.7)), darkWoodMat);
  intAnvilBase.position.set(-1.3, 0.275, -2.4);
  const intAnvilTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.34, 0.5)), ironMat);
  intAnvilTop.position.set(-1.3, 0.72, -2.4);
  // Giá treo kiếm trang trí trên tường sau
  const rack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.2, 0.2)), darkWoodMat);
  rack.position.set(-0.2, 2.4, -4.65);
  for (let ri = -1; ri <= 1; ri++) {
    const sw = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.8, 0.08)), ironMat);
    sw.position.set(-0.2 + ri * 0.9, 2.4, -4.55);
    sw.rotation.z = 0.2;
    forgeGrp.add(sw);
  }
  // Bia đá 3 Ấn Ký (☾ ⚔ ♛) đặt rõ ngay trong phòng rèn cạnh đe
  const intSteleBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 2.35, 0.48)), towerStoneMat);
  intSteleBody.position.set(-3.2, 1.175, -1.6);
  const intSteleSign = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(1.25, 0.95)),
    trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('☾  ⚔  ♛', '3 Ấn Ký')), side: THREE.DoubleSide })),
  );
  intSteleSign.position.set(-3.2, 1.5, -1.33);
  // Cửa ra phát sáng nhẹ
  const forgeExitDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.6, 0.18)), trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27d, transparent: true, opacity: 0.52 })));
  forgeExitDoor.position.set(0, 1.3, 4.72);
  const forgeExitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 0.65)), trackMat(new THREE.MeshBasicMaterial({ map: trackTex(createSignTexture('Ra ngoài')), side: THREE.DoubleSide })));
  forgeExitSign.position.set(0, 3.05, 4.68);
  forgeExitSign.rotation.y = Math.PI;
  forgeGrp.add(fFloor, fBackW, fLeftW, fRightW, fFrontW, furnace, fEmber, fGlow, intAnvilBase, intAnvilTop, rack, intSteleBody, intSteleSign, forgeExitDoor, forgeExitSign);
  if (isHigh) {
    const fPl = new THREE.PointLight(0xff8433, 20, 16, 1.4);
    fPl.position.set(2.0, 2.4, -1.6);
    forgeGrp.add(fPl);
  }
  root.add(forgeGrp);

  // 7. Dựng 4 NPC chính + 2 NPC ngõ tối (Người Dân Cảnh Báo & Kẻ Ngồi Cuối Ngõ)
  const innNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x5c3b28, cloakColor: 0x2c1d15, skinColor: 0xe6be9e, hatKind: 'cap', hasLantern: true, glowTex: amberGlowTex,
  });
  innNpc.group.position.set(C.innNpcPos.x, 0, C.innNpcPos.z);
  innNpc.group.rotation.y = 0;
  root.add(innNpc.group);

  const smithNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x3b2f2f, cloakColor: 0x1e1818, skinColor: 0xd9ad8b, hatKind: 'bandana', hasHammer: true,
  });
  smithNpc.group.position.set(C.smithNpcPos.x, 0, C.smithNpcPos.z);
  smithNpc.group.rotation.y = -0.3;
  root.add(smithNpc.group);

  const keeperNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x1e2c44, cloakColor: 0x0f172a, skinColor: 0xd0dce8, hatKind: 'hood', hasStaff: true, glowTex: moonGlowTex,
  });
  keeperNpc.group.position.set(C.wellX + 3.4, 0, C.wellZ + 2.2);
  root.add(keeperNpc.group);

  const memoryNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x94a3b8, cloakColor: 0x334155, skinColor: 0xe2e8f0, hatKind: 'hood', translucent: true,
  });
  memoryNpc.group.position.set(C.memoryPos.x, 0.2, C.memoryPos.z);
  memoryNpc.group.rotation.y = -0.5;
  root.add(memoryNpc.group);

  // Người Dân Cảnh Báo đứng chặn đầu ngõ tối sau Tiệm Rèn Cũ (KHÔNG icon !/?)
  const warnerNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x4b463d, cloakColor: 0x2f2c27, skinColor: 0xd8b89a, hatKind: 'hood', hasLantern: true, glowTex: amberGlowTex,
  });
  warnerNpc.group.position.set(C.warnerPos.x, 0, C.warnerPos.z);
  warnerNpc.group.rotation.y = -Math.PI * 0.5;
  root.add(warnerNpc.group);

  // Kẻ Ngồi Cuối Ngõ (hiệp sĩ áo choàng rách xám đen, mặt trắng mờ nứt mảnh không mắt sáng)
  const strangerNpc = makeAnimatedNpc({
    trackGeo, trackMat, bodyColor: 0x262932, cloakColor: 0x151820, skinColor: 0xd4dce6, hatKind: 'hood',
  });
  // Thêm vết nứt mảnh tối trên mặt trắng mờ vô hồn
  const crackGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.28, 0.02));
  const crackMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x111827 }));
  const crackA = new THREE.Mesh(crackGeo, crackMat);
  crackA.position.set(-0.07, 0.04, 0.205);
  crackA.rotation.z = 0.25;
  const crackB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.025, 0.16, 0.02)), crackMat);
  crackB.position.set(0.09, -0.04, 0.205);
  crackB.rotation.z = -0.35;
  strangerNpc.headPivot.add(crackA, crackB);
  strangerNpc.group.position.set(C.strangerPos.x, -0.45, C.strangerPos.z);
  strangerNpc.group.rotation.y = 0;
  // Tư thế ngồi co ro
  strangerNpc.leftLegPivot.rotation.x = -1.25;
  strangerNpc.rightLegPivot.rotation.x = -1.25;
  strangerNpc.torsoPivot.rotation.x = 0.34;
  root.add(strangerNpc.group);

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
    // Cho phép bước vào con ngõ tối sau lưng Tiệm Rèn Cũ mà tuyệt đối không kéo/tele ngược ra quảng trường:
    // + Vùng hành lang cửa ngõ: x ∈ [13.0, 25.6], z ∈ [11.1, 13.7]
    // + Khoảng sân cuối ngõ quanh Kẻ Ngồi Cuối Ngõ: x ∈ [20.75, 25.6], z ∈ [2.3, 13.7]
    const enteringAlleyMouth = cx > 13.0 && cz >= 11.0 && cz <= 13.85;
    const insideAlleyRegion = cx > 13.45 && cz >= -1.0 && cz <= 16.5;
    if (enteringAlleyMouth || insideAlleyRegion) {
      if (!warnerAllowed) {
        return {
          x: Math.min(cx, 13.3),
          z: THREE.MathUtils.clamp(cz, 11.1, 13.7),
        };
      }
      const ax = THREE.MathUtils.clamp(cx, 13.0, 25.6);
      const az = THREE.MathUtils.clamp(cz, 11.1, 13.7);
      const dA = Math.hypot(cx - ax, cz - az);

      const bx = THREE.MathUtils.clamp(cx, 20.75, 25.6);
      const bz = THREE.MathUtils.clamp(cz, 2.3, 13.7);
      const dB = Math.hypot(cx - bx, cz - bz);

      return dA <= dB ? { x: ax, z: az } : { x: bx, z: bz };
    }

    // Cho phép bước xuyên cổng Tháp Chuông vào Phòng Lưu Trữ Bí Mật sau khi sương mù tan
    if (towerOpened && Math.abs(cx) < C.towerArchHalfW && cz <= C.towerDoorZ + 0.5) {
      const innerHalfW = cz <= -22.8 ? 2.75 : C.archiveMaxX;
      cx = THREE.MathUtils.clamp(cx, -innerHalfW, innerHalfW);
      cz = THREE.MathUtils.clamp(cz, C.archiveMinZ, C.plazaMaxZ);
    } else {
      cx = THREE.MathUtils.clamp(cx, C.plazaMinX, C.plazaMaxX);
      cz = THREE.MathUtils.clamp(cz, C.plazaMinZ, 21.1);
    }

    // Va chạm Giếng Đá Cổ
    const wdx = cx - C.wellX;
    const wdz = cz - C.wellZ;
    const wd = Math.hypot(wdx, wdz);
    if (wd < C.wellRadius && wd > 1e-4) {
      cx = C.wellX + (wdx / wd) * C.wellRadius;
      cz = C.wellZ + (wdz / wd) * C.wellRadius;
    }

    // Giữ người chơi trong quảng trường (trừ cửa ngõ tối z ∈ [11.0, 13.85])
    if (cz > -18 && cz < 22) {
      cx = Math.max(-13.1, cx);
      if (cx > 13.1 && !(cz >= 11.0 && cz <= 13.85)) {
        cx = 13.1;
      }
    }
    return { x: cx, z: cz };
  }

  function getWarnerTrigger(px, pz) {
    if (activeZone !== 'outdoor' || warnerAllowed) return false;
    return px >= 11.4 && px <= 14.0 && pz >= 11.0 && pz <= 14.1;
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
        { id: 'village_gate', x: C.villageGatePos.x, z: C.villageGatePos.z, r: 4.2, label: 'Kiểm tra · Cổng Làng' },
        { id: 'notice_board', x: C.noticeBoardPos.x, z: C.noticeBoardPos.z, r: 3.0, label: 'Đọc · Bảng Tin Thị Trấn' },
        { id: 'bench_note', x: C.benchNotePos.x, z: C.benchNotePos.z, r: 2.9, label: 'Đọc · Mẩu Giấy Bên Chén Trà' },
        { id: 'lantern_note', x: C.lanternNotePos.x, z: C.lanternNotePos.z, r: 3.1, label: 'Đọc · Lời Nhắn Người Tuần Đêm' },
      ];
      if (!warnerAllowed) {
        candidates.push({ id: 'warner', x: warnerX, z: warnerZ, r: 3.2, label: 'Nói chuyện · Người Dân' });
      }
      if (warnerAllowed) {
        candidates.push({ id: 'alley_stranger', x: C.strangerPos.x, z: C.strangerPos.z, r: 3.8, label: 'Nói chuyện · Kẻ Ngồi Cuối Ngõ' });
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
    innNpc.torsoPivot.position.y = 0.78 + Math.sin(elapsed * 2.1) * 0.02;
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
      strangerNpc.torsoPivot.position.y = 0.78 + Math.sin(elapsed * 1.45) * 0.025;
      strangerNpc.headPivot.rotation.z = Math.sin(elapsed * 0.8) * 0.08;
      const sDist = player && activeZone === 'outdoor' ? Math.hypot(player.x - C.strangerPos.x, player.z - C.strangerPos.z) : 99;
      strangerNpc.headPivot.rotation.x = sDist < 4.5 ? -0.32 : 0.22;
      strangerNpc.leftLegPivot.rotation.x = -1.25;
      strangerNpc.rightLegPivot.rotation.x = -1.25;
      strangerNpc.torsoPivot.rotation.x = 0.34;
      deadMistSprite.material.opacity = 0.18 + Math.sin(elapsed * 1.9) * 0.04;
    }

    // 6. Bóng Ký Ức & nến nội thất
    memoryNpc.group.position.y = 0.22 + Math.sin(elapsed * 2.2) * 0.14;
    memoryNpc.torsoPivot.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
    for (let i = 0; i < candleGlows.length; i++) {
      const s = 1 + Math.sin(elapsed * 9 + i * 2.3) * 0.08;
      candleGlows[i].scale.setScalar((i === candleGlows.length - 1 ? 4.0 : 1.5) * s);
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
    candleGlow.scale.setScalar(2.2 + Math.sin(elapsed * 11) * 0.22);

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

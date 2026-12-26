import * as THREE from 'three';
import { SKIN_BY_ID } from './config.js';
import { createAdminThangNpcRig } from './adminBoss.js';

// ===== Cấu hình Sảnh Chung (Hub World) =====
export const HUB_CONFIG = {
  islandW: 70,
  islandL: 110,
  plazaW: 42,
  plazaL: 82,
  gateZ: -31,
  gateSpacing: 16,
  daisY: 1.68,
  stairsCount: 6,
  stairsStartZ: -20.6,
  stairsEndZ: -26.6,
  portalRadius: 3.45,
  spawnX: 0,
  spawnZ: 34,
  adminNpcX: 0,
  adminNpcZ: 39.2,
  adminNpcRadius: 0.95,
  rackX: -14.0,
  rackZ: 10.5,
  rackRotY: Math.PI * 0.5,
  billboardY: 24.5,
  billboardZ: -48,
  billboardW: 48,
  billboardH: 15,
  infoBoardW: 28,
  infoBoardH: 17.5,
  westBoardX: -29,
  westBoardY: 14.5,
  eastBoardX: 29,
  eastBoardY: 14.5,
  southBoardZ: 48,
  southBoardY: 17.5,
  sunPosX: 28,
  sunPosY: 34,
  sunPosZ: 22,
};

// ===== Nội dung bảng thông tin Sảnh Chung (chỉnh chữ nhanh tại đây, không cần đụng logic 3D) =====
export const HUB_INFO_BOARD_CONFIG = {
  west: {
    gameTitle: 'AEGIS OF RUINS',
    gameSubtitle: 'Tàn Tích Hộ Thần',
    gameplayLabel: 'Lối chơi:',
    gameplayText:
      'Hành động 3D né & đỡ đòn, phối hợp Vũ khí – Trái Ác Quỷ – Thẻ Chúc Phúc, cày xu mở khóa Kỹ năng & Skin.',
    modesLabel: 'Chế độ hiện có:',
    modesLines: [
      '• Cổng 1: Thị Trấn Đêm Vĩnh Hằng (cốt truyện bí ẩn & 4 kết thúc)',
      '• Cổng 2: Tàn tích hộ thần (25 Màn) (gồm Phó bản Quỷ Nguyệt Quyền & Igris)',
      '• Cổng 3: Boss Admin (Admin Thăng)',
    ],
    // Chừa sẵn khoảng trống tương đương 2–3 dòng ngay dưới mục Chế độ để thêm chế độ mới sau
    extraModeLines: [],
    versionText: 'Phiên bản cập nhật: Update 7.6',
    developerText: 'Nhà Phát Triển: Thăng',
  },
  south: {
    title: 'THÔNG BÁO MỚI',
    headline: 'Update 7.6 — Mở đủ 3 cổng: Thị Trấn Đêm Vĩnh Hằng, Tàn Tích Hộ Thần & Boss Admin',
    // Chừa sẵn khoảng trống bên dưới để cập nhật thêm thông báo sau
    extraLines: [],
  },
};

function seededRandom(seedStart) {
  let s = seedStart >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ===== Texture thủ tục tối ưu cho Sảnh Chung (512×512 lặp mượt) =====
function createWarmGoldBrickTextures(maxAnisotropy) {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d');

  // Mạch vữa nâu sẫm mảnh sắc nét (#6e522d)
  actx.fillStyle = '#6e522d';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = 'rgb(24,24,24)';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = 'rgb(232,232,232)';
  rctx.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 8;
  const rh = size / rows;
  const cw = size / cols;
  const gap = 3;
  // Tông gạch đá sa thạch vàng ấm tự nhiên (phối xen kẽ nhiều sắc độ)
  const shades = ['#d4a85a', '#c49648', '#e0b86b', '#b8893f', '#cca052', '#dab062', '#bf9144'];
  const rand = seededRandom(202509);

  for (let r = 0; r < rows; r++) {
    const ox = r % 2 === 1 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + ox + gap * 0.5;
      const y = r * rh + gap * 0.5;
      const w = cw - gap;
      const h = rh - gap;

      const baseHex = shades[Math.floor(rand() * shades.length)];
      actx.fillStyle = baseHex;
      actx.fillRect(x, y, w, h);

      // Chuyển sắc nhẹ tạo chiều sâu từng viên đá sa thạch
      const grad = actx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, 'rgba(255, 240, 198, 0.16)');
      grad.addColorStop(0.52, 'rgba(255, 232, 180, 0.0)');
      grad.addColorStop(1, 'rgba(92, 60, 22, 0.18)');
      actx.fillStyle = grad;
      actx.fillRect(x, y, w, h);

      // Viền vát cạnh bắt nắng (trên/trái sáng ấm, dưới/phải nâu đậm)
      actx.fillStyle = 'rgba(255, 238, 194, 0.28)';
      actx.fillRect(x, y, w, 2.5);
      actx.fillRect(x, y, 2.5, h);
      actx.fillStyle = 'rgba(84, 54, 20, 0.34)';
      actx.fillRect(x, y + h - 2.5, w, 2.5);
      actx.fillRect(x + w - 2.5, y, 2.5, h);

      // Bump map: mặt viên gạch nổi cao, mép vát xuống rãnh vữa
      const bv = 188 + Math.floor(rand() * 44);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      bctx.strokeStyle = 'rgb(112,112,112)';
      bctx.lineWidth = 3;
      bctx.strokeRect(x + 1, y + 1, w - 2, h - 2);

      // Roughness map (linear): nằm quanh 0.72–0.82 để bắt ánh nắng vàng mịn đẹp
      const rv = 182 + Math.floor(rand() * 28);
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }

  // Hạt khoáng đá li ti & vệt mòn tự nhiên
  for (let i = 0; i < 2400; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const sz = 1 + rand() * 1.5;
    const isLight = rand() > 0.5;
    actx.fillStyle = isLight ? 'rgba(255, 240, 202, 0.12)' : 'rgba(90, 58, 24, 0.13)';
    actx.fillRect(px, py, sz, sz);
    bctx.fillStyle = isLight ? 'rgba(255,255,255,0.14)' : 'rgba(68,68,68,0.15)';
    bctx.fillRect(px, py, sz, sz);
  }

  // Vệt rạn/mòn đá tự nhiên mảnh nhẹ
  actx.strokeStyle = 'rgba(92, 62, 26, 0.28)';
  actx.lineWidth = 1.2;
  for (let i = 0; i < 20; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    actx.beginPath();
    actx.moveTo(cx, cy);
    for (let s = 0; s < 3; s++) {
      cx += (rand() - 0.5) * 32;
      cy += (rand() - 0.5) * 24;
      actx.lineTo(cx, cy);
    }
    actx.stroke();
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 10);
  map.anisotropy = Math.min(4, maxAnisotropy);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 10);
  bumpMap.anisotropy = Math.min(4, maxAnisotropy);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 10);
  roughnessMap.anisotropy = Math.min(4, maxAnisotropy);

  return { map, bumpMap, roughnessMap };
}

function createGateStoneTexture(maxAnisotropy) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(88421);

  ctx.fillStyle = '#8b7e69';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1600; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const sz = 1 + rand() * 3.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(232, 214, 180, 0.14)' : 'rgba(62, 50, 34, 0.18)';
    ctx.fillRect(px, py, sz, sz);
  }
  ctx.strokeStyle = 'rgba(58, 46, 30, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 65, y + (rand() - 0.5) * 45);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createSandTexture(maxAnisotropy) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const rand = seededRandom(55123);

  ctx.fillStyle = '#ebd098';
  ctx.fillRect(0, 0, size, size);

  // Gợn sóng cát dịu tự nhiên đồng bộ nắng vàng
  for (let y = 0; y < size; y += 10) {
    const alpha = 0.06 + 0.04 * Math.sin(y * 0.14);
    ctx.fillStyle = y % 20 === 0 ? `rgba(255,244,210,${alpha + 0.05})` : `rgba(182,138,70,${alpha})`;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const yy = y + Math.sin(x * 0.032 + y * 0.06) * 4.5;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.lineTo(size, y + 8);
    ctx.lineTo(0, y + 8);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,248,224,0.18)' : 'rgba(176,128,62,0.14)';
    ctx.fillRect(rand() * size, rand() * size, 1.8, 1.8);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 12);
  tex.anisotropy = Math.min(4, maxAnisotropy);
  return tex;
}

function createVortexTexture(isInner) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.49);
  if (isInner) {
    rad.addColorStop(0, 'rgba(255, 250, 210, 0.96)');
    rad.addColorStop(0.24, 'rgba(125, 249, 255, 0.9)');
    rad.addColorStop(0.58, 'rgba(24, 148, 245, 0.72)');
    rad.addColorStop(0.88, 'rgba(14, 72, 168, 0.35)');
    rad.addColorStop(1, 'rgba(14, 72, 168, 0)');
  } else {
    rad.addColorStop(0, 'rgba(255, 232, 148, 0.65)');
    rad.addColorStop(0.32, 'rgba(45, 212, 191, 0.72)');
    rad.addColorStop(0.68, 'rgba(37, 99, 235, 0.62)');
    rad.addColorStop(0.92, 'rgba(255, 213, 79, 0.55)');
    rad.addColorStop(1, 'rgba(14, 58, 128, 0)');
  }
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  // Các dải xoắn năng lượng đa lớp
  const arms = isInner ? 6 : 8;
  for (let a = 0; a < arms; a++) {
    const startA = (a / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.04) {
      const r = 18 + t * (size * 0.45);
      const ang = startA + t * (isInner ? -2.9 : 2.35);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle =
      a % 3 === 0
        ? 'rgba(255, 236, 153, 0.62)'
        : isInner
          ? 'rgba(165, 243, 252, 0.72)'
          : 'rgba(56, 189, 248, 0.65)';
    ctx.lineWidth = isInner ? 12 : 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdminVortexTexture(isInner) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.49);
  if (isInner) {
    rad.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
    rad.addColorStop(0.28, 'rgba(255, 255, 255, 0.92)');
    rad.addColorStop(0.55, 'rgba(18, 18, 22, 0.9)');
    rad.addColorStop(0.84, 'rgba(220, 20, 48, 0.65)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    rad.addColorStop(0, 'rgba(12, 12, 14, 0.94)');
    rad.addColorStop(0.35, 'rgba(240, 240, 245, 0.85)');
    rad.addColorStop(0.68, 'rgba(10, 10, 12, 0.92)');
    rad.addColorStop(0.92, 'rgba(255, 32, 64, 0.72)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  }
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  const arms = isInner ? 6 : 8;
  for (let a = 0; a < arms; a++) {
    const startA = (a / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.04) {
      const r = 20 + t * (size * 0.45);
      const ang = startA + t * (isInner ? -3.1 : 2.6);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = a % 3 === 0 ? 'rgba(255, 36, 68, 0.82)' : a % 2 === 0 ? 'rgba(255, 255, 255, 0.88)' : 'rgba(10, 10, 14, 0.92)';
    ctx.lineWidth = isInner ? 12 : 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Ký hiệu "??" đỏ glitch mờ ở lõi xoáy
  if (isInner) {
    ctx.save();
    ctx.font = '900 132px "Be Vietnam Pro", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 32, 64, 0.85)';
    ctx.fillText('??', cx - 6, cy + 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillText('??', cx + 4, cy - 2);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTownVortexTexture(isInner) {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  const rad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.49);
  if (isInner) {
    rad.addColorStop(0, 'rgba(255, 210, 125, 0.92)');
    rad.addColorStop(0.28, 'rgba(217, 136, 42, 0.72)');
    rad.addColorStop(0.58, 'rgba(24, 52, 92, 0.86)');
    rad.addColorStop(0.86, 'rgba(10, 22, 46, 0.94)');
    rad.addColorStop(1, 'rgba(8, 16, 36, 0)');
  } else {
    rad.addColorStop(0, 'rgba(16, 38, 72, 0.92)');
    rad.addColorStop(0.45, 'rgba(42, 86, 138, 0.78)');
    rad.addColorStop(0.75, 'rgba(235, 162, 62, 0.52)');
    rad.addColorStop(1, 'rgba(10, 20, 42, 0)');
  }
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, size, size);

  const arms = isInner ? 5 : 7;
  for (let a = 0; a < arms; a++) {
    const startA = (a / arms) * Math.PI * 2;
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.04) {
      const r = 18 + t * (size * 0.45);
      const ang = startA + t * (isInner ? 2.8 : -2.2);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = a % 2 === 0 ? 'rgba(255, 198, 96, 0.72)' : 'rgba(110, 170, 226, 0.62)';
    ctx.lineWidth = isInner ? 12 : 16;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGateSignTexture(text, isActive, variant = 'normal', maxAnisotropy = 4) {
  const isAdmin = variant === 'admin' || variant === true;
  const isTown = variant === 'town';
  const w = 1024;
  const h = 192;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Nền kính tối mờ bo góc + viền riêng cho từng cổng
  const pad = 12;
  const r = 24;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
  const bg = ctx.createLinearGradient(0, pad, 0, h - pad);
  if (isAdmin) {
    bg.addColorStop(0, 'rgba(10, 10, 14, 0.96)');
    bg.addColorStop(1, 'rgba(24, 6, 12, 0.98)');
  } else if (isTown) {
    bg.addColorStop(0, 'rgba(11, 22, 42, 0.95)');
    bg.addColorStop(1, 'rgba(28, 20, 14, 0.96)');
  } else if (isActive) {
    bg.addColorStop(0, 'rgba(10, 26, 48, 0.9)');
    bg.addColorStop(1, 'rgba(8, 18, 36, 0.95)');
  } else {
    bg.addColorStop(0, 'rgba(24, 28, 38, 0.88)');
    bg.addColorStop(1, 'rgba(14, 18, 26, 0.94)');
  }
  ctx.fillStyle = bg;
  ctx.fill();

  const border = ctx.createLinearGradient(pad, 0, w - pad, 0);
  if (isAdmin) {
    border.addColorStop(0, '#ffffff');
    border.addColorStop(0.5, '#ff2644');
    border.addColorStop(1, '#ffffff');
  } else if (isTown) {
    border.addColorStop(0, '#60a5fa');
    border.addColorStop(0.5, '#f59e0b');
    border.addColorStop(1, '#60a5fa');
  } else if (isActive) {
    border.addColorStop(0, '#38bdf8');
    border.addColorStop(0.5, '#ffd54f');
    border.addColorStop(1, '#38bdf8');
  } else {
    border.addColorStop(0, '#64748b');
    border.addColorStop(0.5, '#94a3b8');
    border.addColorStop(1, '#64748b');
  }
  ctx.strokeStyle = border;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Đường nhấn mảnh bên trong
  ctx.beginPath();
  ctx.roundRect(pad + 10, pad + 10, w - (pad + 10) * 2, h - (pad + 10) * 2, 16);
  ctx.strokeStyle = isAdmin
    ? 'rgba(255,38,68,0.48)'
    : isTown
      ? 'rgba(245,158,11,0.38)'
      : isActive
        ? 'rgba(255,213,79,0.28)'
        : 'rgba(148,163,184,0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = isTown
    ? '800 54px "Be Vietnam Pro", system-ui, -apple-system, sans-serif'
    : isActive
      ? '800 58px "Be Vietnam Pro", system-ui, -apple-system, sans-serif'
      : '800 62px "Be Vietnam Pro", system-ui, -apple-system, sans-serif';
  ctx.shadowColor = isTown ? 'rgba(245,158,11,0.58)' : isActive ? 'rgba(56,189,248,0.65)' : 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = isActive ? 18 : 6;
  ctx.fillStyle = isTown ? '#fef3c7' : isActive ? '#fff8dc' : '#cbd5e1';
  ctx.fillText(text, w * 0.5, h * 0.52);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy || 1));
  return tex;
}

function createSkinLabelTexture(skinName, badgeText, isDefault, maxAnisotropy = 4) {
  const w = 512;
  const h = 156;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 18);
  ctx.fillStyle = 'rgba(11, 18, 32, 0.88)';
  ctx.fill();
  ctx.strokeStyle = isDefault ? '#94a3b8' : '#ffd54f';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Huy hiệu nhỏ trên cùng: MẶC ĐỊNH / DÙNG THỬ
  ctx.beginPath();
  ctx.roundRect(160, 22, 192, 36, 999);
  ctx.fillStyle = isDefault ? 'rgba(100,116,139,0.35)' : 'rgba(255,193,7,0.22)';
  ctx.fill();
  ctx.strokeStyle = isDefault ? 'rgba(203,213,225,0.6)' : 'rgba(255,213,79,0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = isDefault ? '#e2e8f0' : '#ffe082';
  ctx.fillText(badgeText, w * 0.5, 41);

  ctx.font = '800 40px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(skinName, w * 0.5, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy || 1));
  return tex;
}

function createAdminNameplateTexture(maxAnisotropy = 4) {
  const w = 512;
  const h = 132;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 18);
  ctx.fillStyle = 'rgba(12, 13, 20, 0.9)';
  ctx.fill();
  const border = ctx.createLinearGradient(16, 0, w - 16, 0);
  border.addColorStop(0, '#f8fafc');
  border.addColorStop(0.5, '#ff2a48');
  border.addColorStop(1, '#f8fafc');
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 20px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('NHÀ PHÁT TRIỂN · GÓP Ý', w * 0.5, 40);

  ctx.font = '800 42px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Admin Thăng', w * 0.5, 88);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(4, maxAnisotropy || 1));
  return tex;
}

// ===== GLSL SkyDome chân thực + Mây fBM mỏng + Mặt trời vàng ấm =====
function createAtmosphericSkyController(sunDirVec) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDirVec.clone().normalize() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vLocalDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm4(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * noise2(p);
          p = rot * p * 2.04 + vec2(11.3, 7.1);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalDir);
        float h = dir.y;

        // Tông màu bầu trời khí quyển chân thực, cân bằng
        vec3 zenithCol  = vec3(0.247, 0.451, 0.659); // #3f73a8
        vec3 midSkyCol  = vec3(0.525, 0.706, 0.851); // #86b4d9
        vec3 horizonCol = vec3(0.902, 0.816, 0.682); // #e6d0ae
        vec3 hazeCol    = vec3(0.851, 0.804, 0.722); // #d9cdb8

        vec3 sky = mix(horizonCol, midSkyCol, smoothstep(-0.02, 0.28, h));
        sky = mix(sky, zenithCol, smoothstep(0.22, 0.86, h));
        sky = mix(hazeCol, sky, smoothstep(-0.18, 0.04, h));

        // Quầng tán xạ vàng ấm quanh mặt trời + đĩa mặt trời sáng dịu
        float sunDot = max(dot(dir, uSunDir), 0.0);
        vec3 amberGlow = vec3(1.00, 0.78, 0.43);
        sky += amberGlow * (pow(sunDot, 4.5) * 0.22 + pow(sunDot, 22.0) * 0.34);

        // Dải mây tự nhiên bằng fBM mềm nhiều lớp trôi rất chậm
        if (h > 0.01) {
          vec2 cloudUv = dir.xz / (h + 0.18);
          vec2 drift = vec2(uTime * 0.0085, uTime * 0.0038);
          float warp = fbm4(cloudUv * 0.34 + drift * 0.5);
          float n = fbm4(cloudUv * 0.62 + vec2(warp * 0.45, -warp * 0.35) + drift);
          float density = smoothstep(0.50, 0.79, n) * smoothstep(0.01, 0.18, h) * (1.0 - smoothstep(0.58, 0.98, h));

          // Viền sáng vàng ấm ở phía gần mặt trời
          float sunEdge = pow(sunDot, 2.4);
          vec3 cloudShadow = mix(vec3(0.73, 0.80, 0.88), vec3(0.94, 0.88, 0.78), sunEdge * 0.65);
          vec3 cloudLit    = mix(vec3(0.96, 0.96, 0.95), vec3(1.00, 0.86, 0.58), sunEdge * 0.72);
          float lightMix   = smoothstep(0.42, 0.78, n + sunEdge * 0.22);
          vec3 cloudCol    = mix(cloudShadow, cloudLit, lightMix);

          sky = mix(sky, cloudCol, density * 0.68);
        }

        // Đĩa mặt trời mịn + quầng sáng dịu
        float sunCore = smoothstep(0.9984, 0.99965, sunDot);
        float sunHalo = pow(sunDot, 110.0) * 0.52;
        sky += vec3(1.0, 0.91, 0.68) * sunHalo;
        sky = mix(sky, vec3(1.04, 0.97, 0.82), sunCore * 0.95);

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });

  return {
    material,
    update(elapsed) {
      uniforms.uTime.value = elapsed;
    },
  };
}

// ===== Shader biển xanh lam sâu phản sáng mặt trời & hòa sương chân trời =====
function createSunlitOceanController(sunDirVec) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: sunDirVec.clone().normalize() },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    fog: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;

      float waveHeight(vec2 p, float t) {
        float w = 0.0;
        w += sin(p.x * 0.24 + t * 1.15 + cos(p.y * 0.16) * 0.7) * 0.45;
        w += cos(p.y * 0.31 - t * 0.95 + sin(p.x * 0.19) * 0.6) * 0.35;
        w += sin((p.x + p.y) * 0.42 + t * 1.45) * 0.20;
        return w;
      }

      void main() {
        vec2 p = vWorldPos.xz;
        float t = uTime;

        // Normal sóng nhẹ bằng sai phân hữu hạn mượt mà
        float e = 0.35;
        float h0 = waveHeight(p, t);
        float hx = waveHeight(p + vec2(e, 0.0), t);
        float hz = waveHeight(p + vec2(0.0, e), t);
        vec3 n = normalize(vec3((h0 - hx) * 0.28, 1.0, (h0 - hz) * 0.28));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);

        // Xanh lam sâu + nông ngọc nhẹ gần mép đảo
        float dx = max(abs(p.x) - 35.0, 0.0);
        float dz = max(abs(p.y) - 55.0, 0.0);
        float shoreDist = length(vec2(dx, dz));
        float shallow = exp(-shoreDist * 0.085);

        vec3 deepWater    = vec3(0.055, 0.265, 0.445);
        vec3 shallowWater = vec3(0.145, 0.515, 0.625);
        vec3 skyReflect   = vec3(0.62, 0.76, 0.88);
        vec3 col = mix(deepWater, shallowWater, shallow * 0.82);
        col = mix(col, skyReflect, fresnel * 0.42);

        // Ánh nắng vàng phản chiếu lấp lánh nhẹ trên mặt sóng
        vec3 halfVec = normalize(uSunDir + viewDir);
        float specSharp = pow(max(dot(n, halfVec), 0.0), 110.0);
        float specSoft  = pow(max(dot(n, halfVec), 0.0), 18.0);
        col += vec3(1.0, 0.86, 0.56) * (specSharp * 0.85 + specSoft * 0.14);

        // Viền bọt sóng ấm sát bờ đảo
        float foamWave = sin(shoreDist * 1.8 - t * 2.2) * 0.5 + 0.5;
        float shoreFoam = exp(-shoreDist * 0.42) * (0.45 + 0.35 * foamWave);
        col = mix(col, vec3(0.95, 0.94, 0.88), clamp(shoreFoam * 0.55, 0.0, 0.65));

        // Hòa mượt vào sương chân trời #d9cdb8
        float camDist = length(cameraPosition - vWorldPos);
        float fogAmt = 1.0 - exp(-pow(camDist * 0.0046, 2.0));
        col = mix(col, vec3(0.851, 0.804, 0.722), clamp(fogAmt, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return {
    material,
    update(elapsed) {
      uniforms.uTime.value = elapsed;
    },
  };
}

// ===== Tia nắng xiên vàng ấm rất mịn (Additive shader, cực nhẹ FPS) =====
function createSunShaftsController() {
  const uniforms = {
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float across = sin(vUv.x * 3.14159265);
        across = across * across;
        float along = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.14, 1.0, vUv.y));
        float shimmer = 0.86 + 0.14 * sin(uTime * 0.45 + vUv.x * 4.0);
        float alpha = across * along * shimmer * 0.095;
        vec3 warmBeam = mix(vec3(1.0, 0.88, 0.56), vec3(1.0, 0.76, 0.38), 1.0 - vUv.y);
        gl_FragColor = vec4(warmBeam, alpha);
      }
    `,
  });

  return {
    material,
    update(elapsed) {
      uniforms.uTime.value = elapsed;
    },
  };
}

// ===== Bảng LED RGB Cyberpunk "AEGIS OF RUINS" bằng GPU GLSL ShaderMaterial =====
// Vẽ chữ mask 1 lần duy nhất lên Canvas 1024×320 (đúng tỉ lệ 48:15 = 3.2:1, KHÔNG cập nhật mỗi khung hình)
function createCyberpunkBillboardController(maxAnisotropy) {
  const w = 1024;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w * 0.5, h * 0.51);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 128px "Arial Black", "Impact", "Be Vietnam Pro", sans-serif';
  const measured = ctx.measureText('AEGIS OF RUINS').width || 900;
  // Co giãn ĐỒNG ĐỀU để chữ chiếm ~86% bảng, sắc nét, không kéo méo nét chữ
  const fitScale = Math.min((w * 0.88) / measured, (h * 0.78) / 118);
  ctx.scale(fitScale, fitScale);

  // Kênh alpha chứa chữ sắc nét + viền glow mảnh để chữ phát sáng rõ từ xa
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('AEGIS OF RUINS', 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('AEGIS OF RUINS', 0, 0);
  ctx.restore();

  const textTex = new THREE.CanvasTexture(canvas);
  textTex.colorSpace = THREE.SRGBColorSpace;
  textTex.generateMipmaps = true;
  textTex.minFilter = THREE.LinearMipmapLinearFilter;
  textTex.magFilter = THREE.LinearFilter;
  textTex.anisotropy = Math.min(4, maxAnisotropy);
  textTex.needsUpdate = true;

  const uniforms = {
    uMap: { value: textTex },
    uTime: { value: 0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform float uTime;
      varying vec2 vUv;

      vec3 rainbow(float t) {
        return 0.56 + 0.44 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
      }

      void main() {
        float mask = texture2D(uMap, vUv).a;
        vec3 baseBg = vec3(0.028, 0.042, 0.085);
        vec2 d = (vUv - 0.5) * vec2(1.0, 1.5);
        float glowBg = exp(-dot(d, d) * 3.4);
        vec3 bgWave = rainbow(vUv.x * 0.45 - uTime * 0.16);
        vec3 col = baseBg + bgWave * glowBg * 0.18;

        // Sóng màu cầu vồng RGB chạy mượt trên chữ AEGIS OF RUINS
        vec3 rgb = rainbow(vUv.x * 0.9 - uTime * 0.34);
        vec3 textCol = mix(rgb, vec3(1.0), 0.15) * 1.12;
        vec3 haloCol = rgb * 0.55;

        // Glow mềm quanh mép + lõi chữ sắc nét, không đè sọc đen
        col = mix(col, max(col, haloCol), smoothstep(0.04, 0.32, mask) * 0.65);
        col = mix(col, textCol, smoothstep(0.28, 0.72, mask));

        // Lưới LED siêu mịn (~200×60) giảm sáng tối đa 14%, tuyệt đối không tạo sọc đen
        float gx = 1.0 - smoothstep(0.88, 1.0, abs(fract(vUv.x * 200.0) * 2.0 - 1.0));
        float gy = 1.0 - smoothstep(0.86, 1.0, abs(fract(vUv.y * 60.0) * 2.0 - 1.0));
        float grid = mix(0.86, 1.0, gx * gy);
        col *= mix(grid, 1.0, smoothstep(0.3, 0.75, mask) * 0.45);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  return {
    texture: textTex,
    material,
    update(dt) {
      uniforms.uTime.value += dt;
    },
    dispose() {
      material.dispose();
      textTex.dispose();
    },
  };
}

// ===== Controller Sảnh Chung chính =====
export function createHubWorld({ scene, renderer, camera, PlayerClass }) {
  const root = new THREE.Group();
  root.name = 'HubWorldRoot';

  const disposables = {
    geos: [],
    mats: [],
    texs: [],
  };
  let built = false;
  let isHigh = true;

  let skyDomeMesh = null;
  let skyCtrl = null;
  let oceanCtrl = null;
  let sunShaftsCtrl = null;
  let oceanFoamRing = null;
  let vortexOuter = null;
  let vortexInner = null;
  let vortexMotes = null;
  let adminVortexOuter = null;
  let adminVortexInner = null;
  let adminVortexMotes = null;
  let townVortexOuter = null;
  let townVortexInner = null;
  let townVortexMotes = null;
  let gateSigns = [];
  let billboardCtrl = null;
  let billboardNeonMat = null;
  let dummyEntries = []; // { skinId, name, isDefault, group, playerDummy, hitMesh, ringMesh, ringMat, basePos }
  let adminNpcRig = null;
  let adminNpcLabelMesh = null;
  let adminNpcHitMesh = null;
  let raycaster = new THREE.Raycaster();
  let pointerVec = new THREE.Vector2();
  const _tmpVec = new THREE.Vector3();
  let currentPreviewSkinId = null;

  function getMaxAniso() {
    try {
      return Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
    } catch {
      return 1;
    }
  }

  function trackGeo(g) {
    disposables.geos.push(g);
    return g;
  }

  function trackMat(m) {
    disposables.mats.push(m);
    return m;
  }

  function trackTex(t) {
    disposables.texs.push(t);
    return t;
  }

  function makeMat(stdOpts, lowOpts = null) {
    const m = isHigh
      ? new THREE.MeshStandardMaterial(stdOpts)
      : new THREE.MeshLambertMaterial(lowOpts || { color: stdOpts.color, map: stdOpts.map || null });
    return trackMat(m);
  }

  function addMesh(parent, geo, mat, cast = false, receive = true) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = isHigh && cast;
    mesh.receiveShadow = isHigh && receive;
    parent.add(mesh);
    return mesh;
  }

  // ===== Độ cao mặt đất tại Sảnh Chung (bước lên 6 bậc thang vào cổng) =====
  function getGroundHeight(x, z) {
    const C = HUB_CONFIG;
    const gateXs = [-C.gateSpacing, 0, C.gateSpacing];
    for (let i = 0; i < gateXs.length; i++) {
      const gx = gateXs[i];
      if (Math.abs(x - gx) <= 4.3) {
        if (z <= C.stairsEndZ && z >= C.gateZ - 4.5) {
          return C.daisY;
        }
        if (z <= C.stairsStartZ && z > C.stairsEndZ) {
          const t = (C.stairsStartZ - z) / (C.stairsStartZ - C.stairsEndZ);
          const stepIdx = Math.min(C.stairsCount, Math.floor(t * C.stairsCount) + 1);
          return (stepIdx / C.stairsCount) * C.daisY;
        }
      }
    }
    return 0;
  }

  function clampBounds(x, z) {
    const hw = HUB_CONFIG.islandW * 0.5 - 3.6;
    const hl = HUB_CONFIG.islandL * 0.5 - 5.5;
    let cx = THREE.MathUtils.clamp(x, -hw, hw);
    let cz = THREE.MathUtils.clamp(z, HUB_CONFIG.gateZ + 0.6, hl);
    // Không xuyên qua giá trưng bày 3 skin (tính chuẩn xoay trục Y Three.js)
    const dx = cx - HUB_CONFIG.rackX;
    const dz = cz - HUB_CONFIG.rackZ;
    const cosR = Math.cos(HUB_CONFIG.rackRotY);
    const sinR = Math.sin(HUB_CONFIG.rackRotY);
    const lx = dx * cosR - dz * sinR;
    const lz = dx * sinR + dz * cosR;
    const halfW = 4.55;
    const halfD = 1.95;
    if (Math.abs(lx) < halfW && Math.abs(lz) < halfD) {
      const penX = halfW - Math.abs(lx);
      const penZ = halfD - Math.abs(lz);
      let nextLx = lx;
      let nextLz = lz;
      if (penX < penZ) {
        nextLx = lx >= 0 ? halfW : -halfW;
      } else {
        nextLz = lz >= 0 ? halfD : -halfD;
      }
      cx = HUB_CONFIG.rackX + nextLx * cosR + nextLz * sinR;
      cz = HUB_CONFIG.rackZ - nextLx * sinR + nextLz * cosR;
    }
    // Va chạm nhẹ quanh NPC Admin Thăng ở cuối phía Nam
    const ndx = cx - HUB_CONFIG.adminNpcX;
    const ndz = cz - HUB_CONFIG.adminNpcZ;
    const nd = Math.hypot(ndx, ndz);
    if (nd < HUB_CONFIG.adminNpcRadius && nd > 1e-4) {
      cx = HUB_CONFIG.adminNpcX + (ndx / nd) * HUB_CONFIG.adminNpcRadius;
      cz = HUB_CONFIG.adminNpcZ + (ndz / nd) * HUB_CONFIG.adminNpcRadius;
    }
    return { x: cx, z: cz };
  }

  function cameraPull(px, pz, desiredX, desiredZ) {
    const hw = HUB_CONFIG.islandW * 0.5 - 1.5;
    const minZ = HUB_CONFIG.gateZ - 8.0;
    const maxZ = HUB_CONFIG.islandL * 0.5 - 2.0;
    const dx = desiredX - px;
    const dz = desiredZ - pz;
    let t = 1.0;
    if (desiredX < -hw && dx < -1e-4) t = Math.min(t, (-hw - px) / dx);
    if (desiredX > hw && dx > 1e-4) t = Math.min(t, (hw - px) / dx);
    if (desiredZ < minZ && dz < -1e-4) t = Math.min(t, (minZ - pz) / dz);
    if (desiredZ > maxZ && dz > 1e-4) t = Math.min(t, (maxZ - pz) / dz);
    return THREE.MathUtils.clamp(t, 0.3, 1.0);
  }

  // ===== Dựng cổng tròn viền ĐÁ PHIẾN KHỐI THẬT =====
  function buildStoneGate(x, isActive, labelText, gateStoneMat, trimStoneMat, gateVariant = 'normal') {
    const isAdminGate = gateVariant === 'admin';
    const isTownGate = gateVariant === 'town';
    const C = HUB_CONFIG;
    const grp = new THREE.Group();
    grp.position.set(x, 0, C.gateZ);

    // 6 bậc thang đá rộng dẫn lên bệ đá phẳng
    const stepD = (C.stairsStartZ - C.stairsEndZ) / C.stairsCount;
    const stepH = C.daisY / C.stairsCount;
    const stairW = 8.4;
    for (let i = 0; i < C.stairsCount; i++) {
      const h = (i + 1) * stepH;
      const zLocal = C.stairsStartZ - C.gateZ - i * stepD - stepD * 0.5;
      const stepMesh = addMesh(
        grp,
        trackGeo(new THREE.BoxGeometry(stairW, h, stepD + 0.14)),
        i % 2 === 0 ? gateStoneMat : trimStoneMat,
        true,
        true,
      );
      stepMesh.position.set(0, h * 0.5, zLocal);
    }

    // 2 thành lan can đá thấp hai bên bậc thang
    for (const sx of [-1, 1]) {
      const rail = addMesh(
        grp,
        trackGeo(new THREE.BoxGeometry(0.68, C.daisY + 0.52, C.stairsStartZ - C.stairsEndZ + 0.6)),
        trimStoneMat,
        true,
        true,
      );
      rail.position.set(sx * (stairW * 0.5 + 0.28), (C.daisY + 0.52) * 0.5, (C.stairsStartZ + C.stairsEndZ) * 0.5 - C.gateZ);

      // 2 chậu đèn đá dẫn mắt ở chân bậc thang
      const ped = addMesh(grp, trackGeo(new THREE.BoxGeometry(0.92, 1.35, 0.92)), gateStoneMat, true, true);
      ped.position.set(sx * (stairW * 0.5 + 0.42), 0.675, C.stairsStartZ - C.gateZ + 0.45);
      const lampCore = addMesh(
        grp,
        trackGeo(new THREE.OctahedronGeometry(0.32, 0)),
        trackMat(
          new THREE.MeshBasicMaterial({
            color: isAdminGate ? 0xff2644 : isTownGate ? 0xf59e0b : isActive ? 0x7dd3fc : 0x94a3b8,
            toneMapped: false,
          }),
        ),
        false,
        false,
      );
      lampCore.position.set(sx * (stairW * 0.5 + 0.42), 1.62, C.stairsStartZ - C.gateZ + 0.45);
    }

    // Bệ đá cao phẳng dưới chân cổng
    const dais = addMesh(grp, trackGeo(new THREE.BoxGeometry(10.6, C.daisY, 8.8)), gateStoneMat, true, true);
    dais.position.set(0, C.daisY * 0.5, 0.6);

    // 2 bệ trụ đá đỡ chân vòm cổng
    const archCenterY = C.daisY + C.portalRadius + 0.35;
    for (const sx of [-1, 1]) {
      const baseBlock = addMesh(grp, trackGeo(new THREE.BoxGeometry(2.1, 2.2, 2.4)), trimStoneMat, true, true);
      baseBlock.position.set(sx * (C.portalRadius + 0.78), C.daisY + 1.1, 0);
    }

    // Vòm cổng tròn ghép từ 18 khối đá phiến dày vát cạnh (KHÔNG vòng trơn!)
    const blockCount = 18;
    const rand = seededRandom(Math.round((x + 50) * 131));
    const darkSlateMat = makeMat(
      { map: gateStoneMat.map, color: 0x627187, roughness: 0.78, metalness: 0.1 },
      { map: gateStoneMat.map, color: 0x6d7c94 },
    );
    const altSlateMat = makeMat(
      { map: gateStoneMat.map, color: 0x7c8a9e, roughness: 0.82, metalness: 0.08 },
      { map: gateStoneMat.map, color: 0x8694a8 },
    );
    for (let i = 0; i < blockCount; i++) {
      // Xếp kín từ đáy trái vòng qua đỉnh xuống đáy phải
      const angle = (i / (blockCount - 1)) * Math.PI * 1.18 - Math.PI * 0.09;
      const r = C.portalRadius + 0.72 + (rand() - 0.5) * 0.1;
      const isKeystone = i === Math.floor(blockCount / 2) || i === Math.floor(blockCount / 2) - 1;
      const bw = isKeystone ? 1.48 : 1.18 + (rand() - 0.5) * 0.18;
      const bh = isKeystone ? 1.68 : 1.38 + (rand() - 0.5) * 0.22;
      const bd = isKeystone ? 2.25 : 1.85 + (rand() - 0.5) * 0.34;
      const stoneMesh = addMesh(
        grp,
        trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
        i % 2 === 0 ? darkSlateMat : altSlateMat,
        true,
        true,
      );
      stoneMesh.position.set(Math.cos(angle) * r, archCenterY + Math.sin(angle) * r - 0.12, (rand() - 0.5) * 0.12);
      stoneMesh.rotation.z = angle - Math.PI * 0.5;
    }

    // Phiến đá khóa (keystone) chạm khắc nổi bật ngay trên đỉnh vòm
    const keystoneMat = makeMat(
      { map: gateStoneMat.map, color: isActive ? 0x9cb3cf : 0x5c6675, roughness: 0.62, metalness: 0.22 },
      { color: isActive ? 0x9cb3cf : 0x5c6675 },
    );
    const keystone = addMesh(grp, trackGeo(new THREE.BoxGeometry(1.75, 2.2, 2.55)), keystoneMat, true, true);
    keystone.position.set(0, archCenterY + C.portalRadius + 0.92, 0.08);
    if (isActive) {
      const gem = addMesh(
        grp,
        trackGeo(new THREE.OctahedronGeometry(0.45, 0)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xffd54f, toneMapped: false })),
        false,
        false,
      );
      gem.position.set(0, archCenterY + C.portalRadius + 0.92, 1.36);
    }

    // Lòng cổng tròn: xoáy năng lượng đa lớp cho cả 3 cổng (Thị Trấn Đêm / 25 Màn / Boss Admin)
    if (isActive) {
      const outerTex = trackTex(
        isAdminGate
          ? createAdminVortexTexture(false)
          : isTownGate
            ? createTownVortexTexture(false)
            : createVortexTexture(false),
      );
      const innerTex = trackTex(
        isAdminGate
          ? createAdminVortexTexture(true)
          : isTownGate
            ? createTownVortexTexture(true)
            : createVortexTexture(true),
      );
      const outerMesh = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(C.portalRadius + 0.22, 40)),
        trackMat(
          new THREE.MeshBasicMaterial({
            map: outerTex,
            transparent: true,
            opacity: 0.94,
            side: THREE.DoubleSide,
            depthWrite: false,
            toneMapped: false,
          }),
        ),
      );
      outerMesh.position.set(0, archCenterY - 0.12, 0);
      grp.add(outerMesh);

      const innerMesh = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(C.portalRadius * 0.86, 36)),
        trackMat(
          new THREE.MeshBasicMaterial({
            map: innerTex,
            transparent: true,
            opacity: isAdminGate ? 0.92 : 0.88,
            blending: isAdminGate ? THREE.NormalBlending : THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false,
            toneMapped: false,
          }),
        ),
      );
      innerMesh.position.set(0, archCenterY - 0.12, 0.14);
      grp.add(innerMesh);

      // Hạt sáng nhỏ bay lơ lửng quanh miệng cổng (đỏ glitch cho cổng Boss Admin)
      const mCount = isHigh ? 42 : 20;
      const mPos = new Float32Array(mCount * 3);
      for (let i = 0; i < mCount; i++) {
        const a = (i / mCount) * Math.PI * 2;
        const rr = C.portalRadius * (0.72 + (i % 5) * 0.11);
        mPos[i * 3] = Math.cos(a) * rr;
        mPos[i * 3 + 1] = archCenterY + Math.sin(a) * rr;
        mPos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      }
      const mGeo = trackGeo(new THREE.BufferGeometry());
      mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
      const mMat = trackMat(
        new THREE.PointsMaterial({
          color: isAdminGate ? 0xff2644 : isTownGate ? 0xfbbf24 : 0xbff6ff,
          size: isAdminGate ? 0.3 : 0.25,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      const motesMesh = new THREE.Points(mGeo, mMat);
      grp.add(motesMesh);

      if (isAdminGate) {
        adminVortexOuter = outerMesh;
        adminVortexInner = innerMesh;
        adminVortexMotes = motesMesh;
      } else if (isTownGate) {
        townVortexOuter = outerMesh;
        townVortexInner = innerMesh;
        townVortexMotes = motesMesh;
      } else {
        vortexOuter = outerMesh;
        vortexInner = innerMesh;
        vortexMotes = motesMesh;
      }
    } else {
      const sealedMat = makeMat(
        { map: gateStoneMat.map, color: 0x3b4352, roughness: 0.9, metalness: 0.15 },
        { color: 0x3b4352 },
      );
      const slab = addMesh(grp, trackGeo(new THREE.CylinderGeometry(C.portalRadius + 0.1, C.portalRadius + 0.1, 0.95, 24)), sealedMat, true, true);
      slab.rotation.x = Math.PI * 0.5;
      slab.position.set(0, archCenterY - 0.12, 0);

      // Dấu phong ấn chữ X đá sẫm
      const sealBarMat = makeMat({ color: 0x262d38, roughness: 0.72, metalness: 0.35 }, { color: 0x262d38 });
      const bar1 = addMesh(grp, trackGeo(new THREE.BoxGeometry(C.portalRadius * 1.7, 0.42, 1.18)), sealBarMat, false, true);
      bar1.position.set(0, archCenterY - 0.12, 0.08);
      bar1.rotation.z = 0.65;
      const bar2 = addMesh(grp, trackGeo(new THREE.BoxGeometry(C.portalRadius * 1.7, 0.42, 1.18)), sealBarMat, false, true);
      bar2.position.set(0, archCenterY - 0.12, 0.08);
      bar2.rotation.z = -0.65;
    }

    // Bảng chữ bay lơ lửng trên đỉnh cổng (CanvasTexture tiếng Việt sắc nét)
    const signTex = trackTex(createGateSignTexture(labelText, isActive, gateVariant, getMaxAniso()));
    const signW = isTownGate ? 10.6 : isAdminGate ? 8.6 : isActive ? 10.6 : 7.8;
    const signH = isTownGate ? 1.98 : isAdminGate ? 1.68 : isActive ? 2.0 : 1.48;
    const signMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(signW, signH)),
      trackMat(new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })),
    );
    const baseY = archCenterY + C.portalRadius + (isActive ? 3.5 : 2.95);
    signMesh.position.set(0, baseY, 0.6);
    grp.add(signMesh);
    gateSigns.push({ mesh: signMesh, baseY, phase: x * 0.2 });

    root.add(grp);
  }

  // ===== Giá trưng bày dọc gồm 3 Dummy mặc sẵn 3 Skin thật =====
  function buildSkinRack(trimStoneMat) {
    const C = HUB_CONFIG;
    const rackGrp = new THREE.Group();
    rackGrp.position.set(C.rackX, 0, C.rackZ);
    rackGrp.rotation.y = C.rackRotY;

    const woodMat = makeMat({ color: 0x4b3526, roughness: 0.78, metalness: 0.08 }, { color: 0x4b3526 });
    const metalMat = makeMat({ color: 0x2c3442, roughness: 0.42, metalness: 0.78 }, { color: 0x3b4557 });

    // Bệ đá xám nền dài nằm ngang
    const baseDeck = addMesh(rackGrp, trackGeo(new THREE.BoxGeometry(8.6, 0.42, 2.9)), trimStoneMat, true, true);
    baseDeck.position.set(0, 0.21, 0);
    const woodTrim = addMesh(rackGrp, trackGeo(new THREE.BoxGeometry(8.2, 0.14, 2.5)), woodMat, true, true);
    woodTrim.position.set(0, 0.49, 0);

    // Khung gỗ & thanh ngang treo phía sau + 3 đèn rọi ấm dịu
    for (const sx of [-3.9, 3.9]) {
      const post = addMesh(rackGrp, trackGeo(new THREE.BoxGeometry(0.28, 3.55, 0.28)), woodMat, true, true);
      post.position.set(sx, 2.24, -1.05);
    }
    const topBeam = addMesh(rackGrp, trackGeo(new THREE.BoxGeometry(8.2, 0.24, 0.3)), woodMat, true, true);
    topBeam.position.set(0, 3.92, -1.05);

    const skinsOrder = [
      { id: 'knight', badge: 'MẶC ĐỊNH', isDefault: true, lx: -2.65 },
      { id: 'luffy', badge: 'DÙNG THỬ', isDefault: false, lx: 0 },
      { id: 'moon_master', badge: 'DÙNG THỬ', isDefault: false, lx: 2.65 },
    ];

    for (let i = 0; i < skinsOrder.length; i++) {
      const spec = skinsOrder[i];
      const skinMeta = SKIN_BY_ID[spec.id] || { name: spec.id };

      // Bục tròn dưới chân từng Dummy
      const ped = addMesh(rackGrp, trackGeo(new THREE.CylinderGeometry(0.88, 0.98, 0.18, 24)), trimStoneMat, true, true);
      ped.position.set(spec.lx, 0.65, 0.15);

      const ringMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: spec.isDefault ? 0x94a3b8 : 0xffd54f,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          toneMapped: false,
        }),
      );
      const ringMesh = new THREE.Mesh(trackGeo(new THREE.RingGeometry(0.88, 1.06, 28)), ringMat);
      ringMesh.rotation.x = -Math.PI * 0.5;
      ringMesh.position.set(spec.lx, 0.76, 0.15);
      rackGrp.add(ringMesh);

      // Đèn rọi ấm nhỏ trên thanh ngang chiếu xuống từng skin
      const bulb = addMesh(
        rackGrp,
        trackGeo(new THREE.SphereGeometry(0.12, 10, 8)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xffe8a3, toneMapped: false })),
        false,
        false,
      );
      bulb.position.set(spec.lx, 3.74, -0.58);
      const arm = addMesh(rackGrp, trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.55)), metalMat, false, false);
      arm.position.set(spec.lx, 3.84, -0.82);

      // Tái sử dụng đúng PlayerClass để 3 skin sắc nét 100% như nhân vật thật
      const dummyHolder = new THREE.Group();
      dummyHolder.position.set(spec.lx, 0.74, 0.15);
      const dummyPlayer = new PlayerClass(dummyHolder);
      dummyPlayer.x = 0;
      dummyPlayer.z = 0;
      dummyPlayer.yaw = 0;
      dummyPlayer.group.position.set(0, 0, 0);
      dummyPlayer.group.rotation.y = 0;
      dummyPlayer.setGraphicsQuality({ useStandardMaterial: isHigh, shadowsEnabled: isHigh });
      dummyPlayer.setEquippedSlot('sword');
      dummyPlayer.setEquippedSkin(spec.id);
      if (dummyPlayer.shadowDisc) dummyPlayer.shadowDisc.visible = false;
      rackGrp.add(dummyHolder);

      // Nhãn tên + MẶC ĐỊNH / DÙNG THỬ trên đầu từng con dummy
      const lblTex = trackTex(createSkinLabelTexture(skinMeta.name, spec.badge, spec.isDefault, getMaxAniso()));
      const lblMesh = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(2.15, 0.66)),
        trackMat(new THREE.MeshBasicMaterial({ map: lblTex, transparent: true, side: THREE.DoubleSide })),
      );
      lblMesh.position.set(spec.lx, 3.25, 0.15);
      rackGrp.add(lblMesh);

      // Hitbox vô hình để bấm/chạm chọn thử skin trực tiếp
      const hitMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.7, 2.75, 1.5)),
        trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
      );
      hitMesh.position.set(spec.lx, 2.05, 0.15);
      hitMesh.userData.hubSkinId = spec.id;
      rackGrp.add(hitMesh);

      const worldPos = new THREE.Vector3(spec.lx, 0, 0.15);
      worldPos.applyAxisAngle(new THREE.Vector3(0, 1, 0), C.rackRotY);
      worldPos.x += C.rackX;
      worldPos.z += C.rackZ;

      dummyEntries.push({
        skinId: spec.id,
        name: skinMeta.name,
        isDefault: spec.isDefault,
        holder: dummyHolder,
        playerDummy: dummyPlayer,
        hitMesh,
        ringMat,
        lblMesh,
        worldX: worldPos.x,
        worldZ: worldPos.z,
      });
    }

    root.add(rackGrp);
  }

  // ===== Đèn trụ quảng trường, bồn cỏ, cây xanh stylized & ghế đá dọc 2 rìa =====
  function buildPlazaProps(trimStoneMat) {
    const poleMat = makeMat({ color: 0x2a3342, roughness: 0.45, metalness: 0.72 }, { color: 0x2a3342 });
    const grassMat = makeMat({ color: 0x4ca64a, roughness: 0.92, metalness: 0.0 }, { color: 0x4ca64a });
    const trunkMat = makeMat({ color: 0x6b472b, roughness: 0.92, metalness: 0.0 }, { color: 0x6b472b });
    const leafMatA = makeMat({ color: 0x3f9c45, roughness: 0.85, metalness: 0.0 }, { color: 0x3f9c45 });
    const leafMatB = makeMat({ color: 0x57b84f, roughness: 0.82, metalness: 0.0 }, { color: 0x57b84f });
    const lampGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff0b3, toneMapped: false }));

    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.16, 4.6, 8));
    const lampBaseGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.52, 0.68));
    const lampHeadGeo = trackGeo(new THREE.OctahedronGeometry(0.36, 0));
    const bedCurbGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.34, 4.6));
    const bedGrassGeo = trackGeo(new THREE.BoxGeometry(2.7, 0.18, 4.1));
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.3, 8));
    const canopyGeo1 = trackGeo(new THREE.DodecahedronGeometry(1.75, 1));
    const canopyGeo2 = trackGeo(new THREE.DodecahedronGeometry(1.25, 1));
    const benchSeatGeo = trackGeo(new THREE.BoxGeometry(2.6, 0.16, 0.72));
    const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.48, 0.62));

    // Đèn trụ quảng trường đối xứng 2 rìa
    for (const z of [-13, 0, 14, 27]) {
      for (const sx of [-1, 1]) {
        const px = sx * 17.6;
        const base = addMesh(root, lampBaseGeo, trimStoneMat, true, true);
        base.position.set(px, 0.26, z);
        const pole = addMesh(root, poleGeo, poleMat, true, true);
        pole.position.set(px, 2.7, z);
        const bulb = addMesh(root, lampHeadGeo, lampGlowMat, false, false);
        bulb.position.set(px, 5.18, z);
      }
    }

    // Bồn cỏ bo đá & cây xanh tán tròn stylized 2 rìa ngoài (không chắn lối đi!)
    const treeCoords = [
      [-18.2, -6.5],
      [18.2, -6.5],
      [18.2, 7.2],
      [-18.2, 21.0],
      [18.2, 21.0],
      [18.2, 33.5],
      [-18.2, 33.5],
    ];
    for (let i = 0; i < treeCoords.length; i++) {
      const [tx, tz] = treeCoords[i];
      const curb = addMesh(root, bedCurbGeo, trimStoneMat, true, true);
      curb.position.set(tx, 0.17, tz);
      const grass = addMesh(root, bedGrassGeo, grassMat, false, true);
      grass.position.set(tx, 0.36, tz);
      const trunk = addMesh(root, trunkGeo, trunkMat, true, true);
      trunk.position.set(tx, 1.48, tz);
      const c1 = addMesh(root, canopyGeo1, i % 2 === 0 ? leafMatA : leafMatB, true, true);
      c1.position.set(tx, 3.65, tz);
      c1.scale.set(1.05, 0.88, 1.05);
      const c2 = addMesh(root, canopyGeo2, i % 2 === 0 ? leafMatB : leafMatA, true, true);
      c2.position.set(tx + (i % 2 === 0 ? 0.65 : -0.55), 4.55, tz + 0.3);
    }

    // Ghế đá nghỉ đặt đối xứng dọc hành lang phải/trái
    for (const [bx, bz, rotY] of [
      [15.2, 0.0, -Math.PI * 0.5],
      [15.2, 20.5, -Math.PI * 0.5],
      [-15.2, -0.5, Math.PI * 0.5],
    ]) {
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, 0, bz);
      bGrp.rotation.y = rotY;
      const seat = addMesh(bGrp, benchSeatGeo, trimStoneMat, true, true);
      seat.position.set(0, 0.52, 0);
      for (const lx of [-0.95, 0.95]) {
        const leg = addMesh(bGrp, benchLegGeo, trimStoneMat, true, true);
        leg.position.set(lx, 0.24, 0);
      }
      root.add(bGrp);
    }
  }

  // ===== Bảng LED RGB Cyberpunk khổng lồ bay cao phía Bắc =====
  function buildCyberpunkBillboard() {
    const C = HUB_CONFIG;
    const maxAniso = getMaxAniso();
    billboardCtrl = createCyberpunkBillboardController(maxAniso);

    const boardGrp = new THREE.Group();
    boardGrp.position.set(0, C.billboardY, C.billboardZ);

    const frameMat = makeMat({ color: 0x0f1624, roughness: 0.32, metalness: 0.86 }, { color: 0x161f33 });
    const back = addMesh(boardGrp, trackGeo(new THREE.BoxGeometry(C.billboardW + 1.8, C.billboardH + 1.8, 1.35)), frameMat, false, false);
    back.position.set(0, 0, -0.78);

    // Mặt hiển thị LED RGB động bằng GPU GLSL ShaderMaterial
    const screenMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(C.billboardW, C.billboardH)),
      billboardCtrl.material,
    );
    screenMesh.position.set(0, 0, 0.02);
    boardGrp.add(screenMesh);

    // Viền đèn LED neon chạy quanh khung bảng
    billboardNeonMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x00f5ff, toneMapped: false }));
    const hw = C.billboardW * 0.5 + 0.52;
    const hh = C.billboardH * 0.5 + 0.52;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(C.billboardW + 1.4, 0.36, 0.36)), billboardNeonMat);
    topBar.position.set(0, hh, 0.08);
    const botBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(C.billboardW + 1.4, 0.36, 0.36)), billboardNeonMat);
    botBar.position.set(0, -hh, 0.08);
    const leftBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, C.billboardH + 1.4, 0.36)), billboardNeonMat);
    leftBar.position.set(-hw, 0, 0.08);
    const rightBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, C.billboardH + 1.4, 0.36)), billboardNeonMat);
    rightBar.position.set(hw, 0, 0.08);
    boardGrp.add(topBar, botBar, leftBar, rightBar);

    root.add(boardGrp);
  }

  // ===== Hàm vẽ chữ xuống dòng tự động trên Canvas tĩnh =====
  function drawWrappedText(ctx, text, x, startY, maxWidth, lineHeight) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    let line = '';
    let y = startY;
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  function createInfoBoardTexture(kind, maxAnisotropy) {
    const w = 1024;
    const h = 640;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Nền đen sạch + viền mảnh sáng gọn để nổi bật chữ trắng/đỏ từ xa
    ctx.fillStyle = '#080c14';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    if (kind === 'west') {
      const cfg = HUB_INFO_BOARD_CONFIG.west;
      const padX = 56;
      const contentW = w - padX * 2;

      // Phần đầu: tên game cỡ nhỏ + dòng phụ
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 32px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.gameTitle, padX, 46);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.gameSubtitle, padX, 86);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.fillRect(padX, 126, contentW, 2);

      // Phần giữa: Lối chơi & Chế độ hiện có (căn trái gọn gàng)
      let y = 152;
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.gameplayLabel, padX, y);
      y += 38;
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '500 24px "Be Vietnam Pro", "Arial", sans-serif';
      y = drawWrappedText(ctx, cfg.gameplayText, padX, y, contentW, 34);

      y += 22;
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 26px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.modesLabel, padX, y);
      y += 34;
      ctx.fillStyle = '#f1f5f9';
      ctx.font = '500 22px "Be Vietnam Pro", "Arial", sans-serif';
      if (Array.isArray(cfg.modesLines) && cfg.modesLines.length > 0) {
        for (let i = 0; i < cfg.modesLines.length; i++) {
          y = drawWrappedText(ctx, cfg.modesLines[i], padX, y, contentW, 30);
        }
      } else if (cfg.modesText) {
        y = drawWrappedText(ctx, cfg.modesText, padX, y, contentW, 32);
      }

      if (Array.isArray(cfg.extraModeLines) && cfg.extraModeLines.length > 0) {
        y += 8;
        for (let i = 0; i < cfg.extraModeLines.length; i++) {
          y = drawWrappedText(ctx, cfg.extraModeLines[i], padX, y, contentW, 32);
        }
      }

      // (Khoảng trống ~3–4 dòng tự nhiên giữa mục Chế độ và phần chân đỏ)
      // Phần đáy: chữ ĐỎ tươi #ff4d4d in đậm + shadow tối nhẹ
      const footerTop = h - 122;
      ctx.fillStyle = 'rgba(255, 77, 77, 0.28)';
      ctx.fillRect(padX, footerTop - 16, contentW, 2);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = '#ff4d4d';
      ctx.font = '800 28px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.versionText, padX, footerTop);
      ctx.fillText(cfg.developerText, padX, footerTop + 42);
      ctx.restore();
    } else if (kind === 'south') {
      const cfg = HUB_INFO_BOARD_CONFIG.south;
      const padX = 64;
      const contentW = w - padX * 2;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 44px "Be Vietnam Pro", "Arial", sans-serif';
      ctx.fillText(cfg.title, w * 0.5, 68);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.fillRect(padX + 80, 134, contentW - 160, 2);

      let y = 178;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 32px "Be Vietnam Pro", "Arial", sans-serif';
      y = drawWrappedText(ctx, cfg.headline, w * 0.5, y, contentW, 46);

      if (Array.isArray(cfg.extraLines) && cfg.extraLines.length > 0) {
        y += 28;
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 26px "Be Vietnam Pro", "Arial", sans-serif';
        for (let i = 0; i < cfg.extraLines.length; i++) {
          y = drawWrappedText(ctx, cfg.extraLines[i], w * 0.5, y, contentW, 38);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(4, maxAnisotropy);
    tex.needsUpdate = true;
    return tex;
  }

  // ===== 3 bảng thông tin lớn đồng bộ trên hướng Tây, Nam, Đông =====
  function buildInfoBoards() {
    const C = HUB_CONFIG;
    const maxAniso = getMaxAniso();
    const frameMat = makeMat({ color: 0x0f1624, roughness: 0.34, metalness: 0.82 }, { color: 0x161f33 });
    const trimMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xcbd5e1, toneMapped: false }));

    function mountBoard(x, y, z, rotY, faceMat, boardW = C.infoBoardW, boardH = C.infoBoardH) {
      const grp = new THREE.Group();
      grp.position.set(x, y, z);
      grp.rotation.y = rotY;

      const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(boardW + 1.2, boardH + 1.2, 0.9)), frameMat);
      back.position.set(0, 0, -0.5);
      grp.add(back);

      const face = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(boardW, boardH)), faceMat);
      face.position.set(0, 0, 0.02);
      grp.add(face);

      const hw = boardW * 0.5 + 0.34;
      const hh = boardH * 0.5 + 0.34;
      const hBarGeo = trackGeo(new THREE.BoxGeometry(boardW + 0.9, 0.22, 0.22));
      const vBarGeo = trackGeo(new THREE.BoxGeometry(0.22, boardH + 0.9, 0.22));
      const topBar = new THREE.Mesh(hBarGeo, trimMat);
      topBar.position.set(0, hh, 0.06);
      const botBar = new THREE.Mesh(hBarGeo, trimMat);
      botBar.position.set(0, -hh, 0.06);
      const leftBar = new THREE.Mesh(vBarGeo, trimMat);
      leftBar.position.set(-hw, 0, 0.06);
      const rightBar = new THREE.Mesh(vBarGeo, trimMat);
      rightBar.position.set(hw, 0, 0.06);
      grp.add(topBar, botBar, leftBar, rightBar);

      root.add(grp);
    }

    // Hướng Tây: Bảng Giới Thiệu & Thông Tin Chính (quay mặt vào tâm +X)
    const westTex = trackTex(createInfoBoardTexture('west', maxAniso));
    const westMat = trackMat(new THREE.MeshBasicMaterial({ map: westTex, toneMapped: false }));
    mountBoard(C.westBoardX, C.westBoardY, 0, Math.PI * 0.5, westMat);

    // Hướng Nam: Bảng Thông Báo Nhanh (đối diện bảng Bắc, quay mặt vào tâm -Z)
    const southTex = trackTex(createInfoBoardTexture('south', maxAniso));
    const southMat = trackMat(new THREE.MeshBasicMaterial({ map: southTex, toneMapped: false }));
    mountBoard(0, C.southBoardY, C.southBoardZ, Math.PI, southMat);

    // Hướng Đông: Ảnh bìa AEGIS OF RUINS tỉ lệ chuẩn 5:4 (quay mặt vào tâm -X, sáng rõ)
    const eastH = C.infoBoardH;
    const eastW = eastH * 1.25;
    const eastMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x080c14, toneMapped: false }));
    const texLoader = new THREE.TextureLoader();
    const eastTex = trackTex(
      texLoader.load(
        './assets/aegis-cover-east.png',
        (loaded) => {
          if (!built) return;
          loaded.colorSpace = THREE.SRGBColorSpace;
          loaded.generateMipmaps = true;
          loaded.minFilter = THREE.LinearMipmapLinearFilter;
          loaded.magFilter = THREE.LinearFilter;
          loaded.wrapS = THREE.ClampToEdgeWrapping;
          loaded.wrapT = THREE.ClampToEdgeWrapping;
          loaded.anisotropy = Math.min(4, maxAniso);
          loaded.needsUpdate = true;
          eastMat.map = loaded;
          eastMat.color.setHex(0xffffff);
          eastMat.needsUpdate = true;
        },
        undefined,
        () => {
          if (!built) return;
          eastMat.color.setHex(0x0b1220);
          eastMat.needsUpdate = true;
        },
      ),
    );
    eastTex.colorSpace = THREE.SRGBColorSpace;
    mountBoard(C.eastBoardX, C.eastBoardY, 0, -Math.PI * 0.5, eastMat, eastW, eastH);
  }

  // ===== Dựng toàn bộ thế giới Sảnh Chung =====
  function build(qualityId = 'HIGH') {
    if (built) dispose();
    isHigh = qualityId === 'HIGH';
    const C = HUB_CONFIG;
    const maxAniso = getMaxAniso();

    // 1. SkyDome GLSL chân thực (mây fBM mỏng + đĩa mặt trời & quầng nắng vàng ấm)
    const sunDirVec = new THREE.Vector3(C.sunPosX, C.sunPosY, C.sunPosZ).normalize();
    skyCtrl = createAtmosphericSkyController(sunDirVec);
    skyDomeMesh = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(240, 32, 20)),
      trackMat(skyCtrl.material),
    );
    skyDomeMesh.renderOrder = -10;
    skyDomeMesh.frustumCulled = false;
    root.add(skyDomeMesh);

    // 2. Lớp 1 — Trung tâm: Quảng trường ĐÁ SA THẠCH VÀNG ẤM (512×512 + bumpMap + roughnessMap)
    const brickSet = createWarmGoldBrickTextures(maxAniso);
    trackTex(brickSet.map);
    trackTex(brickSet.bumpMap);
    trackTex(brickSet.roughnessMap);

    const plazaMat = makeMat(
      {
        map: brickSet.map,
        bumpMap: brickSet.bumpMap,
        bumpScale: 0.095,
        roughnessMap: brickSet.roughnessMap,
        roughness: 1.0,
        metalness: 0.04,
      },
      { map: brickSet.map, color: 0xffeacc },
    );
    const plaza = addMesh(root, trackGeo(new THREE.BoxGeometry(C.plazaW, 0.8, C.plazaL)), plazaMat, false, true);
    plaza.position.set(0, -0.4, 0);

    // Viền bó vỉa đá sa thạch ấm đồng bộ quanh quảng trường
    const curbMat = makeMat({ color: 0xd4b277, roughness: 0.76, metalness: 0.04 }, { color: 0xd4b277 });
    for (const sx of [-1, 1]) {
      const sideCurb = addMesh(root, trackGeo(new THREE.BoxGeometry(1.15, 0.92, C.plazaL + 2.3)), curbMat, true, true);
      sideCurb.position.set(sx * (C.plazaW * 0.5 + 0.55), -0.34, 0);
    }
    for (const sz of [-1, 1]) {
      const endCurb = addMesh(root, trackGeo(new THREE.BoxGeometry(C.plazaW + 2.3, 0.92, 1.15)), curbMat, true, true);
      endCurb.position.set(0, -0.34, sz * (C.plazaL * 0.5 + 0.55));
    }

    // 3. Lớp 2 — Bãi cát vàng mịn quanh 4 cạnh chữ nhật
    const sandTex = trackTex(createSandTexture(maxAniso));
    const sandMat = makeMat({ map: sandTex, roughness: 0.94, metalness: 0.0 }, { map: sandTex });
    const sandBase = addMesh(root, trackGeo(new THREE.BoxGeometry(C.islandW, 1.6, C.islandL)), sandMat, false, true);
    sandBase.position.set(0, -0.96, 0);

    // 4. Lớp 3 — Vành đá tảng đa diện ven bờ đồng bộ tông ấm
    const rockMat = makeMat({ color: 0x8d7d67, roughness: 0.88, metalness: 0.04 }, { color: 0x8d7d67 });
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1, 1));
    const randRock = seededRandom(4007);
    const hwRock = C.islandW * 0.5;
    const hlRock = C.islandL * 0.5;
    for (let z = -hlRock + 2; z <= hlRock - 2; z += 5.2) {
      for (const sx of [-1, 1]) {
        const rm = addMesh(root, rockGeo, rockMat, true, true);
        const s = 1.9 + randRock() * 2.1;
        rm.position.set(sx * (hwRock - 0.6 + (randRock() - 0.5) * 2.4), -0.95 + randRock() * 0.65, z + (randRock() - 0.5) * 2.0);
        rm.scale.set(s * (0.9 + randRock() * 0.4), s * 0.62, s * (0.8 + randRock() * 0.4));
        rm.rotation.set(randRock() * 0.5, randRock() * Math.PI, randRock() * 0.5);
      }
    }
    for (let x = -hwRock + 4; x <= hwRock - 4; x += 5.4) {
      for (const sz of [-1, 1]) {
        const rm = addMesh(root, rockGeo, rockMat, true, true);
        const s = 1.85 + randRock() * 2.0;
        rm.position.set(x + (randRock() - 0.5) * 2.0, -0.95 + randRock() * 0.65, sz * (hlRock - 0.6 + (randRock() - 0.5) * 2.4));
        rm.scale.set(s * (0.9 + randRock() * 0.4), s * 0.62, s * (0.8 + randRock() * 0.4));
        rm.rotation.set(randRock() * 0.5, randRock() * Math.PI, randRock() * 0.5);
      }
    }

    // 5. Lớp 4 — Biển nước xanh lam sâu shader phản nắng vàng & hòa sương chân trời
    oceanCtrl = createSunlitOceanController(sunDirVec);
    const ocean = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(760, 760)), trackMat(oceanCtrl.material));
    ocean.rotation.x = -Math.PI * 0.5;
    ocean.position.y = -1.35;
    root.add(ocean);

    const foamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfbf2db,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
    );
    oceanFoamRing = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(C.islandW + 6.4, C.islandL + 6.4)), foamMat);
    oceanFoamRing.rotation.x = -Math.PI * 0.5;
    oceanFoamRing.position.y = -1.31;
    root.add(oceanFoamRing);

    // 5b. Tia nắng xiên vàng ấm rất mịn rọi từ hướng mặt trời xuống quảng trường
    sunShaftsCtrl = createSunShaftsController();
    const shaftMat = trackMat(sunShaftsCtrl.material);
    const shaftUp = new THREE.Vector3(0, 1, 0);
    const shaftQuat = new THREE.Quaternion().setFromUnitVectors(shaftUp, sunDirVec);
    const shaftSpecs = [
      { x: 6.5, z: -12.0, w: 12.0, h: 52.0, yaw: 0.15 },
      { x: -7.5, z: -4.0, w: 13.5, h: 54.0, yaw: -0.25 },
      { x: 10.0, z: 10.0, w: 11.5, h: 50.0, yaw: 0.42 },
      { x: -2.0, z: 19.0, w: 13.0, h: 52.0, yaw: -0.18 },
      { x: 13.5, z: -20.0, w: 10.5, h: 48.0, yaw: 0.35 },
    ];
    for (let i = 0; i < shaftSpecs.length; i++) {
      const sp = shaftSpecs[i];
      const rayMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(sp.w, sp.h)), shaftMat);
      rayMesh.position.set(
        sp.x + sunDirVec.x * 16.0,
        sunDirVec.y * 16.0 + 1.5,
        sp.z + sunDirVec.z * 16.0,
      );
      rayMesh.quaternion.copy(shaftQuat);
      rayMesh.rotateY(sp.yaw);
      rayMesh.renderOrder = 4;
      root.add(rayMesh);
    }

    // 6. Vật liệu đá phiến cổng ấm tự nhiên & dựng dãy 3 cổng ngang phía Bắc
    const gateTex = trackTex(createGateStoneTexture(maxAniso));
    const gateStoneMat = makeMat(
      { map: gateTex, color: 0xd4c3a4, roughness: 0.78, metalness: 0.06 },
      { map: gateTex, color: 0xdcccb0 },
    );
    buildStoneGate(-C.gateSpacing, true, 'Thị Trấn Đêm Vĩnh Hằng', gateStoneMat, curbMat, 'town');
    buildStoneGate(0, true, 'Tàn tích hộ thần 25 Màn', gateStoneMat, curbMat);
    buildStoneGate(C.gateSpacing, true, 'Boss Admin', gateStoneMat, curbMat, 'admin');

    // 7. Props 2 rìa quảng trường (đèn, bồn cỏ, cây stylized, ghế đá)
    buildPlazaProps(curbMat);

    // 8. Giá trưng bày ngang 3 Skin (3 dummy thật)
    buildSkinRack(curbMat);

    // 9. Bảng LED RGB Cyberpunk "AEGIS OF RUINS" bay cao phía Bắc
    buildCyberpunkBillboard();

    // 10. 3 bảng thông tin đồng bộ hướng Tây / Nam / Đông
    buildInfoBoards();

    // 11. NPC Admin Thăng ở chính giữa cuối phía Nam Sảnh Chung (quay mặt về hướng Bắc)
    adminNpcRig = createAdminThangNpcRig({ isHigh });
    adminNpcRig.root.position.set(C.adminNpcX, 0, C.adminNpcZ);
    adminNpcRig.root.rotation.y = Math.PI;
    root.add(adminNpcRig.root);

    const npcLabelTex = trackTex(createAdminNameplateTexture(maxAniso));
    adminNpcLabelMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.35, 0.62)),
      trackMat(new THREE.MeshBasicMaterial({ map: npcLabelTex, transparent: true, side: THREE.DoubleSide })),
    );
    adminNpcLabelMesh.position.set(C.adminNpcX, 2.68, C.adminNpcZ);
    root.add(adminNpcLabelMesh);

    adminNpcHitMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 2.4, 1.4)),
      trackMat(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
    );
    adminNpcHitMesh.position.set(C.adminNpcX, 1.2, C.adminNpcZ);
    adminNpcHitMesh.userData.hubNpcId = 'admin_npc';
    root.add(adminNpcHitMesh);

    scene.add(root);
    built = true;
    setPreviewSkinHighlight(currentPreviewSkinId);
  }

  function setPreviewSkinHighlight(skinId) {
    currentPreviewSkinId = skinId || null;
    for (let i = 0; i < dummyEntries.length; i++) {
      const d = dummyEntries[i];
      const active = d.skinId === currentPreviewSkinId;
      d.ringMat.color.setHex(active ? 0x38bdf8 : d.isDefault ? 0x94a3b8 : 0xffd54f);
      d.ringMat.opacity = active ? 0.95 : 0.42;
    }
  }

  function getNearestInteractable(px, pz) {
    const C = HUB_CONFIG;
    // 1. Cổng chính giữa (vào Tàn Tích Hộ Thần)
    const distGate = Math.hypot(px, pz - (C.gateZ + 2.2));
    const autoEnterGate = Math.abs(px) < 2.9 && pz <= C.gateZ + 1.85;
    if (distGate < 8.4 || autoEnterGate) {
      return {
        kind: 'gate',
        autoEnter: autoEnterGate,
        label: 'Vào Tàn Tích Hộ Thần',
      };
    }

    // 1a. Cổng thứ 1 (bên trái): Thị Trấn Đêm Vĩnh Hằng
    const distTownGate = Math.hypot(px + C.gateSpacing, pz - (C.gateZ + 2.2));
    const autoEnterTown = Math.abs(px + C.gateSpacing) < 2.9 && pz <= C.gateZ + 1.85;
    if (distTownGate < 8.4 || autoEnterTown) {
      return {
        kind: 'town_gate',
        autoEnter: autoEnterTown,
        label: 'Vào Thị Trấn Đêm Vĩnh Hằng',
      };
    }

    // 1b. Cổng thứ 3 (bên phải): Boss Admin
    const distAdminGate = Math.hypot(px - C.gateSpacing, pz - (C.gateZ + 2.2));
    const autoEnterAdmin = Math.abs(px - C.gateSpacing) < 2.9 && pz <= C.gateZ + 1.85;
    if (distAdminGate < 8.4 || autoEnterAdmin) {
      return {
        kind: 'admin_gate',
        autoEnter: autoEnterAdmin,
        label: 'Vào Boss Admin',
      };
    }

    // 2. Giá trưng bày 3 skin (ưu tiên con dummy gần nhất)
    let best = null;
    let bestDist = 3.2;
    for (let i = 0; i < dummyEntries.length; i++) {
      const d = dummyEntries[i];
      const dist = Math.hypot(px - d.worldX, pz - d.worldZ);
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          kind: 'skin',
          skinId: d.skinId,
          skinName: d.name,
          label: `Thử Skin · ${d.name}`,
        };
      }
    }
    if (best) return best;

    // 3. NPC Admin Thăng (cuối phía Nam quảng trường, quay mặt về hướng Bắc)
    const distAdminNpc = Math.hypot(px - C.adminNpcX, pz - C.adminNpcZ);
    if (distAdminNpc < 3.7) {
      return {
        kind: 'admin_npc',
        label: 'Nói chuyện · Admin Thăng',
      };
    }
    return null;
  }

  function raycastDummy(ndcX, ndcY) {
    if (!built || dummyEntries.length === 0) return null;
    pointerVec.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerVec, camera);
    const meshes = dummyEntries.map((d) => d.hitMesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;
    const skinId = hits[0].object.userData?.hubSkinId;
    if (!skinId) return null;
    const entry = dummyEntries.find((d) => d.skinId === skinId);
    return entry ? { skinId: entry.skinId, skinName: entry.name } : null;
  }

  function raycastAdminNpc(ndcX, ndcY) {
    if (!built || !adminNpcHitMesh) return false;
    pointerVec.set(ndcX, ndcY);
    raycaster.setFromCamera(pointerVec, camera);
    const hits = raycaster.intersectObject(adminNpcHitMesh, false);
    return hits.length > 0;
  }

  function update(dt, elapsed, playerX = null, playerZ = null) {
    if (!built) return;
    if (skyDomeMesh) {
      skyDomeMesh.position.set(camera.position.x, 0, camera.position.z);
    }
    if (skyCtrl) {
      skyCtrl.update(elapsed);
    }
    if (oceanCtrl) {
      oceanCtrl.update(elapsed);
    }
    if (sunShaftsCtrl) {
      sunShaftsCtrl.update(elapsed);
    }
    if (oceanFoamRing) {
      const sc = 1 + Math.sin(elapsed * 1.4) * 0.015;
      oceanFoamRing.scale.set(sc, sc, 1);
      oceanFoamRing.material.opacity = 0.24 + 0.08 * Math.sin(elapsed * 1.4 + 0.7);
    }
    if (vortexOuter) vortexOuter.rotation.z -= dt * 0.65;
    if (vortexInner) vortexInner.rotation.z += dt * 1.15;
    if (vortexMotes) vortexMotes.rotation.z += dt * 0.25;
    if (adminVortexOuter) adminVortexOuter.rotation.z += dt * 0.95;
    if (adminVortexInner) adminVortexInner.rotation.z -= dt * 1.55;
    if (adminVortexMotes) {
      adminVortexMotes.rotation.z -= dt * 0.55;
      adminVortexMotes.material.opacity = 0.68 + 0.28 * Math.abs(Math.sin(elapsed * 9.0));
    }
    if (townVortexOuter) townVortexOuter.rotation.z -= dt * 0.42;
    if (townVortexInner) townVortexInner.rotation.z += dt * 0.72;
    if (townVortexMotes) {
      townVortexMotes.rotation.z += dt * 0.22;
      townVortexMotes.material.opacity = 0.62 + 0.26 * Math.sin(elapsed * 2.8);
    }
    for (let i = 0; i < gateSigns.length; i++) {
      const gs = gateSigns[i];
      gs.mesh.position.y = gs.baseY + Math.sin(elapsed * 1.5 + gs.phase) * 0.18;
    }
    if (billboardCtrl) billboardCtrl.update(dt);
    if (billboardNeonMat) {
      billboardNeonMat.color.setHSL(((elapsed * 0.18) % 1 + 1) % 1, 0.96, 0.62);
    }
    // Nhịp thở & đung đưa nhẹ cho 3 dummy trên giá trưng bày
    for (let i = 0; i < dummyEntries.length; i++) {
      const d = dummyEntries[i];
      const bob = Math.sin(elapsed * 2.1 + i * 1.1) * 0.025;
      if (d.holder) d.holder.position.y = 0.74 + bob;
      if (d.playerDummy && d.playerDummy.bodyGroup) {
        d.playerDummy.bodyGroup.rotation.y = Math.sin(elapsed * 0.8 + i) * 0.08;
      }
      if (d.lblMesh) {
        d.lblMesh.getWorldPosition(_tmpVec);
        d.lblMesh.lookAt(camera.position.x, _tmpVec.y, camera.position.z);
      }
    }
    if (adminNpcRig) {
      adminNpcRig.update(dt, elapsed, playerX, playerZ);
    }
    if (adminNpcLabelMesh) {
      adminNpcLabelMesh.getWorldPosition(_tmpVec);
      adminNpcLabelMesh.lookAt(camera.position.x, _tmpVec.y, camera.position.z);
    }
  }

  function setQuality(qualityId) {
    if (!built) return;
    const nextHigh = qualityId === 'HIGH';
    if (nextHigh === isHigh) return;
    build(qualityId);
  }

  function dispose() {
    if (adminNpcRig) {
      adminNpcRig.dispose();
      adminNpcRig = null;
    }
    adminNpcLabelMesh = null;
    adminNpcHitMesh = null;
    if (billboardCtrl) {
      billboardCtrl.dispose();
      billboardCtrl = null;
    }
    for (let i = 0; i < dummyEntries.length; i++) {
      const d = dummyEntries[i];
      if (d.playerDummy && typeof d.playerDummy._disposeSkin === 'function') {
        d.playerDummy._disposeSkin();
      }
      if (d.holder) {
        d.holder.traverse((obj) => {
          if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
            else obj.material?.dispose?.();
          }
        });
      }
    }
    dummyEntries = [];
    if (root.parent) root.parent.remove(root);
    while (root.children.length > 0) {
      root.remove(root.children[0]);
    }
    for (let i = 0; i < disposables.geos.length; i++) {
      const g = disposables.geos[i];
      if (g && typeof g.dispose === 'function') g.dispose();
    }
    for (let i = 0; i < disposables.mats.length; i++) {
      const m = disposables.mats[i];
      if (m && typeof m.dispose === 'function') m.dispose();
    }
    for (let i = 0; i < disposables.texs.length; i++) {
      const t = disposables.texs[i];
      if (t && typeof t.dispose === 'function') t.dispose();
    }
    disposables.geos.length = 0;
    disposables.mats.length = 0;
    disposables.texs.length = 0;
    skyDomeMesh = null;
    skyCtrl = null;
    oceanCtrl = null;
    sunShaftsCtrl = null;
    oceanFoamRing = null;
    vortexOuter = null;
    vortexInner = null;
    vortexMotes = null;
    adminVortexOuter = null;
    adminVortexInner = null;
    adminVortexMotes = null;
    townVortexOuter = null;
    townVortexInner = null;
    townVortexMotes = null;
    gateSigns = [];
    billboardNeonMat = null;
    built = false;
  }

  return {
    root,
    build,
    update,
    setQuality,
    clampBounds,
    cameraPull,
    getGroundHeight,
    getNearestInteractable,
    raycastDummy,
    raycastAdminNpc,
    setPreviewSkinHighlight,
    dispose,
  };
}

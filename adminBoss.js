import * as THREE from 'three';
import {
  clampToArena,
  normalizeAngle,
  pointInOrientedBox,
  pointInSector,
  pointOnExpandingRing,
} from './combat.js';

export const ADMIN_BOSS_CONFIG = {
  name: 'Admin Thăng',
  maxHp: 3200,
  arenaRadius: 27.0,
  playerMaxRadius: 25.4,
  scale: 1.9,
  hitRadius: 1.55,
  chestHeight: 3.05,
  pcTriggerRatio: 0.35,
  pcTimerDuration: 7.0,
  pcStunDuration: 2.5,
  endingDuration: 2.8,
  storageBestTimeKey: 'adminBossBestTime',
  storageWinsKey: 'adminBossWins',
  dialogues: {
    start: 'Ồ, dám mò tới đảo của Admin à? Để xem ngươi trụ được mấy giây!',
    phase2: 'Đánh khá đấy… thôi không đùa nữa. Bật ADMIN OVERRIDE!',
    taunts: [
      'Múa rìu qua mắt Admin à?',
      'Đỡ được phát này chưa nhãi?',
      'Không phải lag đâu, trình đấy!',
    ],
    pcSummon: 'Tao sẽ sửa code để xóa mày khỏi trò này!',
    pcBroken: 'Ê khoan!! Code chưa kịp lưu!!',
    ending: 'Đến đây chưa hết đâu, tạm biệt Nhãi Ranh',
  },
};

const _vecTmp = new THREE.Vector3();

function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// ===== Procedural Static CanvasTextures cho Boss Admin Thăng (theo skin tham chiếu) =====

function createArenaStoneTexture(maxAniso = 4) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(88101);

  ctx.fillStyle = '#3b4254';
  ctx.fillRect(0, 0, size, size);

  // Vòng gạch cổ đồng tâm + đường nứt sắc nét để dễ đọc vạch đỏ telegraph
  const cx = size * 0.5;
  const cy = size * 0.5;
  for (let r = 36; r < 260; r += 44) {
    ctx.strokeStyle = 'rgba(20, 24, 34, 0.55)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(130, 146, 178, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(18, 22, 32, 0.42)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
    ctx.lineTo(cx + Math.cos(a) * 255, cy + Math.sin(a) * 255);
    ctx.stroke();
  }

  // Vân đá hạt nhẹ & vài vết nứt cổ
  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 2 + rand() * 8;
    const v = 50 + Math.floor(rand() * 38);
    ctx.fillStyle = `rgba(${v}, ${v + 6}, ${v + 16}, ${0.08 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Vết nứt tối chạy chéo
  ctx.strokeStyle = 'rgba(12, 14, 22, 0.65)';
  for (let i = 0; i < 12; i++) {
    let x = cx + (rand() - 0.5) * 360;
    let y = cy + (rand() - 0.5) * 360;
    let ang = rand() * Math.PI * 2;
    ctx.lineWidth = 1.5 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      ang += (rand() - 0.5) * 0.9;
      x += Math.cos(ang) * (12 + rand() * 16);
      y += Math.sin(ang) * (12 + rand() * 16);
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createAdminOceanTexture(maxAniso = 4) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0f2042');
  grad.addColorStop(0.5, '#19325e');
  grad.addColorStop(1, '#101d3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(160, 210, 255, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 12; y < size; y += 22) {
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const yy = y + Math.sin((x / size) * Math.PI * 2 + y * 0.1) * 4;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function createAdminTorsoTexture() {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = seededRand(4419);

  // Áo trắng nền
  ctx.fillStyle = '#eceef2';
  ctx.fillRect(0, 0, w, h);

  // Vệt nhăn xám nhẹ dưới áo
  ctx.fillStyle = 'rgba(130, 138, 152, 0.25)';
  for (let i = 0; i < 18; i++) {
    ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 14, 24 + rand() * 60);
  }

  // Mảng vẩy mực đen/xám dày đặc bên vai & ngực trái (theo ảnh tham chiếu)
  for (let i = 0; i < 65; i++) {
    const px = w * 0.52 + rand() * w * 0.46;
    const py = rand() * h * 0.85;
    const r = 4 + rand() * 18;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(14, 15, 20, 0.82)' : 'rgba(42, 46, 56, 0.46)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Vết xước mực dọc ở ngực trái
  ctx.strokeStyle = 'rgba(12, 13, 18, 0.78)';
  for (let i = 0; i < 20; i++) {
    const x = w * 0.54 + rand() * w * 0.42;
    const y = rand() * h * 0.65;
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 16, y + 25 + rand() * 55);
    ctx.stroke();
  }

  // Thánh giá nhỏ gothic trên ngực trắng & bên trái
  const drawCross = (cx, cy, s, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(cx - s * 0.16, cy - s, s * 0.32, s * 2);
    ctx.fillRect(cx - s * 0.68, cy - s * 0.35, s * 1.36, s * 0.3);
  };
  drawCross(w * 0.3, h * 0.46, 15, '#181a20');
  drawCross(w * 0.72, h * 0.72, 13, '#101216');
  drawCross(w * 0.24, h * 0.25, 9, '#2e323c');

  // Cà vạt sọc chéo đen - trắng ở giữa ngực
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(w * 0.45, h * 0.12);
  ctx.lineTo(w * 0.55, h * 0.12);
  ctx.lineTo(w * 0.57, h * 0.78);
  ctx.lineTo(w * 0.5, h * 0.9);
  ctx.lineTo(w * 0.43, h * 0.78);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#101216';
  ctx.fillRect(w * 0.4, 0, w * 0.2, h);
  ctx.strokeStyle = '#d4d8e0';
  ctx.lineWidth = 6;
  for (let y = 0; y < h + 40; y += 18) {
    ctx.beginPath();
    ctx.moveTo(w * 0.38, y);
    ctx.lineTo(w * 0.62, y - 16);
    ctx.stroke();
  }
  ctx.restore();

  // Khăn choàng xám đen tua rua hai bên ngực
  const drawScarfSide = (sx) => {
    ctx.fillStyle = '#25272e';
    ctx.fillRect(sx, 0, 34, h * 0.66);
    ctx.fillStyle = '#3b3f4a';
    for (let y = 8; y < h * 0.62; y += 14) {
      ctx.fillRect(sx + 4, y, 26, 4);
    }
    ctx.fillStyle = '#14151a';
    for (let f = 0; f < 6; f++) {
      ctx.fillRect(sx + 2 + f * 5.5, h * 0.66, 3.2, 22 + (f % 2) * 8);
    }
  };
  drawScarfSide(w * 0.17);
  drawScarfSide(w * 0.69);

  // Vòng cổ khăn
  ctx.fillStyle = '#202229';
  ctx.fillRect(w * 0.16, 0, w * 0.68, 36);
  ctx.strokeStyle = '#525766';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, 20);
  ctx.lineTo(w * 0.84, 20);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdminFaceTexture() {
  const w = 512;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Da mặt sáng ấm, độ nét cao 512x512
  const skinGrad = ctx.createLinearGradient(0, 0, 0, h);
  skinGrad.addColorStop(0, '#dfb595');
  skinGrad.addColorStop(0.52, '#f0cbb0');
  skinGrad.addColorStop(1, '#e5b898');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  // Đổ bóng mềm ngay dưới mép băng bịt mắt và tóc mái
  const shadeGrad = ctx.createLinearGradient(0, h * 0.5, 0, h * 0.67);
  shadeGrad.addColorStop(0, 'rgba(92, 50, 38, 0.38)');
  shadeGrad.addColorStop(1, 'rgba(92, 50, 38, 0)');
  ctx.fillStyle = shadeGrad;
  ctx.fillRect(0, h * 0.5, w, h * 0.17);

  // Phần tối dưới băng (dự phòng khi nhìn khe nghiêng)
  ctx.fillStyle = '#d7ac8c';
  ctx.fillRect(0, 0, w, h * 0.36);

  // Má ửng nhẹ hai bên gò má
  const blushL = ctx.createRadialGradient(w * 0.2, h * 0.66, 4, w * 0.2, h * 0.66, 52);
  blushL.addColorStop(0, 'rgba(218, 120, 108, 0.22)');
  blushL.addColorStop(1, 'rgba(218, 120, 108, 0)');
  ctx.fillStyle = blushL;
  ctx.fillRect(0, h * 0.54, w * 0.42, h * 0.26);

  const blushR = ctx.createRadialGradient(w * 0.8, h * 0.66, 4, w * 0.8, h * 0.66, 52);
  blushR.addColorStop(0, 'rgba(218, 120, 108, 0.22)');
  blushR.addColorStop(1, 'rgba(218, 120, 108, 0)');
  ctx.fillStyle = blushR;
  ctx.fillRect(w * 0.58, h * 0.54, w * 0.42, h * 0.26);

  // Họa tiết sọc/ký tự mảnh trên má phải của Boss (bên trái người xem)
  ctx.save();
  ctx.strokeStyle = '#3b161b';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.19, h * 0.57);
  ctx.lineTo(w * 0.19, h * 0.72);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, h * 0.60);
  ctx.lineTo(w * 0.22, h * 0.60);
  ctx.moveTo(w * 0.16, h * 0.645);
  ctx.lineTo(w * 0.22, h * 0.645);
  ctx.moveTo(w * 0.165, h * 0.69);
  ctx.lineTo(w * 0.215, h * 0.69);
  ctx.stroke();
  // Chấm đỏ nhỏ sắc nét cạnh vạch má
  ctx.fillStyle = '#991b2e';
  ctx.beginPath();
  ctx.arc(w * 0.19, h * 0.755, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Sống mũi tối giản kiểu anime
  ctx.strokeStyle = 'rgba(130, 82, 62, 0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.51, h * 0.58);
  ctx.lineTo(w * 0.535, h * 0.63);
  ctx.lineTo(w * 0.505, h * 0.645);
  ctx.stroke();

  // Nụ cười nhếch mép rộng đầy thách thức + khe răng rõ nét
  ctx.save();
  const drawMouthPath = () => {
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.745);
    ctx.quadraticCurveTo(w * 0.49, h * 0.90, w * 0.77, h * 0.70);
    ctx.quadraticCurveTo(w * 0.52, h * 0.745, w * 0.25, h * 0.745);
    ctx.closePath();
  };
  ctx.fillStyle = '#1b0e13';
  drawMouthPath();
  ctx.fill();

  // Cắt vùng miệng để vẽ lưỡi và hàm răng trên/dưới
  drawMouthPath();
  ctx.clip();

  // Ánh lưỡi đỏ sẫm sâu trong khoang miệng
  ctx.fillStyle = '#6c1b29';
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.85, w * 0.17, h * 0.08, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Hàm răng trên trắng sắc nét
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(w * 0.26, h * 0.73);
  ctx.quadraticCurveTo(w * 0.52, h * 0.74, w * 0.76, h * 0.69);
  ctx.quadraticCurveTo(w * 0.53, h * 0.805, w * 0.26, h * 0.775);
  ctx.closePath();
  ctx.fill();

  // Hàm răng dưới thấp thoáng góc cười
  ctx.fillStyle = '#e5e9f0';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, h * 0.835);
  ctx.quadraticCurveTo(w * 0.53, h * 0.855, w * 0.68, h * 0.79);
  ctx.lineTo(w * 0.68, h * 0.86);
  ctx.lineTo(w * 0.34, h * 0.88);
  ctx.closePath();
  ctx.fill();

  // Các kẽ răng dọc rõ ràng + răng nanh nhẹ
  ctx.strokeStyle = '#332229';
  ctx.lineWidth = 3.2;
  const toothXs = [0.34, 0.40, 0.46, 0.52, 0.58, 0.64, 0.70];
  for (let i = 0; i < toothXs.length; i++) {
    const tx = w * toothXs[i];
    ctx.beginPath();
    ctx.moveTo(tx, h * 0.71);
    ctx.lineTo(tx - 2, h * 0.83);
    ctx.stroke();
  }
  ctx.restore();

  // Viền môi trên/dưới sắc nét + khóe cười nhếch
  ctx.strokeStyle = '#1b1116';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.24, h * 0.742);
  ctx.quadraticCurveTo(w * 0.52, h * 0.745, w * 0.775, h * 0.696);
  ctx.stroke();

  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.25, h * 0.745);
  ctx.quadraticCurveTo(w * 0.49, h * 0.90, w * 0.77, h * 0.70);
  ctx.stroke();

  // Nếp khóe miệng & bóng môi dưới
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(65, 30, 32, 0.7)';
  ctx.beginPath();
  ctx.moveTo(w * 0.76, h * 0.688);
  ctx.lineTo(w * 0.81, h * 0.665);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(130, 72, 60, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.42, h * 0.875);
  ctx.quadraticCurveTo(w * 0.5, h * 0.89, w * 0.57, h * 0.865);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdminBlindfoldTexture() {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Nền vải trắng ngà có đổ bóng nếp gấp
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#eef1f6');
  g.addColorStop(0.5, '#fbfcfe');
  g.addColorStop(1, '#d8dde6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Nếp vải băng quấn chồng chéo
  ctx.strokeStyle = 'rgba(100, 108, 124, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.28);
  ctx.quadraticCurveTo(w * 0.45, h * 0.16, w, h * 0.36);
  ctx.moveTo(0, h * 0.68);
  ctx.quadraticCurveTo(w * 0.52, h * 0.82, w, h * 0.62);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(55, 62, 76, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.49);
  ctx.lineTo(w, h * 0.41);
  ctx.stroke();

  // Viền đen trên & dưới giữ nét anime sắc sảo
  ctx.fillStyle = '#181a22';
  ctx.fillRect(0, 0, w, 7);
  ctx.fillRect(0, h - 7, w, 7);

  // Họa tiết vệt ĐỎ THẪM chéo sắc nét (3 vệt chém + sợi mực loang như ảnh mẫu)
  ctx.save();
  ctx.strokeStyle = '#6e0713';
  ctx.lineCap = 'round';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(w * 0.46, h * 0.86);
  ctx.lineTo(w * 0.69, h * 0.14);
  ctx.stroke();

  ctx.strokeStyle = '#be1226';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(w * 0.41, h * 0.78);
  ctx.lineTo(w * 0.61, h * 0.16);
  ctx.moveTo(w * 0.55, h * 0.84);
  ctx.lineTo(w * 0.76, h * 0.22);
  ctx.stroke();

  // Vệt chéo cắt ngang tạo chữ X đỏ rách
  ctx.strokeStyle = '#e11d36';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w * 0.48, h * 0.24);
  ctx.lineTo(w * 0.72, h * 0.72);
  ctx.stroke();

  // Dải mực mảnh bắn chéo
  ctx.strokeStyle = '#47050c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.66);
  ctx.lineTo(w * 0.45, h * 0.36);
  ctx.moveTo(w * 0.71, h * 0.80);
  ctx.lineTo(w * 0.79, h * 0.48);
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAdminLegTexture(side) {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Quần đen
  ctx.fillStyle = '#14161b';
  ctx.fillRect(0, 0, w, h);

  // Vệt sáng vải & dây xích bạc
  ctx.strokeStyle = '#c8d1de';
  ctx.lineWidth = 4;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(8, 38);
  ctx.quadraticCurveTo(w * 0.5, 98, w - 8, 52);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, 86);
  ctx.quadraticCurveTo(w * 0.55, 138, w - 6, 98);
  ctx.stroke();
  ctx.setLineDash([]);

  if (side === 'left') {
    // Ống chân TRÁI của Boss: mặt quỷ/sọ Oni TRẮNG sắc nét
    ctx.fillStyle = '#edf2f7';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.56, 36, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    // Sừng trắng trên trán sọ
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.42);
    ctx.lineTo(w * 0.14, h * 0.26);
    ctx.lineTo(w * 0.4, h * 0.39);
    ctx.moveTo(w * 0.76, h * 0.42);
    ctx.lineTo(w * 0.86, h * 0.26);
    ctx.lineTo(w * 0.6, h * 0.39);
    ctx.fill();
    // Hốc mắt & miệng sọ đen
    ctx.fillStyle = '#14161b';
    ctx.beginPath();
    ctx.ellipse(w * 0.36, h * 0.53, 10, 14, -0.25, 0, Math.PI * 2);
    ctx.ellipse(w * 0.64, h * 0.53, 10, 14, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.66);
    ctx.lineTo(w * 0.66, h * 0.66);
    ctx.lineTo(w * 0.58, h * 0.77);
    ctx.lineTo(w * 0.42, h * 0.77);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#edf2f7';
    for (let t = 0; t < 3; t++) {
      ctx.fillRect(w * 0.4 + t * 10, h * 0.67, 4, 8);
    }
  } else {
    // Ống chân PHẢI của Boss: chữ Nhật dọc trắng 火曜日
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '800 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const chars = ['火', '曜', '日'];
    chars.forEach((ch, idx) => {
      ctx.fillText(ch, w * 0.52, h * 0.46 + idx * 44);
    });
  }

  // Giày thể thao đen viền đế trắng
  ctx.fillStyle = '#0f1116';
  ctx.fillRect(0, h - 42, w, 42);
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(4, h - 14, w - 8, 10);
  ctx.strokeStyle = '#d1d5db';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, h - 36, w - 16, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScytheMarkTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#09090d';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 132px "Be Vietnam Pro", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('??', size * 0.5, size * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCodeMonitorTexture() {
  const w = 256;
  const h = 160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#060a0e';
  ctx.fillRect(0, 0, w, h);

  // Header đỏ cảnh báo
  ctx.fillStyle = '#2d0a12';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillStyle = '#ff4d6d';
  ctx.font = '800 13px monospace';
  ctx.fillText('ADMIN_CONSOLE.exe  [1 HP]', 8, 17);

  // Các dòng code xanh & đỏ
  const lines = [
    { c: '#38ef7d', t: '> override.permissions(ROOT)' },
    { c: '#38ef7d', t: '> target = find("Player")' },
    { c: '#ff4d6d', t: '> DELETE player.entity;' },
    { c: '#ffd166', t: '  compiling patch... 87%' },
    { c: '#ff4d6d', t: '  [WARN] unprotected PC!' },
    { c: '#72efdd', t: '  hit_once() => ABORT()' },
  ];
  ctx.font = '700 12px monospace';
  lines.forEach((ln, i) => {
    ctx.fillStyle = ln.c;
    ctx.fillText(ln.t, 10, 48 + i * 18);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPortalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;

  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cx);
  grad.addColorStop(0, '#000000');
  grad.addColorStop(0.45, '#2b0945');
  grad.addColorStop(0.75, '#b11226');
  grad.addColorStop(0.92, 'rgba(255, 50, 90, 0.55)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(232, 121, 249, 0.85)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 34 + i * 14, a0, a0 + 1.9);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ===== Đấu trường đảo đá giữa đại dương + bầu trời cực quang / tinh vân GPU GLSL =====

export function buildAdminArena({ scene, renderer }) {
  const root = new THREE.Group();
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

  // 1. SkyDome cực quang / tinh vân đa sắc phủ kín 100% bầu trời (radius < camera.far)
  const skyUniforms = {
    uTime: { value: 0 },
  };
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldDir;

        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
          float ang = atan(d.z, d.x);

          // Nền tinh vân vũ trụ tím–xanh–hồng rực rỡ phủ đều toàn vòm trời (KHÔNG khoảng đen cắt ngang)
          vec3 baseBot = vec3(0.24, 0.14, 0.44);
          vec3 baseMid = vec3(0.32, 0.12, 0.48);
          vec3 baseTop = vec3(0.14, 0.08, 0.34);
          vec3 col = mix(baseBot, baseMid, smoothstep(0.0, 0.52, h));
          col = mix(col, baseTop, smoothstep(0.55, 1.0, h));

          // Nhiễu sóng mượt để tạo các dải tinh vân / cực quang xoáy đa lớp
          float s1 = sin(ang * 3.0 + uTime * 0.28 + d.y * 6.0) * 0.5 + 0.5;
          float s2 = sin(ang * 5.0 - uTime * 0.22 + d.y * 8.5 + s1 * 1.4) * 0.5 + 0.5;
          float s3 = sin(ang * 2.0 + uTime * 0.18 - d.y * 4.5 + cos(ang * 3.0)) * 0.5 + 0.5;
          float s4 = sin((d.x + d.z) * 4.5 + d.y * 5.0 - uTime * 0.25) * 0.5 + 0.5;

          vec3 cPurple = vec3(0.62, 0.22, 0.98);
          vec3 cPink   = vec3(0.98, 0.28, 0.72);
          vec3 cCyan   = vec3(0.14, 0.90, 1.00);
          vec3 cGold   = vec3(1.00, 0.80, 0.24);
          vec3 cOrange = vec3(1.00, 0.44, 0.16);
          vec3 cCrimson= vec3(0.92, 0.18, 0.34);

          // Dải cực quang chính phủ rộng từ chân trời đến gần đỉnh trời
          float bandA = smoothstep(0.18, 0.90, sin(d.y * 5.5 + s1 * 2.6 + ang * 1.0 - uTime * 0.32) * 0.5 + 0.5);
          float bandB = smoothstep(0.20, 0.92, sin(d.y * 4.2 - s2 * 2.2 - ang * 2.0 + uTime * 0.26) * 0.5 + 0.5);
          float bandC = smoothstep(0.25, 0.95, sin(d.x * 3.8 + d.z * 3.2 + s3 * 2.4 + uTime * 0.18) * 0.5 + 0.5);

          vec3 ribA = mix(cPurple, cCyan, s1);
          ribA = mix(ribA, cPink, s2 * 0.62);

          vec3 ribB = mix(cOrange, cGold, s3);
          ribB = mix(ribB, cCrimson, (1.0 - s2) * 0.45);

          vec3 ribC = mix(cCyan, cPink, s4);

          col += ribA * bandA * 0.52;
          col += ribB * bandB * 0.42;
          col += ribC * bandC * 0.28;

          // Vầng sáng chân trời hòa mượt không cắt sọc
          float hGlow = exp(-abs(d.y - 0.04) * 3.6);
          col += mix(cPink, cGold, s3) * hGlow * 0.34;

          // Giữ sáng nhẹ ở vùng cực đỉnh để bầu trời không bị lủng đen
          float zenithGlow = smoothstep(0.65, 1.0, h);
          col += mix(cPurple, cCyan, s2) * zenithGlow * 0.24;

          col = clamp(col, vec3(0.0), vec3(1.18));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(220, 48, 28)), skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -100;
  root.add(skyDome);

  // Sao nhỏ tĩnh lấp lánh trên toàn vòm trời
  const starCount = 320;
  const starPos = new Float32Array(starCount * 3);
  const rStar = seededRand(9921);
  for (let i = 0; i < starCount; i++) {
    const theta = rStar() * Math.PI * 2;
    const phi = Math.acos(0.08 + rStar() * 0.92);
    const rr = 195;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rr;
    starPos[i * 3 + 1] = Math.cos(phi) * rr;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rr;
  }
  const starGeo = trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.85,
      transparent: true,
      opacity: 0.9,
      fog: false,
      depthWrite: false,
    }),
  );
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  stars.renderOrder = -99;
  root.add(stars);

  // 2. Mặt đảo đá tròn phẳng (~54m đường kính) có vân đá cổ & vết nứt
  const arenaTex = trackTex(createArenaStoneTexture(maxAniso));
  const arenaMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: arenaTex,
      roughness: 0.82,
      metalness: 0.14,
    }),
  );
  const islandTop = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ADMIN_BOSS_CONFIG.arenaRadius, ADMIN_BOSS_CONFIG.arenaRadius + 1.8, 2.2, 48)),
    arenaMat,
  );
  islandTop.position.y = -1.1;
  islandTop.receiveShadow = true;
  root.add(islandTop);

  // Vòng đá viền sáng mảnh trắng–đỏ để người chơi biết biên đảo
  const rimRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(ADMIN_BOSS_CONFIG.arenaRadius - 0.55, ADMIN_BOSS_CONFIG.arenaRadius - 0.1, 64)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  rimRing.rotation.x = -Math.PI * 0.5;
  rimRing.position.y = 0.03;
  root.add(rimRing);

  // Khối đá tảng & trụ cổ lơ lửng quanh rìa đảo (không chắn đường chạy)
  const floaters = [];
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.3, 4.6, 1.3));
  const rockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2f3d,
      roughness: 0.86,
      metalness: 0.16,
      flatShading: true,
    }),
  );
  const trimMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      toneMapped: false,
    }),
  );
  const rFloat = seededRand(7741);
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + rFloat() * 0.15;
    const dist = ADMIN_BOSS_CONFIG.arenaRadius + 3.2 + rFloat() * 6.5;
    const isPillar = i % 3 === 0;
    const m = new THREE.Mesh(isPillar ? pillarGeo : rockGeo, rockMat);
    const baseY = isPillar ? 2.4 + rFloat() * 3.5 : 0.6 + rFloat() * 5.0;
    m.position.set(Math.cos(ang) * dist, baseY, Math.sin(ang) * dist);
    if (!isPillar) {
      const s = 1.4 + rFloat() * 2.2;
      m.scale.set(s, s * 0.72, s * 0.9);
      m.rotation.set(rFloat(), rFloat(), rFloat());
    } else {
      m.rotation.y = -ang;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.25, 1.45)), trimMat);
      cap.position.y = 2.38;
      m.add(cap);
    }
    root.add(m);
    floaters.push({ mesh: m, baseY, phase: rFloat() * Math.PI * 2, speed: 0.8 + rFloat() * 0.6 });
  }

  // 3. Đại dương phản chiếu bao quanh đảo
  const oceanTex = trackTex(createAdminOceanTexture(maxAniso));
  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: oceanTex,
      color: 0x3b66a8,
      roughness: 0.18,
      metalness: 0.55,
    }),
  );
  const ocean = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(720, 720)), oceanMat);
  ocean.rotation.x = -Math.PI * 0.5;
  ocean.position.y = -1.65;
  root.add(ocean);

  const foamRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(ADMIN_BOSS_CONFIG.arenaRadius + 0.6, ADMIN_BOSS_CONFIG.arenaRadius + 3.2, 64)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  foamRing.rotation.x = -Math.PI * 0.5;
  foamRing.position.y = -1.58;
  root.add(foamRing);

  scene.add(root);

  function update(dt, elapsed, camPos = null) {
    skyUniforms.uTime.value = elapsed;
    if (camPos) {
      skyDome.position.copy(camPos);
      stars.position.copy(camPos);
    }
    stars.rotation.y += dt * 0.008;
    oceanTex.offset.x = (elapsed * 0.025) % 1;
    oceanTex.offset.y = (elapsed * 0.015) % 1;
    const sc = 1 + Math.sin(elapsed * 1.4) * 0.02;
    foamRing.scale.set(sc, sc, 1);
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      f.mesh.position.y = f.baseY + Math.sin(elapsed * f.speed + f.phase) * 0.55;
    }
  }

  function clampBounds(x, z) {
    return clampToArena(x, z, ADMIN_BOSS_CONFIG.playerMaxRadius);
  }

  function cameraPull(px, pz, desiredX, desiredZ) {
    const r = Math.hypot(desiredX, desiredZ);
    const lim = ADMIN_BOSS_CONFIG.arenaRadius + 6.0;
    if (r <= lim) return 1.0;
    return Math.max(0.45, lim / r);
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

  return { root, update, clampBounds, cameraPull, dispose };
}

// ===== Lớp Boss Admin Thăng + Sự kiện "Sửa Code" (Máy Tính Của Admin 1 HP) + Kết thúc bí ẩn =====

export class AdminThangBoss {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.cb = callbacks; // { onDialogue, onPhase2, onPcSummon, onPcTimerUpdate, onPcBroken, onCodeDeleteDefeat, onEndingStart, onEndingComplete, onSound }
    this.isBoss = true;
    this.name = ADMIN_BOSS_CONFIG.name;
    this.maxHp = ADMIN_BOSS_CONFIG.maxHp;
    this.hp = this.maxHp;
    this.hitRadius = ADMIN_BOSS_CONFIG.hitRadius;
    this.chestHeight = ADMIN_BOSS_CONFIG.chestHeight;

    this.x = 0;
    this.z = -11;
    this.y = 0;
    this.yaw = 0;
    this.phase = 1;
    this.state = 'IDLE'; // 'IDLE' | 'CHASE' | 'ATTACK' | 'STUN' | 'PC_EVENT' | 'ENDING' | 'DEAD'
    this.currentAttack = null;
    this.attackTimer = 0;
    this.attackStep = 0;
    this.attackHitApplied = false;
    this.comboStep = 0;
    this.moveQueue = [];
    this.lastMove = '';
    this.recoveryTimer = 0.7;
    this.tauntTimer = 14;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.slowFactor = 1;
    this.burnTicks = 0;
    this.burnTickDmg = 0;
    this.burnTimer = 0;
    this.microShakeTimer = 0;
    this.microShakeAmp = 0;
    this.hitFlashTimer = 0;
    this.elapsed = 0;

    // Trạng thái sự kiện 1 lần ở ~35% HP: Máy Tính Của Admin (1 HP)
    this.pcEventTriggered = false;
    this.pcActive = false;
    this.pcTimer = 0;
    this.pcEntity = {
      isBoss: false,
      isAdminPc: true,
      name: 'Máy Tính Của Admin',
      x: 3.2,
      z: -11.5,
      hitRadius: 1.5,
      chestHeight: 1.8,
      hp: 1,
      maxHp: 1,
      state: 'DEAD',
      dissolving: false,
      takeDamage: (dmg) => this._damagePc(dmg),
      isStunned: () => false,
      enterStun: () => {},
      applySlow: () => {},
      applyBurn: () => {},
      applyKnockback: () => {},
      triggerMicroShake: () => {},
    };

    // Dữ liệu chiêu & boomerang
    this.dashDestX = 0;
    this.dashDestZ = 0;
    this.dashOriginX = 0;
    this.dashOriginZ = 0;
    this.leapStartX = 0;
    this.leapStartZ = 0;
    this.leapTargetX = 0;
    this.leapTargetZ = 0;
    this.shockRadius = 0;
    this.boomDirX = 0;
    this.boomDirZ = 1;
    this.boomDist = 0;
    this.boomReturning = false;
    this.boomHitOut = false;
    this.boomHitBack = false;
    this.cycloneHitCd = 0;
    this.bladeRainSpots = [];
    this.crossLanes = [];
    this.endingTimer = 0;

    this.disposables = { geos: [], mats: [], texs: [] };
    this.flashMats = [];

    this.group = new THREE.Group();
    this.telegraphRoot = new THREE.Group();
    this.hazardRoot = new THREE.Group();
    this.pcGroup = new THREE.Group();
    this.portalGroup = new THREE.Group();
    this.boomerangGroup = new THREE.Group();

    this._buildModel();
    this._buildPcModel();
    this._buildPortalModel();
    this._buildBoomerangModel();

    this.scene.add(this.group);
    this.scene.add(this.telegraphRoot);
    this.scene.add(this.hazardRoot);
    this.scene.add(this.pcGroup);
    this.scene.add(this.portalGroup);
    this.scene.add(this.boomerangGroup);

    this.pcGroup.visible = false;
    this.portalGroup.visible = false;
    this.boomerangGroup.visible = false;

    this.reset();
  }

  _trackGeo(g) {
    this.disposables.geos.push(g);
    return g;
  }

  _trackMat(m, flash = false) {
    this.disposables.mats.push(m);
    if (flash) this.flashMats.push({ mat: m, baseEmissive: m.emissive ? m.emissive.getHex() : 0x000000 });
    return m;
  }

  _trackTex(t) {
    this.disposables.texs.push(t);
    return t;
  }

  _buildScytheMesh(parent, scaleMul = 1.0) {
    const scytheMarkTex = this._trackTex(createScytheMarkTexture());
    const blackMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.42, metalness: 0.55 }));
    const whiteMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.25, metalness: 0.35 }));
    const markMat = this._trackMat(new THREE.MeshBasicMaterial({ map: scytheMarkTex, toneMapped: false }));

    const pivot = new THREE.Group();
    pivot.scale.setScalar(scaleMul);

    // Cán lưỡi hái đen dài
    const shaft = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 3.6, 8)), blackMat);
    shaft.position.y = 0.72;
    pivot.add(shaft);

    // Móc cong trắng ở đuôi cán
    const hookRing = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(0.24, 0.055, 8, 16, Math.PI * 1.45)), whiteMat);
    hookRing.position.set(-0.18, -1.16, 0);
    hookRing.rotation.z = Math.PI * 0.68;
    pivot.add(hookRing);

    // Đầu rìu/lưỡi hái đen lớn có dấu "??" trắng sắc nét
    const headBox = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.95, 0.68, 0.14)), blackMat);
    headBox.position.set(0.18, 2.38, 0);
    pivot.add(headBox);

    const markGeo = this._trackGeo(new THREE.PlaneGeometry(0.76, 0.5));
    const markFront = new THREE.Mesh(markGeo, markMat);
    markFront.position.set(0.18, 2.38, 0.08);
    const markBack = new THREE.Mesh(markGeo, markMat);
    markBack.position.set(0.18, 2.38, -0.08);
    markBack.rotation.y = Math.PI;
    pivot.add(markFront, markBack);

    // Gai đen phía sau đầu rìu
    const spikeGeo = this._trackGeo(new THREE.ConeGeometry(0.16, 0.58, 4));
    const sp1 = new THREE.Mesh(spikeGeo, blackMat);
    sp1.position.set(-0.42, 2.52, 0);
    sp1.rotation.z = Math.PI * 0.58;
    const sp2 = new THREE.Mesh(spikeGeo, blackMat);
    sp2.position.set(-0.36, 2.26, 0);
    sp2.rotation.z = Math.PI * 0.42;
    pivot.add(sp1, sp2);

    // Lưỡi liềm khổng lồ TRẮNG sắc lẹm viền ĐEN
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.45, 2.75);
    bladeShape.quadraticCurveTo(2.0, 2.55, 2.35, 0.35);
    bladeShape.quadraticCurveTo(1.75, 1.35, 0.52, 1.98);
    bladeShape.closePath();
    const bladeGeo = this._trackGeo(
      new THREE.ExtrudeGeometry(bladeShape, { depth: 0.08, bevelEnabled: false }),
    );
    const whiteBlade = new THREE.Mesh(bladeGeo, whiteMat);
    whiteBlade.position.z = -0.04;
    pivot.add(whiteBlade);

    // Sống lưng đen viền ngoài lưỡi hái
    const spineShape = new THREE.Shape();
    spineShape.moveTo(0.45, 2.76);
    spineShape.quadraticCurveTo(2.12, 2.6, 2.42, 0.3);
    spineShape.quadraticCurveTo(1.98, 2.1, 0.48, 2.42);
    spineShape.closePath();
    const spineGeo = this._trackGeo(
      new THREE.ExtrudeGeometry(spineShape, { depth: 0.11, bevelEnabled: false }),
    );
    const blackSpine = new THREE.Mesh(spineGeo, blackMat);
    blackSpine.position.z = -0.055;
    pivot.add(blackSpine);

    parent.add(pivot);
    return pivot;
  }

  _buildModel() {
    const s = ADMIN_BOSS_CONFIG.scale;
    this.modelRoot = new THREE.Group();
    this.modelRoot.scale.setScalar(s);
    this.group.add(this.modelRoot);

    const torsoTex = this._trackTex(createAdminTorsoTexture());
    const faceTex = this._trackTex(createAdminFaceTexture());
    const blindfoldTex = this._trackTex(createAdminBlindfoldTexture());
    const legLeftTex = this._trackTex(createAdminLegTexture('left'));
    const legRightTex = this._trackTex(createAdminLegTexture('right'));

    const shirtMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xe6e9f0, roughness: 0.65, metalness: 0.05 }), true);
    const torsoFrontMat = this._trackMat(new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.62, metalness: 0.06 }), true);
    const darkPantsMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x16181f, roughness: 0.72, metalness: 0.1 }), true);
    const scarfMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x22242d, roughness: 0.88, metalness: 0.04 }), true);
    const skinMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xebbda0, roughness: 0.68 }), true);
    const faceMat = this._trackMat(new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62 }));
    const blindfoldSideMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xeef1f5, roughness: 0.78 }));
    const blindfoldFrontMat = this._trackMat(new THREE.MeshStandardMaterial({ map: blindfoldTex, roughness: 0.72 }));
    const hairMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x0f1016, roughness: 0.62, metalness: 0.12 }));
    const hairAltMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.56, metalness: 0.14 }));
    const redHairMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xb31424, emissive: 0x3b050b, emissiveIntensity: 0.32, roughness: 0.52 }));
    const goldMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xffd056, roughness: 0.24, metalness: 0.86 }));
    const metalMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.3, metalness: 0.8 }));

    // Bóng tròn dưới chân
    const shadowDisc = new THREE.Mesh(
      this._trackGeo(new THREE.CircleGeometry(1.45, 24)),
      this._trackMat(new THREE.MeshBasicMaterial({ color: 0x05060a, transparent: true, opacity: 0.45, depthWrite: false })),
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.y = 0.03;
    this.group.add(shadowDisc);

    // Vòng aura Phase 2 (ADMIN OVERRIDE) dưới chân
    this.auraRing = new THREE.Mesh(
      this._trackGeo(new THREE.RingGeometry(1.55, 2.25, 36)),
      this._trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xff1e42,
          transparent: true,
          opacity: 0.8,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.auraRing.rotation.x = -Math.PI * 0.5;
    this.auraRing.position.y = 0.06;
    this.auraRing.visible = false;
    this.group.add(this.auraRing);

    this.auraRingWhite = new THREE.Mesh(
      this._trackGeo(new THREE.RingGeometry(2.2, 2.48, 36)),
      this._trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf8fafc,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.auraRingWhite.rotation.x = -Math.PI * 0.5;
    this.auraRingWhite.position.y = 0.08;
    this.auraRingWhite.visible = false;
    this.group.add(this.auraRingWhite);

    // Chân trái (có sọ quỷ oni trắng)
    this.leftLegPivot = new THREE.Group();
    this.leftLegPivot.position.set(0.19, 0.72, 0);
    const leftLegMat = this._trackMat(new THREE.MeshStandardMaterial({ map: legLeftTex, roughness: 0.7 }));
    const leftLeg = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.32, 0.72, 0.34)),
      [darkPantsMat, darkPantsMat, darkPantsMat, darkPantsMat, leftLegMat, darkPantsMat],
    );
    leftLeg.position.y = -0.36;
    this.leftLegPivot.add(leftLeg);
    this.modelRoot.add(this.leftLegPivot);

    // Chân phải (chữ Nhật dọc 火曜日)
    this.rightLegPivot = new THREE.Group();
    this.rightLegPivot.position.set(-0.19, 0.72, 0);
    const rightLegMat = this._trackMat(new THREE.MeshStandardMaterial({ map: legRightTex, roughness: 0.7 }));
    const rightLeg = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.32, 0.72, 0.34)),
      [darkPantsMat, darkPantsMat, darkPantsMat, darkPantsMat, rightLegMat, darkPantsMat],
    );
    rightLeg.position.y = -0.36;
    this.rightLegPivot.add(rightLeg);
    this.modelRoot.add(this.rightLegPivot);

    // Thân áo trắng vẩy mực + khăn tua rua + cà vạt sọc đen trắng
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 0.72, 0);
    const torsoMesh = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.74, 0.78, 0.42)),
      [shirtMat, shirtMat, shirtMat, shirtMat, torsoFrontMat, shirtMat],
    );
    torsoMesh.position.y = 0.39;
    this.torsoPivot.add(torsoMesh);

    // Khăn cổ 3D phồng nhẹ + 2 vạt đuôi đung đưa theo nhịp thở
    const scarfCollar = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.78, 0.13, 0.46)), scarfMat);
    scarfCollar.position.set(0, 0.74, 0.01);
    this.torsoPivot.add(scarfCollar);

    this.scarfTailPivot = new THREE.Group();
    this.scarfTailPivot.position.set(0, 0.72, 0.24);
    const tailL = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.11, 0.44, 0.045)), scarfMat);
    tailL.position.set(-0.19, -0.22, 0);
    tailL.rotation.z = 0.06;
    const tailR = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.12, 0.38, 0.045)), scarfMat);
    tailR.position.set(0.19, -0.19, 0.01);
    tailR.rotation.z = -0.08;
    const backRibbon = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.045)), blindfoldSideMat);
    backRibbon.position.set(0.18, -0.16, -0.49);
    backRibbon.rotation.set(0.26, 0, -0.24);
    this.scarfTailPivot.add(tailL, tailR, backRibbon);
    this.torsoPivot.add(this.scarfTailPivot);

    // Đầu + tóc anime/Roblox nhiều lớp bồng bềnh + băng vải 3D + nụ cười nhếch + khuyên tai vàng
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.0, 0);
    const headMesh = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.43)),
      [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat],
    );
    this.headGroup.add(headMesh);

    // Băng bịt mắt vải TRẮNG 3D hơi phồng nổi ôm vòng quanh đầu + vệt đỏ chéo sắc nét
    const blindfoldWrap = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.495, 0.145, 0.478)),
      [blindfoldSideMat, blindfoldSideMat, blindfoldSideMat, blindfoldSideMat, blindfoldFrontMat, blindfoldSideMat],
    );
    blindfoldWrap.position.set(0, 0.032, 0.008);
    blindfoldWrap.rotation.z = -0.035;
    this.headGroup.add(blindfoldWrap);

    // Lớp nếp vải quấn đè nghiêng giúp băng có độ dày thật
    const blindfoldFold = new THREE.Mesh(
      this._trackGeo(new THREE.BoxGeometry(0.506, 0.052, 0.486)),
      blindfoldSideMat,
    );
    blindfoldFold.position.set(0, 0.068, 0.01);
    blindfoldFold.rotation.z = 0.065;
    this.headGroup.add(blindfoldFold);

    // Nút thắt đuôi băng vải trắng rủ xuống gáy bên trái Boss
    const knotTail1 = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.065, 0.24, 0.028)), blindfoldSideMat);
    knotTail1.position.set(0.24, -0.06, -0.2);
    knotTail1.rotation.set(0.28, 0.2, 0.34);
    const knotTail2 = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.055, 0.18, 0.028)), blindfoldSideMat);
    knotTail2.position.set(0.21, -0.09, -0.23);
    knotTail2.rotation.set(0.36, -0.1, 0.18);
    this.headGroup.add(knotTail1, knotTail2);

    // Tóc anime/Roblox nhiều lớp bồng bềnh ôm sát đầu (bỏ kiểu hộp vuông cắm 4 chóp cứng)
    const hairCrownGeo = this._trackGeo(new THREE.SphereGeometry(0.305, 16, 12));
    const hairCrown = new THREE.Mesh(hairCrownGeo, hairMat);
    hairCrown.scale.set(1.06, 0.78, 1.05);
    hairCrown.position.set(0, 0.165, -0.035);
    this.headGroup.add(hairCrown);

    // Đệm tóc gáy ôm sau đầu
    const hairBackPad = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.49, 0.34, 0.22)), hairMat);
    hairBackPad.position.set(0, 0.05, -0.175);
    this.headGroup.add(hairBackPad);

    // Hình khối lọn tóc nhọn vát dẹt tự nhiên (tapered lock)
    const lockGeo = this._trackGeo(new THREE.ConeGeometry(0.095, 0.32, 4));
    lockGeo.rotateX(Math.PI); // Chóp nhọn chúc xuống cho mái/mai, xoay lên cho đỉnh đầu
    const addHairLock = (x, y, z, rx, ry, rz, sx, sy, sz, mat = hairMat) => {
      const m = new THREE.Mesh(lockGeo, mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.set(sx, sy, sz);
      this.headGroup.add(m);
    };

    // Lớp tóc mái xéo dài phủ kín trán và liếm nhẹ lên mép trên băng bịt mắt
    addHairLock(-0.18, 0.145, 0.215, 0.18, 0.2, 0.24, 0.95, 0.92, 0.45, hairMat);
    addHairLock(-0.09, 0.155, 0.232, 0.14, 0.08, 0.16, 0.9, 1.02, 0.46, hairAltMat);
    addHairLock(0.01, 0.145, 0.238, 0.12, -0.04, 0.12, 1.02, 1.06, 0.48, hairMat);
    addHairLock(0.11, 0.152, 0.23, 0.14, -0.15, -0.14, 0.92, 0.98, 0.45, hairAltMat);
    addHairLock(0.19, 0.14, 0.212, 0.16, -0.24, -0.22, 0.88, 0.9, 0.44, hairMat);

    // Lọn tóc ĐỎ ĐẬM hòa tự nhiên vào phần mái bên phải Boss (bên trái người xem như ảnh mẫu)
    addHairLock(-0.16, 0.12, 0.228, 0.18, 0.18, 0.28, 0.62, 1.08, 0.42, redHairMat);
    addHairLock(-0.235, 0.075, 0.185, 0.12, 0.42, 0.18, 0.5, 0.95, 0.36, redHairMat);

    // Hai lọn tóc mai dài nhọn ôm gọn hai bên má
    addHairLock(-0.248, 0.01, 0.11, 0.12, 0.25, 0.14, 0.72, 1.18, 0.42, hairMat);
    addHairLock(-0.262, 0.06, -0.01, 0.04, 0.32, 0.22, 0.78, 1.02, 0.44, hairAltMat);
    addHairLock(0.248, 0.01, 0.11, 0.12, -0.25, -0.14, 0.72, 1.18, 0.42, hairMat);
    addHairLock(0.262, 0.06, -0.01, 0.04, -0.32, -0.22, 0.78, 1.02, 0.44, hairAltMat);

    // Gai đỉnh đầu & lớp mái vương nghiêng nhiều tầng (tự nhiên, có độ dày và bóng đổ)
    addHairLock(-0.22, 0.33, 0.03, -0.18, 0.2, 2.55, 0.95, 0.92, 0.55, hairAltMat);
    addHairLock(-0.11, 0.38, 0.08, 0.16, 0.12, 2.88, 1.05, 0.98, 0.58, hairMat);
    addHairLock(0.03, 0.39, 0.02, -0.22, -0.15, -2.92, 1.1, 1.05, 0.62, hairAltMat);
    addHairLock(0.16, 0.36, 0.06, 0.12, -0.2, -2.68, 0.98, 0.96, 0.56, hairMat);
    addHairLock(0.24, 0.31, -0.04, -0.24, -0.35, -2.38, 0.92, 0.9, 0.52, hairAltMat);

    // Gai lớp sau & gáy dày dặn bồng bềnh
    addHairLock(-0.17, 0.28, -0.18, -0.82, 0.3, 2.75, 1.0, 1.02, 0.56, hairMat);
    addHairLock(0.0, 0.30, -0.22, -0.92, 0.0, 3.08, 1.14, 1.08, 0.6, hairAltMat);
    addHairLock(0.18, 0.28, -0.18, -0.82, -0.3, -2.75, 1.0, 1.02, 0.56, hairMat);
    addHairLock(-0.16, 0.02, -0.24, 0.42, 0.25, 0.16, 0.92, 1.08, 0.5, hairMat);
    addHairLock(0.0, -0.01, -0.255, 0.45, 0.0, 0.0, 1.05, 1.12, 0.52, hairAltMat);
    addHairLock(0.16, 0.02, -0.24, 0.42, -0.25, -0.16, 0.92, 1.08, 0.5, hairMat);

    // Khuyên tai vàng đung đưa bên trái Boss
    this.earringPivot = new THREE.Group();
    this.earringPivot.position.set(0.245, -0.075, 0.03);
    const earRingLoop = new THREE.Mesh(this._trackGeo(new THREE.TorusGeometry(0.026, 0.008, 6, 12)), goldMat);
    earRingLoop.position.y = -0.022;
    const earGem = new THREE.Mesh(this._trackGeo(new THREE.OctahedronGeometry(0.044, 0)), goldMat);
    earGem.position.y = -0.085;
    earGem.scale.set(0.85, 1.25, 0.65);
    this.earringPivot.add(earRingLoop, earGem);
    this.headGroup.add(this.earringPivot);

    this.torsoPivot.add(this.headGroup);

    // Tay trái giữ thăng bằng hơi mở ra tự nhiên
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(0.51, 0.66, 0);
    const leftArm = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.28, 0.68, 0.3)), shirtMat);
    leftArm.position.y = -0.26;
    const leftHand = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.26, 0.16, 0.26)), skinMat);
    leftHand.position.y = -0.64;
    this.leftArmPivot.add(leftArm, leftHand);
    this.torsoPivot.add(this.leftArmPivot);

    // Tay phải có khớp khuỷu gập (rightForearmPivot) + vòng đinh đen + LƯỠI HÁI "??" vươn lên cao qua vai phải
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(-0.50, 0.66, 0);
    const rightUpperArm = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.3)), shirtMat);
    rightUpperArm.position.y = -0.14;

    // Vòng băng đinh đen trên bắp tay phải
    const cuff = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.32, 0.13, 0.34)), darkPantsMat);
    cuff.position.y = -0.14;
    this.rightArmPivot.add(rightUpperArm, cuff);
    for (let i = 0; i < 4; i++) {
      const stud = new THREE.Mesh(this._trackGeo(new THREE.ConeGeometry(0.032, 0.09, 4)), metalMat);
      stud.position.set(-0.18, -0.14, -0.1 + i * 0.067);
      stud.rotation.z = Math.PI * 0.5;
      this.rightArmPivot.add(stud);
    }

    // Khớp khuỷu tay phải (để gập tay đưa lưỡi hái lên cao rõ nét, KHÔNG cắt ngang ngực)
    this.rightForearmPivot = new THREE.Group();
    this.rightForearmPivot.position.set(0, -0.34, 0);
    const rightForearm = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.27, 0.33, 0.29)), shirtMat);
    rightForearm.position.y = -0.14;
    const rightHand = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.25, 0.15, 0.25)), skinMat);
    rightHand.position.y = -0.33;

    // Gắn lưỡi hái vào bàn tay phải, vươn chếch lên cao và ra ngoài qua vai phải (-X, +Y, -Z)
    this.handScythe = new THREE.Group();
    this.handScythe.position.set(-0.05, -0.32, 0.04);
    this.handScythe.rotation.set(0.72, Math.PI, -0.55);
    this._buildScytheMesh(this.handScythe, 0.66);

    this.rightForearmPivot.add(rightForearm, rightHand, this.handScythe);
    this.rightArmPivot.add(this.rightForearmPivot);
    this.torsoPivot.add(this.rightArmPivot);

    // Tư thế chiến đấu mặc định ngầu (không đứng đơ buông thẳng tay)
    this._applyCombatRestPose(0, 0);

    this.modelRoot.add(this.torsoPivot);
  }

  _applyCombatRestPose(breath = 0, stride = 0) {
    this.torsoPivot.position.y = 0.72 + breath * 0.028;
    this.torsoPivot.rotation.set(0.05 + breath * 0.015, 0.26, 0);
    this.headGroup.rotation.set(-0.03 - breath * 0.018, -0.22, 0.02 * Math.sin(this.elapsed * 1.3));
    this.rightArmPivot.rotation.set(-0.22 + stride * 0.16, 0, -0.38 - breath * 0.035);
    if (this.rightForearmPivot) {
      this.rightForearmPivot.rotation.set(-0.88 - breath * 0.04, 0, -0.14);
    }
    this.leftArmPivot.rotation.set(-0.18 - stride * 0.24, 0, 0.28 + breath * 0.03);
    if (this.earringPivot) {
      this.earringPivot.rotation.set(Math.sin(this.elapsed * 2.8) * 0.08, 0, 0.1 + Math.sin(this.elapsed * 2.1) * 0.14);
    }
    if (this.scarfTailPivot) {
      this.scarfTailPivot.rotation.x = 0.08 + Math.sin(this.elapsed * 2.4) * 0.06 + Math.abs(stride) * 0.18;
    }
  }

  _buildPcModel() {
    const tex = this._trackTex(createCodeMonitorTexture());
    const bodyMat = this._trackMat(new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.45, metalness: 0.6 }));
    const screenMat = this._trackMat(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    const glowMat = this._trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38ef7d,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      }),
    );

    const deskBase = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(1.1, 1.35, 0.25, 16)), bodyMat);
    deskBase.position.y = 0.12;
    const stand = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(0.28, 1.2, 0.28)), bodyMat);
    stand.position.y = 0.85;
    const monitor = new THREE.Mesh(this._trackGeo(new THREE.BoxGeometry(2.4, 1.5, 0.18)), bodyMat);
    monitor.position.set(0, 1.75, 0);
    const screenF = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(2.18, 1.32)), screenMat);
    screenF.position.set(0, 1.75, 0.1);
    const screenB = new THREE.Mesh(this._trackGeo(new THREE.PlaneGeometry(2.18, 1.32)), screenMat);
    screenB.position.set(0, 1.75, -0.1);
    screenB.rotation.y = Math.PI;

    this.pcRing = new THREE.Mesh(this._trackGeo(new THREE.RingGeometry(1.35, 1.75, 32)), glowMat);
    this.pcRing.rotation.x = -Math.PI * 0.5;
    this.pcRing.position.y = 0.08;

    this.pcGroup.add(deskBase, stand, monitor, screenF, screenB, this.pcRing);
  }

  _buildPortalModel() {
    const tex = this._trackTex(createPortalTexture());
    this.portalOuter = new THREE.Mesh(
      this._trackGeo(new THREE.CircleGeometry(3.6, 36)),
      this._trackMat(
        new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        }),
      ),
    );
    this.portalOuter.rotation.x = -Math.PI * 0.5;
    this.portalOuter.position.y = 0.12;

    this.portalTorus = new THREE.Mesh(
      this._trackGeo(new THREE.TorusGeometry(3.3, 0.22, 10, 36)),
      this._trackMat(new THREE.MeshBasicMaterial({ color: 0xe879f9, toneMapped: false })),
    );
    this.portalTorus.rotation.x = -Math.PI * 0.5;
    this.portalTorus.position.y = 0.2;

    this.portalGroup.add(this.portalOuter, this.portalTorus);
  }

  _buildBoomerangModel() {
    this._buildScytheMesh(this.boomerangGroup, 1.18);
  }

  reset() {
    this.hp = this.maxHp;
    this.phase = 1;
    this.x = 0;
    this.z = -11;
    this.y = 0;
    this.yaw = 0;
    this.state = 'CHASE';
    this.currentAttack = null;
    this.attackTimer = 0;
    this.attackStep = 0;
    this.attackHitApplied = false;
    this.comboStep = 0;
    this.moveQueue = [];
    this.lastMove = '';
    this.recoveryTimer = 0.85;
    this.tauntTimer = 15;
    this.stunTimer = 0;
    this.slowTimer = 0;
    this.slowFactor = 1;
    this.burnTicks = 0;
    this.burnTimer = 0;
    this.hitFlashTimer = 0;
    this.microShakeTimer = 0;
    this.pcEventTriggered = false;
    this.pcActive = false;
    this.pcTimer = 0;
    this.pcEntity.hp = 1;
    this.pcEntity.state = 'DEAD';
    this.pcGroup.visible = false;
    this.portalGroup.visible = false;
    this.boomerangGroup.visible = false;
    this.handScythe.visible = true;
    this.auraRing.visible = false;
    this.auraRingWhite.visible = false;
    this.modelRoot.position.set(0, 0, 0);
    this.modelRoot.scale.setScalar(ADMIN_BOSS_CONFIG.scale);
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.group.visible = true;
    this._clearTelegraphsAndHazards();
    this.cb.onDialogue?.(ADMIN_BOSS_CONFIG.dialogues.start, 3.6);
  }

  _clearTelegraphsAndHazards() {
    while (this.telegraphRoot.children.length > 0) {
      const c = this.telegraphRoot.children[0];
      this.telegraphRoot.remove(c);
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
    while (this.hazardRoot.children.length > 0) {
      const c = this.hazardRoot.children[0];
      this.hazardRoot.remove(c);
      if (c.geometry) c.geometry.dispose();
      if (c.material) c.material.dispose();
    }
  }

  _addFloorRectTelegraph(x, z, angle, width, length, color = 0xff2a3c, opacity = 0.42) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const holder = new THREE.Mesh(new THREE.BoxGeometry(width, 0.03, length), mat);
    holder.position.set(x + Math.sin(angle) * length * 0.5, 0.05, z + Math.cos(angle) * length * 0.5);
    holder.rotation.y = angle;
    this.telegraphRoot.add(holder);
    return holder;
  }

  _addFloorCircleTelegraph(x, z, radius, color = 0xff2a3c, opacity = 0.42) {
    const geo = new THREE.CircleGeometry(radius, 32);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, 0.05, z);
    this.telegraphRoot.add(m);
    return m;
  }

  _addFloorRingHazard(x, z, innerR, outerR, color = 0xffffff, opacity = 0.85) {
    const geo = new THREE.RingGeometry(Math.max(0.05, innerR), outerR, 36);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, 0.08, z);
    this.hazardRoot.add(m);
    return m;
  }

  _addSlashBurst(x, y, z, angle, width, length, color = 0xff2a3c) {
    const geo = new THREE.BoxGeometry(width, 0.35, length);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x + Math.sin(angle) * length * 0.5, y, z + Math.cos(angle) * length * 0.5);
    m.rotation.y = angle;
    this.hazardRoot.add(m);
    return m;
  }

  getActiveTargets() {
    if (this.state === 'DEAD' || this.state === 'ENDING') return [];
    const list = [];
    if (this.state !== 'PC_EVENT') {
      list.push(this);
    }
    if (this.pcActive && this.pcEntity.hp > 0) {
      list.push(this.pcEntity);
    }
    return list;
  }

  isStunned() {
    return this.state === 'STUN';
  }

  enterStun(duration) {
    if (this.state === 'PC_EVENT' || this.state === 'ENDING' || this.state === 'DEAD') return;
    this.state = 'STUN';
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.currentAttack = null;
    this.boomerangGroup.visible = false;
    this.handScythe.visible = true;
    this._clearTelegraphsAndHazards();
  }

  applySlow(factor, duration) {
    this.slowFactor = Math.min(this.slowFactor, factor);
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyBurn(ticks, tickDmg, duration) {
    this.burnTicks = Math.max(this.burnTicks, ticks);
    this.burnTickDmg = Math.max(this.burnTickDmg, tickDmg);
    this.burnTimer = Math.min(this.burnTimer || 0.5, duration / Math.max(1, ticks));
  }

  applyKnockback(kx, kz, dist) {
    if (this.state === 'PC_EVENT' || this.state === 'ENDING' || this.state === 'DEAD') return;
    const len = Math.hypot(kx, kz);
    if (len < 1e-4) return;
    const p = clampToArena(this.x + (kx / len) * dist * 0.4, this.z + (kz / len) * dist * 0.4, ADMIN_BOSS_CONFIG.playerMaxRadius - 1.2);
    this.x = p.x;
    this.z = p.z;
  }

  triggerMicroShake(dur = 0.08, amp = 0.14) {
    this.microShakeTimer = Math.max(this.microShakeTimer, dur);
    this.microShakeAmp = Math.max(this.microShakeAmp, amp);
  }

  _damagePc() {
    if (!this.pcActive || this.pcEntity.hp <= 0) return;
    this.pcEntity.hp = 0;
    this.pcEntity.state = 'DEAD';
    this.pcActive = false;
    this.pcGroup.visible = false;
    this._clearTelegraphsAndHazards();

    this.state = 'STUN';
    this.stunTimer = ADMIN_BOSS_CONFIG.pcStunDuration;
    this.cb.onPcBroken?.();
    this.cb.onDialogue?.(ADMIN_BOSS_CONFIG.dialogues.pcBroken, 2.8);
    this.cb.onSound?.('pc_break');
  }

  takeDamage(dmg, sound, onPhase2Cb) {
    if (this.state === 'DEAD' || this.state === 'ENDING') return;
    // Khi Boss đang sửa code, mọi đòn ưu tiên đánh Máy Tính trước
    if (this.state === 'PC_EVENT') return;

    this.hp = Math.max(0, this.hp - dmg);
    this.hitFlashTimer = 0.1;

    if (this.hp <= 0) {
      this._startEndingSequence();
      return;
    }

    const ratio = this.hp / this.maxHp;
    if (this.phase === 1 && ratio <= 0.5) {
      this.phase = 2;
      this.auraRing.visible = true;
      this.auraRingWhite.visible = true;
      this.cb.onPhase2?.();
      this.cb.onDialogue?.(ADMIN_BOSS_CONFIG.dialogues.phase2, 3.4);
      if (typeof onPhase2Cb === 'function') onPhase2Cb();
      sound?.playBossSpawnRoar?.(24);
    }

    if (!this.pcEventTriggered && ratio <= ADMIN_BOSS_CONFIG.pcTriggerRatio) {
      this._startPcEvent();
    }
  }

  _startPcEvent() {
    this.pcEventTriggered = true;
    this.pcActive = true;
    this.pcTimer = ADMIN_BOSS_CONFIG.pcTimerDuration;
    this.state = 'PC_EVENT';
    this.currentAttack = null;
    this.boomerangGroup.visible = false;
    this.handScythe.visible = true;
    this._clearTelegraphsAndHazards();

    // Boss nhảy lùi về phía Bắc & triệu hồi Máy Tính Của Admin ngay cạnh
    this.x = 0;
    this.z = -12.0;
    this.y = 0;
    this.yaw = 0;
    this.pcEntity.x = 3.2;
    this.pcEntity.z = -11.4;
    this.pcEntity.hp = 1;
    this.pcEntity.state = 'IDLE';
    this.pcGroup.position.set(this.pcEntity.x, 0, this.pcEntity.z);
    this.pcGroup.visible = true;

    this._addFloorCircleTelegraph(this.pcEntity.x, this.pcEntity.z, 2.2, 0x38ef7d, 0.52);

    this.cb.onPcSummon?.(this.pcTimer);
    this.cb.onDialogue?.(ADMIN_BOSS_CONFIG.dialogues.pcSummon, 3.8);
    this.cb.onSound?.('pc_summon');
  }

  _startEndingSequence() {
    this.hp = 0;
    this.state = 'ENDING';
    this.endingTimer = 0;
    this.currentAttack = null;
    this.pcActive = false;
    this.pcGroup.visible = false;
    this.boomerangGroup.visible = false;
    this.handScythe.visible = true;
    this.auraRing.visible = false;
    this.auraRingWhite.visible = false;
    this._clearTelegraphsAndHazards();

    this.portalGroup.position.set(this.x, 0, this.z);
    this.portalGroup.scale.setScalar(0.1);
    this.portalGroup.visible = true;

    this.cb.onEndingStart?.();
    this.cb.onDialogue?.(ADMIN_BOSS_CONFIG.dialogues.ending, 3.2);
    this.cb.onSound?.('portal');
  }

  getCurrentAttackSpec() {
    if (this.state !== 'ATTACK' || !this.currentAttack) return null;
    return {
      damage: this.phase === 2 ? 22 : 17,
      parryable: this.currentAttack === 'combo' || this.currentAttack === 'dash_slash',
      dodgeable: true,
    };
  }

  checkActiveAttackHit(px, pz, pad = 0.5) {
    if (this.state !== 'ATTACK' || !this.currentAttack) return null;
    const dmgBase = this.phase === 2 ? 22 : 17;

    if (this.currentAttack === 'combo') {
      if (this.attackStep === 1 && pointInSector(px, pz, this.x, this.z, this.yaw, 1.35, 5.8, pad)) {
        return { damage: dmgBase, knockback: 3.5 };
      }
      return null;
    }

    if (this.currentAttack === 'dash_slash') {
      if (this.attackStep === 2 && pointInSector(px, pz, this.x, this.z, this.yaw, 1.5, 6.4, pad)) {
        return { damage: Math.round(dmgBase * 1.15), knockback: 5.0 };
      }
      return null;
    }

    if (this.currentAttack === 'cyclone') {
      if (this.attackStep === 1 && Math.hypot(px - this.x, pz - this.z) <= 4.3 + pad && this.cycloneHitCd <= 0) {
        this.cycloneHitCd = 0.42;
        this.attackHitApplied = false; // cho phép trúng lặp lại theo nhịp lốc xoáy
        return { damage: Math.round(dmgBase * 0.65), knockback: 2.2 };
      }
      return null;
    }

    if (this.currentAttack === 'boomerang') {
      if (this.attackStep === 1) {
        const bx = this.boomerangGroup.position.x;
        const bz = this.boomerangGroup.position.z;
        if (Math.hypot(px - bx, pz - bz) <= 2.4 + pad) {
          if (!this.boomReturning && !this.boomHitOut) {
            this.boomHitOut = true;
            return { damage: Math.round(dmgBase * 0.95), knockback: 3.2 };
          }
          if (this.boomReturning && !this.boomHitBack) {
            this.boomHitBack = true;
            return { damage: Math.round(dmgBase * 0.95), knockback: 3.2 };
          }
        }
      }
      return null;
    }

    if (this.currentAttack === 'leap_slam') {
      if (this.attackStep === 2 && pointOnExpandingRing(px, pz, this.leapTargetX, this.leapTargetZ, this.shockRadius, 2.2, pad)) {
        return { damage: Math.round(dmgBase * 1.25), knockback: 6.2 };
      }
      return null;
    }

    if (this.currentAttack === 'blade_rain') {
      if (this.attackStep === 1) {
        for (let i = 0; i < this.bladeRainSpots.length; i++) {
          const sp = this.bladeRainSpots[i];
          if (Math.hypot(px - sp.x, pz - sp.z) <= sp.r + pad) {
            return { damage: Math.round(dmgBase * 0.85), knockback: 2.6 };
          }
        }
      }
      return null;
    }

    if (this.currentAttack === 'cross_cleave') {
      if (this.attackStep === 1) {
        for (let i = 0; i < this.crossLanes.length; i++) {
          const ln = this.crossLanes[i];
          if (pointInOrientedBox(px, pz, ln.ox, ln.oz, ln.angle, ln.len, ln.w, pad)) {
            return { damage: Math.round(dmgBase * 1.35), knockback: 6.5 };
          }
        }
      }
      return null;
    }

    return null;
  }

  _pickNextMove() {
    if (this.moveQueue.length > 0) return this.moveQueue.shift();

    const p1Pool = ['combo', 'dash_slash', 'cyclone', 'boomerang', 'leap_slam', 'blade_rain'];
    const p2Pool = ['combo', 'dash_slash', 'cyclone', 'boomerang', 'leap_slam', 'blade_rain', 'cross_cleave'];
    const pool = this.phase === 2 ? p2Pool : p1Pool;
    const filtered = pool.filter((m) => m !== this.lastMove);
    const chosen = filtered[Math.floor(Math.random() * filtered.length)] || 'combo';

    // Pha 2 nối liền 2 chiêu liên tiếp
    if (this.phase === 2 && Math.random() < 0.7) {
      const followPool = p2Pool.filter((m) => m !== chosen);
      this.moveQueue.push(followPool[Math.floor(Math.random() * followPool.length)]);
    }
    this.lastMove = chosen;
    return chosen;
  }

  _startMove(moveName, player) {
    this.state = 'ATTACK';
    this.currentAttack = moveName;
    this.attackTimer = 0;
    this.attackStep = 0;
    this.attackHitApplied = false;
    this.comboStep = 0;
    this._clearTelegraphsAndHazards();

    const dx = player.x - this.x;
    const dz = player.z - this.z;
    this.yaw = Math.atan2(dx, dz);

    if (moveName === 'combo') {
      this._addFloorCircleTelegraph(this.x + Math.sin(this.yaw) * 3.0, this.z + Math.cos(this.yaw) * 3.0, 3.6, 0xff2a3c, 0.36);
    } else if (moveName === 'dash_slash') {
      this.dashOriginX = this.x;
      this.dashOriginZ = this.z;
      const behindAng = player.yaw + Math.PI;
      const dest = clampToArena(
        player.x + Math.sin(behindAng) * 4.2,
        player.z + Math.cos(behindAng) * 4.2,
        ADMIN_BOSS_CONFIG.playerMaxRadius - 1.5,
      );
      this.dashDestX = dest.x;
      this.dashDestZ = dest.z;
    } else if (moveName === 'cyclone') {
      this.cycloneHitCd = 0;
      this._addFloorRectTelegraph(this.x, this.z, this.yaw, 5.2, 16.0, 0xff2a3c, 0.32);
    } else if (moveName === 'boomerang') {
      const len = Math.max(1e-4, Math.hypot(dx, dz));
      this.boomDirX = dx / len;
      this.boomDirZ = dz / len;
      this.boomDist = 0;
      this.boomReturning = false;
      this.boomHitOut = false;
      this.boomHitBack = false;
      this._addFloorRectTelegraph(this.x, this.z, this.yaw, 3.8, 22.0, 0xff2a3c, 0.38);
    } else if (moveName === 'leap_slam') {
      this.leapStartX = this.x;
      this.leapStartZ = this.z;
      const tgt = clampToArena(player.x, player.z, ADMIN_BOSS_CONFIG.playerMaxRadius - 1.5);
      this.leapTargetX = tgt.x;
      this.leapTargetZ = tgt.z;
      this.shockRadius = 0;
      this._addFloorCircleTelegraph(this.leapTargetX, this.leapTargetZ, 5.5, 0xff2a3c, 0.38);
    } else if (moveName === 'blade_rain') {
      this.bladeRainSpots = [];
      const count = this.phase === 2 ? 6 : 4;
      const pFwdX = Math.sin(player.yaw);
      const pFwdZ = Math.cos(player.yaw);
      for (let i = 0; i < count; i++) {
        const ahead = i === 0 ? 0 : 2.5 + i * 2.2;
        const spreadX = (Math.random() - 0.5) * 4.5;
        const spreadZ = (Math.random() - 0.5) * 4.5;
        const p = clampToArena(player.x + pFwdX * ahead + spreadX, player.z + pFwdZ * ahead + spreadZ, ADMIN_BOSS_CONFIG.playerMaxRadius - 2.0);
        this.bladeRainSpots.push({ x: p.x, z: p.z, r: 2.35 });
        this._addFloorCircleTelegraph(p.x, p.z, 2.35, 0xff2a3c, 0.42);
      }
    } else if (moveName === 'cross_cleave') {
      this.crossLanes = [];
      const count = 4;
      for (let i = 0; i < count; i++) {
        const ang = this.yaw + (i / count) * Math.PI;
        const ox = player.x - Math.sin(ang) * 26;
        const oz = player.z - Math.cos(ang) * 26;
        this.crossLanes.push({ ox, oz, angle: ang, len: 52, w: 3.1 });
        this._addFloorRectTelegraph(ox, oz, ang, 3.1, 52, 0xff1e42, 0.45);
      }
    }
  }

  update(dt, rawDt, player, sound, particles, addShake) {
    this.elapsed += rawDt;
    const speedMul = (this.phase === 2 ? 1.25 : 1.0) * (this.slowTimer > 0 ? this.slowFactor : 1.0);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.cycloneHitCd > 0) this.cycloneHitCd = Math.max(0, this.cycloneHitCd - dt);

    // Cháy nhẹ theo tick nếu dính trái lửa
    if (this.burnTicks > 0 && this.state !== 'ENDING' && this.state !== 'DEAD') {
      this.burnTimer -= dt;
      if (this.burnTimer <= 0) {
        this.burnTicks -= 1;
        this.burnTimer = 0.65;
        this.takeDamage(this.burnTickDmg, sound);
      }
    }

    // Chớp sáng khi trúng đòn
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - rawDt);
      const flashing = this.hitFlashTimer > 0;
      for (let i = 0; i < this.flashMats.length; i++) {
        const fm = this.flashMats[i];
        fm.mat.emissive?.setHex(flashing ? 0x555555 : fm.baseEmissive);
      }
    }

    // Micro shake khi trúng đòn
    if (this.microShakeTimer > 0) {
      this.microShakeTimer = Math.max(0, this.microShakeTimer - rawDt);
      const amp = this.microShakeAmp * (this.microShakeTimer / 0.12);
      this.modelRoot.position.x = (Math.random() - 0.5) * amp;
      this.modelRoot.position.z = (Math.random() - 0.5) * amp;
    } else {
      this.modelRoot.position.x = 0;
      this.modelRoot.position.z = 0;
    }

    // Aura Pha 2 xoay
    if (this.phase === 2 && this.auraRing.visible) {
      this.auraRing.rotation.z += rawDt * 2.2;
      this.auraRingWhite.rotation.z -= rawDt * 1.4;
      const pulse = 1 + Math.sin(this.elapsed * 8) * 0.08;
      this.auraRing.scale.set(pulse, pulse, 1);
    }

    // Cà khịa ngẫu nhiên mỗi 15–20 giây khi đang giao tranh
    if (this.state === 'CHASE' || this.state === 'ATTACK') {
      this.tauntTimer -= rawDt;
      if (this.tauntTimer <= 0) {
        this.tauntTimer = 15 + Math.random() * 5;
        const tList = ADMIN_BOSS_CONFIG.dialogues.taunts;
        this.cb.onDialogue?.(tList[Math.floor(Math.random() * tList.length)], 2.6);
      }
    }

    // ==== Xử lý kết thúc bí ẩn (KHÔNG CHẾT — mở cổng rút lui) ====
    if (this.state === 'ENDING') {
      this.endingTimer += rawDt;
      const t = Math.min(1, this.endingTimer / ADMIN_BOSS_CONFIG.endingDuration);
      this.portalGroup.scale.setScalar(Math.min(1.15, t * 2.4));
      this.portalOuter.rotation.z -= rawDt * 2.8;
      this.portalTorus.rotation.z += rawDt * 1.8;
      if (t > 0.25) {
        const sink = (t - 0.25) / 0.75;
        this.modelRoot.position.y = -sink * 5.2;
        this.modelRoot.scale.setScalar(ADMIN_BOSS_CONFIG.scale * Math.max(0.05, 1 - sink * 0.65));
      }
      if (this.endingTimer >= ADMIN_BOSS_CONFIG.endingDuration) {
        this.state = 'DEAD';
        this.group.visible = false;
        this.portalGroup.visible = false;
        this.cb.onEndingComplete?.();
      }
      return;
    }

    // ==== Sự kiện Máy Tính Của Admin (1 HP) ====
    if (this.state === 'PC_EVENT') {
      this.pcTimer -= rawDt;
      this.pcRing.rotation.z += rawDt * 2.0;
      this.pcGroup.position.y = Math.sin(this.elapsed * 4) * 0.14;
      this.rightArmPivot.rotation.x = -0.8 + Math.sin(this.elapsed * 18) * 0.15;
      this.leftArmPivot.rotation.x = -0.9 + Math.cos(this.elapsed * 18) * 0.15;
      this.cb.onPcTimerUpdate?.(Math.max(0, this.pcTimer), ADMIN_BOSS_CONFIG.pcTimerDuration);

      if (this.pcTimer <= 0) {
        this.pcActive = false;
        this.pcGroup.visible = false;
        this._clearTelegraphsAndHazards();
        this.state = 'CHASE';
        this.cb.onCodeDeleteDefeat?.();
      }
      return;
    }

    if (this.state === 'STUN') {
      this.stunTimer -= dt;
      this.torsoPivot.rotation.x = 0.25;
      this.rightArmPivot.rotation.x = 0.4;
      this.leftArmPivot.rotation.x = 0.4;
      if (this.stunTimer <= 0) {
        this.torsoPivot.rotation.x = 0;
        this.state = 'CHASE';
        this.recoveryTimer = 0.55;
      }
      this._syncTransform();
      return;
    }

    if (this.state === 'CHASE') {
      const dx = player.x - this.x;
      const dz = player.z - this.z;
      const dist = Math.hypot(dx, dz);
      const desiredYaw = Math.atan2(dx, dz);
      this.yaw += normalizeAngle(desiredYaw - this.yaw) * Math.min(1, dt * 7);

      const moveSpd = (this.phase === 2 ? 7.6 : 6.0) * speedMul;
      const isMoving = dist > 4.6;
      if (isMoving) {
        this.x += Math.sin(this.yaw) * moveSpd * dt;
        this.z += Math.cos(this.yaw) * moveSpd * dt;
      }
      // Nhịp thở & vung nhẹ tự nhiên khi đứng / đuổi theo (lưỡi hái không chắn ngực)
      const breath = Math.sin(this.elapsed * 2.6);
      const stride = isMoving ? Math.sin(this.elapsed * 10) * 0.42 : 0;
      this.leftLegPivot.rotation.x = stride;
      this.rightLegPivot.rotation.x = -stride;
      this._applyCombatRestPose(breath, stride);

      this.recoveryTimer -= dt * speedMul;
      if (this.recoveryTimer <= 0) {
        this._startMove(this._pickNextMove(), player);
      }
      this._syncTransform();
      return;
    }

    if (this.state === 'ATTACK') {
      this.attackTimer += dt * speedMul;
      this._updateAttack(dt * speedMul, player, sound, particles, addShake);
      this._syncTransform();
    }
  }

  _finishAttack() {
    this._clearTelegraphsAndHazards();
    this.boomerangGroup.visible = false;
    this.handScythe.visible = true;
    this.y = 0;
    this._applyCombatRestPose(Math.sin(this.elapsed * 2.6), 0);
    this.currentAttack = null;
    this.attackStep = 0;
    this.attackHitApplied = false;
    if (this.moveQueue.length > 0) {
      this.recoveryTimer = 0.16;
    } else {
      this.recoveryTimer = this.phase === 2 ? 0.5 : 0.78;
    }
    this.state = 'CHASE';
  }

  _updateAttack(dt, player, sound, particles, addShake) {
    const t = this.attackTimer;
    const m = this.currentAttack;

    if (m === 'combo') {
      // 3 nhát: 0.42s, 0.85s, 1.32s
      const targets = [0.42, 0.85, 1.32];
      if (this.comboStep < 3) {
        const hitAt = targets[this.comboStep];
        if (t >= hitAt && this.attackStep === 0) {
          this.attackStep = 1;
          this.attackHitApplied = false;
          this.x += Math.sin(this.yaw) * 2.1;
          this.z += Math.cos(this.yaw) * 2.1;
          this._clearTelegraphsAndHazards();
          this._addSlashBurst(this.x, 1.8, this.z, this.yaw, 3.6, 5.2, this.comboStep === 2 ? 0xff1e42 : 0xffffff);
          sound?.playBossSlam?.();
          addShake?.(0.28);
        } else if (t >= hitAt + 0.16 && this.attackStep === 1) {
          this.attackStep = 0;
          this.comboStep += 1;
          this._clearTelegraphsAndHazards();
          if (this.comboStep < 3) {
            this.yaw = Math.atan2(player.x - this.x, player.z - this.z);
            this._addFloorCircleTelegraph(this.x + Math.sin(this.yaw) * 3.0, this.z + Math.cos(this.yaw) * 3.0, 3.6, 0xff2a3c, 0.36);
          }
        }
        const swing = this.attackStep === 1 ? -1.4 : 0.8;
        this.rightArmPivot.rotation.x = swing;
        this.torsoPivot.rotation.y = (this.comboStep === 1 ? -0.55 : 0.55) * (this.attackStep === 1 ? 1 : -1);
      } else {
        this._finishAttack();
      }
      return;
    }

    if (m === 'dash_slash') {
      if (t < 0.25) {
        // Biến mất đen–trắng
        this.modelRoot.scale.setScalar(ADMIN_BOSS_CONFIG.scale * Math.max(0.1, 1 - t * 3.5));
      } else if (this.attackStep === 0) {
        this.attackStep = 1;
        this.x = this.dashDestX;
        this.z = this.dashDestZ;
        this.yaw = Math.atan2(player.x - this.x, player.z - this.z);
        this.modelRoot.scale.setScalar(ADMIN_BOSS_CONFIG.scale);
        this._addFloorCircleTelegraph(this.x + Math.sin(this.yaw) * 3.2, this.z + Math.cos(this.yaw) * 3.2, 4.1, 0xff2a3c, 0.45);
        particles?.spawnSparks?.(this.x, 1.8, this.z, 12, 0xffffff);
      } else if (t >= 0.62 && this.attackStep === 1) {
        this.attackStep = 2;
        this.attackHitApplied = false;
        this._clearTelegraphsAndHazards();
        this._addSlashBurst(this.x, 1.9, this.z, this.yaw, 5.2, 6.2, 0xff1e42);
        sound?.playBossSlam?.();
        addShake?.(0.36);
      } else if (t >= 0.92) {
        this._finishAttack();
      }
      return;
    }

    if (m === 'cyclone') {
      if (t < 0.45) {
        this.rightArmPivot.rotation.x = -0.9;
      } else if (t < 1.85) {
        if (this.attackStep === 0) {
          this.attackStep = 1;
          this._clearTelegraphsAndHazards();
          this._addFloorRingHazard(this.x, this.z, 1.2, 4.3, 0xffffff, 0.55);
        }
        this.x += Math.sin(this.yaw) * 9.5 * dt;
        this.z += Math.cos(this.yaw) * 9.5 * dt;
        this.torsoPivot.rotation.y += dt * 22;
        if (this.hazardRoot.children[0]) {
          this.hazardRoot.children[0].position.set(this.x, 0.08, this.z);
        }
      } else {
        this._finishAttack();
      }
      return;
    }

    if (m === 'boomerang') {
      if (t < 0.52) {
        this.rightArmPivot.rotation.x = -1.35;
      } else if (this.attackStep === 0 || this.attackStep === 1) {
        if (this.attackStep === 0) {
          this.attackStep = 1;
          this._clearTelegraphsAndHazards();
          this.handScythe.visible = false;
          this.boomerangGroup.visible = true;
          this.boomerangGroup.position.set(this.x, 1.9, this.z);
          sound?.playSwordEquip?.();
        }
        const spd = 25;
        if (!this.boomReturning) {
          this.boomDist += spd * dt;
          if (this.boomDist >= 22) {
            this.boomDist = 22;
            this.boomReturning = true;
          }
        } else {
          this.boomDist -= spd * dt;
          if (this.boomDist <= 0.6) {
            this._finishAttack();
            return;
          }
        }
        this.boomerangGroup.position.set(
          this.x + this.boomDirX * this.boomDist,
          1.9,
          this.z + this.boomDirZ * this.boomDist,
        );
        this.boomerangGroup.rotation.set(Math.PI * 0.5, this.elapsed * 20, 0);
      }
      return;
    }

    if (m === 'leap_slam') {
      if (t < 0.72) {
        const k = t / 0.72;
        this.x = THREE.MathUtils.lerp(this.leapStartX, this.leapTargetX, k);
        this.z = THREE.MathUtils.lerp(this.leapStartZ, this.leapTargetZ, k);
        this.y = Math.sin(k * Math.PI) * 9.5;
        this.rightArmPivot.rotation.x = -1.6;
      } else if (this.attackStep === 0) {
        this.attackStep = 2;
        this.y = 0;
        this.attackHitApplied = false;
        this.shockRadius = 1.6;
        this._clearTelegraphsAndHazards();
        this._addFloorRingHazard(this.leapTargetX, this.leapTargetZ, 0.8, 2.2, 0xff2a3c, 0.9);
        sound?.playBossSlam?.();
        addShake?.(0.62);
        particles?.spawnSparks?.(this.leapTargetX, 0.8, this.leapTargetZ, 22, 0xff3b5c);
      } else if (this.attackStep === 2) {
        this.shockRadius += 19 * dt;
        const ringMesh = this.hazardRoot.children[0];
        if (ringMesh) {
          const s = this.shockRadius / 2.2;
          ringMesh.scale.set(s, s, 1);
          ringMesh.material.opacity = Math.max(0, 0.9 - this.shockRadius / 15);
        }
        if (this.shockRadius >= 13.5) {
          this._finishAttack();
        }
      }
      return;
    }

    if (m === 'blade_rain') {
      if (t >= 0.78 && this.attackStep === 0) {
        this.attackStep = 1;
        this.attackHitApplied = false;
        this._clearTelegraphsAndHazards();
        for (let i = 0; i < this.bladeRainSpots.length; i++) {
          const sp = this.bladeRainSpots[i];
          const b = new THREE.Mesh(
            new THREE.BoxGeometry(0.42, 4.8, 2.2),
            new THREE.MeshBasicMaterial({ color: 0xff1e42, toneMapped: false }),
          );
          b.position.set(sp.x, 2.4, sp.z);
          b.rotation.y = this.elapsed + i;
          this.hazardRoot.add(b);
          particles?.spawnSparks?.(sp.x, 1.0, sp.z, 8, 0xffffff);
        }
        sound?.playBossSlam?.();
        addShake?.(0.42);
      } else if (t >= 1.15) {
        this._finishAttack();
      }
      return;
    }

    if (m === 'cross_cleave') {
      if (t >= 0.88 && this.attackStep === 0) {
        this.attackStep = 1;
        this.attackHitApplied = false;
        this._clearTelegraphsAndHazards();
        for (let i = 0; i < this.crossLanes.length; i++) {
          const ln = this.crossLanes[i];
          this._addSlashBurst(ln.ox, 1.5, ln.oz, ln.angle, ln.w, ln.len, 0xff1e42);
        }
        sound?.playBossSlam?.();
        addShake?.(0.75);
      } else if (t >= 1.28) {
        this._finishAttack();
      }
    }
  }

  _syncTransform() {
    const clamped = clampToArena(this.x, this.z, ADMIN_BOSS_CONFIG.playerMaxRadius - 0.8);
    this.x = clamped.x;
    this.z = clamped.z;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.yaw;
  }

  getPcScreenPosition(camera, viewportW, viewportH) {
    if (!this.pcActive) return null;
    _vecTmp.set(this.pcEntity.x, 2.9, this.pcEntity.z).project(camera);
    if (_vecTmp.z < -1 || _vecTmp.z > 1) return null;
    return {
      x: (_vecTmp.x * 0.5 + 0.5) * viewportW,
      y: (-_vecTmp.y * 0.5 + 0.5) * viewportH,
    };
  }

  dispose() {
    this._clearTelegraphsAndHazards();
    for (const grp of [this.group, this.telegraphRoot, this.hazardRoot, this.pcGroup, this.portalGroup, this.boomerangGroup]) {
      if (grp.parent) grp.parent.remove(grp);
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    }
    for (let i = 0; i < this.disposables.geos.length; i++) this.disposables.geos[i]?.dispose?.();
    for (let i = 0; i < this.disposables.mats.length; i++) this.disposables.mats[i]?.dispose?.();
    for (let i = 0; i < this.disposables.texs.length; i++) this.disposables.texs[i]?.dispose?.();
    this.disposables.geos.length = 0;
    this.disposables.mats.length = 0;
    this.disposables.texs.length = 0;
    this.flashMats.length = 0;
  }
}

export function createAdminThangNpcRig({ isHigh = true } = {}) {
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
  const makeMat = (stdOpts, lowColor = null) =>
    trackMat(
      isHigh
        ? new THREE.MeshStandardMaterial(stdOpts)
        : new THREE.MeshLambertMaterial({
            color: stdOpts.map ? 0xffffff : (lowColor ?? stdOpts.color ?? 0xffffff),
            map: stdOpts.map || null,
          }),
    );

  const root = new THREE.Group();
  const modelRoot = new THREE.Group();
  modelRoot.scale.setScalar(1.06);
  root.add(modelRoot);

  const torsoTex = trackTex(createAdminTorsoTexture());
  const faceTex = trackTex(createAdminFaceTexture());
  const blindfoldTex = trackTex(createAdminBlindfoldTexture());
  const legLeftTex = trackTex(createAdminLegTexture('left'));
  const legRightTex = trackTex(createAdminLegTexture('right'));

  const shirtMat = makeMat({ color: 0xe6e9f0, roughness: 0.65, metalness: 0.05 });
  const torsoFrontMat = makeMat({ map: torsoTex, roughness: 0.62, metalness: 0.06 });
  const darkPantsMat = makeMat({ color: 0x16181f, roughness: 0.72, metalness: 0.1 });
  const scarfMat = makeMat({ color: 0x22242d, roughness: 0.88, metalness: 0.04 });
  const skinMat = makeMat({ color: 0xebbda0, roughness: 0.68 });
  const faceMat = makeMat({ map: faceTex, roughness: 0.62 });
  const blindfoldSideMat = makeMat({ color: 0xeef1f5, roughness: 0.78 });
  const blindfoldFrontMat = makeMat({ map: blindfoldTex, roughness: 0.72 });
  const hairMat = makeMat({ color: 0x0f1016, roughness: 0.62, metalness: 0.12 });
  const hairAltMat = makeMat({ color: 0x1b1d26, roughness: 0.56, metalness: 0.14 });
  const redHairMat = makeMat({ color: 0xb31424, emissive: 0x3b050b, emissiveIntensity: 0.32, roughness: 0.52 });
  const goldMat = makeMat({ color: 0xffd056, roughness: 0.24, metalness: 0.86 });
  const metalMat = makeMat({ color: 0xd0d7e2, roughness: 0.3, metalness: 0.8 });

  const shadowDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.75, 20)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0x05060a, transparent: true, opacity: 0.36, depthWrite: false })),
  );
  shadowDisc.rotation.x = -Math.PI * 0.5;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const leftLegMat = makeMat({ map: legLeftTex, roughness: 0.7 });
  const leftLeg = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.72, 0.34)),
    [darkPantsMat, darkPantsMat, darkPantsMat, darkPantsMat, leftLegMat, darkPantsMat],
  );
  leftLeg.position.set(0.19, 0.36, 0);
  modelRoot.add(leftLeg);

  const rightLegMat = makeMat({ map: legRightTex, roughness: 0.7 });
  const rightLeg = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.72, 0.34)),
    [darkPantsMat, darkPantsMat, darkPantsMat, darkPantsMat, rightLegMat, darkPantsMat],
  );
  rightLeg.position.set(-0.19, 0.36, 0);
  modelRoot.add(rightLeg);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.72, 0);
  const torsoMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.74, 0.78, 0.42)),
    [shirtMat, shirtMat, shirtMat, shirtMat, torsoFrontMat, shirtMat],
  );
  torsoMesh.position.y = 0.39;
  torsoPivot.add(torsoMesh);

  const scarfCollar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.13, 0.46)), scarfMat);
  scarfCollar.position.set(0, 0.74, 0.01);
  torsoPivot.add(scarfCollar);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0, 0.72, 0.24);
  const tailL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.44, 0.045)), scarfMat);
  tailL.position.set(-0.19, -0.22, 0);
  tailL.rotation.z = 0.06;
  const tailR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.38, 0.045)), scarfMat);
  tailR.position.set(0.19, -0.19, 0.01);
  tailR.rotation.z = -0.08;
  const backRibbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.42, 0.045)), blindfoldSideMat);
  backRibbon.position.set(0.18, -0.16, -0.49);
  backRibbon.rotation.set(0.26, 0, -0.24);
  scarfTailPivot.add(tailL, tailR, backRibbon);
  torsoPivot.add(scarfTailPivot);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.0, 0);
  const headMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.45, 0.45, 0.43)),
    [skinMat, skinMat, hairMat, skinMat, faceMat, hairMat],
  );
  headGroup.add(headMesh);

  const blindfoldWrap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.495, 0.145, 0.478)),
    [blindfoldSideMat, blindfoldSideMat, blindfoldSideMat, blindfoldSideMat, blindfoldFrontMat, blindfoldSideMat],
  );
  blindfoldWrap.position.set(0, 0.032, 0.008);
  blindfoldWrap.rotation.z = -0.035;
  const blindfoldFold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.506, 0.052, 0.486)), blindfoldSideMat);
  blindfoldFold.position.set(0, 0.068, 0.01);
  blindfoldFold.rotation.z = 0.065;
  const knotTail1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.065, 0.24, 0.028)), blindfoldSideMat);
  knotTail1.position.set(0.24, -0.06, -0.2);
  knotTail1.rotation.set(0.28, 0.2, 0.34);
  const knotTail2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.18, 0.028)), blindfoldSideMat);
  knotTail2.position.set(0.21, -0.09, -0.23);
  knotTail2.rotation.set(0.36, -0.1, 0.18);
  headGroup.add(blindfoldWrap, blindfoldFold, knotTail1, knotTail2);

  const hairCrown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.305, 16, 12)), hairMat);
  hairCrown.scale.set(1.06, 0.78, 1.05);
  hairCrown.position.set(0, 0.165, -0.035);
  const hairBackPad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.49, 0.34, 0.22)), hairMat);
  hairBackPad.position.set(0, 0.05, -0.175);
  headGroup.add(hairCrown, hairBackPad);

  const lockGeo = trackGeo(new THREE.ConeGeometry(0.095, 0.32, 4));
  lockGeo.rotateX(Math.PI);
  const addHairLock = (x, y, z, rx, ry, rz, sx, sy, sz, mat = hairMat) => {
    const m = new THREE.Mesh(lockGeo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.scale.set(sx, sy, sz);
    headGroup.add(m);
  };
  addHairLock(-0.18, 0.145, 0.215, 0.18, 0.2, 0.24, 0.95, 0.92, 0.45, hairMat);
  addHairLock(-0.09, 0.155, 0.232, 0.14, 0.08, 0.16, 0.9, 1.02, 0.46, hairAltMat);
  addHairLock(0.01, 0.145, 0.238, 0.12, -0.04, 0.12, 1.02, 1.06, 0.48, hairMat);
  addHairLock(0.11, 0.152, 0.23, 0.14, -0.15, -0.14, 0.92, 0.98, 0.45, hairAltMat);
  addHairLock(0.19, 0.14, 0.212, 0.16, -0.24, -0.22, 0.88, 0.9, 0.44, hairMat);
  addHairLock(-0.16, 0.12, 0.228, 0.18, 0.18, 0.28, 0.62, 1.08, 0.42, redHairMat);
  addHairLock(-0.235, 0.075, 0.185, 0.12, 0.42, 0.18, 0.5, 0.95, 0.36, redHairMat);
  addHairLock(-0.248, 0.01, 0.11, 0.12, 0.25, 0.14, 0.72, 1.18, 0.42, hairMat);
  addHairLock(-0.262, 0.06, -0.01, 0.04, 0.32, 0.22, 0.78, 1.02, 0.44, hairAltMat);
  addHairLock(0.248, 0.01, 0.11, 0.12, -0.25, -0.14, 0.72, 1.18, 0.42, hairMat);
  addHairLock(0.262, 0.06, -0.01, 0.04, -0.32, -0.22, 0.78, 1.02, 0.44, hairAltMat);
  addHairLock(-0.22, 0.33, 0.03, -0.18, 0.2, 2.55, 0.95, 0.92, 0.55, hairAltMat);
  addHairLock(-0.11, 0.38, 0.08, 0.16, 0.12, 2.88, 1.05, 0.98, 0.58, hairMat);
  addHairLock(0.03, 0.39, 0.02, -0.22, -0.15, -2.92, 1.1, 1.05, 0.62, hairAltMat);
  addHairLock(0.16, 0.36, 0.06, 0.12, -0.2, -2.68, 0.98, 0.96, 0.56, hairMat);
  addHairLock(0.24, 0.31, -0.04, -0.24, -0.35, -2.38, 0.92, 0.9, 0.52, hairAltMat);
  addHairLock(-0.17, 0.28, -0.18, -0.82, 0.3, 2.75, 1.0, 1.02, 0.56, hairMat);
  addHairLock(0.0, 0.30, -0.22, -0.92, 0.0, 3.08, 1.14, 1.08, 0.6, hairAltMat);
  addHairLock(0.18, 0.28, -0.18, -0.82, -0.3, -2.75, 1.0, 1.02, 0.56, hairMat);
  addHairLock(-0.16, 0.02, -0.24, 0.42, 0.25, 0.16, 0.92, 1.08, 0.5, hairMat);
  addHairLock(0.0, -0.01, -0.255, 0.45, 0.0, 0.0, 1.05, 1.12, 0.52, hairAltMat);
  addHairLock(0.16, 0.02, -0.24, 0.42, -0.25, -0.16, 0.92, 1.08, 0.5, hairMat);

  const earringPivot = new THREE.Group();
  earringPivot.position.set(0.245, -0.075, 0.03);
  const earRingLoop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.026, 0.008, 6, 12)), goldMat);
  earRingLoop.position.y = -0.022;
  const earGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.044, 0)), goldMat);
  earGem.position.y = -0.085;
  earGem.scale.set(0.85, 1.25, 0.65);
  earringPivot.add(earRingLoop, earGem);
  headGroup.add(earringPivot);
  torsoPivot.add(headGroup);

  // Tư thế đứng thả lỏng tự nhiên, KHÔNG cầm lưỡi hái
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.51, 0.66, 0);
  const leftArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.68, 0.3)), shirtMat);
  leftArm.position.y = -0.26;
  const leftHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.16, 0.26)), skinMat);
  leftHand.position.y = -0.64;
  leftArmPivot.add(leftArm, leftHand);
  torsoPivot.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.5, 0.66, 0);
  const rightUpperArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.3)), shirtMat);
  rightUpperArm.position.y = -0.14;
  const cuff = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.13, 0.34)), darkPantsMat);
  cuff.position.y = -0.14;
  rightArmPivot.add(rightUpperArm, cuff);
  for (let i = 0; i < 4; i++) {
    const stud = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.09, 4)), metalMat);
    stud.position.set(-0.18, -0.14, -0.1 + i * 0.067);
    stud.rotation.z = Math.PI * 0.5;
    rightArmPivot.add(stud);
  }
  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(0, -0.34, 0);
  const rightForearm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.33, 0.29)), shirtMat);
  rightForearm.position.y = -0.14;
  const rightHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.15, 0.25)), skinMat);
  rightHand.position.y = -0.33;
  rightForearmPivot.add(rightForearm, rightHand);
  rightArmPivot.add(rightForearmPivot);
  torsoPivot.add(rightArmPivot);

  modelRoot.add(torsoPivot);

  return {
    root,
    update(dt, elapsed, playerX = null, playerZ = null) {
      const breath = Math.sin(elapsed * 2.1);
      torsoPivot.position.y = 0.72 + breath * 0.02;
      torsoPivot.rotation.set(breath * 0.012, 0, 0);
      leftArmPivot.rotation.set(0.04 + breath * 0.02, 0, 0.1);
      rightArmPivot.rotation.set(-0.04 - breath * 0.02, 0, -0.1);
      rightForearmPivot.rotation.set(-0.14, 0, 0);
      scarfTailPivot.rotation.x = 0.05 + Math.sin(elapsed * 2.2) * 0.05;
      earringPivot.rotation.set(Math.sin(elapsed * 2.4) * 0.05, 0, 0.08 + Math.sin(elapsed * 1.9) * 0.08);
      if (playerX !== null && playerZ !== null) {
        const dx = playerX - root.position.x;
        const dz = playerZ - root.position.z;
        const d = Math.hypot(dx, dz);
        let desiredHeadY = 0;
        if (d < 8.5 && d > 0.25) {
          const toPlayer = Math.atan2(dx, dz);
          const rel = ((toPlayer - root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          desiredHeadY = THREE.MathUtils.clamp(rel, -0.65, 0.65);
        }
        headGroup.rotation.y += (desiredHeadY - headGroup.rotation.y) * Math.min(1, dt * 4.5);
        headGroup.rotation.x = d < 6.0 ? -0.04 : breath * 0.015;
      }
    },
    dispose() {
      disposables.geos.forEach((g) => g?.dispose?.());
      disposables.mats.forEach((m) => m?.dispose?.());
      disposables.texs.forEach((t) => t?.dispose?.());
    },
  };
}


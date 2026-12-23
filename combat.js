import * as THREE from 'three';
import { BOSS, JUICE, PLAYER } from './config.js';

// ===== Hàm toán học va chạm thuần (100% giống nhau ở cả mức Thấp và Cao) =====

export function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export function pointInSector(px, pz, ox, oz, dirAngle, halfArcRad, range, pad = 0) {
  const dx = px - ox;
  const dz = pz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > range + pad) return false;
  if (dist < 0.001) return true;
  const targetAngle = Math.atan2(dx, dz);
  const diff = Math.abs(normalizeAngle(targetAngle - dirAngle));
  return diff <= halfArcRad + Math.atan2(pad, Math.max(dist, 0.5));
}

export function pointInOrientedBox(px, pz, ox, oz, dirAngle, length, width, pad = 0) {
  const fx = Math.sin(dirAngle);
  const fz = Math.cos(dirAngle);
  const rx = fz;
  const rz = -fx;
  const dx = px - ox;
  const dz = pz - oz;
  const along = dx * fx + dz * fz;
  const across = Math.abs(dx * rx + dz * rz);
  return along >= -pad && along <= length + pad && across <= width / 2 + pad;
}

export function segmentHitsCircle(ax, az, bx, bz, cx, cz, radius) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  let t = 0;
  if (lenSq > 1e-6) {
    t = Math.max(0, Math.min(1, ((cx - ax) * abx + (cz - az) * abz) / lenSq));
  }
  const px = ax + abx * t;
  const pz = az + abz * t;
  return Math.hypot(cx - px, cz - pz) <= radius;
}

export function pointOnExpandingRing(px, pz, ox, oz, ringRadius, ringWidth, pad = 0) {
  const dist = Math.hypot(px - ox, pz - oz);
  return Math.abs(dist - ringRadius) <= ringWidth / 2 + pad;
}

export function clampToArena(x, z, maxRadius) {
  const r = Math.hypot(x, z);
  if (r <= maxRadius || r < 1e-6) return { x, z };
  const s = maxRadius / r;
  return { x: x * s, z: z * s };
}

export function resolveCircleObstacles(x, z, entityRadius, obstacles, out) {
  let rx = x;
  let rz = z;
  let hitIndex = -1;
  if (obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const p = obstacles[i];
      if (!p || p.intact === false) continue;
      const dx = rx - p.x;
      const dz = rz - p.z;
      const minDist = entityRadius + p.colRadius;
      const distSq = dx * dx + dz * dz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 1e-5) {
          const push = minDist - dist;
          rx += (dx / dist) * push;
          rz += (dz / dist) * push;
        } else {
          rx += minDist;
        }
        hitIndex = i;
      }
    }
  }
  if (out) {
    out.x = rx;
    out.z = rz;
    out.hitIndex = hitIndex;
    return out;
  }
  return { x: rx, z: rz, hitIndex };
}

export function segmentCircleFirstT(ax, az, bx, bz, cx, cz, radius) {
  const dx = bx - ax;
  const dz = bz - az;
  const fx = ax - cx;
  const fz = az - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) return null;
  const b = 2 * (fx * dx + fz * dz);
  const c = fx * fx + fz * fz - radius * radius;
  let disc = b * b - 4 * a * c;
  if (disc < 0) return null;
  disc = Math.sqrt(disc);
  const t1 = (-b - disc) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  return null;
}

export function cameraPullInFraction(targetX, targetZ, camX, camZ, obstacles, maxArenaRadius, pad = 0.55) {
  let minT = 1.0;
  // Pull in before crossing intact pillars
  if (obstacles) {
    for (let i = 0; i < obstacles.length; i++) {
      const p = obstacles[i];
      if (!p || p.intact === false) continue;
      const t = segmentCircleFirstT(targetX, targetZ, camX, camZ, p.x, p.z, p.colRadius + pad);
      if (t !== null && t < minT) {
        minT = Math.max(0.28, t - 0.04);
      }
    }
  }
  // Keep camera comfortably inside the arena rim
  const rCam = Math.hypot(camX, camZ);
  if (rCam > maxArenaRadius && maxArenaRadius > 0.5) {
    const dx = camX - targetX;
    const dz = camZ - targetZ;
    const a = dx * dx + dz * dz;
    if (a > 1e-5) {
      const b = 2 * (targetX * dx + targetZ * dz);
      const c = targetX * targetX + targetZ * targetZ - maxArenaRadius * maxArenaRadius;
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const tRim = (-b + Math.sqrt(disc)) / (2 * a);
        if (tRim > 0 && tRim < minT) {
          minT = Math.max(0.32, tRim);
        }
      }
    }
  }
  return minT;
}

// ===== Pool hạt tái sử dụng bằng InstancedMesh (zero allocation mỗi frame) =====

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

export class ParticlePool {
  constructor(scene, maxSparks = 96, maxDust = 64) {
    this.scene = scene;
    this.maxSparks = maxSparks;
    this.maxDust = maxDust;
    this.activeSparkCap = maxSparks;
    this.activeDustCap = maxDust;
    this.burstScale = 1.0;

    // Tia lửa (hộp dẹt tương phản mạnh trên nền đá sáng nắng trưa)
    const sparkGeo = new THREE.BoxGeometry(0.09, 0.09, 0.4);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, maxSparks);
    this.sparkMesh.frustumCulled = false;
    this.sparks = [];
    for (let i = 0; i < maxSparks; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.3,
        scale: 1,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
      this.sparkMesh.setColorAt(i, _tmpColor.setHex(0xffb703));
    }
    this.sparkCursor = 0;
    this.scene.add(this.sparkMesh);

    // Bụi đá xám sáng dưới nắng trưa
    const dustGeo = new THREE.IcosahedronGeometry(0.28, 0);
    const dustMat = new THREE.MeshBasicMaterial({
      color: 0xd0d6de,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, maxDust);
    this.dustMesh.frustumCulled = false;
    this.dusts = [];
    for (let i = 0; i < maxDust; i++) {
      this.dusts.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.55,
        scale: 1,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustCursor = 0;
    this.scene.add(this.dustMesh);
  }

  setGraphicsQuality(preset) {
    this.activeSparkCap = Math.min(this.maxSparks, preset.sparkPoolSize);
    this.activeDustCap = Math.min(this.maxDust, preset.dustPoolSize);
    this.burstScale = preset.burstScale;

    for (let i = this.activeSparkCap; i < this.maxSparks; i++) {
      this.sparks[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    for (let i = this.activeDustCap; i < this.maxDust; i++) {
      this.dusts[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }

  reset() {
    for (let i = 0; i < this.maxSparks; i++) {
      this.sparks[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.maxDust; i++) {
      this.dusts[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }

  spawnSparks(x, y, z, count, colorHex = 0xffc858) {
    const n = Math.max(1, Math.round(count * this.burstScale));
    _tmpColor.setHex(colorHex);
    for (let i = 0; i < n; i++) {
      const idx = this.sparkCursor % this.activeSparkCap;
      this.sparkCursor++;
      const s = this.sparks[idx];
      const ang = Math.random() * Math.PI * 2;
      const spd = 4.2 + Math.random() * 8.5;
      s.active = true;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = Math.cos(ang) * spd;
      s.vy = 2.6 + Math.random() * 6.2;
      s.vz = Math.sin(ang) * spd;
      s.life = 0.22 + Math.random() * 0.22;
      s.maxLife = s.life;
      s.scale = 0.7 + Math.random() * 0.85;
      this.sparkMesh.setColorAt(idx, _tmpColor);
    }
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  spawnDirectionalSparks(x, y, z, dirX, dirZ, count, colorHex = 0xfff2c2, speed = 13.5, spread = 0.55) {
    const n = Math.max(1, Math.round(count * this.burstScale));
    const baseAng = Math.atan2(dirZ, dirX);
    _tmpColor.setHex(colorHex);
    for (let i = 0; i < n; i++) {
      const idx = this.sparkCursor % this.activeSparkCap;
      this.sparkCursor++;
      const s = this.sparks[idx];
      const ang = baseAng + (Math.random() - 0.5) * spread * 2;
      const spd = speed * (0.75 + Math.random() * 0.55);
      s.active = true;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = Math.cos(ang) * spd;
      s.vy = 1.6 + Math.random() * 4.2;
      s.vz = Math.sin(ang) * spd;
      s.life = 0.24 + Math.random() * 0.16;
      s.maxLife = s.life;
      s.scale = 1.1 + Math.random() * 0.9;
      this.sparkMesh.setColorAt(idx, _tmpColor);
    }
    if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
  }

  spawnDust(x, z, count) {
    const n = Math.max(1, Math.round(count * this.burstScale));
    for (let i = 0; i < n; i++) {
      const idx = this.dustCursor % this.activeDustCap;
      this.dustCursor++;
      const d = this.dusts[idx];
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.1 + Math.random() * 3.0;
      d.active = true;
      d.x = x + Math.cos(ang) * 0.35;
      d.y = 0.22;
      d.z = z + Math.sin(ang) * 0.35;
      d.vx = Math.cos(ang) * spd;
      d.vy = 0.7 + Math.random() * 1.4;
      d.vz = Math.sin(ang) * spd;
      d.life = 0.36 + Math.random() * 0.3;
      d.maxLife = d.life;
      d.scale = 0.8 + Math.random() * 1.05;
    }
  }

  update(dt) {
    let dirtySparks = false;
    for (let i = 0; i < this.activeSparkCap; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      dirtySparks = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      s.vy -= 18.0 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.08) {
        s.y = 0.08;
        s.vy *= -0.35;
      }
      const k = s.life / s.maxLife;
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.lookAt(s.x + s.vx, s.y + s.vy, s.z + s.vz);
      _dummy.scale.set(k * s.scale, k * s.scale, (0.4 + k * 0.9) * s.scale);
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirtySparks) this.sparkMesh.instanceMatrix.needsUpdate = true;

    let dirtyDust = false;
    for (let i = 0; i < this.activeDustCap; i++) {
      const d = this.dusts[i];
      if (!d.active) continue;
      dirtyDust = true;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.dustMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.vx *= 0.95;
      d.vz *= 0.95;
      const k = 1 - d.life / d.maxLife;
      const sc = d.scale * (0.6 + k * 1.45) * (1 - k * 0.65);
      _dummy.position.set(d.x, d.y, d.z);
      _dummy.rotation.set(k * 1.2, k * 1.6, 0);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirtyDust) this.dustMesh.instanceMatrix.needsUpdate = true;
  }
}

// ===== Pool mảnh vỡ đá (InstancedMesh) khi Boss húc vỡ cột đá =====

export class DebrisPool {
  constructor(scene, maxCount = 48) {
    this.scene = scene;
    this.maxCount = maxCount;
    this.activeCap = maxCount;
    this.cursor = 0;

    const geo = new THREE.DodecahedronGeometry(0.38, 0);
    this.stdMat = new THREE.MeshStandardMaterial({
      color: 0x5c4f61,
      roughness: 0.9,
      metalness: 0.06,
      flatShading: true,
    });
    this.lowMat = new THREE.MeshLambertMaterial({
      color: 0x67596d,
      flatShading: true,
    });
    this.mesh = new THREE.InstancedMesh(geo, this.stdMat, maxCount);
    this.mesh.frustumCulled = false;
    this.items = [];

    for (let i = 0; i < maxCount; i++) {
      this.items.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        life: 0,
        maxLife: 1.5,
        scale: 1,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.mesh);
  }

  setGraphicsQuality(preset) {
    this.activeCap = Math.min(this.maxCount, preset.debrisPoolSize || 24);
    this.mesh.material = preset.useStandardMaterial ? this.stdMat : this.lowMat;
    this.mesh.castShadow = preset.shadowsEnabled;
    this.mesh.receiveShadow = preset.shadowsEnabled;
    for (let i = this.activeCap; i < this.maxCount; i++) {
      this.items[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  reset() {
    for (let i = 0; i < this.maxCount; i++) {
      this.items[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  spawnShatter(x, yBase, z, height = 5.4, count = 20) {
    const n = Math.min(this.activeCap, Math.max(8, count));
    for (let i = 0; i < n; i++) {
      const idx = this.cursor % this.activeCap;
      this.cursor++;
      const d = this.items[idx];
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.8 + Math.random() * 6.8;
      d.active = true;
      d.x = x + Math.cos(ang) * (0.25 + Math.random() * 0.65);
      d.y = yBase + Math.random() * height * 0.85;
      d.z = z + Math.sin(ang) * (0.25 + Math.random() * 0.65);
      d.vx = Math.cos(ang) * spd;
      d.vy = 2.5 + Math.random() * 6.4;
      d.vz = Math.sin(ang) * spd;
      d.rx = Math.random() * 6.28;
      d.ry = Math.random() * 6.28;
      d.rz = Math.random() * 6.28;
      d.vrx = (Math.random() - 0.5) * 9.0;
      d.vry = (Math.random() - 0.5) * 9.0;
      d.life = 1.35 + Math.random() * 0.6;
      d.maxLife = d.life;
      d.scale = 0.65 + Math.random() * 1.1;
    }
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.activeCap; i++) {
      const d = this.items[i];
      if (!d.active) continue;
      dirty = true;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      d.vy -= 22.0 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.y < 0.22 * d.scale) {
        d.y = 0.22 * d.scale;
        d.vy *= -0.34;
        d.vx *= 0.72;
        d.vz *= 0.72;
        d.vrx *= 0.7;
        d.vry *= 0.7;
      }
      d.rx += d.vrx * dt;
      d.ry += d.vry * dt;
      const fade = d.life < 0.45 ? d.life / 0.45 : 1.0;
      const s = d.scale * fade;
      _dummy.position.set(d.x, d.y, d.z);
      _dummy.rotation.set(d.rx, d.ry, d.rz);
      _dummy.scale.set(s, s * 0.85, s * 1.08);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ===== Texture thủ tục & Pool hiệu ứng năng lượng 2 lớp (zero Bloom, tái sử dụng mesh) =====

export function createSlashRibbonTexture() {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Vệt chém thuôn nhọn 2 đầu kèm lõi trắng rực ở giữa và các vệt xé năng lượng dọc cung
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tipFade = Math.pow(Math.sin(u * Math.PI), 0.72);
    const leadBias = Math.pow(u, 0.32);
    const alpha = tipFade * (0.58 + 0.42 * leadBias);

    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.22, `rgba(255, 255, 255, ${(alpha * 0.45).toFixed(3)})`);
    g.addColorStop(0.44, `rgba(255, 255, 255, ${(alpha * 0.98).toFixed(3)})`);
    g.addColorStop(0.56, `rgba(255, 255, 255, ${(alpha * 1.0).toFixed(3)})`);
    g.addColorStop(0.76, `rgba(255, 255, 255, ${(alpha * 0.48).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 1, h);
  }

  // Các vệt tốc độ xước dọc dải năng lượng
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  for (let i = 0; i < 6; i++) {
    const sy = 14 + i * 7.2;
    ctx.lineWidth = i === 2 || i === 3 ? 1.8 : 1.0;
    ctx.beginPath();
    ctx.moveTo(w * (0.08 + (i % 3) * 0.06), sy);
    ctx.lineTo(w * (0.94 - (i % 2) * 0.08), sy + (i % 2 === 0 ? 1.5 : -1.5));
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStarFlareTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const core = ctx.createRadialGradient(c, c, 0, c, c, c * 0.48);
  core.addColorStop(0.0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.28, 'rgba(255, 244, 190, 0.85)');
  core.addColorStop(0.65, 'rgba(255, 200, 72, 0.18)');
  core.addColorStop(1.0, 'rgba(255, 200, 72, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // 4 cánh sao mảnh sắc nét
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    const g = ctx.createLinearGradient(0, -c, 0, c);
    g.addColorStop(0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.38, 'rgba(255, 245, 205, 0.85)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.62, 'rgba(255, 245, 205, 0.85)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -c);
    ctx.quadraticCurveTo(8, -10, 14, 0);
    ctx.quadraticCurveTo(8, 10, 0, c);
    ctx.quadraticCurveTo(-8, 10, -14, 0);
    ctx.quadraticCurveTo(-8, -10, 0, -c);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createRingWaveTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, c * 0.68, c, c, c * 0.99);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
  g.addColorStop(0.76, 'rgba(255, 255, 255, 0.98)');
  g.addColorStop(0.88, 'rgba(255, 255, 255, 0.72)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPressureConeTexture() {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Dải sóng áp lực: viền miệng nón sáng sắc nét, mờ dần mềm về phía nắm đấm
  const g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  g.addColorStop(0.14, 'rgba(180, 240, 255, 0.88)');
  g.addColorStop(0.24, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.42, 'rgba(90, 210, 255, 0.46)');
  g.addColorStop(0.75, 'rgba(56, 189, 248, 0.14)');
  g.addColorStop(1.0, 'rgba(56, 189, 248, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Vệt gió xé dọc thân nón áp lực
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const x = (i / 16) * w + 6;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(140, 232, 255, 0.42)';
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x, h * 0.96);
    ctx.lineTo(x + (i % 2 === 0 ? 2 : -2), h * 0.15);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export class VfxPool {
  constructor(scene) {
    this.scene = scene;
    this.starTex = createStarFlareTexture();
    this.ringTex = createRingWaveTexture();
    this.ribbonTex = createSlashRibbonTexture();
    this.coneTex = createPressureConeTexture();
    this.activeItems = [];

    // 1. Tia sao 4 cánh khi Phản đòn hoặc tia chớp chữ X của Combo 3
    this.starGeo = new THREE.PlaneGeometry(1, 1);
    this.flares = [];
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.starTex,
        color: 0xfff0b0,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.starGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.flares.push({ mesh, mat, life: 0, maxLife: 0.26, s0: 0.5, s1: 3.6, billboard: true });
    }
    this.flareCursor = 0;

    // 2. Vòng sóng xung kích mảnh mở rộng nhanh (Combo 3 x2 vòng, Parry x1 vòng nghiêng)
    this.ringGeo = new THREE.PlaneGeometry(2, 2);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.rings = [];
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.ringTex,
        color: 0xffaa22,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const mesh = new THREE.Mesh(this.ringGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ mesh, mat, life: 0, maxLife: 0.32, s0: 0.4, s1: 4.5, delay: 0 });
    }
    this.ringCursor = 0;

    // 3. Sóng áp lực hình nón rỗng mờ dần cho Slot 1 (Cận chiến)
    this.coneGeo = new THREE.ConeGeometry(0.92, 2.35, 24, 1, true);
    this.coneGeo.rotateX(-Math.PI / 2);
    this.coneGeo.translate(0, 0, 1.18);
    this.cones = [];
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.coneTex,
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(this.coneGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.cones.push({ mesh, mat, life: 0, maxLife: 0.19, s0: 0.55, s1: 1.48 });
    }
    this.coneCursor = 0;

    // 4. Đường xé năng lượng mảnh sắc cho Lao chém (Slot 3)
    this.dashLineGeo = new THREE.PlaneGeometry(0.44, 1);
    this.dashLineGeo.rotateX(-Math.PI / 2);
    this.dashCoreGeo = new THREE.PlaneGeometry(0.14, 1);
    this.dashCoreGeo.rotateX(-Math.PI / 2);
    this.dashLines = [];
    for (let i = 0; i < 3; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0x00c8ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(this.dashLineGeo, outerMat);
      const core = new THREE.Mesh(this.dashCoreGeo, coreMat);
      core.position.y = 0.02;
      grp.add(outer, core);
      grp.visible = false;
      this.scene.add(grp);
      this.dashLines.push({ grp, outerMat, coreMat, life: 0, maxLife: 0.34, len: 1 });
    }
    this.dashLineCursor = 0;

    // 5. Cặp nhát chém chữ X nổ trễ 0.08s phía sau mục tiêu khi Lao chém
    this.crossGeo = new THREE.PlaneGeometry(3.4, 0.42);
    this.crossSlashes = [];
    for (let i = 0; i < 2; i++) {
      const matA = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0x00d9ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const matB = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const grp = new THREE.Group();
      const outer1 = new THREE.Mesh(this.crossGeo, matA);
      outer1.rotation.z = 0.68;
      const outer2 = new THREE.Mesh(this.crossGeo, matA);
      outer2.rotation.z = -0.68;
      const core1 = new THREE.Mesh(this.crossGeo, matB);
      core1.scale.set(0.95, 0.32, 1);
      core1.rotation.z = 0.68;
      core1.position.z = 0.02;
      const core2 = new THREE.Mesh(this.crossGeo, matB);
      core2.scale.set(0.95, 0.32, 1);
      core2.rotation.z = -0.68;
      core2.position.z = 0.02;
      grp.add(outer1, outer2, core1, core2);
      grp.visible = false;
      this.scene.add(grp);
      this.crossSlashes.push({ grp, matA, matB, delay: 0, life: 0, maxLife: 0.26 });
    }
    this.crossCursor = 0;
  }

  reset() {
    for (const f of this.flares) {
      f.life = 0;
      f.mesh.visible = false;
    }
    for (const r of this.rings) {
      r.life = 0;
      r.delay = 0;
      r.mesh.visible = false;
    }
    for (const c of this.cones) {
      c.life = 0;
      c.mesh.visible = false;
    }
    for (const d of this.dashLines) {
      d.life = 0;
      d.grp.visible = false;
    }
    for (const x of this.crossSlashes) {
      x.life = 0;
      x.delay = 0;
      x.grp.visible = false;
    }
  }

  spawnFlare(x, y, z, colorHex = 0xfff0aa, s0 = 0.5, s1 = 3.6, maxLife = 0.24, rotZ = 0) {
    const f = this.flares[this.flareCursor % this.flares.length];
    this.flareCursor++;
    f.mesh.position.set(x, y, z);
    f.mesh.rotation.set(0, 0, rotZ);
    f.mat.color.setHex(colorHex);
    f.mat.opacity = 1.0;
    f.s0 = s0;
    f.s1 = s1;
    f.life = maxLife;
    f.maxLife = maxLife;
    f.mesh.scale.set(s0, s0, 1);
    f.mesh.visible = true;
  }

  spawnRing(x, y, z, colorHex, s0, s1, maxLife, rotX = 0, rotZ = 0, delay = 0) {
    const r = this.rings[this.ringCursor % this.rings.length];
    this.ringCursor++;
    r.mesh.position.set(x, y, z);
    r.mesh.rotation.set(rotX, 0, rotZ);
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0;
    r.s0 = s0;
    r.s1 = s1;
    r.life = maxLife;
    r.maxLife = maxLife;
    r.delay = delay;
    r.mesh.scale.set(s0, 1, s0);
    r.mesh.visible = delay <= 0;
  }

  spawnParryFlare(x, y, z) {
    this.spawnFlare(x, y, z, 0xfff5c0, 0.7, 4.4, 0.28, 0.08);
    this.spawnFlare(x, y, z, 0x38bdf8, 0.55, 2.8, 0.2, Math.PI / 4);
    this.spawnRing(x, y, z, 0xffe488, 0.35, 3.2, 0.32, 0.72, 0.35, 0);
  }

  spawnCombo3Impact(x, z) {
    this.spawnFlare(x, 1.05, z, 0xffd066, 0.8, 4.6, 0.22, Math.PI / 4);
    this.spawnRing(x, 0.06, z, 0xffaa1a, 0.45, 4.2, 0.28, 0, 0, 0);
    this.spawnRing(x, 0.07, z, 0xfff4c2, 0.3, 5.4, 0.38, 0, 0, 0.045);
  }

  spawnPunchCone(x, y, z, yaw, colorHex = 0x38bdf8) {
    const c = this.cones[this.coneCursor % this.cones.length];
    this.coneCursor++;
    c.mesh.position.set(x + Math.sin(yaw) * 0.45, y, z + Math.cos(yaw) * 0.45);
    c.mesh.rotation.set(0, yaw, 0);
    c.mat.color.setHex(colorHex);
    c.mat.opacity = 0.86;
    c.life = c.maxLife;
    c.mesh.scale.set(0.6, 0.6, 0.55);
    c.mesh.visible = true;
  }

  spawnDashLine(startX, startZ, endX, endZ, colorHex = 0x00c8ff) {
    const dx = endX - startX;
    const dz = endZ - startZ;
    const len = Math.max(0.6, Math.hypot(dx, dz));
    const d = this.dashLines[this.dashLineCursor % this.dashLines.length];
    this.dashLineCursor++;
    d.grp.position.set((startX + endX) * 0.5, 1.15, (startZ + endZ) * 0.5);
    d.grp.rotation.set(0, Math.atan2(dx, dz), 0);
    d.grp.scale.set(1, 1, len);
    d.outerMat.color.setHex(colorHex);
    d.outerMat.opacity = 0.92;
    d.coreMat.opacity = 1.0;
    d.life = d.maxLife;
    d.len = len;
    d.grp.visible = true;
  }

  spawnDelayedCrossSlash(x, y, z, yaw, delay = 0.08, colorHex = 0x00d9ff) {
    const cs = this.crossSlashes[this.crossCursor % this.crossSlashes.length];
    this.crossCursor++;
    cs.grp.position.set(x, y, z);
    cs.grp.rotation.set(0, yaw, 0);
    cs.matA.color.setHex(colorHex);
    cs.matA.opacity = 0;
    cs.matB.opacity = 0;
    cs.delay = delay;
    cs.life = cs.maxLife;
    cs.grp.scale.set(0.45, 0.45, 1);
    cs.grp.visible = delay <= 0;
  }

  update(dt, camera = null) {
    for (const f of this.flares) {
      if (f.life <= 0) continue;
      f.life = Math.max(0, f.life - dt);
      const t = 1 - f.life / f.maxLife;
      const sc = THREE.MathUtils.lerp(f.s0, f.s1, 1 - Math.pow(1 - t, 3));
      f.mesh.scale.set(sc, sc, 1);
      f.mat.opacity = Math.pow(1 - t, 1.5);
      if (camera && f.billboard) {
        const rz = f.mesh.rotation.z;
        f.mesh.quaternion.copy(camera.quaternion);
        f.mesh.rotateZ(rz);
      }
      if (f.life <= 0) f.mesh.visible = false;
    }

    for (const r of this.rings) {
      if (r.life <= 0) continue;
      if (r.delay > 0) {
        r.delay -= dt;
        if (r.delay <= 0) r.mesh.visible = true;
        else continue;
      }
      r.life = Math.max(0, r.life - dt);
      const t = 1 - r.life / r.maxLife;
      const sc = THREE.MathUtils.lerp(r.s0, r.s1, 1 - Math.pow(1 - t, 2.4));
      r.mesh.scale.set(sc, 1, sc);
      r.mat.opacity = (1 - t) * 0.92;
      if (r.life <= 0) r.mesh.visible = false;
    }

    for (const c of this.cones) {
      if (c.life <= 0) continue;
      c.life = Math.max(0, c.life - dt);
      const t = 1 - c.life / c.maxLife;
      const sc = THREE.MathUtils.lerp(c.s0, c.s1, 1 - Math.pow(1 - t, 2));
      c.mesh.scale.set(sc * 0.85, sc * 0.85, sc * 1.15);
      c.mat.opacity = (1 - t) * 0.82;
      if (c.life <= 0) c.mesh.visible = false;
    }

    for (const d of this.dashLines) {
      if (d.life <= 0) continue;
      d.life = Math.max(0, d.life - dt);
      const t = 1 - d.life / d.maxLife;
      d.grp.scale.set(1 - t * 0.72, 1, d.len);
      d.outerMat.opacity = (1 - t) * 0.9;
      d.coreMat.opacity = Math.max(0, 1 - t * 1.3);
      if (d.life <= 0) d.grp.visible = false;
    }

    for (const cs of this.crossSlashes) {
      if (cs.life <= 0) continue;
      if (cs.delay > 0) {
        cs.delay -= dt;
        if (cs.delay <= 0) cs.grp.visible = true;
        else continue;
      }
      cs.life = Math.max(0, cs.life - dt);
      const t = 1 - cs.life / cs.maxLife;
      const sc = THREE.MathUtils.lerp(0.55, 1.35, 1 - Math.pow(1 - t, 3));
      cs.grp.scale.set(sc, sc * (1 - t * 0.45), 1);
      if (camera) cs.grp.quaternion.copy(camera.quaternion);
      cs.matA.opacity = (1 - t) * 0.96;
      cs.matB.opacity = Math.max(0, 1 - t * 1.35);
      if (cs.life <= 0) cs.grp.visible = false;
    }
  }
}

// ===== Bộ tổng hợp âm thanh Web Audio API thuần thủ tục =====

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.muted = false;
    this.unlocked = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);

      // Buffer nhiễu trắng dùng lại cho tiếng vút kiếm / va đập / gầm
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 1.0);
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  setMuted(mute) {
    this.muted = mute;
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(mute ? 0 : 0.42, this.ctx.currentTime);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _noiseBurst(duration, startFreq, endFreq, gainVal, filterType = 'bandpass', q = 1.4) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  _tone(duration, startFreq, endFreq, gainVal, type = 'triangle', delay = 0) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(28, endFreq), now + duration);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  playSwordSwing(comboIndex) {
    const pitches = [
      [1150, 320, 0.24],
      [1420, 380, 0.26],
      [980, 160, 0.36],
    ];
    const [f1, f2, dur] = pitches[comboIndex % 3];
    this._noiseBurst(dur, f1, f2, comboIndex === 2 ? 0.38 : 0.25, 'bandpass', 1.7);
    if (comboIndex === 2) {
      this._tone(0.28, 175, 58, 0.22, 'sawtooth');
    }
  }

  playPunch(comboIndex) {
    const isFinisher = comboIndex % 3 === 2;
    this._noiseBurst(isFinisher ? 0.19 : 0.12, isFinisher ? 780 : 980, isFinisher ? 180 : 280, isFinisher ? 0.3 : 0.22, 'bandpass', 1.2);
    this._tone(isFinisher ? 0.18 : 0.11, isFinisher ? 190 : 240, 72, isFinisher ? 0.22 : 0.16, 'triangle');
  }

  playHitBoss(isHeavy, isCrit) {
    if (isCrit) {
      this._tone(0.26, 260, 72, 0.32, 'sawtooth');
      this._tone(0.32, 920, 1240, 0.16, 'triangle');
      this._noiseBurst(0.18, 2200, 420, 0.34, 'highpass', 1.0);
    } else if (isHeavy) {
      this._tone(0.24, 150, 46, 0.34, 'square');
      this._noiseBurst(0.2, 1600, 260, 0.32, 'bandpass', 1.1);
    } else {
      this._tone(0.14, 210, 95, 0.2, 'triangle');
      this._noiseBurst(0.11, 1800, 480, 0.22, 'bandpass', 1.5);
    }
  }

  playPlayerHit() {
    this._tone(0.28, 140, 42, 0.36, 'sawtooth');
    this._noiseBurst(0.22, 900, 180, 0.3, 'lowpass', 1.0);
  }

  playDash() {
    this._noiseBurst(0.18, 1300, 290, 0.2, 'bandpass', 1.2);
  }

  playDashSlash() {
    this._noiseBurst(0.3, 2400, 320, 0.34, 'bandpass', 2.0);
    this._tone(0.22, 420, 150, 0.2, 'sawtooth');
  }

  playPerfectDodge() {
    // Chuông pha lê / kim loại trong trẻo
    this._tone(0.55, 880, 880, 0.22, 'sine', 0);
    this._tone(0.65, 1318.5, 1318.5, 0.18, 'triangle', 0.035);
    this._tone(0.75, 1760, 1760, 0.14, 'sine', 0.07);
  }

  playBossStep() {
    this._tone(0.18, 72, 34, 0.14, 'sine');
  }

  playBossTelegraph(attackId) {
    if (attackId === 'slam') {
      this._tone(0.45, 95, 220, 0.18, 'sawtooth');
    } else {
      this._tone(0.38, 120, 290, 0.16, 'triangle');
    }
    this._noiseBurst(0.35, 320, 820, 0.1, 'bandpass', 2.2);
  }

  playBossSweep() {
    this._noiseBurst(0.38, 760, 140, 0.36, 'lowpass', 1.2);
    this._tone(0.32, 118, 48, 0.25, 'sawtooth');
  }

  playBossCharge() {
    this._noiseBurst(0.46, 620, 190, 0.34, 'bandpass', 1.0);
    this._tone(0.4, 96, 52, 0.26, 'sawtooth');
  }

  playBossSlam() {
    this._tone(0.52, 110, 28, 0.44, 'sine');
    this._noiseBurst(0.48, 520, 90, 0.42, 'lowpass', 0.8);
  }

  playPhase2Roar() {
    this._tone(0.95, 145, 52, 0.36, 'sawtooth');
    this._tone(0.9, 108, 40, 0.28, 'square', 0.05);
    this._noiseBurst(0.95, 680, 140, 0.35, 'bandpass', 1.4);
  }

  playVictory() {
    this._tone(0.9, 392, 392, 0.2, 'triangle', 0);
    this._tone(0.95, 493.88, 493.88, 0.2, 'triangle', 0.14);
    this._tone(1.2, 587.33, 587.33, 0.24, 'triangle', 0.28);
    this._tone(1.5, 783.99, 783.99, 0.22, 'sine', 0.42);
  }

  playDefeat() {
    this._tone(0.9, 196, 130.8, 0.26, 'sawtooth', 0);
    this._tone(1.2, 146.8, 82.4, 0.28, 'sawtooth', 0.28);
  }

  playParryRaise() {
    this._noiseBurst(0.11, 2100, 950, 0.14, 'bandpass', 2.4);
    this._tone(0.09, 540, 390, 0.08, 'triangle');
  }

  playParrySuccess() {
    // Tiếng thép vang ngân sắc nét khi phản đòn hoàn hảo
    this._tone(0.55, 1046.5, 987.7, 0.26, 'triangle', 0);
    this._tone(0.75, 1568, 1568, 0.2, 'sine', 0.02);
    this._tone(0.85, 2093, 1975, 0.14, 'sine', 0.04);
    this._noiseBurst(0.18, 3600, 820, 0.32, 'highpass', 1.6);
  }

  playPillarShatter() {
    this._tone(0.42, 108, 32, 0.44, 'sawtooth');
    this._noiseBurst(0.55, 860, 110, 0.44, 'lowpass', 0.9);
    this._noiseBurst(0.48, 2200, 420, 0.22, 'bandpass', 1.2);
  }

  playCoin() {
    this._tone(0.18, 987.77, 1318.5, 0.16, 'sine', 0);
    this._tone(0.28, 1318.5, 1760, 0.13, 'triangle', 0.055);
  }

  playDissolve() {
    this._noiseBurst(0.45, 2800, 620, 0.22, 'bandpass', 2.2);
    this._tone(0.5, 740, 290, 0.16, 'sine', 0.02);
  }

  playPortal(isBoss = false) {
    if (isBoss) {
      this._tone(0.75, 165, 330, 0.2, 'sawtooth', 0);
      this._tone(0.85, 330, 660, 0.18, 'triangle', 0.08);
      this._noiseBurst(0.7, 420, 1400, 0.14, 'bandpass', 1.8);
    } else {
      this._tone(0.55, 392, 784, 0.16, 'sine', 0);
      this._noiseBurst(0.45, 720, 1800, 0.11, 'bandpass', 2.4);
    }
  }
}

// ===== Quản lý nhịp va chạm, Hitstop 40ms, Slow-mo 0.18s & Rung camera =====

export class CombatSystem {
  constructor(particles, sound, callbacks, debris = null, vfx = null) {
    this.particles = particles;
    this.sound = sound;
    this.debris = debris;
    this.vfx = vfx;
    this.cb = callbacks || {};

    this.hitstopTimer = 0; // Thời gian thực
    this.slowMoTimer = 0;  // Thời gian thực
    this.shakeTrauma = 0;
    this.shakeOffset = { x: 0, y: 0, z: 0 };
    this.shakeRoll = 0;

    // Thống kê trận đấu
    this.totalDamageDealt = 0;
    this.perfectDodges = 0;
    this.parries = 0;
    this.pillarsBroken = 0;
    this.elapsedTime = 0;
  }

  reset() {
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.shakeTrauma = 0;
    this.shakeOffset.x = 0;
    this.shakeOffset.y = 0;
    this.shakeOffset.z = 0;
    this.shakeRoll = 0;
    this.totalDamageDealt = 0;
    this.perfectDodges = 0;
    this.parries = 0;
    this.pillarsBroken = 0;
    this.elapsedTime = 0;
  }

  addShake(amount) {
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + amount);
  }

  triggerHitstop(duration = JUICE.hitstop) {
    this.hitstopTimer = Math.max(this.hitstopTimer, duration);
  }

  triggerSlowMo(duration = PLAYER.perfectDodge.slowMoDuration) {
    this.slowMoTimer = Math.max(this.slowMoTimer, duration);
  }

  updateTiming(rawDt) {
    // Luôn cập nhật rung camera theo thời gian thực để khựng khung không bị đơ cảm giác
    if (this.shakeTrauma > 0) {
      this.shakeTrauma = Math.max(0, this.shakeTrauma - JUICE.shakeDecay * rawDt);
      const s = this.shakeTrauma * this.shakeTrauma;
      this.shakeOffset.x = (Math.random() * 2 - 1) * JUICE.maxShakeOffset * s;
      this.shakeOffset.y = (Math.random() * 2 - 1) * JUICE.maxShakeOffset * s * 0.75;
      this.shakeOffset.z = (Math.random() * 2 - 1) * JUICE.maxShakeOffset * s;
      this.shakeRoll = (Math.random() * 2 - 1) * JUICE.maxShakeRoll * s;
    } else {
      this.shakeOffset.x = 0;
      this.shakeOffset.y = 0;
      this.shakeOffset.z = 0;
      this.shakeRoll = 0;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      return 0; // Đóng băng simDt trong khoảnh khắc hitstop
    }

    let timeScale = 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      timeScale = PLAYER.perfectDodge.slowMoScale;
    }

    const simDt = rawDt * timeScale;
    this.elapsedTime += simDt;
    return simDt;
  }

  tryTriggerPerfectDodge(player, boss) {
    if (!boss || boss.state === 'DEAD' || boss.isStunned?.()) return false;
    if (boss.isPlayerInDangerWindow(player.x, player.z, PLAYER.hitRadius)) {
      player.triggerPerfectDodge();
      this.perfectDodges++;
      this.triggerSlowMo(PLAYER.perfectDodge.slowMoDuration);
      this.addShake(0.32);
      this.sound.playPerfectDodge();
      this.particles.spawnSparks(player.x, 1.15, player.z, 20, 0xffe066);
      this.cb.onPerfectDodge?.();
      return true;
    }
    return false;
  }

  resolveCombat(player, boss, pillars = null) {
    if (player.state === 'dead' || boss.state === 'DEAD' || boss.dissolving) return;

    const enemyRadius = boss.hitRadius || BOSS.hitRadius;

    // 1. Kiểm tra người chơi đánh trúng kẻ địch hiện tại (quái thường hoặc boss)
    const atk = player.getActiveAttackInfo();
    if (atk) {
      let hit = false;
      if (atk.kind === 'combo' || atk.kind === 'brawler') {
        hit = pointInSector(
          boss.x,
          boss.z,
          atk.originX,
          atk.originZ,
          atk.dirAngle,
          THREE.MathUtils.degToRad(atk.arcDeg) / 2,
          atk.range,
          enemyRadius,
        );
      } else if (atk.kind === 'skill') {
        hit = segmentHitsCircle(
          atk.startX,
          atk.startZ,
          atk.endX,
          atk.endZ,
          boss.x,
          boss.z,
          enemyRadius + atk.width * 0.5,
        );
      }

      if (hit) {
        player.hitRegistered = true;
        const empowerMul = player.consumeEmpower();
        const stunMul = boss.isStunned?.() ? BOSS.stunDamageMultiplier : 1.0;
        const totalMul = empowerMul * stunMul;
        const isCrit = totalMul > 1.05;
        const isHeavy =
          (atk.kind === 'combo' && atk.comboStep.index === 2) ||
          (atk.kind === 'brawler' && atk.comboIndex === 2) ||
          atk.kind === 'skill';
        const dmg = Math.round(atk.damage * totalMul);

        this.totalDamageDealt += dmg;
        boss.takeDamage(dmg, this.sound, () => {
          this.addShake(0.68);
          this.cb.onPhase2?.();
        });

        this.triggerHitstop(atk.hitstop);
        this.addShake(atk.shake + (isCrit ? 0.22 : 0));
        this.sound.playHitBoss(isHeavy, isCrit);

        const hx = THREE.MathUtils.lerp(player.x, boss.x, 0.72);
        const hz = THREE.MathUtils.lerp(player.z, boss.z, 0.72);
        const hitY = boss.isBoss === false ? 1.35 : 1.9;
        const numY = boss.isBoss === false ? 2.2 : 3.2;

        if (atk.kind === 'brawler') {
          this.particles.spawnDirectionalSparks(
            hx,
            hitY,
            hz,
            Math.sin(atk.dirAngle),
            Math.cos(atk.dirAngle),
            isCrit ? 12 : 7,
            isCrit ? 0xffe484 : 0xd8f8ff,
            13.0,
            0.48,
          );
          this.vfx?.spawnFlare(hx, hitY, hz, isCrit ? 0xffe484 : 0x7dd3fc, 0.35, 1.85, 0.16, Math.random() * Math.PI);
        } else if (atk.kind === 'combo' && atk.comboStep.index === 1) {
          // Combo 2: đúng 3 tia lửa dài xẹt tiếp tuyến theo hướng vung kiếm ngược
          const tangX = Math.cos(atk.dirAngle);
          const tangZ = -Math.sin(atk.dirAngle);
          this.particles.spawnDirectionalSparks(hx, hitY, hz, tangX, tangZ, 3, 0xc8eeff, 18.0, 0.16);
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 18 : 10, isCrit ? 0xffe052 : 0x60b8ff);
        } else if (atk.kind === 'combo' && atk.comboStep.index === 2) {
          // Combo 3: tia chớp chữ X + 2 vòng sóng đất mảnh lan nhanh
          this.vfx?.spawnCombo3Impact(hx, hz);
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 24 : 18, 0xffd066);
        } else if (atk.kind === 'skill') {
          // Lao chém: cặp nhát chém chữ X nổ trễ 0.08s ngay phía sau mục tiêu
          const bx = boss.x + Math.sin(player.yaw) * 0.9;
          const bz = boss.z + Math.cos(player.yaw) * 0.9;
          this.vfx?.spawnDelayedCrossSlash(bx, hitY, bz, player.yaw, 0.08, player.empowered ? 0xfacc15 : 0x00d9ff);
          this.particles.spawnSparks(hx, hitY, hz, 20, 0x67e8f9);
        } else {
          this.particles.spawnSparks(
            hx,
            hitY,
            hz,
            isCrit ? 24 : 12,
            isCrit ? 0xffe052 : 0x6ee7d8,
          );
        }

        this.cb.onDamageNumber?.(
          hx,
          numY,
          hz,
          dmg,
          isCrit ? 'crit' : isHeavy ? 'heavy' : 'normal',
        );
      }
    }

    // 2. Boss húc trúng cột đá khi lao (charge) -> vỡ cột đá & choáng Boss 2.0s
    if (pillars && boss.isBoss !== false && boss.state === 'ATTACK' && boss.currentAttack === 'charge') {
      const hitDist = enemyRadius * 0.85;
      for (let i = 0; i < pillars.length; i++) {
        const p = pillars[i];
        if (!p || !p.intact) continue;
        const d = Math.hypot(boss.x - p.x, boss.z - p.z);
        if (d <= hitDist + p.colRadius) {
          p.intact = false;
          this.pillarsBroken++;
          this.debris?.spawnShatter(p.x, 0.65, p.z, p.height, 26);
          this.particles.spawnDust(p.x, p.z, 20);
          this.particles.spawnSparks(p.x, 1.8, p.z, 18, 0xffd080);
          this.sound.playPillarShatter();
          this.triggerHitstop(0.068);
          this.addShake(0.76);
          boss.enterStun(BOSS.pillarStunDuration);
          this.cb.onPillarShatter?.(p, i);
          return;
        }
      }
    }

    // 3. Kiểm tra kẻ địch đánh trúng người chơi (kiểm tra Phản đòn trước!)
    if (boss.state === 'ATTACK' && !boss.attackHitApplied) {
      const spec = boss.getCurrentAttackSpec ? boss.getCurrentAttackSpec() : BOSS.attacks[boss.currentAttack];
      if (!spec) return;
      let inDanger = false;
      let damage = 0;

      if (boss.currentAttack === 'sweep') {
        if (boss.stateTimer >= spec.activeStart && boss.stateTimer <= spec.activeEnd) {
          inDanger = pointInSector(
            player.x,
            player.z,
            boss.telegraphOrigin.x,
            boss.telegraphOrigin.z,
            boss.telegraphYaw,
            THREE.MathUtils.degToRad(spec.arcDeg) / 2,
            spec.radius,
            PLAYER.hitRadius,
          );
          damage = spec.damage;
        }
      } else if (boss.currentAttack === 'charge') {
        if (boss.stateTimer >= spec.activeStart && boss.stateTimer <= spec.activeEnd) {
          const boxLen = boss.isBoss === false ? 2.4 : 3.8;
          const backOff = boss.isBoss === false ? 0.9 : 1.4;
          inDanger = pointInOrientedBox(
            player.x,
            player.z,
            boss.x - boss.chargeDir.x * backOff,
            boss.z - boss.chargeDir.z * backOff,
            boss.telegraphYaw,
            boxLen,
            spec.width,
            PLAYER.hitRadius,
          );
          damage = spec.damage;
        }
      } else if (boss.currentAttack === 'slam') {
        if (boss.stateTimer >= spec.impactTime && boss.stateTimer <= spec.impactTime + 0.14) {
          inDanger = Math.hypot(player.x - boss.x, player.z - boss.z) <= spec.telegraphRadius + PLAYER.hitRadius;
          damage = spec.slamDamage;
        }
      }

      if (inDanger) {
        if (player.isParrying?.()) {
          boss.attackHitApplied = true;
          this._applyParrySuccess(player, boss);
        } else if (!player.isInvulnerable()) {
          boss.attackHitApplied = true;
          this._applyBossHitToPlayer(player, boss, damage, spec.shake);
        }
      }
    }

    // 4. Kiểm tra sóng vòng tròn từ chiêu đập đất
    if (boss.waveActive && !boss.waveHitPlayer) {
      const waveDmg = boss.getWaveDamage ? boss.getWaveDamage() : BOSS.attacks.slam.waveDamage;
      const onWave = pointOnExpandingRing(
        player.x,
        player.z,
        boss.waveOrigin.x,
        boss.waveOrigin.z,
        boss.waveRadius,
        BOSS.attacks.slam.ringWidth,
        PLAYER.hitRadius * 0.65,
      );
      if (onWave) {
        if (player.isParrying?.()) {
          boss.waveHitPlayer = true;
          this._applyParrySuccess(player, boss);
        } else if (!player.isInvulnerable()) {
          boss.waveHitPlayer = true;
          this._applyBossHitToPlayer(player, boss, waveDmg, 0.44);
        }
      }
    }
  }

  _applyParrySuccess(player, boss) {
    this.parries++;
    player.consumeParrySuccess?.();
    boss.enterStun(PLAYER.parry.stunBossDuration);
    const counterDmg = Math.max(0, Math.round(player.parryDamage || 18));
    if (counterDmg > 0) {
      this.totalDamageDealt += counterDmg;
      boss.takeDamage(counterDmg, this.sound, () => {
        this.addShake(0.68);
        this.cb.onPhase2?.();
      });
      this.cb.onDamageNumber?.(
        boss.x,
        boss.isBoss === false ? 2.4 : 3.5,
        boss.z,
        counterDmg,
        'crit',
      );
    }
    this.triggerHitstop(PLAYER.parry.hitstop);
    this.addShake(PLAYER.parry.shake);
    this.sound.playParrySuccess();
    const mx = THREE.MathUtils.lerp(player.x, boss.x, 0.28);
    const mz = THREE.MathUtils.lerp(player.z, boss.z, 0.28);
    this.vfx?.spawnParryFlare(mx, 1.35, mz);
    this.particles.spawnSparks(mx, 1.35, mz, 24, 0xffe46b);
    this.cb.onParrySuccess?.();
  }

  _applyBossHitToPlayer(player, boss, damage, shake) {
    const dx = player.x - boss.x;
    const dz = player.z - boss.z;
    const d = Math.hypot(dx, dz) || 1;
    player.takeDamage(damage, dx / d, dz / d);
    this.triggerHitstop(JUICE.hitstop);
    this.addShake(shake);
    this.sound.playPlayerHit();
    this.particles.spawnSparks(player.x, 1.15, player.z, 16, 0xff4b3a);
    this.cb.onDamageNumber?.(player.x, 2.25, player.z, damage, 'player');
  }
}

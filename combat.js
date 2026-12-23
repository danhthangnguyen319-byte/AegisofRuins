import * as THREE from 'three';
import { ARENA, BOSS, FRUIT_BY_ID, JUICE, PLAYER, computeFruitBurnTickDamage } from './config.js';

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

function createFrostDecalTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  const g = ctx.createRadialGradient(c, c, c * 0.08, c, c, c * 0.98);
  g.addColorStop(0.0, 'rgba(224, 249, 255, 0.72)');
  g.addColorStop(0.42, 'rgba(103, 232, 249, 0.45)');
  g.addColorStop(0.78, 'rgba(34, 211, 238, 0.34)');
  g.addColorStop(0.92, 'rgba(224, 249, 255, 0.55)');
  g.addColorStop(1.0, 'rgba(34, 211, 238, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 4);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -c * 0.88);
    ctx.moveTo(-10, -c * 0.56);
    ctx.lineTo(0, -c * 0.68);
    ctx.lineTo(10, -c * 0.56);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, c * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSoftOrbTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, 0, c, c, c);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.32, 'rgba(255, 240, 190, 0.88)');
  g.addColorStop(0.68, 'rgba(255, 170, 60, 0.32)');
  g.addColorStop(1.0, 'rgba(255, 140, 30, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
    this.frostTex = createFrostDecalTexture();
    this.orbTex = createSoftOrbTexture();
    this.activeItems = [];

    // 1. Tia sao 4 cánh
    this.starGeo = new THREE.PlaneGeometry(1, 1);
    this.flares = [];
    for (let i = 0; i < 10; i++) {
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

    // 2. Vòng sóng xung kích mảnh mở rộng nhanh
    this.ringGeo = new THREE.PlaneGeometry(2, 2);
    this.ringGeo.rotateX(-Math.PI / 2);
    this.rings = [];
    for (let i = 0; i < 12; i++) {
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

    // 3. Sóng áp lực hình nón rỗng mờ dần (Quyền / Hơi thở rồng)
    this.coneGeo = new THREE.ConeGeometry(0.92, 2.35, 24, 1, true);
    this.coneGeo.rotateX(-Math.PI / 2);
    this.coneGeo.translate(0, 0, 1.18);
    this.cones = [];
    for (let i = 0; i < 8; i++) {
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
      this.cones.push({ mesh, mat, life: 0, maxLife: 0.19, s0: 0.55, s1: 1.48, stretchZ: 1.15 });
    }
    this.coneCursor = 0;

    // 4. Đường xé năng lượng mảnh sắc
    this.dashLineGeo = new THREE.PlaneGeometry(0.44, 1);
    this.dashLineGeo.rotateX(-Math.PI / 2);
    this.dashCoreGeo = new THREE.PlaneGeometry(0.14, 1);
    this.dashCoreGeo.rotateX(-Math.PI / 2);
    this.dashLines = [];
    for (let i = 0; i < 4; i++) {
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

    // 5. Cặp nhát chém chữ X
    this.crossGeo = new THREE.PlaneGeometry(3.4, 0.42);
    this.crossSlashes = [];
    for (let i = 0; i < 3; i++) {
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

    // 6. Cú đấm co giãn Cao Su (Z)
    this.rubberArmGeo = new THREE.CylinderGeometry(0.16, 0.14, 1, 10);
    this.rubberArmGeo.rotateX(Math.PI / 2);
    this.rubberArmGeo.translate(0, 0, 0.5);
    this.rubberFistGeo = new THREE.SphereGeometry(0.42, 12, 10);
    this.rubberPunches = [];
    for (let i = 0; i < 2; i++) {
      const armMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const fistMat = new THREE.MeshBasicMaterial({
        color: 0xffd1dc,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const grp = new THREE.Group();
      const arm = new THREE.Mesh(this.rubberArmGeo, armMat);
      const fist = new THREE.Mesh(this.rubberFistGeo, fistMat);
      grp.add(arm, fist);
      grp.visible = false;
      this.scene.add(grp);
      this.rubberPunches.push({ grp, arm, fist, armMat, fistMat, life: 0, maxLife: 0.26, maxLen: 7.5 });
    }
    this.rubberCursor = 0;

    // 7. Quạt quét rộng (Cao Su X)
    const sweepGeo = new THREE.RingGeometry(1.1, 3.2, 28, 1, Math.PI / 2 - Math.PI * 0.48, Math.PI * 0.96);
    sweepGeo.rotateX(-Math.PI / 2);
    sweepGeo.rotateY(Math.PI);
    this.wideSweeps = [];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(sweepGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.wideSweeps.push({ mesh, mat, life: 0, maxLife: 0.28, targetScale: 1.8 });
    }
    this.wideSweepCursor = 0;

    // 8. Thiên Lôi Trụ (Lôi Điện X)
    const pillarOuterGeo = new THREE.CylinderGeometry(0.65, 1.15, 22, 14, 1, true);
    pillarOuterGeo.translate(0, 11, 0);
    const pillarCoreGeo = new THREE.CylinderGeometry(0.26, 0.42, 22, 10, 1, true);
    pillarCoreGeo.translate(0, 11, 0);
    this.lightningPillars = [];
    for (let i = 0; i < 2; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(pillarOuterGeo, outerMat), new THREE.Mesh(pillarCoreGeo, coreMat));
      grp.visible = false;
      this.scene.add(grp);
      this.lightningPillars.push({ grp, outerMat, coreMat, life: 0, maxLife: 0.42 });
    }
    this.pillarCursor = 0;

    // 9. Vùng băng mặt đất (Băng X — dùng polygonOffset chống z-fighting)
    const frostGeo = new THREE.CircleGeometry(1, 36);
    frostGeo.rotateX(-Math.PI / 2);
    this.frostDecals = [];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.frostTex,
        color: 0x67e8f9,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const mesh = new THREE.Mesh(frostGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.frostDecals.push({ mesh, mat, life: 0, maxLife: 3.5, radius: 5.8 });
    }
    this.frostCursor = 0;

    // 10. Thiên thạch Rồng giáng xuống (Rồng X)
    const meteorGeo = new THREE.SphereGeometry(0.95, 14, 12);
    const meteorRingGeo = new THREE.RingGeometry(0.88, 1.0, 32);
    meteorRingGeo.rotateX(-Math.PI / 2);
    this.meteors = [];
    for (let i = 0; i < 2; i++) {
      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloMat = new THREE.SpriteMaterial({
        map: this.orbTex,
        color: 0xef4444,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const meteorMesh = new THREE.Mesh(meteorGeo, orbMat);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(3.8, 3.8, 1);
      meteorMesh.add(halo);
      meteorMesh.visible = false;
      const warnRing = new THREE.Mesh(meteorRingGeo, ringMat);
      warnRing.visible = false;
      this.scene.add(meteorMesh, warnRing);
      this.meteors.push({ meteorMesh, warnRing, orbMat, haloMat, ringMat, tx: 0, tz: 0, radius: 5.4, life: 0, maxLife: 0.22 });
    }
    this.meteorCursor = 0;

    // 11. Pool hình ảnh đạn bay (Hỏa Cầu Z, Tam Tiễn Băng Z & Sóng kiếm Shusui)
    const fireballGeo = new THREE.SphereGeometry(0.46, 12, 10);
    const iceShardGeo = new THREE.ConeGeometry(0.22, 1.15, 5);
    iceShardGeo.rotateX(Math.PI / 2);
    const swordWaveOuterGeo = new THREE.RingGeometry(0.45, 1.55, 18, 1, Math.PI / 2 - 0.92, 1.84);
    swordWaveOuterGeo.rotateX(-Math.PI / 2);
    swordWaveOuterGeo.rotateY(Math.PI);
    const swordWaveCoreGeo = new THREE.RingGeometry(0.88, 1.46, 16, 1, Math.PI / 2 - 0.78, 1.56);
    swordWaveCoreGeo.rotateX(-Math.PI / 2);
    swordWaveCoreGeo.rotateY(Math.PI);
    this.projVisuals = [];
    for (let i = 0; i < 10; i++) {
      const fireMat = new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const haloMat = new THREE.SpriteMaterial({
        map: this.orbTex,
        color: 0xfde047,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const fireGrp = new THREE.Group();
      const fireSphere = new THREE.Mesh(fireballGeo, fireMat);
      const fireHalo = new THREE.Sprite(haloMat);
      fireHalo.scale.set(2.1, 2.1, 1);
      fireGrp.add(fireSphere, fireHalo);

      const iceMat = new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const iceMesh = new THREE.Mesh(iceShardGeo, iceMat);

      const waveOuterMat = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0x7e22ce,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const waveCoreMat = new THREE.MeshBasicMaterial({
        color: 0x18181b,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const swordWaveGrp = new THREE.Group();
      const waveOuter = new THREE.Mesh(swordWaveOuterGeo, waveOuterMat);
      const waveCore = new THREE.Mesh(swordWaveCoreGeo, waveCoreMat);
      waveCore.position.y = 0.02;
      swordWaveGrp.add(waveOuter, waveCore);

      const root = new THREE.Group();
      root.add(fireGrp, iceMesh, swordWaveGrp);
      root.visible = false;
      this.scene.add(root);
      this.projVisuals.push({ root, fireGrp, iceMesh, swordWaveGrp, inUse: false });
    }
  }

  acquireProjectileVisual(kind) {
    for (const pv of this.projVisuals) {
      if (!pv.inUse) {
        pv.inUse = true;
        pv.fireGrp.visible = kind === 'fireball';
        pv.iceMesh.visible = kind === 'ice_shard';
        pv.swordWaveGrp.visible = kind === 'sword_wave';
        pv.root.visible = true;
        return pv;
      }
    }
    return null;
  }

  releaseProjectileVisual(pv) {
    if (!pv) return;
    pv.inUse = false;
    pv.root.visible = false;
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
    for (const rp of this.rubberPunches) {
      rp.life = 0;
      rp.grp.visible = false;
    }
    for (const ws of this.wideSweeps) {
      ws.life = 0;
      ws.mesh.visible = false;
    }
    for (const lp of this.lightningPillars) {
      lp.life = 0;
      lp.grp.visible = false;
    }
    for (const fd of this.frostDecals) {
      fd.life = 0;
      fd.mesh.visible = false;
    }
    for (const m of this.meteors) {
      m.life = 0;
      m.meteorMesh.visible = false;
      m.warnRing.visible = false;
    }
    for (const pv of this.projVisuals) {
      pv.inUse = false;
      pv.root.visible = false;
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

  spawnCombo3Impact(x, z, ringColor = 0xffaa1a, flareColor = 0xffd066) {
    this.spawnFlare(x, 1.05, z, flareColor, 0.8, 4.6, 0.22, Math.PI / 4);
    this.spawnRing(x, 0.06, z, ringColor, 0.45, 4.2, 0.28, 0, 0, 0);
    this.spawnRing(x, 0.07, z, 0xfff4c2, 0.3, 5.4, 0.38, 0, 0, 0.045);
  }

  spawnPunchCone(x, y, z, yaw, colorHex = 0x38bdf8, s0 = 0.6, s1 = 1.48, stretchZ = 1.15, maxLife = 0.19) {
    const c = this.cones[this.coneCursor % this.cones.length];
    this.coneCursor++;
    c.mesh.position.set(x + Math.sin(yaw) * 0.45, y, z + Math.cos(yaw) * 0.45);
    c.mesh.rotation.set(0, yaw, 0);
    c.mat.color.setHex(colorHex);
    c.mat.opacity = 0.86;
    c.s0 = s0;
    c.s1 = s1;
    c.stretchZ = stretchZ;
    c.maxLife = maxLife;
    c.life = maxLife;
    c.mesh.scale.set(s0, s0, s0 * stretchZ);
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

  spawnRubberPunch(sx, sy, sz, yaw, length = 7.5) {
    const rp = this.rubberPunches[this.rubberCursor % this.rubberPunches.length];
    this.rubberCursor++;
    rp.grp.position.set(sx, sy, sz);
    rp.grp.rotation.set(0, yaw, 0);
    rp.maxLen = Math.max(1.5, length);
    rp.life = rp.maxLife;
    rp.armMat.opacity = 0.92;
    rp.fistMat.opacity = 0.96;
    rp.arm.scale.set(1, 1, 0.4);
    rp.fist.position.set(0, 0, 0.4);
    rp.grp.visible = true;
  }

  spawnWideSweep(x, y, z, yaw, radius = 5.8, colorHex = 0xf43f5e) {
    const ws = this.wideSweeps[this.wideSweepCursor % this.wideSweeps.length];
    this.wideSweepCursor++;
    ws.mesh.position.set(x, y, z);
    ws.mesh.rotation.set(0, yaw, 0);
    ws.mat.color.setHex(colorHex);
    ws.mat.opacity = 0.95;
    ws.targetScale = radius / 3.1;
    ws.life = ws.maxLife;
    ws.mesh.scale.set(0.45, 1, 0.45);
    ws.mesh.visible = true;
  }

  spawnLightningPillar(x, z, radius = 4.0, outerColor = 0x38bdf8, coreColor = 0xfef9c3) {
    const lp = this.lightningPillars[this.pillarCursor % this.lightningPillars.length];
    this.pillarCursor++;
    lp.grp.position.set(x, 0, z);
    lp.grp.scale.set(radius / 3.2, 1, radius / 3.2);
    lp.outerMat.color.setHex(outerColor);
    lp.coreMat.color.setHex(coreColor);
    lp.outerMat.opacity = 0.95;
    lp.coreMat.opacity = 1.0;
    lp.life = lp.maxLife;
    lp.grp.visible = true;
    this.spawnRing(x, 0.08, z, outerColor, 0.6, radius * 1.15, 0.36, 0, 0, 0);
    this.spawnRing(x, 0.1, z, coreColor, 0.3, radius * 0.85, 0.28, 0, 0, 0.04);
    this.spawnFlare(x, 1.8, z, coreColor, 1.2, 5.4, 0.3, 0);
  }

  spawnEnmaLightning(x, z, radius = 4.2) {
    this.spawnLightningPillar(x, z, radius, 0xa855f7, 0xfde047);
    this.spawnRing(x, 0.11, z, 0xfbbf24, 0.4, radius * 1.05, 0.34, 0, 0, 0.02);
  }

  spawnFrostDecal(x, z, radius = 5.8, duration = 3.5) {
    const fd = this.frostDecals[this.frostCursor % this.frostDecals.length];
    this.frostCursor++;
    fd.mesh.position.set(x, 0.05, z);
    fd.radius = radius;
    fd.maxLife = duration;
    fd.life = duration;
    fd.mesh.scale.set(0.4, 1, 0.4);
    fd.mat.opacity = 0.92;
    fd.mesh.visible = true;
    this.spawnRing(x, 0.08, z, 0x67e8f9, 0.5, radius * 1.06, 0.42, 0, 0, 0);
  }

  spawnDragonBreath(x, y, z, yaw, range = 8.5) {
    const s = range / 3.2;
    this.spawnPunchCone(x, y, z, yaw, 0xf97316, s * 0.65, s * 1.35, 1.65, 0.34);
    this.spawnPunchCone(x, y + 0.1, z, yaw - 0.22, 0xfbbf24, s * 0.5, s * 1.18, 1.5, 0.3);
    this.spawnPunchCone(x, y + 0.1, z, yaw + 0.22, 0xef4444, s * 0.5, s * 1.18, 1.5, 0.3);
  }

  spawnDragonMeteor(tx, tz, radius = 5.4, delay = 0.22) {
    const m = this.meteors[this.meteorCursor % this.meteors.length];
    this.meteorCursor++;
    m.tx = tx;
    m.tz = tz;
    m.radius = radius;
    m.maxLife = delay;
    m.life = delay;
    m.meteorMesh.position.set(tx - 2.6, 14.5, tz - 2.6);
    m.meteorMesh.visible = true;
    m.warnRing.position.set(tx, 0.06, tz);
    m.warnRing.scale.set(radius, 1, radius);
    m.warnRing.visible = true;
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
      c.mesh.scale.set(sc * 0.85, sc * 0.85, sc * c.stretchZ);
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

    for (const rp of this.rubberPunches) {
      if (rp.life <= 0) continue;
      rp.life = Math.max(0, rp.life - dt);
      const t = 1 - rp.life / rp.maxLife;
      const ext = t < 0.45 ? Math.sin((t / 0.45) * (Math.PI / 2)) : Math.cos(((t - 0.45) / 0.55) * (Math.PI / 2));
      const curLen = Math.max(0.4, rp.maxLen * ext);
      rp.arm.scale.set(1, 1, curLen);
      rp.fist.position.set(0, 0, curLen);
      const fade = t < 0.72 ? 1.0 : 1.0 - (t - 0.72) / 0.28;
      rp.armMat.opacity = fade * 0.9;
      rp.fistMat.opacity = fade * 0.95;
      if (rp.life <= 0) rp.grp.visible = false;
    }

    for (const ws of this.wideSweeps) {
      if (ws.life <= 0) continue;
      ws.life = Math.max(0, ws.life - dt);
      const t = 1 - ws.life / ws.maxLife;
      const sc = THREE.MathUtils.lerp(0.5, ws.targetScale, 1 - Math.pow(1 - t, 2.5));
      ws.mesh.scale.set(sc, 1, sc);
      ws.mat.opacity = (1 - t) * 0.92;
      if (ws.life <= 0) ws.mesh.visible = false;
    }

    for (const lp of this.lightningPillars) {
      if (lp.life <= 0) continue;
      lp.life = Math.max(0, lp.life - dt);
      const t = 1 - lp.life / lp.maxLife;
      lp.outerMat.opacity = (1 - t) * 0.92;
      lp.coreMat.opacity = Math.max(0, 1 - t * 1.25);
      const w = 1 - t * 0.45;
      lp.grp.scale.x = Math.max(0.3, w);
      lp.grp.scale.z = Math.max(0.3, w);
      if (lp.life <= 0) lp.grp.visible = false;
    }

    for (const fd of this.frostDecals) {
      if (fd.life <= 0) continue;
      fd.life = Math.max(0, fd.life - dt);
      const t = 1 - fd.life / fd.maxLife;
      const grow = Math.min(1, t * 7.5);
      const sc = fd.radius * (0.25 + 0.75 * grow);
      fd.mesh.scale.set(sc, 1, sc);
      fd.mesh.rotation.y += dt * 0.25;
      const fadeOut = fd.life < 0.7 ? fd.life / 0.7 : 1.0;
      fd.mat.opacity = (0.72 + Math.sin(t * 14) * 0.12) * fadeOut;
      if (fd.life <= 0) fd.mesh.visible = false;
    }

    for (const m of this.meteors) {
      if (m.life <= 0) continue;
      m.life = Math.max(0, m.life - dt);
      const t = 1 - m.life / m.maxLife;
      m.meteorMesh.position.set(
        THREE.MathUtils.lerp(m.tx - 2.6, m.tx, t),
        THREE.MathUtils.lerp(14.5, 0.7, t * t),
        THREE.MathUtils.lerp(m.tz - 2.6, m.tz, t),
      );
      m.ringMat.opacity = 0.35 + t * 0.55;
      if (m.life <= 0) {
        m.meteorMesh.visible = false;
        m.warnRing.visible = false;
      }
    }
  }
}

// ===== Bộ tổng hợp âm thanh Web Audio API thuần thủ tục =====

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.reverbNode = null;
    this.reverbWet = null;
    this.noiseBuffer = null;
    this.pinkNoiseBuffer = null;
    this.muted = false;
    this.unlocked = false;
    this.cooldowns = new Map();

    // Lớp nền không khí đấu trường & drone Boss
    this.ambienceMaster = null;
    this.bossDroneGain = null;
    this.ambienceStarted = false;
    this.ambienceState = {
      active: false,
      bossActive: false,
      ducked: true,
    };
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;

      // Bộ giới hạn âm lượng đầu ra tránh rè / vỡ tiếng trên loa điện thoại
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      const sampleRate = this.ctx.sampleRate;

      // Buffer nhiễu trắng dùng lại cho tiếng chém / va đập / nổ
      const noiseLen = Math.floor(sampleRate * 1.4);
      this.noiseBuffer = this.ctx.createBuffer(1, noiseLen, sampleRate);
      const nData = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        nData[i] = Math.random() * 2 - 1;
      }

      // Buffer nhiễu hồng (pink noise) mượt, không khựng vòng lặp cho gió cao nguyên
      const pinkLen = Math.floor(sampleRate * 3.0);
      this.pinkNoiseBuffer = this.ctx.createBuffer(1, pinkLen, sampleRate);
      const pData = this.pinkNoiseBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < pinkLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      // Crossfade mượt 60ms ở 2 đầu vòng lặp pink noise
      const fadeSamples = Math.min(Math.floor(sampleRate * 0.06), Math.floor(pinkLen * 0.1));
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        const tailIdx = pinkLen - fadeSamples + i;
        pData[i] = pData[i] * t + pData[tailIdx] * (1 - t);
      }

      // Tạo ConvolverNode 1 lần duy nhất từ impulse response procedural 0.6s (wet 38%)
      const irDuration = 0.6;
      const irLen = Math.floor(sampleRate * irDuration);
      const irBuf = this.ctx.createBuffer(2, irLen, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const chData = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / irLen;
          const decay = Math.pow(1 - t, 2.55);
          const white = Math.random() * 2 - 1;
          lp = lp * 0.44 + white * 0.56;
          chData[i] = lp * decay * (i < sampleRate * 0.015 ? (i / (sampleRate * 0.015)) : 1);
        }
      }
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = irBuf;
      this.reverbWet = this.ctx.createGain();
      this.reverbWet.gain.value = 0.38;
      this.reverbNode.connect(this.reverbWet);
      this.reverbWet.connect(this.master);

      this._initAmbience();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this._syncAmbience();
  }

  _initAmbience() {
    if (!this.ctx || !this.pinkNoiseBuffer || this.ambienceStarted) return;
    this.ambienceStarted = true;
    const now = this.ctx.currentTime;

    this.ambienceMaster = this.ctx.createGain();
    this.ambienceMaster.gain.setValueAtTime(0.0001, now);
    this.ambienceMaster.connect(this.master);

    // Gió cao nguyên qua cột đá: pink noise + LFO 0.08Hz quét filter chậm
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = this.pinkNoiseBuffer;
    windSrc.loop = true;

    const windLp = this.ctx.createBiquadFilter();
    windLp.type = 'lowpass';
    windLp.frequency.setValueAtTime(680, now);
    windLp.Q.value = 0.7;

    const windBp = this.ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.setValueAtTime(360, now);
    windBp.Q.value = 1.35;

    const windLfo = this.ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.08, now);
    const windLfoGain = this.ctx.createGain();
    windLfoGain.gain.setValueAtTime(175, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBp.frequency);

    const windGain = this.ctx.createGain();
    windGain.gain.setValueAtTime(0.45, now);

    windSrc.connect(windLp);
    windLp.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(this.ambienceMaster);

    // Tầng gió trầm rất khẽ giữ độ thoáng không gian
    const subWindGain = this.ctx.createGain();
    subWindGain.gain.setValueAtTime(0.16, now);
    windLp.connect(subWindGain);
    subWindGain.connect(this.ambienceMaster);

    windSrc.start(now);
    windLfo.start(now);

    // Drone trầm 55Hz rất khẽ khi Boss xuất hiện ở lượt 5
    this.bossDroneGain = this.ctx.createGain();
    this.bossDroneGain.gain.setValueAtTime(0.0001, now);
    this.bossDroneGain.connect(this.ambienceMaster);

    const droneLp = this.ctx.createBiquadFilter();
    droneLp.type = 'lowpass';
    droneLp.frequency.setValueAtTime(140, now);
    droneLp.connect(this.bossDroneGain);

    const droneOsc1 = this.ctx.createOscillator();
    droneOsc1.type = 'sine';
    droneOsc1.frequency.setValueAtTime(55, now);
    const droneOsc1G = this.ctx.createGain();
    droneOsc1G.gain.setValueAtTime(0.75, now);
    droneOsc1.connect(droneOsc1G);
    droneOsc1G.connect(droneLp);

    const droneOsc2 = this.ctx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.setValueAtTime(55.4, now);
    const droneOsc2G = this.ctx.createGain();
    droneOsc2G.gain.setValueAtTime(0.25, now);
    droneOsc2.connect(droneOsc2G);
    droneOsc2G.connect(droneLp);

    droneOsc1.start(now);
    droneOsc2.start(now);
  }

  setAmbienceState(partial = {}) {
    this.ambienceState = {
      ...this.ambienceState,
      ...partial,
    };
    this._syncAmbience();
  }

  _syncAmbience() {
    if (!this.ctx || !this.ambienceMaster || !this.bossDroneGain) return;
    const now = this.ctx.currentTime;
    const { active, bossActive, ducked } = this.ambienceState;
    let targetMaster = 0.0001;
    if (!this.muted && active) {
      targetMaster = ducked ? 0.016 : 0.062;
    } else if (!this.muted && !active) {
      targetMaster = 0.012;
    }
    const targetDrone = !this.muted && active && bossActive ? (ducked ? 0.14 : 0.38) : 0.0001;
    this.ambienceMaster.gain.setTargetAtTime(targetMaster, now, 0.24);
    this.bossDroneGain.gain.setTargetAtTime(targetDrone, now, 0.28);
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
    if (this.master && this.ctx) {
      this.master.gain.setValueAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime);
    }
    this._syncAmbience();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _randPitch(spread = 0.1) {
    return 1 + (Math.random() * 2 - 1) * spread;
  }

  _canPlay(key, cooldownMs = 55) {
    if (!this.ctx || this.muted) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.cooldowns.get(key) || 0;
    if (nowMs - prev < cooldownMs) return false;
    this.cooldowns.set(key, nowMs);
    return true;
  }

  _routeGain(gainNode, reverbSend = 0) {
    gainNode.connect(this.master);
    if (reverbSend > 0 && this.reverbNode) {
      const send = this.ctx.createGain();
      send.gain.value = reverbSend;
      gainNode.connect(send);
      send.connect(this.reverbNode);
    }
  }

  _noiseBurst(
    duration,
    startFreq,
    endFreq,
    gainVal,
    filterType = 'bandpass',
    q = 1.4,
    delay = 0,
    reverbSend = 0.12,
    attack = 0.012,
    tremoloHz = 0,
  ) {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = duration > 1.3;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(30, startFreq), t0);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + Math.max(0.02, duration));
    }
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), t0 + Math.min(attack, duration * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, duration));

    src.connect(filter);
    if (tremoloHz > 0) {
      const amGain = this.ctx.createGain();
      amGain.gain.setValueAtTime(0.56, t0);
      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(tremoloHz, t0);
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.setValueAtTime(0.44, t0);
      lfo.connect(lfoDepth);
      lfoDepth.connect(amGain.gain);
      filter.connect(amGain);
      amGain.connect(g);
      lfo.start(t0);
      lfo.stop(t0 + duration + 0.04);
    } else {
      filter.connect(g);
    }

    this._routeGain(g, reverbSend);
    src.start(t0);
    src.stop(t0 + duration + 0.04);
  }

  _tone(
    duration,
    startFreq,
    endFreq,
    gainVal,
    type = 'triangle',
    delay = 0,
    filterFreq = 0,
    reverbSend = 0.1,
    attack = 0.01,
  ) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + Math.max(0.02, duration));
    }

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), t0 + Math.min(attack, duration * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, duration));

    if (filterFreq > 0) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(filterFreq, t0);
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }

    this._routeGain(g, reverbSend);
    osc.start(t0);
    osc.stop(t0 + duration + 0.04);
  }

  // Nút giao diện nhẹ hơn âm chiến đấu ~55–60%, lệch cao độ ±10%
  playUiClick() {
    if (!this._canPlay('uiClick', 40)) return;
    const p = this._randPitch(0.1);
    this._tone(0.048, 760 * p, 420 * p, 0.085, 'triangle', 0, 2200, 0.08, 0.004);
    this._noiseBurst(0.032, 2400 * p, 1200 * p, 0.055, 'bandpass', 1.8, 0, 0.06, 0.003);
  }

  // Thì 1 tiếng chém kiếm: gió rít bandpass quét nhanh 2600Hz -> 420Hz rõ nét, lệch ±10% mỗi nhát
  playSwordSwing(comboIndex) {
    if (!this._canPlay('swing', 48)) return;
    const idx = comboIndex % 3;
    const p = this._randPitch(0.1);
    const dur = idx === 2 ? 0.27 : 0.19;
    const gainMain = idx === 2 ? 0.52 : idx === 1 ? 0.43 : 0.4;
    // Tiếng gió rít cắt không khí 2600Hz -> 420Hz
    this._noiseBurst(dur, 2600 * p, 420 * p, gainMain, 'bandpass', 1.85, 0, idx === 2 ? 0.28 : 0.16, 0.012);
    // Lớp mép thép xé gió dải cao
    this._noiseBurst(dur * 0.72, 4100 * p, 1350 * p, idx === 2 ? 0.2 : 0.14, 'highpass', 1.2, 0.008, idx === 2 ? 0.26 : 0.14, 0.008);
    // Lớp lực đẩy thân kiếm ở nhịp 3
    if (idx === 2) {
      this._noiseBurst(0.24, 480 * p, 150 * p, 0.22, 'lowpass', 1.0, 0.01, 0.24, 0.015);
    }
  }

  // Tiếng đấm Ô 1: sub-bass 150Hz -> 32Hz + tiếng va chạm da/giáp dải trung 600Hz (±10%)
  playPunch(comboIndex) {
    if (!this._canPlay('punch', 48)) return;
    const isFinisher = comboIndex % 3 === 2;
    const p = this._randPitch(0.1);
    // Cú đấm sub-bass 150Hz -> 32Hz chắc nặng
    this._tone(isFinisher ? 0.22 : 0.16, 150 * p, 32, isFinisher ? 0.42 : 0.34, 'sine', 0, 0, isFinisher ? 0.3 : 0.16, 0.006);
    this._tone(isFinisher ? 0.19 : 0.14, 145 * p, 38, isFinisher ? 0.26 : 0.2, 'triangle', 0, 480, 0.18, 0.006);
    // Tiếng va chạm da/giáp ngắn dải trung 600Hz
    this._noiseBurst(isFinisher ? 0.11 : 0.08, 720 * p, 480 * p, isFinisher ? 0.36 : 0.28, 'bandpass', 1.55, 0, 0.16, 0.005);
    // Tiếng gió nắm đấm lướt nhanh
    this._noiseBurst(isFinisher ? 0.14 : 0.1, 1480 * p, 320 * p, isFinisher ? 0.24 : 0.18, 'bandpass', 1.3, 0, 0.14, 0.006);
  }

  // Thì 2 ngay khi trúng địch: nổ sub-bass 130Hz -> 36Hz + thép rít ngắn 3200-4800Hz (nhịp 3 vang lớn hơn)
  playHitBoss(isHeavy, isCrit, meta = {}) {
    if (!this._canPlay('hitBoss', 45)) return;
    const p = this._randPitch(0.1);
    const isPunchLike = meta.kind === 'brawler' || meta.fruitId === 'rubber';
    const isFinisher = Boolean(meta.isFinisher || meta.comboIndex === 2 || isCrit);
    const reverbAmount = isFinisher ? 0.56 : isHeavy ? 0.34 : 0.2;

    if (isPunchLike) {
      // Trúng đấm / Cao Su: cú đập sub-bass 150Hz -> 32Hz + tiếng da/giáp 600Hz
      this._tone(isFinisher ? 0.28 : 0.22, 150 * p, 32, isFinisher ? 0.46 : 0.38, 'sine', 0, 0, reverbAmount, 0.005);
      this._tone(isFinisher ? 0.24 : 0.19, 138 * p, 38, isFinisher ? 0.28 : 0.22, 'sawtooth', 0, 520, reverbAmount * 0.7, 0.006);
      this._noiseBurst(0.11, 740 * p, 460 * p, isFinisher ? 0.42 : 0.34, 'bandpass', 1.5, 0, reverbAmount * 0.8, 0.004);
      if (isCrit) {
        this._tone(0.24, 920 * p, 1280 * p, 0.14, 'triangle', 0.01, 2800, 0.42, 0.005);
      }
      return;
    }

    // Trúng kiếm / chiêu: sub-bass 130Hz -> 36Hz + thép rít 3200Hz-4800Hz
    const subDur = isFinisher ? 0.28 : isHeavy ? 0.22 : 0.16;
    const subGain = isFinisher ? 0.46 : isHeavy ? 0.38 : 0.3;
    this._tone(subDur, 130 * p, 36, subGain, 'sine', 0, 0, reverbAmount, 0.004);
    this._tone(subDur * 0.88, 146 * p, 42, subGain * 0.62, 'sawtooth', 0, 480, reverbAmount * 0.8, 0.005);

    // Tiếng thép rít ngắn dải 3200Hz - 4800Hz
    this._noiseBurst(isFinisher ? 0.14 : 0.1, 4750 * p, 3250 * p, isFinisher ? 0.36 : 0.27, 'bandpass', 2.4, 0, reverbAmount, 0.003);
    this._tone(isFinisher ? 0.16 : 0.095, 3600 * p, 4450 * p, isFinisher ? 0.14 : 0.1, 'triangle', 0, 5200, reverbAmount + 0.1, 0.004);

    if (isFinisher) {
      // Đuôi vang kim loại thứ 2 cho nhịp 3 / chí mạng
      this._noiseBurst(0.2, 3900 * p, 2200 * p, 0.22, 'highpass', 1.5, 0.022, 0.6, 0.006);
    }
  }

  playPlayerHit() {
    if (!this._canPlay('playerHit', 75)) return;
    const p = this._randPitch(0.09);
    this._tone(0.28, 145 * p, 34, 0.4, 'sine', 0, 0, 0.22, 0.005);
    this._tone(0.25, 135 * p, 38, 0.28, 'sawtooth', 0, 540, 0.22, 0.006);
    this._noiseBurst(0.2, 820 * p, 180 * p, 0.32, 'bandpass', 1.2, 0, 0.18, 0.006);
  }

  playDash() {
    if (!this._canPlay('dash', 55)) return;
    const p = this._randPitch(0.1);
    this._noiseBurst(0.18, 1650 * p, 280 * p, 0.18, 'bandpass', 1.35, 0, 0.18, 0.008);
    this._tone(0.14, 280 * p, 110 * p, 0.08, 'triangle', 0, 680, 0.12);
  }

  playDashSlash() {
    if (!this._canPlay('dashSlash', 55)) return;
    const p = this._randPitch(0.1);
    this._noiseBurst(0.26, 2900 * p, 390 * p, 0.44, 'bandpass', 1.9, 0, 0.32, 0.008);
    this._noiseBurst(0.16, 4400 * p, 2600 * p, 0.22, 'highpass', 1.3, 0.01, 0.32, 0.005);
    this._tone(0.24, 155 * p, 42, 0.3, 'sawtooth', 0.01, 640, 0.28);
  }

  playPerfectDodge() {
    if (!this._canPlay('perfectDodge', 80)) return;
    // Chuông pha lê vang ngân trong trẻo
    this._tone(0.55, 880, 884, 0.2, 'triangle', 0, 3400, 0.48, 0.006);
    this._tone(0.68, 1318.5, 1322, 0.16, 'sine', 0.028, 0, 0.54, 0.006);
    this._tone(0.78, 1760, 1764, 0.13, 'sine', 0.056, 0, 0.58, 0.006);
    this._noiseBurst(0.2, 3600, 1900, 0.13, 'highpass', 1.4, 0, 0.34);
  }

  // Bước chân Boss nhỏ hơn tiếng chiến đấu ~55–60%, lệch cao độ ±10%
  playBossStep() {
    if (!this._canPlay('bossStep', 70)) return;
    const p = this._randPitch(0.1);
    this._tone(0.18, 68 * p, 28, 0.12, 'sine', 0, 0, 0.18, 0.008);
    this._noiseBurst(0.12, 240 * p, 82 * p, 0.08, 'lowpass', 0.9, 0, 0.14, 0.008);
  }

  playBossTelegraph(attackId) {
    if (!this._canPlay('telegraph', 70)) return;
    const p = this._randPitch(0.08);
    if (attackId === 'slam') {
      this._tone(0.46, 86 * p, 205 * p, 0.2, 'sawtooth', 0, 740, 0.3);
      this._tone(0.44, 128 * p, 306 * p, 0.12, 'triangle', 0.02, 0, 0.32);
    } else {
      this._tone(0.38, 112 * p, 265 * p, 0.18, 'sawtooth', 0, 840, 0.28);
    }
    this._noiseBurst(0.36, 280 * p, 880 * p, 0.14, 'bandpass', 2.0, 0, 0.26);
  }

  playBossSweep() {
    if (!this._canPlay('bossSweep', 70)) return;
    const p = this._randPitch(0.09);
    this._noiseBurst(0.38, 920 * p, 140 * p, 0.4, 'lowpass', 1.2, 0, 0.34);
    this._tone(0.34, 124 * p, 38, 0.3, 'sawtooth', 0, 560, 0.28);
  }

  playBossCharge() {
    if (!this._canPlay('bossCharge', 75)) return;
    const p = this._randPitch(0.09);
    this._noiseBurst(0.46, 720 * p, 180 * p, 0.36, 'bandpass', 1.0, 0, 0.32);
    this._tone(0.42, 96 * p, 44, 0.3, 'sawtooth', 0, 500, 0.28);
  }

  playBossSlam() {
    if (!this._canPlay('bossSlam', 75)) return;
    const p = this._randPitch(0.08);
    this._tone(0.56, 112 * p, 26, 0.44, 'sine', 0, 0, 0.42, 0.006);
    this._tone(0.42, 140 * p, 36, 0.26, 'sawtooth', 0, 440, 0.34, 0.008);
    this._noiseBurst(0.5, 580 * p, 85, 0.4, 'lowpass', 0.85, 0, 0.36, 0.008);
  }

  playPhase2Roar() {
    if (!this._canPlay('phase2Roar', 80)) return;
    this.playBossSpawnRoar();
  }

  // Boss gầm xuất hiện: 3 sawtooth 55-85Hz + tầng sub-bass 42Hz + AM tremolo 24Hz lên nhiễu khàn 280Hz + vang ConvolverNode
  playBossSpawnRoar() {
    if (!this._canPlay('bossSpawnRoar', 80)) return;
    const t0 = this.ctx.currentTime;
    const dur = 1.25;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3.0;
    lp.frequency.setValueAtTime(115, t0);
    lp.frequency.exponentialRampToValueAtTime(820, t0 + 0.36);
    lp.frequency.exponentialRampToValueAtTime(135, t0 + dur);

    const mix = this.ctx.createGain();
    mix.gain.setValueAtTime(0.0001, t0);
    mix.gain.linearRampToValueAtTime(0.42, t0 + 0.12);
    mix.gain.setValueAtTime(0.38, t0 + 0.55);
    mix.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    lp.connect(mix);
    this._routeGain(mix, 0.62);

    const freqs = [
      [57, 48],
      [69, 57],
      [83, 67],
    ];
    for (const [fStart, fEnd] of freqs) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);
      osc.connect(lp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    // Tầng sub-bass 42Hz tạo lực gầm rung sàn
    this._tone(1.22, 43, 33, 0.42, 'sine', 0, 0, 0.48, 0.08);
    this._tone(1.18, 42, 31, 0.2, 'triangle', 0.02, 120, 0.4, 0.08);

    // Nhiễu khàn 280Hz điều biến AM tremolo ~24Hz tạo độ gằn cổ họng quái vật
    this._noiseBurst(1.18, 285, 225, 0.4, 'bandpass', 2.3, 0.02, 0.58, 0.08, 24);
  }

  // Boss gầm khi gục: trượt 75Hz -> 26Hz + tầng sub 42Hz + nhiễu khàn AM 24Hz + năng lượng tan biến
  playBossDefeatRoar() {
    if (!this._canPlay('bossDefeatRoar', 80)) return;
    const t0 = this.ctx.currentTime;
    const dur = 1.5;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2.2;
    lp.frequency.setValueAtTime(680, t0);
    lp.frequency.exponentialRampToValueAtTime(90, t0 + dur);

    const mix = this.ctx.createGain();
    mix.gain.setValueAtTime(0.0001, t0);
    mix.gain.linearRampToValueAtTime(0.42, t0 + 0.08);
    mix.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    lp.connect(mix);
    this._routeGain(mix, 0.62);

    const layers = [
      ['sawtooth', 75, 26],
      ['sawtooth', 72.5, 25],
      ['triangle', 112, 39],
    ];
    for (const [wave, f1, f2] of layers) {
      const osc = this.ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(f1, t0);
      osc.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      osc.connect(lp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }

    // Tầng sub-bass 42Hz tụt sâu khi gục
    this._tone(1.48, 42, 22, 0.42, 'sine', 0, 0, 0.48, 0.06);
    // Nhiễu khàn 280Hz gằn cổ họng AM 24Hz
    this._noiseBurst(1.38, 290, 95, 0.36, 'bandpass', 1.9, 0.03, 0.56, 0.06, 24);
    // Lớp tinh thể / năng lượng tan biến ở nửa sau
    this._noiseBurst(0.88, 3000, 620, 0.2, 'bandpass', 2.4, 0.48, 0.54, 0.08);
    this._tone(0.76, 860, 290, 0.13, 'triangle', 0.52, 2200, 0.48);
  }

  playStageClear() {
    if (!this._canPlay('stageClear', 80)) return;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, i) => {
      const d = i * 0.11;
      this._tone(0.88, freq, freq, 0.16, 'triangle', d, 2600, 0.48, 0.02);
      this._tone(0.78, freq * 0.5, freq * 0.5, 0.12, 'sawtooth', d, 1100, 0.36, 0.025);
      this._tone(1.02, freq * 2, freq * 2, 0.08, 'sine', d + 0.01, 0, 0.52, 0.01);
    });
  }

  playVictory() {
    if (!this._canPlay('victory', 80)) return;
    const chord = [
      [392.0, 0],
      [493.88, 0.12],
      [587.33, 0.24],
      [783.99, 0.38],
      [987.77, 0.54],
    ];
    for (const [freq, d] of chord) {
      this._tone(1.38, freq, freq, 0.17, 'triangle', d, 2800, 0.52, 0.02);
      this._tone(1.28, freq * 0.5, freq * 0.5, 0.13, 'sawtooth', d, 1200, 0.4, 0.025);
      this._tone(1.48, freq * 2, freq * 2, 0.09, 'sine', d + 0.015, 0, 0.56, 0.01);
    }
  }

  playDefeat() {
    if (!this._canPlay('defeat', 80)) return;
    this._tone(0.95, 196, 123.5, 0.24, 'sawtooth', 0, 820, 0.4, 0.02);
    this._tone(1.25, 146.8, 73.4, 0.24, 'sawtooth', 0.26, 680, 0.44, 0.02);
    this._noiseBurst(0.85, 520, 120, 0.18, 'lowpass', 1.1, 0.08, 0.36);
  }

  playParryRaise() {
    if (!this._canPlay('parryRaise', 55)) return;
    const p = this._randPitch(0.08);
    this._noiseBurst(0.11, 2200 * p, 960 * p, 0.12, 'bandpass', 2.4, 0, 0.14);
    this._tone(0.09, 560 * p, 390 * p, 0.075, 'triangle', 0, 1400, 0.14);
  }

  playParrySuccess() {
    if (!this._canPlay('parrySuccess', 65)) return;
    const p = this._randPitch(0.06);
    // Tiếng thép vang ngân sắc nét + cú đập dội lực
    this._tone(0.24, 155 * p, 42, 0.34, 'sine', 0, 0, 0.38, 0.004);
    this._tone(0.58, 1046.5 * p, 987.7 * p, 0.28, 'triangle', 0, 3800, 0.5, 0.005);
    this._tone(0.78, 1568 * p, 1566 * p, 0.22, 'sine', 0.018, 0, 0.54, 0.005);
    this._tone(0.88, 2093 * p, 1975 * p, 0.15, 'sine', 0.036, 0, 0.56, 0.005);
    this._noiseBurst(0.2, 4100 * p, 920 * p, 0.34, 'highpass', 1.6, 0, 0.36, 0.004);
  }

  playPillarShatter() {
    if (!this._canPlay('pillarShatter', 70)) return;
    const p = this._randPitch(0.08);
    this._tone(0.48, 108 * p, 26, 0.44, 'sawtooth', 0, 440, 0.38);
    this._tone(0.54, 72 * p, 22, 0.42, 'sine', 0, 0, 0.36);
    this._noiseBurst(0.6, 780 * p, 95, 0.44, 'lowpass', 0.9, 0, 0.34);
    this._noiseBurst(0.14, 2700 * p, 780 * p, 0.24, 'bandpass', 2.0, 0.02, 0.26);
    this._noiseBurst(0.12, 3200 * p, 920 * p, 0.2, 'bandpass', 2.3, 0.085, 0.26);
    this._noiseBurst(0.14, 2400 * p, 620 * p, 0.16, 'bandpass', 1.9, 0.155, 0.26);
  }

  // Âm nhận xu nhỏ hơn âm chiến đấu ~55–60%, lệch cao độ ±8%
  playCoin() {
    if (!this._canPlay('coin', 48)) return;
    const p = this._randPitch(0.08);
    this._tone(0.14, 1174.66 * p, 1318.5 * p, 0.1, 'triangle', 0, 4200, 0.26, 0.004);
    this._tone(0.22, 1567.98 * p, 2093.0 * p, 0.09, 'sine', 0.05, 0, 0.3, 0.004);
    this._tone(0.14, 2349.32 * p, 2349.32 * p, 0.05, 'sine', 0.09, 0, 0.32, 0.004);
  }

  playDissolve(isBoss = false) {
    if (!this._canPlay('dissolve', 65)) return;
    const p = this._randPitch(0.09);
    this._noiseBurst(isBoss ? 0.65 : 0.48, 3200 * p, 680 * p, isBoss ? 0.24 : 0.2, 'bandpass', 2.2, 0, 0.46);
    this._tone(0.32, 1480 * p, 920 * p, 0.12, 'sine', 0, 0, 0.42, 0.008);
    this._tone(0.38, 1120 * p, 640 * p, 0.1, 'triangle', 0.06, 2800, 0.42, 0.008);
    this._tone(0.42, 820 * p, 410 * p, 0.08, 'sine', 0.12, 0, 0.42, 0.008);
  }

  playPortal(isBoss = false) {
    if (!this._canPlay('portal', 80)) return;
    const dur = isBoss ? 1.05 : 0.72;
    this._tone(dur, isBoss ? 82 : 130, isBoss ? 220 : 340, isBoss ? 0.24 : 0.18, 'sawtooth', 0, 720, 0.46, 0.12);
    this._tone(dur, isBoss ? 123 : 196, isBoss ? 330 : 520, isBoss ? 0.17 : 0.13, 'triangle', 0.04, 1400, 0.48, 0.12);
    this._noiseBurst(dur * 0.9, 320, isBoss ? 1500 : 1900, isBoss ? 0.2 : 0.14, 'bandpass', 2.6, 0.05, 0.42, 0.14);
  }

  playFruitPurchase() {
    if (!this._canPlay('purchase', 70)) return;
    this._tone(0.2, 523.25, 659.25, 0.16, 'triangle', 0, 2600, 0.36);
    this._tone(0.24, 659.25, 783.99, 0.16, 'triangle', 0.075, 2800, 0.38);
    this._tone(0.4, 1046.5, 1318.5, 0.18, 'sine', 0.15, 0, 0.46);
  }

  playBurnTick() {
    if (!this._canPlay('burnTick', 65)) return;
    const p = this._randPitch(0.11);
    this._noiseBurst(0.11, 2150 * p, 620 * p, 0.15, 'bandpass', 2.2, 0, 0.16, 0.008);
    this._noiseBurst(0.09, 920 * p, 240 * p, 0.12, 'lowpass', 1.0, 0.025, 0.14, 0.01);
  }

  playFruitSkill(fruitId, key) {
    if (!this._canPlay(`fruit_${fruitId}_${key}`, 55)) return;
    const p = this._randPitch(0.1);
    if (fruitId === 'rubber') {
      if (key === 'z') {
        // Kéo giãn cao su -> nổ cú đấm sub-bass 150Hz -> 32Hz + tiếng da/giáp 600Hz
        this._tone(0.14, 165 * p, 470 * p, 0.2, 'triangle', 0, 1500, 0.2, 0.006);
        this._tone(0.24, 150 * p, 32, 0.4, 'sine', 0.05, 0, 0.28, 0.006);
        this._tone(0.2, 138 * p, 42, 0.26, 'sawtooth', 0.05, 620, 0.24, 0.006);
        this._noiseBurst(0.12, 720 * p, 460 * p, 0.34, 'bandpass', 1.5, 0.05, 0.22, 0.005);
      } else {
        // Chấn động cao su: sub-bass 150Hz -> 30Hz + va chạm 600Hz + sóng xung kích vang
        this._tone(0.36, 150 * p, 30, 0.46, 'sine', 0, 0, 0.44, 0.008);
        this._tone(0.32, 185 * p, 40, 0.32, 'sawtooth', 0.01, 760, 0.38, 0.008);
        this._noiseBurst(0.14, 740 * p, 440 * p, 0.38, 'bandpass', 1.4, 0.01, 0.32, 0.005);
        this._noiseBurst(0.28, 1200 * p, 180, 0.3, 'lowpass', 1.0, 0.02, 0.36, 0.01);
      }
    } else if (fruitId === 'lightning') {
      if (key === 'z') {
        this._noiseBurst(0.09, 4600 * p, 1600 * p, 0.28, 'highpass', 1.8, 0, 0.3, 0.004);
        this._noiseBurst(0.12, 3900 * p, 950 * p, 0.24, 'bandpass', 2.6, 0.052, 0.32, 0.004);
        this._tone(0.2, 640 * p, 88, 0.26, 'sawtooth', 0.01, 2200, 0.26);
        this._tone(0.18, 130 * p, 36, 0.24, 'sine', 0.01, 0, 0.24);
      } else {
        this._noiseBurst(0.15, 4800 * p, 1100 * p, 0.32, 'highpass', 1.4, 0, 0.36, 0.004);
        this._tone(0.48, 145 * p, 32, 0.42, 'sawtooth', 0.015, 640, 0.48);
        this._tone(0.56, 94 * p, 26, 0.42, 'sine', 0.02, 0, 0.46);
        this._noiseBurst(0.52, 460 * p, 75, 0.36, 'lowpass', 0.9, 0.03, 0.42);
      }
    } else if (fruitId === 'flame') {
      if (key === 'z') {
        this._noiseBurst(0.32, 680 * p, 165 * p, 0.36, 'lowpass', 1.0, 0, 0.32, 0.016);
        this._noiseBurst(0.24, 1750 * p, 480 * p, 0.18, 'bandpass', 1.6, 0.02, 0.26);
        this._tone(0.24, 165 * p, 52, 0.24, 'sawtooth', 0, 540, 0.24);
      } else {
        this._noiseBurst(0.44, 820 * p, 140, 0.38, 'lowpass', 0.95, 0, 0.38, 0.015);
        this._tone(0.36, 145 * p, 40, 0.3, 'sawtooth', 0, 560, 0.32);
        this._noiseBurst(0.12, 2400 * p, 680 * p, 0.2, 'bandpass', 2.1, 0.06, 0.26);
        this._noiseBurst(0.12, 2200 * p, 540 * p, 0.18, 'bandpass', 2.1, 0.16, 0.26);
        this._noiseBurst(0.12, 2000 * p, 480 * p, 0.15, 'bandpass', 2.1, 0.26, 0.26);
      }
    } else if (fruitId === 'ice') {
      if (key === 'z') {
        this._tone(0.22, 1480 * p, 1975 * p, 0.18, 'sine', 0, 0, 0.4, 0.005);
        this._tone(0.26, 1975 * p, 2489 * p, 0.14, 'triangle', 0.03, 4400, 0.44, 0.005);
        this._tone(0.3, 2637 * p, 2960 * p, 0.1, 'sine', 0.065, 0, 0.46, 0.005);
        this._noiseBurst(0.18, 3600 * p, 1200 * p, 0.18, 'highpass', 1.8, 0, 0.3);
      } else {
        this._tone(0.34, 175 * p, 42, 0.3, 'triangle', 0, 740, 0.34);
        this._noiseBurst(0.1, 3400 * p, 1100 * p, 0.26, 'bandpass', 2.4, 0, 0.32, 0.004);
        this._noiseBurst(0.1, 2900 * p, 880 * p, 0.24, 'bandpass', 2.6, 0.065, 0.32, 0.004);
        this._noiseBurst(0.12, 2400 * p, 680 * p, 0.22, 'bandpass', 2.5, 0.14, 0.32, 0.004);
        this._tone(0.36, 1568 * p, 1760 * p, 0.12, 'sine', 0.04, 0, 0.42);
      }
    } else if (fruitId === 'dragon') {
      if (key === 'z') {
        this._tone(0.55, 118 * p, 42, 0.36, 'sawtooth', 0, 580, 0.46, 0.04);
        this._tone(0.52, 84 * p, 34, 0.3, 'sawtooth', 0.03, 440, 0.44, 0.04);
        this._noiseBurst(0.54, 420 * p, 160 * p, 0.34, 'bandpass', 1.8, 0.02, 0.42, 0.04, 22);
      } else {
        this._noiseBurst(0.28, 3400 * p, 520 * p, 0.26, 'bandpass', 2.6, 0, 0.36, 0.02);
        this._tone(0.26, 980 * p, 180 * p, 0.2, 'triangle', 0, 2400, 0.32, 0.02);
        this._tone(0.54, 124 * p, 26, 0.42, 'sawtooth', 0.2, 540, 0.5, 0.01);
        this._tone(0.58, 84 * p, 24, 0.4, 'sine', 0.21, 0, 0.48, 0.01);
        this._noiseBurst(0.52, 680 * p, 82, 0.4, 'lowpass', 0.9, 0.21, 0.44, 0.01);
      }
    }
  }

  playBossSpikes() {
    if (!this._canPlay('bossSpikes', 55)) return;
    const p = this._randPitch(0.08);
    this._tone(0.18, 130 * p, 44, 0.3, 'sawtooth', 0, 460, 0.3);
    this._noiseBurst(0.16, 1450 * p, 260, 0.26, 'bandpass', 1.8, 0, 0.26, 0.004);
  }

  playBossMeteorDrop() {
    if (!this._canPlay('bossMeteor', 65)) return;
    const p = this._randPitch(0.08);
    this._noiseBurst(0.24, 2600 * p, 420 * p, 0.2, 'bandpass', 2.2, 0, 0.28, 0.01);
    this._tone(0.36, 118 * p, 28, 0.38, 'sawtooth', 0.12, 520, 0.42, 0.008);
    this._tone(0.38, 82 * p, 24, 0.36, 'sine', 0.13, 0, 0.4, 0.008);
  }

  playBossHalfArena() {
    if (!this._canPlay('bossHalfArena', 120)) return;
    const p = this._randPitch(0.06);
    this._noiseBurst(0.42, 2400 * p, 340 * p, 0.34, 'bandpass', 1.6, 0, 0.46, 0.01);
    this._tone(0.44, 156 * p, 34, 0.38, 'sawtooth', 0, 720, 0.48, 0.008);
    this._tone(0.48, 96 * p, 28, 0.34, 'sine', 0.02, 0, 0.46, 0.008);
  }

  playBossPhantoms() {
    if (!this._canPlay('bossPhantoms', 100)) return;
    const p = this._randPitch(0.08);
    this._noiseBurst(0.26, 3600 * p, 720 * p, 0.28, 'bandpass', 2.4, 0, 0.38, 0.006);
    this._noiseBurst(0.24, 3200 * p, 640 * p, 0.24, 'bandpass', 2.4, 0.07, 0.38, 0.006);
    this._tone(0.24, 620 * p, 190 * p, 0.18, 'triangle', 0, 2600, 0.32);
  }

  playSwordSpecial(kind) {
    if (!this._canPlay(`swordSp_${kind}`, 65)) return;
    const p = this._randPitch(0.08);
    if (kind === 'wave') {
      this._noiseBurst(0.22, 3100 * p, 580 * p, 0.24, 'bandpass', 2.4, 0, 0.34, 0.005);
      this._tone(0.24, 420 * p, 155 * p, 0.22, 'sawtooth', 0, 1400, 0.32);
    } else if (kind === 'enma') {
      this._noiseBurst(0.14, 4600 * p, 1100 * p, 0.3, 'highpass', 1.6, 0, 0.38, 0.004);
      this._tone(0.36, 150 * p, 32, 0.38, 'sawtooth', 0.01, 680, 0.44);
      this._tone(0.4, 96 * p, 26, 0.36, 'sine', 0.015, 0, 0.42);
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

    // Đạn bay, chấn động trễ & vùng băng cho 5 Trái năng lực
    this.projectiles = [];
    this.delayedImpacts = [];
    this.frostZones = [];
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
    for (const p of this.projectiles) {
      if (p.visual) this.vfx?.releaseProjectileVisual(p.visual);
    }
    this.projectiles.length = 0;
    this.delayedImpacts.length = 0;
    this.frostZones.length = 0;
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

  spawnFruitProjectile(opts) {
    const visual = this.vfx?.acquireProjectileVisual(opts.visualKind);
    if (visual) {
      visual.root.position.set(opts.x, opts.y, opts.z);
      visual.root.rotation.set(0, Math.atan2(opts.dx, opts.dz), 0);
    }
    this.projectiles.push({
      ...opts,
      traveled: 0,
      visual,
    });
  }

  scheduleDelayedImpact(impact) {
    this.delayedImpacts.push(impact);
  }

  addFrostZone(x, z, radius, duration, slowFactor) {
    this.frostZones.push({ x, z, radius, life: duration, slowFactor });
  }

  _applyHitToEnemy(player, boss, info, pillars) {
    const empowerMul = player.consumeEmpower();
    const stunMul = boss.isStunned?.() ? BOSS.stunDamageMultiplier : 1.0;
    const totalMul = empowerMul * stunMul;
    const isCrit = totalMul > 1.05;
    const isHeavy = info.heavy || isCrit;
    const dmg = Math.max(1, Math.round(info.damage * totalMul));

    this.totalDamageDealt += dmg;
    boss.takeDamage(dmg, this.sound, () => {
      this.addShake(0.68);
      this.cb.onPhase2?.();
    });

    if (info.stunDuration > 0) {
      boss.enterStun?.(info.stunDuration);
    }
    if (info.slowDuration > 0) {
      boss.applySlow?.(info.slowFactor || 0.35, info.slowDuration);
    }
    if (info.burnTicks > 0) {
      const tickDmg = computeFruitBurnTickDamage(info.fruitId, info.skillKey, player.meleeLevel || 0);
      boss.applyBurn?.(info.burnTicks, tickDmg, info.burnDuration || 3.0);
    }
    if (info.knockback > 0) {
      const kx = info.knockDirX !== undefined ? info.knockDirX : boss.x - player.x;
      const kz = info.knockDirZ !== undefined ? info.knockDirZ : boss.z - player.z;
      boss.applyKnockback?.(kx, kz, info.knockback, pillars);
    }

    this.triggerHitstop(info.hitstop || JUICE.hitstop);
    this.addShake((info.shake || 0.3) + (isCrit ? 0.22 : 0));
    this.sound.playHitBoss(isHeavy, isCrit, {
      kind: info.kind || 'fruit',
      fruitId: info.fruitId,
      skillKey: info.skillKey,
      isFinisher: isCrit || info.skillKey === 'x',
    });

    const hx = info.hitX !== undefined ? info.hitX : THREE.MathUtils.lerp(player.x, boss.x, 0.72);
    const hz = info.hitZ !== undefined ? info.hitZ : THREE.MathUtils.lerp(player.z, boss.z, 0.72);
    const hitY = boss.isBoss === false ? 1.35 : 1.9;
    const numY = boss.isBoss === false ? 2.2 : 3.2;
    const sparkHex = info.sparkColor || (isCrit ? 0xffe052 : 0x6ee7d8);
    this.particles.spawnSparks(hx, hitY, hz, isCrit ? 22 : 14, sparkHex);
    this.cb.onDamageNumber?.(hx, numY, hz, dmg, isCrit ? 'crit' : isHeavy ? 'heavy' : 'normal');
  }

  updateFruitEffects(simDt, player, boss, pillars = null) {
    if (player.state === 'dead' || !boss || boss.state === 'DEAD' || boss.dissolving) return;
    const enemyRadius = boss.hitRadius || BOSS.hitRadius;

    // 1. Vùng băng trên mặt đất làm chậm liên tục khi địch đứng bên trong
    for (let i = this.frostZones.length - 1; i >= 0; i--) {
      const fz = this.frostZones[i];
      fz.life -= simDt;
      if (Math.hypot(boss.x - fz.x, boss.z - fz.z) <= fz.radius + enemyRadius * 0.5) {
        boss.applySlow?.(fz.slowFactor, 0.6);
      }
      if (fz.life <= 0) this.frostZones.splice(i, 1);
    }

    // 2. Thiên thạch hoặc đòn nổ trễ
    for (let i = this.delayedImpacts.length - 1; i >= 0; i--) {
      const imp = this.delayedImpacts[i];
      imp.delay -= simDt;
      if (imp.delay > 0) continue;
      this.delayedImpacts.splice(i, 1);

      this.vfx?.spawnRing(imp.x, 0.08, imp.z, imp.colorHex || 0xf59e0b, 0.6, imp.radius * 1.15, 0.42, 0, 0, 0);
      this.vfx?.spawnRing(imp.x, 0.1, imp.z, 0xfff3b0, 0.35, imp.radius * 0.85, 0.3, 0, 0, 0.04);
      this.vfx?.spawnFlare(imp.x, 1.5, imp.z, 0xfef08a, 1.2, 5.8, 0.34, 0.3);
      this.particles.spawnDust(imp.x, imp.z, 18);
      this.particles.spawnSparks(imp.x, 1.0, imp.z, 22, imp.colorHex || 0xf59e0b);
      this.addShake(imp.shake || 0.85);
      this.sound.playBossSlam();

      const d = Math.hypot(boss.x - imp.x, boss.z - imp.z);
      if (d <= imp.radius + enemyRadius) {
        this._applyHitToEnemy(player, boss, {
          ...imp,
          heavy: true,
          hitX: boss.x,
          hitZ: boss.z,
          sparkColor: imp.colorHex,
        }, pillars);
      }
    }

    // 3. Đạn bay (Hỏa Cầu & Tam Tiễn Băng)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const step = pr.speed * simDt;
      pr.x += pr.dx * step;
      pr.z += pr.dz * step;
      pr.traveled += step;
      if (pr.visual) {
        pr.visual.root.position.set(pr.x, pr.y, pr.z);
      }

      let hitEnemy = Math.hypot(boss.x - pr.x, boss.z - pr.z) <= enemyRadius + (pr.hitRadius || 0.8);
      let hitObstacle = false;
      if (!hitEnemy && pillars) {
        for (const p of pillars) {
          if (p && p.intact && Math.hypot(pr.x - p.x, pr.z - p.z) <= p.colRadius + 0.35) {
            hitObstacle = true;
            break;
          }
        }
      }
      const outOfBounds = pr.traveled >= pr.maxRange || Math.hypot(pr.x, pr.z) >= ARENA.radius;

      if (hitEnemy || hitObstacle || outOfBounds) {
        if (pr.aoeRadius > 0) {
          // Hỏa cầu nổ AOE khi chạm địch hoặc chạm đất/rìa
          this.vfx?.spawnRing(pr.x, 0.1, pr.z, 0xf97316, 0.45, pr.aoeRadius * 1.1, 0.32, 0, 0, 0);
          this.vfx?.spawnFlare(pr.x, 1.2, pr.z, 0xfde047, 0.9, 4.4, 0.25, 0.2);
          this.particles.spawnSparks(pr.x, 1.2, pr.z, 18, 0xf97316);
          if (Math.hypot(boss.x - pr.x, boss.z - pr.z) <= pr.aoeRadius + enemyRadius) {
            this._applyHitToEnemy(player, boss, {
              ...pr,
              heavy: true,
              hitX: pr.x,
              hitZ: pr.z,
              sparkColor: 0xf97316,
            }, pillars);
          }
        } else if (hitEnemy) {
          const flareCol = pr.sparkColor || 0x67e8f9;
          this.vfx?.spawnFlare(pr.x, 1.2, pr.z, flareCol, 0.6, 3.0, 0.2, 0);
          if (pr.visualKind === 'sword_wave') {
            this.vfx?.spawnRing(pr.x, 0.1, pr.z, flareCol, 0.4, 3.4, 0.26, 0, 0, 0);
          }
          this._applyHitToEnemy(player, boss, {
            ...pr,
            heavy: pr.visualKind === 'sword_wave',
            hitX: pr.x,
            hitZ: pr.z,
          }, pillars);
        } else {
          this.particles.spawnSparks(pr.x, 1.0, pr.z, 6, pr.sparkColor || 0x67e8f9);
        }
        if (pr.visual) this.vfx?.releaseProjectileVisual(pr.visual);
        this.projectiles.splice(i, 1);
      }
    }
  }

  triggerEnmaBurst(opts, player, boss, pillars = null) {
    if (!boss || boss.state === 'DEAD' || boss.dissolving) return;
    const enemyRadius = boss.hitRadius || BOSS.hitRadius;
    const d = Math.hypot(boss.x - opts.cx, boss.z - opts.cz);
    if (d <= opts.radius + enemyRadius) {
      this._applyHitToEnemy(player, boss, {
        kind: 'skill',
        damage: opts.damage,
        hitstop: opts.hitstop || 0.05,
        shake: opts.shake || 0.48,
        hitX: boss.x,
        hitZ: boss.z,
        sparkColor: 0xfbbf24,
      }, pillars);
    }
  }

  resolveCombat(player, boss, pillars = null) {
    if (player.state === 'dead' || boss.state === 'DEAD' || boss.dissolving) return;

    const enemyRadius = boss.hitRadius || BOSS.hitRadius;

    // 1. Kiểm tra người chơi đánh trúng kẻ địch hiện tại (quái thường hoặc boss)
    const atk = player.getActiveAttackInfo();
    if (atk) {
      let hit = false;
      if (atk.kind === 'combo' || atk.kind === 'brawler' || atk.kind === 'fruit_sector') {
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
      } else if (atk.kind === 'skill' || atk.kind === 'fruit_line') {
        hit = segmentHitsCircle(
          atk.startX,
          atk.startZ,
          atk.endX,
          atk.endZ,
          boss.x,
          boss.z,
          enemyRadius + atk.width * 0.5,
        );
      } else if (atk.kind === 'fruit_aoe') {
        hit = Math.hypot(boss.x - atk.cx, boss.z - atk.cz) <= atk.radius + enemyRadius;
      }

      if (hit) {
        player.hitRegistered = true;
        const empowerMul = player.consumeEmpower();
        const stunMul = boss.isStunned?.() ? BOSS.stunDamageMultiplier : 1.0;
        const swordCrit = atk.critChance > 0 && Math.random() < atk.critChance;
        const critMul = swordCrit ? (atk.critMultiplier || 1.5) : 1.0;
        const totalMul = empowerMul * stunMul * critMul;
        const isCrit = totalMul > 1.05 || swordCrit;
        const isHeavy =
          (atk.kind === 'combo' && atk.comboStep.index === 2) ||
          (atk.kind === 'brawler' && atk.comboIndex === 2) ||
          atk.kind === 'skill' ||
          atk.kind.startsWith('fruit_');
        const dmg = Math.round(atk.damage * totalMul);

        this.totalDamageDealt += dmg;
        boss.takeDamage(dmg, this.sound, () => {
          this.addShake(0.68);
          this.cb.onPhase2?.();
        });

        if (atk.stunDuration > 0) {
          boss.enterStun?.(atk.stunDuration);
        }
        if (atk.slowDuration > 0) {
          boss.applySlow?.(atk.slowFactor || 0.35, atk.slowDuration);
        }
        if (atk.burnTicks > 0) {
          const tickDmg = computeFruitBurnTickDamage(atk.fruitId, atk.skillKey, player.meleeLevel || 0);
          boss.applyBurn?.(atk.burnTicks, tickDmg, atk.burnDuration || 3.0);
        }
        if (atk.knockback > 0) {
          boss.applyKnockback?.(boss.x - player.x, boss.z - player.z, atk.knockback, pillars);
        }

        this.triggerHitstop(atk.hitstop);
        this.addShake(atk.shake + (isCrit ? 0.22 : 0));
        const comboIdx = atk.kind === 'combo' ? atk.comboStep?.index : atk.kind === 'brawler' ? atk.comboIndex : -1;
        const isFinisher =
          comboIdx === 2 ||
          atk.kind === 'skill' ||
          (typeof atk.kind === 'string' && atk.kind.startsWith('fruit_') && atk.skillKey === 'x');
        this.sound.playHitBoss(isHeavy, isCrit, {
          kind: atk.kind,
          comboIndex: comboIdx,
          fruitId: atk.fruitId,
          isFinisher,
        });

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
        } else if (atk.kind === 'combo' && atk.comboStep.index === 0) {
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 16 : 9, isCrit ? 0xffe052 : (atk.vfxColor || 0x38bdf8));
        } else if (atk.kind === 'combo' && atk.comboStep.index === 1) {
          const tangX = Math.cos(atk.dirAngle);
          const tangZ = -Math.sin(atk.dirAngle);
          this.particles.spawnDirectionalSparks(hx, hitY, hz, tangX, tangZ, 3, atk.vfxColor || 0xc8eeff, 18.0, 0.16);
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 18 : 10, isCrit ? 0xffe052 : (atk.vfxColor || 0x60b8ff));
        } else if (atk.kind === 'combo' && atk.comboStep.index === 2) {
          this.vfx?.spawnCombo3Impact(hx, hz, atk.vfxColor || 0xffaa1a, atk.combo3FlareColor || 0xffd066);
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 24 : 18, atk.vfxColor || 0xffd066);
        } else if (atk.kind === 'skill') {
          const bx = boss.x + Math.sin(player.yaw) * 0.9;
          const bz = boss.z + Math.cos(player.yaw) * 0.9;
          this.vfx?.spawnDelayedCrossSlash(bx, hitY, bz, player.yaw, 0.08, player.empowered ? 0xfacc15 : 0x00d9ff);
          this.particles.spawnSparks(hx, hitY, hz, 20, 0x67e8f9);
        } else {
          const fruitCol = FRUIT_BY_ID[atk.fruitId]?.colorHex || 0x6ee7d8;
          this.vfx?.spawnFlare(hx, hitY, hz, isCrit ? 0xffe052 : fruitCol, 0.55, 2.8, 0.2, Math.random() * Math.PI);
          this.particles.spawnSparks(hx, hitY, hz, isCrit ? 22 : 14, isCrit ? 0xffe052 : fruitCol);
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

    // 5. Kiểm tra 4 chiêu Boss tiến hóa cộng dồn (Gai Đất, Thiên Thạch, Sóng Nửa Sân, Ảnh Kiếm)
    const hazard = boss.checkHazardDanger?.(player.x, player.z, PLAYER.hitRadius);
    if (hazard) {
      if (player.isParrying?.()) {
        boss.consumeHazardHit?.(hazard.tag, true);
        this._applyParrySuccess(player, boss);
      } else if (!player.isInvulnerable()) {
        boss.consumeHazardHit?.(hazard.tag, false);
        this._applyBossHitToPlayer(player, boss, hazard.damage, hazard.shake || 0.5);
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

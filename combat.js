import * as THREE from 'three';
import { ARENA, BGM_CONFIG, BOSS, DEMON_MOON, FRUIT_BY_ID, JUICE, PLAYER, computeFruitBurnTickDamage, getBgmTrackForStage } from './config.js';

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
const _lookTarget = new THREE.Vector3();

function createCrossedQuadGeometry(width, length) {
  // Hai mặt phẳng chữ nhật giao nhau theo trục Z để tia lửa sắc nét từ mọi góc nhìn
  const hw = width * 0.5;
  const hl = length * 0.5;
  const positions = new Float32Array([
    -hw, 0, -hl,   hw, 0, -hl,   hw, 0, hl,
    -hw, 0, -hl,   hw, 0, hl,   -hw, 0, hl,
    0, -hw, -hl,   0, hw, -hl,   0, hw, hl,
    0, -hw, -hl,   0, hw, hl,    0, -hw, hl,
  ]);
  const normals = new Float32Array([
    0, 1, 0,  0, 1, 0,  0, 1, 0,
    0, 1, 0,  0, 1, 0,  0, 1, 0,
    1, 0, 0,  1, 0, 0,  1, 0, 0,
    1, 0, 0,  1, 0, 0,  1, 0, 0,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geo;
}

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

    // Tia lửa 2 lớp mảnh dẹt khi trúng mục tiêu (viền màu tối NormalBlending + lõi trắng-vàng Additive)
    this.maxQuadSparks = 72;
    this.activeQuadCap = 72;
    const quadBorderGeo = createCrossedQuadGeometry(0.16, 0.72);
    const quadCoreGeo = createCrossedQuadGeometry(0.075, 0.58);
    const quadBorderMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const quadCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.65, 1.65, 1.65),
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.quadBorderMesh = new THREE.InstancedMesh(quadBorderGeo, quadBorderMat, this.maxQuadSparks);
    this.quadCoreMesh = new THREE.InstancedMesh(quadCoreGeo, quadCoreMat, this.maxQuadSparks);
    this.quadBorderMesh.frustumCulled = false;
    this.quadCoreMesh.frustumCulled = false;
    this.quadSparks = [];
    for (let i = 0; i < this.maxQuadSparks; i++) {
      this.quadSparks.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.28,
        wScale: 1,
        lenScale: 1,
        gravity: 19.5,
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.quadBorderMesh.setMatrixAt(i, _dummy.matrix);
      this.quadCoreMesh.setMatrixAt(i, _dummy.matrix);
      this.quadBorderMesh.setColorAt(i, _tmpColor.setHex(0x064e3b));
      this.quadCoreMesh.setColorAt(i, _tmpColor.setHex(0xfff7d6));
    }
    this.quadCursor = 0;
    this.scene.add(this.quadBorderMesh, this.quadCoreMesh);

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
    this.activeQuadCap = Math.min(this.maxQuadSparks, preset.useStandardMaterial ? 72 : 36);
    this.burstScale = preset.burstScale;

    for (let i = this.activeSparkCap; i < this.maxSparks; i++) {
      this.sparks[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;

    for (let i = this.activeQuadCap; i < this.maxQuadSparks; i++) {
      this.quadSparks[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.quadBorderMesh.setMatrixAt(i, _dummy.matrix);
      this.quadCoreMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.quadBorderMesh.instanceMatrix.needsUpdate = true;
    this.quadCoreMesh.instanceMatrix.needsUpdate = true;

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

    for (let i = 0; i < this.maxQuadSparks; i++) {
      this.quadSparks[i].active = false;
      _dummy.position.set(0, -50, 0);
      _dummy.scale.set(0, 0, 0);
      _dummy.updateMatrix();
      this.quadBorderMesh.setMatrixAt(i, _dummy.matrix);
      this.quadCoreMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.quadBorderMesh.instanceMatrix.needsUpdate = true;
    this.quadCoreMesh.instanceMatrix.needsUpdate = true;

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

  spawnHitQuadSparks(x, y, z, awayX, awayZ, count = 7, borderColorHex = 0x064e3b, coreColorHex = 0xfff8d6) {
    const n = Math.max(1, count);
    const baseAng = Math.atan2(awayZ, awayX);
    for (let i = 0; i < n; i++) {
      const idx = this.quadCursor % this.activeQuadCap;
      this.quadCursor++;
      const q = this.quadSparks[idx];
      const fanFrac = n > 1 ? (i / (n - 1)) - 0.5 : 0;
      const ang = baseAng + fanFrac * 1.65 + (Math.random() - 0.5) * 0.34;
      const spd = 7.2 + Math.random() * 8.6;
      q.active = true;
      q.x = x;
      q.y = y + (Math.random() - 0.3) * 0.28;
      q.z = z;
      q.vx = Math.cos(ang) * spd;
      q.vy = 2.6 + Math.random() * 5.2;
      q.vz = Math.sin(ang) * spd;
      q.life = 0.22 + Math.random() * 0.16;
      q.maxLife = q.life;
      q.wScale = 0.85 + Math.random() * 0.45;
      q.lenScale = 0.9 + Math.random() * 0.75;
      q.gravity = 18.5;
      this.quadBorderMesh.setColorAt(idx, _tmpColor.setHex(borderColorHex));
      this.quadCoreMesh.setColorAt(idx, _tmpColor.setHex(coreColorHex));
    }
    if (this.quadBorderMesh.instanceColor) this.quadBorderMesh.instanceColor.needsUpdate = true;
    if (this.quadCoreMesh.instanceColor) this.quadCoreMesh.instanceColor.needsUpdate = true;
  }

  spawnTangentNeedles(x, y, z, tangX, tangZ, count = 5, borderColorHex = 0x0c4a6e, coreColorHex = 0xffffff) {
    const n = Math.max(1, count);
    const len = Math.hypot(tangX, tangZ) || 1;
    const tx = tangX / len;
    const tz = tangZ / len;
    for (let i = 0; i < n; i++) {
      const idx = this.quadCursor % this.activeQuadCap;
      this.quadCursor++;
      const q = this.quadSparks[idx];
      const sign = i % 2 === 0 ? 1 : -0.65;
      const spread = (Math.random() - 0.5) * 0.35;
      const baseAng = Math.atan2(tz * sign, tx * sign) + spread;
      const spd = 13.5 + Math.random() * 7.5;
      q.active = true;
      q.x = x;
      q.y = y + (Math.random() - 0.5) * 0.32;
      q.z = z;
      q.vx = Math.cos(baseAng) * spd;
      q.vy = (Math.random() - 0.35) * 3.8;
      q.vz = Math.sin(baseAng) * spd;
      q.life = 0.16 + Math.random() * 0.08;
      q.maxLife = q.life;
      q.wScale = 0.62;
      q.lenScale = 1.65 + Math.random() * 0.65;
      q.gravity = 4.0;
      this.quadBorderMesh.setColorAt(idx, _tmpColor.setHex(borderColorHex));
      this.quadCoreMesh.setColorAt(idx, _tmpColor.setHex(coreColorHex));
    }
    if (this.quadBorderMesh.instanceColor) this.quadBorderMesh.instanceColor.needsUpdate = true;
    if (this.quadCoreMesh.instanceColor) this.quadCoreMesh.instanceColor.needsUpdate = true;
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

    let dirtyQuads = false;
    for (let i = 0; i < this.activeQuadCap; i++) {
      const q = this.quadSparks[i];
      if (!q.active) continue;
      dirtyQuads = true;
      q.life -= dt;
      if (q.life <= 0) {
        q.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.set(0, 0, 0);
        _dummy.updateMatrix();
        this.quadBorderMesh.setMatrixAt(i, _dummy.matrix);
        this.quadCoreMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      q.vy -= q.gravity * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.y < 0.08) {
        q.y = 0.08;
        q.vy *= -0.25;
        q.vx *= 0.78;
        q.vz *= 0.78;
      }
      const k = q.life / q.maxLife;
      const spd = Math.hypot(q.vx, q.vy, q.vz);
      const stretch = q.lenScale * (0.45 + k * 0.85) * Math.min(1.8, 0.7 + spd * 0.08);
      _dummy.position.set(q.x, q.y, q.z);
      _lookTarget.set(q.x + q.vx, q.y + q.vy, q.z + q.vz);
      _dummy.lookAt(_lookTarget);
      _dummy.scale.set(q.wScale * (0.45 + k * 0.7), q.wScale * (0.45 + k * 0.7), stretch);
      _dummy.updateMatrix();
      this.quadBorderMesh.setMatrixAt(i, _dummy.matrix);
      _dummy.scale.set(q.wScale * (0.38 + k * 0.65), q.wScale * (0.38 + k * 0.65), stretch * 0.88);
      _dummy.updateMatrix();
      this.quadCoreMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirtyQuads) {
      this.quadBorderMesh.instanceMatrix.needsUpdate = true;
      this.quadCoreMesh.instanceMatrix.needsUpdate = true;
    }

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

export function createSlashArcTextures(size = 512) {
  const w = size;
  const h = Math.max(64, Math.round(size / 4));

  // 1. Border Crescent (NormalBlending: nền bão hòa cao + viền tối chống cháy trắng Màn 25)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tipFade = Math.pow(Math.sin(u * Math.PI), 0.58);
    const leadBias = Math.pow(u, 0.28);
    const alpha = tipFade * (0.62 + 0.38 * leadBias);
    const g = bCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(20, 20, 28, 0)');
    g.addColorStop(0.14, `rgba(22, 24, 34, ${(alpha * 0.85).toFixed(3)})`);
    g.addColorStop(0.38, `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`);
    g.addColorStop(0.72, `rgba(255, 255, 255, ${(alpha * 0.98).toFixed(3)})`);
    g.addColorStop(0.88, `rgba(22, 24, 34, ${(alpha * 0.86).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(20, 20, 28, 0)');
    bCtx.fillStyle = g;
    bCtx.fillRect(x, 0, 1, h);
  }
  const borderTex = new THREE.CanvasTexture(bCanvas);
  borderTex.colorSpace = THREE.SRGBColorSpace;
  borderTex.needsUpdate = true;

  // 2. Core Streak (AdditiveBlending: lõi trắng sắc nét thuôn nhọn 2 đầu)
  const cCanvas = document.createElement('canvas');
  cCanvas.width = w;
  cCanvas.height = h;
  const cCtx = cCanvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tipFade = Math.pow(Math.sin(u * Math.PI), 0.85);
    const alpha = tipFade * (0.68 + 0.32 * Math.pow(u, 0.35));
    const g = cCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.32, `rgba(255, 255, 255, ${(alpha * 0.35).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    g.addColorStop(0.68, `rgba(255, 255, 255, ${(alpha * 0.38).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    cCtx.fillStyle = g;
    cCtx.fillRect(x, 0, 1, h);
  }
  cCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  cCtx.lineWidth = Math.max(1.2, h / 46);
  for (let i = 0; i < 5; i++) {
    const sy = h * (0.34 + i * 0.08);
    cCtx.beginPath();
    cCtx.moveTo(w * (0.08 + (i % 2) * 0.05), sy);
    cCtx.lineTo(w * (0.92 - (i % 3) * 0.04), sy + (i % 2 === 0 ? 1.5 : -1.5));
    cCtx.stroke();
  }
  const coreTex = new THREE.CanvasTexture(cCanvas);
  coreTex.colorSpace = THREE.SRGBColorSpace;
  coreTex.needsUpdate = true;

  // 3. Inner Dark Air-Cut Smoke Rim (NormalBlending: xám khói tối phía trong cung chém)
  const sCanvas = document.createElement('canvas');
  sCanvas.width = w;
  sCanvas.height = h;
  const sCtx = sCanvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tipFade = Math.pow(Math.sin(u * Math.PI), 0.72);
    const g = sCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(18, 22, 32, 0)');
    g.addColorStop(0.35, `rgba(18, 22, 32, ${(tipFade * 0.65).toFixed(3)})`);
    g.addColorStop(0.7, `rgba(24, 28, 38, ${(tipFade * 0.42).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(18, 22, 32, 0)');
    sCtx.fillStyle = g;
    sCtx.fillRect(x, 0, 1, h);
  }
  const smokeTex = new THREE.CanvasTexture(sCanvas);
  smokeTex.colorSpace = THREE.SRGBColorSpace;
  smokeTex.needsUpdate = true;

  // 4. Rune Glyphs Texture (Kiếm Cổ Ngữ)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d');
  rCtx.strokeStyle = 'rgba(167, 243, 208, 0.92)';
  rCtx.lineWidth = Math.max(1.6, h / 32);
  rCtx.lineCap = 'round';
  const runeCount = 11;
  for (let i = 0; i < runeCount; i++) {
    const u = (i + 0.5) / runeCount;
    const cx = u * w;
    const cy = h * 0.52;
    const fade = Math.sin(u * Math.PI);
    rCtx.globalAlpha = 0.35 + fade * 0.65;
    const s = h * 0.22;
    rCtx.beginPath();
    if (i % 3 === 0) {
      rCtx.moveTo(cx, cy - s);
      rCtx.lineTo(cx, cy + s);
      rCtx.moveTo(cx - s * 0.6, cy - s * 0.3);
      rCtx.lineTo(cx + s * 0.7, cy + s * 0.2);
    } else if (i % 3 === 1) {
      rCtx.moveTo(cx - s * 0.6, cy - s);
      rCtx.lineTo(cx + s * 0.6, cy);
      rCtx.lineTo(cx - s * 0.6, cy + s);
    } else {
      rCtx.moveTo(cx, cy - s);
      rCtx.lineTo(cx + s * 0.55, cy);
      rCtx.lineTo(cx, cy + s);
      rCtx.lineTo(cx - s * 0.55, cy);
      rCtx.closePath();
    }
    rCtx.stroke();
  }
  rCtx.globalAlpha = 1;
  const runeTex = new THREE.CanvasTexture(rCanvas);
  runeTex.colorSpace = THREE.SRGBColorSpace;
  runeTex.needsUpdate = true;

  // 5. Serrated Blood Slash (Sandai Huyết Quỷ)
  const serCanvas = document.createElement('canvas');
  serCanvas.width = w;
  serCanvas.height = h;
  const serCtx = serCanvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tipFade = Math.pow(Math.sin(u * Math.PI), 0.55);
    const tooth = 0.5 + 0.5 * Math.sin(u * Math.PI * 24);
    const alpha = tipFade * (0.68 + 0.32 * tooth);
    const g = serCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(30, 6, 12, 0)');
    g.addColorStop(0.16, `rgba(48, 8, 16, ${(alpha * 0.9).toFixed(3)})`);
    g.addColorStop(0.45, `rgba(255, 255, 255, ${(alpha * 0.98).toFixed(3)})`);
    g.addColorStop(0.75 + tooth * 0.1, `rgba(255, 255, 255, ${(alpha * 0.92).toFixed(3)})`);
    g.addColorStop(0.92, `rgba(48, 8, 16, ${(alpha * 0.88).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(30, 6, 12, 0)');
    serCtx.fillStyle = g;
    serCtx.fillRect(x, 0, 1, h);
  }
  const serratedTex = new THREE.CanvasTexture(serCanvas);
  serratedTex.colorSpace = THREE.SRGBColorSpace;
  serratedTex.needsUpdate = true;

  return { borderTex, coreTex, smokeTex, runeTex, serratedTex };
}

export function createSlashRibbonTexture() {
  return createSlashArcTextures(256).coreTex;
}

function createLightningCircuitTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, c * 0.08, c, c, c * 0.98);
  g.addColorStop(0.0, 'rgba(29, 78, 216, 0.55)');
  g.addColorStop(0.5, 'rgba(30, 64, 175, 0.32)');
  g.addColorStop(0.84, 'rgba(56, 189, 248, 0.72)');
  g.addColorStop(1.0, 'rgba(30, 58, 138, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, c * 0.88, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, c * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i / 12) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -c * 0.25);
    ctx.lineTo(6, -c * 0.52);
    ctx.lineTo(-5, -c * 0.74);
    ctx.lineTo(0, -c * 0.94);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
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

function createJaggedBoltCurve(height = 22, jag = 0.65, segs = 10) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const edgeFade = Math.sin(t * Math.PI);
    pts.push(new THREE.Vector3(
      (i % 2 === 0 ? 1 : -1) * jag * edgeFade * (0.6 + ((i * 37) % 10) * 0.04),
      t * height,
      (i % 3 === 0 ? -1 : 1) * jag * 0.55 * edgeFade,
    ));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function createHelixTubeGeometry(length = 8.0, radiusMax = 1.1, turns = 2.6, tubeR = 0.34, segs = 28) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = t * Math.PI * 2 * turns;
    const r = radiusMax * Math.sin(t * Math.PI * 0.85) * (0.35 + 0.65 * t);
    pts.push(new THREE.Vector3(Math.cos(ang) * r * 0.55, Math.sin(ang) * r * 0.42, t * length));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, tubeR, 7, false);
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
    this.circuitTex = createLightningCircuitTexture();
    this.activeItems = [];

    // 1. Tia sao 4 cánh
    this.starGeo = new THREE.PlaneGeometry(1, 1);
    this.flares = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.starTex,
        color: new THREE.Color(0xfff0b0).multiplyScalar(1.45),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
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
    for (let i = 0; i < 16; i++) {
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
      this.rings.push({ mesh, mat, life: 0, maxLife: 0.32, s0: 0.4, s1: 4.5, delay: 0, rotSpeed: 0 });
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

    // 4. Đường xé năng lượng & Tia sét ziczac 3D (Lôi Điện Z)
    this.dashLineGeo = new THREE.PlaneGeometry(0.44, 1);
    this.dashLineGeo.rotateX(-Math.PI / 2);
    this.dashCoreGeo = new THREE.PlaneGeometry(0.14, 1);
    this.dashCoreGeo.rotateX(-Math.PI / 2);
    const dashZigPts = [];
    for (let s = 0; s <= 12; s++) {
      const tz = (s / 12) - 0.5;
      const edge = Math.sin((s / 12) * Math.PI);
      dashZigPts.push(new THREE.Vector3((s % 2 === 0 ? 1 : -1) * 0.42 * edge, (s % 3 === 0 ? 0.18 : -0.14) * edge, tz));
    }
    const dashZigCurve = new THREE.CatmullRomCurve3(dashZigPts);
    const dashZigOuterGeo = new THREE.TubeGeometry(dashZigCurve, 18, 0.16, 6, false);
    const dashZigCoreGeo = new THREE.TubeGeometry(dashZigCurve, 18, 0.065, 5, false);

    this.dashLines = [];
    for (let i = 0; i < 4; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x1d4ed8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(1.6, 1.78, 2.0),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(dashZigOuterGeo, outerMat);
      const core = new THREE.Mesh(dashZigCoreGeo, coreMat);
      grp.add(outer, core);
      grp.visible = false;
      this.scene.add(grp);
      this.dashLines.push({ grp, outerMat, coreMat, life: 0, maxLife: 0.45, len: 1 });
    }
    this.dashLineCursor = 0;

    // 5. Cặp nhát chém chữ X & Lưỡi gió đan chéo Wado Bạch Kiếm
    this.crossGeo = new THREE.PlaneGeometry(3.6, 0.46);
    this.crossSlashes = [];
    for (let i = 0; i < 6; i++) {
      const matBorder = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0x0369a1,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const matCore = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: new THREE.Color(1.42, 1.42, 1.42),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const outer1 = new THREE.Mesh(this.crossGeo, matBorder);
      outer1.rotation.z = 0.66;
      const outer2 = new THREE.Mesh(this.crossGeo, matBorder);
      outer2.rotation.z = -0.66;
      const core1 = new THREE.Mesh(this.crossGeo, matCore);
      core1.scale.set(0.92, 0.38, 1);
      core1.rotation.z = 0.66;
      core1.position.z = 0.03;
      const core2 = new THREE.Mesh(this.crossGeo, matCore);
      core2.scale.set(0.92, 0.38, 1);
      core2.rotation.z = -0.66;
      core2.position.z = 0.03;
      grp.add(outer1, outer2, core1, core2);
      grp.visible = false;
      this.scene.add(grp);
      this.crossSlashes.push({ grp, matA: matBorder, matB: matCore, delay: 0, life: 0, maxLife: 0.26, worldOriented: false });
    }
    this.crossCursor = 0;

    // 5b. Đám tàn lửa xoay tầm ngực (Sandai Huyết Quỷ)
    const emberGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.sandaiSwirls = [];
    for (let i = 0; i < 4; i++) {
      const grp = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x7f1d1d,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfb7185).multiplyScalar(1.42),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const nodes = [];
      for (let e = 0; e < 7; e++) {
        const sub = new THREE.Group();
        const om = new THREE.Mesh(emberGeo, outerMat);
        om.scale.set(1.35, 1.85, 1.35);
        const cm = new THREE.Mesh(emberGeo, coreMat);
        cm.scale.set(0.75, 1.25, 0.75);
        sub.add(om, cm);
        grp.add(sub);
        nodes.push(sub);
      }
      grp.visible = false;
      this.scene.add(grp);
      this.sandaiSwirls.push({ grp, nodes, outerMat, coreMat, life: 0, maxLife: 0.42, baseYaw: 0 });
    }
    this.sandaiCursor = 0;

    // 6. Cú đấm Cao Su (Z): Ống xoắn luồng khí trắng-tím thẫm + nắm đấm năng lượng khổng lồ 2 lớp
    this.rubberTunnelOuterGeo = createHelixTubeGeometry(1.0, 0.42, 2.2, 0.24, 24);
    this.rubberTunnelCoreGeo = createHelixTubeGeometry(1.0, 0.28, 2.2, 0.11, 20);
    this.rubberArmGeo = new THREE.CylinderGeometry(0.28, 0.18, 1, 12, 1, true);
    this.rubberArmGeo.rotateX(Math.PI / 2);
    this.rubberArmGeo.translate(0, 0, 0.5);
    this.rubberFistGeo = new THREE.SphereGeometry(0.78, 14, 12);
    this.rubberPunches = [];
    for (let i = 0; i < 2; i++) {
      const tunnelOuterMat = new THREE.MeshBasicMaterial({
        color: 0x581c87,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const tunnelCoreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xf8fafc).multiplyScalar(1.38),
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const armMat = new THREE.MeshBasicMaterial({
        map: this.coneTex,
        color: 0x9f1239,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const fistOuterMat = new THREE.MeshBasicMaterial({
        color: 0xbe123c,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });
      const fistCoreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xffe4e6).multiplyScalar(1.38),
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const arm = new THREE.Mesh(this.rubberArmGeo, armMat);
      const tunnelOuter = new THREE.Mesh(this.rubberTunnelOuterGeo, tunnelOuterMat);
      const tunnelCore = new THREE.Mesh(this.rubberTunnelCoreGeo, tunnelCoreMat);
      const fist = new THREE.Group();
      const fOuter = new THREE.Mesh(this.rubberFistGeo, fistOuterMat);
      const fCore = new THREE.Mesh(this.rubberFistGeo, fistCoreMat);
      fCore.scale.setScalar(0.68);
      fist.add(fOuter, fCore);
      grp.add(arm, tunnelOuter, tunnelCore, fist);
      grp.visible = false;
      this.scene.add(grp);
      this.rubberPunches.push({
        grp, arm, tunnelOuter, tunnelCore, fist,
        armMat, tunnelOuterMat, tunnelCoreMat, fistMat: fistOuterMat, fistCoreMat,
        life: 0, maxLife: 0.28, maxLen: 8.2,
      });
    }
    this.rubberCursor = 0;

    // 7. Quạt quét sóng xung kích 3D tầm ngang eo (Cao Su X)
    const sweepOuterGeo = new THREE.RingGeometry(1.05, 3.25, 28, 1, Math.PI / 2 - Math.PI * 0.48, Math.PI * 0.96);
    sweepOuterGeo.rotateX(-Math.PI / 2);
    sweepOuterGeo.rotateY(Math.PI);
    const sweepWallGeo = new THREE.CylinderGeometry(3.15, 2.85, 0.72, 26, 1, true, Math.PI / 2 - Math.PI * 0.48, Math.PI * 0.96);
    sweepWallGeo.rotateY(Math.PI);
    this.wideSweeps = [];
    for (let i = 0; i < 2; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: 0x9f1239,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        map: this.ribbonTex,
        color: new THREE.Color(0xffe4e6).multiplyScalar(1.35),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const disc = new THREE.Mesh(sweepOuterGeo, outerMat);
      const wall = new THREE.Mesh(sweepWallGeo, coreMat);
      wall.position.y = 0.14;
      grp.add(disc, wall);
      grp.visible = false;
      this.scene.add(grp);
      this.wideSweeps.push({ mesh: grp, mat: outerMat, coreMat, life: 0, maxLife: 0.3, targetScale: 1.9 });
    }
    this.wideSweepCursor = 0;

    // 8. Thiên Lôi Trụ đa nhánh (Lôi Điện X & Enma) + Vòng mạch sét mặt đất
    const pillarOuterGeo = new THREE.CylinderGeometry(0.75, 1.35, 22, 14, 1, true);
    pillarOuterGeo.translate(0, 11, 0);
    const pillarCoreGeo = new THREE.CylinderGeometry(0.28, 0.48, 22, 10, 1, true);
    pillarCoreGeo.translate(0, 11, 0);
    const mainBoltGeo = new THREE.TubeGeometry(createJaggedBoltCurve(21, 0.72, 10), 18, 0.22, 6, false);
    const branchBoltGeo = new THREE.TubeGeometry(createJaggedBoltCurve(12, 0.9, 7), 12, 0.11, 5, false);
    const circuitGeo = new THREE.PlaneGeometry(2, 2);
    circuitGeo.rotateX(-Math.PI / 2);

    this.lightningPillars = [];
    for (let i = 0; i < 3; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x1d4ed8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfef9c3).multiplyScalar(1.7),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const circuitMat = new THREE.MeshBasicMaterial({
        map: this.circuitTex,
        color: 0x1e40af,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const grp = new THREE.Group();
      const colOuter = new THREE.Mesh(pillarOuterGeo, outerMat);
      const colCore = new THREE.Mesh(pillarCoreGeo, coreMat);
      const boltMain = new THREE.Mesh(mainBoltGeo, coreMat);
      grp.add(colOuter, colCore, boltMain);
      for (let b = 0; b < 3; b++) {
        const br = new THREE.Mesh(branchBoltGeo, outerMat);
        br.position.y = 3.2 + b * 2.8;
        br.rotation.set(0.58, b * 2.1, (b % 2 === 0 ? 1 : -1) * 0.45);
        grp.add(br);
      }
      const circuitMesh = new THREE.Mesh(circuitGeo, circuitMat);
      circuitMesh.position.y = 0.06;
      circuitMesh.scale.set(3.4, 1, 3.4);
      grp.add(circuitMesh);
      grp.visible = false;
      this.scene.add(grp);
      this.lightningPillars.push({ grp, outerMat, coreMat, circuitMat, life: 0, maxLife: 0.46 });
    }
    this.pillarCursor = 0;

    // 8b. Cột lửa 3D cao thực (Hỏa Diệm Z khi nổ = 4.5m, Hỏa Diệm X = 8 cột 3.5m xoay)
    const fPillarOuterGeo = new THREE.CylinderGeometry(0.55, 0.95, 1.0, 12, 1, true);
    fPillarOuterGeo.translate(0, 0.5, 0);
    const fPillarCoreGeo = new THREE.CylinderGeometry(0.24, 0.46, 1.0, 10, 1, true);
    fPillarCoreGeo.translate(0, 0.5, 0);
    this.flamePillars = [];
    for (let i = 0; i < 12; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        map: this.coneTex,
        color: 0xb91c1c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        map: this.coneTex,
        color: new THREE.Color(0xfde047).multiplyScalar(1.55),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(fPillarOuterGeo, outerMat), new THREE.Mesh(fPillarCoreGeo, coreMat));
      grp.visible = false;
      this.scene.add(grp);
      this.flamePillars.push({ grp, outerMat, coreMat, life: 0, maxLife: 0.52, height: 3.5, radius: 1.0, orbitCx: 0, orbitCz: 0, orbitR: 0, orbitAng: 0, orbitSpeed: 0 });
    }
    this.flamePillarCursor = 0;

    // 9. Kết giới Băng & Vòng 10 mũi băng nhọn cao 2.4m (Băng X)
    const frostGeo = new THREE.CircleGeometry(1, 36);
    frostGeo.rotateX(-Math.PI / 2);
    this.frostDecals = [];
    for (let i = 0; i < 2; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.frostTex,
        color: 0x0284c7,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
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

    const spikeOuterGeo = new THREE.ConeGeometry(0.42, 2.4, 5);
    spikeOuterGeo.translate(0, 1.2, 0);
    const spikeCoreGeo = new THREE.ConeGeometry(0.2, 2.25, 5);
    spikeCoreGeo.translate(0, 1.12, 0);
    this.iceSpikeRings = [];
    for (let i = 0; i < 2; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x0369a1,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xe0f2fe).multiplyScalar(1.4),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const spikes = [];
      for (let s = 0; s < 10; s++) {
        const sp = new THREE.Group();
        sp.add(new THREE.Mesh(spikeOuterGeo, outerMat), new THREE.Mesh(spikeCoreGeo, coreMat));
        grp.add(sp);
        spikes.push(sp);
      }
      grp.visible = false;
      this.scene.add(grp);
      this.iceSpikeRings.push({ grp, spikes, outerMat, coreMat, life: 0, maxLife: 0.56, shattered: false, x: 0, z: 0, radius: 5.8 });
    }
    this.iceRingCursor = 0;

    // 9b. Luồng hơi thở Rồng xoắn 8m x 2.2m (Rồng Z)
    const breathOuterGeo = createHelixTubeGeometry(8.0, 1.1, 2.4, 0.55, 28);
    const breathCoreGeo = createHelixTubeGeometry(8.0, 0.72, 2.4, 0.25, 24);
    this.dragonBreaths = [];
    for (let i = 0; i < 2; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x059669,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfde047).multiplyScalar(1.55),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const outerTube = new THREE.Mesh(breathOuterGeo, outerMat);
      const coreTube = new THREE.Mesh(breathCoreGeo, coreMat);
      grp.add(outerTube, coreTube);
      grp.visible = false;
      this.scene.add(grp);
      this.dragonBreaths.push({ grp, outerTube, coreTube, outerMat, coreMat, life: 0, maxLife: 0.42 });
    }
    this.breathCursor = 0;

    // 10. Thiên thạch Rồng & Cột năng lượng 9m + 2 vòng xung kích nghiêng (Rồng X)
    const meteorGeo = new THREE.SphereGeometry(1.15, 14, 12);
    const meteorRingGeo = new THREE.RingGeometry(0.88, 1.0, 32);
    meteorRingGeo.rotateX(-Math.PI / 2);
    const dPillarOuterGeo = new THREE.CylinderGeometry(1.1, 1.85, 9.0, 16, 1, true);
    dPillarOuterGeo.translate(0, 4.5, 0);
    const dPillarCoreGeo = new THREE.CylinderGeometry(0.45, 0.75, 9.0, 12, 1, true);
    dPillarCoreGeo.translate(0, 4.5, 0);

    this.meteors = [];
    for (let i = 0; i < 2; i++) {
      const shellMat = new THREE.MeshBasicMaterial({
        color: 0x991b1b,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const orbMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfbbf24).multiplyScalar(1.65),
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const haloMat = new THREE.SpriteMaterial({
        map: this.orbTex,
        color: new THREE.Color(0x10b981).multiplyScalar(1.35),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd97706,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const meteorMesh = new THREE.Group();
      const mOuter = new THREE.Mesh(meteorGeo, shellMat);
      const mCore = new THREE.Mesh(meteorGeo, orbMat);
      mCore.scale.setScalar(0.68);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(4.8, 4.8, 1);
      meteorMesh.add(mOuter, mCore, halo);
      meteorMesh.visible = false;
      const warnRing = new THREE.Mesh(meteorRingGeo, ringMat);
      warnRing.visible = false;
      this.scene.add(meteorMesh, warnRing);
      this.meteors.push({ meteorMesh, warnRing, orbMat, haloMat, ringMat, tx: 0, tz: 0, radius: 5.4, life: 0, maxLife: 0.22 });
    }
    this.meteorCursor = 0;

    this.dragonPillars = [];
    for (let i = 0; i < 2; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x059669,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xfde047).multiplyScalar(1.7),
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      grp.add(new THREE.Mesh(dPillarOuterGeo, outerMat), new THREE.Mesh(dPillarCoreGeo, coreMat));
      grp.visible = false;
      this.scene.add(grp);
      this.dragonPillars.push({ grp, outerMat, coreMat, life: 0, maxLife: 0.5 });
    }
    this.dragonPillarCursor = 0;

    // 10b. Luồng khí xoắn đen-đỏ-bạc cho Quỷ Nguyệt Z (Nguyệt Húc)
    const demonRushOuterGeo = createHelixTubeGeometry(4.2, 0.72, 2.8, 0.52, 22);
    const demonRushCoreGeo = createHelixTubeGeometry(4.2, 0.44, 2.8, 0.24, 18);
    this.demonRushTubes = [];
    for (let i = 0; i < 3; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: DEMON_MOON.palette.crimson,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const darkMat = new THREE.MeshBasicMaterial({
        color: DEMON_MOON.palette.obsidian,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(DEMON_MOON.palette.silver).multiplyScalar(1.45),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const outerTube = new THREE.Mesh(demonRushOuterGeo, outerMat);
      const darkTube = new THREE.Mesh(demonRushOuterGeo, darkMat);
      darkTube.rotation.z = Math.PI * 0.65;
      darkTube.scale.set(1.12, 1.12, 0.95);
      const coreTube = new THREE.Mesh(demonRushCoreGeo, coreMat);
      grp.add(darkTube, outerTube, coreTube);
      grp.visible = false;
      this.scene.add(grp);
      this.demonRushTubes.push({ grp, outerTube, darkTube, coreTube, outerMat, darkMat, coreMat, life: 0, maxLife: 0.28 });
    }
    this.demonRushCursor = 0;

    // 10c. Quả cầu xung kích 3D đỏ-đen-bạc cho vụ nổ Quỷ Nguyệt Z & đòn kết liễu X
    const demonDomeGeo = new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const demonCoreSphereGeo = new THREE.SphereGeometry(0.62, 14, 10);
    const demonSpireGeo = new THREE.CylinderGeometry(0.28, 0.92, 4.8, 12, 1, true);
    demonSpireGeo.translate(0, 2.4, 0);
    this.demonExplosions = [];
    for (let i = 0; i < 4; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: DEMON_MOON.palette.crimson,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const obsidianMat = new THREE.MeshBasicMaterial({
        color: DEMON_MOON.palette.obsidian,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(DEMON_MOON.palette.silver).multiplyScalar(1.55),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const grp = new THREE.Group();
      const outerDome = new THREE.Mesh(demonDomeGeo, outerMat);
      const darkSpire = new THREE.Mesh(demonSpireGeo, obsidianMat);
      const coreOrb = new THREE.Mesh(demonCoreSphereGeo, coreMat);
      coreOrb.position.y = 0.6;
      grp.add(outerDome, darkSpire, coreOrb);
      grp.visible = false;
      this.scene.add(grp);
      this.demonExplosions.push({ grp, outerMat, obsidianMat, coreMat, life: 0, maxLife: 0.42, baseScale: 1.0 });
    }
    this.demonExpCursor = 0;

    // 11. Pool hình ảnh đạn bay (Hỏa Cầu Z + đuôi xoắn, Tam Tiễn Băng 2.6m 2 lớp, Sóng kiếm Shusui dựng đứng)
    const fireballGeo = new THREE.SphereGeometry(0.52, 12, 10);
    const tailPts = [];
    for (let t = 0; t <= 12; t++) {
      const frac = t / 12;
      const ang = frac * Math.PI * 3.0;
      const rad = 0.36 * frac;
      tailPts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.sin(ang) * rad, -frac * 2.1));
    }
    const fireTailGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 14, 0.14, 6, false);

    const iceOuterGeo = new THREE.ConeGeometry(0.24, 2.6, 6);
    iceOuterGeo.rotateX(Math.PI / 2);
    const iceCoreGeo = new THREE.ConeGeometry(0.11, 2.45, 5);
    iceCoreGeo.rotateX(Math.PI / 2);

    // Sóng kiếm Shusui dựng dọc sát mặt đất (uốn cong thẳng đứng trên trục Y)
    const waveOuterGeo = new THREE.RingGeometry(0.95, 2.25, 20, 1, -1.02, 2.04);
    waveOuterGeo.rotateY(Math.PI / 2);
    const waveCoreGeo = new THREE.RingGeometry(1.22, 1.92, 18, 1, -0.92, 1.84);
    waveCoreGeo.rotateY(Math.PI / 2);

    this.projVisuals = [];
    for (let i = 0; i < 10; i++) {
      const fireOuterMat = new THREE.MeshBasicMaterial({
        color: 0xb91c1c,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const fireMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xf97316).multiplyScalar(1.55),
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const haloMat = new THREE.SpriteMaterial({
        map: this.orbTex,
        color: new THREE.Color(0xfde047).multiplyScalar(1.35),
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const fireGrp = new THREE.Group();
      const fireShell = new THREE.Mesh(fireballGeo, fireOuterMat);
      fireShell.scale.setScalar(1.25);
      const fireSphere = new THREE.Mesh(fireballGeo, fireMat);
      const fireTail = new THREE.Mesh(fireTailGeo, fireOuterMat);
      const fireHalo = new THREE.Sprite(haloMat);
      fireHalo.scale.set(2.4, 2.4, 1);
      fireGrp.add(fireShell, fireSphere, fireTail, fireHalo);

      const iceOuterMat = new THREE.MeshBasicMaterial({
        color: 0x0369a1,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const iceCoreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xf0f9ff).multiplyScalar(1.45),
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const iceMesh = new THREE.Group();
      iceMesh.add(new THREE.Mesh(iceOuterGeo, iceOuterMat), new THREE.Mesh(iceCoreGeo, iceCoreMat));

      const waveBorderMat = new THREE.MeshBasicMaterial({
        color: 0x6b21a8,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const waveCoreMat = new THREE.MeshBasicMaterial({
        color: 0x09090b,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const waveRimMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(0xe9d5ff).multiplyScalar(1.45),
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
      const swordWaveGrp = new THREE.Group();
      const waveOuter = new THREE.Mesh(waveOuterGeo, waveBorderMat);
      const waveCore = new THREE.Mesh(waveCoreGeo, waveCoreMat);
      const waveRim = new THREE.Mesh(waveCoreGeo, waveRimMat);
      waveRim.scale.set(1.03, 1.03, 1.03);
      waveCore.position.x = 0.02;
      swordWaveGrp.add(waveOuter, waveCore, waveRim);

      const root = new THREE.Group();
      root.add(fireGrp, iceMesh, swordWaveGrp);
      root.visible = false;
      this.scene.add(root);
      this.projVisuals.push({ root, fireGrp, fireTail, iceMesh, swordWaveGrp, inUse: false });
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
    for (const s of this.sandaiSwirls) {
      s.life = 0;
      s.grp.visible = false;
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
    for (const fp of this.flamePillars) {
      fp.life = 0;
      fp.grp.visible = false;
    }
    for (const fd of this.frostDecals) {
      fd.life = 0;
      fd.mesh.visible = false;
    }
    for (const ir of this.iceSpikeRings) {
      ir.life = 0;
      ir.grp.visible = false;
    }
    for (const db of this.dragonBreaths) {
      db.life = 0;
      db.grp.visible = false;
    }
    for (const dp of this.dragonPillars) {
      dp.life = 0;
      dp.grp.visible = false;
    }
    for (const dr of this.demonRushTubes) {
      dr.life = 0;
      dr.grp.visible = false;
    }
    for (const de of this.demonExplosions) {
      de.life = 0;
      de.grp.visible = false;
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
    f.mat.color.setHex(colorHex).multiplyScalar(1.45);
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

  spawnWadoWindBlades(x, y, z, yaw) {
    const cs = this.crossSlashes[this.crossCursor % this.crossSlashes.length];
    this.crossCursor++;
    cs.grp.position.set(x + Math.sin(yaw) * 1.45, y + 0.12, z + Math.cos(yaw) * 1.45);
    cs.grp.rotation.set(0.28, yaw, 0);
    cs.matA.color.setHex(0x0369a1);
    cs.matB.color.setHex(0xffffff).multiplyScalar(1.42);
    cs.matA.opacity = 0.94;
    cs.matB.opacity = 1.0;
    cs.delay = 0;
    cs.life = 0.24;
    cs.maxLife = 0.24;
    cs.worldOriented = true;
    cs.grp.scale.set(0.85, 0.85, 1);
    cs.grp.visible = true;
    this.spawnFlare(x + Math.sin(yaw) * 1.6, y + 0.15, z + Math.cos(yaw) * 1.6, 0xe0f2fe, 0.45, 2.4, 0.18, 0);
  }

  spawnSandaiEmbers(x, y, z, yaw) {
    const sw = this.sandaiSwirls[this.sandaiCursor % this.sandaiSwirls.length];
    this.sandaiCursor++;
    sw.grp.position.set(x + Math.sin(yaw) * 1.1, y, z + Math.cos(yaw) * 1.1);
    sw.baseYaw = yaw;
    sw.life = sw.maxLife;
    sw.outerMat.opacity = 0.92;
    sw.coreMat.opacity = 0.96;
    sw.grp.visible = true;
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

  spawnDashLine(startX, startZ, endX, endZ, colorHex = 0x1d4ed8) {
    const dx = endX - startX;
    const dz = endZ - startZ;
    const len = Math.max(0.6, Math.hypot(dx, dz));
    const d = this.dashLines[this.dashLineCursor % this.dashLines.length];
    this.dashLineCursor++;
    d.grp.position.set((startX + endX) * 0.5, 1.18, (startZ + endZ) * 0.5);
    d.grp.rotation.set(0, Math.atan2(dx, dz), 0);
    d.grp.scale.set(1, 1, len);
    d.outerMat.color.setHex(colorHex);
    d.outerMat.opacity = 0.95;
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
    cs.matB.color.setHex(0xffffff).multiplyScalar(1.42);
    cs.matA.opacity = 0;
    cs.matB.opacity = 0;
    cs.delay = delay;
    cs.life = 0.26;
    cs.maxLife = 0.26;
    cs.worldOriented = false;
    cs.grp.scale.set(0.45, 0.45, 1);
    cs.grp.visible = delay <= 0;
  }

  spawnRubberPunch(sx, sy, sz, yaw, length = 8.2) {
    const rp = this.rubberPunches[this.rubberCursor % this.rubberPunches.length];
    this.rubberCursor++;
    rp.grp.position.set(sx, sy, sz);
    rp.grp.rotation.set(0, yaw, 0);
    rp.maxLen = Math.max(1.5, length);
    rp.life = rp.maxLife;
    rp.armMat.opacity = 0.9;
    rp.tunnelOuterMat.opacity = 0.88;
    rp.tunnelCoreMat.opacity = 0.95;
    rp.fistMat.opacity = 0.92;
    rp.fistCoreMat.opacity = 0.96;
    rp.arm.scale.set(1, 1, 0.4);
    rp.tunnelOuter.scale.set(1, 1, 0.4);
    rp.tunnelCore.scale.set(1, 1, 0.4);
    rp.fist.position.set(0, 0, 0.4);
    rp.grp.visible = true;
  }

  spawnWideSweep(x, y, z, yaw, radius = 6.0, colorHex = 0xbe123c) {
    const ws = this.wideSweeps[this.wideSweepCursor % this.wideSweeps.length];
    this.wideSweepCursor++;
    ws.mesh.position.set(x, y, z);
    ws.mesh.rotation.set(0, yaw, 0);
    ws.mat.color.setHex(colorHex);
    ws.mat.opacity = 0.94;
    ws.coreMat.opacity = 0.95;
    ws.targetScale = radius / 3.1;
    ws.life = ws.maxLife;
    ws.mesh.scale.set(0.45, 1, 0.45);
    ws.mesh.visible = true;
  }

  spawnLightningPillar(x, z, radius = 4.1, outerColor = 0x1d4ed8, coreColor = 0xfef9c3) {
    const lp = this.lightningPillars[this.pillarCursor % this.lightningPillars.length];
    this.pillarCursor++;
    lp.grp.position.set(x, 0, z);
    lp.grp.scale.set(radius / 3.2, 1, radius / 3.2);
    lp.outerMat.color.setHex(outerColor);
    lp.coreMat.color.setHex(coreColor).multiplyScalar(1.7);
    lp.outerMat.opacity = 0.95;
    lp.coreMat.opacity = 1.0;
    lp.circuitMat.opacity = 0.94;
    lp.life = lp.maxLife;
    lp.grp.visible = true;
    this.spawnRing(x, 0.08, z, outerColor, 0.6, radius * 1.15, 0.36, 0, 0, 0);
    this.spawnRing(x, 0.1, z, coreColor, 0.3, radius * 0.85, 0.28, 0, 0, 0.04);
    this.spawnFlare(x, 1.8, z, coreColor, 1.2, 5.4, 0.3, 0);
  }

  spawnEnmaLightning(x, z, radius = 4.2) {
    this.spawnLightningPillar(x, z, radius, 0x6b21a8, 0xfef08a);
    this.spawnRing(x, 0.11, z, 0xf59e0b, 0.4, radius * 1.05, 0.34, 0, 0, 0.02);
  }

  spawnFlamePillar(x, z, height = 4.5, radius = 1.55) {
    const fp = this.flamePillars[this.flamePillarCursor % this.flamePillars.length];
    this.flamePillarCursor++;
    fp.orbitR = 0;
    fp.orbitSpeed = 0;
    fp.height = height;
    fp.radius = radius;
    fp.life = fp.maxLife;
    fp.grp.position.set(x, 0, z);
    fp.grp.scale.set(radius, height * 0.3, radius);
    fp.outerMat.opacity = 0.94;
    fp.coreMat.opacity = 0.98;
    fp.grp.visible = true;
  }

  spawnFlamePillarsRing(cx, cz, radius = 5.2) {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const fp = this.flamePillars[this.flamePillarCursor % this.flamePillars.length];
      this.flamePillarCursor++;
      fp.orbitCx = cx;
      fp.orbitCz = cz;
      fp.orbitR = radius * 0.72;
      fp.orbitAng = (i / count) * Math.PI * 2;
      fp.orbitSpeed = 3.8;
      fp.height = 3.5;
      fp.radius = 0.95;
      fp.life = fp.maxLife;
      fp.grp.position.set(cx + Math.cos(fp.orbitAng) * fp.orbitR, 0, cz + Math.sin(fp.orbitAng) * fp.orbitR);
      fp.grp.scale.set(fp.radius, 1.0, fp.radius);
      fp.outerMat.opacity = 0.92;
      fp.coreMat.opacity = 0.96;
      fp.grp.visible = true;
    }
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
    this.spawnRing(x, 0.08, z, 0x0284c7, 0.5, radius * 1.06, 0.42, 0, 0, 0);

    // 10 mũi băng nhọn cao 2.4m mọc vòng quanh chân
    const ir = this.iceSpikeRings[this.iceRingCursor % this.iceSpikeRings.length];
    this.iceRingCursor++;
    ir.x = x;
    ir.z = z;
    ir.radius = radius;
    ir.life = ir.maxLife;
    ir.shattered = false;
    ir.grp.position.set(x, 0, z);
    for (let s = 0; s < ir.spikes.length; s++) {
      const ang = (s / ir.spikes.length) * Math.PI * 2;
      const dist = radius * (0.48 + (s % 2) * 0.24);
      const sp = ir.spikes[s];
      sp.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      sp.rotation.set((Math.random() - 0.5) * 0.2, ang, (Math.random() - 0.5) * 0.2);
      sp.scale.set(1, 0.15, 1);
    }
    ir.outerMat.opacity = 0.92;
    ir.coreMat.opacity = 0.95;
    ir.grp.visible = true;
  }

  spawnDragonBreath(x, y, z, yaw, range = 8.6) {
    const db = this.dragonBreaths[this.breathCursor % this.dragonBreaths.length];
    this.breathCursor++;
    db.grp.position.set(x + Math.sin(yaw) * 0.4, y, z + Math.cos(yaw) * 0.4);
    db.grp.rotation.set(0, yaw, 0);
    db.grp.scale.set(range / 8.0, 1.0, range / 8.0);
    db.outerMat.opacity = 0.94;
    db.coreMat.opacity = 0.98;
    db.life = db.maxLife;
    db.grp.visible = true;

    // Các vòng áp lực tuần tự dọc thân ống hơi thở
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    for (let k = 0; k < 3; k++) {
      const dist = 2.0 + k * 2.2;
      this.spawnRing(x + fx * dist, y, z + fz * dist, k === 1 ? 0xfbbf24 : 0x10b981, 0.35, 1.45, 0.28, Math.PI / 2, yaw, k * 0.045);
    }
  }

  spawnDragonMeteor(tx, tz, radius = 5.4, delay = 0.22) {
    const m = this.meteors[this.meteorCursor % this.meteors.length];
    this.meteorCursor++;
    m.tx = tx;
    m.tz = tz;
    m.radius = radius;
    m.maxLife = delay;
    m.life = delay;
    m.meteorMesh.position.set(tx - 3.6, 15.5, tz - 3.6);
    m.meteorMesh.visible = true;
    m.warnRing.position.set(tx, 0.06, tz);
    m.warnRing.scale.set(radius, 1, radius);
    m.warnRing.visible = true;
  }

  spawnDragonMeteorImpact(x, z, radius = 5.4) {
    const dp = this.dragonPillars[this.dragonPillarCursor % this.dragonPillars.length];
    this.dragonPillarCursor++;
    dp.grp.position.set(x, 0, z);
    dp.grp.scale.set(radius / 3.8, 1.0, radius / 3.8);
    dp.outerMat.opacity = 0.94;
    dp.coreMat.opacity = 0.98;
    dp.life = dp.maxLife;
    dp.grp.visible = true;

    // 2 vòng xung kích 3D nghiêng + flare
    this.spawnRing(x, 0.65, z, 0x10b981, 0.6, radius * 1.25, 0.44, 0.38, -0.25, 0);
    this.spawnRing(x, 1.15, z, 0xfbbf24, 0.4, radius * 1.1, 0.38, -0.42, 0.32, 0.03);
    this.spawnFlare(x, 2.0, z, 0xfef08a, 1.4, 6.4, 0.36, 0.25);
  }

  spawnDemonRushTube(x, y, z, yaw, length = 4.6) {
    const dr = this.demonRushTubes[this.demonRushCursor % this.demonRushTubes.length];
    this.demonRushCursor++;
    dr.grp.position.set(x, y, z);
    dr.grp.rotation.set(0, yaw, 0);
    dr.grp.scale.set(1.0, 1.0, Math.max(0.65, length / 4.2));
    dr.outerMat.opacity = 0.94;
    dr.darkMat.opacity = 0.88;
    dr.coreMat.opacity = 0.96;
    dr.life = dr.maxLife;
    dr.grp.visible = true;
  }

  spawnDemonSlashFlash(x, y, z, yaw, isFinisher = false) {
    const cs = this.crossSlashes[this.crossCursor % this.crossSlashes.length];
    this.crossCursor++;
    cs.grp.position.set(x, y, z);
    cs.grp.rotation.set((Math.random() - 0.5) * 0.45, yaw, (Math.random() - 0.5) * 0.65);
    cs.matA.color.setHex(DEMON_MOON.palette.crimson);
    cs.matB.color.setHex(DEMON_MOON.palette.silver).multiplyScalar(isFinisher ? 1.55 : 1.38);
    cs.matA.opacity = 0.95;
    cs.matB.opacity = 1.0;
    cs.delay = 0;
    cs.life = isFinisher ? 0.3 : 0.22;
    cs.maxLife = cs.life;
    cs.worldOriented = true;
    const sc = isFinisher ? 1.15 : 0.82;
    cs.grp.scale.set(sc, sc, 1);
    cs.grp.visible = true;
    this.spawnFlare(x, y, z, isFinisher ? DEMON_MOON.palette.silver : DEMON_MOON.palette.glowCrimson, 0.42, isFinisher ? 3.4 : 2.3, 0.18, Math.random() * Math.PI);
  }

  spawnDemonExplosion(x, y, z, scale = 1.2) {
    const de = this.demonExplosions[this.demonExpCursor % this.demonExplosions.length];
    this.demonExpCursor++;
    de.grp.position.set(x, y, z);
    de.baseScale = scale;
    de.grp.scale.setScalar(scale * 0.45);
    de.outerMat.opacity = 0.94;
    de.obsidianMat.opacity = 0.88;
    de.coreMat.opacity = 1.0;
    de.life = de.maxLife;
    de.grp.visible = true;
    this.spawnRing(x, y + 0.12, z, DEMON_MOON.palette.crimson, 0.55, 3.8 * scale, 0.34, 0, 0, 0);
    this.spawnRing(x, y + 0.55, z, DEMON_MOON.palette.silver, 0.35, 3.2 * scale, 0.28, 0.36, -0.28, 0.02);
    this.spawnFlare(x, y + 1.1, z, DEMON_MOON.palette.silver, 0.9, 5.2 * scale, 0.3, Math.PI / 4);
  }

  update(dt, camera = null, particles = null) {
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
      d.grp.scale.set(1 - t * 0.58, 1 - t * 0.58, d.len);
      d.outerMat.opacity = (1 - t) * 0.94;
      d.coreMat.opacity = Math.max(0, 1 - t * 1.2);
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
      const sc = THREE.MathUtils.lerp(0.65, 1.4, 1 - Math.pow(1 - t, 3));
      cs.grp.scale.set(sc, sc * (1 - t * 0.38), 1);
      if (camera && !cs.worldOriented) cs.grp.quaternion.copy(camera.quaternion);
      cs.matA.opacity = (1 - t) * 0.95;
      cs.matB.opacity = Math.max(0, 1 - t * 1.25);
      if (cs.life <= 0) cs.grp.visible = false;
    }

    for (const sw of this.sandaiSwirls) {
      if (sw.life <= 0) continue;
      sw.life = Math.max(0, sw.life - dt);
      const t = 1 - sw.life / sw.maxLife;
      sw.outerMat.opacity = (1 - t) * 0.92;
      sw.coreMat.opacity = (1 - t) * 0.96;
      for (let i = 0; i < sw.nodes.length; i++) {
        const ang = sw.baseYaw + t * 5.2 + (i / sw.nodes.length) * Math.PI * 2;
        const r = 0.8 + t * 1.65;
        sw.nodes[i].position.set(Math.cos(ang) * r, (i % 3 - 1) * 0.24 + t * 0.45, Math.sin(ang) * r);
        sw.nodes[i].rotation.set(t * 6, ang, t * 4);
      }
      if (sw.life <= 0) sw.grp.visible = false;
    }

    for (const rp of this.rubberPunches) {
      if (rp.life <= 0) continue;
      rp.life = Math.max(0, rp.life - dt);
      const t = 1 - rp.life / rp.maxLife;
      const ext = t < 0.45 ? Math.sin((t / 0.45) * (Math.PI / 2)) : Math.cos(((t - 0.45) / 0.55) * (Math.PI / 2));
      const curLen = Math.max(0.4, rp.maxLen * ext);
      rp.arm.scale.set(1, 1, curLen);
      rp.tunnelOuter.scale.set(1, 1, curLen);
      rp.tunnelCore.scale.set(1, 1, curLen);
      rp.tunnelOuter.rotation.z += dt * 16;
      rp.tunnelCore.rotation.z -= dt * 20;
      rp.fist.position.set(0, 0, curLen);
      const fade = t < 0.72 ? 1.0 : 1.0 - (t - 0.72) / 0.28;
      rp.armMat.opacity = fade * 0.86;
      rp.tunnelOuterMat.opacity = fade * 0.88;
      rp.tunnelCoreMat.opacity = fade * 0.94;
      rp.fistMat.opacity = fade * 0.92;
      rp.fistCoreMat.opacity = fade * 0.96;
      if (rp.life <= 0) rp.grp.visible = false;
    }

    for (const ws of this.wideSweeps) {
      if (ws.life <= 0) continue;
      ws.life = Math.max(0, ws.life - dt);
      const t = 1 - ws.life / ws.maxLife;
      const sc = THREE.MathUtils.lerp(0.5, ws.targetScale, 1 - Math.pow(1 - t, 2.5));
      ws.mesh.scale.set(sc, 1 + t * 0.35, sc);
      ws.mat.opacity = (1 - t) * 0.92;
      ws.coreMat.opacity = (1 - t) * 0.95;
      if (ws.life <= 0) ws.mesh.visible = false;
    }

    for (const lp of this.lightningPillars) {
      if (lp.life <= 0) continue;
      lp.life = Math.max(0, lp.life - dt);
      const t = 1 - lp.life / lp.maxLife;
      lp.outerMat.opacity = (1 - t) * 0.92;
      lp.coreMat.opacity = Math.max(0, 1 - t * 1.2);
      lp.circuitMat.opacity = (1 - t) * 0.94;
      lp.grp.rotation.y += dt * 4.5;
      if (lp.life <= 0) lp.grp.visible = false;
    }

    for (const fp of this.flamePillars) {
      if (fp.life <= 0) continue;
      fp.life = Math.max(0, fp.life - dt);
      const t = 1 - fp.life / fp.maxLife;
      if (fp.orbitR > 0) {
        fp.orbitAng += fp.orbitSpeed * dt;
        fp.grp.position.set(
          fp.orbitCx + Math.cos(fp.orbitAng) * fp.orbitR,
          0,
          fp.orbitCz + Math.sin(fp.orbitAng) * fp.orbitR,
        );
      }
      fp.grp.rotation.y += dt * 8.5;
      const growH = fp.height * Math.min(1, 0.35 + t * 2.2);
      fp.grp.scale.set(fp.radius * (1 - t * 0.3), growH, fp.radius * (1 - t * 0.3));
      const fade = t < 0.6 ? 1 : (1 - t) / 0.4;
      fp.outerMat.opacity = fade * 0.94;
      fp.coreMat.opacity = fade * 0.98;
      if (fp.life <= 0) fp.grp.visible = false;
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
      fd.mat.opacity = (0.76 + Math.sin(t * 14) * 0.1) * fadeOut;
      if (fd.life <= 0) fd.mesh.visible = false;
    }

    for (const ir of this.iceSpikeRings) {
      if (ir.life <= 0) continue;
      ir.life = Math.max(0, ir.life - dt);
      const t = 1 - ir.life / ir.maxLife;
      const rise = t < 0.25 ? t / 0.25 : 1.0;
      const shrink = t > 0.7 ? Math.max(0.05, 1.0 - (t - 0.7) / 0.3) : 1.0;
      for (const sp of ir.spikes) {
        sp.scale.set(shrink, rise * shrink, shrink);
      }
      if (!ir.shattered && t >= 0.72) {
        ir.shattered = true;
        particles?.spawnHitQuadSparks?.(ir.x, 1.1, ir.z, 0, 1, 8, 0x0369a1, 0xe0f2fe);
      }
      ir.outerMat.opacity = shrink * 0.92;
      ir.coreMat.opacity = shrink * 0.96;
      if (ir.life <= 0) ir.grp.visible = false;
    }

    for (const db of this.dragonBreaths) {
      if (db.life <= 0) continue;
      db.life = Math.max(0, db.life - dt);
      const t = 1 - db.life / db.maxLife;
      db.outerTube.rotation.z += dt * 11;
      db.coreTube.rotation.z -= dt * 14;
      const fade = t < 0.55 ? 1 : (1 - t) / 0.45;
      db.outerMat.opacity = fade * 0.94;
      db.coreMat.opacity = fade * 0.98;
      if (db.life <= 0) db.grp.visible = false;
    }

    for (const dp of this.dragonPillars) {
      if (dp.life <= 0) continue;
      dp.life = Math.max(0, dp.life - dt);
      const t = 1 - dp.life / dp.maxLife;
      dp.grp.rotation.y += dt * 6;
      const w = 1 - t * 0.42;
      dp.grp.scale.x = Math.max(0.3, w * 1.4);
      dp.grp.scale.z = Math.max(0.3, w * 1.4);
      dp.outerMat.opacity = (1 - t) * 0.94;
      dp.coreMat.opacity = Math.max(0, 1 - t * 1.25);
      if (dp.life <= 0) dp.grp.visible = false;
    }

    for (const dr of this.demonRushTubes) {
      if (dr.life <= 0) continue;
      dr.life = Math.max(0, dr.life - dt);
      const t = 1 - dr.life / dr.maxLife;
      dr.outerTube.rotation.z += dt * 16;
      dr.darkTube.rotation.z -= dt * 14;
      dr.coreTube.rotation.z += dt * 20;
      const fade = t < 0.45 ? 1 : (1 - t) / 0.55;
      dr.outerMat.opacity = fade * 0.92;
      dr.darkMat.opacity = fade * 0.85;
      dr.coreMat.opacity = fade * 0.96;
      if (dr.life <= 0) dr.grp.visible = false;
    }

    for (const de of this.demonExplosions) {
      if (de.life <= 0) continue;
      de.life = Math.max(0, de.life - dt);
      const t = 1 - de.life / de.maxLife;
      const sc = de.baseScale * THREE.MathUtils.lerp(0.55, 2.7, 1 - Math.pow(1 - t, 3));
      de.grp.scale.set(sc, sc * (1 - t * 0.25), sc);
      de.grp.rotation.y += dt * 5.2;
      de.outerMat.opacity = (1 - t) * 0.92;
      de.obsidianMat.opacity = (1 - t) * 0.82;
      de.coreMat.opacity = Math.max(0, 1 - t * 1.28);
      if (de.life <= 0) de.grp.visible = false;
    }

    for (const m of this.meteors) {
      if (m.life <= 0) continue;
      m.life = Math.max(0, m.life - dt);
      const t = 1 - m.life / m.maxLife;
      m.meteorMesh.position.set(
        THREE.MathUtils.lerp(m.tx - 3.6, m.tx, t),
        THREE.MathUtils.lerp(15.5, 0.85, t * t),
        THREE.MathUtils.lerp(m.tz - 3.6, m.tz, t),
      );
      m.meteorMesh.rotation.y += dt * 8;
      m.ringMat.opacity = 0.4 + t * 0.55;
      if (m.life <= 0) {
        m.meteorMesh.visible = false;
        m.warnRing.visible = false;
      }
    }

    // Xoay đuôi xoắn Hỏa Cầu đang bay
    for (const pv of this.projVisuals) {
      if (pv.inUse && pv.fireGrp.visible && pv.fireTail) {
        pv.fireTail.rotation.z += dt * 14;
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
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const savedMute = window.localStorage.getItem(BGM_CONFIG.muteStorageKey);
        if (savedMute === '1' || savedMute === 'true') {
          this.muted = true;
        }
      }
    } catch {
      this.muted = false;
    }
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

    // Hệ thống 2 nhạc nền (BGM) tải lười preload="none" & chống chồng tiếng tuyệt đối
    this._bgmEls = { milestone: null, normal: null };
    this._bgmFadeWeights = { milestone: 0, normal: 0 };
    this._bgmActiveKey = null;
    this._bgmDesiredKey = null;
    this._bgmEnabled = false;
    this._bgmHidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
    this._bgmRestTimer = null;
    this._bgmFadeTimer = null;
    this._bgmNeedsRetry = false;
    // Ducking 1 timer duy nhất cho các vụ nổ lớn (~60% trong 0.35s rồi tăng lại mượt)
    this._bgmDuckMul = 1.0;
    this._bgmDuckTimer = null;
    this._bgmDuckStartMs = 0;
    this._bgmDuckPhase = 'idle'; // idle | hold | release
    this._bgmDuckFrom = 1.0;

    // Bộ đệm giải mã các file âm thanh SFX thực tế (nạp bất đồng bộ khi unlock)
    this.sfxPaths = {
      parry: './assets/sfx-parry.mp3',
      slash: './assets/sfx-slash.wav',
      roar: './assets/sfx-roar.wav',
      explosion: './assets/sfx-explosion.wav',
      demonPunch: './assets/Am_thanh_tieng_Danh_len-www_tiengdong_com.mp3',
    };
    this.sfxBuffers = new Map();
    this.sfxLoadingStarted = false;
  }

  unlock() {
    if (typeof window === 'undefined') return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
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
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      this.ctx = null;
    }
    this.unlocked = true;
    this._preloadSfxBuffers();
    this._syncAmbience();
    if (this._bgmEnabled && !this.muted && !this._bgmHidden) {
      if (this._bgmNeedsRetry || !this._bgmActiveKey || (this._bgmEls[this._bgmActiveKey] && this._bgmEls[this._bgmActiveKey].paused && !this._bgmRestTimer)) {
        this._syncBgmPlayback();
      }
    }
  }

  _decodeAudioBuffer(arrayBuffer) {
    if (!this.ctx) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      try {
        const maybePromise = this.ctx.decodeAudioData(
          arrayBuffer,
          (decoded) => resolve(decoded),
          (err) => reject(err),
        );
        if (maybePromise && typeof maybePromise.then === 'function') {
          maybePromise.then(resolve, reject);
        }
      } catch (err) {
        reject(err);
      }
    });
  }

  _preloadSfxBuffers() {
    if (!this.ctx || this.sfxLoadingStarted || typeof fetch !== 'function') return;
    this.sfxLoadingStarted = true;
    for (const [key, url] of Object.entries(this.sfxPaths)) {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((arr) => (arr ? this._decodeAudioBuffer(arr) : null))
        .then((decoded) => {
          if (decoded) {
            this.sfxBuffers.set(key, decoded);
          }
        })
        .catch(() => {
          // Giữ fallback tổng hợp Web Audio nếu lỗi mạng hoặc trình duyệt chưa hỗ trợ định dạng
        });
    }
  }

  _playSfxBuffer(name, opts = {}) {
    if (!this.ctx || this.muted) return false;
    const buffer = this.sfxBuffers.get(name);
    if (!buffer) return false;

    const cdKey = opts.cooldownKey || `sfx_${name}`;
    const cdMs = opts.cooldownMs !== undefined ? opts.cooldownMs : 45;
    if (cdMs > 0 && !this._canPlay(cdKey, cdMs)) {
      return 'throttled';
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const now = this.ctx.currentTime + (opts.delay || 0);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const rate = Math.max(0.25, opts.playbackRate || 1.0);
    src.playbackRate.setValueAtTime(rate, now);

    const g = this.ctx.createGain();
    const targetGain = Math.max(0.0001, opts.gain !== undefined ? opts.gain : 1.0);
    const offset = Math.max(0, opts.offset || 0);
    const maxAvail = Math.max(0.02, (buffer.duration - offset) / rate);
    const dur = opts.duration ? Math.min(maxAvail, opts.duration) : maxAvail;

    if (opts.fadeIn > 0) {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(targetGain, now + Math.min(opts.fadeIn, dur * 0.4));
    } else {
      g.gain.setValueAtTime(targetGain, now);
    }

    if (opts.fadeOut > 0 && dur > opts.fadeOut + 0.01) {
      const fadeStart = now + dur - opts.fadeOut;
      g.gain.setValueAtTime(targetGain, fadeStart);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    }

    src.connect(g);
    this._routeGain(g, opts.reverbSend || 0);
    src.start(now, offset);
    if (opts.duration) {
      src.stop(now + dur + 0.015);
    }
    return true;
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
    try {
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
    } catch {
      // ignore Web Audio parameter error
    }
  }

  // ===== Quản lý 2 nhạc nền (BGM) cân bằng âm lượng, chuyển mượt, tự hạ khi nổ =====

  _getOrCreateBgmElement(key) {
    if (typeof window === 'undefined' || typeof Audio !== 'function') return null;
    const cfg = BGM_CONFIG.tracks[key];
    if (!cfg) return null;
    let el = this._bgmEls[key];
    if (el) return el;
    try {
      el = new Audio();
      el.preload = 'none';
      el.loop = Boolean(cfg.loop);
      el.volume = 0;
      el.setAttribute('playsinline', '');
      if (key === 'normal') {
        el.addEventListener('ended', () => {
          this._clearBgmRestTimer();
          if (this.muted || this._bgmHidden || !this._bgmEnabled || this._bgmActiveKey !== 'normal') {
            return;
          }
          const restMs = BGM_CONFIG.tracks.normal.restMs || 2700;
          this._bgmRestTimer = window.setTimeout(() => {
            this._bgmRestTimer = null;
            if (this.muted || this._bgmHidden || !this._bgmEnabled || this._bgmActiveKey !== 'normal') {
              return;
            }
            const normalEl = this._bgmEls.normal;
            if (!normalEl) return;
            try {
              normalEl.currentTime = 0;
            } catch {
              // ignore seek error before metadata
            }
            this._bgmFadeWeights.normal = 1;
            this._applyBgmVolumes();
            this._safePlayBgm(normalEl);
          }, restMs);
        });
      }
      this._bgmEls[key] = el;
      return el;
    } catch {
      return null;
    }
  }

  _ensureBgmSrcLoaded(key) {
    const el = this._getOrCreateBgmElement(key);
    const cfg = BGM_CONFIG.tracks[key];
    if (!el || !cfg) return null;
    if (!el.getAttribute('src')) {
      el.src = cfg.src;
    }
    return el;
  }

  _safePlayBgm(el) {
    if (!el) return;
    try {
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this._bgmNeedsRetry = false;
        }).catch(() => {
          this._bgmNeedsRetry = true;
        });
      } else {
        this._bgmNeedsRetry = false;
      }
    } catch {
      this._bgmNeedsRetry = true;
    }
  }

  _clearBgmRestTimer() {
    if (this._bgmRestTimer !== null) {
      window.clearTimeout(this._bgmRestTimer);
      this._bgmRestTimer = null;
    }
  }

  _clearBgmFadeTimer() {
    if (this._bgmFadeTimer !== null) {
      window.clearInterval(this._bgmFadeTimer);
      this._bgmFadeTimer = null;
    }
  }

  _clearBgmDuckTimer() {
    if (this._bgmDuckTimer !== null) {
      window.clearInterval(this._bgmDuckTimer);
      this._bgmDuckTimer = null;
    }
  }

  _applyBgmVolumes() {
    for (const key of ['milestone', 'normal']) {
      const el = this._bgmEls[key];
      const cfg = BGM_CONFIG.tracks[key];
      if (!el || !cfg) continue;
      if (this.muted || this._bgmHidden || !this._bgmEnabled) {
        el.volume = 0;
        continue;
      }
      const w = Math.max(0, Math.min(1, this._bgmFadeWeights[key] || 0));
      el.volume = Math.max(0, Math.min(1, cfg.volume * w * this._bgmDuckMul));
    }
  }

  _pauseAllBgm() {
    this._clearBgmFadeTimer();
    this._clearBgmRestTimer();
    for (const key of ['milestone', 'normal']) {
      const el = this._bgmEls[key];
      if (el && !el.paused) {
        try {
          el.pause();
        } catch {
          // ignore
        }
      }
    }
  }

  _startBgmCrossfade(fromKey, toKey) {
    this._clearBgmFadeTimer();
    this._clearBgmRestTimer();
    const toEl = this._ensureBgmSrcLoaded(toKey);
    const fromEl = fromKey && fromKey !== toKey ? this._bgmEls[fromKey] : null;
    const otherKey = toKey === 'milestone' ? 'normal' : 'milestone';

    this._bgmActiveKey = toKey;
    if (!toEl) return;

    // Tạm đảm bảo track khác (nếu đang mở cùng lúc) phải về trạng thái an toàn
    const startFromW = fromEl && !fromEl.paused ? Math.max(0, Math.min(1, this._bgmFadeWeights[fromKey] || 1)) : 0;
    const startToW = Math.max(0, Math.min(1, this._bgmFadeWeights[toKey] || 0));

    if (fromEl && startFromW > 0.001) {
      this._bgmFadeWeights[toKey] = 0;
      this._applyBgmVolumes();
      this._safePlayBgm(toEl);
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dur = BGM_CONFIG.crossfadeMs || 800;
      this._bgmFadeTimer = window.setInterval(() => {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        const ease = k * k * (3 - 2 * k);
        this._bgmFadeWeights[fromKey] = startFromW * (1 - ease);
        this._bgmFadeWeights[toKey] = startToW + (1 - startToW) * ease;
        this._applyBgmVolumes();
        if (k >= 1) {
          this._clearBgmFadeTimer();
          this._bgmFadeWeights[otherKey] = 0;
          this._bgmFadeWeights[toKey] = 1;
          if (fromEl && !fromEl.paused) {
            try {
              fromEl.pause();
            } catch {
              // ignore
            }
          }
          this._applyBgmVolumes();
        }
      }, 25);
    } else {
      // Không có nhạc cũ đang phát -> tắt track kia và fade-in nhanh mượt track mới
      if (this._bgmEls[otherKey] && !this._bgmEls[otherKey].paused) {
        try {
          this._bgmEls[otherKey].pause();
        } catch {
          // ignore
        }
      }
      this._bgmFadeWeights[otherKey] = 0;
      this._bgmFadeWeights[toKey] = 0;
      this._applyBgmVolumes();
      this._safePlayBgm(toEl);
      const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const dur = BGM_CONFIG.crossfadeMs || 800;
      this._bgmFadeTimer = window.setInterval(() => {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const k = Math.max(0, Math.min(1, (now - t0) / dur));
        const ease = k * k * (3 - 2 * k);
        this._bgmFadeWeights[toKey] = ease;
        this._applyBgmVolumes();
        if (k >= 1) {
          this._clearBgmFadeTimer();
          this._bgmFadeWeights[toKey] = 1;
          this._applyBgmVolumes();
        }
      }, 25);
    }
  }

  _syncBgmPlayback() {
    if (!this._bgmEnabled || !this._bgmDesiredKey) return;
    if (this.muted || this._bgmHidden || !this.unlocked) return;

    const targetKey = this._bgmDesiredKey;
    const otherKey = targetKey === 'milestone' ? 'normal' : 'milestone';

    // Nếu đã đang ở đúng bài: KHÔNG reset về 0:00, chỉ tiếp tục phát nếu đang tạm dừng (và không trong nhịp nghỉ)
    if (this._bgmActiveKey === targetKey) {
      const el = this._ensureBgmSrcLoaded(targetKey);
      if (el && el.paused && !this._bgmRestTimer) {
        // Đảm bảo track kia dừng hẳn để không bao giờ chồng 2 bài
        const otherEl = this._bgmEls[otherKey];
        if (otherEl && !otherEl.paused) {
          try {
            otherEl.pause();
          } catch {
            // ignore
          }
        }
        this._bgmFadeWeights[otherKey] = 0;
        this._bgmFadeWeights[targetKey] = 1;
        this._applyBgmVolumes();
        this._safePlayBgm(el);
      }
      return;
    }

    // Chuyển bài khác -> crossfade mượt (~0.8s)
    const prevKey = this._bgmActiveKey;
    this._startBgmCrossfade(prevKey, targetKey);
  }

  setBgmContext(stageId, inDungeon = false, enabled = true) {
    this._bgmEnabled = Boolean(enabled);
    const nextKey = getBgmTrackForStage(stageId, inDungeon);
    this._bgmDesiredKey = nextKey;
    if (!this._bgmEnabled) {
      this._pauseAllBgm();
      return;
    }
    this._syncBgmPlayback();
  }

  setVisibilityHidden(hidden) {
    this._bgmHidden = Boolean(hidden);
    if (this._bgmHidden) {
      this._pauseAllBgm();
      this._clearBgmDuckTimer();
      this._bgmDuckPhase = 'idle';
      this._bgmDuckMul = 1.0;
    } else {
      if (this.ctx && this.ctx.state === 'suspended' && !this.muted && this.unlocked) {
        this.ctx.resume().catch(() => {});
      }
      this._syncAmbience();
      this._syncBgmPlayback();
    }
  }

  duckBgm() {
    if (this.muted || this._bgmHidden || !this._bgmEnabled || !this.unlocked) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    this._bgmDuckFrom = this._bgmDuckMul;
    this._bgmDuckStartMs = now;
    this._bgmDuckPhase = 'hold';
    this._bgmDuckMul = Math.min(this._bgmDuckMul, BGM_CONFIG.duckRatio);
    this._applyBgmVolumes();

    // Chỉ dùng duy nhất 1 timer để nhiều vụ nổ liên tiếp không bị khựng/giật
    if (this._bgmDuckTimer !== null) return;
    this._bgmDuckTimer = window.setInterval(() => {
      const t = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = t - this._bgmDuckStartMs;
      const holdMs = BGM_CONFIG.duckHoldMs || 350;
      const relMs = BGM_CONFIG.duckReleaseMs || 280;
      if (this._bgmDuckPhase === 'hold') {
        this._bgmDuckMul = BGM_CONFIG.duckRatio;
        if (elapsed >= holdMs) {
          this._bgmDuckPhase = 'release';
          this._bgmDuckStartMs = t;
        }
      } else if (this._bgmDuckPhase === 'release') {
        const k = Math.max(0, Math.min(1, elapsed / relMs));
        const ease = 1 - Math.pow(1 - k, 2);
        this._bgmDuckMul = BGM_CONFIG.duckRatio + (1.0 - BGM_CONFIG.duckRatio) * ease;
        if (k >= 1) {
          this._bgmDuckMul = 1.0;
          this._bgmDuckPhase = 'idle';
          this._clearBgmDuckTimer();
        }
      } else {
        this._bgmDuckMul = 1.0;
        this._clearBgmDuckTimer();
      }
      this._applyBgmVolumes();
    }, 25);
  }

  setMuted(mute) {
    this.muted = Boolean(mute);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(BGM_CONFIG.muteStorageKey, this.muted ? '1' : '0');
      }
    } catch {
      // ignore storage errors
    }
    if (this.master && this.ctx) {
      try {
        this.master.gain.setValueAtTime(this.muted ? 0 : 0.5, this.ctx.currentTime);
      } catch {
        // ignore Web Audio gain error
      }
    }
    if (this.muted) {
      this._pauseAllBgm();
      this._clearBgmDuckTimer();
      this._bgmDuckPhase = 'idle';
      this._bgmDuckMul = 1.0;
    } else if (this._bgmEnabled && !this._bgmHidden && this.unlocked) {
      this._syncBgmPlayback();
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

  // Thì 1 tiếng chém kiếm: sfx-slash.wav (nhịp 1-2 ngẫu nhiên 0.94–1.08 gain 0.85, nhịp 3: 0.84 gain 1.05) + fallback tổng hợp
  playSwordSwing(comboIndex) {
    if (!this._canPlay('swing', 48)) return;
    const idx = comboIndex % 3;
    const rate = idx === 2 ? 0.84 : 0.94 + Math.random() * 0.14;
    const gain = idx === 2 ? 1.05 : 0.85;
    if (
      this._playSfxBuffer('slash', {
        playbackRate: rate,
        gain,
        reverbSend: idx === 2 ? 0.2 : 0.12,
        cooldownKey: 'sfx_slash_sword',
        cooldownMs: 45,
      })
    ) {
      return;
    }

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

  // Tiếng đấm Ô 1: sfx-slash.wav rút ngắn (rate 1.25, gain 0.65) hòa cùng âm trầm sub-bass 150Hz -> 32Hz có sẵn
  playPunch(comboIndex) {
    if (!this._canPlay('punch', 48)) return;
    const isFinisher = comboIndex % 3 === 2;
    const p = this._randPitch(0.1);
    const sfxRes = this._playSfxBuffer('slash', {
      playbackRate: 1.25,
      gain: 0.65,
      duration: 0.14,
      fadeOut: 0.045,
      reverbSend: 0.12,
      cooldownKey: 'sfx_slash_punch',
      cooldownMs: 45,
    });
    // Cú đấm sub-bass 150Hz -> 32Hz chắc nặng
    this._tone(isFinisher ? 0.22 : 0.16, 150 * p, 32, isFinisher ? 0.42 : 0.34, 'sine', 0, 0, isFinisher ? 0.3 : 0.16, 0.006);
    this._tone(isFinisher ? 0.19 : 0.14, 145 * p, 38, isFinisher ? 0.26 : 0.2, 'triangle', 0, 480, 0.18, 0.006);
    // Tiếng va chạm da/giáp ngắn dải trung 600Hz
    this._noiseBurst(isFinisher ? 0.11 : 0.08, 720 * p, 480 * p, isFinisher ? 0.36 : 0.28, 'bandpass', 1.55, 0, 0.16, 0.005);
    if (!sfxRes) {
      // Fallback tiếng gió nắm đấm lướt nhanh nếu file chưa tải xong
      this._noiseBurst(isFinisher ? 0.14 : 0.1, 1480 * p, 320 * p, isFinisher ? 0.24 : 0.18, 'bandpass', 1.3, 0, 0.14, 0.006);
    }
  }

  // Tiếng võ Quỷ Nguyệt Quyền dùng trực tiếp âm thanh đánh đấm thực tế (biến thiên playbackRate theo nhịp)
  playDemonPunch(playbackRate = 1.0, gain = 0.88) {
    if (!this._canPlay('demonPunch', 40)) return;
    const p = this._randPitch(0.05);
    const sfxRes = this._playSfxBuffer('demonPunch', {
      playbackRate: playbackRate * p,
      gain,
      reverbSend: 0.16,
      cooldownKey: 'sfx_demon_punch',
      cooldownMs: 38,
    });
    // Lót nhẹ sub-bass cho đòn kết liễu chắc lực
    if (playbackRate <= 0.92) {
      this._tone(0.18, 138 * p, 32, 0.26, 'sine', 0, 0, 0.22, 0.005);
    }
    if (!sfxRes) {
      this._tone(0.18, 155 * p, 34, 0.38, 'sine', 0, 0, 0.2, 0.005);
      this._noiseBurst(0.11, 1680 * p, 360 * p, 0.28, 'bandpass', 1.4, 0, 0.16, 0.005);
    }
  }

  // Tiếng nổ Quỷ Nguyệt Z (Nguyệt Húc) & đòn thứ 4 của Quỷ Nguyệt X (Tứ Phương Nguyệt Ảnh)
  playDemonExplosion(playbackRate = 0.94, gain = 0.94) {
    if (!this._canPlay('demonExp', 55)) return;
    this.duckBgm();
    const p = this._randPitch(0.06);
    const sfxRes = this._playSfxBuffer('explosion', {
      playbackRate: playbackRate * p,
      gain,
      duration: 1.85,
      fadeOut: 0.55,
      reverbSend: 0.28,
      cooldownKey: 'sfx_demon_exp',
      cooldownMs: 50,
    });
    if (!sfxRes) {
      this._tone(0.38, 145 * p, 28, 0.44, 'sawtooth', 0, 560, 0.36, 0.008);
      this._tone(0.42, 92 * p, 26, 0.4, 'sine', 0.01, 0, 0.36, 0.008);
      this._noiseBurst(0.34, 1400 * p, 140 * p, 0.36, 'lowpass', 1.0, 0, 0.32, 0.01);
    }
  }

  playDungeonGate() {
    if (!this._canPlay('dungeonGate', 120)) return;
    this._tone(0.55, 196, 293.66, 0.22, 'triangle', 0, 1200, 0.42, 0.02);
    this._tone(0.68, 293.66, 440, 0.18, 'sine', 0.08, 0, 0.48, 0.02);
    this._noiseBurst(0.42, 620, 180, 0.18, 'bandpass', 1.4, 0, 0.3, 0.02);
  }

  // Tiếng rút/đổi trang bị Kiếm trên thanh đáy hoặc trong cửa hàng (cắt ~0.2s đầu sfx-parry.mp3)
  playSwordEquip() {
    if (!this._canPlay('swordEquip', 55)) return;
    const res = this._playSfxBuffer('parry', {
      offset: 0,
      duration: 0.2,
      fadeOut: 0.05,
      playbackRate: 1.22,
      gain: 0.32,
      reverbSend: 0.12,
      cooldownKey: 'sfx_parry_equip',
      cooldownMs: 50,
    });
    if (!res) {
      const p = this._randPitch(0.1);
      this._tone(0.055, 920 * p, 520 * p, 0.09, 'triangle', 0, 2600, 0.1, 0.004);
      this._noiseBurst(0.04, 2900 * p, 1400 * p, 0.06, 'bandpass', 1.8, 0, 0.08, 0.003);
    }
  }

  // Thì 2 ngay khi trúng địch: nổ sub-bass + thép rít, nhịp 3 kiếm trúng giáp Boss lót thêm sfx-parry.mp3 (1.15, gain 0.35)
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

    // Lót nhẹ tiếng thép cắt giáp khi kiếm người chơi đánh trúng Boss ở nhịp 3
    if (meta.kind === 'combo' && meta.comboIndex === 2 && meta.isBoss !== false) {
      this._playSfxBuffer('parry', {
        playbackRate: 1.15,
        gain: 0.35,
        duration: 0.45,
        fadeOut: 0.14,
        reverbSend: 0.18,
        cooldownKey: 'sfx_parry_armor3',
        cooldownMs: 55,
      });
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
    if (
      this._playSfxBuffer('slash', {
        playbackRate: 1.35,
        gain: 0.4,
        duration: 0.22,
        fadeOut: 0.05,
        reverbSend: 0.12,
        cooldownKey: 'sfx_slash_dash',
        cooldownMs: 45,
      })
    ) {
      return;
    }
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
    const sfxRes = this._playSfxBuffer('slash', {
      playbackRate: 1.18,
      gain: 0.75,
      reverbSend: 0.26,
      cooldownKey: 'sfx_slash_dodge',
      cooldownMs: 65,
    });
    // Chuông pha lê vang ngân trong trẻo
    this._tone(0.55, 880, 884, 0.2, 'triangle', 0, 3400, 0.48, 0.006);
    this._tone(0.68, 1318.5, 1322, 0.16, 'sine', 0.028, 0, 0.54, 0.006);
    this._tone(0.78, 1760, 1764, 0.13, 'sine', 0.056, 0, 0.58, 0.006);
    if (!sfxRes) {
      this._noiseBurst(0.2, 3600, 1900, 0.13, 'highpass', 1.4, 0, 0.34);
    }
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
    if (
      this._playSfxBuffer('slash', {
        playbackRate: 0.76,
        gain: 0.7,
        reverbSend: 0.24,
        cooldownKey: 'sfx_slash_enemy',
        cooldownMs: 55,
      })
    ) {
      return;
    }
    const p = this._randPitch(0.09);
    this._noiseBurst(0.38, 920 * p, 140 * p, 0.4, 'lowpass', 1.2, 0, 0.34);
    this._tone(0.34, 124 * p, 38, 0.3, 'sawtooth', 0, 560, 0.28);
  }

  playBossCharge() {
    if (!this._canPlay('bossCharge', 75)) return;
    if (
      this._playSfxBuffer('slash', {
        playbackRate: 0.76,
        gain: 0.7,
        reverbSend: 0.24,
        cooldownKey: 'sfx_slash_enemy',
        cooldownMs: 55,
      })
    ) {
      return;
    }
    const p = this._randPitch(0.09);
    this._noiseBurst(0.46, 720 * p, 180 * p, 0.36, 'bandpass', 1.0, 0, 0.32);
    this._tone(0.42, 96 * p, 44, 0.3, 'sawtooth', 0, 500, 0.28);
  }

  playBossSlam() {
    if (!this._canPlay('bossSlam', 75)) return;
    this.duckBgm();
    if (
      this._playSfxBuffer('explosion', {
        playbackRate: 0.82,
        gain: 0.85,
        duration: 2.2,
        fadeOut: 0.65,
        reverbSend: 0.28,
        cooldownKey: 'sfx_exp_boss',
        cooldownMs: 65,
      })
    ) {
      return;
    }
    const p = this._randPitch(0.08);
    this._tone(0.56, 112 * p, 26, 0.44, 'sine', 0, 0, 0.42, 0.006);
    this._tone(0.42, 140 * p, 36, 0.26, 'sawtooth', 0, 440, 0.34, 0.008);
    this._noiseBurst(0.5, 580 * p, 85, 0.4, 'lowpass', 0.85, 0, 0.36, 0.008);
  }

  playPhase2Roar(stageIndex = 0) {
    if (!this._canPlay('phase2Roar', 80)) return;
    this.playBossSpawnRoar(stageIndex);
  }

  // Boss gầm xuất hiện ở lượt 5: sfx-roar.wav (1.0, gain 0.95; Boss mốc Màn 5/10/15/20/25 hạ dần 0.94 -> 0.82) + fallback tổng hợp
  playBossSpawnRoar(stageIndex = 0) {
    if (!this._canPlay('bossSpawnRoar', 80)) return;
    const stageNum = (stageIndex || 0) + 1;
    const milestoneRates = {
      5: 0.94,
      10: 0.91,
      15: 0.88,
      20: 0.85,
      25: 0.82,
    };
    const rate = milestoneRates[stageNum] ?? 1.0;
    if (
      this._playSfxBuffer('roar', {
        playbackRate: rate,
        gain: 0.95,
        duration: 2.6,
        fadeOut: 0.65,
        reverbSend: 0.35,
        cooldownKey: 'sfx_roar_spawn',
        cooldownMs: 70,
      })
    ) {
      return;
    }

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

  // Boss gầm khi gục: sfx-roar.wav (rate 0.72, gain 0.9) tắt dần theo hiệu ứng tan biến + fallback tổng hợp
  playBossDefeatRoar() {
    if (!this._canPlay('bossDefeatRoar', 80)) return;
    this.duckBgm();
    if (
      this._playSfxBuffer('roar', {
        playbackRate: 0.72,
        gain: 0.9,
        duration: 2.8,
        fadeOut: 1.15,
        reverbSend: 0.4,
        cooldownKey: 'sfx_roar_defeat',
        cooldownMs: 70,
      })
    ) {
      return;
    }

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
    if (
      this._playSfxBuffer('parry', {
        playbackRate: 1.0,
        gain: 1.0,
        reverbSend: 0.32,
        cooldownKey: 'sfx_parry_main',
        cooldownMs: 55,
      })
    ) {
      return;
    }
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
    this.duckBgm();
    const p = this._randPitch(0.08);
    const sfxRes = this._playSfxBuffer('explosion', {
      playbackRate: 0.74,
      gain: 0.9,
      duration: 2.3,
      fadeOut: 0.7,
      reverbSend: 0.3,
      cooldownKey: 'sfx_exp_pillar',
      cooldownMs: 65,
    });
    // Hòa cùng tiếng mảnh đá vỡ rơi rào rạt
    this._noiseBurst(0.14, 2700 * p, 780 * p, 0.24, 'bandpass', 2.0, 0.02, 0.26);
    this._noiseBurst(0.12, 3200 * p, 920 * p, 0.2, 'bandpass', 2.3, 0.085, 0.26);
    this._noiseBurst(0.14, 2400 * p, 620 * p, 0.16, 'bandpass', 1.9, 0.155, 0.26);
    if (!sfxRes) {
      this._tone(0.48, 108 * p, 26, 0.44, 'sawtooth', 0, 440, 0.38);
      this._tone(0.54, 72 * p, 22, 0.42, 'sine', 0, 0, 0.36);
      this._noiseBurst(0.6, 780 * p, 95, 0.44, 'lowpass', 0.9, 0, 0.34);
    }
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
    if (key === 'x' || fruitId === 'flame' || fruitId === 'lightning') {
      this.duckBgm();
    }
    const p = this._randPitch(0.1);
    if (fruitId === 'rubber') {
      const sfxRes = this._playSfxBuffer('explosion', {
        playbackRate: 1.22,
        gain: 0.65,
        duration: 1.25,
        fadeOut: 0.4,
        reverbSend: 0.2,
        cooldownKey: 'sfx_exp_fruit',
        cooldownMs: 50,
      });
      if (sfxRes) {
        this._tone(0.12, 165 * p, 440 * p, 0.16, 'triangle', 0, 1500, 0.16, 0.005);
        return;
      }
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
      const sfxRes = this._playSfxBuffer('explosion', {
        playbackRate: 1.28,
        gain: 0.85,
        duration: 1.45,
        fadeOut: 0.45,
        reverbSend: 0.24,
        cooldownKey: 'sfx_exp_fruit',
        cooldownMs: 50,
      });
      if (sfxRes) {
        this._noiseBurst(0.09, 4600 * p, 1400 * p, 0.22, 'highpass', 1.6, 0, 0.24, 0.004);
        return;
      }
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
      const sfxRes = this._playSfxBuffer('explosion', {
        playbackRate: 0.94,
        gain: 0.95,
        duration: 1.85,
        fadeOut: 0.55,
        reverbSend: 0.26,
        cooldownKey: 'sfx_exp_fruit',
        cooldownMs: 50,
      });
      if (sfxRes) return;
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
      const sfxRes = this._playSfxBuffer('explosion', {
        playbackRate: 1.16,
        gain: 0.75,
        duration: 1.4,
        fadeOut: 0.45,
        reverbSend: 0.26,
        cooldownKey: 'sfx_exp_fruit',
        cooldownMs: 50,
      });
      if (sfxRes) {
        this._tone(0.22, 1480 * p, 1975 * p, 0.13, 'sine', 0, 0, 0.36, 0.005);
        return;
      }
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
        const sfxRes = this._playSfxBuffer('roar', {
          playbackRate: 1.12,
          gain: 0.85,
          duration: 1.35,
          fadeOut: 0.45,
          reverbSend: 0.3,
          cooldownKey: 'sfx_roar_dragon_z',
          cooldownMs: 60,
        });
        // Hòa cùng âm năng lượng luồng lửa rồng
        this._noiseBurst(0.54, 420 * p, 160 * p, sfxRes ? 0.22 : 0.34, 'bandpass', 1.8, 0.02, 0.38, 0.04, 22);
        if (!sfxRes) {
          this._tone(0.55, 118 * p, 42, 0.36, 'sawtooth', 0, 580, 0.46, 0.04);
          this._tone(0.52, 84 * p, 34, 0.3, 'sawtooth', 0.03, 440, 0.44, 0.04);
        }
      } else {
        // Khi gọi X Rồng: tiếng lao gió thiên thạch từ trên cao (nổ chính khi chạm đất qua playDragonMeteorImpact)
        this._noiseBurst(0.24, 3400 * p, 520 * p, 0.24, 'bandpass', 2.6, 0, 0.34, 0.02);
        this._tone(0.22, 980 * p, 180 * p, 0.18, 'triangle', 0, 2400, 0.3, 0.02);
      }
    }
  }

  playDragonMeteorImpact() {
    if (!this._canPlay('dragonMeteorImpact', 60)) return;
    this.duckBgm();
    if (
      this._playSfxBuffer('explosion', {
        playbackRate: 0.78,
        gain: 1.0,
        duration: 2.5,
        fadeOut: 0.75,
        reverbSend: 0.34,
        cooldownKey: 'sfx_exp_dragon_x',
        cooldownMs: 60,
      })
    ) {
      return;
    }
    const p = this._randPitch(0.08);
    this._tone(0.54, 124 * p, 26, 0.42, 'sawtooth', 0, 540, 0.5, 0.01);
    this._tone(0.58, 84 * p, 24, 0.4, 'sine', 0.01, 0, 0.48, 0.01);
    this._noiseBurst(0.52, 680 * p, 82, 0.4, 'lowpass', 0.9, 0.01, 0.44, 0.01);
  }

  playBossSpikes() {
    if (!this._canPlay('bossSpikes', 55)) return;
    const p = this._randPitch(0.08);
    this._tone(0.18, 130 * p, 44, 0.3, 'sawtooth', 0, 460, 0.3);
    this._noiseBurst(0.16, 1450 * p, 260, 0.26, 'bandpass', 1.8, 0, 0.26, 0.004);
  }

  playBossMeteorDrop() {
    if (!this._canPlay('bossMeteor', 65)) return;
    if (
      this._playSfxBuffer('explosion', {
        playbackRate: 0.82,
        gain: 0.85,
        duration: 1.85,
        fadeOut: 0.55,
        reverbSend: 0.26,
        cooldownKey: 'sfx_exp_meteor',
        cooldownMs: 60,
      })
    ) {
      return;
    }
    const p = this._randPitch(0.08);
    this._noiseBurst(0.24, 2600 * p, 420 * p, 0.2, 'bandpass', 2.2, 0, 0.28, 0.01);
    this._tone(0.36, 118 * p, 28, 0.38, 'sawtooth', 0.12, 520, 0.42, 0.008);
    this._tone(0.38, 82 * p, 24, 0.36, 'sine', 0.13, 0, 0.4, 0.008);
  }

  playBossHalfArena() {
    if (!this._canPlay('bossHalfArena', 120)) return;
    this.duckBgm();
    if (
      this._playSfxBuffer('explosion', {
        playbackRate: 0.82,
        gain: 0.85,
        duration: 2.2,
        fadeOut: 0.65,
        reverbSend: 0.3,
        cooldownKey: 'sfx_exp_half',
        cooldownMs: 65,
      })
    ) {
      return;
    }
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

    // Đạn bay, chấn động trễ, vùng băng & hàng chờ bung hiệu ứng đúng lúc nhả hitstop
    this.projectiles = [];
    this.delayedImpacts = [];
    this.frostZones = [];
    this.deferredImpacts = [];
    this.dashEchoes = [];
    this.bloodMarks = new WeakMap();
    this._lastTargets = [];
    this._lifestealCooldown = 0;
    this.isLowQuality = false;
    this.hitSparkCounts = { combo12: 7, combo3: 11, needles: 5 };
  }

  setGraphicsQuality(preset) {
    this.isLowQuality = !preset.useStandardMaterial;
    this.hitSparkCounts.combo12 = preset.hitSparkCombo12 || (preset.useStandardMaterial ? 7 : 4);
    this.hitSparkCounts.combo3 = preset.hitSparkCombo3 || (preset.useStandardMaterial ? 11 : 6);
    this.hitSparkCounts.needles = preset.tangentNeedles || (preset.useStandardMaterial ? 5 : 3);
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
    this.deferredImpacts.length = 0;
    this.dashEchoes.length = 0;
    this.bloodMarks = new WeakMap();
    this._lastTargets = [];
    this._lifestealCooldown = 0;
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

  flushDeferredImpacts() {
    if (this.deferredImpacts.length === 0) return;
    for (let i = 0; i < this.deferredImpacts.length; i++) {
      const imp = this.deferredImpacts[i];
      if (imp.sparkCount > 0) {
        this.particles.spawnHitQuadSparks?.(
          imp.x,
          imp.y,
          imp.z,
          imp.awayX,
          imp.awayZ,
          imp.sparkCount,
          imp.borderColor || 0x064e3b,
          imp.coreColor || 0xfff8d6,
        );
      }
      if (imp.needleCount > 0) {
        this.particles.spawnTangentNeedles?.(
          imp.x,
          imp.y,
          imp.z,
          imp.tangX,
          imp.tangZ,
          imp.needleCount,
          imp.borderColor || 0x0c4a6e,
          0xffffff,
        );
      }
      if (imp.extraFlareColor) {
        this.vfx?.spawnFlare(imp.x, imp.y, imp.z, imp.extraFlareColor, 0.55, 2.8, 0.2, Math.random() * Math.PI);
      }
      if (imp.dmg > 0) {
        this.cb.onDamageNumber?.(imp.x, imp.numY, imp.z, imp.dmg, imp.dmgKind || 'normal');
      }
    }
    this.deferredImpacts.length = 0;
  }

  _queueImpactRelease(item) {
    this.deferredImpacts.push(item);
    if (this.hitstopTimer <= 0) {
      this.flushDeferredImpacts();
    }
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
      if (this.hitstopTimer === 0) {
        this.flushDeferredImpacts();
      } else {
        return 0; // Đóng băng simDt trong khoảnh khắc hitstop
      }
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

  _normalizeTargets(bossOrTargets) {
    if (!bossOrTargets) return [];
    const list = Array.isArray(bossOrTargets) ? bossOrTargets : [bossOrTargets];
    return list.filter((e) => e && e.state !== 'DEAD' && e.state !== 'KNEELING' && !e.dissolving);
  }

  tryTriggerPerfectDodge(player, bossOrTargets) {
    const targets = this._normalizeTargets(bossOrTargets);
    for (let i = 0; i < targets.length; i++) {
      const boss = targets[i];
      if (boss.isStunned?.()) continue;
      if (boss.isPlayerInDangerWindow?.(player.x, player.z, PLAYER.hitRadius)) {
        player.triggerPerfectDodge();
        this.perfectDodges++;
        this.triggerSlowMo(PLAYER.perfectDodge.slowMoDuration);
        this.addShake(0.32);
        this.sound.playPerfectDodge();
        this.particles.spawnSparks(player.x, 1.15, player.z, 20, 0xffe066);
        this.cb.onPerfectDodge?.();
        return true;
      }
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

  spawnMoonWave(x, z, dx, dz, damage) {
    this.spawnFruitProjectile({
      visualKind: 'sword_wave',
      fruitId: 'moon_wave',
      skillKey: 'wave',
      x,
      y: 1.18,
      z,
      dx,
      dz,
      speed: 20,
      maxRange: 9.5,
      hitRadius: 1.75,
      aoeRadius: 2.35,
      damage,
      hitstop: 0.032,
      shake: 0.30,
      sparkColor: 0xe11d48,
      _isBlessingProc: true,
    });
  }

  scheduleDashEcho(x, z, damage) {
    this.dashEchoes.push({
      x,
      z,
      delay: 0.6,
      radius: 4.1,
      damage,
    });
    this.vfx?.spawnRing(x, 0.14, z, 0xff2a44, 0.45, 2.2, 0.58, 0, 0, 0);
    this.vfx?.spawnFlare(x, 1.15, z, 0xe8f0ff, 0.55, 2.0, 0.52, 0.12);
  }

  _tryLifesteal(player, isCrit, enemy) {
    const pct = player?.blessingEffects?.lifestealPct || 0;
    if (pct <= 0 || this._lifestealCooldown > 0) return;
    if (!isCrit && enemy.hp > 0) return;
    const gain = Math.max(1, Math.round(player.maxHp * pct));
    player.hp = Math.min(player.maxHp, player.hp + gain);
    this._lifestealCooldown = 0.16;
    this.particles?.spawnSparks?.(player.x, 1.4, player.z, this.isLowQuality ? 2 : 4, 0x4ade80);
  }

  _spawnChainLightningArc(x1, y1, z1, x2, y2, z2) {
    const segs = this.isLowQuality ? 3 : 6;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const jx = (Math.random() - 0.5) * 0.45;
      const jy = (Math.random() - 0.5) * 0.35;
      const jz = (Math.random() - 0.5) * 0.45;
      this.particles?.spawnSparks?.(
        x1 + (x2 - x1) * t + jx,
        y1 + (y2 - y1) * t + jy,
        z1 + (z2 - z1) * t + jz,
        1,
        i % 2 === 0 ? 0xfef08a : 0x38bdf8,
      );
    }
    this.vfx?.spawnFlare(x2, y2, z2, 0x7dd3fc, 0.5, 2.2, 0.22, 0.12);
  }

  _processBlessingProcs(player, enemy, dmg, isCrit, targets, pillars) {
    const fx = player?.blessingEffects;
    if (!fx) return;

    this._tryLifesteal(player, isCrit, enemy);

    // Huyết Ấn: tích 5 ấn nổ AoE
    if (fx.hasBloodMark && enemy.hp > 0) {
      const nextCount = (this.bloodMarks.get(enemy) || 0) + 1;
      if (nextCount >= 5) {
        this.bloodMarks.set(enemy, 0);
        const burstRadius = 4.6;
        const burstDmg = Math.max(20, Math.round(dmg * 2.15));
        this.vfx?.spawnDemonExplosion(enemy.x, 0.12, enemy.z, this.isLowQuality ? 1.15 : 1.48);
        this.sound?.playDemonExplosion?.(0.92, 0.92);
        this.addShake(0.58);
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i];
          if (!t || t.state === 'DEAD' || t.dissolving) continue;
          const r = t.hitRadius || BOSS.hitRadius;
          if (Math.hypot(t.x - enemy.x, t.z - enemy.z) <= burstRadius + r) {
            this._applyHitToEnemy(player, t, {
              kind: 'skill',
              damage: burstDmg,
              heavy: true,
              hitX: t.x,
              hitZ: t.z,
              sparkColor: 0xdc2626,
              hitstop: 0.04,
              shake: 0.35,
              _isBlessingProc: true,
            }, pillars);
          }
        }
      } else {
        this.bloodMarks.set(enemy, nextCount);
        this.vfx?.spawnRing(enemy.x, 0.14, enemy.z, 0xdc2626, 0.45, 1.2 + nextCount * 0.25, 0.26, 0, 0, 0);
      }
    }

    // Lôi Liên: khi chí mạng nối sét tới tối đa 2 mục tiêu gần nhất
    if (fx.hasChainLightning && isCrit && targets && targets.length > 1) {
      const candidates = [];
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        if (!t || t === enemy || t.state === 'DEAD' || t.dissolving) continue;
        const dist = Math.hypot(t.x - enemy.x, t.z - enemy.z);
        if (dist <= 11.5) candidates.push({ t, dist });
      }
      candidates.sort((a, b) => a.dist - b.dist);
      const count = Math.min(2, candidates.length);
      const chainDmg = Math.max(12, Math.round(dmg * 0.58));
      for (let i = 0; i < count; i++) {
        const target = candidates[i].t;
        const y1 = enemy.isBoss === false ? 1.3 : 2.1;
        const y2 = target.isBoss === false ? 1.3 : 2.1;
        this._spawnChainLightningArc(enemy.x, y1, enemy.z, target.x, y2, target.z);
        this._applyHitToEnemy(player, target, {
          kind: 'skill',
          damage: chainDmg,
          heavy: false,
          hitX: target.x,
          hitZ: target.z,
          sparkColor: 0x38bdf8,
          hitstop: 0.015,
          shake: 0.14,
          _isBlessingProc: true,
        }, pillars);
      }
    }
  }

  _applyHitToEnemy(player, boss, info, pillars) {
    const isProc = Boolean(info._isBlessingProc);
    const fx = player?.blessingEffects || {};
    const empowerMul = isProc ? 1.0 : player.consumeEmpower();
    const stunMul = boss.isStunned?.() ? BOSS.stunDamageMultiplier : 1.0;
    const bossMul = boss.isBoss !== false ? (fx.bossDmgMul || 1.0) : 1.0;
    const critChance = isProc ? 0 : ((info.critChance || 0) + (fx.critChance || 0));
    const rolledCrit = critChance > 0 && Math.random() < critChance;
    const critMul = rolledCrit ? (Math.max(1.5, info.critMultiplier || 1.5) + (fx.critDmgBonus || 0)) : 1.0;
    const totalMul = empowerMul * stunMul * bossMul * critMul;
    const isCrit = totalMul > 1.05 || rolledCrit;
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
      const tickDmg = computeFruitBurnTickDamage(info.fruitId, info.skillKey, player.stageId || 1);
      boss.applyBurn?.(info.burnTicks, tickDmg, info.burnDuration || 3.0);
    }
    if (info.knockback > 0) {
      const kx = info.knockDirX !== undefined ? info.knockDirX : boss.x - player.x;
      const kz = info.knockDirZ !== undefined ? info.knockDirZ : boss.z - player.z;
      boss.applyKnockback?.(kx, kz, info.knockback, pillars);
    }

    const hitstopDur = info.hitstop || JUICE.hitstopTiers.fruitSkill;
    if (!isProc) {
      this.triggerHitstop(hitstopDur);
      boss.triggerMicroShake?.(hitstopDur, JUICE.targetShakeAmp);
      this.addShake((info.shake || 0.3) + (isCrit ? 0.22 : 0));
      this.sound.playHitBoss(isHeavy, isCrit, {
        kind: info.kind || 'fruit',
        fruitId: info.fruitId,
        skillKey: info.skillKey,
        isFinisher: isCrit || info.skillKey === 'x',
      });
    }

    const hx = info.hitX !== undefined ? info.hitX : THREE.MathUtils.lerp(player.x, boss.x, 0.72);
    const hz = info.hitZ !== undefined ? info.hitZ : THREE.MathUtils.lerp(player.z, boss.z, 0.72);
    const hitY = boss.isBoss === false ? 1.35 : 1.9;
    const numY = boss.isBoss === false ? 2.2 : 3.2;
    const awayX = hx - boss.x || -(boss.x - player.x);
    const awayZ = hz - boss.z || -(boss.z - player.z);
    const sparkBorder = info.sparkColor || (isCrit ? 0xb45309 : 0x0369a1);

    this._queueImpactRelease({
      x: hx,
      y: hitY,
      z: hz,
      awayX: -awayX,
      awayZ: -awayZ,
      tangX: -awayZ,
      tangZ: awayX,
      sparkCount: isProc ? Math.max(2, Math.floor(this.hitSparkCounts.combo12 * 0.6)) : this.hitSparkCounts.combo3,
      needleCount: isProc ? 0 : this.hitSparkCounts.needles,
      borderColor: sparkBorder,
      coreColor: isCrit ? 0xfef08a : 0xfff8dc,
      dmg,
      numY,
      dmgKind: isCrit ? 'crit' : isHeavy ? 'heavy' : 'normal',
    });

    if (!isProc) {
      this._processBlessingProcs(player, boss, dmg, isCrit, this._lastTargets || [], pillars);
    }
  }

  updateFruitEffects(simDt, player, bossOrTargets, pillars = null) {
    if (this._lifestealCooldown > 0) this._lifestealCooldown = Math.max(0, this._lifestealCooldown - simDt);
    const targets = this._normalizeTargets(bossOrTargets);
    this._lastTargets = targets;
    if (player.state === 'dead') return;

    // 0. Tàn Ảnh Lướt (Thẻ Kỹ Năng Huyền Thoại): phát nổ sau 0.6s
    for (let i = this.dashEchoes.length - 1; i >= 0; i--) {
      const ec = this.dashEchoes[i];
      ec.delay -= simDt;
      if (ec.delay > 0) continue;
      this.dashEchoes.splice(i, 1);
      this.vfx?.spawnDemonExplosion(ec.x, 0.1, ec.z, this.isLowQuality ? 0.95 : 1.25);
      this.sound?.playDemonExplosion?.(1.06, 0.78);
      this.addShake(0.42);
      for (let tIdx = 0; tIdx < targets.length; tIdx++) {
        const enemy = targets[tIdx];
        const enemyRadius = enemy.hitRadius || BOSS.hitRadius;
        if (Math.hypot(enemy.x - ec.x, enemy.z - ec.z) <= ec.radius + enemyRadius) {
          this._applyHitToEnemy(player, enemy, {
            kind: 'skill',
            damage: ec.damage,
            heavy: true,
            hitX: ec.x,
            hitZ: ec.z,
            sparkColor: 0xff2a44,
            _isBlessingProc: true,
          }, pillars);
        }
      }
    }

    if (targets.length === 0) return;

    // 1. Vùng băng trên mặt đất làm chậm liên tục khi địch đứng bên trong
    for (let i = this.frostZones.length - 1; i >= 0; i--) {
      const fz = this.frostZones[i];
      fz.life -= simDt;
      for (let tIdx = 0; tIdx < targets.length; tIdx++) {
        const enemy = targets[tIdx];
        const enemyRadius = enemy.hitRadius || BOSS.hitRadius;
        if (Math.hypot(enemy.x - fz.x, enemy.z - fz.z) <= fz.radius + enemyRadius * 0.5) {
          enemy.applySlow?.(fz.slowFactor, 0.6);
        }
      }
      if (fz.life <= 0) this.frostZones.splice(i, 1);
    }

    // 2. Thiên thạch hoặc đòn nổ trễ (Rồng X: cột 9m + 2 vòng xung kích nghiêng)
    for (let i = this.delayedImpacts.length - 1; i >= 0; i--) {
      const imp = this.delayedImpacts[i];
      imp.delay -= simDt;
      if (imp.delay > 0) continue;
      this.delayedImpacts.splice(i, 1);

      if (imp.fruitId === 'dragon' && imp.skillKey === 'x') {
        this.vfx?.spawnDragonMeteorImpact(imp.x, imp.z, imp.radius);
        this.sound.playDragonMeteorImpact?.();
        this.cb.onBloomPulse?.(0.35, 0.16);
      } else {
        this.vfx?.spawnRing(imp.x, 0.08, imp.z, imp.colorHex || 0xf59e0b, 0.6, imp.radius * 1.15, 0.42, 0, 0, 0);
        this.vfx?.spawnFlare(imp.x, 1.5, imp.z, 0xfef08a, 1.2, 5.8, 0.34, 0.3);
        this.sound.playBossSlam();
      }
      this.particles.spawnDust(imp.x, imp.z, 18);
      this.addShake(imp.shake || 0.85);

      for (let tIdx = 0; tIdx < targets.length; tIdx++) {
        const enemy = targets[tIdx];
        const enemyRadius = enemy.hitRadius || BOSS.hitRadius;
        const d = Math.hypot(enemy.x - imp.x, enemy.z - imp.z);
        if (d <= imp.radius + enemyRadius) {
          this._applyHitToEnemy(player, enemy, {
            ...imp,
            heavy: true,
            hitX: enemy.x,
            hitZ: enemy.z,
            sparkColor: imp.colorHex,
          }, pillars);
        }
      }
    }

    // 3. Đạn bay (Hỏa Cầu Z + cột lửa 4.5m khi nổ, Tam Tiễn Băng 2.6m, Sóng kiếm Shusui dựng dọc)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      const step = pr.speed * simDt;
      pr.x += pr.dx * step;
      pr.z += pr.dz * step;
      pr.traveled += step;
      if (pr.visual) {
        pr.visual.root.position.set(pr.x, pr.y, pr.z);
      }

      let hitEnemyObj = null;
      for (let tIdx = 0; tIdx < targets.length; tIdx++) {
        const enemy = targets[tIdx];
        const enemyRadius = enemy.hitRadius || BOSS.hitRadius;
        if (Math.hypot(enemy.x - pr.x, enemy.z - pr.z) <= enemyRadius + (pr.hitRadius || 0.8)) {
          hitEnemyObj = enemy;
          break;
        }
      }
      let hitObstacle = false;
      if (!hitEnemyObj && pillars) {
        for (const p of pillars) {
          if (p && p.intact && Math.hypot(pr.x - p.x, pr.z - p.z) <= p.colRadius + 0.35) {
            hitObstacle = true;
            break;
          }
        }
      }
      const outOfBounds = pr.traveled >= pr.maxRange || Math.hypot(pr.x, pr.z) >= ARENA.radius + 12;

      if (hitEnemyObj || hitObstacle || outOfBounds) {
        if (pr.aoeRadius > 0) {
          // Hỏa cầu nổ AOE + cột lửa cao 4.5m
          this.vfx?.spawnFlamePillar(pr.x, pr.z, 4.5, 1.55);
          this.vfx?.spawnRing(pr.x, 0.1, pr.z, 0xb91c1c, 0.45, pr.aoeRadius * 1.1, 0.32, 0, 0, 0);
          this.vfx?.spawnFlare(pr.x, 1.4, pr.z, 0xfde047, 0.9, 4.6, 0.25, 0.2);
          for (let tIdx = 0; tIdx < targets.length; tIdx++) {
            const enemy = targets[tIdx];
            const enemyRadius = enemy.hitRadius || BOSS.hitRadius;
            if (Math.hypot(enemy.x - pr.x, enemy.z - pr.z) <= pr.aoeRadius + enemyRadius) {
              this._applyHitToEnemy(player, enemy, {
                ...pr,
                heavy: true,
                hitX: pr.x,
                hitZ: pr.z,
                sparkColor: 0xb91c1c,
              }, pillars);
            }
          }
        } else if (hitEnemyObj) {
          const flareCol = pr.sparkColor || 0x0369a1;
          this.vfx?.spawnFlare(pr.x, 1.2, pr.z, flareCol, 0.6, 3.0, 0.2, 0);
          if (pr.visualKind === 'sword_wave') {
            this.vfx?.spawnRing(pr.x, 0.1, pr.z, 0x6b21a8, 0.4, 3.4, 0.26, 0, 0, 0);
          }
          this._applyHitToEnemy(player, hitEnemyObj, {
            ...pr,
            heavy: pr.visualKind === 'sword_wave',
            hitX: pr.x,
            hitZ: pr.z,
          }, pillars);
        } else {
          this.particles.spawnHitQuadSparks?.(pr.x, 1.0, pr.z, -pr.dx, -pr.dz, 4, pr.sparkColor || 0x0369a1, 0xe0f2fe);
        }
        if (pr.visual) this.vfx?.releaseProjectileVisual(pr.visual);
        this.projectiles.splice(i, 1);
      }
    }
  }

  triggerEnmaBurst(opts, player, bossOrTargets, pillars = null) {
    const targets = this._normalizeTargets(bossOrTargets);
    for (let i = 0; i < targets.length; i++) {
      const boss = targets[i];
      const enemyRadius = boss.hitRadius || BOSS.hitRadius;
      const d = Math.hypot(boss.x - opts.cx, boss.z - opts.cz);
      if (d <= opts.radius + enemyRadius) {
        this._applyHitToEnemy(player, boss, {
          kind: 'skill',
          damage: opts.damage,
          hitstop: opts.hitstop || JUICE.hitstopTiers.combo3,
          shake: opts.shake || 0.48,
          hitX: boss.x,
          hitZ: boss.z,
          sparkColor: 0x7e22ce,
        }, pillars);
      }
    }
  }

  triggerDemonMoonZDetonation(opts, player, bossOrTargets, pillars = null) {
    const targets = this._normalizeTargets(bossOrTargets);
    this.vfx?.spawnDemonExplosion(opts.cx, 0.08, opts.cz, 1.38);
    this.particles.spawnDust(opts.cx, opts.cz, 16);
    this.particles.spawnHitQuadSparks?.(
      opts.cx,
      1.25,
      opts.cz,
      opts.dirX || 0,
      opts.dirZ || 1,
      this.hitSparkCounts.combo3,
      DEMON_MOON.palette.crimson,
      DEMON_MOON.palette.silver,
    );
    this.sound.playDemonExplosion(0.92, 0.96);
    this.triggerHitstop(opts.hitstop || DEMON_MOON.z.hitstop);
    this.addShake(opts.shake || DEMON_MOON.z.shake);
    this.cb.onBloomPulse?.(0.35, 0.16);

    for (let i = 0; i < targets.length; i++) {
      const boss = targets[i];
      const enemyRadius = boss.hitRadius || BOSS.hitRadius;
      const d = Math.hypot(boss.x - opts.cx, boss.z - opts.cz);
      if (d <= opts.radius + enemyRadius) {
        const kx = boss.x - player.x;
        const kz = boss.z - player.z;
        this._applyHitToEnemy(player, boss, {
          kind: 'brawler',
          damage: opts.damage,
          heavy: true,
          knockback: opts.knockback || DEMON_MOON.z.knockback,
          knockDirX: Math.hypot(kx, kz) > 0.08 ? kx : opts.dirX,
          knockDirZ: Math.hypot(kx, kz) > 0.08 ? kz : opts.dirZ,
          hitstop: opts.hitstop || DEMON_MOON.z.hitstop,
          shake: 0.25,
          hitX: boss.x,
          hitZ: boss.z,
          sparkColor: DEMON_MOON.palette.crimson,
        }, pillars);
        this.particles.spawnDust(boss.x, boss.z, 8);
      }
    }
  }

  triggerDemonMoonXHit(opts, player, bossOrTargets, pillars = null) {
    const targets = this._normalizeTargets(bossOrTargets);
    this.vfx?.spawnDemonSlashFlash(opts.cx, 1.35, opts.cz, opts.yaw || 0, Boolean(opts.isFinisher));
    this.sound.playDemonPunch(opts.soundRate || 1.0, opts.isFinisher ? 0.98 : 0.86);

    if (opts.isFinisher) {
      this.vfx?.spawnDemonExplosion(opts.cx, 0.12, opts.cz, 1.28);
      this.sound.playDemonExplosion(1.06, 0.82);
      this.particles.spawnDust(opts.cx, opts.cz, 14);
      this.triggerHitstop(opts.hitstop || DEMON_MOON.x.hitstopFinisher);
      this.addShake(opts.shake || DEMON_MOON.x.shake);
      this.cb.onBloomPulse?.(0.36, 0.16);
    } else {
      this.addShake(0.22);
    }

    for (let i = 0; i < targets.length; i++) {
      const boss = targets[i];
      const enemyRadius = boss.hitRadius || BOSS.hitRadius;
      const d = Math.hypot(boss.x - opts.cx, boss.z - opts.cz);
      if (d <= opts.radius + enemyRadius) {
        this._applyHitToEnemy(player, boss, {
          kind: 'brawler',
          damage: opts.damage,
          heavy: Boolean(opts.isFinisher),
          knockback: opts.isFinisher ? 3.8 : 0,
          hitstop: opts.isFinisher ? (opts.hitstop || DEMON_MOON.x.hitstopFinisher) : 0.024,
          shake: opts.isFinisher ? 0.28 : 0.1,
          hitX: boss.x,
          hitZ: boss.z,
          sparkColor: DEMON_MOON.palette.crimson,
        }, pillars);
      }
    }
  }

  resolveCombat(player, bossOrTargets, pillars = null) {
    const targets = this._normalizeTargets(bossOrTargets);
    if (player.state === 'dead' || targets.length === 0) return;

    // 1. Kiểm tra người chơi đánh trúng các kẻ địch đang sống (quái thường, bầy quái hoặc boss)
    const atk = player.getActiveAttackInfo();
    if (atk) {
      const hitTargets = [];
      for (let i = 0; i < targets.length; i++) {
        const boss = targets[i];
        const enemyRadius = boss.hitRadius || BOSS.hitRadius;
        let hit = false;
        if (atk.kind === 'combo' || atk.kind === 'brawler' || atk.kind === 'demon_brawler' || atk.kind === 'fruit_sector') {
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
        if (hit) hitTargets.push(boss);
      }

      if (hitTargets.length > 0) {
        player.hitRegistered = true;
        const empowerMul = player.consumeEmpower();
        const comboIdx =
          atk.kind === 'combo'
            ? atk.comboStep?.index
            : (atk.kind === 'brawler' || atk.kind === 'demon_brawler')
              ? atk.comboIndex
              : -1;
        const isHeavy =
          (atk.kind === 'combo' && atk.comboStep.index === 2) ||
          ((atk.kind === 'brawler' || atk.kind === 'demon_brawler') && atk.comboIndex === 2) ||
          atk.kind === 'skill' ||
          atk.kind.startsWith('fruit_');
        const hitstopDur =
          atk.kind === 'combo'
            ? (comboIdx === 2 ? JUICE.hitstopTiers.combo3 : JUICE.hitstopTiers.combo12)
            : atk.kind.startsWith('fruit_')
              ? JUICE.hitstopTiers.fruitSkill
              : (atk.hitstop || JUICE.hitstopTiers.combo12);

        this._lastTargets = targets;
        const fx = player?.blessingEffects || {};
        let anyCrit = false;
        for (let hIdx = 0; hIdx < hitTargets.length; hIdx++) {
          const boss = hitTargets[hIdx];
          const stunMul = boss.isStunned?.() ? BOSS.stunDamageMultiplier : 1.0;
          const bossMul = boss.isBoss !== false ? (fx.bossDmgMul || 1.0) : 1.0;
          const combinedCritChance = (atk.critChance || 0) + (fx.critChance || 0);
          const swordCrit = combinedCritChance > 0 && Math.random() < combinedCritChance;
          const critMul = swordCrit ? (Math.max(1.5, atk.critMultiplier || 1.5) + (fx.critDmgBonus || 0)) : 1.0;
          const totalMul = empowerMul * stunMul * bossMul * critMul;
          const isCrit = totalMul > 1.05 || swordCrit;
          if (isCrit) anyCrit = true;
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
            const tickDmg = computeFruitBurnTickDamage(atk.fruitId, atk.skillKey, player.stageId || 1);
            boss.applyBurn?.(atk.burnTicks, tickDmg, atk.burnDuration || 3.0);
          }
          if (atk.knockback > 0) {
            boss.applyKnockback?.(boss.x - player.x, boss.z - player.z, atk.knockback, pillars);
          }
          boss.triggerMicroShake?.(hitstopDur, JUICE.targetShakeAmp);
          this._processBlessingProcs(player, boss, dmg, isCrit, targets, pillars);

          const hx = THREE.MathUtils.lerp(player.x, boss.x, 0.72);
          const hz = THREE.MathUtils.lerp(player.z, boss.z, 0.72);
          const hitY = boss.isBoss === false ? 1.35 : 1.9;
          const numY = boss.isBoss === false ? 2.2 : 3.2;
          const dirAngle = atk.dirAngle !== undefined ? atk.dirAngle : player.yaw;
          const fwdX = Math.sin(dirAngle);
          const fwdZ = Math.cos(dirAngle);
          const tangX = atk.tangX !== undefined ? atk.tangX : Math.cos(dirAngle);
          const tangZ = atk.tangZ !== undefined ? atk.tangZ : -Math.sin(dirAngle);

          let sparkCount = comboIdx === 2 ? this.hitSparkCounts.combo3 : this.hitSparkCounts.combo12;
          const needleCount = this.hitSparkCounts.needles;
          let borderColor = atk.sparkBorderColor || 0x047857;
          const coreColor = isCrit ? 0xfef08a : atk.kind === 'demon_brawler' ? DEMON_MOON.palette.silver : 0xfff8dc;
          let extraFlareColor = null;

          if (atk.kind === 'demon_brawler') {
            borderColor = DEMON_MOON.palette.crimson;
            extraFlareColor = comboIdx === 2 ? DEMON_MOON.palette.silver : DEMON_MOON.palette.glowCrimson;
            if (hIdx === 0) {
              this.vfx?.spawnDemonSlashFlash(hx, hitY, hz, dirAngle, comboIdx === 2);
            }
          } else if (atk.kind === 'brawler') {
            borderColor = isCrit ? 0xb45309 : 0x0369a1;
            extraFlareColor = isCrit ? 0xffe484 : 0x7dd3fc;
          } else if (atk.kind === 'combo' && comboIdx === 2) {
            this.vfx?.spawnCombo3Impact(hx, hz, atk.vfxColor || 0xffaa1a, atk.combo3FlareColor || 0xffd066);
          } else if (atk.kind === 'skill') {
            const bx = boss.x + Math.sin(player.yaw) * 0.9;
            const bz = boss.z + Math.cos(player.yaw) * 0.9;
            this.vfx?.spawnDelayedCrossSlash(bx, hitY, bz, player.yaw, 0.08, player.empowered ? 0xfacc15 : 0x0284c7);
            sparkCount = this.hitSparkCounts.combo3;
            borderColor = 0x0369a1;
          } else if (atk.kind.startsWith('fruit_')) {
            const fruitCol = FRUIT_BY_ID[atk.fruitId]?.colorHex || 0x0369a1;
            sparkCount = this.hitSparkCounts.combo3;
            borderColor = fruitCol;
            extraFlareColor = isCrit ? 0xffe052 : fruitCol;
          }

          this._queueImpactRelease({
            x: hx,
            y: hitY,
            z: hz,
            awayX: -fwdX,
            awayZ: -fwdZ,
            tangX,
            tangZ,
            sparkCount,
            needleCount,
            borderColor,
            coreColor,
            extraFlareColor,
            dmg,
            numY,
            dmgKind: isCrit ? 'crit' : isHeavy ? 'heavy' : 'normal',
          });
        }

        this.triggerHitstop(hitstopDur);
        this.addShake(atk.shake + (anyCrit ? 0.22 : 0));

        const isFinisher =
          comboIdx === 2 ||
          atk.kind === 'skill' ||
          (typeof atk.kind === 'string' && atk.kind.startsWith('fruit_') && atk.skillKey === 'x');
        if (isHeavy) {
          this.cb.onBloomPulse?.(isFinisher ? 0.33 : 0.3, 0.12);
        }
        this.sound.playHitBoss(isHeavy, anyCrit, {
          kind: atk.kind === 'demon_brawler' ? 'brawler' : atk.kind,
          comboIndex: comboIdx,
          fruitId: atk.fruitId,
          isFinisher,
          isBoss: hitTargets[0].isBoss !== false,
        });
      }
    }

    // 2–5. Kiểm tra từng kẻ địch đánh trúng cột đá & người chơi
    for (let tIdx = 0; tIdx < targets.length; tIdx++) {
      const boss = targets[tIdx];
      const enemyRadius = boss.hitRadius || BOSS.hitRadius;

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
            boss.enterStun?.(BOSS.pillarStunDuration);
            this.cb.onPillarShatter?.(p, i);
            return;
          }
        }
      }

      // 3. Kiểm tra kẻ địch đánh trúng người chơi (kiểm tra Phản đòn trước!)
      if (boss.state === 'ATTACK' && !boss.attackHitApplied) {
        const spec = boss.getCurrentAttackSpec ? boss.getCurrentAttackSpec() : BOSS.attacks[boss.currentAttack];
        if (spec) {
          let inDanger = false;
          let damage = 0;

          if (typeof boss.checkActiveAttackHit === 'function') {
            const custom = boss.checkActiveAttackHit(player.x, player.z, PLAYER.hitRadius);
            if (custom) {
              inDanger = true;
              damage = custom.damage;
            }
          } else if (boss.currentAttack === 'sweep') {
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
              this._applyBossHitToPlayer(player, boss, damage, spec.shake || 0.32);
            }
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

      // 5. Kiểm tra chiêu hazard (Gai Đất, Thiên Thạch, Sóng Nửa Sân, Ảnh Kiếm, chiêu Boss Hầm Ngục)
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
    }
    const hitstopDur = JUICE.hitstopTiers.parry;
    this.triggerHitstop(hitstopDur);
    boss.triggerMicroShake?.(hitstopDur, JUICE.targetShakeAmp * 1.15);
    this.addShake(PLAYER.parry.shake);
    this.sound.playParrySuccess();
    const mx = THREE.MathUtils.lerp(player.x, boss.x, 0.28);
    const mz = THREE.MathUtils.lerp(player.z, boss.z, 0.28);
    this.vfx?.spawnParryFlare(mx, 1.35, mz);
    this._queueImpactRelease({
      x: mx,
      y: 1.35,
      z: mz,
      awayX: boss.x - player.x,
      awayZ: boss.z - player.z,
      tangX: -(boss.z - player.z),
      tangZ: boss.x - player.x,
      sparkCount: this.hitSparkCounts.combo3,
      needleCount: this.hitSparkCounts.needles,
      borderColor: 0xb45309,
      coreColor: 0xfef08a,
      dmg: counterDmg,
      numY: boss.isBoss === false ? 2.4 : 3.5,
      dmgKind: 'crit',
    });
    this.cb.onParrySuccess?.();
  }

  _applyBossHitToPlayer(player, boss, damage, shake) {
    const dx = player.x - boss.x;
    const dz = player.z - boss.z;
    const d = Math.hypot(dx, dz) || 1;
    player.takeDamage(damage, dx / d, dz / d);
    this.triggerHitstop(JUICE.hitstopTiers.combo12);
    this.addShake(shake);
    this.sound.playPlayerHit();
    this.particles.spawnSparks(player.x, 1.15, player.z, 16, 0xff4b3a);
    this.cb.onDamageNumber?.(player.x, 2.25, player.z, damage, 'player');
  }
}

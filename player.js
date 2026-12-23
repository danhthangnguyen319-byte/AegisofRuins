import * as THREE from 'three';
import { ARENA, BOSS, PLAYER, CAMERA, computePlayerStats } from './config.js';
import { cameraPullInFraction, createSlashRibbonTexture, resolveCircleObstacles } from './combat.js';

// Pre-allocated scratch helpers (zero GC in render loop)
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _pillarOut = { x: 0, z: 0, hitIndex: -1 };

function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(6, 4, 10, 0.85)');
  g.addColorStop(0.5, 'rgba(6, 4, 10, 0.42)');
  g.addColorStop(1, 'rgba(6, 4, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSlashArcGeometry(innerR, outerR, arcRad, segments = 24) {
  const geom = new THREE.RingGeometry(innerR, outerR, segments, 1, Math.PI / 2 - arcRad / 2, arcRad);
  geom.rotateX(-Math.PI / 2);
  geom.rotateY(Math.PI);
  return geom;
}

function createMatPair(stdOpts, lambertOpts) {
  return {
    std: new THREE.MeshStandardMaterial(stdOpts),
    low: new THREE.MeshLambertMaterial(lambertOpts),
    baseEmissive: new THREE.Color(stdOpts.emissive !== undefined ? stdOpts.emissive : 0x000000),
    baseEmissiveIntensity: stdOpts.emissiveIntensity !== undefined ? stdOpts.emissiveIntensity : 0,
    baseColor: new THREE.Color(stdOpts.color),
  };
}

function dampAngle(current, target, lambda, dt) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);

    this.materialEntries = [];
    this.useStandard = true;

    // Gameplay state
    this.x = 0;
    this.z = 9.5;
    this.vx = 0;
    this.vz = 0;
    this.yaw = Math.PI; // Quay mặt về phía boss (0, 0, -4)
    const baseStats = computePlayerStats(null);
    this.hp = baseStats.maxHp;
    this.maxHp = baseStats.maxHp;
    this.stamina = baseStats.maxStamina;
    this.maxStamina = baseStats.maxStamina;
    this.staminaRegenRate = baseStats.staminaRegen;
    this.comboBonus = baseStats.comboBonus;
    this.brawlerDamage = baseStats.brawlerDamage;
    this.skillDamage = baseStats.skillDamage;
    this.parryDamage = baseStats.parryDamage;
    this.equippedSlot = 'sword'; // 'sword' | 'brawler'
    this.vfx = null;
    this.brawlerGlows = [];
    this.staminaRegenTimer = 0;
    this.staminaFlashTimer = 0;
    this.isSprinting = false;

    this.state = 'idle'; // idle | run | attack1 | attack2 | attack3 | skill | dash | parry | hit | dead
    this.stateTimer = 0;
    this.attackIndex = 0;
    this.comboResetTimer = 0;
    this.hitRegistered = false;
    this.attackSwingDir = { x: 0, z: -1 };
    this.attackOrigin = { x: 0, z: 0 };

    // Input buffer
    this.bufferedAction = null; // 'attack' | 'dash' | 'skill' | 'parry' | null
    this.bufferTimer = 0;

    // Dash / skill / parry / i-frames
    this.dashCooldown = 0;
    this.skillCooldown = 0;
    this.parryCooldown = 0;
    this.parrySuccessFlash = 0;
    this.dashFlashTimer = 0;
    this.iFrameTimer = 0;
    this.dashDirX = 0;
    this.dashDirZ = -1;
    this.skillStart = { x: 0, z: 0 };
    this.skillEnd = { x: 0, z: 0 };
    this.skillSpawnedGhosts = 0;

    // Perfect Dodge buff
    this.empowered = false;
    this.empowerTimer = 0;

    // Juice
    this.flashTimer = 0;
    this.walkPhase = 0;
    this.dashReadyFlash = 0;

    // Camera state (camYaw = 0 đặt camera qua vai phải sau lưng người chơi nhìn về phía boss ở -Z)
    this.camYaw = 0;
    this.camPitch = CAMERA.defaultPitch;
    this.camTargetYaw = 0;
    this.camTargetPitch = CAMERA.defaultPitch;
    this.camPos = new THREE.Vector3(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, 9.5 + CAMERA.distance);
    this.camLook = new THREE.Vector3(CAMERA.shoulderOffset, CAMERA.lookHeight, 0.5);
    this.currentFov = CAMERA.fovNormal;

    // References for animation
    this.parts = {};
    this.capeSegments = [];
    this.capeAngles = [0, 0, 0, 0];
    this.afterimages = [];

    this._buildModel();
    this._buildSlashArc();
    this._buildParryShield();
    this._buildAuraAndShadow();
    this._buildAfterimages();

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.scene.add(this.group);
  }

  _regMat(stdOpts, lambertOpts) {
    const entry = createMatPair(stdOpts, lambertOpts);
    this.materialEntries.push(entry);
    return entry;
  }

  _addMesh(parent, geom, matEntry, castShadow = true, receiveShadow = true) {
    const mesh = new THREE.Mesh(geom, this.useStandard ? matEntry.std : matEntry.low);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.userData.matEntry = matEntry;
    parent.add(mesh);
    return mesh;
  }

  _buildModel() {
    // Vật liệu bóng loáng sắc nét trên nền đá xám nắng trưa: thép bạc sáng, áo choàng đỏ thẫm lì, viền vàng đồng bóng
    const steel = this._regMat(
      { color: 0x9aa4b3, roughness: 0.32, metalness: 0.78, envMapIntensity: 0.55 },
      { color: 0xb4becc },
    );
    const darkArmor = this._regMat(
      { color: 0x262d38, roughness: 0.6, metalness: 0.36, envMapIntensity: 0.4 },
      { color: 0x3b4454 },
    );
    const goldTrim = this._regMat(
      { color: 0xd6a23e, roughness: 0.28, metalness: 0.86, envMapIntensity: 0.72 },
      { color: 0xeab958 },
    );
    const capeMat = this._regMat(
      { color: 0x8a181e, roughness: 0.94, metalness: 0.0, envMapIntensity: 0.15, side: THREE.DoubleSide },
      { color: 0x9e2127, side: THREE.DoubleSide },
    );
    const visorMat = this._regMat(
      { color: 0xdcf4ff, emissive: 0x38bdf8, emissiveIntensity: 1.75, roughness: 0.16, metalness: 0.15 },
      { color: 0xbcebff, emissive: 0x1ea1e6, emissiveIntensity: 1.1 },
    );
    this.visorMat = visorMat;
    const bladeSteel = this._regMat(
      { color: 0xe2e8f0, roughness: 0.14, metalness: 0.95 },
      { color: 0xe8edf4 },
    );
    const bladeEdge = this._regMat(
      { color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.18, metalness: 0.6 },
      { color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.8 },
    );
    this.bladeEdgeMat = bladeEdge;

    // Chân trái & chân phải (pivot tại hông y = 0.82)
    const thighGeo = new THREE.BoxGeometry(0.24, 0.44, 0.26);
    const bootGeo = new THREE.BoxGeometry(0.26, 0.44, 0.34);

    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.2, 0.82, 0);
      const thigh = this._addMesh(legPivot, thighGeo, darkArmor);
      thigh.position.y = -0.2;
      const boot = this._addMesh(legPivot, bootGeo, steel);
      boot.position.set(0, -0.58, 0.04);
      const knee = this._addMesh(legPivot, new THREE.BoxGeometry(0.22, 0.16, 0.16), goldTrim);
      knee.position.set(0, -0.38, 0.14);
      this.bodyGroup.add(legPivot);
      if (side < 0) this.parts.leftLeg = legPivot;
      else this.parts.rightLeg = legPivot;
    }

    // Hông / đai giáp
    const waist = this._addMesh(this.bodyGroup, new THREE.BoxGeometry(0.66, 0.26, 0.42), darkArmor);
    waist.position.y = 0.92;
    const belt = this._addMesh(this.bodyGroup, new THREE.BoxGeometry(0.7, 0.09, 0.46), goldTrim);
    belt.position.y = 0.96;

    // Thân trên (pivot để xoay khi vung kiếm)
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 1.02;
    this.bodyGroup.add(torsoPivot);
    this.parts.torso = torsoPivot;

    const chest = this._addMesh(torsoPivot, new THREE.BoxGeometry(0.74, 0.64, 0.46), steel);
    chest.position.y = 0.32;
    const breastTrim = this._addMesh(torsoPivot, new THREE.BoxGeometry(0.56, 0.38, 0.08), goldTrim);
    breastTrim.position.set(0, 0.38, 0.23);

    // Cổ & mũ giáp
    const neck = this._addMesh(torsoPivot, new THREE.CylinderGeometry(0.14, 0.17, 0.14, 8), darkArmor);
    neck.position.y = 0.68;

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.9;
    torsoPivot.add(headGroup);
    this.parts.head = headGroup;

    const helm = this._addMesh(headGroup, new THREE.BoxGeometry(0.38, 0.42, 0.4), steel);
    helm.position.y = 0.02;
    const crest = this._addMesh(headGroup, new THREE.BoxGeometry(0.08, 0.22, 0.48), goldTrim);
    crest.position.set(0, 0.24, -0.02);
    const visor = this._addMesh(headGroup, new THREE.BoxGeometry(0.3, 0.07, 0.08), visorMat, false, false);
    visor.position.set(0, 0.04, 0.19);
    const cheek = this._addMesh(headGroup, new THREE.BoxGeometry(0.4, 0.12, 0.36), darkArmor);
    cheek.position.set(0, -0.1, 0.04);

    // Giáp vai (Pauldrons)
    const pauldronGeo = new THREE.BoxGeometry(0.36, 0.26, 0.42);
    const pauldronTrimGeo = new THREE.BoxGeometry(0.38, 0.06, 0.44);
    for (const side of [-1, 1]) {
      const p = this._addMesh(torsoPivot, pauldronGeo, steel);
      p.position.set(side * 0.5, 0.54, 0);
      p.rotation.z = -side * 0.28;
      const pt = this._addMesh(torsoPivot, pauldronTrimGeo, goldTrim);
      pt.position.set(side * 0.53, 0.44, 0);
      pt.rotation.z = -side * 0.28;
    }

    // Áo choàng 4 đốt đung đưa theo vận tốc
    const capeRoot = new THREE.Group();
    capeRoot.position.set(0, 0.56, -0.24);
    torsoPivot.add(capeRoot);
    let parentSeg = capeRoot;
    const segLen = 0.32;
    for (let i = 0; i < 4; i++) {
      const segPivot = new THREE.Group();
      if (i > 0) segPivot.position.set(0, -segLen, 0);
      const width = 0.54 + i * 0.06;
      const segGeo = new THREE.BoxGeometry(width, segLen + 0.03, 0.045);
      const segMesh = this._addMesh(segPivot, segGeo, capeMat, true, false);
      segMesh.position.y = -segLen / 2;
      parentSeg.add(segPivot);
      this.capeSegments.push(segPivot);
      parentSeg = segPivot;
    }

    // Tay trái
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.5, 0.5, 0);
    const lUpper = this._addMesh(leftArm, new THREE.BoxGeometry(0.2, 0.52, 0.22), darkArmor);
    lUpper.position.y = -0.26;
    const lGauntlet = this._addMesh(leftArm, new THREE.BoxGeometry(0.22, 0.28, 0.24), steel);
    lGauntlet.position.y = -0.46;
    const knuckleRingGeo = new THREE.TorusGeometry(0.145, 0.028, 6, 16);
    knuckleRingGeo.rotateX(Math.PI / 2);
    const knuckleGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const lGlow = new THREE.Mesh(knuckleRingGeo, knuckleGlowMat);
    lGlow.position.y = -0.57;
    lGlow.visible = false;
    leftArm.add(lGlow);
    this.brawlerGlows.push(lGlow);
    torsoPivot.add(leftArm);
    this.parts.leftArm = leftArm;

    // Tay phải + Đại kiếm
    const rightArm = new THREE.Group();
    rightArm.position.set(0.5, 0.5, 0);
    const rUpper = this._addMesh(rightArm, new THREE.BoxGeometry(0.2, 0.52, 0.22), darkArmor);
    rUpper.position.y = -0.26;
    const rGauntlet = this._addMesh(rightArm, new THREE.BoxGeometry(0.22, 0.28, 0.24), steel);
    rGauntlet.position.y = -0.46;
    const rGlow = new THREE.Mesh(knuckleRingGeo, knuckleGlowMat);
    rGlow.position.y = -0.57;
    rGlow.visible = false;
    rightArm.add(rGlow);
    this.brawlerGlows.push(rGlow);
    torsoPivot.add(rightArm);
    this.parts.rightArm = rightArm;

    // Đại kiếm lớn (gắn vào cổ tay phải)
    const swordPivot = new THREE.Group();
    swordPivot.position.set(0, -0.54, 0.08);
    swordPivot.rotation.x = Math.PI / 2 - 0.12;
    rightArm.add(swordPivot);
    this.parts.sword = swordPivot;

    const handle = this._addMesh(swordPivot, new THREE.CylinderGeometry(0.04, 0.042, 0.52, 6), darkArmor);
    handle.position.y = -0.14;
    const pommel = this._addMesh(swordPivot, new THREE.OctahedronGeometry(0.085, 0), goldTrim);
    pommel.position.y = -0.44;
    const guard = this._addMesh(swordPivot, new THREE.BoxGeometry(0.68, 0.1, 0.18), goldTrim);
    guard.position.y = 0.14;

    const bladeBody = this._addMesh(swordPivot, new THREE.BoxGeometry(0.22, 1.85, 0.055), bladeSteel);
    bladeBody.position.y = 1.1;
    const tip = this._addMesh(swordPivot, new THREE.ConeGeometry(0.155, 0.42, 4), bladeSteel);
    tip.rotation.y = Math.PI / 4;
    tip.scale.set(1.0, 1.0, 0.28);
    tip.position.y = 2.22;

    const runeCore = this._addMesh(swordPivot, new THREE.BoxGeometry(0.07, 1.72, 0.072), bladeEdge, false, false);
    runeCore.position.y = 1.08;
  }

  _buildSlashArc() {
    this.slashGroup = new THREE.Group();
    this.slashGroup.position.y = 1.25;
    this.slashGroup.visible = false;
    this.group.add(this.slashGroup);

    const ribbonTex = createSlashRibbonTexture();
    // Dải ngoài (halo màu sắc nét)
    const outerGeo = createSlashArcGeometry(1.35, 3.55, Math.PI * 0.96, 28);
    // Chuẩn hóa UV cung tròn để gradient sắc nhọn chạy dọc 2 đầu vệt chém
    const oPos = outerGeo.attributes.position;
    const oUv = outerGeo.attributes.uv;
    for (let i = 0; i < oPos.count; i++) {
      const px = oPos.getX(i);
      const pz = oPos.getZ(i);
      const r = Math.hypot(px, pz);
      const ang = Math.atan2(px, pz);
      const u = THREE.MathUtils.clamp((ang + Math.PI * 0.48) / (Math.PI * 0.96), 0, 1);
      const v = THREE.MathUtils.clamp((r - 1.35) / (3.55 - 1.35), 0, 1);
      oUv.setXY(i, u, v);
    }
    oUv.needsUpdate = true;

    this.slashMat = new THREE.MeshBasicMaterial({
      map: ribbonTex,
      color: 0x00d9b8,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.slashMesh = new THREE.Mesh(outerGeo, this.slashMat);
    this.slashGroup.add(this.slashMesh);

    // Dải lõi trắng rực mảnh đặt nghiêng nhẹ để tạo chiều sâu năng lượng 2 lớp
    const innerGeo = createSlashArcGeometry(2.15, 3.38, Math.PI * 0.9, 24);
    const iPos = innerGeo.attributes.position;
    const iUv = innerGeo.attributes.uv;
    for (let i = 0; i < iPos.count; i++) {
      const px = iPos.getX(i);
      const pz = iPos.getZ(i);
      const r = Math.hypot(px, pz);
      const ang = Math.atan2(px, pz);
      const u = THREE.MathUtils.clamp((ang + Math.PI * 0.45) / (Math.PI * 0.9), 0, 1);
      const v = THREE.MathUtils.clamp((r - 2.15) / (3.38 - 2.15), 0, 1);
      iUv.setXY(i, u, v);
    }
    iUv.needsUpdate = true;

    this.slashCoreMat = new THREE.MeshBasicMaterial({
      map: ribbonTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.slashCoreMesh = new THREE.Mesh(innerGeo, this.slashCoreMat);
    this.slashCoreMesh.position.y = 0.05;
    this.slashCoreMesh.rotation.x = 0.09;
    this.slashGroup.add(this.slashCoreMesh);

    this.slashTimer = 0;
    this.slashDuration = 0.22;
    this.slashStartAngle = 0;
    this.slashEndAngle = 0;
  }

  _buildParryShield() {
    // Vòng chắn năng lượng sáng sắc nét trên nền đá sáng nắng trưa
    const shieldGeo = new THREE.CylinderGeometry(1.18, 1.05, 1.65, 20, 1, true, -0.78, 1.56);
    this.parryMat = new THREE.MeshBasicMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.parryShield = new THREE.Mesh(shieldGeo, this.parryMat);
    this.parryShield.position.set(0, 1.15, 0.2);
    this.parryShield.visible = false;
    this.group.add(this.parryShield);

    const rimGeo = new THREE.TorusGeometry(0.68, 0.06, 8, 24);
    this.parryRingMat = new THREE.MeshBasicMaterial({
      color: 0xeab308,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.parryRing = new THREE.Mesh(rimGeo, this.parryRingMat);
    this.parryRing.position.set(0, 1.2, 0.85);
    this.parryRing.visible = false;
    this.group.add(this.parryRing);
  }

  _buildAuraAndShadow() {
    // Vòng hào quang xanh lam-vàng dưới chân khi cường hóa sau Né Hoàn Hảo
    const auraGeo = new THREE.RingGeometry(0.95, 1.38, 32);
    auraGeo.rotateX(-Math.PI / 2);
    this.auraMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.auraRing = new THREE.Mesh(auraGeo, this.auraMat);
    this.auraRing.position.y = 0.05;
    this.auraRing.visible = false;
    this.group.add(this.auraRing);

    // Bóng tròn dán sàn cho chế độ đồ họa Thấp
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.CircleGeometry(1.12, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, this.contactShadowMat);
    this.contactShadow.position.y = 0.02;
    this.group.add(this.contactShadow);
  }

  _buildAfterimages() {
    // 3 bóng tàn ảnh hình dáng người (mũ giáp, thân thuôn, vai, áo choàng & kiếm) mờ dần xanh lam ngọc
    const helmGeo = new THREE.OctahedronGeometry(0.22, 0);
    const torsoGeo = new THREE.CylinderGeometry(0.32, 0.2, 0.72, 6);
    const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.85, 5);
    const capeGeo = new THREE.PlaneGeometry(0.62, 1.05);
    const bladeGhostGeo = new THREE.BoxGeometry(0.14, 1.95, 0.05);
    for (let i = 0; i < PLAYER.skill.afterimageCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x00c8ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const g = new THREE.Group();
      const torso = new THREE.Mesh(torsoGeo, mat);
      torso.position.y = 1.28;
      torso.scale.set(1.15, 1.0, 0.65);
      const helm = new THREE.Mesh(helmGeo, mat);
      helm.position.set(0, 1.82, 0.05);
      helm.scale.set(0.95, 1.15, 1.0);
      const lLeg = new THREE.Mesh(legGeo, mat);
      lLeg.position.set(-0.14, 0.45, -0.14);
      lLeg.rotation.x = 0.35;
      const rLeg = new THREE.Mesh(legGeo, mat);
      rLeg.position.set(0.15, 0.45, 0.16);
      rLeg.rotation.x = -0.35;
      const cape = new THREE.Mesh(capeGeo, mat);
      cape.position.set(0, 1.12, -0.44);
      cape.rotation.x = 0.55;
      const blade = new THREE.Mesh(bladeGhostGeo, mat);
      blade.position.set(0.45, 1.22, 0.72);
      blade.rotation.x = Math.PI / 2 - 0.18;
      g.add(torso, helm, lLeg, rLeg, cape, blade);
      g.visible = false;
      this.scene.add(g);
      this.afterimages.push({ group: g, mat, life: 0, maxLife: PLAYER.skill.afterimageLife });
    }
  }

  setVfx(vfx) {
    this.vfx = vfx;
  }

  setEquippedSlot(slotId) {
    const next = slotId === 'brawler' ? 'brawler' : 'sword';
    this.equippedSlot = next;
    const isBrawler = next === 'brawler';
    if (this.parts.sword) this.parts.sword.visible = !isBrawler;
    for (const g of this.brawlerGlows) {
      g.visible = isBrawler;
    }
    this.attackIndex = 0;
    this.comboResetTimer = 0;
    this.slashGroup.visible = false;
  }

  setGraphicsQuality(preset) {
    this.useStandard = preset.useStandardMaterial;
    this.contactShadowMat.opacity = preset.contactShadowOpacity;
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.userData.matEntry) {
        obj.material = this.useStandard ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.castShadow = preset.shadowsEnabled && obj.userData.matEntry !== this.visorMat;
      }
    });
  }

  applyStatLevels(stats, applyDeltaHeal = false) {
    const prevMaxHp = this.maxHp;
    const prevMaxSt = this.maxStamina;
    const s = computePlayerStats(stats);
    this.maxHp = s.maxHp;
    this.maxStamina = s.maxStamina;
    this.staminaRegenRate = s.staminaRegen;
    this.comboBonus = s.comboBonus;
    this.brawlerDamage = s.brawlerDamage;
    this.skillDamage = s.skillDamage;
    this.parryDamage = s.parryDamage;
    if (applyDeltaHeal) {
      const dHp = Math.max(0, this.maxHp - prevMaxHp);
      const dSt = Math.max(0, this.maxStamina - prevMaxSt);
      this.hp = Math.min(this.maxHp, this.hp + dHp);
      this.stamina = Math.min(this.maxStamina, this.stamina + dSt);
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
      this.stamina = Math.min(this.maxStamina, this.stamina);
    }
  }

  healRatio(ratio, fillStamina = true) {
    const gain = Math.round(this.maxHp * ratio);
    this.hp = Math.min(this.maxHp, this.hp + gain);
    if (fillStamina) {
      this.stamina = this.maxStamina;
      this.staminaRegenTimer = 0;
    }
    return gain;
  }

  reset() {
    this.x = 0;
    this.z = 9.5;
    this.vx = 0;
    this.vz = 0;
    this.yaw = Math.PI;
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.staminaRegenTimer = 0;
    this.staminaFlashTimer = 0;
    this.isSprinting = false;
    this.state = 'idle';
    this.stateTimer = 0;
    this.attackIndex = 0;
    this.comboResetTimer = 0;
    this.hitRegistered = false;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.dashCooldown = 0;
    this.skillCooldown = 0;
    this.parryCooldown = 0;
    this.parrySuccessFlash = 0;
    this.iFrameTimer = 0;
    this.empowered = false;
    this.empowerTimer = 0;
    this.flashTimer = 0;
    this.dashReadyFlash = 0;
    this.slashTimer = 0;
    this.slashGroup.visible = false;
    this.parryShield.visible = false;
    this.parryRing.visible = false;
    this.auraRing.visible = false;

    for (const g of this.afterimages) {
      g.life = 0;
      g.group.visible = false;
    }

    this.camYaw = 0;
    this.camTargetYaw = 0;
    this.camPitch = CAMERA.defaultPitch;
    this.camTargetPitch = CAMERA.defaultPitch;
    this.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, 9.5 + CAMERA.distance);
    this.camLook.set(CAMERA.shoulderOffset, CAMERA.lookHeight, 0.5);
    this.currentFov = CAMERA.fovNormal;

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.bodyGroup.rotation.set(0, 0, 0);
    this.bodyGroup.position.set(0, 0, 0);
    this._applyFlashVisual(false);
    this._setBodyOpacity(1);
  }

  rotateCamera(deltaYaw, deltaPitch) {
    this.camTargetYaw -= deltaYaw;
    this.camTargetPitch = THREE.MathUtils.clamp(
      this.camTargetPitch + deltaPitch,
      CAMERA.pitchMin,
      CAMERA.pitchMax,
    );
  }

  requestAction(action) {
    if (this.state === 'dead') return;
    this.bufferedAction = action;
    this.bufferTimer = PLAYER.inputBufferTime;
  }

  isInvulnerable() {
    return this.iFrameTimer > 0 || this.state === 'dash' || this.state === 'skill';
  }

  isParrying() {
    return this.state === 'parry' && this.stateTimer <= PLAYER.parry.duration;
  }

  _trySpendStamina(cost) {
    if (this.stamina < cost) {
      this.staminaFlashTimer = 0.35;
      return false;
    }
    this.stamina = Math.max(0, this.stamina - cost);
    this.staminaRegenTimer = PLAYER.staminaRegenDelay;
    return true;
  }

  consumeParrySuccess() {
    this.parrySuccessFlash = 0.45;
    this.parryCooldown = 0.14;
    this.iFrameTimer = Math.max(this.iFrameTimer, 0.34);
    this.stamina = Math.min(this.maxStamina, this.stamina + 20);
    this.triggerFlash(0.08);
    this.state = 'idle';
    this.stateTimer = 0;
  }

  triggerPerfectDodge() {
    this.dashCooldown = 0;
    this.dashReadyFlash = 0.65;
    this.empowered = true;
    this.empowerTimer = PLAYER.perfectDodge.empowerDuration;
    this.iFrameTimer = Math.max(this.iFrameTimer, 0.36);
    this.stamina = Math.min(this.maxStamina, this.stamina + 25);
  }

  consumeEmpower() {
    if (!this.empowered) return 1.0;
    this.empowered = false;
    this.empowerTimer = 0;
    return PLAYER.perfectDodge.empowerMultiplier;
  }

  triggerFlash(duration = 0.09) {
    this.flashTimer = duration;
    this._applyFlashVisual(true);
  }

  _applyFlashVisual(isFlashing) {
    for (const entry of this.materialEntries) {
      if (isFlashing) {
        entry.std.emissive.setHex(0xffffff);
        entry.std.emissiveIntensity = 1.6;
        entry.low.emissive.setHex(0xffffff);
        entry.low.emissiveIntensity = 1.1;
      } else {
        entry.std.emissive.copy(entry.baseEmissive);
        entry.std.emissiveIntensity = entry.baseEmissiveIntensity;
        entry.low.emissive.copy(entry.baseEmissive);
        entry.low.emissiveIntensity = entry.baseEmissiveIntensity;
      }
    }
  }

  _setBodyOpacity(opacity) {
    const trans = opacity < 0.99;
    for (const entry of this.materialEntries) {
      if (entry.std.transparent !== trans) {
        entry.std.transparent = trans;
        entry.std.needsUpdate = true;
      }
      entry.std.opacity = opacity;
      if (entry.low.transparent !== trans) {
        entry.low.transparent = trans;
        entry.low.needsUpdate = true;
      }
      entry.low.opacity = opacity;
    }
  }

  takeDamage(amount, hitDirX, hitDirZ) {
    if (this.state === 'dead') return false;
    this.hp = Math.max(0, this.hp - amount);
    this.triggerFlash(0.11);

    if (this.hp <= 0) {
      this.state = 'dead';
      this.stateTimer = 0;
      this.vx = hitDirX * 3.0;
      this.vz = hitDirZ * 3.0;
      return true;
    }

    // Chỉ ngắt khi không phải đang lao kỹ năng
    if (this.state !== 'skill') {
      this.state = 'hit';
      this.stateTimer = 0;
      this.vx = hitDirX * 6.5;
      this.vz = hitDirZ * 6.5;
      this.slashGroup.visible = false;
    }
    return true;
  }

  _spawnSlashVisual(comboStep) {
    this.slashGroup.visible = true;
    this.slashTimer = 0;
    this.slashDuration = comboStep.index === 2 ? 0.28 : 0.21;
    const defaultColors = [0x00d9b8, 0x2288ff, 0xffa61a];
    this.slashMat.color.setHex(this.empowered ? 0xf59e0b : defaultColors[comboStep.index] || comboStep.slashColor);
    this.slashCoreMat.color.setHex(this.empowered ? 0xe0f8ff : 0xffffff);

    const scale = comboStep.slashRadius / 3.0;
    this.slashGroup.scale.set(scale, scale, scale);
    this.slashGroup.rotation.set(0, 0, 0);

    if (comboStep.index === 0) {
      // Nhịp 1: chém ngang xanh ngọc-lam 2 lớp sắc nét
      this.slashGroup.position.set(0, 1.28, 0.25);
      this.slashGroup.rotation.z = -0.14;
      this.slashStartAngle = -0.95;
      this.slashEndAngle = 1.08;
    } else if (comboStep.index === 1) {
      // Nhịp 2: chém ngược xanh lam điện
      this.slashGroup.position.set(0, 1.26, 0.25);
      this.slashGroup.rotation.z = 0.28;
      this.slashStartAngle = 1.05;
      this.slashEndAngle = -0.98;
    } else {
      // Nhịp 3: bổ dọc vàng hổ phách + 2 vòng sóng đất mảnh lan nhanh
      this.slashGroup.position.set(0, 1.4, 0.38);
      this.slashGroup.rotation.z = Math.PI / 2 - 0.08;
      this.slashStartAngle = -1.25;
      this.slashEndAngle = 0.92;
      const rx = this.x + Math.sin(this.yaw) * 1.9;
      const rz = this.z + Math.cos(this.yaw) * 1.9;
      this.vfx?.spawnCombo3Impact(rx, rz);
    }
    this.slashGroup.rotation.y = this.slashStartAngle;
  }

  _spawnAfterimage(idx, px, pz, yaw) {
    const slot = this.afterimages[idx % this.afterimages.length];
    slot.group.position.set(px, 0, pz);
    slot.group.rotation.y = yaw;
    slot.life = slot.maxLife;
    slot.mat.color.setHex(this.empowered ? 0xfacc15 : 0x00b4d8);
    slot.mat.opacity = 0.62;
    slot.group.visible = true;
  }

  _computeMoveInputDir(moveInput) {
    if (Math.hypot(moveInput.x, moveInput.y) < 0.04) {
      return null;
    }
    _forward.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
    _moveVec.set(0, 0, 0);
    _moveVec.addScaledVector(_forward, moveInput.y);
    _moveVec.addScaledVector(_right, moveInput.x);
    if (_moveVec.lengthSq() > 1e-4) _moveVec.normalize();
    return { x: _moveVec.x, z: _moveVec.z };
  }

  _startAttack(index, moveInput, bossPos, sound) {
    const step = PLAYER.combo[index];
    this.state = step.name;
    this.stateTimer = 0;
    this.attackIndex = index;
    this.hitRegistered = false;
    this.comboResetTimer = PLAYER.comboResetTime;
    this.bufferedAction = null;
    this.bufferTimer = 0;

    // Hướng đánh: ưu tiên hướng cần/phím nếu đang giữ; không thì tự xoay nhẹ về phía boss nếu gần
    const dir = this._computeMoveInputDir(moveInput);
    if (dir) {
      this.yaw = Math.atan2(dir.x, dir.z);
    } else if (bossPos) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 9.5) {
        this.yaw = Math.atan2(dx, dz);
      }
    }
    this.attackSwingDir.x = Math.sin(this.yaw);
    this.attackSwingDir.z = Math.cos(this.yaw);
    this.attackOrigin.x = this.x;
    this.attackOrigin.z = this.z;

    // Bước nhích tới trước khi vung kiếm hoặc tung quyền
    const stepCfg = this.equippedSlot === 'brawler' ? PLAYER.brawler : step;
    this.vx = this.attackSwingDir.x * stepCfg.forwardStep;
    this.vz = this.attackSwingDir.z * stepCfg.forwardStep;

    if (this.equippedSlot === 'brawler') {
      sound?.playPunch?.(index);
      this.vfx?.spawnPunchCone(this.x, 1.28, this.z, this.yaw, this.empowered ? 0xfacc15 : index === 2 ? 0x00d9ff : 0x38bdf8);
    } else {
      sound?.playSwordSwing(index);
    }
  }

  _startDash(moveInput, bossPos, sound, onDashStart) {
    if (!this._trySpendStamina(PLAYER.dash.staminaCost)) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }
    this.state = 'dash';
    this.stateTimer = 0;
    this.dashCooldown = PLAYER.dash.cooldown;
    this.iFrameTimer = PLAYER.dash.iFrames;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;

    const dir = this._computeMoveInputDir(moveInput);
    if (dir) {
      this.dashDirX = dir.x;
      this.dashDirZ = dir.z;
      this.yaw = Math.atan2(dir.x, dir.z);
    } else {
      this.dashDirX = Math.sin(this.yaw);
      this.dashDirZ = Math.cos(this.yaw);
    }
    this.vx = this.dashDirX * PLAYER.dash.speed;
    this.vz = this.dashDirZ * PLAYER.dash.speed;

    sound?.playDash();
    onDashStart?.(bossPos);
    return true;
  }

  _startParry(bossPos, sound) {
    if (!this._trySpendStamina(PLAYER.parry.staminaCost)) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }
    this.state = 'parry';
    this.stateTimer = 0;
    this.parryCooldown = PLAYER.parry.cooldown;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;
    this.vx *= 0.25;
    this.vz *= 0.25;
    if (bossPos) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      if (Math.hypot(dx, dz) > 0.1) {
        this.yaw = Math.atan2(dx, dz);
      }
    }
    sound?.playParryRaise?.();
    return true;
  }

  _startSkill(moveInput, bossPos, sound) {
    if (!this._trySpendStamina(PLAYER.skill.staminaCost)) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }
    this.state = 'skill';
    this.stateTimer = 0;
    this.skillCooldown = PLAYER.skill.cooldown;
    this.iFrameTimer = PLAYER.skill.iFrames;
    this.hitRegistered = false;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;
    this.skillSpawnedGhosts = 0;

    // Lao xuyên qua boss nếu đang đứng trước mặt hoặc theo hướng phím
    const dir = this._computeMoveInputDir(moveInput);
    if (dir) {
      this.dashDirX = dir.x;
      this.dashDirZ = dir.z;
    } else if (bossPos) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.05) {
        this.dashDirX = dx / d;
        this.dashDirZ = dz / d;
      } else {
        this.dashDirX = Math.sin(this.yaw);
        this.dashDirZ = Math.cos(this.yaw);
      }
    } else {
      this.dashDirX = Math.sin(this.yaw);
      this.dashDirZ = Math.cos(this.yaw);
    }
    this.yaw = Math.atan2(this.dashDirX, this.dashDirZ);
    this.skillStart.x = this.x;
    this.skillStart.z = this.z;

    const ex = this.x + this.dashDirX * PLAYER.skill.distance;
    const ez = this.z + this.dashDirZ * PLAYER.skill.distance;
    const er = Math.hypot(ex, ez);
    if (er > ARENA.playerMaxRadius) {
      const s = ARENA.playerMaxRadius / er;
      this.skillEnd.x = ex * s;
      this.skillEnd.z = ez * s;
    } else {
      this.skillEnd.x = ex;
      this.skillEnd.z = ez;
    }

    this.vfx?.spawnDashLine(this.skillStart.x, this.skillStart.z, this.skillEnd.x, this.skillEnd.z, this.empowered ? 0xfacc15 : 0x00c8ff);
    sound?.playDashSlash();
    return true;
  }

  getActiveAttackInfo() {
    if (this.hitRegistered) return null;
    if (this.state === 'attack1' || this.state === 'attack2' || this.state === 'attack3') {
      const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
      if (this.equippedSlot === 'brawler') {
        const b = PLAYER.brawler;
        if (this.stateTimer >= b.windup && this.stateTimer <= b.windup + b.active) {
          const mul = idx === 2 ? b.finisherMultiplier : 1.0;
          return {
            kind: 'brawler',
            comboIndex: idx,
            originX: this.x,
            originZ: this.z,
            dirAngle: this.yaw,
            range: b.range,
            arcDeg: b.arcDeg,
            damage: Math.round(this.brawlerDamage * mul),
            hitstop: idx === 2 ? b.hitstop * 1.25 : b.hitstop,
            shake: idx === 2 ? b.shake * 1.6 : b.shake,
          };
        }
      } else {
        const step = PLAYER.combo[idx];
        if (this.stateTimer >= step.windup && this.stateTimer <= step.windup + step.active) {
          return {
            kind: 'combo',
            comboStep: step,
            originX: this.x,
            originZ: this.z,
            dirAngle: this.yaw,
            range: step.range,
            arcDeg: step.arcDeg,
            damage: Math.round((step.baseDamage + this.comboBonus) * step.multiplier),
            hitstop: step.hitstop,
            shake: step.shake,
          };
        }
      }
    } else if (this.state === 'skill') {
      if (this.stateTimer >= 0.03 && this.stateTimer <= PLAYER.skill.duration) {
        return {
          kind: 'skill',
          startX: this.skillStart.x,
          startZ: this.skillStart.z,
          endX: this.x,
          endZ: this.z,
          width: PLAYER.skill.width,
          damage: this.skillDamage,
          hitstop: PLAYER.skill.hitstop,
          shake: PLAYER.skill.shake,
        };
      }
    }
    return null;
  }

  update(simDt, rawDt, moveInput, bossPos, sound, onDashStart, isSprintRequested = false, pillars = null) {
    // Cooldown & timers dùng rawDt cho flash, simDt cho hồi chiêu chiến đấu
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - rawDt);
      if (this.flashTimer === 0) this._applyFlashVisual(false);
    }
    if (this.dashReadyFlash > 0) {
      this.dashReadyFlash = Math.max(0, this.dashReadyFlash - rawDt);
    }
    if (this.staminaFlashTimer > 0) {
      this.staminaFlashTimer = Math.max(0, this.staminaFlashTimer - rawDt);
    }
    if (this.parrySuccessFlash > 0) {
      this.parrySuccessFlash = Math.max(0, this.parrySuccessFlash - rawDt);
    }
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - simDt);
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - simDt);
    if (this.parryCooldown > 0) this.parryCooldown = Math.max(0, this.parryCooldown - simDt);
    if (this.iFrameTimer > 0) this.iFrameTimer = Math.max(0, this.iFrameTimer - simDt);
    if (this.staminaRegenTimer > 0) {
      this.staminaRegenTimer = Math.max(0, this.staminaRegenTimer - simDt);
    } else if (this.state !== 'dead' && !this.isSprinting) {
      this.stamina = Math.min(this.maxStamina, this.stamina + this.staminaRegenRate * simDt);
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= simDt;
      if (this.comboResetTimer <= 0 && !this.state.startsWith('attack')) {
        this.attackIndex = 0;
      }
    }
    if (this.bufferTimer > 0) {
      this.bufferTimer -= simDt;
      if (this.bufferTimer <= 0) this.bufferedAction = null;
    }
    if (this.empowered) {
      this.empowerTimer -= simDt;
      if (this.empowerTimer <= 0) {
        this.empowered = false;
        this.empowerTimer = 0;
      }
    }

    // Xử lý state machine
    this.stateTimer += simDt;
    const inputDir = this._computeMoveInputDir(moveInput);
    this.isSprinting = false;

    const tryConsumeBuffer = () => {
      if (!this.bufferedAction) return false;
      if (this.bufferedAction === 'parry' && this.parryCooldown <= 0) {
        return this._startParry(bossPos, sound);
      }
      if (this.bufferedAction === 'dash' && this.dashCooldown <= 0) {
        return this._startDash(moveInput, bossPos, sound, onDashStart);
      }
      if (this.bufferedAction === 'skill' && this.skillCooldown <= 0) {
        return this._startSkill(moveInput, bossPos, sound);
      }
      if (this.bufferedAction === 'attack') {
        const nextIdx = this.state.startsWith('attack')
          ? (this.attackIndex + 1) % 3
          : this.comboResetTimer > 0
            ? (this.attackIndex + 1) % 3
            : 0;
        this._startAttack(nextIdx, moveInput, bossPos, sound);
        return true;
      }
      return false;
    };

    if (this.state === 'idle' || this.state === 'run') {
      if (!tryConsumeBuffer()) {
        if (inputDir) {
          this.state = 'run';
          let speed = PLAYER.moveSpeed;
          if (isSprintRequested && this.stamina > 1.5) {
            this.isSprinting = true;
            speed = PLAYER.sprintSpeed;
            this.stamina = Math.max(0, this.stamina - PLAYER.sprintStaminaCost * simDt);
            this.staminaRegenTimer = PLAYER.staminaRegenDelay * 0.55;
          }
          const targetVx = inputDir.x * speed;
          const targetVz = inputDir.z * speed;
          const k = 1 - Math.exp(-PLAYER.acceleration * simDt);
          this.vx += (targetVx - this.vx) * k;
          this.vz += (targetVz - this.vz) * k;
          this.yaw = dampAngle(this.yaw, Math.atan2(inputDir.x, inputDir.z), PLAYER.turnSpeed, simDt);
        } else {
          this.state = 'idle';
          const k = 1 - Math.exp(-16 * simDt);
          this.vx *= 1 - k;
          this.vz *= 1 - k;
        }
      }
    } else if (this.state === 'parry') {
      const drag = Math.exp(-12.0 * simDt);
      this.vx *= drag;
      this.vz *= drag;
      if (this.stateTimer >= PLAYER.parry.duration) {
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state === 'dash') {
      if (this.stateTimer >= PLAYER.dash.duration) {
        this.vx *= 0.35;
        this.vz *= 0.35;
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state === 'skill') {
      const t = Math.min(1, this.stateTimer / PLAYER.skill.duration);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const nx = THREE.MathUtils.lerp(this.skillStart.x, this.skillEnd.x, eased);
      const nz = THREE.MathUtils.lerp(this.skillStart.z, this.skillEnd.z, eased);
      this.vx = simDt > 1e-4 ? (nx - this.x) / simDt : 0;
      this.vz = simDt > 1e-4 ? (nz - this.z) / simDt : 0;
      this.x = nx;
      this.z = nz;

      const wantedGhosts = Math.floor(t * PLAYER.skill.afterimageCount);
      while (this.skillSpawnedGhosts < wantedGhosts) {
        this._spawnAfterimage(this.skillSpawnedGhosts, this.x, this.z, this.yaw);
        this.skillSpawnedGhosts++;
      }

      if (t >= 1) {
        this.vx *= 0.2;
        this.vz *= 0.2;
        this.state = 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state.startsWith('attack')) {
      const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
      const isBrawler = this.equippedSlot === 'brawler';
      const step = isBrawler ? PLAYER.brawler : PLAYER.combo[idx];
      if (!isBrawler && this.stateTimer >= step.windup && !this.slashGroup.visible && this.stateTimer < step.windup + step.active) {
        this._spawnSlashVisual(PLAYER.combo[idx]);
      }
      const drag = Math.exp(-8.5 * simDt);
      this.vx *= drag;
      this.vz *= drag;

      // Cho phép hủy lướt né hoặc phản đòn nhanh để cảm giác đánh sắc nét
      if (this.bufferedAction === 'parry' && this.parryCooldown <= 0 && this.stateTimer >= step.windup * 0.5) {
        this._startParry(bossPos, sound);
      } else if (this.bufferedAction === 'dash' && this.dashCooldown <= 0 && this.stateTimer >= step.windup * 0.7) {
        this._startDash(moveInput, bossPos, sound, onDashStart);
      } else if (this.stateTimer >= step.windup + step.active + step.recovery * 0.45 && this.bufferedAction) {
        tryConsumeBuffer();
      } else if (this.stateTimer >= step.windup + step.active + step.recovery) {
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
      }
    } else if (this.state === 'hit') {
      const drag = Math.exp(-9.0 * simDt);
      this.vx *= drag;
      this.vz *= drag;
      if (this.stateTimer >= PLAYER.hitStunDuration) {
        this.state = 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state === 'dead') {
      const drag = Math.exp(-6.0 * simDt);
      this.vx *= drag;
      this.vz *= drag;
    }

    // Tích phân vị trí (trừ khi skill tự lerp vị trí)
    if (this.state !== 'skill') {
      this.x += this.vx * simDt;
      this.z += this.vz * simDt;
    }

    // Va chạm thân mềm với boss (không chặn khi đang lao kỹ năng xuyên người boss)
    if (bossPos && this.state !== 'skill' && this.state !== 'dead') {
      const dx = this.x - bossPos.x;
      const dz = this.z - bossPos.z;
      const dist = Math.hypot(dx, dz);
      const minDist = 2.65;
      if (dist > 0.001 && dist < minDist) {
        const push = minDist - dist;
        this.x += (dx / dist) * push;
        this.z += (dz / dist) * push;
      }
    }

    // Va chạm trượt quanh cột đá còn nguyên
    if (pillars && this.state !== 'dead') {
      resolveCircleObstacles(this.x, this.z, PLAYER.hitRadius, pillars, _pillarOut);
      this.x = _pillarOut.x;
      this.z = _pillarOut.z;
    }

    // Ràng buộc chặt chẽ trong đấu trường
    const distFromCenter = Math.hypot(this.x, this.z);
    if (distFromCenter > ARENA.playerMaxRadius) {
      const scale = ARENA.playerMaxRadius / distFromCenter;
      this.x *= scale;
      this.z *= scale;
    }

    // Cập nhật khiên năng lượng Phản đòn
    if (this.state === 'parry' || this.parrySuccessFlash > 0) {
      const isFlash = this.parrySuccessFlash > 0;
      this.parryShield.visible = true;
      this.parryRing.visible = true;
      const p = isFlash ? 1.0 - this.parrySuccessFlash / 0.45 : this.stateTimer / PLAYER.parry.duration;
      this.parryMat.color.setHex(isFlash ? 0xd97706 : 0x0284c7);
      this.parryRingMat.color.setHex(isFlash ? 0xfacc15 : 0x38bdf8);
      this.parryMat.opacity = isFlash ? (1 - p) * 0.7 : Math.sin(Math.min(1, p) * Math.PI) * 0.48;
      this.parryRingMat.opacity = isFlash ? (1 - p) * 0.95 : 0.85;
      const sc = isFlash ? 1.2 + p * 1.45 : 0.92 + Math.sin(p * Math.PI) * 0.12;
      this.parryRing.scale.set(sc, sc, sc);
    } else {
      this.parryShield.visible = false;
      this.parryRing.visible = false;
    }

    // Cập nhật hình ảnh tàn ảnh
    for (const g of this.afterimages) {
      if (g.life > 0) {
        g.life = Math.max(0, g.life - simDt);
        g.mat.opacity = (g.life / g.maxLife) * 0.6;
        if (g.life <= 0) g.group.visible = false;
      }
    }

    // Cập nhật vệt chém 3D
    if (this.slashGroup.visible) {
      this.slashTimer += simDt;
      const st = Math.min(1, this.slashTimer / this.slashDuration);
      this.slashGroup.rotation.y = THREE.MathUtils.lerp(this.slashStartAngle, this.slashEndAngle, 1 - Math.pow(1 - st, 2));
      const fade = st < 0.3 ? 1.0 : 1.0 - (st - 0.3) / 0.7;
      this.slashMat.opacity = fade * 0.9;
      this.slashCoreMat.opacity = fade * 0.96;
      if (st >= 1) this.slashGroup.visible = false;
    }

    // Cập nhật hào quang xanh lam-vàng sau Né Hoàn Hảo
    if (this.empowered) {
      this.auraRing.visible = true;
      const pulse = 0.55 + Math.sin(performance.now() * 0.012) * 0.25;
      this.auraMat.opacity = pulse;
      this.auraRing.rotation.y += simDt * 2.2;
      if (this.flashTimer <= 0) {
        const hueMix = Math.sin(performance.now() * 0.015) > 0 ? 0x38bdf8 : 0xfacc15;
        this.bladeEdgeMat.std.emissive.setHex(hueMix);
        this.bladeEdgeMat.std.emissiveIntensity = 2.4;
        this.bladeEdgeMat.low.emissive.setHex(hueMix);
        this.bladeEdgeMat.low.emissiveIntensity = 1.5;
      }
    } else {
      this.auraRing.visible = false;
      if (this.flashTimer <= 0) {
        this.bladeEdgeMat.std.emissive.copy(this.bladeEdgeMat.baseEmissive);
        this.bladeEdgeMat.std.emissiveIntensity = this.bladeEdgeMat.baseEmissiveIntensity;
        this.bladeEdgeMat.low.emissive.copy(this.bladeEdgeMat.baseEmissive);
        this.bladeEdgeMat.low.emissiveIntensity = this.bladeEdgeMat.baseEmissiveIntensity;
      }
    }

    // Độ mờ nhẹ khi có i-frames
    if (this.iFrameTimer > 0 && this.state !== 'dead') {
      this._setBodyOpacity(0.72);
    } else {
      this._setBodyOpacity(1.0);
    }

    // Diễn hoạt chi & áo choàng
    this._animateBody(simDt, rawDt);

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  _animateBody(simDt, rawDt) {
    const speed = Math.hypot(this.vx, this.vz);
    const { torso, leftLeg, rightLeg, leftArm, rightArm } = this.parts;

    if (this.state === 'dead') {
      const k = Math.min(1, this.stateTimer * 2.8);
      this.bodyGroup.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, k);
      this.bodyGroup.position.y = THREE.MathUtils.lerp(0, 0.25, k);
      return;
    }

    this.bodyGroup.rotation.x = 0;
    this.bodyGroup.position.y = 0;

    if (this.state === 'run') {
      this.walkPhase += speed * simDt * 1.45;
      const swing = Math.sin(this.walkPhase) * 0.62;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.45;
      rightArm.rotation.x = -0.22 + swing * 0.22;
      rightArm.rotation.z = -0.18;
      torso.rotation.set(0.18, Math.sin(this.walkPhase) * 0.08, 0);
      this.bodyGroup.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.08;
    } else if (this.state === 'dash') {
      leftLeg.rotation.x = -0.5;
      rightLeg.rotation.x = 0.55;
      leftArm.rotation.x = 0.65;
      rightArm.rotation.x = 0.85;
      rightArm.rotation.z = -0.35;
      torso.rotation.set(0.45, 0, 0);
    } else if (this.state === 'skill') {
      leftLeg.rotation.x = -0.65;
      rightLeg.rotation.x = 0.7;
      leftArm.rotation.x = 0.8;
      rightArm.rotation.set(-1.3, 0.1, -1.2);
      torso.rotation.set(0.55, 0.6, 0);
    } else if (this.state.startsWith('attack')) {
      const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
      const isBrawler = this.equippedSlot === 'brawler';
      const step = isBrawler ? PLAYER.brawler : PLAYER.combo[idx];
      const total = step.windup + step.active + step.recovery;
      const p = Math.min(1, this.stateTimer / total);
      const wP = Math.min(1, this.stateTimer / step.windup);
      const aP = THREE.MathUtils.clamp((this.stateTimer - step.windup) / step.active, 0, 1);

      if (isBrawler) {
        // Hoạt ảnh đấm cận chiến nhanh dứt khoát (trái -> phải -> móc đôi)
        const punch = this.stateTimer < step.windup ? -0.45 * wP : 1.0 - aP * 0.25;
        if (idx === 0) {
          torso.rotation.set(0.22, -0.52 * punch, 0);
          leftArm.rotation.set(-1.58 * punch, -0.1, 0.12);
          rightArm.rotation.set(-0.65, 0.3, -0.2);
        } else if (idx === 1) {
          torso.rotation.set(0.22, 0.56 * punch, 0);
          rightArm.rotation.set(-1.62 * punch, 0.1, -0.12);
          leftArm.rotation.set(-0.65, -0.3, 0.2);
        } else {
          torso.rotation.set(0.32 * punch, 0.2, 0);
          rightArm.rotation.set(-2.1 * punch, 0.15, -0.1);
          leftArm.rotation.set(-1.75 * punch, -0.12, 0.15);
        }
      } else if (idx === 0) {
        // Nhịp 1: vung ngang phải -> trái
        const swingYaw = this.stateTimer < step.windup
          ? THREE.MathUtils.lerp(0, -1.15, wP)
          : THREE.MathUtils.lerp(-1.15, 1.15, aP);
        torso.rotation.set(0.16, swingYaw * 0.7, 0);
        rightArm.rotation.set(-1.25, swingYaw * 0.5, -1.1);
        leftArm.rotation.set(-0.6, 0.5, 0.25);
      } else if (idx === 1) {
        // Nhịp 2: chém ngược trái -> phải
        const swingYaw = this.stateTimer < step.windup
          ? THREE.MathUtils.lerp(0.95, 1.25, wP)
          : THREE.MathUtils.lerp(1.25, -1.15, aP);
        torso.rotation.set(0.18, swingYaw * 0.7, 0);
        rightArm.rotation.set(-1.18, swingYaw * 0.45, 0.9);
        leftArm.rotation.set(-0.5, -0.4, 0.2);
      } else {
        // Nhịp 3: giơ cao bổ thẳng xuống mạnh
        if (this.stateTimer < step.windup) {
          torso.rotation.set(-0.28 * wP, 0, 0);
          rightArm.rotation.set(-2.65 * wP, 0, -0.15);
          leftArm.rotation.set(-2.15 * wP, 0, 0.28);
        } else {
          const smash = 1 - Math.pow(1 - aP, 3);
          torso.rotation.set(THREE.MathUtils.lerp(-0.28, 0.48, smash), 0, 0);
          rightArm.rotation.set(THREE.MathUtils.lerp(-2.65, -0.35, smash), 0, -0.05);
          leftArm.rotation.set(THREE.MathUtils.lerp(-2.15, -0.25, smash), 0, 0.12);
        }
      }
      leftLeg.rotation.x = 0.28 * (1 - p * 0.4);
      rightLeg.rotation.x = -0.32 * (1 - p * 0.4);
    } else if (this.state === 'parry') {
      leftLeg.rotation.x = 0.25;
      rightLeg.rotation.x = -0.32;
      torso.rotation.set(0.14, -0.32, 0);
      rightArm.rotation.set(-1.35, 0.72, -0.58);
      leftArm.rotation.set(-0.95, 0.48, 0.35);
    } else if (this.state === 'hit') {
      torso.rotation.set(-0.28, 0.2, 0.12);
      rightArm.rotation.set(0.25, 0, -0.3);
      leftArm.rotation.set(0.2, 0, 0.25);
    } else {
      // Idle thở nhẹ
      const breath = Math.sin(performance.now() * 0.0028);
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      leftArm.rotation.x = breath * 0.05;
      rightArm.rotation.set(-0.25 + breath * 0.05, 0, -0.22);
      torso.rotation.set(0.04 + breath * 0.025, -0.12, 0);
    }

    // Áo choàng đung đưa theo vận tốc & gió nhẹ
    const wind = Math.sin(performance.now() * 0.0045) * 0.08;
    const speedLift = Math.min(1.05, speed * 0.095);
    const waveFreq = performance.now() * (0.006 + speed * 0.0012);
    for (let i = 0; i < this.capeSegments.length; i++) {
      const target =
        (i === 0 ? 0.18 + speedLift : 0.06 + speedLift * 0.18) +
        Math.sin(waveFreq - i * 0.85) * (0.06 + speed * 0.015) +
        wind * 0.45;
      const k = 1 - Math.exp(-10 * Math.max(0.001, rawDt));
      this.capeAngles[i] += (target - this.capeAngles[i]) * k;
      this.capeSegments[i].rotation.x = this.capeAngles[i];
    }
  }

  updateCamera(camera, rawDt, bossPos, pillars, shakeOffset, shakeRoll, isTitle, lockOn = false) {
    if (isTitle) {
      // Góc máy xoay chậm điện ảnh phô diễn cả chiến binh lẫn Boss trên đấu trường hoàng hôn
      const t = performance.now() * 0.00014;
      const orbitAngle = Math.sin(t) * 0.42 + 0.38;
      const distTitle = 17.5;
      _camTargetPos.set(Math.sin(orbitAngle) * distTitle, 5.4, Math.cos(orbitAngle) * distTitle + 1.5);
      _camLookTarget.set(0, 2.35, -1.8);
      const k = 1 - Math.exp(-3.5 * rawDt);
      this.camPos.lerp(_camTargetPos, k);
      this.camLook.lerp(_camLookTarget, k);
      camera.position.copy(this.camPos);
      camera.lookAt(this.camLook);
      return;
    }

    const isPortrait = camera.aspect < 0.85;
    const isLocked = Boolean(lockOn && bossPos && bossPos.state !== 'DEAD');
    if (isLocked) {
      const dx = this.x - bossPos.x;
      const dz = this.z - bossPos.z;
      const desiredYaw = Math.atan2(dx, dz);
      this.camTargetYaw = desiredYaw;
      this.camYaw = dampAngle(this.camYaw, desiredYaw, CAMERA.dampLock, rawDt);
      const targetPitch = isPortrait ? 0.16 : 0.15;
      this.camTargetPitch = targetPitch;
      this.camPitch += (targetPitch - this.camPitch) * (1 - Math.exp(-CAMERA.dampLock * rawDt));
    } else {
      const kr = 1 - Math.exp(-CAMERA.dampRot * rawDt);
      this.camYaw = dampAngle(this.camYaw, this.camTargetYaw, CAMERA.dampRot, rawDt);
      this.camPitch += (this.camTargetPitch - this.camPitch) * kr;
    }

    // Trục camera qua vai phải (giảm lệch ngang trên màn dọc để nhân vật nằm gọn trên vùng nút)
    const aspectScale = isPortrait ? 0.15 : camera.aspect < 1.15 ? 0.6 : 1.0;
    const effectiveShoulder = CAMERA.shoulderOffset * aspectScale;
    const rx = Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);
    const fx = -Math.sin(this.camYaw);
    const fz = -Math.cos(this.camYaw);

    const pivotX = this.x + rx * effectiveShoulder;
    const pivotY = CAMERA.heightOffset;
    const pivotZ = this.z + rz * effectiveShoulder;

    const isDashing = this.state === 'skill' || this.state === 'dash';
    const portraitBoost = isPortrait ? 1.85 : 0;
    const dist = CAMERA.distance + portraitBoost + (isDashing ? 0.65 : this.isSprinting ? 0.35 : 0);
    const cp = Math.cos(this.camPitch);
    const sp = Math.sin(this.camPitch);

    let desiredX = pivotX + Math.sin(this.camYaw) * cp * dist;
    let desiredY = pivotY + sp * dist;
    let desiredZ = pivotZ + Math.cos(this.camYaw) * cp * dist;

    // Tự kéo gần và nâng nhẹ khi sát cột đá hoặc mép đấu trường
    const pullT = cameraPullInFraction(this.x, this.z, desiredX, desiredZ, pillars, ARENA.radius - 0.45, 0.55);
    if (pullT < 0.999) {
      desiredX = THREE.MathUtils.lerp(pivotX, desiredX, pullT);
      desiredZ = THREE.MathUtils.lerp(pivotZ, desiredZ, pullT);
      desiredY += (1 - pullT) * 0.72;
    }
    if (desiredY < ARENA.cameraMinHeight) {
      desiredY = ARENA.cameraMinHeight;
    }
    _camTargetPos.set(desiredX, desiredY, desiredZ);

    // Điểm nhìn phía trước nhân vật theo hướng yaw/pitch, hoặc xuyên qua vai vào ngực boss khi khóa
    if (isLocked) {
      const lookY = isPortrait ? 0.25 : 0.8;
      _camLookTarget.set(bossPos.x, lookY, bossPos.z);
    } else {
      _camLookTarget.set(
        pivotX + fx * cp * CAMERA.lookAheadDist,
        Math.max(isPortrait ? 0.2 : 0.45, CAMERA.lookHeight - sp * CAMERA.lookAheadDist),
        pivotZ + fz * cp * CAMERA.lookAheadDist,
      );
    }

    const kp = 1 - Math.exp(-CAMERA.dampPos * rawDt);
    this.camPos.lerp(_camTargetPos, kp);
    this.camLook.lerp(_camLookTarget, kp);

    if (this.camPos.y < ARENA.cameraMinHeight) {
      this.camPos.y = ARENA.cameraMinHeight;
    }

    camera.position.set(
      this.camPos.x + shakeOffset.x,
      Math.max(ARENA.cameraMinHeight, this.camPos.y + shakeOffset.y),
      this.camPos.z + shakeOffset.z,
    );
    camera.lookAt(this.camLook);
    if (Math.abs(shakeRoll) > 0.0001) {
      camera.rotation.z += shakeRoll;
    }

    const targetFov = isDashing ? CAMERA.fovDash : this.isSprinting ? CAMERA.fovSprint : CAMERA.fovNormal;
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-10 * rawDt));
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}

import * as THREE from 'three';
import {
  ARENA,
  BOSS,
  CAMERA,
  DEMON_MOON,
  DEV_SWORD,
  FRUIT_BY_ID,
  GRAPHICS,
  PLAYER,
  SKIN_BY_ID,
  SWORD_BY_ID,
  computeBlessingEffects,
  computeDemonMoonComboDamage,
  computeDemonMoonSkillDamage,
  computeFruitSkillDamage,
  computePlayerStats,
  computeSwordComboDamage,
} from './config.js';
import { cameraPullInFraction, createSlashArcTextures, resolveCircleObstacles } from './combat.js';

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

function createBladeAuraTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  // Canvas Y=128 là v=0 (sát trên tsuba/habaki), Y=0 là v=1 (mũi kiếm)
  // Giữ sáng đều xuyên suốt 100% chiều dài lưỡi kiếm, chỉ vuốt mềm nhẹ ở sát gốc và chóp mũi
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  g.addColorStop(0.05, 'rgba(255, 255, 255, 0.88)');
  g.addColorStop(0.18, 'rgba(255, 255, 255, 0.98)');
  g.addColorStop(0.84, 'rgba(255, 255, 255, 0.98)');
  g.addColorStop(0.95, 'rgba(255, 255, 255, 0.86)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createEnmaArcBranchGeometry(radius, arcRad, segs, offsetR = 0.08, seed = 0) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const ang = (t - 0.5) * arcRad;
    const jag = Math.sin(t * Math.PI) * ((i % 2 === 0 ? 1 : -1) * (0.16 + ((i + seed) % 3) * 0.05));
    const r = radius + offsetR + jag;
    const y = Math.sin(t * Math.PI) * ((i % 3 === 0 ? 0.14 : -0.1));
    pts.push(new THREE.Vector3(Math.sin(ang) * r, y, Math.cos(ang) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, 0.048, 5, false);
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

function createExtrudedShape(points, depth, bevelSize = 0.025, bevelThickness = 0.03, bevelSegments = 2) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelSize,
    bevelThickness,
    bevelSegments,
    curveSegments: 6,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function createPauldronArcGeometry(outerR, thickness, height, arcRad) {
  const pts = [
    new THREE.Vector2(outerR - thickness, -height * 0.5),
    new THREE.Vector2(outerR, -height * 0.44),
    new THREE.Vector2(outerR * 1.05, 0.04 * height),
    new THREE.Vector2(outerR * 0.88, height * 0.48),
    new THREE.Vector2(outerR * 0.54, height * 0.58),
    new THREE.Vector2(outerR * 0.48, height * 0.42),
    new THREE.Vector2(outerR - thickness, 0),
    new THREE.Vector2(outerR - thickness, -height * 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 10, -arcRad / 2, arcRad);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedKatanaBladeGeometry(length = 1.98, width = 0.145, curve = 0.18, depth = 0.024) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.46, 0.0);
  shape.quadraticCurveTo(-width * 0.42 + curve * 0.46, length * 0.52, curve - width * 0.2, length * 0.9);
  shape.lineTo(curve + width * 0.12, length + 0.14);
  shape.quadraticCurveTo(width * 0.56 + curve * 0.48, length * 0.54, width * 0.48, 0.0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedKatanaEdgeGeometry(length = 1.95, width = 0.145, curve = 0.18, depth = 0.032) {
  const shape = new THREE.Shape();
  shape.moveTo(width * 0.18, 0.025);
  shape.quadraticCurveTo(width * 0.34 + curve * 0.46, length * 0.53, curve + width * 0.02, length * 0.93);
  shape.lineTo(curve + width * 0.12, length + 0.14);
  shape.quadraticCurveTo(width * 0.58 + curve * 0.48, length * 0.54, width * 0.5, 0.025);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

function normalizeAuraGeometryUVs(geo, yMin, yMax) {
  const pos = geo.getAttribute('position');
  const uv = geo.getAttribute('uv');
  if (!pos || !uv) return geo;
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  const minY = yMin !== undefined ? yMin : box.min.y;
  const maxY = yMax !== undefined ? yMax : box.max.y;
  const spanY = Math.max(1e-4, maxY - minY);
  const spanZ = Math.max(1e-4, box.max.z - box.min.z);
  for (let i = 0; i < pos.count; i++) {
    const v = Math.max(0, Math.min(1, (pos.getY(i) - minY) / spanY));
    const u = Math.max(0, Math.min(1, (pos.getZ(i) - box.min.z) / spanZ));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function createCurvedKatanaAuraGeometry(
  length = 1.98,
  width = 0.145,
  curve = 0.18,
  depth = 0.024,
  widthPad = 0.055,
  depthPad = 0.028,
  yBase = 0.025,
  tipPad = 0.025,
) {
  // Mở rộng đều quanh đúng đường cong tâm lưỡi kiếm để không bị lệch trục khi scale
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.46 - widthPad * 0.85, yBase);
  shape.quadraticCurveTo(
    -width * 0.42 + curve * 0.46 - widthPad * 0.78,
    length * 0.52,
    curve - width * 0.2 - widthPad * 0.65,
    length * 0.9,
  );
  shape.lineTo(curve + width * 0.12 + widthPad * 0.18, length + 0.14 + tipPad);
  shape.quadraticCurveTo(
    width * 0.56 + curve * 0.48 + widthPad * 0.92,
    length * 0.54,
    width * 0.48 + widthPad * 0.92,
    yBase,
  );
  shape.closePath();

  const auraDepth = depth + depthPad * 2;
  const bevel = 0.012 + depthPad * 0.35;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: auraDepth,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -auraDepth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  normalizeAuraGeometryUVs(geo, geo.boundingBox.min.y, geo.boundingBox.max.y);
  geo.computeVertexNormals();
  return geo;
}

function createCurvedScabbardGeometry(length = 1.84, width = 0.17, curve = 0.16, depth = 0.055) {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.52, 0.0);
  shape.quadraticCurveTo(-width * 0.5 + curve * 0.46, length * 0.52, curve - width * 0.44, length);
  shape.lineTo(curve + width * 0.44, length);
  shape.quadraticCurveTo(width * 0.5 + curve * 0.46, length * 0.52, width * 0.52, 0.0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.015,
    bevelThickness: 0.018,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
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
    const baseStats = computePlayerStats(1, null);
    this.stageId = 1;
    this.activeBlessing = null;
    this.blessingEffects = computeBlessingEffects(null);
    this.stageDamageMul = baseStats.damageMul || 1.0;
    this.meleeLevel = 1;
    this.swordLevel = 1;
    this.maxHp = baseStats.maxHp;
    this.hp = baseStats.maxHp;
    this.stamina = baseStats.maxStamina;
    this.maxStamina = baseStats.maxStamina;
    this.staminaRegenRate = baseStats.staminaRegen;
    this.comboBonus = baseStats.comboBonus;
    this.brawlerDamage = baseStats.brawlerDamage;
    this.skillDamage = baseStats.skillDamage;
    this.parryDamage = baseStats.parryDamage;
    this.equippedSlot = 'sword'; // 'sword' | 'brawler' | 'fruit' | 'dev_sword'
    this.lastWeaponSlot = 'sword'; // 'sword' | 'brawler' | 'dev_sword'
    this.lastRealWeaponSlot = 'sword'; // 'sword' | 'brawler'
    this.weaponHidden = false;
    this.devMode = false;
    this.equippedSwordId = 'rune';
    this.equippedFruitId = null;
    this.hasDemonMoonStyle = false;
    this.equippedSkinId = 'knight';
    this.skinSpec = SKIN_BY_ID.knight;
    this.knightMeshes = [];
    this._collectingKnightMeshes = false;
    this.skinMeshes = [];
    this.skinGeos = [];
    this.skinMats = [];
    this.skinTexs = [];
    this.skinMatEntries = [];
    this.skinSwayParts = [];
    this.skinAuraPool = [];
    this.skinAuraGroup = new THREE.Group();
    this.group.add(this.skinAuraGroup);
    this.vfx = null;
    this.particles = null;
    this.combat = null;
    this.onBloomPulse = null;
    this.brawlerGlows = [];
    this.demonWristAuras = [];
    this.swordTsubas = {};
    this.boundsClampFn = null;
    this.boundsCameraPullFn = null;
    this.firstPerson = false;
    this.firstPersonClampFn = null;
    this.staminaRegenTimer = 0;
    this.staminaFlashTimer = 0;
    this.isSprinting = false;

    this.state = 'idle'; // idle | run | attack1 | attack2 | attack3 | skill | fruit_cast | fruit_dash | demon_z | demon_x | dash | parry | hit | dead
    this.stateTimer = 0;
    this.attackIndex = 0;
    this.comboResetTimer = 0;
    this.hitRegistered = false;
    this.hit3SpecialTriggered = false;
    this.hit3MoonWaveTriggered = false;
    this.attackSwingDir = { x: 0, z: -1 };
    this.attackOrigin = { x: 0, z: 0 };

    // Input buffer
    this.bufferedAction = null; // 'attack' | 'dash' | 'skill' | 'parry' | 'fruit_z' | 'fruit_x' | null
    this.bufferTimer = 0;

    // Dash / skill / fruit / demon moon / parry / i-frames
    this.dashCooldown = 0;
    this.skillCooldown = 0;
    this.fruitCooldownZ = 0;
    this.fruitCooldownX = 0;
    this.fruitCooldownZMax = 3.5;
    this.fruitCooldownXMax = 5.0;
    this.demonCooldownZ = 0;
    this.demonCooldownX = 0;
    this.demonCooldownZMax = DEMON_MOON.z.cooldown;
    this.demonCooldownXMax = DEMON_MOON.x.cooldown;
    this.demonZState = null;
    this.demonXState = null;
    this.activeFruitCast = null;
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
    this.locomotionBlend = 0;
    this.swordIdleBaseX = Math.PI / 2 - 0.12;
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
    if (this._collectingKnightMeshes) {
      this.knightMeshes.push(mesh);
    }
    return mesh;
  }

  _buildModel() {
    this._collectingKnightMeshes = true;
    // Giáp hiệp sĩ vát cạnh sắc nét dưới nắng trưa (tuyệt đối không dùng BoxGeometry)
    const steel = this._regMat(
      { color: 0xa2adbc, roughness: 0.28, metalness: 0.82, envMapIntensity: 0.65 },
      { color: 0xb8c2d0 },
    );
    const darkArmor = this._regMat(
      { color: 0x28303c, roughness: 0.56, metalness: 0.4, envMapIntensity: 0.42 },
      { color: 0x3d4758 },
    );
    const goldTrim = this._regMat(
      { color: 0xd9a742, roughness: 0.26, metalness: 0.88, envMapIntensity: 0.78 },
      { color: 0xecc062 },
    );
    const capeMat = this._regMat(
      { color: 0x8e1920, roughness: 0.92, metalness: 0.0, envMapIntensity: 0.16, side: THREE.DoubleSide },
      { color: 0xa3232a, side: THREE.DoubleSide },
    );
    const visorMat = this._regMat(
      { color: 0xdcf4ff, emissive: 0x38bdf8, emissiveIntensity: 2.1, toneMapped: false, roughness: 0.16, metalness: 0.15 },
      { color: 0xbcebff, emissive: 0x1ea1e6, emissiveIntensity: 1.15 },
    );
    this.visorMat = visorMat;

    const bladeSteel = this._regMat(
      { color: 0xe2e8f0, roughness: 0.14, metalness: 0.94, envMapIntensity: 0.88 },
      { color: 0xe8edf4 },
    );
    this.bladeBodyMat = bladeSteel;
    const bladeEdge = this._regMat(
      { color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 1.55, toneMapped: false, roughness: 0.16, metalness: 0.55 },
      { color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.85 },
    );
    this.bladeEdgeMat = bladeEdge;
    const swordTrimMat = this._regMat(
      { color: 0xd9a742, roughness: 0.24, metalness: 0.9, envMapIntensity: 0.8 },
      { color: 0xecc062 },
    );
    this.swordTrimMat = swordTrimMat;
    const scabbardMat = this._regMat(
      { color: 0x1e293b, roughness: 0.42, metalness: 0.52, envMapIntensity: 0.45 },
      { color: 0x334155 },
    );
    this.scabbardMat = scabbardMat;

    // Chân trái & chân phải thuôn vát cạnh (khớp cầu + khiên gối nhọn + giáp ống chân + mũi giày vát)
    const hipJointGeo = new THREE.SphereGeometry(0.135, 8, 6);
    const thighGeo = new THREE.CylinderGeometry(0.135, 0.11, 0.42, 8);
    const kneeJointGeo = new THREE.SphereGeometry(0.115, 8, 6);
    const kneeShieldGeo = createExtrudedShape(
      [[0, 0.11], [0.1, 0.02], [0.07, -0.09], [0, -0.14], [-0.07, -0.09], [-0.1, 0.02]],
      0.06,
      0.015,
      0.02,
      1,
    );
    const shinGeo = new THREE.CylinderGeometry(0.12, 0.105, 0.36, 8);
    const bootGeo = createExtrudedShape(
      [[-0.12, -0.08], [0.12, -0.08], [0.1, 0.14], [0, 0.19], [-0.1, 0.14]],
      0.28,
      0.025,
      0.025,
      1,
    );
    bootGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.195, 0.82, 0);
      this._addMesh(legPivot, hipJointGeo, darkArmor);
      const thigh = this._addMesh(legPivot, thighGeo, darkArmor);
      thigh.position.y = -0.21;
      const kneeBall = this._addMesh(legPivot, kneeJointGeo, darkArmor);
      kneeBall.position.set(0, -0.4, 0.01);
      const kneeShield = this._addMesh(legPivot, kneeShieldGeo, goldTrim);
      kneeShield.position.set(0, -0.39, 0.13);
      const shin = this._addMesh(legPivot, shinGeo, steel);
      shin.position.set(0, -0.58, 0.01);
      const boot = this._addMesh(legPivot, bootGeo, steel);
      boot.position.set(0, -0.74, 0.07);
      this.bodyGroup.add(legPivot);
      if (side < 0) this.parts.leftLeg = legPivot;
      else this.parts.rightLeg = legPivot;
    }

    // Hông chữ V vát cạnh & thắt lưng khóa kim cương
    const waistGeo = createExtrudedShape(
      [[-0.33, 0.14], [0.33, 0.14], [0.25, -0.12], [0, -0.2], [-0.25, -0.12]],
      0.34,
      0.03,
      0.03,
      1,
    );
    const waist = this._addMesh(this.bodyGroup, waistGeo, darkArmor);
    waist.position.y = 0.92;
    const belt = this._addMesh(this.bodyGroup, new THREE.CylinderGeometry(0.35, 0.33, 0.095, 10), goldTrim);
    belt.scale.set(1.06, 1.0, 0.72);
    belt.position.y = 0.96;
    const buckle = this._addMesh(
      this.bodyGroup,
      createExtrudedShape([[0, 0.08], [0.09, 0], [0, -0.08], [-0.09, 0]], 0.045, 0.012, 0.012, 1),
      goldTrim,
    );
    buckle.position.set(0, 0.96, 0.24);

    // Thân trên hình chữ V thuôn xuống eo
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 1.02;
    this.bodyGroup.add(torsoPivot);
    this.parts.torso = torsoPivot;

    const chestGeo = createExtrudedShape(
      [
        [-0.39, 0.62],
        [-0.2, 0.68],
        [0.2, 0.68],
        [0.39, 0.62],
        [0.33, 0.32],
        [0.24, 0.02],
        [0, -0.05],
        [-0.24, 0.02],
        [-0.33, 0.32],
      ],
      0.34,
      0.045,
      0.05,
      2,
    );
    this._addMesh(torsoPivot, chestGeo, steel);

    const breastTrimGeo = createExtrudedShape(
      [[-0.28, 0.16], [0.28, 0.16], [0.18, -0.14], [0, -0.22], [-0.18, -0.14]],
      0.09,
      0.02,
      0.025,
      1,
    );
    const breastTrim = this._addMesh(torsoPivot, breastTrimGeo, goldTrim);
    breastTrim.position.set(0, 0.39, 0.2);

    const backPlate = this._addMesh(
      torsoPivot,
      createExtrudedShape([[-0.22, 0.24], [0.22, 0.24], [0.14, -0.22], [0, -0.28], [-0.14, -0.22]], 0.08, 0.02, 0.02, 1),
      darkArmor,
    );
    backPlate.position.set(0, 0.34, -0.2);

    const collar = this._addMesh(torsoPivot, new THREE.CylinderGeometry(0.18, 0.24, 0.09, 8), goldTrim);
    collar.scale.set(1.12, 1, 0.9);
    collar.position.y = 0.66;
    const neck = this._addMesh(torsoPivot, new THREE.CylinderGeometry(0.13, 0.16, 0.14, 8), darkArmor);
    neck.position.y = 0.7;

    // Mũ giáp hiệp sĩ vát cạnh + mào cong + khe mắt chữ V phát sáng
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.92;
    torsoPivot.add(headGroup);
    this.parts.head = headGroup;

    const helmGeo = createExtrudedShape(
      [[-0.18, 0.21], [0.18, 0.21], [0.21, 0.02], [0.15, -0.19], [0, -0.25], [-0.15, -0.19], [-0.21, 0.02]],
      0.32,
      0.035,
      0.04,
      2,
    );
    this._addMesh(headGroup, helmGeo, steel);

    const cheekGeo = createExtrudedShape(
      [[-0.2, 0.06], [0.2, 0.06], [0.14, -0.12], [0, -0.16], [-0.14, -0.12]],
      0.24,
      0.025,
      0.025,
      1,
    );
    const cheek = this._addMesh(headGroup, cheekGeo, darkArmor);
    cheek.position.set(0, -0.09, 0.05);

    const crestGeo = createExtrudedShape(
      [[0, 0], [0.22, 0.12], [0.06, 0.24], [-0.24, 0.18], [-0.24, 0.02]],
      0.05,
      0.015,
      0.015,
      1,
    );
    crestGeo.rotateY(Math.PI / 2);
    const crest = this._addMesh(headGroup, crestGeo, goldTrim);
    crest.position.set(0, 0.18, -0.01);

    const visorGeo = createExtrudedShape(
      [[-0.15, 0.035], [0.15, 0.035], [0.12, -0.028], [0, -0.042], [-0.12, -0.028]],
      0.05,
      0.008,
      0.008,
      1,
    );
    const visor = this._addMesh(headGroup, visorGeo, visorMat, false, false);
    visor.position.set(0, 0.045, 0.19);

    // Giáp vai cong 2 tầng LatheGeometry + viền vàng đồng
    const pTopGeo = createPauldronArcGeometry(0.28, 0.055, 0.22, Math.PI * 0.9);
    const pLowGeo = createPauldronArcGeometry(0.25, 0.045, 0.15, Math.PI * 0.85);
    const pTrimGeo = new THREE.TorusGeometry(0.23, 0.02, 5, 10, Math.PI * 0.86);
    for (const side of [-1, 1]) {
      const pGrp = new THREE.Group();
      pGrp.position.set(side * 0.44, 0.56, 0);
      pGrp.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      pGrp.rotation.x = 0.24;
      const topP = this._addMesh(pGrp, pTopGeo, steel);
      topP.position.y = 0.04;
      const lowP = this._addMesh(pGrp, pLowGeo, darkArmor);
      lowP.position.y = -0.1;
      const rim = this._addMesh(pGrp, pTrimGeo, goldTrim);
      rim.rotation.x = Math.PI / 2;
      rim.rotation.z = -Math.PI * 0.43;
      rim.position.y = -0.05;
      torsoPivot.add(pGrp);
    }

    // Áo choàng 4 đốt vát cạnh đung đưa theo vận tốc
    const capeRoot = new THREE.Group();
    capeRoot.position.set(0, 0.58, -0.22);
    torsoPivot.add(capeRoot);
    let parentSeg = capeRoot;
    const segLen = 0.32;
    for (let i = 0; i < 4; i++) {
      const segPivot = new THREE.Group();
      if (i > 0) segPivot.position.set(0, -segLen, 0);
      const wTop = 0.26 + i * 0.028;
      const wBot = 0.29 + i * 0.032;
      const segGeo = i === 3
        ? createExtrudedShape(
            [[-wTop, 0], [wTop, 0], [wBot, -segLen], [wBot * 0.35, -segLen * 0.78], [0, -segLen * 1.12], [-wBot * 0.35, -segLen * 0.78], [-wBot, -segLen]],
            0.032,
            0.008,
            0.01,
            1,
          )
        : createExtrudedShape(
            [[-wTop, 0], [wTop, 0], [wBot, -segLen - 0.02], [-wBot, -segLen - 0.02]],
            0.032,
            0.008,
            0.01,
            1,
          );
      this._addMesh(segPivot, segGeo, capeMat, true, false);
      parentSeg.add(segPivot);
      this.capeSegments.push(segPivot);
      parentSeg = segPivot;
    }

    // Tay trái & tay phải thuôn gọn có khớp cầu vai/khuỷu + găng tay chiến đấu
    const shoulderSphGeo = new THREE.SphereGeometry(0.12, 8, 6);
    const upperArmGeo = new THREE.CylinderGeometry(0.105, 0.088, 0.26, 8);
    const elbowSphGeo = new THREE.SphereGeometry(0.092, 8, 6);
    const gauntGeo = new THREE.CylinderGeometry(0.108, 0.095, 0.26, 8);
    const fistGeo = new THREE.IcosahedronGeometry(0.088, 0);
    const knuckleRingGeo = new THREE.TorusGeometry(0.145, 0.028, 6, 16);
    knuckleRingGeo.rotateX(Math.PI / 2);
    const knuckleGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const demonCuffGeo = new THREE.CylinderGeometry(0.118, 0.104, 0.25, 8);
    const demonRuneBandGeo = new THREE.TorusGeometry(0.123, 0.015, 6, 16);
    demonRuneBandGeo.rotateX(Math.PI / 2);
    const demonFistAuraGeo = new THREE.TorusGeometry(0.165, 0.022, 6, 16);
    demonFistAuraGeo.rotateX(Math.PI / 2);
    const demonCuffMat = new THREE.MeshBasicMaterial({ color: 0x160a10 });
    const demonCrimsonBandMat = new THREE.MeshBasicMaterial({
      color: DEMON_MOON.palette.crimson,
      transparent: true,
      opacity: 0.94,
    });
    const demonSilverAuraMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(DEMON_MOON.palette.silver).multiplyScalar(1.35),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const buildArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.5, 0.5, 0);
      this._addMesh(arm, shoulderSphGeo, darkArmor);
      const upper = this._addMesh(arm, upperArmGeo, darkArmor);
      upper.position.y = -0.14;
      const elbow = this._addMesh(arm, elbowSphGeo, goldTrim);
      elbow.position.y = -0.28;
      const gaunt = this._addMesh(arm, gauntGeo, steel);
      gaunt.position.y = -0.42;
      const fist = this._addMesh(arm, fistGeo, darkArmor);
      fist.position.y = -0.56;
      const glow = new THREE.Mesh(knuckleRingGeo, knuckleGlowMat);
      glow.position.y = -0.57;
      glow.visible = false;
      arm.add(glow);
      this.brawlerGlows.push(glow);

      // Băng cổ tay đen-đỏ ấn ký & vòng khí Quỷ Nguyệt (hiện ở cả đồ họa Thấp và Cao)
      const demonGrp = new THREE.Group();
      const cuff = new THREE.Mesh(demonCuffGeo, demonCuffMat);
      cuff.position.y = -0.43;
      const band1 = new THREE.Mesh(demonRuneBandGeo, demonCrimsonBandMat);
      band1.position.y = -0.35;
      const band2 = new THREE.Mesh(demonRuneBandGeo, demonCrimsonBandMat);
      band2.position.y = -0.49;
      const fistRing = new THREE.Mesh(demonFistAuraGeo, demonSilverAuraMat);
      fistRing.position.y = -0.57;
      demonGrp.add(cuff, band1, band2, fistRing);
      demonGrp.visible = false;
      arm.add(demonGrp);
      this.demonWristAuras.push({ grp: demonGrp, fistRing, bandMat: demonCrimsonBandMat, auraMat: demonSilverAuraMat });

      torsoPivot.add(arm);
      return arm;
    };

    this.parts.leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    this.parts.rightArm = rightArm;
    this._collectingKnightMeshes = false;

    // Katana cong vát cạnh + chuôi tiện tròn + 5 chắn tsuba hoán đổi + vỏ bao kiếm đeo hông
    const swordPivot = new THREE.Group();
    swordPivot.position.set(0, -0.54, 0.08);
    swordPivot.rotation.x = Math.PI / 2 - 0.12;
    rightArm.add(swordPivot);
    this.parts.sword = swordPivot;

    const tsukaPts = [
      new THREE.Vector2(0.0, -0.46),
      new THREE.Vector2(0.065, -0.42),
      new THREE.Vector2(0.042, -0.35),
      new THREE.Vector2(0.036, 0.0),
      new THREE.Vector2(0.052, 0.12),
      new THREE.Vector2(0.0, 0.13),
    ];
    this._addMesh(swordPivot, new THREE.LatheGeometry(tsukaPts, 8), darkArmor);
    const pommel = this._addMesh(swordPivot, new THREE.OctahedronGeometry(0.068, 0), swordTrimMat);
    pommel.position.y = -0.46;
    const habaki = this._addMesh(swordPivot, new THREE.CylinderGeometry(0.064, 0.072, 0.07, 8), swordTrimMat);
    habaki.scale.set(1.25, 1, 0.72);
    habaki.position.y = 0.16;

    // 5 chắn kiếm (Tsuba) theo từng thanh kiếm
    const makeTsubaGroup = () => {
      const g = new THREE.Group();
      g.position.y = 0.13;
      g.visible = false;
      swordPivot.add(g);
      return g;
    };

    // 1. Cổ Ngữ (rune): chắn thoi vát cạnh + vòng nhỏ
    const tRune = makeTsubaGroup();
    this._addMesh(tRune, createExtrudedShape([[-0.22, 0.02], [0, 0.055], [0.22, 0.02], [0.16, -0.02], [0, -0.045], [-0.16, -0.02]], 0.08, 0.01, 0.01, 1), swordTrimMat);
    tRune.visible = true;
    this.swordTsubas.rune = tRune;

    // 2. Wado: chắn tròn đơn giản tinh gọn
    const tWado = makeTsubaGroup();
    this._addMesh(tWado, new THREE.CylinderGeometry(0.16, 0.16, 0.032, 16), swordTrimMat);
    this.swordTsubas.wado = tWado;

    // 3. Sandai: chắn chữ thập khuyết răng quỷ
    const tSandai = makeTsubaGroup();
    const sandaiRing = this._addMesh(tSandai, new THREE.TorusGeometry(0.145, 0.024, 6, 12), swordTrimMat);
    sandaiRing.rotation.x = Math.PI / 2;
    this._addMesh(tSandai, createExtrudedShape([[-0.2, 0.035], [0.2, 0.035], [0.14, -0.035], [-0.14, -0.035]], 0.22, 0.008, 0.008, 1), swordTrimMat);
    this.swordTsubas.sandai = tSandai;

    // 4. Shusui: chắn hoa cúc 8 cánh hắc đao
    const tShusui = makeTsubaGroup();
    this._addMesh(tShusui, new THREE.CylinderGeometry(0.175, 0.175, 0.034, 8), swordTrimMat);
    const shuRing = this._addMesh(tShusui, new THREE.TorusGeometry(0.13, 0.018, 5, 8), bladeEdge, false, false);
    shuRing.rotation.x = Math.PI / 2;
    this.swordTsubas.shusui = tShusui;

    // 5. Enma: chắn 3 thùy hoa vàng lôi hỏa uy nghi
    const tEnma = makeTsubaGroup();
    const enmaRing = this._addMesh(tEnma, new THREE.TorusGeometry(0.175, 0.028, 6, 18), swordTrimMat);
    enmaRing.rotation.x = Math.PI / 2;
    const lobeGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.036, 10);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const lobe = this._addMesh(tEnma, lobeGeo, swordTrimMat);
      lobe.position.set(Math.sin(a) * 0.11, 0, Math.cos(a) * 0.11);
    }
    this.swordTsubas.enma = tEnma;

    // Lưỡi katana cong vát cạnh & sống mép phát sáng (khớp 100% từ trên habaki/tsuba tới mũi kiếm)
    const bladeBaseY = 0.17;
    const bladeLengthParam = 1.98;
    const bladeWidthParam = 0.145;
    const bladeCurveParam = 0.18;
    const bladeDepthParam = 0.024;
    const habakiTopLocalY = 0.025; // habaki ở y=0.16 cao 0.07 (đỉnh 0.195) => 0.195 - 0.17 = 0.025

    const katanaBladeGeo = createCurvedKatanaBladeGeometry(bladeLengthParam, bladeWidthParam, bladeCurveParam, bladeDepthParam);
    katanaBladeGeo.rotateY(Math.PI / 2);
    katanaBladeGeo.computeBoundingBox();
    const bladeBox = katanaBladeGeo.boundingBox;
    const bladeSpanLen = bladeBox.max.y - Math.max(bladeBox.min.y, habakiTopLocalY);
    this.swordBladeMetrics = {
      baseY: bladeBaseY,
      startLocalY: Math.max(bladeBox.min.y, habakiTopLocalY),
      endLocalY: bladeBox.max.y,
      length: bladeSpanLen,
      centerOffsetY: Math.max(bladeBox.min.y, habakiTopLocalY) + bladeSpanLen * 0.5,
    };
    const bladeBody = this._addMesh(swordPivot, katanaBladeGeo, bladeSteel);
    bladeBody.position.y = bladeBaseY;
    this.bladeMesh = bladeBody;

    const katanaEdgeGeo = createCurvedKatanaEdgeGeometry(bladeLengthParam, bladeWidthParam, bladeCurveParam, 0.032);
    katanaEdgeGeo.rotateY(Math.PI / 2);
    const runeCore = this._addMesh(swordPivot, katanaEdgeGeo, bladeEdge, false, false);
    runeCore.position.y = bladeBaseY;
    this.bladeEdgeMesh = runeCore;

    // Vỏ hào quang 2 lớp dựng theo đúng đường cong & chiều dài thật của lưỡi kiếm (UV chuẩn hóa [0,1] toàn thân)
    const bladeAuraTex = createBladeAuraTexture();
    const auraOuterGeo = createCurvedKatanaAuraGeometry(
      bladeLengthParam,
      bladeWidthParam,
      bladeCurveParam,
      bladeDepthParam,
      0.068,
      0.032,
      habakiTopLocalY,
      0.032,
    );
    const auraInnerGeo = createCurvedKatanaAuraGeometry(
      bladeLengthParam,
      bladeWidthParam,
      bladeCurveParam,
      bladeDepthParam,
      0.026,
      0.015,
      habakiTopLocalY,
      0.014,
    );

    this.bladeAuraGroup = new THREE.Group();
    this.bladeAuraGroup.position.y = bladeBaseY;
    this.bladeAuraOuterMat = new THREE.MeshBasicMaterial({
      map: bladeAuraTex,
      color: 0x0d9488,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.NormalBlending,
    });
    this.bladeAuraInnerMat = new THREE.MeshBasicMaterial({
      map: bladeAuraTex,
      color: new THREE.Color(0xa7f3d0).multiplyScalar(1.32),
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.bladeAuraOuter = new THREE.Mesh(auraOuterGeo, this.bladeAuraOuterMat);
    this.bladeAuraInner = new THREE.Mesh(auraInnerGeo, this.bladeAuraInnerMat);
    this.bladeAuraGroup.add(this.bladeAuraOuter, this.bladeAuraInner);
    swordPivot.add(this.bladeAuraGroup);

    // Vỏ bao kiếm cong đeo hông trái
    const scabbardPivot = new THREE.Group();
    scabbardPivot.position.set(-0.33, 0.88, -0.02);
    scabbardPivot.rotation.set(-1.12, 0.14, 0.22);
    this.bodyGroup.add(scabbardPivot);
    this.parts.scabbard = scabbardPivot;

    const scabbardGeo = createCurvedScabbardGeometry(1.86, 0.175, 0.16, 0.056);
    scabbardGeo.rotateY(Math.PI / 2);
    this._addMesh(scabbardPivot, scabbardGeo, scabbardMat);
    const scBandGeo = new THREE.TorusGeometry(0.11, 0.018, 5, 12);
    for (const bandY of [0.18, 0.92, 1.72]) {
      const b = this._addMesh(scabbardPivot, scBandGeo, swordTrimMat);
      b.rotation.x = Math.PI / 2;
      b.scale.set(0.65, 1.05, 1.0);
      b.position.set(0, bandY, bandY > 1.2 ? -0.1 : bandY > 0.5 ? -0.04 : 0);
    }
  }

  _getSlashTexSet(qualityKey) {
    const k = qualityKey === 'LOW' ? 'LOW' : 'HIGH';
    if (!this.slashTexSets[k]) {
      const sz = k === 'HIGH' ? GRAPHICS.HIGH.slashTexSize : GRAPHICS.LOW.slashTexSize;
      this.slashTexSets[k] = createSlashArcTextures(sz);
    }
    return this.slashTexSets[k];
  }

  _buildSlashArc() {
    this.slashGroup = new THREE.Group();
    this.slashGroup.position.y = 1.25;
    this.slashGroup.visible = false;
    this.group.add(this.slashGroup);

    this.slashTexSets = {};
    this.activeSlashQuality = 'HIGH';
    const texSet = this._getSlashTexSet('HIGH');

    const mapArcUV = (geo, rMin, rMax, arcRad) => {
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const pz = pos.getZ(i);
        const r = Math.hypot(px, pz);
        const ang = Math.atan2(px, pz);
        const u = THREE.MathUtils.clamp((ang + arcRad * 0.5) / arcRad, 0, 1);
        const v = THREE.MathUtils.clamp((r - rMin) / (rMax - rMin), 0, 1);
        uv.setXY(i, u, v);
      }
      uv.needsUpdate = true;
    };

    // Lớp 1 (trong cùng): Vệt khói xé gió tối màu (NormalBlending) giữ độ nổi khối trên đá sáng Màn 25
    const smokeArc = Math.PI * 0.94;
    const smokeGeo = createSlashArcGeometry(1.16, 3.28, smokeArc, 26);
    mapArcUV(smokeGeo, 1.16, 3.28, smokeArc);
    this.slashSmokeMat = new THREE.MeshBasicMaterial({
      map: texSet.smokeTex,
      color: 0x161b26,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.slashSmokeMesh = new THREE.Mesh(smokeGeo, this.slashSmokeMat);
    this.slashSmokeMesh.position.y = -0.02;
    this.slashGroup.add(this.slashSmokeMesh);

    // Lớp 2 (thân chính): Cung chém bão hòa cao có viền tối (NormalBlending, chống cháy trắng)
    const outerArc = Math.PI * 0.96;
    const outerGeo = createSlashArcGeometry(1.38, 3.6, outerArc, 30);
    mapArcUV(outerGeo, 1.38, 3.6, outerArc);
    this.slashMat = new THREE.MeshBasicMaterial({
      map: texSet.borderTex,
      color: 0x00bfa5,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.slashMesh = new THREE.Mesh(outerGeo, this.slashMat);
    this.slashGroup.add(this.slashMesh);

    // Lớp 3 (lõi sáng sắc nét): Dải lõi mảnh AdditiveBlending (giới hạn cường độ chống lóa)
    const coreArc = Math.PI * 0.9;
    const innerGeo = createSlashArcGeometry(2.26, 3.44, coreArc, 26);
    mapArcUV(innerGeo, 2.26, 3.44, coreArc);
    this.slashCoreMat = new THREE.MeshBasicMaterial({
      map: texSet.coreTex,
      color: new THREE.Color(0xffffff).multiplyScalar(1.42),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.slashCoreMesh = new THREE.Mesh(innerGeo, this.slashCoreMat);
    this.slashCoreMesh.position.y = 0.04;
    this.slashCoreMesh.rotation.x = 0.08;
    this.slashGroup.add(this.slashCoreMesh);

    // Lớp chữ cổ ngữ dọc cung chém cho Kiếm Cổ Ngữ
    const runeGeo = createSlashArcGeometry(1.82, 3.16, outerArc, 26);
    mapArcUV(runeGeo, 1.82, 3.16, outerArc);
    this.slashRuneMat = new THREE.MeshBasicMaterial({
      map: texSet.runeTex,
      color: new THREE.Color(0x5eead4).multiplyScalar(1.35),
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    this.slashRuneMesh = new THREE.Mesh(runeGeo, this.slashRuneMat);
    this.slashRuneMesh.position.y = 0.055;
    this.slashRuneMesh.visible = false;
    this.slashGroup.add(this.slashRuneMesh);

    // Nhánh sét 3D dọc cung chém cho Enma Lôi Hỏa (HIGH 18 segs / LOW 8 segs)
    this.enmaArcOuterMat = new THREE.MeshBasicMaterial({
      color: 0x7e22ce,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.enmaArcCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfef08a).multiplyScalar(1.55),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const buildEnmaGroup = (segs) => {
      const grp = new THREE.Group();
      const b1 = new THREE.Mesh(createEnmaArcBranchGeometry(2.95, Math.PI * 0.88, segs, 0.06, 0), this.enmaArcOuterMat);
      const b2 = new THREE.Mesh(createEnmaArcBranchGeometry(2.55, Math.PI * 0.82, segs, -0.05, 1), this.enmaArcCoreMat);
      grp.add(b1, b2);
      grp.position.y = 0.06;
      grp.visible = false;
      this.slashGroup.add(grp);
      return grp;
    };
    this.enmaArcHigh = buildEnmaGroup(GRAPHICS.HIGH.enmaTubeSegs);
    this.enmaArcLow = buildEnmaGroup(GRAPHICS.LOW.enmaTubeSegs);

    this.slashTimer = 0;
    this.slashDuration = 0.22;
    this.slashStartAngle = 0;
    this.slashEndAngle = 0;
    this.slashActiveSignature = 'rune';
    this.slashBorderMaxOpacity = 0.92;
    this.slashCoreMaxOpacity = 0.68;
    this.slashSmokeMaxOpacity = 0.56;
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
    const bladeGhostGeo = createCurvedKatanaBladeGeometry(1.9, 0.14, 0.16, 0.02);
    bladeGhostGeo.rotateY(Math.PI / 2);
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

  setParticles(particles) {
    this.particles = particles;
  }

  setCombat(combat) {
    this.combat = combat;
  }

  setBloomPulseCallback(cb) {
    this.onBloomPulse = cb || null;
  }

  _getRealSwordSpec() {
    return SWORD_BY_ID[this.equippedSwordId] || SWORD_BY_ID.rune;
  }

  _getSwordSpec() {
    return this._activeWeaponKind() === 'dev_sword' ? DEV_SWORD : this._getRealSwordSpec();
  }

  _applySwordVisuals(spec) {
    if (!spec) return;
    const applyPairColor = (entry, colorHex, emissiveHex = null, emissiveIntensity = null) => {
      if (!entry) return;
      entry.baseColor.setHex(colorHex);
      entry.std.color.setHex(colorHex);
      entry.low.color.setHex(colorHex);
      if (emissiveHex !== null) {
        entry.baseEmissive.setHex(emissiveHex);
        entry.baseEmissiveIntensity = emissiveIntensity;
        if (this.flashTimer <= 0) {
          entry.std.emissive.setHex(emissiveHex);
          entry.std.emissiveIntensity = emissiveIntensity;
          entry.low.emissive.setHex(emissiveHex);
          entry.low.emissiveIntensity = emissiveIntensity * 0.72;
        }
      }
    };
    applyPairColor(this.bladeBodyMat, spec.bladeColor);
    applyPairColor(this.bladeEdgeMat, spec.edgeColor, spec.edgeEmissive, spec.id === 'dev_sword' ? 1.85 : 1.55);
    applyPairColor(this.swordTrimMat, spec.tsubaColor);
    applyPairColor(this.scabbardMat, spec.scabbardColor);

    if (this.bladeAuraOuterMat) {
      this.bladeAuraOuterMat.color.setHex(spec.auraOuterColor || spec.edgeColor);
    }
    if (this.bladeAuraInnerMat) {
      this.bladeAuraInnerMat.color.setHex(spec.auraInnerColor || 0xffffff).multiplyScalar(1.32);
    }

    const tsubaKey = spec.id === 'dev_sword' ? 'enma' : spec.id;
    for (const [key, grp] of Object.entries(this.swordTsubas)) {
      if (grp) grp.visible = key === tsubaKey;
    }
  }

  setEquippedSword(swordId) {
    const id = swordId && SWORD_BY_ID[swordId] ? swordId : 'rune';
    this.equippedSwordId = id;
    if (this._activeWeaponKind() !== 'dev_sword') {
      this._applySwordVisuals(SWORD_BY_ID[id]);
    }
  }

  setDevMode(active) {
    this.devMode = Boolean(active);
    if (this.devMode) {
      this.hp = this.maxHp;
    } else if (this.equippedSlot === 'dev_sword') {
      this.setEquippedSlot(this.lastRealWeaponSlot || 'sword');
    }
  }

  setEquippedFruit(fruitId) {
    this.equippedFruitId = fruitId && FRUIT_BY_ID[fruitId] ? fruitId : null;
    const fruit = this.equippedFruitId ? FRUIT_BY_ID[this.equippedFruitId] : null;
    this.fruitCooldownZMax = fruit ? fruit.z.cooldown : 3.5;
    this.fruitCooldownXMax = fruit ? fruit.x.cooldown : 5.0;
    this.fruitCooldownZ = 0;
    this.fruitCooldownX = 0;
  }

  setDemonMoonStyle(unlocked) {
    this.hasDemonMoonStyle = Boolean(unlocked);
    this._syncWeaponHandsVisual();
  }

  setBoundsHandlers(clampFn, cameraPullFn = null) {
    this.boundsClampFn = clampFn || null;
    this.boundsCameraPullFn = cameraPullFn || null;
  }

  setFirstPersonMode(enabled, clampFn = null) {
    const next = Boolean(enabled);
    this.firstPersonClampFn = next ? (clampFn || null) : null;
    if (this.firstPerson === next) return;
    this.firstPerson = next;
    this.group.visible = !next;
    if (next) {
      this.camYaw = this.camTargetYaw;
      this.camTargetPitch = THREE.MathUtils.clamp(this.camTargetPitch, -0.72, 0.68);
      this.camPitch = this.camTargetPitch;
      const clamped = this.firstPersonClampFn ? this.firstPersonClampFn(this.x, this.z) : { x: this.x, z: this.z };
      this.camPos.set(clamped.x, CAMERA.firstPersonEyeHeight, clamped.z);
      this.currentFov = CAMERA.fovFirstPerson;
    } else {
      this.currentFov = CAMERA.fovNormal;
    }
  }

  _clampPos(x, z) {
    if (this.boundsClampFn) {
      return this.boundsClampFn(x, z);
    }
    const r = Math.hypot(x, z);
    if (r > ARENA.playerMaxRadius && r > 1e-5) {
      const s = ARENA.playerMaxRadius / r;
      return { x: x * s, z: z * s };
    }
    return { x, z };
  }

  _resolveTarget(bossOrTargets) {
    if (!bossOrTargets) return null;
    if (!Array.isArray(bossOrTargets)) {
      return bossOrTargets.state !== 'DEAD' && !bossOrTargets.dissolving ? bossOrTargets : null;
    }
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < bossOrTargets.length; i++) {
      const e = bossOrTargets[i];
      if (!e || e.state === 'DEAD' || e.dissolving) continue;
      const d = Math.hypot(e.x - this.x, e.z - this.z);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  _disposeSkin() {
    for (let i = 0; i < this.skinMeshes.length; i++) {
      const m = this.skinMeshes[i];
      if (m.parent) m.parent.remove(m);
    }
    for (let i = 0; i < this.skinGeos.length; i++) this.skinGeos[i].dispose();
    for (let i = 0; i < this.skinMats.length; i++) this.skinMats[i].dispose();
    for (let i = 0; i < this.skinTexs.length; i++) this.skinTexs[i].dispose();
    this.skinMeshes = [];
    this.skinGeos = [];
    this.skinMats = [];
    this.skinTexs = [];
    this.skinMatEntries = [];
    this.skinSwayParts = [];
    this.skinAuraPool = [];
    while (this.skinAuraGroup.children.length > 0) {
      this.skinAuraGroup.remove(this.skinAuraGroup.children[0]);
    }
  }

  _trackSkinGeo(geo) {
    this.skinGeos.push(geo);
    return geo;
  }

  _trackSkinTex(canvas) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.skinTexs.push(tex);
    return tex;
  }

  _trackSkinMat(stdOpts, lowOpts = null) {
    const fallbackLow = stdOpts.side !== undefined ? { color: stdOpts.color, side: stdOpts.side } : { color: stdOpts.color };
    const entry = createMatPair(stdOpts, lowOpts || fallbackLow);
    this.skinMats.push(entry.std, entry.low);
    this.skinMatEntries.push(entry);
    return entry;
  }

  _addSkinMesh(parent, geo, matEntry, castShadow = true, receiveShadow = true) {
    const mesh = new THREE.Mesh(geo, this.useStandard ? matEntry.std : matEntry.low);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.userData.matEntry = matEntry;
    mesh.userData.isSkinMesh = true;
    parent.add(mesh);
    this.skinMeshes.push(mesh);
    return mesh;
  }

  _addSkinBasicMesh(parent, geo, mat, castShadow = false) {
    this.skinMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = castShadow;
    mesh.userData.isSkinMesh = true;
    parent.add(mesh);
    this.skinMeshes.push(mesh);
    return mesh;
  }

  _createLuffyTextures() {
    // 1. Gương mặt voxel Luffy: mắt to quyết tâm, miệng cười tự tin, sẹo nhỏ dưới mắt trái
    const fCanvas = document.createElement('canvas');
    fCanvas.width = 256;
    fCanvas.height = 256;
    const fc = fCanvas.getContext('2d');
    fc.fillStyle = '#f2be90';
    fc.fillRect(0, 0, 256, 256);
    fc.fillStyle = 'rgba(218, 146, 98, 0.25)';
    fc.fillRect(0, 0, 256, 42);
    // Lông mày
    fc.strokeStyle = '#18141a';
    fc.lineWidth = 10;
    fc.lineCap = 'round';
    fc.beginPath();
    fc.moveTo(42, 74);
    fc.lineTo(106, 96);
    fc.moveTo(214, 74);
    fc.lineTo(150, 96);
    fc.stroke();
    // Mắt
    for (const ex of [78, 178]) {
      fc.fillStyle = '#ffffff';
      fc.beginPath();
      fc.arc(ex, 118, 28, 0, Math.PI * 2);
      fc.fill();
      fc.lineWidth = 6;
      fc.strokeStyle = '#161218';
      fc.stroke();
      fc.fillStyle = '#161218';
      fc.beginPath();
      fc.arc(ex, 120, 12, 0, Math.PI * 2);
      fc.fill();
      fc.fillStyle = '#ffffff';
      fc.beginPath();
      fc.arc(ex - 4, 114, 4.5, 0, Math.PI * 2);
      fc.fill();
    }
    // Vết sẹo nhỏ dưới mắt trái (bên phải người nhìn)
    fc.strokeStyle = '#6b2820';
    fc.lineWidth = 4;
    fc.beginPath();
    fc.arc(178, 152, 22, 0.15, Math.PI - 0.15);
    fc.stroke();
    fc.lineWidth = 3;
    fc.beginPath();
    fc.moveTo(166, 162);
    fc.lineTo(166, 176);
    fc.moveTo(190, 162);
    fc.lineTo(190, 176);
    fc.stroke();
    // Mũi nhẹ
    fc.strokeStyle = 'rgba(130, 74, 44, 0.65)';
    fc.lineWidth = 4;
    fc.beginPath();
    fc.moveTo(128, 134);
    fc.lineTo(122, 156);
    fc.lineTo(132, 156);
    fc.stroke();
    // Nụ cười tự tin rạng rỡ
    fc.fillStyle = '#ffffff';
    fc.beginPath();
    fc.moveTo(56, 178);
    fc.quadraticCurveTo(128, 198, 200, 178);
    fc.quadraticCurveTo(188, 232, 128, 234);
    fc.quadraticCurveTo(68, 232, 56, 178);
    fc.closePath();
    fc.fill();
    fc.lineWidth = 6;
    fc.strokeStyle = '#18141a';
    fc.stroke();
    fc.lineWidth = 3;
    fc.beginPath();
    fc.moveTo(64, 204);
    fc.quadraticCurveTo(128, 218, 192, 204);
    fc.stroke();
    for (const tx of [92, 116, 140, 164]) {
      fc.beginPath();
      fc.moveTo(tx, 186);
      fc.lineTo(tx, 224);
      fc.stroke();
    }

    // 2. Ngực trần với vết sẹo chữ X lớn & đường cơ bụng stylized
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 256;
    cCanvas.height = 256;
    const cc = cCanvas.getContext('2d');
    const sg = cc.createLinearGradient(0, 0, 0, 256);
    sg.addColorStop(0, '#f3c195');
    sg.addColorStop(1, '#e1a472');
    cc.fillStyle = sg;
    cc.fillRect(0, 0, 256, 256);
    // Đường cơ ngực & cơ bụng
    cc.strokeStyle = 'rgba(138, 78, 44, 0.55)';
    cc.lineWidth = 5;
    cc.lineCap = 'round';
    cc.beginPath();
    cc.moveTo(46, 98);
    cc.quadraticCurveTo(88, 114, 126, 98);
    cc.quadraticCurveTo(168, 114, 210, 98);
    cc.moveTo(128, 48);
    cc.lineTo(128, 238);
    cc.moveTo(92, 142);
    cc.lineTo(164, 142);
    cc.moveTo(94, 180);
    cc.lineTo(162, 180);
    cc.moveTo(96, 216);
    cc.lineTo(160, 216);
    cc.stroke();
    // Vết sẹo chữ X lớn giữa ngực
    cc.lineCap = 'round';
    cc.strokeStyle = '#9c4c42';
    cc.lineWidth = 26;
    cc.beginPath();
    cc.moveTo(76, 36);
    cc.lineTo(180, 140);
    cc.moveTo(180, 36);
    cc.lineTo(76, 140);
    cc.stroke();
    cc.strokeStyle = '#c47468';
    cc.lineWidth = 14;
    cc.beginPath();
    cc.moveTo(76, 36);
    cc.lineTo(180, 140);
    cc.moveTo(180, 36);
    cc.lineTo(76, 140);
    cc.stroke();

    // 3. Kết cấu đan rơm vàng nổi cho nón rơm
    const hCanvas = document.createElement('canvas');
    hCanvas.width = 256;
    hCanvas.height = 256;
    const hc = hCanvas.getContext('2d');
    hc.fillStyle = '#f5cb46';
    hc.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 8) {
      hc.fillStyle = y % 16 === 0 ? 'rgba(186, 122, 18, 0.34)' : 'rgba(255, 236, 138, 0.38)';
      hc.fillRect(0, y, 256, 4);
    }
    hc.strokeStyle = 'rgba(164, 102, 16, 0.32)';
    hc.lineWidth = 2;
    for (let x = 0; x < 256; x += 10) {
      hc.beginPath();
      hc.moveTo(x, 0);
      hc.lineTo(x + (x % 20 === 0 ? 6 : -6), 256);
      hc.stroke();
    }

    return {
      face: this._trackSkinTex(fCanvas),
      chest: this._trackSkinTex(cCanvas),
      straw: this._trackSkinTex(hCanvas),
    };
  }

  _buildLuffySkin() {
    const tex = this._createLuffyTextures();
    const skinMat = this._trackSkinMat({ color: 0xf1bc8d, roughness: 0.72, metalness: 0.0 });
    const faceMat = this._trackSkinMat(
      { map: tex.face, color: 0xffffff, roughness: 0.72, metalness: 0.0 },
      { map: tex.face, color: 0xffffff },
    );
    const chestTexMat = this._trackSkinMat(
      { map: tex.chest, color: 0xffffff, roughness: 0.7, metalness: 0.0 },
      { map: tex.chest, color: 0xffffff },
    );
    const hairMat = this._trackSkinMat({ color: 0x16161d, roughness: 0.8, metalness: 0.05 });
    const strawMat = this._trackSkinMat(
      { map: tex.straw, color: 0xffffff, roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide },
      { map: tex.straw, color: 0xffffff, side: THREE.DoubleSide },
    );
    const redMat = this._trackSkinMat({ color: 0xd92323, roughness: 0.68, metalness: 0.04, side: THREE.DoubleSide });
    const goldBtnMat = this._trackSkinMat({ color: 0xfbbf24, roughness: 0.25, metalness: 0.86 });
    const sashMat = this._trackSkinMat({ color: 0xf5c41a, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide });
    const navyMat = this._trackSkinMat({ color: 0x1f335c, roughness: 0.82, metalness: 0.02 });
    const furMat = this._trackSkinMat({ color: 0xf4f6fa, roughness: 0.94, metalness: 0.0 });
    const sandalMat = this._trackSkinMat({ color: 0x6b3f20, roughness: 0.85, metalness: 0.0 });
    const soleMat = this._trackSkinMat({ color: 0x9b6b43, roughness: 0.88, metalness: 0.0 });

    const { head, torso, leftArm, rightArm, leftLeg, rightLeg } = this.parts;

    // 1. Đầu + tóc nhọn + mũ rơm vàng ruy băng đỏ
    const headGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.42, 0.39, 0.38));
    const headMats = [
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? faceMat.std : faceMat.low,
      this.useStandard ? hairMat.std : hairMat.low,
    ];
    const headMesh = new THREE.Mesh(headGeo, headMats);
    headMesh.castShadow = this.useStandard;
    headMesh.userData.isSkinMesh = true;
    headMesh.userData.faceMatArr = { skinMat, faceMat, hairMat };
    head.add(headMesh);
    this.skinMeshes.push(headMesh);

    // Tóc đen nhọn nhiều lớp quanh thái dương & gáy
    const spikeGeo = this._trackSkinGeo(new THREE.ConeGeometry(0.085, 0.24, 5));
    const hairCrown = this._addSkinMesh(head, this._trackSkinGeo(new THREE.BoxGeometry(0.45, 0.14, 0.42)), hairMat);
    hairCrown.position.set(0, 0.14, -0.02);
    const spikeCfg = [
      [-0.22, 0.06, 0.08, 0.4, 0, 1.15],
      [0.22, 0.06, 0.08, 0.4, 0, -1.15],
      [-0.23, -0.04, -0.08, 0.2, 0, 1.35],
      [0.23, -0.04, -0.08, 0.2, 0, -1.35],
      [-0.14, -0.1, -0.2, -1.1, 0, 0.3],
      [0.14, -0.1, -0.2, -1.1, 0, -0.3],
      [0, -0.08, -0.22, -1.25, 0, 0],
      [-0.12, 0.14, 0.2, 2.4, 0, 0.2],
      [0, 0.15, 0.21, 2.55, 0, 0],
      [0.12, 0.14, 0.2, 2.4, 0, -0.2],
    ];
    for (const [x, y, z, rx, ry, rz] of spikeCfg) {
      const sp = this._addSkinMesh(head, spikeGeo, hairMat);
      sp.position.set(x, y, z);
      sp.rotation.set(rx, ry, rz);
    }

    // Mũ rơm vành rộng + ruy băng đỏ tươi
    const hatGrp = new THREE.Group();
    hatGrp.position.set(0, 0.21, -0.02);
    hatGrp.rotation.x = -0.12;
    head.add(hatGrp);
    this.skinMeshes.push(hatGrp);

    const brimGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.56, 0.61, 0.032, 22));
    this._addSkinMesh(hatGrp, brimGeo, strawMat);
    const domeGeo = this._trackSkinGeo(new THREE.SphereGeometry(0.285, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
    const dome = this._addSkinMesh(hatGrp, domeGeo, strawMat);
    dome.scale.set(1.04, 0.86, 1.0);
    dome.position.y = 0.008;
    const ribbonGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.288, 0.295, 0.072, 20, 1, true));
    const ribbon = this._addSkinMesh(hatGrp, ribbonGeo, redMat, false);
    ribbon.position.y = 0.044;

    // 2. Thân trên: Ngực trần sẹo X + áo khoác đỏ hở ngực + 4 nút đồng vàng
    const torsoCoreGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.54, 0.64, 0.31));
    const torsoCoreMats = [
      this.useStandard ? redMat.std : redMat.low,
      this.useStandard ? redMat.std : redMat.low,
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? skinMat.std : skinMat.low,
      this.useStandard ? chestTexMat.std : chestTexMat.low,
      this.useStandard ? redMat.std : redMat.low,
    ];
    const torsoCore = new THREE.Mesh(torsoCoreGeo, torsoCoreMats);
    torsoCore.position.set(0, 0.33, 0);
    torsoCore.castShadow = this.useStandard;
    torsoCore.userData.isSkinMesh = true;
    torsoCore.userData.faceMatArr = { skinMat, chestTexMat, redMat };
    torso.add(torsoCore);
    this.skinMeshes.push(torsoCore);

    // Hai vạt áo đỏ hở ngực + cổ áo đỏ
    const panelGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.18, 0.66, 0.34));
    for (const side of [-1, 1]) {
      const panel = this._addSkinMesh(torso, panelGeo, redMat);
      panel.position.set(side * 0.22, 0.33, 0.005);
      panel.rotation.z = side * -0.05;
    }
    const backJacket = this._addSkinMesh(torso, this._trackSkinGeo(new THREE.BoxGeometry(0.62, 0.66, 0.08)), redMat);
    backJacket.position.set(0, 0.33, -0.155);
    const neckMesh = this._addSkinMesh(torso, this._trackSkinGeo(new THREE.CylinderGeometry(0.125, 0.145, 0.16, 10)), skinMat);
    neckMesh.position.y = 0.7;

    // 4 nút đồng vàng bóng dọc vạt áo phải (bên trái người nhìn)
    const btnGeo = this._trackSkinGeo(new THREE.SphereGeometry(0.032, 8, 6));
    for (let i = 0; i < 4; i++) {
      const b = this._addSkinMesh(torso, btnGeo, goldBtnMat, false);
      b.position.set(-0.145, 0.56 - i * 0.145, 0.182);
    }

    // 3. Đai lưng vàng rộng + 2 dải đuôi vải vàng bay theo gió/chạy
    const sashGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.325, 0.335, 0.17, 14));
    const sash = this._addSkinMesh(this.bodyGroup, sashGeo, sashMat);
    sash.scale.set(1.02, 1.0, 0.68);
    sash.position.set(0, 0.96, 0);
    const knot = this._addSkinMesh(this.bodyGroup, this._trackSkinGeo(new THREE.SphereGeometry(0.085, 8, 6)), sashMat);
    knot.position.set(0.12, 0.95, 0.21);

    const tailGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.12, 0.56, 0.024));
    tailGeo.translate(0, -0.28, 0);
    for (const cfg of [
      { x: 0.24, y: 0.94, z: -0.16, rz: -0.45, phase: 0.0 },
      { x: -0.22, y: 0.94, z: -0.18, rz: 0.38, phase: 1.6 },
    ]) {
      const piv = new THREE.Group();
      piv.position.set(cfg.x, cfg.y, cfg.z);
      piv.rotation.set(0.28, 0, cfg.rz);
      const tMesh = this._addSkinMesh(piv, tailGeo, sashMat, false);
      tMesh.rotation.x = 0.08;
      this.bodyGroup.add(piv);
      this.skinMeshes.push(piv);
      this.skinSwayParts.push({ pivot: piv, baseX: 0.28, baseZ: cfg.rz, amp: 0.32, phase: cfg.phase });
    }

    // 4. Tay trần + tay áo đỏ ngắn tay gọn gàng ôm bắp tay
    const sleeveGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.122, 0.146, 0.25, 10, 1, true));
    const cuffRimGeo = this._trackSkinGeo(new THREE.TorusGeometry(0.144, 0.022, 6, 12));
    cuffRimGeo.rotateX(Math.PI / 2);
    const armSkinGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.098, 0.088, 0.44, 8));
    const fistSkinGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.175, 0.165, 0.175));
    for (const arm of [leftArm, rightArm]) {
      const slv = this._addSkinMesh(arm, sleeveGeo, redMat);
      slv.position.y = -0.1;
      const rim = this._addSkinMesh(arm, cuffRimGeo, redMat);
      rim.position.y = -0.22;
      const limb = this._addSkinMesh(arm, armSkinGeo, skinMat);
      limb.position.y = -0.34;
      const fist = this._addSkinMesh(arm, fistSkinGeo, skinMat);
      fist.position.y = -0.57;
    }

    // 5. Quần short xanh navy + viền bông trắng xù + bắp chân trần + dép quai nâu
    const shortGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.15, 0.172, 0.4, 10));
    const furPuffGeo = this._trackSkinGeo(new THREE.SphereGeometry(0.072, 7, 5));
    const calfGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.105, 0.095, 0.36, 8));
    const soleGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.21, 0.048, 0.34));
    const footSkinGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.185, 0.095, 0.28));
    const strapGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.195, 0.028, 0.045));
    for (const leg of [leftLeg, rightLeg]) {
      const sh = this._addSkinMesh(leg, shortGeo, navyMat);
      sh.position.y = -0.18;
      // Vòng bông trắng xù quanh gấu quần
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const puff = this._addSkinMesh(leg, furPuffGeo, furMat, false);
        puff.position.set(Math.cos(a) * 0.165, -0.39, Math.sin(a) * 0.165);
      }
      const calf = this._addSkinMesh(leg, calfGeo, skinMat);
      calf.position.y = -0.56;
      const sole = this._addSkinMesh(leg, soleGeo, soleMat);
      sole.position.set(0, -0.785, 0.06);
      const foot = this._addSkinMesh(leg, footSkinGeo, skinMat);
      foot.position.set(0, -0.73, 0.06);
      const strap1 = this._addSkinMesh(leg, strapGeo, sandalMat, false);
      strap1.position.set(0, -0.68, 0.11);
      strap1.rotation.y = 0.35;
      const strap2 = this._addSkinMesh(leg, strapGeo, sandalMat, false);
      strap2.position.set(0, -0.68, 0.11);
      strap2.rotation.y = -0.35;
    }

    // 6. Khí chất hơi nước trắng vàng nhẹ (giảm nửa ở mức Thấp)
    const wispGeo = this._trackSkinGeo(new THREE.TorusGeometry(0.45, 0.024, 5, 16, Math.PI * 0.95));
    const wispMat = new THREE.MeshBasicMaterial({
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.skinMats.push(wispMat);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(wispGeo, wispMat);
      m.position.set(0, 1.0 + (i % 2) * 0.45, 0);
      m.rotation.set(Math.PI * 0.38, i * 1.57, 0.3);
      m.userData.phase = i * 1.57;
      m.userData.baseY = 1.0 + (i % 2) * 0.45;
      m.userData.speed = 1.15 + i * 0.2;
      this.skinAuraGroup.add(m);
      this.skinAuraPool.push(m);
    }
  }

  _createMoonMasterTextures() {
    // 1. Nón lá/kasa nan tre sơn đen obsidian
    const kCanvas = document.createElement('canvas');
    kCanvas.width = 256;
    kCanvas.height = 256;
    const kc = kCanvas.getContext('2d');
    kc.fillStyle = '#120e17';
    kc.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 8) {
      kc.fillStyle = x % 16 === 0 ? '#1f1829' : '#0f0b14';
      kc.fillRect(x, 0, 4, 256);
    }
    for (let y = 0; y < 256; y += 22) {
      kc.fillStyle = 'rgba(130, 110, 160, 0.18)';
      kc.fillRect(0, y, 256, 3);
    }

    // 2. Haori đen than viền ngọn lửa đỏ huyết
    const hCanvas = document.createElement('canvas');
    hCanvas.width = 256;
    hCanvas.height = 256;
    const hc = hCanvas.getContext('2d');
    hc.fillStyle = '#141019';
    hc.fillRect(0, 0, 256, 256);
    const fg = hc.createLinearGradient(0, 130, 0, 256);
    fg.addColorStop(0, 'rgba(185, 28, 28, 0.0)');
    fg.addColorStop(0.55, '#991b1b');
    fg.addColorStop(1, '#dc2626');
    hc.fillStyle = fg;
    hc.beginPath();
    hc.moveTo(0, 256);
    for (let x = 0; x <= 256; x += 16) {
      const peak = 152 + Math.sin(x * 0.16) * 28 + ((x / 16) % 2 === 0 ? -18 : 12);
      hc.lineTo(x, peak);
    }
    hc.lineTo(256, 256);
    hc.closePath();
    hc.fill();
    hc.fillStyle = '#ff4b5e';
    for (let i = 0; i < 10; i++) {
      hc.beginPath();
      hc.arc(16 + i * 24, 210 + (i % 3) * 14, 3 + (i % 2), 0, Math.PI * 2);
      hc.fill();
    }

    // 3. Băng vải cẳng tay đỏ-đen xen dải bạc-trắng chéo
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 128;
    bCanvas.height = 128;
    const bc = bCanvas.getContext('2d');
    bc.fillStyle = '#1c0b10';
    bc.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 22) {
      bc.fillStyle = '#b91c1c';
      bc.fillRect(0, y, 128, 11);
    }
    bc.strokeStyle = '#e5eefb';
    bc.lineWidth = 8;
    for (let y = -16; y < 144; y += 28) {
      bc.beginPath();
      bc.moveTo(0, y);
      bc.lineTo(128, y + 22);
      bc.stroke();
    }

    return {
      kasa: this._trackSkinTex(kCanvas),
      haori: this._trackSkinTex(hCanvas),
      bandage: this._trackSkinTex(bCanvas),
    };
  }

  _buildMoonMasterSkin() {
    const tex = this._createMoonMasterTextures();
    const kasaMat = this._trackSkinMat(
      { map: tex.kasa, color: 0xffffff, roughness: 0.42, metalness: 0.35, side: THREE.DoubleSide },
      { map: tex.kasa, color: 0xffffff, side: THREE.DoubleSide },
    );
    const blackClothMat = this._trackSkinMat({ color: 0x15111b, roughness: 0.85, metalness: 0.06, side: THREE.DoubleSide });
    const haoriFlameMat = this._trackSkinMat(
      { map: tex.haori, color: 0xffffff, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide },
      { map: tex.haori, color: 0xffffff, side: THREE.DoubleSide },
    );
    const crimsonMat = this._trackSkinMat({ color: 0xb91c1c, roughness: 0.42, metalness: 0.25, side: THREE.DoubleSide });
    const crimsonArmorMat = this._trackSkinMat({ color: 0xc91b22, roughness: 0.26, metalness: 0.55 });
    const darkBorderMat = this._trackSkinMat({ color: 0x120e17, roughness: 0.5, metalness: 0.45 });
    const skinMat = this._trackSkinMat({ color: 0xeac0a0, roughness: 0.75, metalness: 0.0 });
    const hairMat = this._trackSkinMat({ color: 0x0f0b14, roughness: 0.72, metalness: 0.15 });
    const bandageMat = this._trackSkinMat(
      { map: tex.bandage, color: 0xffffff, roughness: 0.78, metalness: 0.04 },
      { map: tex.bandage, color: 0xffffff },
    );
    const goldMat = this._trackSkinMat({ color: 0xd9a742, roughness: 0.28, metalness: 0.85 });
    const eyeGlowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff1e3c).multiplyScalar(1.8), toneMapped: false });
    const moonEmblemMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeef6ff).multiplyScalar(1.65), side: THREE.DoubleSide, toneMapped: false });

    const { head, torso, leftArm, rightArm, leftLeg, rightLeg } = this.parts;

    // 1. Đầu + mắt đỏ rực phát sáng + tóc đen + nón Kasa ấn trăng khuyết + 2 ruy băng đỏ dài
    const headBase = this._addSkinMesh(head, this._trackSkinGeo(new THREE.BoxGeometry(0.38, 0.35, 0.35)), skinMat);
    const shadowMask = this._addSkinMesh(head, this._trackSkinGeo(new THREE.BoxGeometry(0.395, 0.15, 0.06)), hairMat, false);
    shadowMask.position.set(0, 0.045, 0.16);
    for (const side of [-1, 1]) {
      const eye = this._addSkinBasicMesh(head, this._trackSkinGeo(new THREE.BoxGeometry(0.085, 0.036, 0.025)), eyeGlowMat);
      eye.position.set(side * 0.092, 0.035, 0.188);
      eye.rotation.z = side * -0.18;
    }

    const hairSpikeGeo = this._trackSkinGeo(new THREE.ConeGeometry(0.08, 0.23, 5));
    for (const [x, y, z, rx, rz] of [
      [-0.2, 0.02, 0.04, 0.35, 1.2],
      [0.2, 0.02, 0.04, 0.35, -1.2],
      [-0.14, -0.09, -0.19, -1.1, 0.3],
      [0.14, -0.09, -0.19, -1.1, -0.3],
      [0, -0.08, -0.2, -1.2, 0],
    ]) {
      const sp = this._addSkinMesh(head, hairSpikeGeo, hairMat);
      sp.position.set(x, y, z);
      sp.rotation.set(rx, 0, rz);
    }

    // Nón lá/kasa đen obsidian
    const kasaGrp = new THREE.Group();
    kasaGrp.position.set(0, 0.22, 0.0);
    kasaGrp.rotation.x = 0.08;
    head.add(kasaGrp);
    this.skinMeshes.push(kasaGrp);

    const kasaConeGeo = this._trackSkinGeo(new THREE.ConeGeometry(0.76, 0.33, 20, 1, true));
    this._addSkinMesh(kasaGrp, kasaConeGeo, kasaMat);
    const kasaRim = this._addSkinMesh(kasaGrp, this._trackSkinGeo(new THREE.TorusGeometry(0.75, 0.024, 6, 20)), darkBorderMat);
    kasaRim.rotation.x = Math.PI / 2;
    kasaRim.position.y = -0.16;

    // Ấn trăng khuyết bạc-trắng phát sáng trước nón
    const crescentShape = new THREE.Shape();
    crescentShape.absarc(0, 0, 0.11, 0.35, Math.PI * 2 - 0.35, false);
    crescentShape.absarc(0.045, 0.015, 0.085, Math.PI * 2 - 0.45, 0.45, true);
    const crescentGeo = this._trackSkinGeo(new THREE.ShapeGeometry(crescentShape, 14));
    const crescent = this._addSkinBasicMesh(kasaGrp, crescentGeo, moonEmblemMat);
    crescent.position.set(0, -0.01, 0.43);
    crescent.rotation.set(-0.46, 0, -0.45);

    // 2 dải ruy băng đỏ huyết dài phía sau nón
    const ribGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.075, 0.78, 0.018));
    ribGeo.translate(0, -0.39, 0);
    for (const cfg of [
      { x: -0.12, z: -0.46, rz: 0.26, phase: 0.2 },
      { x: 0.12, z: -0.46, rz: -0.32, phase: 1.5 },
    ]) {
      const rp = new THREE.Group();
      rp.position.set(cfg.x, -0.08, cfg.z);
      rp.rotation.set(0.55, 0, cfg.rz);
      this._addSkinMesh(rp, ribGeo, crimsonMat, false);
      kasaGrp.add(rp);
      this.skinSwayParts.push({ pivot: rp, baseX: 0.55, baseZ: cfg.rz, amp: 0.38, phase: cfg.phase });
    }

    // 2. Khăn choàng cổ đỏ huyết + Giáp vai samurai 3 tầng đỏ viền đen + Haori lửa đỏ
    const scarf = this._addSkinMesh(torso, this._trackSkinGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.2, 12)), crimsonMat);
    scarf.scale.set(1.08, 1.0, 0.96);
    scarf.position.y = 0.7;

    const chest = this._addSkinMesh(torso, this._trackSkinGeo(new THREE.BoxGeometry(0.62, 0.68, 0.36)), blackClothMat);
    chest.position.set(0, 0.33, 0);
    // Viền cổ chữ V đỏ huyết
    const lapelGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.085, 0.68, 0.05));
    for (const side of [-1, 1]) {
      const lp = this._addSkinMesh(torso, lapelGeo, crimsonMat);
      lp.position.set(side * 0.13, 0.35, 0.175);
      lp.rotation.z = side * -0.22;
    }

    // Giáp vai samurai (sode) 3 tầng đỏ bóng viền đen mỗi bên vai
    const sodePlateGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.29, 0.11, 0.36));
    const sodeTrimGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.31, 0.028, 0.38));
    for (const side of [-1, 1]) {
      const sodeGrp = new THREE.Group();
      sodeGrp.position.set(side * 0.44, 0.59, 0);
      sodeGrp.rotation.z = side * -0.28;
      for (let t = 0; t < 3; t++) {
        const pl = this._addSkinMesh(sodeGrp, sodePlateGeo, crimsonArmorMat);
        pl.position.set(side * (t * 0.045), -t * 0.115, 0);
        const tr = this._addSkinMesh(sodeGrp, sodeTrimGeo, darkBorderMat, false);
        tr.position.set(side * (t * 0.045), -t * 0.115 - 0.052, 0);
      }
      torso.add(sodeGrp);
      this.skinMeshes.push(sodeGrp);
    }

    // 3 vạt áo Haori dưới họa tiết ngọn lửa đỏ lắc theo nhịp chạy
    const flapGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.34, 0.68, 0.036));
    flapGeo.translate(0, -0.34, 0);
    for (const cfg of [
      { x: -0.29, z: -0.02, ry: -0.45, bx: 0.18, bz: -0.28, amp: 0.2, phase: 0.4 },
      { x: 0, z: -0.19, ry: 0, bx: 0.26, bz: 0, amp: 0.25, phase: 1.1 },
      { x: 0.29, z: -0.02, ry: 0.45, bx: 0.18, bz: 0.28, amp: 0.2, phase: 2.0 },
    ]) {
      const fp = new THREE.Group();
      fp.position.set(cfg.x, 0.05, cfg.z);
      fp.rotation.set(cfg.bx, cfg.ry, cfg.bz);
      this._addSkinMesh(fp, flapGeo, haoriFlameMat, false);
      torso.add(fp);
      this.skinMeshes.push(fp);
      this.skinSwayParts.push({ pivot: fp, baseX: cfg.bx, baseZ: cfg.bz, amp: cfg.amp, phase: cfg.phase });
    }

    // 3. Đai obi đỏ thắt nút + Katana trang trí bên hông trái
    const obi = this._addSkinMesh(this.bodyGroup, this._trackSkinGeo(new THREE.CylinderGeometry(0.335, 0.345, 0.17, 14)), crimsonMat);
    obi.scale.set(1.04, 1.0, 0.72);
    obi.position.set(0, 0.96, 0);
    const obiTie = this._addSkinMesh(this.bodyGroup, this._trackSkinGeo(new THREE.BoxGeometry(0.08, 0.32, 0.04)), crimsonMat, false);
    obiTie.position.set(-0.06, 0.81, 0.24);
    obiTie.rotation.z = -0.22;
    const obiTie2 = this._addSkinMesh(this.bodyGroup, this._trackSkinGeo(new THREE.BoxGeometry(0.08, 0.28, 0.04)), crimsonMat, false);
    obiTie2.position.set(0.06, 0.82, 0.24);
    obiTie2.rotation.z = 0.24;

    // Kiếm katana trang trí (vỏ đen, tsuba đồng vàng, chuôi quấn đỏ-đen)
    const decoSword = new THREE.Group();
    decoSword.position.set(-0.32, 0.93, 0.02);
    decoSword.rotation.set(-0.98, 0.18, 0.22);
    this.bodyGroup.add(decoSword);
    this.skinMeshes.push(decoSword);
    const dSaya = this._addSkinMesh(decoSword, this._trackSkinGeo(new THREE.BoxGeometry(0.055, 1.25, 0.085)), darkBorderMat);
    dSaya.position.y = -0.45;
    const dTsuba = this._addSkinMesh(decoSword, this._trackSkinGeo(new THREE.CylinderGeometry(0.115, 0.115, 0.028, 12)), goldMat);
    dTsuba.position.y = 0.18;
    const dTsuka = this._addSkinMesh(decoSword, this._trackSkinGeo(new THREE.BoxGeometry(0.052, 0.42, 0.072)), crimsonMat);
    dTsuka.position.y = 0.4;
    const dPommel = this._addSkinMesh(decoSword, this._trackSkinGeo(new THREE.BoxGeometry(0.06, 0.06, 0.082)), goldMat);
    dPommel.position.y = 0.61;

    // 4. Tay áo haori loe đen-đỏ + băng cổ tay đỏ-đen xen dải bạc-trắng
    const sleeveGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.135, 0.205, 0.3, 10));
    const forearmBandGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.112, 0.102, 0.24, 10));
    const fistSkinGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.175, 0.165, 0.175));
    for (const arm of [leftArm, rightArm]) {
      const slv = this._addSkinMesh(arm, sleeveGeo, haoriFlameMat);
      slv.position.y = -0.14;
      const wrap = this._addSkinMesh(arm, forearmBandGeo, bandageMat);
      wrap.position.y = -0.41;
      const fist = this._addSkinMesh(arm, fistSkinGeo, skinMat);
      fist.position.y = -0.57;
    }

    // 5. Quần hakama đen xếp ly rộng + bốt tối màu chắc chắn
    const hakamaGeo = this._trackSkinGeo(new THREE.CylinderGeometry(0.165, 0.23, 0.56, 8));
    const bootGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.22, 0.22, 0.34));
    const bootTrimGeo = this._trackSkinGeo(new THREE.BoxGeometry(0.235, 0.04, 0.24));
    for (const leg of [leftLeg, rightLeg]) {
      const hk = this._addSkinMesh(leg, hakamaGeo, blackClothMat);
      hk.position.y = -0.32;
      const boot = this._addSkinMesh(leg, bootGeo, darkBorderMat);
      boot.position.set(0, -0.71, 0.05);
      const bTrim = this._addSkinMesh(leg, bootTrimGeo, crimsonMat, false);
      bTrim.position.set(0, -0.6, 0.02);
    }

    // 6. Khí chất: sương ánh trăng bạc mảnh + cánh hoa/tàn lửa đỏ (giảm nửa ở mức Thấp)
    const mistGeo = this._trackSkinGeo(new THREE.TorusGeometry(0.55, 0.022, 5, 16, Math.PI * 0.9));
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const petalGeo = this._trackSkinGeo(new THREE.OctahedronGeometry(0.055, 0));
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xff3b54, transparent: true, opacity: 0.88 });
    this.skinMats.push(mistMat, petalMat);

    for (let i = 0; i < 6; i++) {
      const isMist = i < 2;
      const m = new THREE.Mesh(isMist ? mistGeo : petalGeo, isMist ? mistMat : petalMat);
      m.position.set(0, 1.1 + (i % 3) * 0.38, 0);
      m.rotation.set(isMist ? Math.PI * 0.42 : 0.4, i * 1.1, 0.2);
      m.userData.phase = i * 1.1;
      m.userData.baseY = isMist ? 0.95 + i * 0.55 : 0.7 + (i % 3) * 0.55;
      m.userData.radius = isMist ? 0 : 0.65 + (i % 2) * 0.22;
      m.userData.speed = isMist ? 0.9 + i * 0.25 : 1.65 + (i % 2) * 0.4;
      m.userData.isPetal = !isMist;
      this.skinAuraGroup.add(m);
      this.skinAuraPool.push(m);
    }
  }

  _syncSkinAuraQuality() {
    const isHigh = this.useStandard;
    for (let i = 0; i < this.skinAuraPool.length; i++) {
      this.skinAuraPool[i].visible = isHigh || i % 2 === 0;
    }
  }

  setEquippedSkin(skinId) {
    const nextId = skinId && SKIN_BY_ID[skinId] ? skinId : 'knight';
    if (this.equippedSkinId === nextId && (nextId === 'knight' || this.skinMeshes.length > 0)) {
      this._syncWeaponHandsVisual();
      return;
    }
    this._disposeSkin();
    this.equippedSkinId = nextId;
    this.skinSpec = SKIN_BY_ID[nextId] || SKIN_BY_ID.knight;
    const isKnight = nextId === 'knight';
    for (let i = 0; i < this.knightMeshes.length; i++) {
      this.knightMeshes[i].visible = isKnight;
    }
    if (nextId === 'luffy') {
      this._buildLuffySkin();
    } else if (nextId === 'moon_master') {
      this._buildMoonMasterSkin();
    }
    this._syncSkinAuraQuality();
    this._syncWeaponHandsVisual();
  }

  setWeaponHidden(hidden) {
    this.weaponHidden = Boolean(hidden);
    this._syncWeaponHandsVisual();
  }

  _syncWeaponHandsVisual() {
    if (this.weaponHidden) {
      if (this.parts.sword) this.parts.sword.visible = false;
      if (this.bladeAuraGroup) this.bladeAuraGroup.visible = false;
      if (this.parts.scabbard) this.parts.scabbard.visible = false;
      for (const g of this.brawlerGlows) {
        g.visible = false;
      }
      for (const da of this.demonWristAuras) {
        da.grp.visible = false;
      }
      return;
    }
    const weapon = this._activeWeaponKind();
    const isBrawler = weapon === 'brawler';
    const isDemon = isBrawler && this.hasDemonMoonStyle;
    if (this.parts.sword) this.parts.sword.visible = !isBrawler;
    if (this.bladeAuraGroup) this.bladeAuraGroup.visible = !isBrawler;
    if (this.parts.scabbard) {
      this.parts.scabbard.visible = !isBrawler && this.equippedSkinId !== 'moon_master';
    }
    for (const g of this.brawlerGlows) {
      g.visible = isBrawler && !isDemon;
    }
    for (const da of this.demonWristAuras) {
      da.grp.visible = isDemon;
    }
  }

  setEquippedSlot(slotId) {
    const next =
      slotId === 'brawler'
        ? 'brawler'
        : slotId === 'fruit'
          ? 'fruit'
          : slotId === 'dev_sword' && this.devMode
            ? 'dev_sword'
            : 'sword';
    this.equippedSlot = next;
    if (next === 'brawler' || next === 'sword' || next === 'dev_sword') {
      this.lastWeaponSlot = next;
    }
    if (next === 'brawler' || next === 'sword') {
      this.lastRealWeaponSlot = next;
    }
    this._applySwordVisuals(this._activeWeaponKind() === 'dev_sword' ? DEV_SWORD : this._getRealSwordSpec());
    this._syncWeaponHandsVisual();
    this.attackIndex = 0;
    this.comboResetTimer = 0;
    this.slashGroup.visible = false;
  }

  _activeWeaponKind() {
    return this.equippedSlot === 'fruit' ? this.lastWeaponSlot : this.equippedSlot;
  }

  setGraphicsQuality(preset) {
    this.useStandard = preset.useStandardMaterial;
    this.activeSlashQuality = preset.useStandardMaterial ? 'HIGH' : 'LOW';
    const texSet = this._getSlashTexSet(this.activeSlashQuality);
    if (this.slashSmokeMat) this.slashSmokeMat.map = texSet.smokeTex;
    if (this.slashCoreMat) this.slashCoreMat.map = texSet.coreTex;
    if (this.slashRuneMat) this.slashRuneMat.map = texSet.runeTex;
    if (this.slashMat) {
      const sig = this.slashActiveSignature || 'rune';
      this.slashMat.map = sig === 'sandai' ? texSet.serratedTex : texSet.borderTex;
    }
    this.contactShadowMat.opacity = preset.contactShadowOpacity;
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.userData.faceMatArr) {
        const fm = obj.userData.faceMatArr;
        if (fm.chestTexMat) {
          obj.material = [
            this.useStandard ? fm.redMat.std : fm.redMat.low,
            this.useStandard ? fm.redMat.std : fm.redMat.low,
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.chestTexMat.std : fm.chestTexMat.low,
            this.useStandard ? fm.redMat.std : fm.redMat.low,
          ];
        } else {
          obj.material = [
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.skinMat.std : fm.skinMat.low,
            this.useStandard ? fm.faceMat.std : fm.faceMat.low,
            this.useStandard ? fm.hairMat.std : fm.hairMat.low,
          ];
        }
        obj.castShadow = preset.shadowsEnabled;
      } else if (obj.isMesh && obj.userData.matEntry) {
        obj.material = this.useStandard ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.castShadow = preset.shadowsEnabled && obj.userData.matEntry !== this.visorMat;
      }
    });
    this._syncSkinAuraQuality();
  }

  setStageContext(stageId = 1, activeBlessing = null, healDelta = false) {
    const prevMaxHp = this.maxHp;
    const prevMaxSt = this.maxStamina;
    this.stageId = Math.max(1, Math.min(25, Math.floor(Number(stageId) || 1)));
    this.activeBlessing = activeBlessing || null;
    const s = computePlayerStats(this.stageId, this.activeBlessing);
    this.blessingEffects = s.blessingEffects;
    this.stageDamageMul = s.damageMul;
    this.meleeLevel = this.stageId;
    this.swordLevel = this.stageId;
    this.maxHp = s.maxHp;
    this.maxStamina = s.maxStamina;
    this.staminaRegenRate = s.staminaRegen;
    this.comboBonus = 0;
    this.brawlerDamage = s.brawlerDamage;
    this.skillDamage = s.skillDamage;
    this.parryDamage = s.parryDamage;
    if (this.devMode) {
      this.hp = this.maxHp;
    } else if (healDelta) {
      const dHp = Math.max(0, this.maxHp - prevMaxHp);
      const dSt = Math.max(0, this.maxStamina - prevMaxSt);
      this.hp = Math.min(this.maxHp, this.hp + dHp);
      this.stamina = Math.min(this.maxStamina, this.stamina + dSt);
    } else {
      this.hp = Math.min(this.maxHp, this.hp);
      this.stamina = Math.min(this.maxStamina, this.stamina);
    }
  }

  applyStatLevels(_legacyStats, applyDeltaHeal = false) {
    this.setStageContext(this.stageId || 1, this.activeBlessing, applyDeltaHeal);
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
    this.fruitCooldownZ = 0;
    this.fruitCooldownX = 0;
    this.demonCooldownZ = 0;
    this.demonCooldownX = 0;
    this.demonZState = null;
    this.demonXState = null;
    this.activeFruitCast = null;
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
    this._syncWeaponHandsVisual();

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
    this.setFirstPersonMode(false, null);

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
    return (
      this.iFrameTimer > 0 ||
      this.state === 'dash' ||
      this.state === 'skill' ||
      this.state === 'fruit_dash' ||
      this.state === 'demon_z' ||
      this.state === 'demon_x'
    );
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
    if (this.devMode) {
      this.hp = this.maxHp;
      return false;
    }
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

  _spawnSlashVisual(comboStep, swordSpec = null) {
    const sword = swordSpec || this._getSwordSpec();
    const sig = sword?.signature || sword?.id || 'rune';
    const spdMul = sword?.speedMul || 1.0;
    const reachMul = sword?.rangeMul || 1.0;
    const texSet = this._getSlashTexSet(this.activeSlashQuality);

    this.slashActiveSignature = sig;
    this.slashGroup.visible = true;
    this.slashTimer = 0;
    this.slashDuration = (comboStep.index === 2 ? 0.28 : 0.21) / spdMul;

    const swordColor = sword?.slashColors?.[comboStep.index];
    const defaultColors = [0x00bfa5, 0x0284c7, 0xd97706];
    const slashCol = this.empowered ? 0xd97706 : swordColor || defaultColors[comboStep.index] || comboStep.slashColor;

    this.slashMat.map = sig === 'sandai' ? texSet.serratedTex : texSet.borderTex;
    this.slashMat.needsUpdate = true;

    if (sig === 'shusui') {
      // Shusui Hắc Đao: lõi đen tuyền + viền tím thẫm nổi rõ trên đá sáng
      this.slashSmokeMat.color.setHex(0x06060a);
      this.slashMat.color.setHex(sword?.slashBorderColors?.[comboStep.index] || 0x581c87);
      this.slashCoreMat.color.setHex(this.empowered ? 0xfef08a : 0xd8b4fe).multiplyScalar(1.42);
      this.slashSmokeMaxOpacity = 0.9;
      this.slashBorderMaxOpacity = 0.92;
      this.slashCoreMaxOpacity = 0.56;
    } else {
      this.slashSmokeMat.color.setHex(0x161b26);
      this.slashMat.color.setHex(slashCol);
      this.slashCoreMat.color.setHex(this.empowered ? 0xfef08a : sword?.auraInnerColor || 0xffffff).multiplyScalar(1.42);
      this.slashSmokeMaxOpacity = 0.58;
      this.slashBorderMaxOpacity = 0.92;
      this.slashCoreMaxOpacity = 0.68;
    }

    this.slashRuneMesh.visible = sig === 'rune';
    if (sig === 'rune') {
      this.slashRuneMat.color.setHex(this.empowered ? 0xfef08a : 0x5eead4).multiplyScalar(1.35);
    }

    const showEnma = sig === 'enma';
    const isHigh = this.activeSlashQuality === 'HIGH';
    if (this.enmaArcHigh) this.enmaArcHigh.visible = showEnma && isHigh;
    if (this.enmaArcLow) this.enmaArcLow.visible = showEnma && !isHigh;

    const scale = (comboStep.slashRadius / 3.0) * reachMul * PLAYER.slashRadiusScale;
    this.slashGroup.scale.set(scale, scale, scale);
    this.slashGroup.rotation.set(0, 0, 0);

    if (comboStep.index === 0) {
      // Nhịp 1: chém ngang sắc nét
      this.slashGroup.position.set(0, 1.28, 0.25);
      this.slashGroup.rotation.z = -0.14;
      this.slashStartAngle = -0.95;
      this.slashEndAngle = 1.08;
    } else if (comboStep.index === 1) {
      // Nhịp 2: chém ngược sắc nét
      this.slashGroup.position.set(0, 1.26, 0.25);
      this.slashGroup.rotation.z = 0.28;
      this.slashStartAngle = 1.05;
      this.slashEndAngle = -0.98;
    } else {
      // Nhịp 3: bổ dọc + 2 vòng sóng đất theo màu thanh kiếm
      this.slashGroup.position.set(0, 1.4, 0.38);
      this.slashGroup.rotation.z = Math.PI / 2 - 0.08;
      this.slashStartAngle = -1.25;
      this.slashEndAngle = 0.92;
      const rx = this.x + Math.sin(this.yaw) * 1.9 * reachMul;
      const rz = this.z + Math.cos(this.yaw) * 1.9 * reachMul;
      this.vfx?.spawnCombo3Impact(rx, rz, sig === 'shusui' ? 0x6b21a8 : slashCol, sword?.edgeColor || 0xfde047);
      this.onBloomPulse?.(0.31, 0.12);
    }
    this.slashGroup.rotation.y = this.slashStartAngle;

    if (sig === 'wado') {
      this.vfx?.spawnWadoWindBlades(this.x, 1.3, this.z, this.yaw);
    } else if (sig === 'sandai') {
      this.vfx?.spawnSandaiEmbers(this.x, 1.26, this.z, this.yaw);
    }
  }

  _spawnAfterimage(idx, px, pz, yaw, colorHex = null) {
    const slot = this.afterimages[idx % this.afterimages.length];
    slot.group.position.set(px, 0, pz);
    slot.group.rotation.y = yaw;
    slot.life = slot.maxLife;
    slot.mat.color.setHex(colorHex || (this.empowered ? 0xfacc15 : 0x00b4d8));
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

  _resolveAimDir(moveInput, bossPos, lockOn = false) {
    if (lockOn && bossPos && bossPos.state !== 'DEAD' && !bossPos.dissolving) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.05) return { x: dx / d, z: dz / d };
    }
    const dir = this._computeMoveInputDir(moveInput);
    if (dir) return dir;
    if (bossPos && bossPos.state !== 'DEAD' && !bossPos.dissolving) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      if (Math.hypot(dx, dz) < 11.5) {
        const d = Math.hypot(dx, dz) || 1;
        return { x: dx / d, z: dz / d };
      }
    }
    return { x: -Math.sin(this.camYaw), z: -Math.cos(this.camYaw) };
  }

  _spawnDemonSlashVisual(idx) {
    const texSet = this._getSlashTexSet(this.activeSlashQuality);
    this.slashActiveSignature = 'demon_moon';
    this.slashGroup.visible = true;
    this.slashTimer = 0;
    this.slashDuration = idx === 2 ? 0.24 : 0.17;
    this.slashMat.map = texSet.borderTex;
    this.slashMat.needsUpdate = true;

    this.slashSmokeMat.color.setHex(DEMON_MOON.palette.obsidian);
    this.slashMat.color.setHex(DEMON_MOON.palette.crimson);
    this.slashCoreMat.color.setHex(this.empowered ? 0xfef08a : DEMON_MOON.palette.silver).multiplyScalar(1.42);
    this.slashSmokeMaxOpacity = 0.88;
    this.slashBorderMaxOpacity = 0.94;
    this.slashCoreMaxOpacity = 0.72;
    this.slashRuneMesh.visible = false;
    if (this.enmaArcHigh) this.enmaArcHigh.visible = false;
    if (this.enmaArcLow) this.enmaArcLow.visible = false;

    const scale = idx === 2 ? 1.15 : 0.92;
    this.slashGroup.scale.set(scale, scale, scale);
    this.slashGroup.rotation.set(0, 0, 0);

    if (idx === 0) {
      this.slashGroup.position.set(0, 1.24, 0.26);
      this.slashGroup.rotation.z = -0.22;
      this.slashStartAngle = -0.95;
      this.slashEndAngle = 1.05;
    } else if (idx === 1) {
      this.slashGroup.position.set(0, 1.26, 0.26);
      this.slashGroup.rotation.z = 0.34;
      this.slashStartAngle = 1.05;
      this.slashEndAngle = -0.95;
    } else {
      this.slashGroup.position.set(0, 1.35, 0.34);
      this.slashGroup.rotation.z = 0.72;
      this.slashStartAngle = -1.2;
      this.slashEndAngle = 1.1;
      const rx = this.x + Math.sin(this.yaw) * 1.65;
      const rz = this.z + Math.cos(this.yaw) * 1.65;
      this.vfx?.spawnCombo3Impact(rx, rz, DEMON_MOON.palette.crimson, DEMON_MOON.palette.silver);
      this.onBloomPulse?.(0.32, 0.12);
    }
    this.slashGroup.rotation.y = this.slashStartAngle;
  }

  _startAttack(index, moveInput, bossPos, sound, lockOn = false) {
    const step = PLAYER.combo[index];
    this.state = step.name;
    this.stateTimer = 0;
    this.attackIndex = index;
    this.hitRegistered = false;
    this.hit3SpecialTriggered = false;
    this.hit3MoonWaveTriggered = false;
    this.comboResetTimer = PLAYER.comboResetTime;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    const weapon = this._activeWeaponKind();
    const isDemon = weapon === 'brawler' && this.hasDemonMoonStyle;
    const target = this._resolveTarget(bossPos);

    if (lockOn && target) {
      const dx = target.x - this.x;
      const dz = target.z - this.z;
      if (Math.hypot(dx, dz) > 0.05) this.yaw = Math.atan2(dx, dz);
    } else {
      const dir = this._computeMoveInputDir(moveInput);
      if (dir) {
        this.yaw = Math.atan2(dir.x, dir.z);
      } else if (target) {
        const dx = target.x - this.x;
        const dz = target.z - this.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 9.5) {
          this.yaw = Math.atan2(dx, dz);
        }
      }
    }
    this.attackSwingDir.x = Math.sin(this.yaw);
    this.attackSwingDir.z = Math.cos(this.yaw);
    this.attackOrigin.x = this.x;
    this.attackOrigin.z = this.z;

    const stepCfg = isDemon ? DEMON_MOON.combo[index] : weapon === 'brawler' ? PLAYER.brawler : step;
    this.vx = this.attackSwingDir.x * stepCfg.forwardStep;
    this.vz = this.attackSwingDir.z * stepCfg.forwardStep;

    if (isDemon) {
      sound?.playDemonPunch?.(stepCfg.soundRate, index === 2 ? 0.96 : 0.84);
      this.vfx?.spawnPunchCone(
        this.x,
        1.28,
        this.z,
        this.yaw,
        this.empowered ? 0xfacc15 : index === 2 ? DEMON_MOON.palette.silver : DEMON_MOON.palette.crimson,
      );
    } else if (weapon === 'brawler') {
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
    const dashCdMul = this.blessingEffects?.dashCdMul ?? 1.0;
    this.dashCooldown = PLAYER.dash.cooldown * dashCdMul;
    this.iFrameTimer = PLAYER.dash.iFrames;
    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;

    if (this.blessingEffects?.hasDashEcho) {
      const echoDmg = Math.round(computeSwordComboDamage(this.equippedSwordId, 2, this.stageId) * 0.95 * (this.blessingEffects.dmgMul || 1));
      this.combat?.scheduleDashEcho?.(this.x, this.z, echoDmg);
    }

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

  _startParry(bossPos, sound, lockOn = false) {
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
    if (bossPos && bossPos.state !== 'DEAD') {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      if (Math.hypot(dx, dz) > 0.1) {
        this.yaw = Math.atan2(dx, dz);
      }
    } else if (lockOn) {
      this.yaw = this.camYaw + Math.PI;
    }
    sound?.playParryRaise?.();
    return true;
  }

  _startFruitSkill(key, moveInput, bossPos, sound, lockOn = false) {
    const fruit = this.equippedFruitId ? FRUIT_BY_ID[this.equippedFruitId] : null;
    if (!fruit) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }
    const sk = fruit[key];
    if (!sk) return false;
    if (key === 'z' && this.fruitCooldownZ > 0) return false;
    if (key === 'x' && this.fruitCooldownX > 0) return false;

    if (!this._trySpendStamina(sk.staminaCost)) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }

    const cdrMul = this.blessingEffects?.cdrMul ?? 1.0;
    const effCd = Math.max(0.6, +(sk.cooldown * cdrMul).toFixed(2));
    if (key === 'z') {
      this.fruitCooldownZ = effCd;
      this.fruitCooldownZMax = effCd;
    } else {
      this.fruitCooldownX = effCd;
      this.fruitCooldownXMax = effCd;
    }

    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;
    this.hitRegistered = false;

    const aim = this._resolveAimDir(moveInput, bossPos, lockOn);
    this.yaw = Math.atan2(aim.x, aim.z);
    const skinFruitMul = fruit.id === 'rubber' ? (this.skinSpec?.rubberDmgMul ?? 1.0) : 1.0;
    const dmg = Math.round(computeFruitSkillDamage(fruit.id, key, this.stageId) * (this.blessingEffects?.dmgMul ?? 1.0) * skinFruitMul);
    sound?.playFruitSkill?.(fruit.id, key);
    this.onBloomPulse?.(key === 'x' ? 0.33 : 0.3, key === 'x' ? 0.14 : 0.11);

    // 1. Trái Cao Su
    if (fruit.id === 'rubber') {
      this.state = 'fruit_cast';
      this.stateTimer = 0;
      this.vx *= 0.2;
      this.vz *= 0.2;
      if (key === 'z') {
        const ex = this.x + aim.x * sk.range;
        const ez = this.z + aim.z * sk.range;
        this.vfx?.spawnRubberPunch(this.x, 1.32, this.z, this.yaw, sk.range);
        this.activeFruitCast = {
          kind: 'fruit_line',
          fruitId: fruit.id,
          skillKey: 'z',
          startX: this.x,
          startZ: this.z,
          endX: ex,
          endZ: ez,
          width: sk.width,
          damage: dmg,
          knockback: sk.knockback,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.24,
        };
      } else {
        this.vfx?.spawnWideSweep(this.x, 1.15, this.z, this.yaw, sk.range, 0xbe123c);
        this.vfx?.spawnRing(this.x, 0.08, this.z, fruit.accentHex, 0.5, sk.range * 0.95, 0.3, 0, 0, 0);
        this.particles?.spawnDust(this.x, this.z, 12);
        this.activeFruitCast = {
          kind: 'fruit_sector',
          fruitId: fruit.id,
          skillKey: 'x',
          originX: this.x,
          originZ: this.z,
          dirAngle: this.yaw,
          range: sk.range,
          arcDeg: sk.arcDeg,
          damage: dmg,
          knockback: sk.knockback,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.28,
        };
      }
      return true;
    }

    // 2. Trái Lôi Điện
    if (fruit.id === 'lightning') {
      if (key === 'z') {
        this.state = 'fruit_dash';
        this.stateTimer = 0;
        this.iFrameTimer = Math.max(this.iFrameTimer, sk.iFrames);
        this.skillSpawnedGhosts = 0;
        this.dashDirX = aim.x;
        this.dashDirZ = aim.z;
        this.skillStart.x = this.x;
        this.skillStart.z = this.z;
        let ex = this.x + aim.x * sk.distance;
        let ez = this.z + aim.z * sk.distance;
        const er = Math.hypot(ex, ez);
        if (er > ARENA.playerMaxRadius) {
          ex *= ARENA.playerMaxRadius / er;
          ez *= ARENA.playerMaxRadius / er;
        }
        this.skillEnd.x = ex;
        this.skillEnd.z = ez;
        this.vfx?.spawnDashLine(this.x, this.z, ex, ez, fruit.colorHex);
        this.vfx?.spawnFlare(this.x, 1.2, this.z, fruit.accentHex, 0.6, 3.0, 0.22, 0.2);
        this.activeFruitCast = {
          kind: 'fruit_line',
          fruitId: fruit.id,
          skillKey: 'z',
          startX: this.skillStart.x,
          startZ: this.skillStart.z,
          endX: this.x,
          endZ: this.z,
          width: sk.width,
          damage: dmg,
          stunDuration: sk.stunDuration,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: sk.duration,
        };
      } else {
        this.state = 'fruit_cast';
        this.stateTimer = 0;
        this.vx *= 0.2;
        this.vz *= 0.2;
        let tx = this.x + aim.x * sk.castRange;
        let tz = this.z + aim.z * sk.castRange;
        if (lockOn && bossPos && bossPos.state !== 'DEAD' && !bossPos.dissolving) {
          tx = bossPos.x;
          tz = bossPos.z;
        }
        const tr = Math.hypot(tx, tz);
        if (tr > ARENA.playerMaxRadius) {
          tx *= ARENA.playerMaxRadius / tr;
          tz *= ARENA.playerMaxRadius / tr;
        }
        this.vfx?.spawnLightningPillar(tx, tz, sk.radius);
        this.activeFruitCast = {
          kind: 'fruit_aoe',
          fruitId: fruit.id,
          skillKey: 'x',
          cx: tx,
          cz: tz,
          radius: sk.radius,
          damage: dmg,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.28,
        };
      }
      return true;
    }

    // 3. Trái Hỏa Diệm
    if (fruit.id === 'flame') {
      this.state = 'fruit_cast';
      this.stateTimer = 0;
      this.vx *= 0.25;
      this.vz *= 0.25;
      if (key === 'z') {
        this.vfx?.spawnFlare(this.x + aim.x * 0.9, 1.35, this.z + aim.z * 0.9, fruit.accentHex, 0.4, 2.1, 0.16, 0);
        this.combat?.spawnFruitProjectile({
          visualKind: 'fireball',
          fruitId: fruit.id,
          skillKey: 'z',
          x: this.x + aim.x * 0.85,
          y: 1.32,
          z: this.z + aim.z * 0.85,
          dx: aim.x,
          dz: aim.z,
          speed: sk.speed,
          maxRange: sk.maxRange,
          hitRadius: 0.95,
          aoeRadius: sk.aoeRadius,
          damage: dmg,
          hitstop: sk.hitstop,
          shake: sk.shake,
          sparkColor: fruit.colorHex,
        });
        this.activeFruitCast = { kind: 'fruit_proj', duration: 0.22 };
      } else {
        this.vfx?.spawnFlamePillarsRing(this.x, this.z, sk.radius);
        this.vfx?.spawnRing(this.x, 0.1, this.z, 0xb91c1c, 0.6, sk.radius * 1.15, 0.4, 0, 0, 0);
        this.vfx?.spawnRing(this.x, 0.12, this.z, fruit.accentHex, 0.4, sk.radius * 0.88, 0.34, 0, 0, 0.04);
        this.vfx?.spawnFlare(this.x, 1.6, this.z, fruit.accentHex, 0.9, 4.8, 0.28, 0);
        this.particles?.spawnDust(this.x, this.z, 10);
        this.activeFruitCast = {
          kind: 'fruit_aoe',
          fruitId: fruit.id,
          skillKey: 'x',
          cx: this.x,
          cz: this.z,
          radius: sk.radius,
          damage: dmg,
          burnTicks: sk.burnTicks,
          burnDuration: sk.burnDuration,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.28,
        };
      }
      return true;
    }

    // 4. Trái Băng
    if (fruit.id === 'ice') {
      this.state = 'fruit_cast';
      this.stateTimer = 0;
      this.vx *= 0.25;
      this.vz *= 0.25;
      if (key === 'z') {
        const halfSpread = THREE.MathUtils.degToRad(sk.spreadDeg) * 0.5;
        const angles = [this.yaw - halfSpread, this.yaw, this.yaw + halfSpread];
        for (const a of angles) {
          const sx = Math.sin(a);
          const sz = Math.cos(a);
          this.combat?.spawnFruitProjectile({
            visualKind: 'ice_shard',
            fruitId: fruit.id,
            skillKey: 'z',
            x: this.x + sx * 0.8,
            y: 1.28,
            z: this.z + sz * 0.8,
            dx: sx,
            dz: sz,
            speed: sk.speed,
            maxRange: sk.maxRange,
            hitRadius: sk.hitRadius,
            aoeRadius: 0,
            damage: dmg,
            slowFactor: sk.slowFactor,
            slowDuration: sk.slowDuration,
            hitstop: sk.hitstop,
            shake: sk.shake,
            sparkColor: fruit.colorHex,
          });
        }
        this.vfx?.spawnFlare(this.x + aim.x * 0.8, 1.3, this.z + aim.z * 0.8, fruit.accentHex, 0.4, 2.2, 0.16, 0);
        this.activeFruitCast = { kind: 'fruit_proj', duration: 0.22 };
      } else {
        this.vfx?.spawnFrostDecal(this.x, this.z, sk.radius, sk.decalDuration);
        this.combat?.addFrostZone(this.x, this.z, sk.radius, sk.decalDuration, sk.slowFactor);
        this.activeFruitCast = {
          kind: 'fruit_aoe',
          fruitId: fruit.id,
          skillKey: 'x',
          cx: this.x,
          cz: this.z,
          radius: sk.radius,
          damage: dmg,
          slowFactor: sk.slowFactor,
          slowDuration: sk.slowDuration,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.28,
        };
      }
      return true;
    }

    // 5. Trái Rồng
    if (fruit.id === 'dragon') {
      this.state = 'fruit_cast';
      this.stateTimer = 0;
      this.vx *= 0.2;
      this.vz *= 0.2;
      if (key === 'z') {
        this.vfx?.spawnDragonBreath(this.x, 1.36, this.z, this.yaw, sk.range);
        this.activeFruitCast = {
          kind: 'fruit_sector',
          fruitId: fruit.id,
          skillKey: 'z',
          originX: this.x,
          originZ: this.z,
          dirAngle: this.yaw,
          range: sk.range,
          arcDeg: sk.arcDeg,
          damage: dmg,
          burnTicks: sk.burnTicks,
          burnDuration: sk.burnDuration,
          hitstop: sk.hitstop,
          shake: sk.shake,
          duration: 0.3,
        };
      } else {
        let tx = this.x + aim.x * sk.castRange;
        let tz = this.z + aim.z * sk.castRange;
        if (lockOn && bossPos && bossPos.state !== 'DEAD' && !bossPos.dissolving) {
          tx = bossPos.x;
          tz = bossPos.z;
        }
        const tr = Math.hypot(tx, tz);
        if (tr > ARENA.playerMaxRadius) {
          tx *= ARENA.playerMaxRadius / tr;
          tz *= ARENA.playerMaxRadius / tr;
        }
        this.vfx?.spawnDragonMeteor(tx, tz, sk.radius, sk.delay);
        this.combat?.scheduleDelayedImpact({
          x: tx,
          z: tz,
          radius: sk.radius,
          delay: sk.delay,
          damage: dmg,
          hitstop: sk.hitstop,
          shake: sk.shake,
          colorHex: fruit.colorHex,
          fruitId: fruit.id,
          skillKey: 'x',
        });
        this.activeFruitCast = { kind: 'fruit_proj', duration: 0.28 };
      }
      return true;
    }

    return false;
  }

  _startDemonMoonSkill(key, moveInput, bossPos, sound, lockOn = false) {
    if (!this.hasDemonMoonStyle) return false;
    const sk = DEMON_MOON[key];
    if (!sk) return false;
    if (key === 'z' && this.demonCooldownZ > 0) return false;
    if (key === 'x' && this.demonCooldownX > 0) return false;

    if (!this._trySpendStamina(sk.staminaCost)) {
      this.bufferedAction = null;
      this.bufferTimer = 0;
      return false;
    }

    const cdrMul = this.blessingEffects?.cdrMul ?? 1.0;
    const effCd = Math.max(0.6, +(sk.cooldown * cdrMul).toFixed(2));
    if (key === 'z') {
      this.demonCooldownZ = effCd;
      this.demonCooldownZMax = effCd;
    } else {
      this.demonCooldownX = effCd;
      this.demonCooldownXMax = effCd;
    }

    this.bufferedAction = null;
    this.bufferTimer = 0;
    this.isSprinting = false;
    this.slashGroup.visible = false;
    this.hitRegistered = false;

    const target = this._resolveTarget(bossPos);
    const aim = this._resolveAimDir(moveInput, target, lockOn);
    this.yaw = Math.atan2(aim.x, aim.z);
    const skinDemonMul = this.skinSpec?.demonMoonDmgMul ?? 1.0;
    const dmg = Math.round(computeDemonMoonSkillDamage(key, this.stageId) * (this.blessingEffects?.dmgMul ?? 1.0) * skinDemonMul);

    if (key === 'z') {
      // Nguyệt Húc: Lao tốc độ cao có luồng khí xoắn đen-đỏ-bạc -> khựng nhẹ sát địch -> kích nổ đẩy lùi
      this.state = 'demon_z';
      this.stateTimer = 0;
      this.iFrameTimer = Math.max(this.iFrameTimer, 0.48);
      this.skillSpawnedGhosts = 0;
      const clampedEnd = this._clampPos(this.x + aim.x * sk.distance, this.z + aim.z * sk.distance);
      const actualDist = Math.max(1.2, Math.hypot(clampedEnd.x - this.x, clampedEnd.z - this.z));
      this.demonZState = {
        phase: 'dash',
        startX: this.x,
        startZ: this.z,
        endX: clampedEnd.x,
        endZ: clampedEnd.z,
        dirX: aim.x,
        dirZ: aim.z,
        dur: actualDist / sk.speed,
        timer: 0,
        stickTimer: sk.stickDuration,
        damage: dmg,
        radius: sk.width + 0.65,
        knockback: sk.knockback,
        hitstop: sk.hitstop,
        shake: sk.shake,
      };
      sound?.playDemonPunch?.(1.14, 0.8);
      this.vfx?.spawnDemonRushTube(this.x, 1.25, this.z, this.yaw, Math.min(5.8, actualDist));
      this.vfx?.spawnFlare(this.x, 1.2, this.z, DEMON_MOON.palette.crimson, 0.55, 2.8, 0.2, 0.15);
      return true;
    }

    // Chiêu X: Tứ Phương Nguyệt Ảnh — 4 hướng chớp nhoáng quanh mục tiêu, camera giữ nguyên góc mượt
    this.state = 'demon_x';
    this.stateTimer = 0;
    this.iFrameTimer = Math.max(this.iFrameTimer, sk.iFrames);
    let cx = this.x + aim.x * 4.5;
    let cz = this.z + aim.z * 4.5;
    if (target) {
      const td = Math.hypot(target.x - this.x, target.z - this.z);
      if (lockOn || td <= sk.castRange) {
        cx = target.x;
        cz = target.z;
      }
    }
    const clampedCenter = this._clampPos(cx, cz);
    this.demonXState = {
      cx: clampedCenter.x,
      cz: clampedCenter.z,
      dmgTotal: dmg,
      weights: sk.hitWeights,
      rates: sk.hitRates,
      radius: sk.radius,
      hitIdx: 0,
      hitTimes: [0.02, 0.16, 0.30, 0.44],
      totalDur: sk.totalDuration,
      baseYaw: this.yaw,
      hitstop: sk.hitstopFinisher,
      shake: sk.shake,
    };
    return true;
  }

  getActiveAttackInfo() {
    if (this.hitRegistered) return null;
    const weapon = this._activeWeaponKind();
    if (this.state === 'attack1' || this.state === 'attack2' || this.state === 'attack3') {
      const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
      const hasteMul = this.blessingEffects?.attackSpeedMul ?? 1.0;
      const dmgMul = this.blessingEffects?.dmgMul ?? 1.0;
      if (weapon === 'brawler' && this.hasDemonMoonStyle) {
        const step = DEMON_MOON.combo[idx];
        const windup = step.windup / hasteMul;
        const active = step.active / hasteMul;
        if (this.stateTimer >= windup && this.stateTimer <= windup + active) {
          return {
            kind: 'demon_brawler',
            comboIndex: idx,
            originX: this.x,
            originZ: this.z,
            dirAngle: this.yaw,
            range: step.range,
            arcDeg: step.arcDeg,
            damage: Math.round(computeDemonMoonComboDamage(idx, this.stageId) * dmgMul * (this.skinSpec?.demonMoonDmgMul ?? 1.0)),
            hitstop: step.hitstop,
            shake: step.shake,
          };
        }
      } else if (weapon === 'brawler') {
        const b = PLAYER.brawler;
        const windup = b.windup / hasteMul;
        const active = b.active / hasteMul;
        if (this.stateTimer >= windup && this.stateTimer <= windup + active) {
          const mul = idx === 2 ? b.finisherMultiplier : 1.0;
          return {
            kind: 'brawler',
            comboIndex: idx,
            originX: this.x,
            originZ: this.z,
            dirAngle: this.yaw,
            range: b.range,
            arcDeg: b.arcDeg,
            damage: Math.round(this.brawlerDamage * mul * dmgMul),
            hitstop: idx === 2 ? b.hitstop * 1.25 : b.hitstop,
            shake: idx === 2 ? b.shake * 1.6 : b.shake,
          };
        }
      } else {
        const step = PLAYER.combo[idx];
        const sword = this._getSwordSpec();
        const spdMul = sword.speedMul * hasteMul;
        const windup = step.windup / spdMul;
        const active = step.active / spdMul;
        if (this.stateTimer >= windup && this.stateTimer <= windup + active) {
          return {
            kind: 'combo',
            comboStep: step,
            swordId: sword.id,
            vfxColor: sword.slashColors?.[idx],
            combo3FlareColor: sword.edgeColor,
            sparkBorderColor: sword.sparkBorderColor,
            tangX: Math.cos(this.yaw),
            tangZ: -Math.sin(this.yaw),
            originX: this.x,
            originZ: this.z,
            dirAngle: this.yaw,
            range: step.range * sword.rangeMul,
            arcDeg: step.arcDeg,
            damage: sword.id === 'dev_sword' ? DEV_SWORD.damage : Math.round(computeSwordComboDamage(sword.id, idx, this.stageId) * dmgMul),
            critChance: sword.critChance || 0,
            critMultiplier: sword.critMultiplier || 1.0,
            hitstop: step.hitstop,
            shake: step.shake,
          };
        }
      }
    } else if (this.state === 'fruit_dash' && this.activeFruitCast) {
      if (this.stateTimer >= 0.02 && this.stateTimer <= this.activeFruitCast.duration) {
        return {
          ...this.activeFruitCast,
          endX: this.x,
          endZ: this.z,
        };
      }
    } else if (this.state === 'fruit_cast' && this.activeFruitCast && this.activeFruitCast.kind !== 'fruit_proj') {
      if (this.stateTimer >= 0.02 && this.stateTimer <= this.activeFruitCast.duration) {
        return this.activeFruitCast;
      }
    }
    return null;
  }

  update(simDt, rawDt, moveInput, bossOrTargets, sound, onDashStart, isSprintRequested = false, pillars = null, lockOn = false) {
    const bossPos = this._resolveTarget(bossOrTargets);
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
    if (this.fruitCooldownZ > 0) this.fruitCooldownZ = Math.max(0, this.fruitCooldownZ - simDt);
    if (this.fruitCooldownX > 0) this.fruitCooldownX = Math.max(0, this.fruitCooldownX - simDt);
    if (this.demonCooldownZ > 0) this.demonCooldownZ = Math.max(0, this.demonCooldownZ - simDt);
    if (this.demonCooldownX > 0) this.demonCooldownX = Math.max(0, this.demonCooldownX - simDt);
    if (this.parryCooldown > 0) this.parryCooldown = Math.max(0, this.parryCooldown - simDt);
    if (this.iFrameTimer > 0) this.iFrameTimer = Math.max(0, this.iFrameTimer - simDt);
    if (this.staminaRegenTimer > 0) {
      this.staminaRegenTimer = Math.max(0, this.staminaRegenTimer - simDt);
    } else if (this.state !== 'dead') {
      // Thể lực chuẩn Blox Fruits: tự hồi bình thường ngay cả khi đang đi hoặc chạy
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

    this.stateTimer += simDt;
    const inputDir = this._computeMoveInputDir(moveInput);
    this.isSprinting = false;

    const isDemonSlotActive = this.equippedSlot === 'brawler' && this.hasDemonMoonStyle;
    const tryConsumeBuffer = () => {
      if (!this.bufferedAction) return false;
      if (this.bufferedAction === 'parry' && this.parryCooldown <= 0) {
        return this._startParry(bossPos, sound, lockOn);
      }
      if (this.bufferedAction === 'dash' && this.dashCooldown <= 0) {
        return this._startDash(moveInput, bossPos, sound, onDashStart);
      }
      if (this.bufferedAction === 'fruit_z') {
        if (isDemonSlotActive) {
          return this.demonCooldownZ <= 0 ? this._startDemonMoonSkill('z', moveInput, bossOrTargets, sound, lockOn) : false;
        }
        if (this.fruitCooldownZ <= 0) {
          return this._startFruitSkill('z', moveInput, bossPos, sound, lockOn);
        }
      }
      if (this.bufferedAction === 'fruit_x') {
        if (isDemonSlotActive) {
          return this.demonCooldownX <= 0 ? this._startDemonMoonSkill('x', moveInput, bossOrTargets, sound, lockOn) : false;
        }
        if (this.fruitCooldownX <= 0) {
          return this._startFruitSkill('x', moveInput, bossPos, sound, lockOn);
        }
      }
      if (this.bufferedAction === 'attack') {
        const nextIdx = this.state.startsWith('attack')
          ? (this.attackIndex + 1) % 3
          : this.comboResetTimer > 0
            ? (this.attackIndex + 1) % 3
            : 0;
        this._startAttack(nextIdx, moveInput, bossPos, sound, lockOn);
        return true;
      }
      return false;
    };

    if (this.state === 'idle' || this.state === 'run') {
      if (!tryConsumeBuffer()) {
        if (inputDir) {
          this.state = 'run';
          const moveMul = (this.blessingEffects?.moveSpeedMul ?? 1.0) * (this.skinSpec?.moveSpeedMul ?? 1.0);
          let speed = PLAYER.moveSpeed * moveMul;
          if (isSprintRequested && (PLAYER.sprintStaminaCost <= 0 || this.stamina > 1.5)) {
            this.isSprinting = true;
            speed = PLAYER.sprintSpeed * moveMul;
            if (PLAYER.sprintStaminaCost > 0) {
              this.stamina = Math.max(0, this.stamina - PLAYER.sprintStaminaCost * simDt);
              this.staminaRegenTimer = PLAYER.staminaRegenDelay * 0.55;
            }
          }
          const targetVx = inputDir.x * speed;
          const targetVz = inputDir.z * speed;
          const k = 1 - Math.exp(-PLAYER.acceleration * simDt);
          this.vx += (targetVx - this.vx) * k;
          this.vz += (targetVz - this.vz) * k;
          const desiredYaw = Math.atan2(inputDir.x, inputDir.z);
          this.yaw = dampAngle(this.yaw, desiredYaw, PLAYER.turnSpeed, simDt);
        } else {
          this.state = 'idle';
          const k = 1 - Math.exp(-16 * simDt);
          this.vx *= 1 - k;
          this.vz *= 1 - k;
          if (lockOn && bossPos && bossPos.state !== 'DEAD') {
            const dx = bossPos.x - this.x;
            const dz = bossPos.z - this.z;
            if (Math.hypot(dx, dz) > 0.1) {
              this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), PLAYER.turnSpeed * 1.2, simDt);
            }
          }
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
    } else if (this.state === 'fruit_dash') {
      const dur = this.activeFruitCast?.duration || 0.21;
      const t = Math.min(1, this.stateTimer / dur);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const nx = THREE.MathUtils.lerp(this.skillStart.x, this.skillEnd.x, eased);
      const nz = THREE.MathUtils.lerp(this.skillStart.z, this.skillEnd.z, eased);
      this.vx = simDt > 1e-4 ? (nx - this.x) / simDt : 0;
      this.vz = simDt > 1e-4 ? (nz - this.z) / simDt : 0;
      this.x = nx;
      this.z = nz;

      const wantedGhosts = Math.floor(t * PLAYER.skill.afterimageCount);
      const ghostCol = this.activeFruitCast?.fruitId === 'lightning' ? 0x38bdf8 : null;
      while (this.skillSpawnedGhosts < wantedGhosts) {
        this._spawnAfterimage(this.skillSpawnedGhosts, this.x, this.z, this.yaw, ghostCol);
        this.skillSpawnedGhosts++;
      }

      if (t >= 1) {
        this.vx *= 0.2;
        this.vz *= 0.2;
        this.activeFruitCast = null;
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state === 'demon_z' && this.demonZState) {
      const dz = this.demonZState;
      this.vx = 0;
      this.vz = 0;
      if (dz.phase === 'dash') {
        dz.timer += simDt;
        const t = Math.min(1, dz.timer / Math.max(0.05, dz.dur));
        const eased = 1 - Math.pow(1 - t, 1.85);
        const nx = THREE.MathUtils.lerp(dz.startX, dz.endX, eased);
        const nz = THREE.MathUtils.lerp(dz.startZ, dz.endZ, eased);
        this.x = nx;
        this.z = nz;

        const wantedGhosts = Math.floor(t * PLAYER.skill.afterimageCount);
        while (this.skillSpawnedGhosts < wantedGhosts) {
          this._spawnAfterimage(this.skillSpawnedGhosts, this.x, this.z, this.yaw, DEMON_MOON.palette.crimson);
          this.skillSpawnedGhosts++;
        }

        // Nếu chạm sát mục tiêu hoặc hết quãng đường lao -> khựng ~0.15s rồi bùng nổ đẩy lùi
        let hitEnemyNearby = false;
        const list = Array.isArray(bossOrTargets) ? bossOrTargets : (bossPos ? [bossPos] : []);
        for (let i = 0; i < list.length; i++) {
          const e = list[i];
          if (!e || e.state === 'DEAD' || e.dissolving) continue;
          const rad = (e.hitRadius || 0.9) + 1.05;
          if (Math.hypot(e.x - this.x, e.z - this.z) <= rad) {
            hitEnemyNearby = true;
            break;
          }
        }
        if (hitEnemyNearby || t >= 1) {
          dz.phase = 'stick';
          this.vfx?.spawnFlare(
            this.x + dz.dirX * 0.75,
            1.28,
            this.z + dz.dirZ * 0.75,
            DEMON_MOON.palette.silver,
            0.35,
            1.9,
            0.15,
            0,
          );
        }
      } else {
        dz.stickTimer -= simDt;
        if (dz.stickTimer <= 0) {
          this.combat?.triggerDemonMoonZDetonation(
            {
              cx: this.x + dz.dirX * 0.9,
              cz: this.z + dz.dirZ * 0.9,
              dirX: dz.dirX,
              dirZ: dz.dirZ,
              radius: dz.radius,
              damage: dz.damage,
              knockback: dz.knockback,
              hitstop: dz.hitstop,
              shake: dz.shake,
            },
            this,
            bossOrTargets,
            pillars,
          );
          this.demonZState = null;
          this.state = inputDir ? 'run' : 'idle';
          this.stateTimer = 0;
          tryConsumeBuffer();
        }
      }
    } else if (this.state === 'demon_x' && this.demonXState) {
      const dx = this.demonXState;
      this.vx = 0;
      this.vz = 0;
      const fourAngles = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
      while (dx.hitIdx < 4 && this.stateTimer >= dx.hitTimes[dx.hitIdx]) {
        const i = dx.hitIdx;
        const ang = dx.baseYaw + fourAngles[i];
        const off = 1.95;
        const px = dx.cx + Math.sin(ang) * off;
        const pz = dx.cz + Math.cos(ang) * off;
        const cp = this._clampPos(px, pz);
        this.x = cp.x;
        this.z = cp.z;
        this.yaw = Math.atan2(dx.cx - this.x, dx.cz - this.z);
        this._spawnAfterimage(
          i,
          this.x,
          this.z,
          this.yaw,
          i === 3 ? DEMON_MOON.palette.silver : DEMON_MOON.palette.crimson,
        );
        const stepDmg = Math.max(1, Math.round(dx.dmgTotal * dx.weights[i]));
        this.combat?.triggerDemonMoonXHit(
          {
            cx: dx.cx,
            cz: dx.cz,
            yaw: this.yaw,
            radius: dx.radius,
            damage: stepDmg,
            soundRate: dx.rates[i],
            isFinisher: i === 3,
            hitstop: dx.hitstop,
            shake: dx.shake,
          },
          this,
          bossOrTargets,
          pillars,
        );
        dx.hitIdx++;
      }
      if (this.stateTimer >= dx.totalDur) {
        const safePos = this._clampPos(dx.cx - Math.sin(dx.baseYaw) * 2.1, dx.cz - Math.cos(dx.baseYaw) * 2.1);
        this.x = safePos.x;
        this.z = safePos.z;
        this.yaw = Math.atan2(dx.cx - this.x, dx.cz - this.z);
        this.demonXState = null;
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state === 'fruit_cast') {
      const drag = Math.exp(-10.0 * simDt);
      this.vx *= drag;
      this.vz *= drag;
      const dur = this.activeFruitCast?.duration || 0.26;
      if (this.stateTimer >= dur) {
        this.activeFruitCast = null;
        this.state = inputDir ? 'run' : 'idle';
        this.stateTimer = 0;
        tryConsumeBuffer();
      }
    } else if (this.state.startsWith('attack')) {
      const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
      const isBrawler = this._activeWeaponKind() === 'brawler';
      const isDemon = isBrawler && this.hasDemonMoonStyle;
      const step = isDemon ? DEMON_MOON.combo[idx] : isBrawler ? PLAYER.brawler : PLAYER.combo[idx];
      const sword = isBrawler ? null : this._getSwordSpec();
      const hasteMul = this.blessingEffects?.attackSpeedMul ?? 1.0;
      const spdMul = (sword ? sword.speedMul : 1.0) * hasteMul;
      const windup = step.windup / spdMul;
      const active = step.active / spdMul;
      const recovery = step.recovery / spdMul;

      if (isDemon && this.stateTimer >= windup) {
        if (!this.slashGroup.visible && this.stateTimer < windup + active) {
          this._spawnDemonSlashVisual(idx);
        }
      } else if (!isBrawler && this.stateTimer >= windup) {
        if (!this.slashGroup.visible && this.stateTimer < windup + active) {
          this._spawnSlashVisual(PLAYER.combo[idx], sword);
        }
        if (idx === 2 && !this.hit3SpecialTriggered) {
          this.hit3SpecialTriggered = true;
          const fx = Math.sin(this.yaw);
          const fz = Math.cos(this.yaw);
          const dmgMul = this.blessingEffects?.dmgMul ?? 1.0;
          if (sword.hit3Wave) {
            const waveDmg = Math.round(computeSwordComboDamage(sword.id, 2, this.stageId) * 0.72 * dmgMul);
            this.combat?.spawnFruitProjectile({
              visualKind: 'sword_wave',
              fruitId: 'shusui_wave',
              skillKey: 'wave',
              x: this.x + fx * 1.15,
              y: 1.25,
              z: this.z + fz * 1.15,
              dx: fx,
              dz: fz,
              speed: 23,
              maxRange: 17,
              hitRadius: 1.35,
              aoeRadius: 0,
              damage: waveDmg,
              hitstop: 0.036,
              shake: 0.34,
              sparkColor: 0xa855f7,
            });
            sound?.playSwordSpecial?.('wave');
          } else if (sword.hit3Lightning && this._trySpendStamina(sword.hit3StaminaCost || 4)) {
            let tx = this.x + fx * 2.4;
            let tz = this.z + fz * 2.4;
            const tr = Math.hypot(tx, tz);
            if (tr > ARENA.playerMaxRadius) {
              tx *= ARENA.playerMaxRadius / tr;
              tz *= ARENA.playerMaxRadius / tr;
            }
            const burstDmg = Math.round(computeSwordComboDamage(sword.id, 2, this.stageId) * 0.62 * dmgMul);
            this.vfx?.spawnEnmaLightning(tx, tz, 4.2);
            sound?.playSwordSpecial?.('enma');
            this.combat?.triggerEnmaBurst(
              {
                cx: tx,
                cz: tz,
                radius: 4.2,
                damage: burstDmg,
                hitstop: 0.055,
                shake: 0.56,
              },
              this,
              bossOrTargets,
              pillars,
            );
          }
        }
      }
      // Thẻ Chúc Phúc Huyền Thoại: Nguyệt Trảm (đòn đánh thường thứ 3 phóng sóng trăng khuyết tầm ngắn)
      if (
        idx === 2 &&
        this.stateTimer >= windup &&
        !this.hit3MoonWaveTriggered &&
        this.blessingEffects?.hasMoonWave
      ) {
        this.hit3MoonWaveTriggered = true;
        const fx = Math.sin(this.yaw);
        const fz = Math.cos(this.yaw);
        const waveDmg = Math.round(computeSwordComboDamage(this.equippedSwordId, 2, this.stageId) * 0.85 * (this.blessingEffects?.dmgMul ?? 1.0));
        this.combat?.spawnMoonWave?.(this.x + fx * 1.1, this.z + fz * 1.1, fx, fz, waveDmg);
        sound?.playSwordSpecial?.('wave');
      }
      const drag = Math.exp(-8.5 * simDt);
      this.vx *= drag;
      this.vz *= drag;

      // Animation Cancel ngay từ giai đoạn hồi/vung đòn sang Lướt, Phản đòn hoặc Chiêu Z/X
      if (this.bufferedAction === 'parry' && this.parryCooldown <= 0 && this.stateTimer >= windup * 0.4) {
        this._startParry(bossPos, sound, lockOn);
      } else if (this.bufferedAction === 'dash' && this.dashCooldown <= 0 && this.stateTimer >= windup * 0.45) {
        this._startDash(moveInput, bossPos, sound, onDashStart);
      } else if (
        this.bufferedAction === 'fruit_z' &&
        (isDemonSlotActive ? this.demonCooldownZ <= 0 : this.fruitCooldownZ <= 0) &&
        this.stateTimer >= windup * 0.45
      ) {
        if (isDemonSlotActive) this._startDemonMoonSkill('z', moveInput, bossOrTargets, sound, lockOn);
        else this._startFruitSkill('z', moveInput, bossPos, sound, lockOn);
      } else if (
        this.bufferedAction === 'fruit_x' &&
        (isDemonSlotActive ? this.demonCooldownX <= 0 : this.fruitCooldownX <= 0) &&
        this.stateTimer >= windup * 0.45
      ) {
        if (isDemonSlotActive) this._startDemonMoonSkill('x', moveInput, bossOrTargets, sound, lockOn);
        else this._startFruitSkill('x', moveInput, bossPos, sound, lockOn);
      } else if (this.stateTimer >= windup + active + recovery * 0.42 && this.bufferedAction) {
        tryConsumeBuffer();
      } else if (this.stateTimer >= windup + active + recovery) {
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

    if (this.state !== 'fruit_dash' && this.state !== 'demon_z' && this.state !== 'demon_x') {
      this.x += this.vx * simDt;
      this.z += this.vz * simDt;
    }

    if (this.state !== 'fruit_dash' && this.state !== 'demon_z' && this.state !== 'demon_x' && this.state !== 'dead') {
      const sepTargets = Array.isArray(bossOrTargets) ? bossOrTargets : (bossPos ? [bossPos] : []);
      for (let i = 0; i < sepTargets.length; i++) {
        const enemy = sepTargets[i];
        if (!enemy || enemy.state === 'DEAD' || enemy.dissolving) continue;
        const dx = this.x - enemy.x;
        const dz = this.z - enemy.z;
        const dist = Math.hypot(dx, dz);
        const minDist = enemy.isBoss === false ? 1.85 : 2.65;
        if (dist > 0.001 && dist < minDist) {
          const push = minDist - dist;
          this.x += (dx / dist) * push;
          this.z += (dz / dist) * push;
        }
      }
    }

    // Va chạm trượt quanh cột đá còn nguyên
    if (pillars && this.state !== 'dead') {
      resolveCircleObstacles(this.x, this.z, PLAYER.hitRadius, pillars, _pillarOut);
      this.x = _pillarOut.x;
      this.z = _pillarOut.z;
    }

    // Ràng buộc chặt chẽ trong đấu trường / thánh địa Màn 10 / hầm ngục
    const clampedPos = this._clampPos(this.x, this.z);
    this.x = clampedPos.x;
    this.z = clampedPos.z;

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

    // Cập nhật vệt chém 3D (3 lớp chống cháy trắng + overlay Cổ Ngữ / Enma)
    if (this.slashGroup.visible) {
      this.slashTimer += simDt;
      const st = Math.min(1, this.slashTimer / this.slashDuration);
      this.slashGroup.rotation.y = THREE.MathUtils.lerp(this.slashStartAngle, this.slashEndAngle, 1 - Math.pow(1 - st, 2));
      const fade = st < 0.32 ? 1.0 : 1.0 - (st - 0.32) / 0.68;
      this.slashSmokeMat.opacity = fade * (this.slashSmokeMaxOpacity || 0.58);
      this.slashMat.opacity = fade * (this.slashBorderMaxOpacity || 0.92);
      this.slashCoreMat.opacity = fade * (this.slashCoreMaxOpacity || 0.68);
      if (this.slashRuneMesh.visible) {
        this.slashRuneMat.opacity = fade * 0.85;
      }
      if (this.enmaArcHigh?.visible || this.enmaArcLow?.visible) {
        this.enmaArcOuterMat.opacity = fade * 0.92;
        this.enmaArcCoreMat.opacity = fade * 0.96;
      }
      if (st >= 1) this.slashGroup.visible = false;
    }

    // Nhịp thở hào quang lưỡi kiếm khi đứng yên / di chuyển
    if (this.bladeAuraGroup && this.bladeAuraGroup.visible) {
      const auraPulse = 0.84 + Math.sin(performance.now() * 0.0062) * 0.16;
      const empBoost = this.empowered ? 1.25 : 1.0;
      this.bladeAuraOuterMat.opacity = 0.42 * auraPulse * empBoost;
      this.bladeAuraInnerMat.opacity = 0.54 * auraPulse * empBoost;
    }

    // Nhịp thở hào quang cổ tay & nắm đấm Quỷ Nguyệt (hiện ở cả đồ họa Thấp và Cao)
    if (this.hasDemonMoonStyle && this._activeWeaponKind() === 'brawler') {
      const nowT = performance.now() * 0.0055;
      const pulse = 0.78 + Math.sin(nowT) * 0.22;
      for (let i = 0; i < this.demonWristAuras.length; i++) {
        const da = this.demonWristAuras[i];
        da.bandMat.opacity = 0.78 + pulse * 0.2;
        da.auraMat.opacity = 0.62 + pulse * 0.32;
        da.fistRing.rotation.y += simDt * (i === 0 ? 3.2 : -3.2);
        const sc = 0.94 + Math.sin(nowT * 1.4 + i) * 0.08;
        da.fistRing.scale.set(sc, sc, sc);
      }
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
        this.bladeEdgeMat.std.emissiveIntensity = 2.55;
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

    const dtSafe = Math.max(0.001, rawDt);
    const weaponKind = this._activeWeaponKind();
    const holdingSword = weaponKind === 'sword' || weaponKind === 'dev_sword';
    const swordPart = this.parts.sword;

    if (this.state === 'run' || this.state === 'idle') {
      if (this.state === 'run') {
        this.walkPhase += speed * simDt * 1.45;
        const swing = Math.sin(this.walkPhase) * 0.62;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        this.bodyGroup.position.y = Math.abs(Math.cos(this.walkPhase)) * 0.08;
      } else {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
      }

      // Hòa trộn mượt giữa Đứng yên (thở nhẹ) và Chạy (vung tay ngược pha chân, xoay thân trên & lắc kiếm trễ pha)
      const targetBlend = this.state === 'run' ? Math.min(1, speed / 4.2) : 0;
      const blendK = 1 - Math.exp(-10 * dtSafe);
      this.locomotionBlend = THREE.MathUtils.lerp(this.locomotionBlend, targetBlend, blendK);
      const b = this.locomotionBlend;

      const breath = Math.sin(performance.now() * 0.0028);
      const strideSin = Math.sin(this.walkPhase);
      const strideBounce = Math.abs(Math.cos(this.walkPhase));

      // Tay trái ngược pha chân trái; tay phải ngược pha chân phải (giảm biên độ khi cầm kiếm)
      const idleLeftArmX = breath * 0.05;
      const idleLeftArmZ = 0.04 + breath * 0.015;
      const runLeftArmX = -strideSin * 0.66;
      const runLeftArmZ = 0.1 + Math.abs(strideSin) * 0.05;

      const idleRightArmX = -0.25 + breath * 0.05;
      const idleRightArmZ = -0.22 - breath * 0.015;
      const runRightArmX = holdingSword ? -0.18 + strideSin * 0.34 : strideSin * 0.66;
      const runRightArmZ = holdingSword ? -0.24 - Math.abs(strideSin) * 0.04 : -0.1 - Math.abs(strideSin) * 0.05;

      // Xoay thân trên nhẹ theo nhịp bước chạy
      const idleTorsoX = 0.04 + breath * 0.025;
      const idleTorsoY = -0.12;
      const runTorsoX = 0.18 + strideBounce * 0.03;
      const runTorsoY = -strideSin * (holdingSword ? 0.13 : 0.16);
      const runTorsoZ = strideSin * 0.03;

      const poseK = 1 - Math.exp(-14 * dtSafe);
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, THREE.MathUtils.lerp(idleLeftArmX, runLeftArmX, b), poseK);
      leftArm.rotation.y = THREE.MathUtils.lerp(leftArm.rotation.y, 0, poseK);
      leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, THREE.MathUtils.lerp(idleLeftArmZ, runLeftArmZ, b), poseK);

      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, THREE.MathUtils.lerp(idleRightArmX, runRightArmX, b), poseK);
      rightArm.rotation.y = THREE.MathUtils.lerp(rightArm.rotation.y, 0, poseK);
      rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, THREE.MathUtils.lerp(idleRightArmZ, runRightArmZ, b), poseK);

      torso.rotation.x = THREE.MathUtils.lerp(torso.rotation.x, THREE.MathUtils.lerp(idleTorsoX, runTorsoX, b), poseK);
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, THREE.MathUtils.lerp(idleTorsoY, runTorsoY, b), poseK);
      torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, THREE.MathUtils.lerp(0, runTorsoZ, b), poseK);

      if (swordPart) {
        // Nhịp lắc kiếm trễ pha (walkPhase - 0.5) & nghiêng nhẹ mũi kiếm về sau khi chạy
        const swordLag = Math.sin(this.walkPhase - 0.5);
        const swordTargetX = this.swordIdleBaseX + breath * 0.035 * (1 - b) + (0.24 + swordLag * 0.12) * b;
        const swordTargetY = swordLag * 0.06 * b;
        const swordTargetZ = breath * 0.02 * (1 - b) + (-0.08 + swordLag * 0.1) * b;
        swordPart.rotation.x = THREE.MathUtils.lerp(swordPart.rotation.x, swordTargetX, poseK);
        swordPart.rotation.y = THREE.MathUtils.lerp(swordPart.rotation.y, swordTargetY, poseK);
        swordPart.rotation.z = THREE.MathUtils.lerp(swordPart.rotation.z, swordTargetZ, poseK);
      }
    } else {
      // Ưu tiên 100% hoạt ảnh chiến đấu: ngắt ngay lắc kiếm & hòa trộn di chuyển
      this.locomotionBlend = 0;
      if (swordPart) swordPart.rotation.set(this.swordIdleBaseX, 0, 0);

      if (this.state === 'dash') {
        leftLeg.rotation.x = -0.5;
        rightLeg.rotation.x = 0.55;
        leftArm.rotation.x = 0.65;
        rightArm.rotation.x = 0.85;
        rightArm.rotation.z = -0.35;
        torso.rotation.set(0.45, 0, 0);
      } else if (this.state === 'fruit_dash' || this.state === 'demon_z') {
        leftLeg.rotation.x = -0.65;
        rightLeg.rotation.x = 0.7;
        leftArm.rotation.x = 0.8;
        rightArm.rotation.set(-1.3, 0.1, -1.2);
        torso.rotation.set(0.55, 0.6, 0);
      } else if (this.state === 'demon_x') {
        leftLeg.rotation.x = 0.38;
        rightLeg.rotation.x = -0.42;
        torso.rotation.set(0.34, Math.sin(performance.now() * 0.035) * 0.45, 0);
        rightArm.rotation.set(-1.65, 0.2, -0.2);
        leftArm.rotation.set(-1.45, -0.2, 0.2);
      } else if (this.state === 'fruit_cast') {
        leftLeg.rotation.x = 0.25;
        rightLeg.rotation.x = -0.25;
        torso.rotation.set(0.24, 0, 0);
        rightArm.rotation.set(-1.55, 0, -0.15);
        leftArm.rotation.set(-0.95, 0, 0.18);
      } else if (this.state.startsWith('attack')) {
        const idx = this.state === 'attack1' ? 0 : this.state === 'attack2' ? 1 : 2;
        const isBrawler = this._activeWeaponKind() === 'brawler';
        const isDemon = isBrawler && this.hasDemonMoonStyle;
        const step = isDemon ? DEMON_MOON.combo[idx] : isBrawler ? PLAYER.brawler : PLAYER.combo[idx];
        const spdMul = isBrawler ? 1.0 : this._getSwordSpec().speedMul;
        const windup = step.windup / spdMul;
        const active = step.active / spdMul;
        const recovery = step.recovery / spdMul;
        const total = windup + active + recovery;
        const p = Math.min(1, this.stateTimer / total);
        const wP = Math.min(1, this.stateTimer / windup);
        const aP = THREE.MathUtils.clamp((this.stateTimer - windup) / active, 0, 1);

        if (isBrawler) {
          // Hoạt ảnh đấm cận chiến nhanh dứt khoát (trái -> phải -> móc đôi)
          const punch = this.stateTimer < windup ? -0.45 * wP : 1.0 - aP * 0.25;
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
          const swingYaw = this.stateTimer < windup
            ? THREE.MathUtils.lerp(0, -1.15, wP)
            : THREE.MathUtils.lerp(-1.15, 1.15, aP);
          torso.rotation.set(0.16, swingYaw * 0.7, 0);
          rightArm.rotation.set(-1.25, swingYaw * 0.5, -1.1);
          leftArm.rotation.set(-0.6, 0.5, 0.25);
        } else if (idx === 1) {
          // Nhịp 2: chém ngược trái -> phải
          const swingYaw = this.stateTimer < windup
            ? THREE.MathUtils.lerp(0.95, 1.25, wP)
            : THREE.MathUtils.lerp(1.25, -1.15, aP);
          torso.rotation.set(0.18, swingYaw * 0.7, 0);
          rightArm.rotation.set(-1.18, swingYaw * 0.45, 0.9);
          leftArm.rotation.set(-0.5, -0.4, 0.2);
        } else {
          // Nhịp 3: giơ cao bổ thẳng xuống mạnh
          if (this.stateTimer < windup) {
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
      }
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

    // Dải đai vàng Luffy, ruy băng đỏ & vạt áo haori Nguyệt Võ sư đung đưa mượt theo gió/chạy
    const skinT = performance.now() * 0.0042;
    const runAmp = Math.min(1.0, speed / 7.0);
    for (let i = 0; i < this.skinSwayParts.length; i++) {
      const sp = this.skinSwayParts[i];
      sp.pivot.rotation.x = sp.baseX + runAmp * 0.42 + Math.sin(skinT + sp.phase) * (sp.amp * (0.35 + runAmp * 0.65));
      sp.pivot.rotation.z = sp.baseZ + Math.cos(skinT * 0.85 + sp.phase) * (sp.amp * 0.28);
    }

    // Pool khí chất nhẹ (hơi nước Luffy / sương ánh trăng & tàn lửa Nguyệt Võ sư)
    for (let i = 0; i < this.skinAuraPool.length; i++) {
      const a = this.skinAuraPool[i];
      if (!a.visible) continue;
      const ph = skinT * a.userData.speed + a.userData.phase;
      if (a.userData.isPetal) {
        const rad = a.userData.radius;
        a.position.x = Math.cos(ph) * rad;
        a.position.z = Math.sin(ph) * rad;
        a.position.y = a.userData.baseY + Math.sin(ph * 1.4) * 0.18;
        a.rotation.x += rawDt * 2.2;
        a.rotation.y += rawDt * 1.6;
      } else {
        a.rotation.y = ph * 0.7;
        a.position.y = a.userData.baseY + Math.sin(ph * 0.9) * 0.12;
      }
    }
  }

  updateCamera(camera, rawDt, bossOrTargets, pillars, shakeOffset, shakeRoll, isTitle, lockOn = false) {
    const bossPos = this._resolveTarget(bossOrTargets);
    if (isTitle) {
      if (Math.abs(camera.near - CAMERA.defaultNear) > 0.005) {
        camera.near = CAMERA.defaultNear;
        camera.updateProjectionMatrix();
      }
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

    if (this.firstPerson) {
      this.camTargetPitch = THREE.MathUtils.clamp(this.camTargetPitch, -0.72, 0.68);
      this.camYaw = dampAngle(this.camYaw, this.camTargetYaw, CAMERA.dampRot * 1.25, rawDt);
      const kr = 1 - Math.exp(-CAMERA.dampRot * 1.25 * rawDt);
      this.camPitch += (this.camTargetPitch - this.camPitch) * kr;

      const baseEye = this.firstPersonClampFn ? this.firstPersonClampFn(this.x, this.z) : { x: this.x, z: this.z };
      const eyeY = CAMERA.firstPersonEyeHeight + (this.group.position.y || 0);
      _camTargetPos.set(baseEye.x, eyeY, baseEye.z);
      const kp = 1 - Math.exp(-26 * rawDt);
      this.camPos.lerp(_camTargetPos, kp);
      if (this.firstPersonClampFn) {
        const reClamped = this.firstPersonClampFn(this.camPos.x, this.camPos.z);
        this.camPos.x = reClamped.x;
        this.camPos.z = reClamped.z;
      }

      const cp = Math.cos(this.camPitch);
      const sp = Math.sin(this.camPitch);
      const fx = -Math.sin(this.camYaw) * cp;
      const fy = -sp;
      const fz = -Math.cos(this.camYaw) * cp;

      camera.position.set(
        this.camPos.x + shakeOffset.x,
        this.camPos.y + shakeOffset.y,
        this.camPos.z + shakeOffset.z,
      );
      this.camLook.set(this.camPos.x + fx * 8.0, this.camPos.y + fy * 8.0, this.camPos.z + fz * 8.0);
      camera.lookAt(this.camLook);
      if (Math.abs(shakeRoll) > 0.0001) {
        camera.rotation.z += shakeRoll;
      }

      let projDirty = false;
      if (Math.abs(camera.near - CAMERA.firstPersonNear) > 0.005) {
        camera.near = CAMERA.firstPersonNear;
        projDirty = true;
      }
      if (Math.abs(this.currentFov - CAMERA.fovFirstPerson) > 0.05 || Math.abs(camera.fov - CAMERA.fovFirstPerson) > 0.05) {
        this.currentFov = CAMERA.fovFirstPerson;
        camera.fov = CAMERA.fovFirstPerson;
        projDirty = true;
      }
      if (projDirty) camera.updateProjectionMatrix();
      return;
    }

    const isPortrait = camera.aspect < 0.85;
    if (lockOn && bossPos) {
      const dx = bossPos.x - this.x;
      const dz = bossPos.z - this.z;
      if (Math.hypot(dx, dz) > 0.25) {
        this.camTargetYaw = Math.atan2(-dx, -dz);
        this.camTargetPitch = THREE.MathUtils.clamp(this.camTargetPitch, -0.05, 0.42);
      }
      this.camYaw = dampAngle(this.camYaw, this.camTargetYaw, CAMERA.dampLock, rawDt);
    } else {
      this.camYaw = dampAngle(this.camYaw, this.camTargetYaw, CAMERA.dampRot, rawDt);
    }
    const kr = 1 - Math.exp(-CAMERA.dampRot * rawDt);
    this.camPitch += (this.camTargetPitch - this.camPitch) * kr;

    // Trục camera qua vai phải
    const aspectScale = isPortrait ? 0.22 : camera.aspect < 1.15 ? 0.65 : 1.0;
    const effectiveShoulder = CAMERA.shoulderOffset * aspectScale;
    const rx = Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);
    const fx = -Math.sin(this.camYaw);
    const fz = -Math.cos(this.camYaw);

    const pivotX = this.x + rx * effectiveShoulder;
    const pivotY = CAMERA.heightOffset;
    const pivotZ = this.z + rz * effectiveShoulder;

    const isDashing = this.state === 'fruit_dash' || this.state === 'dash' || this.state === 'demon_z';
    const portraitBoost = isPortrait ? 1.85 : 0;
    const dist = CAMERA.distance + portraitBoost + (isDashing ? 0.65 : this.isSprinting ? 0.35 : 0);
    const cp = Math.cos(this.camPitch);
    const sp = Math.sin(this.camPitch);

    const isTallBossLock = Boolean(lockOn && bossPos && (bossPos.chestHeight || 3.35) > 3.6);
    const bossLift = isTallBossLock ? Math.min(0.85, ((bossPos.chestHeight || 3.35) - 3.35) * 0.35) : 0;

    let desiredX = pivotX + Math.sin(this.camYaw) * cp * dist;
    let desiredY = pivotY + sp * dist + bossLift;
    let desiredZ = pivotZ + Math.cos(this.camYaw) * cp * dist;

    // Tự kéo gần và nâng nhẹ khi sát cột đá hoặc mép đấu trường / tường hành lang
    const pullT = this.boundsCameraPullFn
      ? this.boundsCameraPullFn(this.x, this.z, desiredX, desiredZ, pillars)
      : cameraPullInFraction(this.x, this.z, desiredX, desiredZ, pillars, ARENA.radius - 0.45, 0.55);
    if (pullT < 0.999) {
      desiredX = THREE.MathUtils.lerp(pivotX, desiredX, pullT);
      desiredZ = THREE.MathUtils.lerp(pivotZ, desiredZ, pullT);
      desiredY += (1 - pullT) * 0.72;
    }
    if (desiredY < ARENA.cameraMinHeight) {
      desiredY = ARENA.cameraMinHeight;
    }
    _camTargetPos.set(desiredX, desiredY, desiredZ);

    if (lockOn && bossPos) {
      _camLookTarget.set(
        bossPos.x,
        Math.max(1.1, Math.min(3.55, (bossPos.chestHeight || 2.2) * 0.72)),
        bossPos.z,
      );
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

    let projDirty = false;
    if (Math.abs(camera.near - CAMERA.defaultNear) > 0.005) {
      camera.near = CAMERA.defaultNear;
      projDirty = true;
    }
    const targetFov = isDashing ? CAMERA.fovDash : this.isSprinting ? CAMERA.fovSprint : CAMERA.fovNormal;
    if (Math.abs(this.currentFov - targetFov) > 0.05 || Math.abs(camera.fov - targetFov) > 0.1) {
      this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-10 * rawDt));
      camera.fov = this.currentFov;
      projDirty = true;
    }
    if (projDirty) {
      camera.updateProjectionMatrix();
    }
  }
}

import * as THREE from 'three';
import {
  ARENA,
  BOSS,
  CAMERA,
  DEMON_MOON,
  FRUIT_BY_ID,
  GRAPHICS,
  PLAYER,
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
  const g = ctx.createLinearGradient(0, 128, 0, 0);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
  g.addColorStop(0.14, 'rgba(255, 255, 255, 0.72)');
  g.addColorStop(0.58, 'rgba(255, 255, 255, 0.96)');
  g.addColorStop(0.92, 'rgba(255, 255, 255, 0.85)');
  g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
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
  shape.moveTo(width * 0.18, 0.04);
  shape.quadraticCurveTo(width * 0.34 + curve * 0.46, length * 0.53, curve + width * 0.02, length * 0.93);
  shape.lineTo(curve + width * 0.12, length + 0.13);
  shape.quadraticCurveTo(width * 0.58 + curve * 0.48, length * 0.54, width * 0.5, 0.04);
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
    this.equippedSlot = 'sword'; // 'sword' | 'brawler' | 'fruit'
    this.lastWeaponSlot = 'sword'; // 'sword' | 'brawler'
    this.equippedSwordId = 'rune';
    this.equippedFruitId = null;
    this.hasDemonMoonStyle = false;
    this.vfx = null;
    this.particles = null;
    this.combat = null;
    this.onBloomPulse = null;
    this.brawlerGlows = [];
    this.demonWristAuras = [];
    this.swordTsubas = {};
    this.boundsClampFn = null;
    this.boundsCameraPullFn = null;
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

    // Lưỡi katana cong vát cạnh & sống mép phát sáng
    const katanaBladeGeo = createCurvedKatanaBladeGeometry(1.98, 0.145, 0.18, 0.024);
    katanaBladeGeo.rotateY(Math.PI / 2);
    const bladeBody = this._addMesh(swordPivot, katanaBladeGeo, bladeSteel);
    bladeBody.position.y = 0.17;

    const katanaEdgeGeo = createCurvedKatanaEdgeGeometry(1.95, 0.145, 0.18, 0.032);
    katanaEdgeGeo.rotateY(Math.PI / 2);
    const runeCore = this._addMesh(swordPivot, katanaEdgeGeo, bladeEdge, false, false);
    runeCore.position.y = 0.17;

    // Vỏ hào quang 2 lớp ôm dọc lưỡi kiếm khi đứng yên & di chuyển
    const bladeAuraTex = createBladeAuraTexture();
    this.bladeAuraGroup = new THREE.Group();
    this.bladeAuraGroup.position.y = 0.17;
    this.bladeAuraOuterMat = new THREE.MeshBasicMaterial({
      map: bladeAuraTex,
      color: 0x0d9488,
      transparent: true,
      opacity: 0.42,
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
    this.bladeAuraOuter = new THREE.Mesh(katanaBladeGeo, this.bladeAuraOuterMat);
    this.bladeAuraOuter.scale.set(1.48, 1.03, 2.35);
    this.bladeAuraInner = new THREE.Mesh(katanaBladeGeo, this.bladeAuraInnerMat);
    this.bladeAuraInner.scale.set(1.22, 1.015, 1.48);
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

  _getSwordSpec() {
    return SWORD_BY_ID[this.equippedSwordId] || SWORD_BY_ID.rune;
  }

  setEquippedSword(swordId) {
    const id = swordId && SWORD_BY_ID[swordId] ? swordId : 'rune';
    this.equippedSwordId = id;
    const spec = SWORD_BY_ID[id];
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
    applyPairColor(this.bladeEdgeMat, spec.edgeColor, spec.edgeEmissive, 1.55);
    applyPairColor(this.swordTrimMat, spec.tsubaColor);
    applyPairColor(this.scabbardMat, spec.scabbardColor);

    if (this.bladeAuraOuterMat) {
      this.bladeAuraOuterMat.color.setHex(spec.auraOuterColor || spec.edgeColor);
    }
    if (this.bladeAuraInnerMat) {
      this.bladeAuraInnerMat.color.setHex(spec.auraInnerColor || 0xffffff).multiplyScalar(1.32);
    }

    for (const [key, grp] of Object.entries(this.swordTsubas)) {
      if (grp) grp.visible = key === id;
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

  _syncWeaponHandsVisual() {
    const weapon = this._activeWeaponKind();
    const isBrawler = weapon === 'brawler';
    const isDemon = isBrawler && this.hasDemonMoonStyle;
    if (this.parts.sword) this.parts.sword.visible = !isBrawler;
    if (this.bladeAuraGroup) this.bladeAuraGroup.visible = !isBrawler;
    if (this.parts.scabbard) this.parts.scabbard.visible = !isBrawler;
    for (const g of this.brawlerGlows) {
      g.visible = isBrawler && !isDemon;
    }
    for (const da of this.demonWristAuras) {
      da.grp.visible = isDemon;
    }
  }

  setEquippedSlot(slotId) {
    const next = slotId === 'brawler' ? 'brawler' : slotId === 'fruit' ? 'fruit' : 'sword';
    this.equippedSlot = next;
    if (next === 'brawler' || next === 'sword') {
      this.lastWeaponSlot = next;
    }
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
      if (obj.isMesh && obj.userData.matEntry) {
        obj.material = this.useStandard ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.castShadow = preset.shadowsEnabled && obj.userData.matEntry !== this.visorMat;
      }
    });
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
    if (healDelta) {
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
    const dmg = Math.round(computeFruitSkillDamage(fruit.id, key, this.stageId) * (this.blessingEffects?.dmgMul ?? 1.0));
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
    const dmg = Math.round(computeDemonMoonSkillDamage(key, this.stageId) * (this.blessingEffects?.dmgMul ?? 1.0));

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
            damage: Math.round(computeDemonMoonComboDamage(idx, this.stageId) * dmgMul),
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
            damage: Math.round(computeSwordComboDamage(sword.id, idx, this.stageId) * dmgMul),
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
          const moveMul = this.blessingEffects?.moveSpeedMul ?? 1.0;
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

  updateCamera(camera, rawDt, bossOrTargets, pillars, shakeOffset, shakeRoll, isTitle, lockOn = false) {
    const bossPos = this._resolveTarget(bossOrTargets);
    if (isTitle) {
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

    const targetFov = isDashing ? CAMERA.fovDash : this.isSprinting ? CAMERA.fovSprint : CAMERA.fovNormal;
    if (Math.abs(this.currentFov - targetFov) > 0.05) {
      this.currentFov += (targetFov - this.currentFov) * (1 - Math.exp(-10 * rawDt));
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }
}

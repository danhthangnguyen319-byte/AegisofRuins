import * as THREE from 'three';
import {
  ARENA,
  BOSS,
  DEMON_MOON,
  DUNGEON,
  ENCOUNTER_FX,
  IGRIS,
  JUICE,
  MINIONS,
  PLAYER,
  STAGES,
  computeIgrisBossStats,
  computeScaledBossStats,
  getBossEvolutionSpec,
  getBossRewardCoins,
} from './config.js';
import { normalizeAngle, pointInSector, pointInOrientedBox, pointOnExpandingRing, resolveCircleObstacles } from './combat.js';

const _pillarOut = { x: 0, z: 0, hitIndex: -1 };

function createContactShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(6, 4, 10, 0.88)');
  g.addColorStop(0.55, 'rgba(6, 4, 10, 0.45)');
  g.addColorStop(1, 'rgba(6, 4, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createMatPair(stdOpts, lambertOpts) {
  return {
    std: new THREE.MeshStandardMaterial(stdOpts),
    low: new THREE.MeshLambertMaterial(lambertOpts),
    baseColor: new THREE.Color(stdOpts.color),
    baseEmissive: new THREE.Color(stdOpts.emissive !== undefined ? stdOpts.emissive : 0x000000),
    baseEmissiveIntensity: stdOpts.emissiveIntensity !== undefined ? stdOpts.emissiveIntensity : 0,
  };
}

function dampAngle(current, target, lambda, dt) {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function createTelegraphTexture(kind) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  if (kind === 'lane') {
    // Base transparent dark crimson lane with rune chevrons & side borders
    const bg = ctx.createLinearGradient(0, size, 0, 0);
    bg.addColorStop(0, 'rgba(200, 26, 26, 0.38)');
    bg.addColorStop(0.5, 'rgba(180, 18, 22, 0.24)');
    bg.addColorStop(1, 'rgba(220, 38, 38, 0.42)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Side double borders
    ctx.strokeStyle = 'rgba(255, 226, 200, 0.92)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(8, size);
    ctx.moveTo(size - 8, 0);
    ctx.lineTo(size - 8, size);
    ctx.stroke();

    // Inner rune ticks & forward chevrons
    ctx.strokeStyle = 'rgba(255, 196, 150, 0.65)';
    ctx.lineWidth = 4;
    for (let y = size - 28; y >= 28; y -= 52) {
      ctx.beginPath();
      ctx.moveTo(36, y + 18);
      ctx.lineTo(size / 2, y - 8);
      ctx.lineTo(size - 36, y + 18);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 232, 210, 0.4)';
    ctx.setLineDash([12, 10]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(size / 2, size);
    ctx.lineTo(size / 2, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Radial rune circle / sector base pattern
    const cx = size / 2;
    const cy = size / 2;
    const maxR = size / 2 - 4;
    const g = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR);
    g.addColorStop(0, 'rgba(220, 30, 30, 0.42)');
    g.addColorStop(0.65, 'rgba(180, 18, 22, 0.25)');
    g.addColorStop(0.95, 'rgba(255, 92, 66, 0.45)');
    g.addColorStop(1, 'rgba(255, 210, 190, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.fill();

    // Concentric engraved rings
    ctx.strokeStyle = 'rgba(255, 224, 196, 0.62)';
    ctx.lineWidth = 3;
    for (const frac of [0.35, 0.62, 0.88, 0.96]) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Radial rune spokes & ticks
    ctx.strokeStyle = 'rgba(255, 214, 178, 0.52)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = i % 2 === 0 ? maxR * 0.35 : maxR * 0.62;
      const r1 = maxR * 0.95;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createExtrudedShape(points, depth, bevelSize = 0.08, bevelThickness = 0.1, bevelSegments = 2) {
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

function createSweptHornGeometry(side, scale = 1.0) {
  const pts = [
    new THREE.Vector3(side * 0.42 * scale, 0.46 * scale, 0.02 * scale),
    new THREE.Vector3(side * 0.92 * scale, 0.72 * scale, -0.18 * scale),
    new THREE.Vector3(side * 1.24 * scale, 1.18 * scale, -0.48 * scale),
    new THREE.Vector3(side * 1.1 * scale, 1.62 * scale, -0.26 * scale),
  ];
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 10, 0.13 * scale, 6, false);
  // Vuốt nhọn dần về phía ngọn sừng
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const radialSegs = 7;
  const tubularSegs = 10;
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const taper = Math.max(0.14, 1.0 - t * 0.86);
    curve.getPointAt(t, center);
    for (let j = 0; j < radialSegs; j++) {
      const idx = i * radialSegs + j;
      if (idx < pos.count) {
        tmp.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(taper).add(center);
        pos.setXYZ(idx, tmp.x, tmp.y, tmp.z);
      }
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createPauldronArcGeometry(outerR, thickness, height, arcRad) {
  const pts = [
    new THREE.Vector2(outerR - thickness, -height * 0.5),
    new THREE.Vector2(outerR, -height * 0.46),
    new THREE.Vector2(outerR * 1.04, 0.04 * height),
    new THREE.Vector2(outerR * 0.88, height * 0.48),
    new THREE.Vector2(outerR * 0.58, height * 0.56),
    new THREE.Vector2(outerR * 0.52, height * 0.42),
    new THREE.Vector2(outerR - thickness, 0),
    new THREE.Vector2(outerR - thickness, -height * 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 10, -arcRad / 2, arcRad);
  geo.computeVertexNormals();
  return geo;
}

export class Boss {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.meleeGroup = new THREE.Group();
    this.chargerGroup = new THREE.Group();
    this.meleeGroup.visible = false;
    this.chargerGroup.visible = false;
    this.group.add(this.bodyGroup, this.meleeGroup, this.chargerGroup);
    this.activeBody = this.bodyGroup;

    this.materialEntries = [];
    this.glowEntries = [];
    this.minionParts = { melee: {}, charger: {} };
    this.useStandard = true;

    // Stage & 1v1 entity metadata
    this.stageIndex = 0;
    this.waveIndex = 4;
    this.stageCfg = STAGES[0];
    this.entityType = 'boss'; // 'boss' | 'melee' | 'charger'
    this.isBoss = true;
    this.hitRadius = BOSS.hitRadius;
    this.chestHeight = BOSS.chestHeight;
    this.bossEvoScale = 1.0;
    this.bossEvoSpec = getBossEvolutionSpec(0);
    this.rewardCoins = MINIONS.bossRewardCoins;

    // Gameplay state
    this.name = STAGES[0].bossName;
    this.x = 0;
    this.z = -5.5;
    this.yaw = 0; // Quay về phía +Z (về phía người chơi)
    this.hp = STAGES[0].bossMaxHp;
    this.maxHp = STAGES[0].bossMaxHp;
    this.phase = 1;
    this.phase2Triggered = false;

    // Hiệu ứng tan biến 0.75s khi hạ gục
    this.dissolving = false;
    this.dissolveTimer = 0;

    // Máy trạng thái 5 bước: IDLE -> APPROACH -> TELEGRAPH -> ATTACK -> RECOVER (kèm PHASE2, DEAD)
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.attackOrder = ['sweep', 'charge', 'slam'];
    this.attackCursor = 0;
    this.currentAttack = 'sweep';
    this.chainRemaining = 0;
    this.attackHitApplied = false;
    this.slamWaveSpawned = false;
    this.chargeStart = { x: 0, z: 0 };
    this.chargeEnd = { x: 0, z: 0 };
    this.chargeDir = { x: 0, z: 1 };
    this.telegraphOrigin = { x: 0, z: 0 };
    this.telegraphYaw = 0;

    // Sóng vòng tròn mở rộng (chiêu slam)
    this.waveActive = false;
    this.waveRadius = 0;
    this.waveOrigin = { x: 0, z: 0 };
    this.waveHitPlayer = false;

    // Pooled hazard states (4 chiêu Boss tiến hóa)
    this.spikePool = [];
    this.spikeWaveHitApplied = false;
    this.meteorZoneCenter = { x: 0, z: 0 };
    this.meteorPool = [];
    this.halfWaveActive = false;
    this.phantomLanes = [
      { ox: 0, oz: 0, yaw: 0, ex: 0, ez: 0 },
      { ox: 0, oz: 0, yaw: 0, ex: 0, ez: 0 },
    ];

    // Xung gầm chuyển pha 2 (chỉ để hiệu ứng, không gây sát thương)
    this.roarPulseScale = 0;

    // Juice & Stun
    this.stunTimer = 0;
    this.stunDuration = 1.5;
    this.flashTimer = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeAmp = 0;
    this.shakePhase = 0;
    this.stepPhase = 0;
    this.lastStepSign = 1;
    this.parts = {};
    this.evoParts = {
      spikes: [],
      swordTrim: null,
      halo: null,
      horns: [],
      capeSegments: [],
      capeRoot: null,
      dualCore: null,
      wings: null,
      baseAura: null,
      crown: null,
      grandAura: null,
    };

    this._buildModel();
    this._buildMinionModels();
    this._buildTelegraphs();
    this._buildHazardPools();
    this._buildShockwave();
    this._buildPortal();
    this._buildContactShadow();

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.scene.add(this.group);
  }

  _regMat(stdOpts, lambertOpts, isCoreGlow = false) {
    const resolvedStd = isCoreGlow ? { ...stdOpts, toneMapped: false } : stdOpts;
    const entry = createMatPair(resolvedStd, lambertOpts);
    this.materialEntries.push(entry);
    if (isCoreGlow) this.glowEntries.push(entry);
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
    // Hắc diện xám đậm nhám tương phản mạnh với giáp thép bạc sáng & đồng vát cạnh dưới nắng trưa
    const obsidian = this._regMat(
      { color: 0x3a4556, roughness: 0.54, metalness: 0.38, envMapIntensity: 0.62 },
      { color: 0x485568 },
    );
    const ironPlate = this._regMat(
      { color: 0x6e7b8f, roughness: 0.28, metalness: 0.8, envMapIntensity: 0.88 },
      { color: 0x8290a6 },
    );
    const silverEdge = this._regMat(
      { color: 0x9faabd, roughness: 0.22, metalness: 0.9, envMapIntensity: 0.92 },
      { color: 0xb1bccf },
    );
    const bronze = this._regMat(
      { color: 0xc89538, roughness: 0.28, metalness: 0.88, envMapIntensity: 0.9 },
      { color: 0xd4a24a },
    );
    const coreGlow = this._regMat(
      {
        color: 0xffa62b,
        emissive: 0xd95800,
        emissiveIntensity: 2.3,
        roughness: 0.14,
        metalness: 0.22,
      },
      {
        color: 0xffa62b,
        emissive: 0xd95800,
        emissiveIntensity: 1.4,
      },
      true,
    );
    this.coreMatEntry = coreGlow;

    const jointGeo = new THREE.IcosahedronGeometry(0.42, 1);
    const thighGeo = new THREE.CylinderGeometry(0.48, 0.38, 1.18, 8);
    const greaveGeo = new THREE.CylinderGeometry(0.44, 0.52, 1.08, 8);
    const footGeo = createExtrudedShape(
      [[-0.44, -0.22], [0.44, -0.22], [0.36, 0.24], [-0.36, 0.24]],
      0.95,
      0.06,
      0.06,
      1,
    );
    footGeo.rotateX(Math.PI / 2);
    const kneeGeo = createExtrudedShape(
      [[0, 0.34], [0.32, 0.06], [0.22, -0.28], [0, -0.44], [-0.22, -0.28], [-0.32, 0.06]],
      0.16,
      0.05,
      0.06,
      1,
    );

    // Chân trụ giáp cổ có khớp cầu, ống chân thuôn & giáp gối nhọn
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.86, 1.98, 0);
      this._addMesh(legPivot, jointGeo, obsidian);
      const thigh = this._addMesh(legPivot, thighGeo, obsidian);
      thigh.position.y = -0.52;
      const kneeBall = this._addMesh(legPivot, new THREE.SphereGeometry(0.38, 8, 6), obsidian);
      kneeBall.position.set(0, -1.04, 0.04);
      const kneeShield = this._addMesh(legPivot, kneeGeo, bronze);
      kneeShield.position.set(0, -1.02, 0.44);
      const shin = this._addMesh(legPivot, greaveGeo, ironPlate);
      shin.position.set(0, -1.48, 0.06);
      const boot = this._addMesh(legPivot, footGeo, silverEdge);
      boot.position.set(0, -1.9, 0.22);
      this.bodyGroup.add(legPivot);
      if (side < 0) this.parts.leftLeg = legPivot;
      else this.parts.rightLeg = legPivot;
    }

    // Hông chữ V & giáp hông (tassets) vát cạnh
    const pelvisGeo = createExtrudedShape(
      [[-1.08, 0.42], [1.08, 0.42], [0.76, -0.42], [0, -0.62], [-0.76, -0.42]],
      1.18,
      0.08,
      0.08,
      1,
    );
    const pelvis = this._addMesh(this.bodyGroup, pelvisGeo, obsidian);
    pelvis.position.y = 2.15;
    const beltGeo = new THREE.CylinderGeometry(1.16, 1.06, 0.22, 8);
    const belt = this._addMesh(this.bodyGroup, beltGeo, bronze);
    belt.scale.set(1.06, 1.0, 0.72);
    belt.position.y = 2.48;

    const tassetGeo = createExtrudedShape(
      [[-0.36, 0.48], [0.36, 0.48], [0.46, -0.34], [0, -0.66], [-0.46, -0.34]],
      0.14,
      0.04,
      0.05,
      1,
    );
    for (const side of [-1, 1]) {
      const tasset = this._addMesh(this.bodyGroup, tassetGeo, ironPlate);
      tasset.position.set(side * 0.78, 1.76, 0.72);
      tasset.rotation.set(-0.2, side * 0.24, side * 0.08);
      const tTrim = this._addMesh(this.bodyGroup, createExtrudedShape([[-0.18, 0.3], [0.18, 0.3], [0, -0.45]], 0.16, 0.02, 0.03, 1), bronze);
      tTrim.position.set(side * 0.78, 1.72, 0.78);
      tTrim.rotation.set(-0.2, side * 0.24, side * 0.08);
    }

    // Thân trên hình chữ V thuôn xuống eo bằng ExtrudeGeometry vát cạnh
    const torso = new THREE.Group();
    torso.position.y = 2.52;
    this.bodyGroup.add(torso);
    this.parts.torso = torso;

    const cuirassGeo = createExtrudedShape(
      [
        [-1.48, 1.88],
        [-0.78, 2.08],
        [0.78, 2.08],
        [1.48, 1.88],
        [1.26, 0.92],
        [0.86, 0.02],
        [0, -0.18],
        [-0.86, 0.02],
        [-1.26, 0.92],
      ],
      1.36,
      0.12,
      0.14,
      2,
    );
    this._addMesh(torso, cuirassGeo, obsidian);

    // Tấm ức vát sắc & gờ xương sống sau lưng
    const pecGeo = createExtrudedShape(
      [[-0.95, 0.44], [0.95, 0.44], [0.68, -0.34], [0, -0.52], [-0.68, -0.34]],
      0.34,
      0.06,
      0.08,
      1,
    );
    const chestPlate = this._addMesh(torso, pecGeo, ironPlate);
    chestPlate.position.set(0, 1.44, 0.68);
    const collarGeo = new THREE.CylinderGeometry(0.92, 1.18, 0.34, 8);
    const collar = this._addMesh(torso, collarGeo, bronze);
    collar.scale.set(1.18, 1.0, 0.85);
    collar.position.set(0, 2.04, 0.02);

    const spineGeo = createExtrudedShape(
      [[-0.36, 0.96], [0.36, 0.96], [0.22, -0.88], [0, -1.04], [-0.22, -0.88]],
      0.42,
      0.05,
      0.06,
      1,
    );
    const spine = this._addMesh(torso, spineGeo, silverEdge);
    spine.position.set(0, 1.08, -0.88);

    // Hốc lõi năng lượng hình thoi + 2 vòng đồng xoay chậm đối chiều
    const diamondFrameGeo = createExtrudedShape(
      [[0, 0.72], [0.62, 0], [0, -0.72], [-0.62, 0]],
      0.24,
      0.05,
      0.06,
      1,
    );
    const coreSocket = this._addMesh(torso, diamondFrameGeo, bronze);
    coreSocket.position.set(0, 1.12, 0.76);

    const coreCrystal = this._addMesh(torso, new THREE.OctahedronGeometry(0.42, 0), coreGlow, false, false);
    coreCrystal.position.set(0, 1.12, 0.94);
    this.parts.core = coreCrystal;

    const ringOuter = this._addMesh(torso, new THREE.TorusGeometry(0.54, 0.055, 6, 8), bronze, false, false);
    ringOuter.position.set(0, 1.12, 0.88);
    this.parts.coreRingOuter = ringOuter;
    const ringInner = this._addMesh(torso, new THREE.TorusGeometry(0.38, 0.04, 6, 6), silverEdge, false, false);
    ringInner.position.set(0, 1.12, 0.92);
    this.parts.coreRingInner = ringInner;

    // Đường sáng cổ ngữ xiên theo cơ ngực chữ V
    for (const side of [-1, 1]) {
      const seam = this._addMesh(torso, createExtrudedShape([[-0.06, 0.44], [0.06, 0.44], [0.04, -0.44], [-0.04, -0.44]], 0.08, 0.02, 0.02, 1), coreGlow, false, false);
      seam.position.set(side * 0.88, 1.16, 0.84);
      seam.rotation.z = side * 0.34;
    }

    // Giáp vai xếp tầng cong bằng LatheGeometry cắt cung + gai đồng vát nhọn
    const pauldronTopGeo = createPauldronArcGeometry(1.18, 0.2, 0.78, Math.PI * 0.92);
    const pauldronLowGeo = createPauldronArcGeometry(1.06, 0.16, 0.54, Math.PI * 0.86);
    for (const side of [-1, 1]) {
      const pGroup = new THREE.Group();
      pGroup.position.set(side * 1.48, 1.82, 0);
      pGroup.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      pGroup.rotation.x = 0.22;

      const upper = this._addMesh(pGroup, pauldronTopGeo, ironPlate);
      upper.position.y = 0.12;
      const lower = this._addMesh(pGroup, pauldronLowGeo, silverEdge);
      lower.position.y = -0.34;
      lower.scale.set(1.06, 1.0, 1.06);

      const trimRing = this._addMesh(pGroup, new THREE.TorusGeometry(0.95, 0.06, 5, 8, Math.PI * 0.88), bronze);
      trimRing.rotation.x = Math.PI / 2;
      trimRing.rotation.z = -Math.PI * 0.44;
      trimRing.position.y = -0.18;

      const spike1 = this._addMesh(pGroup, new THREE.ConeGeometry(0.18, 0.98, 5), bronze);
      spike1.position.set(0, 0.72, 0.52);
      spike1.rotation.x = 0.58;
      const spike2 = this._addMesh(pGroup, new THREE.ConeGeometry(0.13, 0.62, 5), coreGlow, false, false);
      spike2.position.set(0, 0.54, 0.84);
      spike2.rotation.x = 0.88;

      torso.add(pGroup);
    }

    // Mũ giáp vương miện liền mặt nạ chữ T + cặp sừng cong vuốt ngược TubeGeometry
    const head = new THREE.Group();
    head.position.set(0, 2.38, 0.14);
    torso.add(head);
    this.parts.head = head;

    const helmGeo = createExtrudedShape(
      [[-0.48, 0.52], [0.48, 0.52], [0.56, 0.02], [0.38, -0.5], [0, -0.64], [-0.38, -0.5], [-0.56, 0.02]],
      0.86,
      0.07,
      0.08,
      1,
    );
    this._addMesh(head, helmGeo, ironPlate);

    const crownGeo = createExtrudedShape(
      [[-0.46, 0], [-0.26, 0.48], [0, 0.76], [0.26, 0.48], [0.46, 0]],
      0.16,
      0.03,
      0.04,
      1,
    );
    const crown = this._addMesh(head, crownGeo, bronze);
    crown.position.set(0, 0.5, 0.36);
    crown.rotation.x = -0.14;

    // Khe mắt chữ T phát sáng rực
    const tBrow = this._addMesh(head, new THREE.BoxGeometry(0.76, 0.11, 0.12), coreGlow, false, false);
    tBrow.position.set(0, 0.18, 0.5);
    const tNose = this._addMesh(head, new THREE.BoxGeometry(0.12, 0.46, 0.12), coreGlow, false, false);
    tNose.position.set(0, -0.02, 0.5);

    // Sừng cong vuốt ngược bằng TubeGeometry dọc CatmullRomCurve3
    for (const side of [-1, 1]) {
      const hornMesh = this._addMesh(head, createSweptHornGeometry(side, 1.05), bronze);
      hornMesh.position.y = -0.05;
      const ridge = this._addMesh(head, new THREE.TorusGeometry(0.15, 0.04, 5, 8), obsidian);
      ridge.position.set(side * 0.56, 0.48, -0.04);
      ridge.rotation.y = side * 0.65;
    }

    // Tay trái & phải có khớp cầu, ống giáp thuôn & khiên khuỷu
    const buildArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 1.94, 1.48, 0);
      this._addMesh(arm, new THREE.SphereGeometry(0.42, 8, 6), obsidian);
      const upper = this._addMesh(arm, new THREE.CylinderGeometry(0.38, 0.31, 1.38, 8), obsidian);
      upper.position.y = -0.68;
      this._addMesh(arm, new THREE.SphereGeometry(0.34, 8, 6), bronze).position.y = -1.36;
      const fore = this._addMesh(arm, new THREE.CylinderGeometry(0.42, 0.34, 1.24, 8), ironPlate);
      fore.position.set(0, -1.94, 0.1);
      const cuff = this._addMesh(arm, new THREE.CylinderGeometry(0.38, 0.46, 0.22, 8), silverEdge);
      cuff.position.set(0, -2.36, 0.14);
      const fist = this._addMesh(arm, new THREE.IcosahedronGeometry(0.34, 0), obsidian);
      fist.position.set(0, -2.6, 0.16);
      if (side < 0) {
        const lGlow = this._addMesh(arm, new THREE.BoxGeometry(0.12, 0.78, 0.14), coreGlow, false, false);
        lGlow.position.set(-0.36, -1.94, 0.22);
      }
      torso.add(arm);
      return arm;
    };
    this.parts.leftArm = buildArm(-1);
    const rightArm = buildArm(1);
    this.parts.rightArm = rightArm;

    // Đại kiếm cổ ngữ dựng bằng ExtrudeGeometry có rãnh máu, chắn tay uốn cong & chuôi tiện tròn
    const weapon = new THREE.Group();
    weapon.position.set(0, -2.52, 0.28);
    weapon.rotation.x = Math.PI / 2 - 0.18;
    rightArm.add(weapon);
    this.parts.weapon = weapon;

    // Chuôi tiện tròn bằng LatheGeometry
    const hiltPts = [
      new THREE.Vector2(0.0, -0.58),
      new THREE.Vector2(0.24, -0.44),
      new THREE.Vector2(0.14, -0.26),
      new THREE.Vector2(0.11, 0.48),
      new THREE.Vector2(0.16, 0.92),
      new THREE.Vector2(0.22, 1.1),
      new THREE.Vector2(0.0, 1.12),
    ];
    const hiltGeo = new THREE.LatheGeometry(hiltPts, 8);
    this._addMesh(weapon, hiltGeo, bronze);

    // Chắn tay uốn cong bằng TubeGeometry
    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 1.48, 0),
      new THREE.Vector3(-0.48, 1.16, 0),
      new THREE.Vector3(0, 1.1, 0),
      new THREE.Vector3(0.48, 1.16, 0),
      new THREE.Vector3(1.05, 1.48, 0),
    ]);
    const guardGeo = new THREE.TubeGeometry(guardCurve, 12, 0.13, 6, false);
    this._addMesh(weapon, guardGeo, bronze);

    // Lưỡi đại kiếm vát cạnh bằng ExtrudeGeometry
    const bladeShape = [
      [-0.44, 1.16],
      [0.44, 1.16],
      [0.54, 1.9],
      [0.38, 5.2],
      [0, 6.45],
      [-0.38, 5.2],
      [-0.54, 1.9],
    ];
    const bladeGeo = createExtrudedShape(bladeShape, 0.1, 0.08, 0.07, 1);
    this._addMesh(weapon, bladeGeo, silverEdge);

    // Rãnh máu năng lượng chạy dọc sống kiếm
    const fullerGeo = createExtrudedShape(
      [[-0.11, 1.45], [0.11, 1.45], [0.06, 5.1], [0, 5.65], [-0.06, 5.1]],
      0.21,
      0.015,
      0.02,
      1,
    );
    this._addMesh(weapon, fullerGeo, coreGlow, false, false);

    // === CÁC CHI TIẾT TIẾN HÓA BOSS THEO MỐC MÀN (TẠO SẴN 1 LẦN, CHỈ BẬT/TẮT) ===
    // Màn 5+: Gai vai phụ & viền đồng dày hơn trên đại kiếm
    const extraSpikeGeo = new THREE.ConeGeometry(0.16, 0.92, 5);
    for (const side of [-1, 1]) {
      const spA = this._addMesh(torso, extraSpikeGeo, bronze);
      spA.position.set(side * 1.98, 2.26, -0.22);
      spA.rotation.set(-0.34, 0, -side * 0.68);
      spA.visible = false;
      const spB = this._addMesh(torso, extraSpikeGeo, silverEdge);
      spB.position.set(side * 1.82, 2.02, 0.34);
      spB.rotation.set(0.32, 0, -side * 0.56);
      spB.visible = false;
      this.evoParts.spikes.push(spA, spB);
    }

    const swordTrimGrp = new THREE.Group();
    const swordTrimGeo = createExtrudedShape(
      [[-0.58, 1.24], [0.58, 1.24], [0.66, 2.1], [0.46, 5.35], [0, 6.62], [-0.46, 5.35], [-0.66, 2.1]],
      0.06,
      0.05,
      0.04,
      1,
    );
    this._addMesh(swordTrimGrp, swordTrimGeo, bronze);
    swordTrimGrp.visible = false;
    weapon.add(swordTrimGrp);
    this.evoParts.swordTrim = swordTrimGrp;

    // Màn 10+: Vòng cổ ngữ mảnh xoay sau lưng & cặp sừng dài sắc hơn
    const haloGrp = new THREE.Group();
    haloGrp.position.set(0, 1.82, -1.16);
    this._addMesh(haloGrp, new THREE.TorusGeometry(1.72, 0.042, 6, 36), bronze, false, false);
    const haloNodeGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const node = this._addMesh(haloGrp, haloNodeGeo, coreGlow, false, false);
      node.position.set(Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0);
    }
    haloGrp.visible = false;
    torso.add(haloGrp);
    this.evoParts.halo = haloGrp;

    for (const side of [-1, 1]) {
      const longHorn = this._addMesh(head, createSweptHornGeometry(side, 1.38), coreGlow, true, false);
      longHorn.position.set(0, 0.06, -0.06);
      longHorn.visible = false;
      this.evoParts.horns.push(longHorn);
    }

    // Màn 15+: Áo choàng giáp rách viền vàng bay nhẹ & lõi ngực kép phát sáng mạnh
    const capeRoot = new THREE.Group();
    capeRoot.position.set(0, 1.94, -0.82);
    torso.add(capeRoot);
    this.evoParts.capeRoot = capeRoot;
    const capeRed = this._regMat(
      { color: 0x6f1622, roughness: 0.56, metalness: 0.24, envMapIntensity: 0.48 },
      { color: 0x881d2b },
    );
    const capeWidths = [1.45, 1.62, 1.78];
    let capeParent = capeRoot;
    for (let i = 0; i < capeWidths.length; i++) {
      const segPivot = new THREE.Group();
      segPivot.position.set(0, i === 0 ? 0 : -1.04, i === 0 ? 0 : -0.05);
      const w = capeWidths[i];
      const segGeo = i === 2
        ? createExtrudedShape(
            [[-w, 0], [w, 0], [w * 0.92, -1.12], [w * 0.42, -0.78], [0, -1.24], [-w * 0.42, -0.78], [-w * 0.92, -1.12]],
            0.05,
            0.015,
            0.02,
            1,
          )
        : createExtrudedShape([[-w, 0], [w, 0], [w * 1.06, -1.08], [-w * 1.06, -1.08]], 0.05, 0.015, 0.02, 1);
      this._addMesh(segPivot, segGeo, capeRed);
      const trimW = w * 1.03;
      const trimH = i === 2 ? 0.14 : 1.06;
      const trimSeg = this._addMesh(
        segPivot,
        createExtrudedShape([[-trimW, -0.02], [-trimW + 0.12, -0.02], [-trimW + 0.1, -trimH], [-trimW - 0.02, -trimH]], 0.07, 0.01, 0.01, 1),
        bronze,
      );
      trimSeg.position.z = -0.01;
      const trimSegR = this._addMesh(
        segPivot,
        createExtrudedShape([[trimW - 0.12, -0.02], [trimW, -0.02], [trimW + 0.02, -trimH], [trimW - 0.1, -trimH]], 0.07, 0.01, 0.01, 1),
        bronze,
      );
      trimSegR.position.z = -0.01;
      segPivot.rotation.x = i === 0 ? 0.24 : 0.12;
      capeParent.add(segPivot);
      this.evoParts.capeSegments.push(segPivot);
      capeParent = segPivot;
    }
    capeRoot.visible = false;

    const dualCore = new THREE.Group();
    dualCore.position.set(0, 1.12, 0.96);
    const twinCoreGeo = new THREE.OctahedronGeometry(0.18, 0);
    for (const side of [-1, 1]) {
      const orb = this._addMesh(dualCore, twinCoreGeo, coreGlow, false, false);
      orb.position.set(side * 0.56, 0, 0.06);
    }
    this._addMesh(dualCore, new THREE.TorusGeometry(0.72, 0.045, 6, 12), coreGlow, false, false);
    dualCore.visible = false;
    torso.add(dualCore);
    this.evoParts.dualCore = dualCore;

    // Màn 20+: Đôi cánh năng lượng bán trong suốt & hào quang chân đế
    this.evoWingMat = new THREE.MeshBasicMaterial({
      color: 0xffa62b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const wingsGrp = new THREE.Group();
    wingsGrp.position.set(0, 1.68, -0.78);
    const wingBladeGeo = createExtrudedShape(
      [[0, 0], [1.9, 1.35], [2.95, 1.75], [2.25, 0.65], [1.35, -0.15], [0.45, -0.55]],
      0.04,
      0.01,
      0.01,
      1,
    );
    const wingSubGeo = createExtrudedShape(
      [[0, -0.2], [1.45, 0.45], [2.35, 0.2], [1.45, -0.55], [0.35, -0.72]],
      0.035,
      0.01,
      0.01,
      1,
    );
    for (const side of [-1, 1]) {
      const wSide = new THREE.Group();
      const upperW = new THREE.Mesh(wingBladeGeo, this.evoWingMat);
      upperW.scale.x = side;
      upperW.rotation.y = side * -0.28;
      const lowerW = new THREE.Mesh(wingSubGeo, this.evoWingMat);
      lowerW.scale.x = side;
      lowerW.rotation.y = side * -0.22;
      wSide.add(upperW, lowerW);
      wingsGrp.add(wSide);
    }
    wingsGrp.visible = false;
    torso.add(wingsGrp);
    this.evoParts.wings = wingsGrp;

    this.evoAuraMat = new THREE.MeshBasicMaterial({
      color: 0xffa62b,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const baseAuraGrp = new THREE.Group();
    baseAuraGrp.position.y = 0.05;
    const baseRingGeo = new THREE.RingGeometry(2.55, 2.9, 36);
    baseRingGeo.rotateX(-Math.PI / 2);
    baseAuraGrp.add(new THREE.Mesh(baseRingGeo, this.evoAuraMat));
    const tickGeo = new THREE.PlaneGeometry(0.18, 0.48);
    tickGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, this.evoAuraMat);
      tick.position.set(Math.sin(a) * 2.74, 0.01, Math.cos(a) * 2.74);
      tick.rotation.y = a;
      baseAuraGrp.add(tick);
    }
    baseAuraGrp.visible = false;
    this.bodyGroup.add(baseAuraGrp);
    this.evoParts.baseAura = baseAuraGrp;

    // Màn 25: Vương miện vàng rực 3 đỉnh & hào quang kép uy nghi
    const grandCrown = new THREE.Group();
    grandCrown.position.set(0, 0.58, 0.26);
    const crownBandGeo = createExtrudedShape(
      [[-0.58, 0], [-0.46, 0.44], [-0.34, 0.88], [-0.14, 0.42], [0, 1.18], [0.14, 0.42], [0.34, 0.88], [0.46, 0.44], [0.58, 0]],
      0.22,
      0.04,
      0.05,
      1,
    );
    this._addMesh(grandCrown, crownBandGeo, bronze);
    const crownJewel = this._addMesh(grandCrown, new THREE.OctahedronGeometry(0.17, 0), coreGlow, false, false);
    crownJewel.position.set(0, 0.46, 0.16);
    grandCrown.visible = false;
    head.add(grandCrown);
    this.evoParts.crown = grandCrown;

    const grandAuraGrp = new THREE.Group();
    grandAuraGrp.position.y = 0.07;
    const outerAuraGeo = new THREE.RingGeometry(3.25, 3.58, 44);
    outerAuraGeo.rotateX(-Math.PI / 2);
    grandAuraGrp.add(new THREE.Mesh(outerAuraGeo, this.evoAuraMat));
    const pillarAuraGeo = new THREE.CylinderGeometry(2.75, 2.95, 1.85, 24, 1, true);
    const pillarAuraMesh = new THREE.Mesh(pillarAuraGeo, this.evoWingMat);
    pillarAuraMesh.position.y = 0.92;
    grandAuraGrp.add(pillarAuraMesh);
    grandAuraGrp.visible = false;
    this.bodyGroup.add(grandAuraGrp);
    this.evoParts.grandAura = grandAuraGrp;
  }

  _buildMinionModels() {
    // 1. Lính Cận Chiến (thân giáp chữ V thuôn vát cạnh, khiên vát & kiếm cổ ngữ nhỏ)
    const mArmor = this._regMat(
      { color: 0x4c586b, roughness: 0.34, metalness: 0.72, envMapIntensity: 0.78 },
      { color: 0x627084 },
    );
    const mDark = this._regMat(
      { color: 0x252c36, roughness: 0.62, metalness: 0.28, envMapIntensity: 0.42 },
      { color: 0x363f4e },
    );
    const mTrim = this._regMat(
      { color: 0xb5c0d0, roughness: 0.24, metalness: 0.88, envMapIntensity: 0.88 },
      { color: 0xc2ccd9 },
    );
    const mVisor = this._regMat(
      { color: 0xbef6ff, emissive: 0x0ea5e9, emissiveIntensity: 1.9, roughness: 0.18, metalness: 0.2 },
      { color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 1.2 },
    );

    const mg = this.minionParts.melee;
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.3, 1.0, 0);
      this._addMesh(leg, new THREE.SphereGeometry(0.16, 7, 5), mDark);
      const thigh = this._addMesh(leg, new THREE.CylinderGeometry(0.17, 0.13, 0.5, 7), mDark);
      thigh.position.y = -0.25;
      const shin = this._addMesh(leg, new THREE.CylinderGeometry(0.15, 0.18, 0.52, 7), mArmor);
      shin.position.y = -0.74;
      this.meleeGroup.add(leg);
      if (side < 0) mg.leftLeg = leg;
      else mg.rightLeg = leg;
    }
    const mTorso = new THREE.Group();
    mTorso.position.y = 1.15;
    this.meleeGroup.add(mTorso);
    mg.torso = mTorso;

    const mChestGeo = createExtrudedShape(
      [[-0.58, 0.9], [0.58, 0.9], [0.42, 0.08], [0, -0.06], [-0.42, 0.08]],
      0.54,
      0.06,
      0.06,
      1,
    );
    this._addMesh(mTorso, mChestGeo, mArmor);
    const mBelt = this._addMesh(mTorso, new THREE.CylinderGeometry(0.45, 0.42, 0.14, 8), mTrim);
    mBelt.scale.set(1.08, 1.0, 0.72);
    mBelt.position.y = 0.04;

    const mHelm = this._addMesh(mTorso, createExtrudedShape([[-0.26, 0.28], [0.26, 0.28], [0.3, 0], [0.2, -0.26], [0, -0.34], [-0.2, -0.26], [-0.3, 0]], 0.46, 0.04, 0.04, 1), mArmor);
    mHelm.position.y = 1.24;
    const mCrest = this._addMesh(mTorso, createExtrudedShape([[-0.06, 0], [0, 0.34], [0.06, 0]], 0.52, 0.02, 0.02, 1), mTrim);
    mCrest.position.y = 1.5;
    const mEye = this._addMesh(mTorso, new THREE.BoxGeometry(0.42, 0.08, 0.09), mVisor, false, false);
    mEye.position.set(0, 1.26, 0.28);

    // Khiên vát cạnh trái & Kiếm ngắn vát phải
    const mLeftArm = new THREE.Group();
    mLeftArm.position.set(-0.68, 0.8, 0);
    this._addMesh(mLeftArm, new THREE.SphereGeometry(0.2, 7, 5), mTrim);
    const shieldGeo = createExtrudedShape(
      [[-0.36, 0.52], [0.36, 0.52], [0.32, -0.18], [0, -0.62], [-0.32, -0.18]],
      0.1,
      0.03,
      0.03,
      1,
    );
    const lShield = this._addMesh(mLeftArm, shieldGeo, mArmor);
    lShield.position.set(-0.14, -0.28, 0.24);
    lShield.rotation.y = Math.PI / 2 - 0.16;
    const lBoss = this._addMesh(mLeftArm, new THREE.OctahedronGeometry(0.14, 0), mTrim);
    lBoss.position.set(-0.23, -0.26, 0.24);
    mTorso.add(mLeftArm);
    mg.leftArm = mLeftArm;

    const mRightArm = new THREE.Group();
    mRightArm.position.set(0.68, 0.8, 0);
    this._addMesh(mRightArm, new THREE.SphereGeometry(0.2, 7, 5), mTrim);
    const rGaunt = this._addMesh(mRightArm, new THREE.CylinderGeometry(0.15, 0.12, 0.78, 7), mDark);
    rGaunt.position.y = -0.35;
    const mBladeGeo = createExtrudedShape(
      [[-0.08, 0], [0.08, 0], [0.1, 1.32], [0, 1.65], [-0.1, 1.32]],
      0.05,
      0.02,
      0.02,
      1,
    );
    const rSword = this._addMesh(mRightArm, mBladeGeo, mTrim);
    rSword.position.set(0, -0.78, 0.12);
    rSword.rotation.x = Math.PI / 2 - 0.14;
    const rEdge = this._addMesh(mRightArm, new THREE.BoxGeometry(0.05, 1.36, 0.08), mVisor, false, false);
    rEdge.position.set(0, -0.78, 0.8);
    rEdge.rotation.x = Math.PI / 2 - 0.14;
    mTorso.add(mRightArm);
    mg.rightArm = mRightArm;

    // 2. Lính Lao Nhanh (dáng thon nhanh vát cạnh, sừng cong & thương đầu giáo vát)
    const cArmor = this._regMat(
      { color: 0x3b3544, roughness: 0.36, metalness: 0.66, envMapIntensity: 0.72 },
      { color: 0x4b4352 },
    );
    const cTrim = this._regMat(
      { color: 0xc93b30, roughness: 0.32, metalness: 0.42, envMapIntensity: 0.52 },
      { color: 0xd94b40 },
    );
    const cSteel = this._regMat(
      { color: 0xc4cede, roughness: 0.2, metalness: 0.9, envMapIntensity: 0.92 },
      { color: 0xd0d9e6 },
    );
    const cVisor = this._regMat(
      { color: 0xffd6cc, emissive: 0xef4444, emissiveIntensity: 2.0, roughness: 0.16, metalness: 0.2 },
      { color: 0xfca5a5, emissive: 0xdc2626, emissiveIntensity: 1.3 },
    );

    const cg = this.minionParts.charger;
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.25, 0.96, 0);
      this._addMesh(leg, new THREE.SphereGeometry(0.14, 7, 5), cArmor);
      const lMesh = this._addMesh(leg, new THREE.CylinderGeometry(0.15, 0.11, 0.94, 7), cArmor);
      lMesh.position.y = -0.47;
      this.chargerGroup.add(leg);
      if (side < 0) cg.leftLeg = leg;
      else cg.rightLeg = leg;
    }
    const cTorso = new THREE.Group();
    cTorso.position.y = 1.08;
    this.chargerGroup.add(cTorso);
    cg.torso = cTorso;

    const cChestGeo = createExtrudedShape(
      [[-0.5, 0.86], [0.5, 0.86], [0.34, 0.04], [0, -0.08], [-0.34, 0.04]],
      0.46,
      0.05,
      0.06,
      1,
    );
    this._addMesh(cTorso, cChestGeo, cArmor);
    const cSash = this._addMesh(cTorso, createExtrudedShape([[-0.44, 0.18], [0.44, 0.18], [0.3, -0.14], [-0.3, -0.14]], 0.52, 0.02, 0.03, 1), cTrim);
    cSash.position.y = 0.62;
    const cHelm = this._addMesh(cTorso, createExtrudedShape([[-0.22, 0.26], [0.22, 0.26], [0.26, 0], [0.16, -0.24], [0, -0.32], [-0.16, -0.24], [-0.26, 0]], 0.42, 0.04, 0.04, 1), cArmor);
    cHelm.position.y = 1.18;
    for (const side of [-1, 1]) {
      const h = this._addMesh(cTorso, createSweptHornGeometry(side, 0.42), cTrim);
      h.position.y = 1.16;
    }
    const cEye = this._addMesh(cTorso, new THREE.BoxGeometry(0.38, 0.08, 0.09), cVisor, false, false);
    cEye.position.set(0, 1.2, 0.26);

    const cRightArm = new THREE.Group();
    cRightArm.position.set(0.6, 0.72, 0);
    this._addMesh(cRightArm, new THREE.SphereGeometry(0.18, 7, 5), cTrim);
    const cLanceShaft = this._addMesh(cRightArm, new THREE.CylinderGeometry(0.055, 0.05, 2.55, 7), cArmor);
    cLanceShaft.rotation.x = Math.PI / 2;
    cLanceShaft.position.set(0, -0.1, 0.85);
    const cLanceHead = this._addMesh(cRightArm, createExtrudedShape([[-0.18, 0], [0.18, 0], [0.1, 0.42], [0, 0.85], [-0.1, 0.42]], 0.07, 0.025, 0.025, 1), cSteel);
    cLanceHead.rotation.x = Math.PI / 2;
    cLanceHead.position.set(0, -0.1, 2.02);
    const cLanceGlow = this._addMesh(cRightArm, new THREE.BoxGeometry(0.06, 0.06, 0.56), cVisor, false, false);
    cLanceGlow.position.set(0, -0.1, 1.9);
    cTorso.add(cRightArm);
    cg.rightArm = cRightArm;

    const cLeftArm = new THREE.Group();
    cLeftArm.position.set(-0.6, 0.72, 0);
    this._addMesh(cLeftArm, new THREE.SphereGeometry(0.17, 7, 5), cTrim);
    const cOff = this._addMesh(cLeftArm, new THREE.CylinderGeometry(0.13, 0.1, 0.7, 7), cArmor);
    cOff.position.y = -0.32;
    cTorso.add(cLeftArm);
    cg.leftArm = cLeftArm;
  }

  _buildPortal() {
    this.portalGroup = new THREE.Group();
    this.portalGroup.visible = false;

    const beamCanvas = document.createElement('canvas');
    beamCanvas.width = 64;
    beamCanvas.height = 128;
    const ctx = beamCanvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.45)');
    g.addColorStop(0.85, 'rgba(255,255,255,0.92)');
    g.addColorStop(1, 'rgba(255,255,255,0.2)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 128);
    const beamTex = new THREE.CanvasTexture(beamCanvas);
    beamTex.needsUpdate = true;

    this.portalBeamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamGeo = new THREE.CylinderGeometry(1.5, 1.85, 9.5, 20, 1, true);
    this.portalBeam = new THREE.Mesh(beamGeo, this.portalBeamMat);
    this.portalBeam.position.y = 4.75;
    this.portalGroup.add(this.portalBeam);

    this.portalRingMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const ringGeo = new THREE.RingGeometry(1.25, 1.72, 28);
    ringGeo.rotateX(-Math.PI / 2);
    this.portalRing = new THREE.Mesh(ringGeo, this.portalRingMat);
    this.portalRing.position.y = 0.05;
    this.portalGroup.add(this.portalRing);

    const innerRingGeo = new THREE.RingGeometry(0.65, 0.85, 8);
    innerRingGeo.rotateX(-Math.PI / 2);
    this.portalInnerRing = new THREE.Mesh(innerRingGeo, this.portalRingMat);
    this.portalInnerRing.position.y = 0.06;
    this.portalGroup.add(this.portalInnerRing);

    this.scene.add(this.portalGroup);
  }

  showPortal(x, z, colorHex, isBossSeal = false) {
    this.portalGroup.visible = true;
    this.portalGroup.position.set(x, 0, z);
    const sc = isBossSeal ? 1.85 : 1.0;
    this.portalGroup.scale.set(sc, isBossSeal ? 1.35 : 1.0, sc);
    this.portalBeamMat.color.setHex(colorHex);
    this.portalRingMat.color.setHex(colorHex);
  }

  updatePortal(dt, progress) {
    if (!this.portalGroup.visible) return;
    const p = Math.max(0, Math.min(1, progress));
    const envelope = Math.sin(p * Math.PI);
    this.portalRing.rotation.z += dt * 3.8;
    this.portalInnerRing.rotation.z -= dt * 5.2;
    this.portalBeamMat.opacity = 0.22 + envelope * 0.56;
    this.portalRingMat.opacity = 0.38 + envelope * 0.58;
    const pulse = 0.88 + envelope * 0.24;
    this.portalBeam.scale.set(pulse, 1, pulse);
  }

  hidePortal() {
    this.portalGroup.visible = false;
  }

  _buildTelegraphs() {
    this.telegraphRoot = new THREE.Group();
    this.telegraphRoot.visible = false;
    this.scene.add(this.telegraphRoot);

    const radialRuneTex = createTelegraphTexture('circle');
    const laneRuneTex = createTelegraphTexture('lane');

    // Báo đòn khắc vạch cổ ngữ & dải tiến độ chạy từ tâm ra viền (dễ canh Parry / Né Hoàn Hảo)
    this.telegraphBaseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: radialRuneTex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.telegraphLaneBaseMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      map: laneRuneTex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.telegraphFillMat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.telegraphBorderMat = new THREE.MeshBasicMaterial({
      color: 0xffe8d2,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });

    // 1. Quét quạt (Sector fan) — hướng về +Z
    const sw = BOSS.attacks.sweep;
    const halfArc = THREE.MathUtils.degToRad(sw.arcDeg) / 2;
    const sectorGeo = new THREE.CircleGeometry(sw.radius, 36, Math.PI / 2 - halfArc, halfArc * 2);
    sectorGeo.rotateX(-Math.PI / 2);
    sectorGeo.rotateY(Math.PI);

    this.sectorGroup = new THREE.Group();
    this.sectorGroup.position.y = 0.035;
    const sectorBase = new THREE.Mesh(sectorGeo, this.telegraphBaseMat);
    const sectorFillGeo = sectorGeo.clone();
    this.sectorFill = new THREE.Mesh(sectorFillGeo, this.telegraphFillMat);
    this.sectorFill.position.y = 0.006;

    const arcRimGeo = new THREE.RingGeometry(sw.radius - 0.18, sw.radius, 36, 1, Math.PI / 2 - halfArc, halfArc * 2);
    arcRimGeo.rotateX(-Math.PI / 2);
    arcRimGeo.rotateY(Math.PI);
    const sectorRim = new THREE.Mesh(arcRimGeo, this.telegraphBorderMat);
    sectorRim.position.y = 0.01;

    this.sectorGroup.add(sectorBase, this.sectorFill, sectorRim);
    this.telegraphRoot.add(this.sectorGroup);

    // 2. Dải lao thẳng (Rectangle lane) — khắc vạch chevron cổ ngữ kéo từ z = 0 -> +length
    const ch = BOSS.attacks.charge;
    this.laneGroup = new THREE.Group();
    this.laneGroup.position.y = 0.035;

    const laneBaseGeo = new THREE.PlaneGeometry(ch.width, ch.length);
    laneBaseGeo.rotateX(-Math.PI / 2);
    laneBaseGeo.translate(0, 0, ch.length / 2);
    const laneBase = new THREE.Mesh(laneBaseGeo, this.telegraphLaneBaseMat);

    const laneFillGeo = new THREE.PlaneGeometry(ch.width * 0.94, ch.length);
    laneFillGeo.rotateX(-Math.PI / 2);
    laneFillGeo.translate(0, 0, ch.length / 2);
    this.laneFill = new THREE.Mesh(laneFillGeo, this.telegraphFillMat);
    this.laneFill.position.y = 0.006;

    const edgeGeo = new THREE.PlaneGeometry(0.14, ch.length);
    edgeGeo.rotateX(-Math.PI / 2);
    edgeGeo.translate(0, 0, ch.length / 2);
    const edgeL = new THREE.Mesh(edgeGeo, this.telegraphBorderMat);
    edgeL.position.set(-ch.width / 2, 0.01, 0);
    const edgeR = new THREE.Mesh(edgeGeo, this.telegraphBorderMat);
    edgeR.position.set(ch.width / 2, 0.01, 0);

    this.laneGroup.add(laneBase, this.laneFill, edgeL, edgeR);
    this.telegraphRoot.add(this.laneGroup);

    // 3. Vòng tròn đập đất (Circle slam) khắc cổ ngữ
    const sl = BOSS.attacks.slam;
    this.slamGroup = new THREE.Group();
    this.slamGroup.position.y = 0.035;

    const circleGeo = new THREE.CircleGeometry(sl.telegraphRadius, 40);
    circleGeo.rotateX(-Math.PI / 2);
    const circleBase = new THREE.Mesh(circleGeo, this.telegraphBaseMat);

    const circleFillGeo = new THREE.CircleGeometry(sl.telegraphRadius, 40);
    circleFillGeo.rotateX(-Math.PI / 2);
    this.slamFill = new THREE.Mesh(circleFillGeo, this.telegraphFillMat);
    this.slamFill.position.y = 0.006;

    const circleRimGeo = new THREE.RingGeometry(sl.telegraphRadius - 0.18, sl.telegraphRadius, 40);
    circleRimGeo.rotateX(-Math.PI / 2);
    const circleRim = new THREE.Mesh(circleRimGeo, this.telegraphBorderMat);
    circleRim.position.y = 0.01;

    this.slamGroup.add(circleBase, this.slamFill, circleRim);
    this.telegraphRoot.add(this.slamGroup);

    // 4. Báo đòn 3 dải gai đá rẽ nhánh (Màn 5+)
    const sp = BOSS.attacks.spikes;
    this.spikesGroup = new THREE.Group();
    this.spikesGroup.position.y = 0.035;
    this.spikeLaneFills = [];
    const spLen = sp.laneLength;
    const spW = sp.laneWidth;
    const spBaseGeo = new THREE.PlaneGeometry(spW, spLen);
    spBaseGeo.rotateX(-Math.PI / 2);
    spBaseGeo.translate(0, 0, spLen / 2);
    const spFillGeo = new THREE.PlaneGeometry(spW * 0.92, spLen);
    spFillGeo.rotateX(-Math.PI / 2);
    spFillGeo.translate(0, 0, spLen / 2);
    const spEdgeGeo = new THREE.PlaneGeometry(0.11, spLen);
    spEdgeGeo.rotateX(-Math.PI / 2);
    spEdgeGeo.translate(0, 0, spLen / 2);
    const spreadRad = THREE.MathUtils.degToRad(sp.spreadDeg);

    for (const dirSign of [-1, 0, 1]) {
      const branch = new THREE.Group();
      branch.rotation.y = dirSign * spreadRad;
      branch.add(new THREE.Mesh(spBaseGeo, this.telegraphLaneBaseMat));
      const fill = new THREE.Mesh(spFillGeo, this.telegraphFillMat);
      fill.position.y = 0.006;
      const eL = new THREE.Mesh(spEdgeGeo, this.telegraphBorderMat);
      eL.position.set(-spW / 2, 0.01, 0);
      const eR = new THREE.Mesh(spEdgeGeo, this.telegraphBorderMat);
      eR.position.set(spW / 2, 0.01, 0);
      branch.add(fill, eL, eR);
      this.spikesGroup.add(branch);
      this.spikeLaneFills.push(fill);
    }
    this.spikesGroup.visible = false;
    this.telegraphRoot.add(this.spikesGroup);

    // 5. Báo đòn quét nửa sân 180 độ (Màn 15+)
    const ha = BOSS.attacks.half_arena;
    const haHalfArc = THREE.MathUtils.degToRad(ha.arcDeg) / 2;
    const haGeo = new THREE.CircleGeometry(ha.radius, 44, Math.PI / 2 - haHalfArc, haHalfArc * 2);
    haGeo.rotateX(-Math.PI / 2);
    haGeo.rotateY(Math.PI);

    this.halfArenaGroup = new THREE.Group();
    this.halfArenaGroup.position.y = 0.036;
    const haBase = new THREE.Mesh(haGeo, this.telegraphBaseMat);
    this.halfArenaFill = new THREE.Mesh(haGeo.clone(), this.telegraphFillMat);
    this.halfArenaFill.position.y = 0.006;
    const haRimGeo = new THREE.RingGeometry(ha.radius - 0.22, ha.radius, 44, 1, Math.PI / 2 - haHalfArc, haHalfArc * 2);
    haRimGeo.rotateX(-Math.PI / 2);
    haRimGeo.rotateY(Math.PI);
    const haRim = new THREE.Mesh(haRimGeo, this.telegraphBorderMat);
    haRim.position.y = 0.01;
    this.halfArenaGroup.add(haBase, this.halfArenaFill, haRim);
    this.halfArenaGroup.visible = false;
    this.telegraphRoot.add(this.halfArenaGroup);
  }

  _buildHazardPools() {
    this.hazardRoot = new THREE.Group();
    this.hazardRoot.visible = false;
    this.scene.add(this.hazardRoot);

    this.hazardStoneMat = new THREE.MeshLambertMaterial({ color: 0x5d564f });
    this.hazardSpikeGlowMat = new THREE.MeshBasicMaterial({ color: 0xff5a2f });
    this.hazardMeteorMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    this.hazardMeteorGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff3b2f,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.hazardWaveWallMat = new THREE.MeshBasicMaterial({
      color: 0xff4d24,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.hazardPhantomMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // 1. Bể 18 gai đá trồi từ mặt đất (3 dải × 6 gai)
    const spikeConeGeo = new THREE.ConeGeometry(0.54, 2.55, 5);
    spikeConeGeo.translate(0, 1.25, 0);
    const spikeBaseGeo = new THREE.CylinderGeometry(0.72, 0.92, 0.28, 6);
    spikeBaseGeo.translate(0, 0.14, 0);
    const spikeCoreGeo = new THREE.ConeGeometry(0.26, 2.0, 5);
    spikeCoreGeo.translate(0, 1.05, 0);

    for (let i = 0; i < 18; i++) {
      const grp = new THREE.Group();
      const rock = new THREE.Mesh(spikeConeGeo, this.hazardStoneMat);
      const base = new THREE.Mesh(spikeBaseGeo, this.hazardStoneMat);
      const glow = new THREE.Mesh(spikeCoreGeo, this.hazardSpikeGlowMat);
      glow.position.z = 0.08;
      grp.add(base, rock, glow);
      grp.visible = false;
      this.hazardRoot.add(grp);
      this.spikePool.push({
        group: grp,
        active: false,
        erupted: false,
        delay: 0,
        life: 0,
        maxLife: 0.58,
        x: 0,
        z: 0,
        hitApplied: false,
      });
    }

    // 2. Vòng báo vùng & 4 thiên thạch rơi (Màn 10+)
    const mt = BOSS.attacks.meteors;
    this.meteorZoneGroup = new THREE.Group();
    this.meteorZoneGroup.position.y = 0.036;
    const mzGeo = new THREE.CircleGeometry(mt.zoneRadius, 40);
    mzGeo.rotateX(-Math.PI / 2);
    const mzRimGeo = new THREE.RingGeometry(mt.zoneRadius - 0.2, mt.zoneRadius, 40);
    mzRimGeo.rotateX(-Math.PI / 2);
    this.meteorZoneFill = new THREE.Mesh(mzGeo.clone(), this.telegraphFillMat);
    this.meteorZoneFill.position.y = 0.006;
    this.meteorZoneGroup.add(
      new THREE.Mesh(mzGeo, this.telegraphBaseMat),
      this.meteorZoneFill,
      new THREE.Mesh(mzRimGeo, this.telegraphBorderMat),
    );
    this.meteorZoneGroup.visible = false;
    this.hazardRoot.add(this.meteorZoneGroup);

    const dropRingGeo = new THREE.RingGeometry(mt.meteorRadius - 0.16, mt.meteorRadius, 28);
    dropRingGeo.rotateX(-Math.PI / 2);
    const dropFillGeo = new THREE.CircleGeometry(mt.meteorRadius, 28);
    dropFillGeo.rotateX(-Math.PI / 2);
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const auraGeo = new THREE.SphereGeometry(1.22, 10, 8);

    for (let i = 0; i < mt.count; i++) {
      const ringGrp = new THREE.Group();
      ringGrp.position.y = 0.044;
      const fill = new THREE.Mesh(dropFillGeo, this.telegraphFillMat);
      ringGrp.add(new THREE.Mesh(dropRingGeo, this.telegraphBorderMat), fill);
      ringGrp.visible = false;

      const meteorGrp = new THREE.Group();
      meteorGrp.add(new THREE.Mesh(rockGeo, this.hazardMeteorMat), new THREE.Mesh(auraGeo, this.hazardMeteorGlowMat));
      meteorGrp.visible = false;

      this.hazardRoot.add(ringGrp, meteorGrp);
      this.meteorPool.push({
        ringGroup: ringGrp,
        ringFill: fill,
        meteorGroup: meteorGrp,
        active: false,
        delay: 0,
        dropTimer: 0,
        impactTimer: 0,
        hitApplied: false,
        x: 0,
        z: 0,
      });
    }

    // 3. Sóng quét nửa sân cao ngang ngực (Màn 15+)
    const ha = BOSS.attacks.half_arena;
    const haArc = THREE.MathUtils.degToRad(ha.arcDeg);
    const waveWallGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.5, 32, 1, true, -haArc / 2, haArc);
    this.halfWaveMesh = new THREE.Mesh(waveWallGeo, this.hazardWaveWallMat);
    this.halfWaveMesh.position.y = 1.25;
    this.halfWaveMesh.visible = false;
    this.hazardRoot.add(this.halfWaveMesh);

    // 4. 2 phân thân mờ + 2 dải báo cắt chéo (Màn 20+)
    const ph = BOSS.attacks.phantoms;
    const phLaneBaseGeo = new THREE.PlaneGeometry(ph.laneWidth, ph.laneLength);
    phLaneBaseGeo.rotateX(-Math.PI / 2);
    phLaneBaseGeo.translate(0, 0, ph.laneLength / 2);
    const phLaneFillGeo = new THREE.PlaneGeometry(ph.laneWidth * 0.92, ph.laneLength);
    phLaneFillGeo.rotateX(-Math.PI / 2);
    phLaneFillGeo.translate(0, 0, ph.laneLength / 2);
    const phEdgeGeo = new THREE.PlaneGeometry(0.12, ph.laneLength);
    phEdgeGeo.rotateX(-Math.PI / 2);
    phEdgeGeo.translate(0, 0, ph.laneLength / 2);

    this.phantomLaneGroups = [];
    this.phantomLaneFills = [];
    this.phantomActors = [];

    for (let i = 0; i < 2; i++) {
      const lGrp = new THREE.Group();
      lGrp.position.y = 0.038;
      const fill = new THREE.Mesh(phLaneFillGeo, this.telegraphFillMat);
      fill.position.y = 0.006;
      const eL = new THREE.Mesh(phEdgeGeo, this.telegraphBorderMat);
      eL.position.set(-ph.laneWidth / 2, 0.01, 0);
      const eR = new THREE.Mesh(phEdgeGeo, this.telegraphBorderMat);
      eR.position.set(ph.laneWidth / 2, 0.01, 0);
      lGrp.add(new THREE.Mesh(phLaneBaseGeo, this.telegraphLaneBaseMat), fill, eL, eR);
      lGrp.visible = false;
      this.hazardRoot.add(lGrp);
      this.phantomLaneGroups.push(lGrp);
      this.phantomLaneFills.push(fill);

      const actor = new THREE.Group();
      const torsoP = new THREE.Mesh(createExtrudedShape([[-1.1, 1.5], [1.1, 1.5], [0.7, 0], [-0.7, 0]], 0.9, 0.06, 0.06, 1), this.hazardPhantomMat);
      torsoP.position.y = 1.9;
      const headP = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), this.hazardPhantomMat);
      headP.position.y = 3.85;
      const swordP = new THREE.Mesh(createExtrudedShape([[-0.28, 0], [0.28, 0], [0.18, 4.2], [0, 5.1], [-0.18, 4.2]], 0.12, 0.02, 0.02, 1), this.hazardPhantomMat);
      swordP.position.set(1.25, 2.1, 0.5);
      swordP.rotation.x = Math.PI / 2 - 0.18;
      actor.add(torsoP, headP, swordP);
      actor.visible = false;
      this.hazardRoot.add(actor);
      this.phantomActors.push(actor);
    }
  }

  _clearHazards() {
    this.spikeWaveHitApplied = false;
    for (const s of this.spikePool) {
      s.active = false;
      s.erupted = false;
      s.hitApplied = false;
      s.group.visible = false;
    }
    if (this.meteorZoneGroup) this.meteorZoneGroup.visible = false;
    for (const m of this.meteorPool) {
      m.active = false;
      m.hitApplied = false;
      m.impactTimer = 0;
      m.ringGroup.visible = false;
      m.meteorGroup.visible = false;
    }
    this.halfWaveActive = false;
    if (this.halfWaveMesh) this.halfWaveMesh.visible = false;
    if (this.phantomLaneGroups) {
      for (const lg of this.phantomLaneGroups) lg.visible = false;
    }
    if (this.phantomActors) {
      for (const a of this.phantomActors) a.visible = false;
    }
    if (this.hazardRoot) this.hazardRoot.visible = false;
  }

  _applyEvolutionVisuals(stageIndex) {
    const evo = getBossEvolutionSpec(stageIndex);
    this.bossEvoSpec = evo;
    this.bossEvoScale = evo.scale;
    if (!this.evoParts) return;

    for (const sp of this.evoParts.spikes) sp.visible = evo.hasSpikes;
    if (this.evoParts.swordTrim) this.evoParts.swordTrim.visible = evo.hasSpikes;
    if (this.evoParts.halo) this.evoParts.halo.visible = evo.hasHaloAndHorns;
    for (const hr of this.evoParts.horns) hr.visible = evo.hasHaloAndHorns;
    if (this.evoParts.capeRoot) this.evoParts.capeRoot.visible = evo.hasCapeAndDualCore;
    if (this.evoParts.dualCore) this.evoParts.dualCore.visible = evo.hasCapeAndDualCore;
    if (this.evoParts.wings) this.evoParts.wings.visible = evo.hasWingsAndBaseAura;
    if (this.evoParts.baseAura) this.evoParts.baseAura.visible = evo.hasWingsAndBaseAura;
    if (this.evoParts.crown) this.evoParts.crown.visible = evo.hasCrownAndGrandAura;
    if (this.evoParts.grandAura) this.evoParts.grandAura.visible = evo.hasCrownAndGrandAura;
  }

  _buildShockwave() {
    // Sóng vòng tròn 3D độ tương phản cao trên nền đá xám nắng trưa
    const ringGeo = new THREE.TorusGeometry(1.0, 0.28, 10, 48);
    ringGeo.rotateX(Math.PI / 2);
    this.waveMat = new THREE.MeshBasicMaterial({
      color: 0xd9480f,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    this.waveMesh = new THREE.Mesh(ringGeo, this.waveMat);
    this.waveMesh.visible = false;
    this.scene.add(this.waveMesh);

    const floorBandGeo = new THREE.RingGeometry(0.75, 1.15, 48);
    floorBandGeo.rotateX(-Math.PI / 2);
    this.waveBandMat = new THREE.MeshBasicMaterial({
      color: 0xff7b00,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.waveBand = new THREE.Mesh(floorBandGeo, this.waveBandMat);
    this.waveBand.position.y = 0.04;
    this.waveBand.visible = false;
    this.scene.add(this.waveBand);

    // Xung gầm chuyển pha 2 (đỏ thẫm viền tím rực)
    const roarGeo = new THREE.TorusGeometry(1.0, 0.22, 8, 40);
    roarGeo.rotateX(Math.PI / 2);
    this.roarMat = new THREE.MeshBasicMaterial({
      color: 0x8b2cf5,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.roarMesh = new THREE.Mesh(roarGeo, this.roarMat);
    this.roarMesh.position.y = 1.6;
    this.roarMesh.visible = false;
    this.scene.add(this.roarMesh);
  }

  _buildContactShadow() {
    const tex = createContactShadowTexture();
    const geo = new THREE.CircleGeometry(2.9, 28);
    geo.rotateX(-Math.PI / 2);
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.contactShadow = new THREE.Mesh(geo, this.contactShadowMat);
    this.contactShadow.position.y = 0.02;
    this.group.add(this.contactShadow);
  }

  setGraphicsQuality(preset) {
    this.useStandard = preset.useStandardMaterial;
    this.contactShadowMat.opacity = preset.contactShadowOpacity * 1.05;
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.userData.matEntry) {
        obj.material = this.useStandard ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.castShadow = preset.shadowsEnabled && obj.userData.matEntry !== this.coreMatEntry;
      }
    });
  }

  _applyCorePalette() {
    const isP2 = this.phase === 2 && this.isBoss;
    const p1Color = this.stageCfg?.accentHex ?? 0xffa62b;
    const p1Emissive = this.stageCfg?.portalHex ?? 0xd95800;
    const colorHex = isP2 ? 0xc81d4e : p1Color;
    const emissiveHex = isP2 ? 0x8b2cf5 : p1Emissive;
    const intensity = isP2 ? 3.05 : 2.3;
    for (const e of this.glowEntries) {
      e.baseColor.setHex(colorHex);
      e.baseEmissive.setHex(emissiveHex);
      e.baseEmissiveIntensity = intensity;
      if (this.flashTimer <= 0) {
        e.std.color.setHex(colorHex);
        e.std.emissive.setHex(emissiveHex);
        e.std.emissiveIntensity = intensity;
        e.low.color.setHex(colorHex);
        e.low.emissive.setHex(emissiveHex);
        e.low.emissiveIntensity = isP2 ? 1.85 : 1.35;
      }
    }
    this.waveMat.color.setHex(isP2 ? 0xc81d4e : p1Emissive);
    this.waveBandMat.color.setHex(isP2 ? 0x8b2cf5 : p1Color);
    if (this.evoWingMat) this.evoWingMat.color.setHex(isP2 ? 0xc026d3 : p1Color);
    if (this.evoAuraMat) this.evoAuraMat.color.setHex(isP2 ? 0xa855f7 : p1Color);
    if (this.telegraphBaseMat) {
      this.telegraphBaseMat.color.setHex(isP2 ? 0xd8a8ff : 0xffffff);
      this.telegraphLaneBaseMat.color.setHex(isP2 ? 0xd8a8ff : 0xffffff);
      this.telegraphFillMat.color.setHex(isP2 ? 0xc026d3 : 0xff3b2f);
      this.telegraphBorderMat.color.setHex(isP2 ? 0xe9b8ff : 0xffe8d2);
    }
  }

  _capDmg(raw) {
    if (this.isBoss && Number.isFinite(this.bossDmgCap) && this.bossDmgCap > 0) {
      return Math.min(raw, this.bossDmgCap);
    }
    return raw;
  }

  getCurrentAttackSpec() {
    const dmgMul = this.stageCfg?.dmgMul ?? 1.0;
    if (this.entityType === 'melee') {
      const m = MINIONS.melee;
      return {
        id: 'sweep',
        engageRange: m.engageRange,
        radius: m.radius,
        arcDeg: m.arcDeg,
        damage: Math.max(1, Math.round(m.damage * dmgMul)),
        duration: m.duration,
        activeStart: m.activeStart,
        activeEnd: m.activeEnd,
        shake: m.shake,
      };
    }
    if (this.entityType === 'charger') {
      const c = MINIONS.charger;
      return {
        id: 'charge',
        engageRange: c.engageRange,
        length: c.length,
        width: c.width,
        damage: Math.max(1, Math.round(c.damage * dmgMul)),
        duration: c.duration,
        activeStart: c.activeStart,
        activeEnd: c.activeEnd,
        shake: c.shake,
      };
    }
    const base = BOSS.attacks[this.currentAttack];
    if (!base) return null;
    return {
      ...base,
      damage: base.damage !== undefined ? Math.max(1, this._capDmg(Math.round(base.damage * dmgMul))) : undefined,
      slamDamage: base.slamDamage !== undefined ? Math.max(1, this._capDmg(Math.round(base.slamDamage * dmgMul))) : undefined,
      waveDamage: base.waveDamage !== undefined ? Math.max(1, this._capDmg(Math.round(base.waveDamage * dmgMul))) : undefined,
    };
  }

  getWaveDamage() {
    const dmgMul = this.stageCfg?.dmgMul ?? 1.0;
    return Math.max(1, this._capDmg(Math.round(BOSS.attacks.slam.waveDamage * dmgMul)));
  }

  _getTelegraphDuration() {
    const tMul = this.stageCfg?.telegraphMul ?? 1.0;
    if (this.entityType === 'melee') return MINIONS.melee.telegraphDuration * tMul;
    if (this.entityType === 'charger') return MINIONS.charger.telegraphDuration * tMul;
    const spec = BOSS.attacks[this.currentAttack];
    if (spec?.telegraphDuration) {
      return spec.telegraphDuration * (this.phase === 2 ? 0.86 : 1.0) * tMul;
    }
    return (this.phase === 2 ? BOSS.telegraphDuration.p2 : BOSS.telegraphDuration.p1) * tMul;
  }

  _getRecoverDuration() {
    const tMul = this.stageCfg?.telegraphMul ?? 1.0;
    if (this.entityType === 'melee') return MINIONS.melee.recoverDuration * Math.max(0.85, tMul);
    if (this.entityType === 'charger') return MINIONS.charger.recoverDuration * Math.max(0.85, tMul);
    return (this.phase === 2 ? BOSS.recoverDuration.p2 : BOSS.recoverDuration.p1) * Math.max(0.85, tMul);
  }

  spawnWave(stageIndex, waveIndex, x, z, yaw, scalingCtx = null) {
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    this.stageCfg = STAGES[this.stageIndex];
    this.waveIndex = waveIndex;
    this.entityType = this.stageCfg.waves[waveIndex] || 'boss';
    this.isBoss = this.entityType === 'boss';
    this.bossDmgCap = null;
    this.scalingInfo = null;

    if (this.entityType === 'melee') {
      const m = MINIONS.melee;
      this.name = m.name;
      this.maxHp = Math.max(20, Math.round(m.maxHp * this.stageCfg.hpMul));
      this.hitRadius = m.hitRadius;
      this.chestHeight = m.chestHeight;
      this.bossEvoScale = 1.0;
      this.rewardCoins = m.rewardCoins;
      this.attackOrder = ['sweep'];
      this.currentAttack = 'sweep';
      this.activeBody = this.meleeGroup;
      this.contactShadow.scale.set(0.5, 1, 0.5);
    } else if (this.entityType === 'charger') {
      const c = MINIONS.charger;
      this.name = c.name;
      this.maxHp = Math.max(20, Math.round(c.maxHp * this.stageCfg.hpMul));
      this.hitRadius = c.hitRadius;
      this.chestHeight = c.chestHeight;
      this.bossEvoScale = 1.0;
      this.rewardCoins = c.rewardCoins;
      this.attackOrder = ['charge'];
      this.currentAttack = 'charge';
      this.activeBody = this.chargerGroup;
      this.contactShadow.scale.set(0.46, 1, 0.46);
    } else {
      this._applyEvolutionVisuals(this.stageIndex);
      this.name = this.stageCfg.bossName;
      // Chỉ tính tự co giãn Boss mềm ĐÚNG 1 LẦN lúc Boss vừa xuất hiện
      const scaled = computeScaledBossStats(this.stageIndex + 1, scalingCtx);
      this.scalingInfo = scaled;
      this.maxHp = scaled.bossHP;
      this.bossDmgCap = scaled.maxHeavyDamage;
      this.hitRadius = BOSS.hitRadius * this.bossEvoScale;
      this.chestHeight = BOSS.chestHeight * this.bossEvoScale;
      this.rewardCoins = getBossRewardCoins(this.stageIndex);

      // Cộng dồn 4 chiêu mới từ Màn 5, 10, 15, 20 trong khi vẫn giữ các chiêu cũ
      const order = ['sweep', 'charge', 'slam'];
      if (this.stageIndex >= 4) order.push('spikes');
      if (this.stageIndex >= 9) order.push('meteors');
      if (this.stageIndex >= 14) order.push('half_arena');
      if (this.stageIndex >= 19) order.push('phantoms');
      this.attackOrder = order;
      this.currentAttack = 'sweep';
      this.activeBody = this.bodyGroup;
      this.contactShadow.scale.set(this.bossEvoScale, 1, this.bossEvoScale);
    }

    this.bodyGroup.visible = this.isBoss;
    this.meleeGroup.visible = this.entityType === 'melee';
    this.chargerGroup.visible = this.entityType === 'charger';
    this.bodyGroup.scale.setScalar(this.isBoss ? this.bossEvoScale : 1);
    this.meleeGroup.scale.set(1, 1, 1);
    this.chargerGroup.scale.set(1, 1, 1);
    this.bodyGroup.position.set(0, 0, 0);
    this.meleeGroup.position.set(0, 0, 0);
    this.chargerGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.meleeGroup.rotation.set(0, 0, 0);
    this.chargerGroup.rotation.set(0, 0, 0);
    this.group.visible = true;

    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.hp = this.maxHp;
    this.phase = 1;
    this.phase2Triggered = false;
    this.dissolving = false;
    this.dissolveTimer = 0;
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.attackCursor = 0;
    this.chainRemaining = 0;
    this.attackHitApplied = false;
    this.slamWaveSpawned = false;
    this.waveActive = false;
    this.waveRadius = 0;
    this.waveMesh.visible = false;
    this.waveBand.visible = false;
    this.telegraphRoot.visible = false;
    this._clearHazards();
    this.roarMesh.visible = false;
    this.roarPulseScale = 0;
    this.stunTimer = 0;
    this.stunDuration = 1.5;
    this.slowTimer = 0;
    this.slowFactor = 0;
    this.burnTicksRemaining = 0;
    this.burnTickInterval = 1.0;
    this.burnTickAccum = 0;
    this.burnTickDamage = 0;
    this.flashTimer = 0;
    this.shakeTimer = 0;
    this.shakeDuration = 0;
    this.shakeAmp = 0;

    this._applyCorePalette();
    this._applyFlashVisual(false);

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  startDissolve(particles, sound) {
    if (this.dissolving) return;
    this.dissolving = true;
    this.dissolveTimer = 0;
    this.telegraphRoot.visible = false;
    this._clearHazards();
    this.waveActive = false;
    this.waveMesh.visible = false;
    this.waveBand.visible = false;
    if (!this.isBoss) {
      sound?.playDissolve?.(false);
    }
    particles?.spawnSparks(this.x, this.chestHeight * 0.75, this.z, this.isBoss ? 28 : 16, 0xbae6fd);
    particles?.spawnDust(this.x, this.z, this.isBoss ? 14 : 8);
  }

  updateDissolve(rawDt, particles) {
    if (!this.dissolving) return false;
    this.dissolveTimer += rawDt;
    const p = Math.min(1, this.dissolveTimer / ENCOUNTER_FX.dissolveDuration);
    const shrink = Math.max(0.01, 1 - p * p);
    const baseScale = this.isBoss ? this.bossEvoScale : 1.0;
    const s = shrink * baseScale;
    this.activeBody.scale.set(s, s * (1 + p * 0.25), s);
    this.activeBody.position.y = p * 0.45;
    this.contactShadow.scale.multiplyScalar(0.94);

    // Nháy sáng trắng-xanh khi tan biến
    const flashCol = p < 0.5 ? 0xe0f2fe : 0x38bdf8;
    for (const entry of this.materialEntries) {
      entry.std.emissive.setHex(flashCol);
      entry.std.emissiveIntensity = 1.2 + p * 2.1;
      entry.low.emissive.setHex(flashCol);
      entry.low.emissiveIntensity = 0.9 + p * 1.4;
    }

    if (Math.random() < 0.55) {
      particles?.spawnSparks(
        this.x + (Math.random() - 0.5) * this.hitRadius,
        0.5 + Math.random() * this.chestHeight,
        this.z + (Math.random() - 0.5) * this.hitRadius,
        2,
        0x7dd3fc,
      );
    }

    if (p >= 1) {
      this.group.visible = false;
      this.dissolving = false;
      return true;
    }
    return false;
  }

  reset() {
    this.spawnWave(this.stageIndex || 0, this.waveIndex || 0, 0, -5.5, 0);
  }

  isStunned() {
    return this.state === 'STUNNED';
  }

  enterStun(duration = 1.5) {
    if (this.state === 'DEAD' || this.state === 'PHASE2') return;
    this.state = 'STUNNED';
    this.stateTimer = 0;
    this.stunTimer = duration;
    this.stunDuration = duration;
    this.telegraphRoot.visible = false;
    this._clearHazards();
    this.attackHitApplied = true;
    this.chainRemaining = 0;
    this.triggerFlash(0.14);
  }

  applySlow(factor = 0.35, duration = 3.5) {
    if (this.state === 'DEAD' || this.dissolving) return;
    this.slowFactor = Math.max(this.slowTimer > 0 ? this.slowFactor : 0, Math.min(0.65, factor));
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyBurn(ticks = 3, tickDamage = 12, totalDuration = 3.0) {
    if (this.state === 'DEAD' || this.dissolving) return;
    const n = Math.max(1, Math.floor(ticks));
    this.burnTicksRemaining = n;
    this.burnTickDamage = Math.max(1, Math.round(tickDamage));
    this.burnTickInterval = Math.max(0.25, totalDuration / n);
    this.burnTickAccum = 0;
  }

  applyKnockback(dirX, dirZ, dist = 4.0, pillars = null) {
    if (this.state === 'DEAD' || this.dissolving) return;
    const d = Math.hypot(dirX, dirZ) || 1;
    const push = this.isBoss ? dist * 0.65 : dist;
    this.x += (dirX / d) * push;
    this.z += (dirZ / d) * push;
    if (pillars) {
      resolveCircleObstacles(this.x, this.z, this.hitRadius * 0.82, pillars, _pillarOut);
      this.x = _pillarOut.x;
      this.z = _pillarOut.z;
    }
    const r = Math.hypot(this.x, this.z);
    if (r > ARENA.bossMaxRadius) {
      this.x *= ARENA.bossMaxRadius / r;
      this.z *= ARENA.bossMaxRadius / r;
    }
    this.group.position.set(this.x, 0, this.z);
  }

  triggerFlash(duration = 0.09) {
    this.flashTimer = duration;
    this._applyFlashVisual(true);
  }

  triggerMicroShake(duration = 0.065, amp = JUICE.targetShakeAmp) {
    const d = Math.max(0.025, duration || 0.065);
    this.shakeDuration = Math.max(this.shakeTimer, d);
    this.shakeTimer = this.shakeDuration;
    this.shakeAmp = Math.max(this.shakeAmp, amp || JUICE.targetShakeAmp);
    this.shakePhase = Math.random() * Math.PI * 2;
  }

  updateVisualShake(rawDt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);
      const frac = this.shakeDuration > 0 ? this.shakeTimer / this.shakeDuration : 0;
      const amp = this.shakeAmp * frac;
      this.shakePhase += rawDt * 96;
      const ox = Math.sin(this.shakePhase * 1.13) * amp;
      const oz = Math.cos(this.shakePhase * 1.47) * amp;
      this.group.position.set(this.x + ox, 0, this.z + oz);
      if (this.shakeTimer <= 0) {
        this.shakeAmp = 0;
        this.group.position.set(this.x, 0, this.z);
      }
    }
  }

  _applyFlashVisual(isFlashing) {
    for (const entry of this.materialEntries) {
      if (isFlashing) {
        entry.std.emissive.setHex(0xffffff);
        entry.std.emissiveIntensity = 1.6;
        entry.low.emissive.setHex(0xffffff);
        entry.low.emissiveIntensity = 1.05;
      } else {
        entry.std.emissive.copy(entry.baseEmissive);
        entry.std.emissiveIntensity = entry.baseEmissiveIntensity;
        entry.low.emissive.copy(entry.baseEmissive);
        entry.low.emissiveIntensity = entry.baseEmissive === this.coreMatEntry.baseEmissive
          ? (this.phase === 2 ? 1.85 : 1.4)
          : entry.baseEmissiveIntensity;
      }
    }
  }

  takeDamage(amount, sound, onPhase2) {
    if (this.state === 'DEAD' || this.dissolving) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.triggerFlash(0.09);

    if (this.hp <= 0) {
      this.state = 'DEAD';
      this.stateTimer = 0;
      this.telegraphRoot.visible = false;
      this._clearHazards();
      this.waveActive = false;
      this.waveMesh.visible = false;
      this.waveBand.visible = false;
      return true;
    }

    // Chỉ Boss mới chuyển Pha 2 ở dưới 50% máu
    if (this.isBoss && !this.phase2Triggered && this.hp <= this.maxHp * BOSS.phase2Threshold) {
      this.phase2Triggered = true;
      this.phase = 2;
      this.state = 'PHASE2';
      this.stateTimer = 0;
      this.telegraphRoot.visible = false;
      this._clearHazards();
      this.waveActive = false;
      this.waveMesh.visible = false;
      this.waveBand.visible = false;
      this.chainRemaining = 0;
      this.roarPulseScale = 1.0;
      this.roarMesh.visible = true;
      this._applyCorePalette();
      sound?.playPhase2Roar(this.stageIndex);
      onPhase2?.();
    }
    return true;
  }

  _pickNextAttack() {
    const id = this.attackOrder[this.attackCursor % this.attackOrder.length];
    this.attackCursor++;
    return id;
  }

  _showTelegraph(attackId, playerPos = null) {
    this._clearHazards();
    this.telegraphRoot.visible = true;
    this.telegraphOrigin.x = this.x;
    this.telegraphOrigin.z = this.z;
    this.telegraphYaw = this.yaw;

    this.telegraphRoot.position.set(this.x, 0, this.z);
    this.telegraphRoot.rotation.y = this.yaw;

    this.sectorGroup.visible = attackId === 'sweep';
    this.laneGroup.visible = attackId === 'charge';
    this.slamGroup.visible = attackId === 'slam';
    if (this.spikesGroup) this.spikesGroup.visible = attackId === 'spikes';
    if (this.halfArenaGroup) this.halfArenaGroup.visible = attackId === 'half_arena';

    const spec = this.getCurrentAttackSpec();
    if (attackId === 'sweep' && spec) {
      const s = spec.radius / BOSS.attacks.sweep.radius;
      this.sectorGroup.scale.set(s, 1, s);
      this.sectorFill.scale.set(0.01, 1, 0.01);
    } else if (attackId === 'charge' && spec) {
      const sx = spec.width / BOSS.attacks.charge.width;
      const sz = spec.length / BOSS.attacks.charge.length;
      this.laneGroup.scale.set(sx, 1, sz);
      this.laneFill.scale.set(1, 1, 0.01);
    } else if (attackId === 'slam') {
      this.slamGroup.scale.set(1, 1, 1);
      this.slamFill.scale.set(0.01, 1, 0.01);
    } else if (attackId === 'spikes') {
      for (const f of this.spikeLaneFills) f.scale.set(1, 1, 0.01);
    } else if (attackId === 'half_arena') {
      this.halfArenaFill.scale.set(0.01, 1, 0.01);
    } else if (attackId === 'meteors') {
      this.telegraphRoot.visible = false;
      this.hazardRoot.visible = true;
      let tx = playerPos ? playerPos.x : this.x + Math.sin(this.yaw) * 6.5;
      let tz = playerPos ? playerPos.z : this.z + Math.cos(this.yaw) * 6.5;
      const maxZoneCenter = Math.max(4, ARENA.bossMaxRadius - 3.5);
      const r = Math.hypot(tx, tz);
      if (r > maxZoneCenter) {
        tx *= maxZoneCenter / r;
        tz *= maxZoneCenter / r;
      }
      this.meteorZoneCenter.x = tx;
      this.meteorZoneCenter.z = tz;
      this.meteorZoneGroup.position.set(tx, 0.036, tz);
      this.meteorZoneGroup.visible = true;
      this.meteorZoneFill.scale.set(0.01, 1, 0.01);
    } else if (attackId === 'phantoms') {
      this.telegraphRoot.visible = false;
      this.hazardRoot.visible = true;
      const ph = BOSS.attacks.phantoms;
      let tx = playerPos ? playerPos.x : this.x + Math.sin(this.yaw) * 7.5;
      let tz = playerPos ? playerPos.z : this.z + Math.cos(this.yaw) * 7.5;
      const tr = Math.hypot(tx, tz);
      if (tr > ARENA.bossMaxRadius - 2.5) {
        tx *= (ARENA.bossMaxRadius - 2.5) / tr;
        tz *= (ARENA.bossMaxRadius - 2.5) / tr;
      }
      const halfLen = ph.laneLength * 0.5;
      for (let i = 0; i < 2; i++) {
        const sideAngle = this.yaw + (i === 0 ? -0.56 : 0.56);
        const dirX = Math.sin(sideAngle);
        const dirZ = Math.cos(sideAngle);
        const ox = tx - dirX * halfLen;
        const oz = tz - dirZ * halfLen;
        const ex = tx + dirX * halfLen;
        const ez = tz + dirZ * halfLen;
        this.phantomLanes[i] = { ox, oz, yaw: sideAngle, ex, ez };
        this.phantomLaneGroups[i].position.set(ox, 0.038, oz);
        this.phantomLaneGroups[i].rotation.y = sideAngle;
        this.phantomLaneGroups[i].visible = true;
        this.phantomLaneFills[i].scale.set(1, 1, 0.01);

        const actor = this.phantomActors[i];
        actor.position.set(ox, 0, oz);
        actor.rotation.y = sideAngle;
        actor.scale.setScalar(this.bossEvoScale * 0.92);
        actor.visible = true;
      }
    }
  }

  checkHazardDanger(px, pz, playerRadius, pad = 0) {
    const spec = this.getCurrentAttackSpec();
    const dmgMul = this.stageCfg?.dmgMul ?? 1.0;

    // 1. Gai đá trồi mặt đất
    if (!this.spikeWaveHitApplied) {
      const spSpec = BOSS.attacks.spikes;
      for (const s of this.spikePool) {
        if (!s.active || !s.erupted || s.hitApplied) continue;
        if (Math.hypot(px - s.x, pz - s.z) <= 1.08 + playerRadius + pad) {
          return {
            tag: 'spikes',
            damage: Math.max(1, this._capDmg(Math.round(spSpec.damage * dmgMul))),
            shake: spSpec.shake * 0.72,
          };
        }
      }
    }

    // 2. Thiên thạch nổ khi chạm đất
    const mtSpec = BOSS.attacks.meteors;
    for (let i = 0; i < this.meteorPool.length; i++) {
      const m = this.meteorPool[i];
      if (!m.active || m.impactTimer <= 0 || m.hitApplied) continue;
      if (Math.hypot(px - m.x, pz - m.z) <= mtSpec.meteorRadius + playerRadius + pad) {
        return {
          tag: `meteor_${i}`,
          damage: Math.max(1, this._capDmg(Math.round(mtSpec.damage * dmgMul))),
          shake: mtSpec.shake,
        };
      }
    }

    // 3. Quét nửa sân 180 độ
    if (this.state === 'ATTACK' && !this.attackHitApplied && this.currentAttack === 'half_arena' && spec) {
      if (this.stateTimer >= spec.activeStart && this.stateTimer <= spec.activeEnd) {
        const halfArc = THREE.MathUtils.degToRad(spec.arcDeg) / 2;
        if (pointInSector(px, pz, this.telegraphOrigin.x, this.telegraphOrigin.z, this.telegraphYaw, halfArc, spec.radius, playerRadius + pad)) {
          return {
            tag: 'half_arena',
            damage: spec.damage,
            shake: spec.shake,
          };
        }
      }
    }

    // 4. Hai phân thân chém cắt chéo
    if (this.state === 'ATTACK' && !this.attackHitApplied && this.currentAttack === 'phantoms' && spec) {
      if (this.stateTimer >= spec.activeStart && this.stateTimer <= spec.activeEnd) {
        for (const lane of this.phantomLanes) {
          if (pointInOrientedBox(px, pz, lane.ox, lane.oz, lane.yaw, spec.laneLength, spec.laneWidth, playerRadius + pad)) {
            return {
              tag: 'phantoms',
              damage: spec.damage,
              shake: spec.shake,
            };
          }
        }
      }
    }

    return null;
  }

  consumeHazardHit(tag) {
    if (tag === 'spikes') {
      this.spikeWaveHitApplied = true;
      for (const s of this.spikePool) s.hitApplied = true;
    } else if (tag?.startsWith('meteor_')) {
      const idx = Number(tag.slice(7));
      if (this.meteorPool[idx]) this.meteorPool[idx].hitApplied = true;
    } else if (tag === 'half_arena' || tag === 'phantoms') {
      this.attackHitApplied = true;
    }
  }

  // Kiểm tra người chơi có đang trong cửa sổ báo đòn / sóng sắp chạm để kích hoạt Né Hoàn Hảo
  isPlayerInDangerWindow(px, pz, playerRadius) {
    const pad = playerRadius + PLAYER.perfectDodge.windowPad;
    const spec = this.getCurrentAttackSpec();
    if (!spec) return false;
    if (this.state === 'TELEGRAPH') {
      const tDur = this._getTelegraphDuration();
      const prog = this.stateTimer / tDur;
      if (prog >= PLAYER.perfectDodge.minTelegraphProgress) {
        if (this.currentAttack === 'sweep') {
          return pointInSector(
            px,
            pz,
            this.telegraphOrigin.x,
            this.telegraphOrigin.z,
            this.telegraphYaw,
            THREE.MathUtils.degToRad(spec.arcDeg) / 2,
            spec.radius,
            pad,
          );
        }
        if (this.currentAttack === 'charge') {
          return pointInOrientedBox(
            px,
            pz,
            this.telegraphOrigin.x,
            this.telegraphOrigin.z,
            this.telegraphYaw,
            spec.length,
            spec.width,
            pad,
          );
        }
        if (this.currentAttack === 'slam') {
          return Math.hypot(px - this.telegraphOrigin.x, pz - this.telegraphOrigin.z) <= spec.telegraphRadius + pad;
        }
        if (this.currentAttack === 'spikes') {
          const spreadRad = THREE.MathUtils.degToRad(spec.spreadDeg);
          for (const dirSign of [-1, 0, 1]) {
            if (pointInOrientedBox(px, pz, this.telegraphOrigin.x, this.telegraphOrigin.z, this.telegraphYaw + dirSign * spreadRad, spec.laneLength, spec.laneWidth, pad)) {
              return true;
            }
          }
        }
        if (this.currentAttack === 'meteors') {
          return Math.hypot(px - this.meteorZoneCenter.x, pz - this.meteorZoneCenter.z) <= spec.zoneRadius + pad;
        }
        if (this.currentAttack === 'half_arena') {
          return pointInSector(px, pz, this.telegraphOrigin.x, this.telegraphOrigin.z, this.telegraphYaw, THREE.MathUtils.degToRad(spec.arcDeg) / 2, spec.radius, pad);
        }
        if (this.currentAttack === 'phantoms') {
          for (const lane of this.phantomLanes) {
            if (pointInOrientedBox(px, pz, lane.ox, lane.oz, lane.yaw, spec.laneLength, spec.laneWidth, pad)) return true;
          }
        }
      }
    }

    if (this.state === 'ATTACK' && !this.attackHitApplied) {
      if (this.currentAttack === 'sweep') {
        return pointInSector(px, pz, this.x, this.z, this.telegraphYaw, THREE.MathUtils.degToRad(spec.arcDeg) / 2, spec.radius, pad);
      }
      if (this.currentAttack === 'charge') {
        return pointInOrientedBox(px, pz, this.chargeStart.x, this.chargeStart.z, this.telegraphYaw, spec.length, spec.width, pad);
      }
    }

    if (this.checkHazardDanger(px, pz, playerRadius, PLAYER.perfectDodge.windowPad)) {
      return true;
    }

    // Hoặc đang ngay sát sóng vòng tròn đang lao tới
    if (this.waveActive && !this.waveHitPlayer) {
      const dist = Math.hypot(px - this.waveOrigin.x, pz - this.waveOrigin.z);
      return Math.abs(dist - this.waveRadius) <= BOSS.attacks.slam.ringWidth + 1.05;
    }

    return false;
  }

  updateIdleVisual(rawDt) {
    // Hoạt ảnh thở nhẹ trên màn hình Bắt đầu
    const t = performance.now() * 0.0018;
    this.parts.torso.position.y = 2.52 + Math.sin(t) * 0.06;
    this.parts.head.rotation.y = Math.sin(t * 0.6) * 0.22;
    this.parts.core.rotation.y += rawDt * 1.1;
    if (this.parts.coreRingOuter) this.parts.coreRingOuter.rotation.z += rawDt * 0.75;
    if (this.parts.coreRingInner) this.parts.coreRingInner.rotation.z -= rawDt * 1.15;
    this._updateEvolutionAnims(rawDt, t);
    this.parts.rightArm.rotation.set(-0.22, 0, -0.14);
    this.parts.leftArm.rotation.set(0.1 + Math.sin(t) * 0.04, 0, 0.14);
  }

  _updateEvolutionAnims(dt, timeSec) {
    if (!this.isBoss || !this.evoParts) return;
    if (this.evoParts.halo?.visible) {
      this.evoParts.halo.rotation.z += dt * (this.phase === 2 ? 0.95 : 0.45);
    }
    if (this.evoParts.dualCore?.visible) {
      this.evoParts.dualCore.rotation.z -= dt * (this.phase === 2 ? 2.4 : 1.15);
    }
    if (this.evoParts.capeRoot?.visible && this.evoParts.capeSegments.length) {
      for (let i = 0; i < this.evoParts.capeSegments.length; i++) {
        this.evoParts.capeSegments[i].rotation.x = (i === 0 ? 0.22 : 0.11) + Math.sin(timeSec * 3.1 + i * 0.9) * 0.09;
      }
    }
    if (this.evoParts.wings?.visible) {
      const flap = Math.sin(timeSec * 2.5) * 0.08;
      this.evoParts.wings.rotation.x = flap;
    }
    if (this.evoParts.baseAura?.visible) {
      this.evoParts.baseAura.rotation.y += dt * 0.65;
    }
    if (this.evoParts.grandAura?.visible) {
      this.evoParts.grandAura.rotation.y -= dt * 0.85;
    }
  }

  _updateHazards(simDt, playerPos, sound, particles, onImpactShake) {
    if (!this.hazardRoot?.visible) return;
    let anyActive = false;

    // 1. Gai đá nhô tuần tự & thụt xuống
    for (const s of this.spikePool) {
      if (!s.active) continue;
      anyActive = true;
      if (s.delay > 0) {
        s.delay -= simDt;
        if (s.delay <= 0) {
          s.erupted = true;
          s.life = s.maxLife;
          s.group.position.set(s.x, 0, s.z);
          s.group.scale.set(1, 0.08, 1);
          s.group.visible = true;
          particles?.spawnDust(s.x, s.z, 3);
        }
      } else {
        s.life -= simDt;
        const elapsed = s.maxLife - s.life;
        let hScale = 1.0;
        if (elapsed < 0.11) {
          hScale = 0.12 + (elapsed / 0.11) * 0.95;
        } else if (s.life < 0.16) {
          hScale = Math.max(0.05, s.life / 0.16);
        }
        s.group.scale.set(1, hScale, 1);
        if (s.life <= 0) {
          s.active = false;
          s.erupted = false;
          s.group.visible = false;
        }
      }
    }

    // 2. Thiên thạch rơi từ trên cao vào vòng cảnh báo
    const mtSpec = BOSS.attacks.meteors;
    for (const m of this.meteorPool) {
      if (!m.active) continue;
      anyActive = true;
      if (m.delay > 0) {
        m.delay -= simDt;
        if (m.delay <= 0) {
          m.dropTimer = mtSpec.dropLeadTime;
          m.ringGroup.position.set(m.x, 0.044, m.z);
          m.ringGroup.visible = true;
          m.ringFill.scale.set(0.05, 1, 0.05);
          m.meteorGroup.position.set(m.x, 15.5, m.z);
          m.meteorGroup.visible = true;
        }
      } else if (m.dropTimer > 0) {
        m.dropTimer -= simDt;
        const p = Math.min(1, 1 - m.dropTimer / mtSpec.dropLeadTime);
        m.ringFill.scale.set(Math.max(0.05, p), 1, Math.max(0.05, p));
        m.meteorGroup.position.y = THREE.MathUtils.lerp(15.5, 0.75, p * p);
        m.meteorGroup.rotation.x += simDt * 6.5;
        m.meteorGroup.rotation.y += simDt * 4.5;
        if (m.dropTimer <= 0) {
          m.ringGroup.visible = false;
          m.meteorGroup.visible = false;
          m.impactTimer = 0.18;
          sound?.playBossMeteorDrop?.();
          onImpactShake?.(mtSpec.shake * 0.65);
          particles?.spawnDust(m.x, m.z, 10);
          particles?.spawnSparks(m.x, 0.6, m.z, 14, 0xf97316);
        }
      } else if (m.impactTimer > 0) {
        m.impactTimer -= simDt;
        if (m.impactTimer <= 0) {
          m.active = false;
        }
      }
    }

    // 3. Sóng quét nửa sân 180 độ
    if (this.halfWaveActive) {
      anyActive = true;
      const spec = BOSS.attacks.half_arena;
      const p = Math.min(1, this.stateTimer / spec.duration);
      const r = THREE.MathUtils.lerp(2.0, spec.radius, p);
      this.halfWaveMesh.position.set(this.telegraphOrigin.x, 1.25, this.telegraphOrigin.z);
      this.halfWaveMesh.rotation.y = this.telegraphYaw;
      this.halfWaveMesh.scale.set(r, 1, r);
      this.hazardWaveWallMat.opacity = Math.max(0, (1 - p * 0.75) * 0.72);
      if (this.state !== 'ATTACK' || this.currentAttack !== 'half_arena' || p >= 1) {
        this.halfWaveActive = false;
        this.halfWaveMesh.visible = false;
      }
    }

    // 4. Hai phân thân lao chém
    if (this.state === 'ATTACK' && this.currentAttack === 'phantoms') {
      anyActive = true;
      const spec = BOSS.attacks.phantoms;
      const p = Math.min(1, this.stateTimer / spec.duration);
      const eased = 1 - Math.pow(1 - p, 2);
      for (let i = 0; i < 2; i++) {
        const lane = this.phantomLanes[i];
        const actor = this.phantomActors[i];
        actor.visible = true;
        actor.position.set(
          THREE.MathUtils.lerp(lane.ox, lane.ex, eased),
          0,
          THREE.MathUtils.lerp(lane.oz, lane.ez, eased),
        );
        if (Math.random() < 0.45) {
          particles?.spawnSparks(actor.position.x, 1.2, actor.position.z, 2, 0xef4444);
        }
      }
    }

    if (!anyActive && this.state !== 'TELEGRAPH') {
      this.hazardRoot.visible = false;
    }
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, pillars = null, onStatusDamage = null, onPhase2 = null) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - rawDt);
      if (this.flashTimer === 0) this._applyFlashVisual(false);
    }

    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - simDt);
      if (this.slowTimer === 0) this.slowFactor = 0;
    }

    if (this.burnTicksRemaining > 0 && this.state !== 'DEAD' && !this.dissolving) {
      this.burnTickAccum += simDt;
      if (this.burnTickAccum >= this.burnTickInterval) {
        this.burnTickAccum -= this.burnTickInterval;
        this.burnTicksRemaining -= 1;
        this.takeDamage(this.burnTickDamage, sound, onPhase2);
        sound?.playBurnTick?.();
        particles?.spawnSparks(this.x, this.chestHeight * 0.72, this.z, 8, 0xf97316);
        onStatusDamage?.(this.x, this.chestHeight + 0.3, this.z, this.burnTickDamage, 'heavy');
        if (this.state === 'DEAD') return;
      }
    }

    const slowMul = this.slowTimer > 0 ? Math.max(0.4, 1 - this.slowFactor) : 1.0;
    const bodyDt = simDt * slowMul;

    this.parts.core.rotation.y += bodyDt * (this.phase === 2 ? 3.2 : 1.4);
    this.parts.core.rotation.x += bodyDt * 0.8;
    if (this.parts.coreRingOuter) this.parts.coreRingOuter.rotation.z += bodyDt * (this.phase === 2 ? 2.4 : 0.9);
    if (this.parts.coreRingInner) this.parts.coreRingInner.rotation.z -= bodyDt * (this.phase === 2 ? 3.1 : 1.35);
    this._updateEvolutionAnims(bodyDt, performance.now() * 0.0018);

    // Cập nhật sóng vòng tròn mở rộng (độc lập với trạng thái boss để lan hết mép đấu trường)
    if (this.waveActive) {
      this.waveRadius += BOSS.attacks.slam.ringSpeed * simDt;
      this.waveMesh.position.set(this.waveOrigin.x, 0.34, this.waveOrigin.z);
      this.waveMesh.scale.set(this.waveRadius, 1, this.waveRadius);
      this.waveBand.position.set(this.waveOrigin.x, 0.04, this.waveOrigin.z);
      this.waveBand.scale.set(this.waveRadius, 1, this.waveRadius);

      const prog = this.waveRadius / BOSS.attacks.slam.maxWaveRadius;
      this.waveMat.opacity = Math.max(0, (1 - prog * 0.85) * 0.92);
      this.waveBandMat.opacity = Math.max(0, (1 - prog) * 0.55);

      if (this.waveRadius >= BOSS.attacks.slam.maxWaveRadius) {
        this.waveActive = false;
        this.waveMesh.visible = false;
        this.waveBand.visible = false;
      }
    }

    this._updateHazards(simDt, playerPos, sound, particles, onImpactShake);

    // Xung gầm chuyển pha 2
    if (this.roarMesh.visible) {
      this.roarPulseScale += rawDt * 22;
      this.roarMesh.position.set(this.x, 1.8, this.z);
      this.roarMesh.scale.set(this.roarPulseScale, 1, this.roarPulseScale);
      this.roarMat.opacity = Math.max(0, 0.9 - this.roarPulseScale / 18);
      if (this.roarPulseScale >= 16) this.roarMesh.visible = false;
    }

    if (this.state === 'DEAD') {
      return;
    }

    // Giữ thời gian stun theo simDt thực để choáng 0.5s / 1.5s / 2.0s chính xác, còn các state di chuyển/đánh chịu ảnh hưởng làm chậm
    this.stateTimer += this.state === 'STUNNED' ? simDt : bodyDt;
    const isP2 = this.phase === 2;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angleToPlayer = Math.atan2(dx, dz);

    const sMul = (this.stageCfg?.speedMul ?? 1.0) * slowMul;

    if (this.state === 'STUNNED') {
      this.stunTimer -= simDt;
      if (this.isBoss) {
        const flicker = 1.0 + Math.abs(Math.sin(performance.now() * 0.024)) * 1.45;
        this.coreMatEntry.std.emissive.setHex(0xffe066);
        this.coreMatEntry.std.emissiveIntensity = 2.1 * flicker;
        this.coreMatEntry.low.emissive.setHex(0xffe066);
        this.coreMatEntry.low.emissiveIntensity = 1.45;
      }
      if (this.stunTimer <= 0) {
        this._applyCorePalette();
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    } else if (this.state === 'PHASE2') {
      const t = this.stateTimer / BOSS.phaseTransitionDuration;
      this.yaw = dampAngle(this.yaw, angleToPlayer, 4.0, bodyDt);
      this.parts.torso.rotation.set(-0.26 * Math.sin(Math.min(1, t) * Math.PI), 0, 0);
      this.parts.leftArm.rotation.set(-1.35 * Math.sin(Math.min(1, t) * Math.PI), 0, 0.55);
      this.parts.rightArm.rotation.set(-1.35 * Math.sin(Math.min(1, t) * Math.PI), 0, -0.55);
      if (this.stateTimer >= BOSS.phaseTransitionDuration) {
        this.state = 'APPROACH';
        this.stateTimer = 0;
        this.currentAttack = this._pickNextAttack();
        this.chainRemaining = 1; // Pha 2 nối tiếp 2 chiêu
      }
    } else if (this.state === 'IDLE') {
      const turnSpd = (this.isBoss
        ? (isP2 ? BOSS.turnSpeed.p2 : BOSS.turnSpeed.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.turnSpeed : MINIONS.charger.turnSpeed)) * slowMul;
      this.yaw = dampAngle(this.yaw, angleToPlayer, turnSpd, bodyDt);
      const dur = this.isBoss
        ? (isP2 ? BOSS.idleDuration.p2 : BOSS.idleDuration.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.idleDuration : MINIONS.charger.idleDuration);
      if (this.stateTimer >= dur) {
        this.currentAttack = this._pickNextAttack();
        this.chainRemaining = (this.isBoss && isP2) ? 1 : 0;
        this.state = 'APPROACH';
        this.stateTimer = 0;
      }
    } else if (this.state === 'APPROACH') {
      const baseSpeed = this.isBoss
        ? (isP2 ? BOSS.approachSpeed.p2 : BOSS.approachSpeed.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.moveSpeed : MINIONS.charger.moveSpeed);
      const speed = baseSpeed * sMul;
      const spec = this.getCurrentAttackSpec();
      const turnSpd = (this.isBoss
        ? (isP2 ? BOSS.turnSpeed.p2 : BOSS.turnSpeed.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.turnSpeed : MINIONS.charger.turnSpeed)) * slowMul;
      this.yaw = dampAngle(this.yaw, angleToPlayer, turnSpd, bodyDt);

      // Bước tiến về phía người chơi
      const moveAngle = this.yaw;
      this.x += Math.sin(moveAngle) * speed * simDt;
      this.z += Math.cos(moveAngle) * speed * simDt;
      this.stepPhase += speed * simDt * (this.isBoss ? 1.1 : 1.75);
      const sSign = Math.sin(this.stepPhase) >= 0 ? 1 : -1;
      if (sSign !== this.lastStepSign) {
        this.lastStepSign = sSign;
        if (this.isBoss) {
          particles?.spawnDust(this.x + Math.sin(this.yaw + Math.PI / 2) * sSign * 0.85, this.z, 5);
          sound?.playBossStep();
        }
      }

      const maxChase = this.isBoss ? (isP2 ? 1.75 : 2.3) : 2.4;
      if (dist <= spec.engageRange || this.stateTimer >= maxChase) {
        // Khóa hướng & bắt đầu báo đòn (TELEGRAPH)
        this.yaw = angleToPlayer;
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.slamWaveSpawned = false;
        this._showTelegraph(this.currentAttack, playerPos);
        sound?.playBossTelegraph(this.currentAttack);
      }
    } else if (this.state === 'TELEGRAPH') {
      const tDur = this._getTelegraphDuration();
      const prog = Math.min(1, this.stateTimer / tDur);

      // Vùng báo đòn đỏ phát sáng dâng đều từ 0% -> 100%
      if (this.currentAttack === 'sweep') {
        const s = Math.max(0.02, prog);
        this.sectorFill.scale.set(s, 1, s);
      } else if (this.currentAttack === 'charge') {
        const s = Math.max(0.02, prog);
        this.laneFill.scale.set(1, 1, s);
      } else if (this.currentAttack === 'slam') {
        const s = Math.max(0.02, prog);
        this.slamFill.scale.set(s, 1, s);
      } else if (this.currentAttack === 'spikes') {
        const s = Math.max(0.02, prog);
        for (const f of this.spikeLaneFills) f.scale.set(1, 1, s);
      } else if (this.currentAttack === 'meteors') {
        const s = Math.max(0.02, prog);
        this.meteorZoneFill.scale.set(s, 1, s);
      } else if (this.currentAttack === 'half_arena') {
        const s = Math.max(0.02, prog);
        this.halfArenaFill.scale.set(s, 1, s);
      } else if (this.currentAttack === 'phantoms') {
        const s = Math.max(0.02, prog);
        for (const f of this.phantomLaneFills) f.scale.set(1, 1, s);
      }

      if (this.isBoss) {
        // Nhấp nháy sáng lõi báo sắp nổ ở 20% cuối
        const pulse = prog > 0.78 ? 1.5 : 1.0 + prog * 0.35;
        this.coreMatEntry.std.emissiveIntensity = (isP2 ? 3.2 : 2.3) * pulse;
      }

      if (this.stateTimer >= tDur) {
        this.telegraphRoot.visible = false;
        this.state = 'ATTACK';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.slamWaveSpawned = false;

        if (this.currentAttack === 'charge') {
          const ch = this.getCurrentAttackSpec();
          this.chargeStart.x = this.telegraphOrigin.x;
          this.chargeStart.z = this.telegraphOrigin.z;
          this.chargeDir.x = Math.sin(this.telegraphYaw);
          this.chargeDir.z = Math.cos(this.telegraphYaw);
          let ex = this.chargeStart.x + this.chargeDir.x * ch.length;
          let ez = this.chargeStart.z + this.chargeDir.z * ch.length;
          const er = Math.hypot(ex, ez);
          if (er > ARENA.bossMaxRadius) {
            ex *= ARENA.bossMaxRadius / er;
            ez *= ARENA.bossMaxRadius / er;
          }
          this.chargeEnd.x = ex;
          this.chargeEnd.z = ez;
          sound?.playBossCharge();
        } else if (this.currentAttack === 'sweep') {
          sound?.playBossSweep();
        } else if (this.currentAttack === 'spikes') {
          const sp = BOSS.attacks.spikes;
          const spreadRad = THREE.MathUtils.degToRad(sp.spreadDeg);
          this.hazardRoot.visible = true;
          this.spikeWaveHitApplied = false;
          let idx = 0;
          for (const dirSign of [-1, 0, 1]) {
            const ang = this.telegraphYaw + dirSign * spreadRad;
            const dxL = Math.sin(ang);
            const dzL = Math.cos(ang);
            for (let step = 0; step < sp.spikesPerLine; step++) {
              const s = this.spikePool[idx++];
              if (!s) continue;
              s.active = true;
              s.erupted = false;
              s.hitApplied = false;
              s.delay = step * sp.stepInterval;
              const d = 2.0 + step * 2.45;
              s.x = this.telegraphOrigin.x + dxL * d;
              s.z = this.telegraphOrigin.z + dzL * d;
            }
          }
          sound?.playBossSpikes?.();
          onImpactShake?.(sp.shake * 0.55);
        } else if (this.currentAttack === 'meteors') {
          const mt = BOSS.attacks.meteors;
          this.meteorZoneGroup.visible = false;
          this.hazardRoot.visible = true;
          for (let i = 0; i < this.meteorPool.length; i++) {
            const m = this.meteorPool[i];
            m.active = true;
            m.hitApplied = false;
            m.impactTimer = 0;
            m.dropTimer = 0;
            m.delay = 0.04 + i * 0.2;
            if (i === 0) {
              m.x = playerPos.x;
              m.z = playerPos.z;
            } else {
              const a = (i * 2.094) + Math.random() * 0.65;
              const rad = 2.2 + Math.random() * (mt.zoneRadius - 2.6);
              m.x = this.meteorZoneCenter.x + Math.sin(a) * rad;
              m.z = this.meteorZoneCenter.z + Math.cos(a) * rad;
            }
            const mr = Math.hypot(m.x, m.z);
            if (mr > ARENA.bossMaxRadius - 1.2) {
              m.x *= (ARENA.bossMaxRadius - 1.2) / mr;
              m.z *= (ARENA.bossMaxRadius - 1.2) / mr;
            }
          }
        } else if (this.currentAttack === 'half_arena') {
          this.hazardRoot.visible = true;
          this.halfWaveActive = true;
          this.halfWaveMesh.visible = true;
          this.halfWaveMesh.scale.set(2.0, 1, 2.0);
          sound?.playBossHalfArena?.();
          onImpactShake?.(BOSS.attacks.half_arena.shake * 0.72);
        } else if (this.currentAttack === 'phantoms') {
          for (const lg of this.phantomLaneGroups) lg.visible = false;
          sound?.playBossPhantoms?.();
          onImpactShake?.(BOSS.attacks.phantoms.shake * 0.5);
        }
      }
    } else if (this.state === 'ATTACK') {
      const spec = this.getCurrentAttackSpec();
      if (this.currentAttack === 'charge') {
        const p = Math.min(1, this.stateTimer / spec.duration);
        const eased = 1 - Math.pow(1 - p, 2);
        this.x = THREE.MathUtils.lerp(this.chargeStart.x, this.chargeEnd.x, eased);
        this.z = THREE.MathUtils.lerp(this.chargeStart.z, this.chargeEnd.z, eased);
        particles?.spawnDust(this.x, this.z, this.isBoss ? 2 : 1);
        if (Math.random() < (this.isBoss ? 0.65 : 0.45)) {
          particles?.spawnSparks(this.x, 0.5, this.z, this.isBoss ? 2 : 1, 0xff8a30);
        }
      } else if (this.currentAttack === 'slam' && !this.slamWaveSpawned && this.stateTimer >= spec.impactTime) {
        this.slamWaveSpawned = true;
        this.waveActive = true;
        this.waveRadius = 1.4;
        this.waveHitPlayer = false;
        this.waveOrigin.x = this.x;
        this.waveOrigin.z = this.z;
        this.waveMesh.visible = true;
        this.waveBand.visible = true;
        sound?.playBossSlam();
        onImpactShake?.(spec.shake);
        particles?.spawnDust(this.x, this.z, 18);
        particles?.spawnSparks(this.x, 0.4, this.z, 16, 0xff7722);
      }

      if (this.stateTimer >= spec.duration) {
        if (this.currentAttack === 'phantoms') {
          for (const a of this.phantomActors) a.visible = false;
        }
        if (this.isBoss) this.coreMatEntry.std.emissiveIntensity = isP2 ? 3.2 : 2.3;
        if (this.chainRemaining > 0 && isP2 && this.isBoss) {
          // Pha 2 nối tiếp chiêu thứ 2 với khoảng xoay mặt ngắn
          this.chainRemaining--;
          this.state = 'CHAIN_GAP';
          this.stateTimer = 0;
          this.currentAttack = this._pickNextAttack();
        } else {
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      }
    } else if (this.state === 'CHAIN_GAP') {
      this.yaw = dampAngle(this.yaw, angleToPlayer, 10.5, simDt);
      if (this.stateTimer >= BOSS.phase2ChainGap) {
        this.yaw = angleToPlayer;
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.slamWaveSpawned = false;
        this._showTelegraph(this.currentAttack, playerPos);
        sound?.playBossTelegraph(this.currentAttack);
      }
    } else if (this.state === 'RECOVER') {
      const rDur = this._getRecoverDuration();
      if (this.stateTimer >= rDur) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    }

    // Trượt quanh cột đá còn nguyên (Boss húc vỡ cột do CombatSystem xử lý)
    if (pillars && !(this.isBoss && this.state === 'ATTACK')) {
      resolveCircleObstacles(this.x, this.z, this.hitRadius * 0.82, pillars, _pillarOut);
      this.x = _pillarOut.x;
      this.z = _pillarOut.z;
    }

    // Ràng buộc đấu trường
    const r = Math.hypot(this.x, this.z);
    if (r > ARENA.bossMaxRadius) {
      this.x *= ARENA.bossMaxRadius / r;
      this.z *= ARENA.bossMaxRadius / r;
    }

    this._animateBody(simDt);
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  _animateBody() {
    if (!this.isBoss) {
      const mp = this.entityType === 'melee' ? this.minionParts.melee : this.minionParts.charger;
      const tDur = this._getTelegraphDuration();
      if (this.state === 'APPROACH') {
        const sw = Math.sin(this.stepPhase) * 0.55;
        mp.leftLeg.rotation.x = sw;
        mp.rightLeg.rotation.x = -sw;
        mp.torso.rotation.set(this.entityType === 'charger' ? 0.22 : 0.1, Math.sin(this.stepPhase) * 0.08, 0);
        mp.rightArm.rotation.set(this.entityType === 'charger' ? -0.35 : -0.25 + sw * 0.35, 0, -0.1);
        mp.leftArm.rotation.set(-sw * 0.35, 0, 0.1);
      } else if (this.state === 'TELEGRAPH') {
        const p = Math.min(1, this.stateTimer / tDur);
        mp.leftLeg.rotation.x = 0.25;
        mp.rightLeg.rotation.x = -0.25;
        if (this.entityType === 'melee') {
          mp.torso.rotation.set(0.05, -0.9 * p, 0);
          mp.rightArm.rotation.set(-1.3 * p, -0.4 * p, -0.75 * p);
          mp.leftArm.rotation.set(-0.25 * p, 0.2, 0.25);
        } else {
          mp.torso.rotation.set(0.45 * p, 0, 0);
          mp.rightArm.rotation.set(-0.18, 0, -0.1);
          mp.leftArm.rotation.set(0.6 * p, 0, 0.25);
        }
      } else if (this.state === 'ATTACK') {
        const spec = this.getCurrentAttackSpec();
        const p = Math.min(1, this.stateTimer / (spec?.duration || 0.3));
        if (this.entityType === 'melee') {
          const swing = THREE.MathUtils.lerp(-0.9, 1.15, Math.min(1, p * 1.45));
          mp.torso.rotation.set(0.18, swing, 0);
          mp.rightArm.rotation.set(-1.1, swing * 0.4, -0.65);
        } else {
          mp.torso.rotation.set(0.58, 0, 0);
          mp.rightArm.rotation.set(-0.1, 0, -0.05);
          mp.leftArm.rotation.set(0.85, 0, 0.25);
        }
      } else if (this.state === 'STUNNED') {
        const w = Math.sin(this.stateTimer * 11);
        mp.torso.rotation.set(0.38, w * 0.2, w * 0.12);
        mp.rightArm.rotation.set(0.5, 0, -0.4);
        mp.leftArm.rotation.set(0.5, 0, 0.4);
      } else if (this.state === 'RECOVER') {
        mp.torso.rotation.set(0.24, 0, 0);
        mp.rightArm.rotation.set(0.2, 0, -0.15);
        mp.leftArm.rotation.set(0.2, 0, 0.15);
      } else {
        const b = Math.sin(performance.now() * 0.004);
        mp.torso.rotation.set(0.05, 0, 0);
        mp.rightArm.rotation.set(-0.15 + b * 0.05, 0, -0.1);
        mp.leftArm.rotation.set(0.1 + b * 0.05, 0, 0.1);
        mp.leftLeg.rotation.x = 0;
        mp.rightLeg.rotation.x = 0;
      }
      return;
    }

    const { torso, leftLeg, rightLeg, leftArm, rightArm, head } = this.parts;
    const isP2 = this.phase === 2;
    const tDur = this._getTelegraphDuration();

    if (this.state === 'APPROACH') {
      const sw = Math.sin(this.stepPhase) * 0.36;
      leftLeg.rotation.x = sw;
      rightLeg.rotation.x = -sw;
      torso.rotation.set(0.1, Math.sin(this.stepPhase) * 0.06, 0);
      torso.position.y = 2.5 + Math.abs(Math.cos(this.stepPhase)) * 0.12;
      rightArm.rotation.set(-0.3 + sw * 0.25, 0, -0.18);
      leftArm.rotation.set(-sw * 0.35, 0, 0.16);
      head.rotation.set(0, 0, 0);
    } else if (this.state === 'TELEGRAPH') {
      const p = Math.min(1, this.stateTimer / tDur);
      leftLeg.rotation.x = 0.2;
      rightLeg.rotation.x = -0.2;
      if (this.currentAttack === 'sweep' || this.currentAttack === 'half_arena') {
        torso.rotation.set(0.05, -1.05 * p, 0);
        rightArm.rotation.set(-1.35 * p, -0.45 * p, -0.95 * p);
        leftArm.rotation.set(-0.4 * p, 0.3, 0.2);
      } else if (this.currentAttack === 'charge' || this.currentAttack === 'phantoms') {
        torso.rotation.set(0.45 * p, 0, 0);
        torso.position.y = 2.5 - 0.38 * p;
        rightArm.rotation.set(0.95 * p, 0, -0.35);
        leftArm.rotation.set(0.65 * p, 0, 0.3);
      } else if (this.currentAttack === 'slam' || this.currentAttack === 'spikes' || this.currentAttack === 'meteors') {
        torso.rotation.set(-0.35 * p, 0, 0);
        rightArm.rotation.set(-2.55 * p, 0, -0.1);
        leftArm.rotation.set(-2.25 * p, 0, 0.18);
      }
    } else if (this.state === 'ATTACK') {
      const spec = BOSS.attacks[this.currentAttack];
      const p = Math.min(1, this.stateTimer / spec.duration);
      if (this.currentAttack === 'sweep' || this.currentAttack === 'half_arena') {
        const swing = THREE.MathUtils.lerp(-1.05, 1.35, Math.min(1, p * 1.45));
        torso.rotation.set(0.18, swing, 0);
        rightArm.rotation.set(-1.42, swing * 0.4, -1.1);
      } else if (this.currentAttack === 'charge' || this.currentAttack === 'phantoms') {
        torso.rotation.set(0.55, 0, 0);
        torso.position.y = 2.15;
        rightArm.rotation.set(-0.7, 0.2, -0.95);
        leftArm.rotation.set(0.6, 0, 0.35);
      } else if (this.currentAttack === 'slam') {
        const smash = Math.min(1, this.stateTimer / spec.impactTime);
        torso.rotation.set(THREE.MathUtils.lerp(-0.35, 0.62, smash), 0, 0);
        rightArm.rotation.set(THREE.MathUtils.lerp(-2.55, -0.25, smash), 0, -0.05);
        leftArm.rotation.set(THREE.MathUtils.lerp(-2.25, -0.15, smash), 0, 0.1);
      } else if (this.currentAttack === 'spikes' || this.currentAttack === 'meteors') {
        const smash = Math.min(1, p * 2.4);
        torso.rotation.set(THREE.MathUtils.lerp(-0.35, 0.52, smash), 0, 0);
        rightArm.rotation.set(THREE.MathUtils.lerp(-2.45, -0.45, smash), 0, -0.15);
        leftArm.rotation.set(THREE.MathUtils.lerp(-2.15, -0.35, smash), 0, 0.15);
      }
    } else if (this.state === 'STUNNED') {
      const wobble = Math.sin(this.stateTimer * 9.5);
      torso.position.y = 2.18 + Math.abs(wobble) * 0.05;
      torso.rotation.set(0.42, wobble * 0.14, wobble * 0.07);
      head.rotation.set(0.32, wobble * 0.25, wobble * 0.16);
      rightArm.rotation.set(0.48, 0, -0.42);
      leftArm.rotation.set(0.44, 0, 0.38);
      leftLeg.rotation.x = 0.22;
      rightLeg.rotation.x = -0.18;
    } else if (this.state === 'RECOVER') {
      torso.position.y = 2.4;
      torso.rotation.set(0.28, 0, 0);
      rightArm.rotation.set(0.25, 0, -0.2);
      leftArm.rotation.set(0.32, 0, 0.24);
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      head.rotation.set(0, 0, 0);
    } else {
      const b = Math.sin(performance.now() * 0.0024);
      torso.position.y = 2.5 + b * 0.06;
      torso.rotation.set(0.05, 0, 0);
      rightArm.rotation.set(-0.22 + b * 0.04, 0, -0.15);
      leftArm.rotation.set(0.1 + b * 0.04, 0, 0.16);
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      head.rotation.set(0, 0, 0);
    }
  }
}

// ===== Kẻ địch & Boss trong Hầm Ngục 3 Tầng (Quỷ Khuyển, Tam Đầu Khuyển, Võ Sư Quỷ Nguyệt) =====

class DungeonBaseEnemy {
  constructor(scene, cfg) {
    this.scene = scene;
    this.name = cfg.name;
    this.isBoss = Boolean(cfg.isBoss);
    this.maxHp = cfg.maxHp;
    this.hp = cfg.maxHp;
    this.hitRadius = cfg.hitRadius;
    this.chestHeight = cfg.chestHeight;
    this.rewardCoins = cfg.rewardCoins || 1;
    this.arenaRadius = cfg.arenaRadius || DUNGEON.floor2.arenaRadius;
    this.nonLethalOnZeroHp = Boolean(cfg.nonLethalOnZeroHp);

    this.x = cfg.x || 0;
    this.z = cfg.z || -8;
    this.yaw = cfg.yaw || 0;
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.dissolving = false;
    this.dissolveTimer = 0;
    this.attackHitApplied = false;
    this.currentAttack = null;
    this.phase = 1;
    this.waveActive = false;

    this.stunTimer = 0;
    this.slowTimer = 0;
    this.slowFactor = 0;
    this.burnTicksRemaining = 0;
    this.burnTickDamage = 0;
    this.burnInterval = 1.0;
    this.burnTimer = 0;
    this.flashTimer = 0;
    this.microShakeTimer = 0;
    this.microShakeAmp = 0;
    this.stepPhase = 0;

    this.useStandard = true;
    this.materialEntries = [];
    this.ownedDisposables = [];

    this.group = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.group.add(this.bodyGroup);
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.scene.add(this.group);

    this.telegraphRoot = new THREE.Group();
    this.telegraphRoot.visible = false;
    this.scene.add(this.telegraphRoot);

    this.hazardRoot = new THREE.Group();
    this.hazardRoot.visible = false;
    this.scene.add(this.hazardRoot);

    this.telegraphOrigin = { x: this.x, z: this.z };
    this.telegraphYaw = this.yaw;
  }

  _regMat(stdOpts, lambertOpts) {
    const entry = createMatPair(stdOpts, lambertOpts);
    this.materialEntries.push(entry);
    this.ownedDisposables.push(entry.std, entry.low);
    return entry;
  }

  _trackGeo(geo) {
    this.ownedDisposables.push(geo);
    return geo;
  }

  _addMesh(parent, geo, matEntry, castShadow = true, receiveShadow = true) {
    this._trackGeo(geo);
    const mesh = new THREE.Mesh(geo, this.useStandard ? matEntry.std : matEntry.low);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.userData.matEntry = matEntry;
    parent.add(mesh);
    return mesh;
  }

  setGraphicsQuality(preset) {
    this.useStandard = Boolean(preset.useStandardMaterial);
    this.group.traverse((obj) => {
      if (obj.isMesh && obj.userData.matEntry) {
        obj.material = this.useStandard ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.castShadow = Boolean(preset.shadowsEnabled);
      }
    });
  }

  isStunned() {
    return this.state === 'STUNNED';
  }

  enterStun(duration = 1.4) {
    if (this.state === 'DEAD' || this.state === 'KNEELING' || this.dissolving) return;
    this.state = 'STUNNED';
    this.stateTimer = 0;
    this.stunTimer = duration;
    this.telegraphRoot.visible = false;
    this.hazardRoot.visible = false;
  }

  applySlow(factor = 0.35, duration = 3.0) {
    if (this.state === 'DEAD' || this.state === 'KNEELING') return;
    this.slowFactor = Math.max(this.slowFactor, factor);
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyBurn(ticks = 3, tickDmg = 10, duration = 3.0) {
    if (this.state === 'DEAD' || this.state === 'KNEELING') return;
    this.burnTicksRemaining = Math.max(this.burnTicksRemaining, ticks);
    this.burnTickDamage = Math.max(this.burnTickDamage, tickDmg);
    this.burnInterval = duration / Math.max(1, ticks);
    this.burnTimer = this.burnInterval * 0.5;
  }

  applyKnockback(dx, dz, distance, pillars = null) {
    if (this.state === 'DEAD' || this.state === 'KNEELING') return;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return;
    const kDist = this.isBoss ? distance * 0.42 : distance * 0.85;
    this.x += (dx / len) * kDist;
    this.z += (dz / len) * kDist;
    if (pillars) {
      resolveCircleObstacles(this.x, this.z, this.hitRadius, pillars, _pillarOut);
      this.x = _pillarOut.x;
      this.z = _pillarOut.z;
    }
    const maxR = this.arenaRadius - 0.8;
    const r = Math.hypot(this.x, this.z);
    if (r > maxR && r > 1e-5) {
      this.x *= maxR / r;
      this.z *= maxR / r;
    }
    this.group.position.x = this.x;
    this.group.position.z = this.z;
  }

  triggerMicroShake(duration = 0.05, amp = 0.08) {
    this.microShakeTimer = Math.max(this.microShakeTimer, duration);
    this.microShakeAmp = Math.max(this.microShakeAmp, amp);
  }

  updateVisualShake(rawDt) {
    if (this.microShakeTimer > 0) {
      this.microShakeTimer = Math.max(0, this.microShakeTimer - rawDt);
      const s = this.microShakeAmp * (this.microShakeTimer > 0 ? 1 : 0);
      this.bodyGroup.position.x = (Math.random() * 2 - 1) * s;
      this.bodyGroup.position.z = (Math.random() * 2 - 1) * s;
    } else {
      this.bodyGroup.position.x = 0;
      this.bodyGroup.position.z = 0;
    }
  }

  _applyFlashVisual(isFlashing) {
    for (let i = 0; i < this.materialEntries.length; i++) {
      const e = this.materialEntries[i];
      if (isFlashing) {
        e.std.emissive.setHex(0xffffff);
        e.std.emissiveIntensity = 1.6;
        e.low.emissive.setHex(0xffffff);
        e.low.emissiveIntensity = 1.1;
      } else {
        e.std.emissive.copy(e.baseEmissive);
        e.std.emissiveIntensity = e.baseEmissiveIntensity;
        e.low.emissive.copy(e.baseEmissive);
        e.low.emissiveIntensity = e.baseEmissiveIntensity;
      }
    }
  }

  takeDamage(amount) {
    if (this.state === 'DEAD' || this.state === 'KNEELING' || this.dissolving) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.flashTimer = 0.1;
    this._applyFlashVisual(true);
    if (this.hp <= 0) {
      this.telegraphRoot.visible = false;
      this.hazardRoot.visible = false;
      if (this.nonLethalOnZeroHp) {
        this.state = 'KNEELING';
        this.stateTimer = 0;
        this.onEnterKneeling?.();
      } else {
        this.state = 'DEAD';
        this.stateTimer = 0;
      }
    }
    return true;
  }

  startDissolve(particles, sound) {
    this.dissolving = true;
    this.dissolveTimer = 0;
    this.telegraphRoot.visible = false;
    this.hazardRoot.visible = false;
    particles?.spawnDust(this.x, this.z, 18);
    particles?.spawnSparks(this.x, this.chestHeight, this.z, 16, DEMON_MOON.palette.crimson);
    sound?.playPortal?.(this.isBoss);
  }

  updateDissolve(rawDt) {
    if (!this.dissolving) return true;
    this.dissolveTimer += rawDt;
    const t = Math.min(1, this.dissolveTimer / ENCOUNTER_FX.dissolveDuration);
    const sc = Math.max(0.02, 1 - t * 0.92);
    this.group.scale.set(sc, sc, sc);
    this.group.position.y = t * 0.7;
    if (t >= 1) {
      this.group.visible = false;
      return true;
    }
    return false;
  }

  _tickCommon(simDt, rawDt, spawnDamageNumber) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - rawDt);
      if (this.flashTimer === 0) this._applyFlashVisual(false);
    }
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - simDt);
      if (this.slowTimer === 0) this.slowFactor = 0;
    }
    if (this.burnTicksRemaining > 0 && this.state !== 'DEAD' && this.state !== 'KNEELING') {
      this.burnTimer -= simDt;
      if (this.burnTimer <= 0) {
        this.burnTimer = this.burnInterval;
        this.burnTicksRemaining--;
        this.takeDamage(this.burnTickDamage);
        spawnDamageNumber?.(this.x, this.chestHeight + 0.5, this.z, this.burnTickDamage, 'burn');
      }
    }
  }

  getCurrentAttackSpec() {
    return { damage: 22, shake: 0.28 };
  }

  isPlayerInDangerWindow() {
    return this.state === 'ATTACK' || (this.state === 'TELEGRAPH' && this.stateTimer >= 0.28);
  }

  checkActiveAttackHit() {
    return null;
  }

  checkHazardDanger() {
    return null;
  }

  consumeHazardHit() {}

  dispose() {
    this.scene.remove(this.group);
    this.scene.remove(this.telegraphRoot);
    this.scene.remove(this.hazardRoot);
    for (let i = 0; i < this.ownedDisposables.length; i++) {
      this.ownedDisposables[i]?.dispose?.();
    }
    this.ownedDisposables.length = 0;
  }
}

export class DungeonHoundEnemy extends DungeonBaseEnemy {
  constructor(scene, x, z, yaw = 0) {
    const spec = DUNGEON.floor2.hound;
    super(scene, {
      name: spec.name,
      isBoss: false,
      maxHp: spec.maxHp,
      hitRadius: spec.hitRadius,
      chestHeight: spec.chestHeight,
      rewardCoins: spec.rewardCoins,
      arenaRadius: DUNGEON.floor2.arenaRadius,
      x,
      z,
      yaw,
    });
    this.spec = spec;
    this.lungeStart = { x, z };
    this.lungeEnd = { x, z };
    this.legs = [];
    this._buildBody();
    this._buildTelegraph();
  }

  _buildBody() {
    const furMat = this._regMat(
      { color: 0x160c14, roughness: 0.72, metalness: 0.18 },
      { color: 0x1e111b },
    );
    const crimsonMat = this._regMat(
      { color: 0x9f1224, emissive: 0xd91426, emissiveIntensity: 0.9, roughness: 0.45 },
      { color: 0xb91c1c, emissive: 0x7f1d1d, emissiveIntensity: 0.5 },
    );
    const eyeMat = this._regMat(
      { color: 0xff4455, emissive: 0xff1e38, emissiveIntensity: 2.3, toneMapped: false },
      { color: 0xff3344, emissive: 0xff1e38, emissiveIntensity: 1.5 },
    );

    const torso = this._addMesh(this.bodyGroup, new THREE.CylinderGeometry(0.38, 0.34, 1.35, 8), furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.78, 0);

    const chest = this._addMesh(this.bodyGroup, new THREE.DodecahedronGeometry(0.45, 0), furMat);
    chest.position.set(0, 0.84, 0.42);

    const head = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.3, 0.65, 6), furMat);
    head.rotation.x = Math.PI / 2 + 0.12;
    head.position.set(0, 0.96, 0.92);

    for (const s of [-1, 1]) {
      const ear = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.08, 0.28, 4), crimsonMat);
      ear.position.set(s * 0.18, 1.2, 0.72);
      ear.rotation.z = -s * 0.25;

      const eye = this._addMesh(this.bodyGroup, new THREE.SphereGeometry(0.055, 6, 5), eyeMat, false, false);
      eye.position.set(s * 0.13, 1.02, 1.02);
    }

    for (let i = 0; i < 3; i++) {
      const sp = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.08, 0.32, 4), crimsonMat);
      sp.position.set(0, 1.18 - i * 0.04, 0.28 - i * 0.38);
      sp.rotation.x = -0.35;
    }

    const tail = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.09, 0.65, 5), crimsonMat);
    tail.position.set(0, 0.9, -0.78);
    tail.rotation.x = -0.95;
    this.tail = tail;

    const legGeo = new THREE.CylinderGeometry(0.09, 0.065, 0.68, 6);
    const legCoords = [
      [-0.25, 0.36, 0.42],
      [0.25, 0.36, 0.42],
      [-0.24, 0.36, -0.42],
      [0.24, 0.36, -0.42],
    ];
    for (const [lx, ly, lz] of legCoords) {
      const leg = this._addMesh(this.bodyGroup, legGeo, furMat);
      leg.position.set(lx, ly, lz);
      this.legs.push(leg);
    }
  }

  _buildTelegraph() {
    const tex = createTelegraphTexture('lane');
    this.ownedDisposables.push(tex);
    const laneGeo = this._trackGeo(new THREE.PlaneGeometry(1.75, 5.2));
    laneGeo.rotateX(-Math.PI / 2);
    laneGeo.translate(0, 0.05, 2.6);
    const laneMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xff3b3b,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ownedDisposables.push(laneMat);
    const laneMesh = new THREE.Mesh(laneGeo, laneMat);
    this.telegraphRoot.add(laneMesh);
    this.laneMat = laneMat;
  }

  getCurrentAttackSpec() {
    return { damage: this.spec.damage, shake: 0.28 };
  }

  checkActiveAttackHit(px, pz, pad) {
    if (this.state !== 'ATTACK' || this.stateTimer < 0.04 || this.stateTimer > 0.24) return null;
    const hit = pointInOrientedBox(px, pz, this.x - Math.sin(this.telegraphYaw) * 0.5, this.z - Math.cos(this.telegraphYaw) * 0.5, this.telegraphYaw, 2.1, 1.75, pad);
    return hit ? { damage: this.spec.damage } : null;
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, pillars, spawnDamageNumber) {
    this._tickCommon(simDt, rawDt, spawnDamageNumber);
    if (this.state === 'DEAD' || this.dissolving) return;

    this.stateTimer += simDt;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angToPlayer = Math.atan2(dx, dz);
    const spdMul = 1 - this.slowFactor * 0.55;

    if (this.state === 'STUNNED') {
      this.stunTimer -= simDt;
      if (this.stunTimer <= 0) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    } else if (this.state === 'IDLE' || this.state === 'APPROACH') {
      this.yaw = dampAngle(this.yaw, angToPlayer, 7.5, simDt);
      if (dist <= this.spec.engageRange) {
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.telegraphYaw = angToPlayer;
        this.telegraphOrigin.x = this.x;
        this.telegraphOrigin.z = this.z;
        this.telegraphRoot.position.set(this.x, 0, this.z);
        this.telegraphRoot.rotation.y = this.telegraphYaw;
        this.telegraphRoot.visible = true;
      } else {
        this.state = 'APPROACH';
        const spd = this.spec.moveSpeed * spdMul;
        this.x += Math.sin(this.yaw) * spd * simDt;
        this.z += Math.cos(this.yaw) * spd * simDt;
        this.stepPhase += spd * simDt * 2.2;
      }
    } else if (this.state === 'TELEGRAPH') {
      const p = Math.min(1, this.stateTimer / this.spec.telegraphDuration);
      this.laneMat.opacity = 0.45 + p * 0.45;
      if (this.stateTimer >= this.spec.telegraphDuration) {
        this.telegraphRoot.visible = false;
        this.state = 'ATTACK';
        this.stateTimer = 0;
        this.yaw = this.telegraphYaw;
        this.lungeStart.x = this.x;
        this.lungeStart.z = this.z;
        this.lungeEnd.x = this.x + Math.sin(this.telegraphYaw) * this.spec.lungeRange;
        this.lungeEnd.z = this.z + Math.cos(this.telegraphYaw) * this.spec.lungeRange;
        sound?.playBossCharge?.();
      }
    } else if (this.state === 'ATTACK') {
      const p = Math.min(1, this.stateTimer / this.spec.lungeDuration);
      const eased = 1 - Math.pow(1 - p, 2);
      this.x = THREE.MathUtils.lerp(this.lungeStart.x, this.lungeEnd.x, eased);
      this.z = THREE.MathUtils.lerp(this.lungeStart.z, this.lungeEnd.z, eased);
      if (this.stateTimer >= this.spec.lungeDuration) {
        this.state = 'RECOVER';
        this.stateTimer = 0;
      }
    } else if (this.state === 'RECOVER') {
      if (this.stateTimer >= this.spec.recoverDuration) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    }

    const r = Math.hypot(this.x, this.z);
    if (r > this.arenaRadius - 0.8) {
      const s = (this.arenaRadius - 0.8) / r;
      this.x *= s;
      this.z *= s;
    }

    // Hoạt ảnh chân chạy / vồ
    const swing = this.state === 'APPROACH' ? Math.sin(this.stepPhase) * 0.65 : this.state === 'ATTACK' ? 0.55 : 0;
    this.legs[0].rotation.x = swing;
    this.legs[1].rotation.x = -swing;
    this.legs[2].rotation.x = -swing * 0.85;
    this.legs[3].rotation.x = swing * 0.85;
    this.tail.rotation.z = Math.sin(performance.now() * 0.01) * 0.25;
    this.bodyGroup.position.y = this.state === 'TELEGRAPH' ? -0.14 : 0;

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }
}

export class ThreeHeadedHoundBoss extends DungeonBaseEnemy {
  constructor(scene, x = 0, z = -10.5) {
    const spec = DUNGEON.floor2.boss;
    super(scene, {
      name: spec.name,
      isBoss: true,
      maxHp: spec.maxHp,
      hitRadius: spec.hitRadius,
      chestHeight: spec.chestHeight,
      rewardCoins: spec.rewardCoins,
      arenaRadius: DUNGEON.floor2.arenaRadius,
      x,
      z,
      yaw: 0,
    });
    this.spec = spec;
    this.attackIndexCycle = 0;
    this.chargeStart = { x, z };
    this.chargeEnd = { x, z };
    this.fanWaves = [];
    this.roarHitApplied = false;
    this.roarRadius = 0;
    this.roarActive = false;
    this.legs = [];
    this.heads = [];
    this._buildBody();
    this._buildTelegraphsAndHazards();
  }

  _buildBody() {
    const bodyMat = this._regMat(
      { color: 0x160b14, roughness: 0.62, metalness: 0.28 },
      { color: 0x22121f },
    );
    const maneMat = this._regMat(
      { color: 0x7f1122, emissive: 0xb91c1c, emissiveIntensity: 0.72, roughness: 0.5 },
      { color: 0x991b1b, emissive: 0x7f1d1d, emissiveIntensity: 0.45 },
    );
    const eyeMat = this._regMat(
      { color: 0xff3b52, emissive: 0xff112e, emissiveIntensity: 2.4, toneMapped: false },
      { color: 0xff3b52, emissive: 0xff112e, emissiveIntensity: 1.5 },
    );
    const fangMat = this._regMat(
      { color: 0xe8f0ff, emissive: 0x94a3b8, emissiveIntensity: 0.4 },
      { color: 0xe2e8f0 },
    );

    const torso = this._addMesh(this.bodyGroup, new THREE.CylinderGeometry(0.82, 0.74, 2.55, 10), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 1.38, 0);

    const chest = this._addMesh(this.bodyGroup, new THREE.DodecahedronGeometry(0.98, 0), bodyMat);
    chest.position.set(0, 1.48, 0.78);

    // Bờm gai đỏ thẫm trên lưng
    for (let i = 0; i < 5; i++) {
      const sp = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.18, 0.68, 5), maneMat);
      sp.position.set(0, 2.22 - i * 0.08, 0.68 - i * 0.46);
      sp.rotation.x = -0.35;
    }

    // 3 Đầu Quỷ Khuyển riêng biệt (trái, giữa, phải) với 3 cặp mắt đỏ rực
    const headConfigs = [
      { ox: 0, oy: 1.88, oz: 1.65, yaw: 0, scale: 1.08 },
      { ox: -0.78, oy: 1.72, oz: 1.48, yaw: -0.38, scale: 0.94 },
      { ox: 0.78, oy: 1.72, oz: 1.48, yaw: 0.38, scale: 0.94 },
    ];
    for (const hc of headConfigs) {
      const hGrp = new THREE.Group();
      hGrp.position.set(hc.ox, hc.oy, hc.oz);
      hGrp.rotation.y = hc.yaw;
      hGrp.scale.setScalar(hc.scale);

      const skull = this._addMesh(hGrp, new THREE.DodecahedronGeometry(0.42, 0), bodyMat);
      const snout = this._addMesh(hGrp, new THREE.ConeGeometry(0.26, 0.62, 6), bodyMat);
      snout.rotation.x = Math.PI / 2 + 0.08;
      snout.position.set(0, -0.05, 0.36);

      for (const s of [-1, 1]) {
        const horn = this._addMesh(hGrp, new THREE.ConeGeometry(0.085, 0.44, 5), maneMat);
        horn.position.set(s * 0.22, 0.34, -0.06);
        horn.rotation.set(-0.4, 0, -s * 0.28);

        const eye = this._addMesh(hGrp, new THREE.SphereGeometry(0.072, 6, 5), eyeMat, false, false);
        eye.position.set(s * 0.16, 0.12, 0.36);

        const fang = this._addMesh(hGrp, new THREE.ConeGeometry(0.04, 0.18, 4), fangMat);
        fang.position.set(s * 0.12, -0.2, 0.5);
        fang.rotation.x = Math.PI;
      }
      this.bodyGroup.add(hGrp);
      this.heads.push(hGrp);
    }

    const tail = this._addMesh(this.bodyGroup, new THREE.ConeGeometry(0.18, 1.35, 6), maneMat);
    tail.position.set(0, 1.55, -1.55);
    tail.rotation.x = -0.92;
    this.tail = tail;

    const legGeo = new THREE.CylinderGeometry(0.18, 0.13, 1.15, 7);
    const legPos = [
      [-0.56, 0.6, 0.78],
      [0.56, 0.6, 0.78],
      [-0.52, 0.6, -0.78],
      [0.52, 0.6, -0.78],
    ];
    for (const [lx, ly, lz] of legPos) {
      const l = this._addMesh(this.bodyGroup, legGeo, bodyMat);
      l.position.set(lx, ly, lz);
      this.legs.push(l);
    }
  }

  _buildTelegraphsAndHazards() {
    const laneTex = createTelegraphTexture('lane');
    const radialTex = createTelegraphTexture('radial');
    this.ownedDisposables.push(laneTex, radialTex);

    // 3 đường telegraph dùng cho chiêu 1 (1 làn lao) và chiêu 2 (3 làn quạt đỏ)
    this.laneMeshes = [];
    const laneGeo = this._trackGeo(new THREE.PlaneGeometry(2.3, 14.5));
    laneGeo.rotateX(-Math.PI / 2);
    laneGeo.translate(0, 0.06, 7.25);
    for (let i = 0; i < 3; i++) {
      const m = new THREE.MeshBasicMaterial({
        map: laneTex,
        color: 0xff3b3b,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.ownedDisposables.push(m);
      const mesh = new THREE.Mesh(laneGeo, m);
      this.telegraphRoot.add(mesh);
      this.laneMeshes.push({ mesh, mat: m });
    }

    // Vòng đỏ dưới chân cho chiêu 3 (Gầm sóng chấn động)
    const radGeo = this._trackGeo(new THREE.CircleGeometry(7.6, 36));
    radGeo.rotateX(-Math.PI / 2);
    radGeo.translate(0, 0.06, 0);
    const radMat = new THREE.MeshBasicMaterial({
      map: radialTex,
      color: 0xff3333,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ownedDisposables.push(radMat);
    this.radialTelegraph = new THREE.Mesh(radGeo, radMat);
    this.radialTelegraphMat = radMat;
    this.telegraphRoot.add(this.radialTelegraph);

    // 3 luồng sóng nanh đỏ bắn ra ở chiêu 2
    const fangWaveGeo = this._trackGeo(new THREE.ConeGeometry(0.55, 2.2, 6));
    fangWaveGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 3; i++) {
      const wm = new THREE.MeshBasicMaterial({
        color: DEMON_MOON.palette.crimson,
        transparent: true,
        opacity: 0.92,
      });
      this.ownedDisposables.push(wm);
      const mesh = new THREE.Mesh(fangWaveGeo, wm);
      mesh.visible = false;
      this.hazardRoot.add(mesh);
      this.fanWaves.push({ mesh, mat: wm, active: false, x: 0, z: 0, dx: 0, dz: 0, traveled: 0, hitApplied: false });
    }

    // Vòng sóng gầm đỏ-bạc cho chiêu 3
    const ringGeo = this._trackGeo(new THREE.RingGeometry(0.84, 1.0, 36));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: DEMON_MOON.palette.crimson,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ownedDisposables.push(ringMat);
    this.roarRingMesh = new THREE.Mesh(ringGeo, ringMat);
    this.roarRingMesh.position.y = 0.14;
    this.roarRingMesh.visible = false;
    this.hazardRoot.add(this.roarRingMesh);
  }

  _showAttackTelegraph(atk, yaw) {
    this.telegraphRoot.position.set(this.x, 0, this.z);
    this.telegraphRoot.rotation.y = yaw;
    this.telegraphRoot.visible = true;
    for (let i = 0; i < 3; i++) this.laneMeshes[i].mesh.visible = false;
    this.radialTelegraph.visible = false;

    if (atk === 'bite_rush') {
      this.laneMeshes[0].mesh.visible = true;
      this.laneMeshes[0].mesh.rotation.y = 0;
    } else if (atk === 'fan_fangs') {
      const angles = [-0.38, 0, 0.38];
      for (let i = 0; i < 3; i++) {
        this.laneMeshes[i].mesh.visible = true;
        this.laneMeshes[i].mesh.rotation.y = angles[i];
      }
    } else {
      this.radialTelegraph.visible = true;
    }
  }

  getCurrentAttackSpec() {
    return { damage: this.spec.damage, shake: 0.42 };
  }

  checkActiveAttackHit(px, pz, pad) {
    if (this.state !== 'ATTACK' || this.currentAttack !== 'bite_rush') return null;
    if (this.stateTimer < 0.06 || this.stateTimer > 0.42) return null;
    const hit = pointInOrientedBox(px, pz, this.x - Math.sin(this.telegraphYaw) * 0.8, this.z - Math.cos(this.telegraphYaw) * 0.8, this.telegraphYaw, 3.0, 2.3, pad);
    return hit ? { damage: this.spec.damage } : null;
  }

  checkHazardDanger(px, pz, pad) {
    if (!this.hazardRoot.visible) return null;
    for (let i = 0; i < this.fanWaves.length; i++) {
      const fw = this.fanWaves[i];
      if (!fw.active || fw.hitApplied) continue;
      if (Math.hypot(px - fw.x, pz - fw.z) <= 1.15 + pad) {
        return { tag: `fw_${i}`, damage: Math.round(this.spec.damage * 0.85), shake: 0.36 };
      }
    }
    if (this.roarActive && !this.roarHitApplied) {
      if (Math.hypot(px - this.x, pz - this.z) <= this.roarRadius + pad * 0.5 && this.roarRadius < 7.8) {
        if (pointOnExpandingRing(px, pz, this.x, this.z, this.roarRadius, 1.8, pad)) {
          return { tag: 'roar', damage: Math.round(this.spec.damage * 1.1), shake: 0.52 };
        }
      }
    }
    return null;
  }

  consumeHazardHit(tag) {
    if (tag === 'roar') this.roarHitApplied = true;
    else if (tag && tag.startsWith('fw_')) {
      const idx = Number(tag.slice(3));
      if (this.fanWaves[idx]) this.fanWaves[idx].hitApplied = true;
    }
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, pillars, spawnDamageNumber) {
    this._tickCommon(simDt, rawDt, spawnDamageNumber);
    if (this.state === 'DEAD' || this.dissolving) return;

    this.stateTimer += simDt;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angToPlayer = Math.atan2(dx, dz);
    const spdMul = 1 - this.slowFactor * 0.5;

    // Cập nhật 3 luồng sóng quạt & vòng gầm đang bay
    let anyHazard = false;
    for (let i = 0; i < this.fanWaves.length; i++) {
      const fw = this.fanWaves[i];
      if (!fw.active) continue;
      anyHazard = true;
      const step = 22 * simDt;
      fw.x += fw.dx * step;
      fw.z += fw.dz * step;
      fw.traveled += step;
      fw.mesh.position.set(fw.x, 1.05, fw.z);
      if (fw.traveled >= 15 || Math.hypot(fw.x, fw.z) >= this.arenaRadius) {
        fw.active = false;
        fw.mesh.visible = false;
      }
    }
    if (this.roarActive) {
      anyHazard = true;
      this.roarRadius += 17.5 * simDt;
      this.roarRingMesh.position.set(this.x, 0.14, this.z);
      this.roarRingMesh.scale.set(this.roarRadius, 1, this.roarRadius);
      this.roarRingMesh.material.opacity = Math.max(0, 1 - this.roarRadius / 8.5);
      if (this.roarRadius >= 8.5) {
        this.roarActive = false;
        this.roarRingMesh.visible = false;
      }
    }
    this.hazardRoot.visible = anyHazard;

    if (this.state === 'STUNNED') {
      this.stunTimer -= simDt;
      if (this.stunTimer <= 0) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    } else if (this.state === 'IDLE' || this.state === 'APPROACH') {
      this.yaw = dampAngle(this.yaw, angToPlayer, 5.5, simDt);
      if (dist <= 11.2 && this.stateTimer >= 0.35) {
        const order = ['bite_rush', 'fan_fangs', 'roar_quake'];
        this.currentAttack = order[this.attackIndexCycle % order.length];
        this.attackIndexCycle++;
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.telegraphYaw = angToPlayer;
        this._showAttackTelegraph(this.currentAttack, this.telegraphYaw);
        sound?.playBossTelegraph?.(this.currentAttack === 'roar_quake' ? 'slam' : 'charge');
      } else {
        this.state = 'APPROACH';
        const spd = this.spec.moveSpeed * spdMul;
        this.x += Math.sin(this.yaw) * spd * simDt;
        this.z += Math.cos(this.yaw) * spd * simDt;
        this.stepPhase += spd * simDt * 1.65;
      }
    } else if (this.state === 'TELEGRAPH') {
      const tDur = this.currentAttack === 'roar_quake' ? 0.78 : 0.7;
      const p = Math.min(1, this.stateTimer / tDur);
      for (let i = 0; i < 3; i++) this.laneMeshes[i].mat.opacity = 0.45 + p * 0.48;
      this.radialTelegraphMat.opacity = 0.45 + p * 0.48;
      if (this.stateTimer >= tDur) {
        this.telegraphRoot.visible = false;
        this.state = 'ATTACK';
        this.stateTimer = 0;
        this.yaw = this.telegraphYaw;
        if (this.currentAttack === 'bite_rush') {
          this.chargeStart.x = this.x;
          this.chargeStart.z = this.z;
          const tx = this.x + Math.sin(this.telegraphYaw) * 13.0;
          const tz = this.z + Math.cos(this.telegraphYaw) * 13.0;
          const tr = Math.hypot(tx, tz);
          const maxR = this.arenaRadius - 1.2;
          this.chargeEnd.x = tr > maxR ? tx * (maxR / tr) : tx;
          this.chargeEnd.z = tr > maxR ? tz * (maxR / tr) : tz;
          sound?.playBossCharge?.();
        } else if (this.currentAttack === 'fan_fangs') {
          const angles = [-0.38, 0, 0.38];
          this.hazardRoot.visible = true;
          for (let i = 0; i < 3; i++) {
            const a = this.telegraphYaw + angles[i];
            const fw = this.fanWaves[i];
            fw.active = true;
            fw.hitApplied = false;
            fw.traveled = 0;
            fw.x = this.x + Math.sin(a) * 1.4;
            fw.z = this.z + Math.cos(a) * 1.4;
            fw.dx = Math.sin(a);
            fw.dz = Math.cos(a);
            fw.mesh.rotation.set(0, a, 0);
            fw.mesh.position.set(fw.x, 1.05, fw.z);
            fw.mesh.visible = true;
          }
          sound?.playBossSweep?.();
          onImpactShake?.(0.36);
        } else {
          this.hazardRoot.visible = true;
          this.roarActive = true;
          this.roarHitApplied = false;
          this.roarRadius = 1.1;
          this.roarRingMesh.visible = true;
          sound?.playBossSpawnRoar?.(9);
          particles?.spawnDust(this.x, this.z, 16);
          onImpactShake?.(0.62);
        }
      }
    } else if (this.state === 'ATTACK') {
      const aDur = this.currentAttack === 'bite_rush' ? 0.45 : 0.48;
      if (this.currentAttack === 'bite_rush') {
        const p = Math.min(1, this.stateTimer / aDur);
        const eased = 1 - Math.pow(1 - p, 2);
        this.x = THREE.MathUtils.lerp(this.chargeStart.x, this.chargeEnd.x, eased);
        this.z = THREE.MathUtils.lerp(this.chargeStart.z, this.chargeEnd.z, eased);
        particles?.spawnDust(this.x, this.z, 1);
      }
      if (this.stateTimer >= aDur) {
        this.state = 'RECOVER';
        this.stateTimer = 0;
      }
    } else if (this.state === 'RECOVER') {
      if (this.stateTimer >= 0.72) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    }

    const r = Math.hypot(this.x, this.z);
    if (r > this.arenaRadius - 1.1) {
      const s = (this.arenaRadius - 1.1) / r;
      this.x *= s;
      this.z *= s;
    }

    const sw = this.state === 'APPROACH' ? Math.sin(this.stepPhase) * 0.48 : 0;
    this.legs[0].rotation.x = sw;
    this.legs[1].rotation.x = -sw;
    this.legs[2].rotation.x = -sw;
    this.legs[3].rotation.x = sw;
    this.tail.rotation.z = Math.sin(performance.now() * 0.008) * 0.3;
    const headBob = Math.sin(performance.now() * 0.006);
    for (let i = 0; i < this.heads.length; i++) {
      this.heads[i].rotation.x = this.state === 'TELEGRAPH' ? -0.28 : headBob * 0.08;
    }

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }
}

export class DemonMoonMasterBoss extends DungeonBaseEnemy {
  constructor(scene, x = 0, z = -10.5) {
    const spec = DUNGEON.floor3.boss;
    super(scene, {
      name: spec.name,
      isBoss: true,
      maxHp: spec.maxHp,
      hitRadius: spec.hitRadius,
      chestHeight: spec.chestHeight,
      rewardCoins: spec.rewardCoins,
      arenaRadius: DUNGEON.floor3.arenaRadius,
      nonLethalOnZeroHp: true,
      x,
      z,
      yaw: 0,
    });
    this.spec = spec;
    this.attackIndexCycle = 0;
    this.parts = {};
    this.zRushStart = { x, z };
    this.zRushEnd = { x, z };
    this.zExploded = false;
    this.xFlashTarget = { x: 0, z: 0 };
    this.xHitIdx = 0;
    this.xHitTimes = [0.02, 0.17, 0.32, 0.47];
    this.xHitApplied = [false, false, false, false];
    this.xBlastRadius = 0;
    this._buildBody();
    this._buildTelegraphsAndHazards();
  }

  _buildBody() {
    const skinMat = this._regMat({ color: 0xdcb8a2, roughness: 0.72 }, { color: 0xe6c3ad });
    const obsidianCloth = this._regMat({ color: 0x160c14, roughness: 0.78, metalness: 0.12 }, { color: 0x1e111b });
    const crimsonHaori = this._regMat(
      { color: 0x8f1122, emissive: 0x45060e, emissiveIntensity: 0.38, roughness: 0.65 },
      { color: 0xa3162a },
    );
    const kasaMat = this._regMat({ color: 0x261a16, roughness: 0.8 }, { color: 0x36241d });
    const silverCrescent = this._regMat(
      { color: 0xe8f0ff, emissive: 0xd91426, emissiveIntensity: 1.5, toneMapped: false },
      { color: 0xe8f0ff, emissive: 0xd91426, emissiveIntensity: 0.9 },
    );
    const eyeMat = this._regMat(
      { color: 0xff3b52, emissive: 0xff112e, emissiveIntensity: 2.3, toneMapped: false },
      { color: 0xff3b52, emissive: 0xff112e, emissiveIntensity: 1.4 },
    );

    // Chân & quần Hakama rộng đặc trưng võ sư Nhật
    const legGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.92, 7);
    const lLeg = new THREE.Group();
    lLeg.position.set(-0.22, 0.92, 0);
    const lMesh = this._addMesh(lLeg, legGeo, obsidianCloth);
    lMesh.position.y = -0.46;
    this.bodyGroup.add(lLeg);
    this.parts.leftLeg = lLeg;

    const rLeg = new THREE.Group();
    rLeg.position.set(0.22, 0.92, 0);
    const rMesh = this._addMesh(rLeg, legGeo.clone(), obsidianCloth);
    rMesh.position.y = -0.46;
    this.bodyGroup.add(rLeg);
    this.parts.rightLeg = rLeg;

    // Thân trên áo Haori đỏ thẫm + đai lưng đen
    const torso = new THREE.Group();
    torso.position.y = 0.96;
    this.bodyGroup.add(torso);
    this.parts.torso = torso;

    const chest = this._addMesh(torso, new THREE.CylinderGeometry(0.36, 0.28, 0.78, 8), crimsonHaori);
    chest.position.y = 0.39;
    const belt = this._addMesh(torso, new THREE.CylinderGeometry(0.3, 0.31, 0.14, 8), obsidianCloth);
    belt.position.y = 0.08;
    const crestDisc = this._addMesh(torso, new THREE.TorusGeometry(0.15, 0.024, 6, 16), silverCrescent);
    crestDisc.position.set(0, 0.44, -0.32);

    // Đầu + nón lá Kasa rộng & huy hiệu Trăng Khuyết
    const headGrp = new THREE.Group();
    headGrp.position.y = 0.95;
    torso.add(headGrp);
    this.parts.head = headGrp;

    this._addMesh(headGrp, new THREE.SphereGeometry(0.2, 10, 8), skinMat);
    for (const s of [-1, 1]) {
      const eye = this._addMesh(headGrp, new THREE.SphereGeometry(0.032, 6, 5), eyeMat, false, false);
      eye.position.set(s * 0.075, 0.03, 0.17);
    }
    const kasa = this._addMesh(headGrp, new THREE.ConeGeometry(0.66, 0.26, 14), kasaMat);
    kasa.position.y = 0.17;
    const kasaCrescent = this._addMesh(headGrp, new THREE.TorusGeometry(0.14, 0.022, 6, 16, Math.PI * 1.25), silverCrescent);
    kasaCrescent.position.set(0, 0.26, 0.28);
    kasaCrescent.rotation.z = Math.PI * 0.85;

    // Hai cánh tay võ sư quấn băng đen-đỏ-bạc Quỷ Nguyệt
    const buildMasterArm = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.44, 0.68, 0);
      const sleeve = this._addMesh(arm, new THREE.CylinderGeometry(0.12, 0.15, 0.34, 7), crimsonHaori);
      sleeve.position.y = -0.17;
      const forearm = this._addMesh(arm, new THREE.CylinderGeometry(0.1, 0.085, 0.3, 8), obsidianCloth);
      forearm.position.y = -0.44;
      const band = this._addMesh(arm, new THREE.TorusGeometry(0.11, 0.02, 6, 14), silverCrescent, false, false);
      band.rotation.x = Math.PI / 2;
      band.position.y = -0.46;
      const fist = this._addMesh(arm, new THREE.IcosahedronGeometry(0.095, 0), skinMat);
      fist.position.y = -0.62;
      torso.add(arm);
      return arm;
    };
    this.parts.leftArm = buildMasterArm(-1);
    this.parts.rightArm = buildMasterArm(1);
  }

  _buildTelegraphsAndHazards() {
    const laneTex = createTelegraphTexture('lane');
    const radialTex = createTelegraphTexture('radial');
    this.ownedDisposables.push(laneTex, radialTex);

    // 1. Làn đỏ cảnh báo chiêu Z (Nguyệt Húc) & vòng quạt cho đòn thường
    const zLaneGeo = this._trackGeo(new THREE.PlaneGeometry(2.6, 14.5));
    zLaneGeo.rotateX(-Math.PI / 2);
    zLaneGeo.translate(0, 0.06, 7.25);
    this.zLaneMat = new THREE.MeshBasicMaterial({
      map: laneTex,
      color: 0xff2a44,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ownedDisposables.push(this.zLaneMat);
    this.zLaneMesh = new THREE.Mesh(zLaneGeo, this.zLaneMat);
    this.telegraphRoot.add(this.zLaneMesh);

    const meleeSectorGeo = this._trackGeo(new THREE.CircleGeometry(4.2, 24, Math.PI / 2 - 1.1, 2.2));
    meleeSectorGeo.rotateX(-Math.PI / 2);
    meleeSectorGeo.rotateY(Math.PI);
    meleeSectorGeo.translate(0, 0.06, 0);
    this.meleeSectorMat = new THREE.MeshBasicMaterial({
      map: radialTex,
      color: 0xff3333,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ownedDisposables.push(this.meleeSectorMat);
    this.meleeSectorMesh = new THREE.Mesh(meleeSectorGeo, this.meleeSectorMat);
    this.telegraphRoot.add(this.meleeSectorMesh);

    // 2. Cảnh báo 4 vệt đỏ chớp nhoáng quanh người chơi cho chiêu X (Tứ Phương Nguyệt Ảnh)
    this.xWarningGroup = new THREE.Group();
    this.xWarningMat = new THREE.MeshBasicMaterial({
      map: radialTex,
      color: 0xff1e38,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.ownedDisposables.push(this.xWarningMat);
    const xRingGeo = this._trackGeo(new THREE.CircleGeometry(3.4, 28));
    xRingGeo.rotateX(-Math.PI / 2);
    xRingGeo.translate(0, 0.06, 0);
    const xWarnRing = new THREE.Mesh(xRingGeo, this.xWarningMat);
    this.xWarningGroup.add(xWarnRing);

    const xStreakGeo = this._trackGeo(new THREE.PlaneGeometry(0.55, 6.8));
    xStreakGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 2; i++) {
      const st = new THREE.Mesh(xStreakGeo, this.xWarningMat);
      st.position.y = 0.07;
      st.rotation.y = (i * Math.PI) / 2;
      this.xWarningGroup.add(st);
    }
    this.telegraphRoot.add(this.xWarningGroup);

    // 3. Vòng sóng nổ Z / X hiển thị trong hazardRoot
    const blastGeo = this._trackGeo(new THREE.RingGeometry(0.8, 1.0, 32));
    blastGeo.rotateX(-Math.PI / 2);
    this.blastMat = new THREE.MeshBasicMaterial({
      color: DEMON_MOON.palette.crimson,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ownedDisposables.push(this.blastMat);
    this.blastRing = new THREE.Mesh(blastGeo, this.blastMat);
    this.blastRing.position.y = 0.14;
    this.blastRing.visible = false;
    this.hazardRoot.add(this.blastRing);
  }

  onEnterKneeling() {
    this.telegraphRoot.visible = false;
    this.hazardRoot.visible = false;
    this.waveActive = false;
    this.blastRing.visible = false;
  }

  getCurrentAttackSpec() {
    return { damage: this.spec.damage, shake: 0.36 };
  }

  checkActiveAttackHit(px, pz, pad) {
    if (this.state !== 'ATTACK') return null;
    if (this.currentAttack === 'combo_burst' && this.stateTimer >= 0.08 && this.stateTimer <= 0.36) {
      if (pointInSector(px, pz, this.x, this.z, this.telegraphYaw, 1.15, 4.2, pad)) {
        return { damage: Math.round(this.spec.damage * 0.9) };
      }
    } else if (this.currentAttack === 'moon_rush_z' && this.stateTimer >= 0.05 && this.stateTimer <= 0.38) {
      if (pointInOrientedBox(px, pz, this.x - Math.sin(this.telegraphYaw) * 0.8, this.z - Math.cos(this.telegraphYaw) * 0.8, this.telegraphYaw, 2.8, 2.6, pad)) {
        return { damage: Math.round(this.spec.damage * 1.15) };
      }
    }
    return null;
  }

  checkHazardDanger(px, pz, pad) {
    if (this.state !== 'ATTACK' || !this.hazardRoot.visible) return null;
    if (this.currentAttack === 'four_dir_x') {
      for (let i = 0; i < 4; i++) {
        if (this.xHitIdx > i && !this.xHitApplied[i]) {
          if (Math.hypot(px - this.xFlashTarget.x, pz - this.xFlashTarget.z) <= 3.35 + pad) {
            return { tag: `mx_${i}`, damage: Math.round(this.spec.damage * (i === 3 ? 0.65 : 0.42)), shake: i === 3 ? 0.56 : 0.25 };
          }
        }
      }
    } else if (this.currentAttack === 'moon_rush_z' && this.zExploded && !this.zBlastHitApplied) {
      if (Math.hypot(px - this.x, pz - this.z) <= 4.3 + pad) {
        return { tag: 'mz_blast', damage: Math.round(this.spec.damage * 1.15), shake: 0.55 };
      }
    }
    return null;
  }

  consumeHazardHit(tag) {
    if (tag === 'mz_blast') this.zBlastHitApplied = true;
    else if (tag && tag.startsWith('mx_')) {
      const idx = Number(tag.slice(3));
      this.xHitApplied[idx] = true;
    }
  }

  _showTelegraph(atk, playerPos, yaw) {
    this.telegraphRoot.visible = true;
    this.zLaneMesh.visible = false;
    this.meleeSectorMesh.visible = false;
    this.xWarningGroup.visible = false;
    if (atk === 'moon_rush_z') {
      this.telegraphRoot.position.set(this.x, 0, this.z);
      this.telegraphRoot.rotation.y = yaw;
      this.zLaneMesh.visible = true;
    } else if (atk === 'four_dir_x') {
      this.xFlashTarget.x = playerPos.x;
      this.xFlashTarget.z = playerPos.z;
      this.telegraphRoot.position.set(this.xFlashTarget.x, 0, this.xFlashTarget.z);
      this.telegraphRoot.rotation.y = 0;
      this.xWarningGroup.visible = true;
    } else {
      this.telegraphRoot.position.set(this.x, 0, this.z);
      this.telegraphRoot.rotation.y = yaw;
      this.meleeSectorMesh.visible = true;
    }
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, pillars, spawnDamageNumber) {
    this._tickCommon(simDt, rawDt, spawnDamageNumber);
    if (this.state === 'KNEELING' || this.state === 'DEAD' || this.dissolving) {
      if (this.state === 'KNEELING') {
        this._animateKneeling();
      }
      return;
    }

    this.stateTimer += simDt;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angToPlayer = Math.atan2(dx, dz);
    const spdMul = 1 - this.slowFactor * 0.5;

    if (this.blastRing.visible) {
      this.xBlastRadius += 14.0 * simDt;
      this.blastRing.scale.set(this.xBlastRadius, 1, this.xBlastRadius);
      this.blastMat.opacity = Math.max(0, 1 - this.xBlastRadius / 5.2);
      if (this.xBlastRadius >= 5.2) {
        this.blastRing.visible = false;
        this.hazardRoot.visible = false;
      }
    }

    if (this.state === 'STUNNED') {
      this.stunTimer -= simDt;
      if (this.stunTimer <= 0) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    } else if (this.state === 'IDLE' || this.state === 'APPROACH') {
      this.yaw = dampAngle(this.yaw, angToPlayer, 8.5, simDt);
      if (dist <= 11.5 && this.stateTimer >= 0.34) {
        const seq = ['combo_burst', 'moon_rush_z', 'four_dir_x'];
        this.currentAttack = seq[this.attackIndexCycle % seq.length];
        if (this.currentAttack === 'combo_burst' && dist > 4.6) {
          this.currentAttack = 'moon_rush_z';
        }
        this.attackIndexCycle++;
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.telegraphYaw = angToPlayer;
        this._showTelegraph(this.currentAttack, playerPos, this.telegraphYaw);
        sound?.playBossTelegraph?.(this.currentAttack === 'four_dir_x' ? 'slam' : 'charge');
      } else {
        this.state = 'APPROACH';
        const spd = this.spec.moveSpeed * spdMul;
        this.x += Math.sin(this.yaw) * spd * simDt;
        this.z += Math.cos(this.yaw) * spd * simDt;
        this.stepPhase += spd * simDt * 1.9;
      }
    } else if (this.state === 'TELEGRAPH') {
      const tDur = this.currentAttack === 'four_dir_x' ? 0.85 : this.currentAttack === 'moon_rush_z' ? 0.78 : 0.48;
      const p = Math.min(1, this.stateTimer / tDur);
      this.zLaneMat.opacity = 0.45 + p * 0.48;
      this.meleeSectorMat.opacity = 0.42 + p * 0.48;
      this.xWarningMat.opacity = 0.45 + p * 0.5;
      if (this.stateTimer >= tDur) {
        this.telegraphRoot.visible = false;
        this.state = 'ATTACK';
        this.stateTimer = 0;
        this.yaw = this.telegraphYaw;
        if (this.currentAttack === 'moon_rush_z') {
          this.zRushStart.x = this.x;
          this.zRushStart.z = this.z;
          const tx = this.x + Math.sin(this.telegraphYaw) * 12.5;
          const tz = this.z + Math.cos(this.telegraphYaw) * 12.5;
          const tr = Math.hypot(tx, tz);
          const maxR = this.arenaRadius - 1.2;
          this.zRushEnd.x = tr > maxR ? tx * (maxR / tr) : tx;
          this.zRushEnd.z = tr > maxR ? tz * (maxR / tr) : tz;
          this.zExploded = false;
          this.zBlastHitApplied = false;
          sound?.playDemonPunch?.(0.95, 0.9);
        } else if (this.currentAttack === 'four_dir_x') {
          this.xHitIdx = 0;
          this.xHitApplied = [false, false, false, false];
          this.hazardRoot.visible = true;
        } else {
          sound?.playDemonPunch?.(1.0, 0.88);
        }
      }
    } else if (this.state === 'ATTACK') {
      if (this.currentAttack === 'combo_burst') {
        if (this.stateTimer >= 0.42) {
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      } else if (this.currentAttack === 'moon_rush_z') {
        const dashDur = 0.34;
        const p = Math.min(1, this.stateTimer / dashDur);
        const eased = 1 - Math.pow(1 - p, 2);
        this.x = THREE.MathUtils.lerp(this.zRushStart.x, this.zRushEnd.x, eased);
        this.z = THREE.MathUtils.lerp(this.zRushStart.z, this.zRushEnd.z, eased);
        if (p >= 1 && !this.zExploded) {
          this.zExploded = true;
          this.hazardRoot.visible = true;
          this.xBlastRadius = 0.8;
          this.blastRing.position.set(this.x, 0.14, this.z);
          this.blastRing.visible = true;
          sound?.playDemonExplosion?.(0.9, 0.88);
          particles?.spawnDust(this.x, this.z, 14);
          particles?.spawnSparks(this.x, 1.1, this.z, 14, DEMON_MOON.palette.crimson);
          onImpactShake?.(0.55);
        }
        if (this.stateTimer >= 0.56) {
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      } else if (this.currentAttack === 'four_dir_x') {
        const angles = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
        const rates = [1.0, 1.07, 1.14, 0.9];
        while (this.xHitIdx < 4 && this.stateTimer >= this.xHitTimes[this.xHitIdx]) {
          const i = this.xHitIdx;
          const a = angles[i];
          const nx = this.xFlashTarget.x + Math.sin(a) * 2.1;
          const nz = this.xFlashTarget.z + Math.cos(a) * 2.1;
          const nr = Math.hypot(nx, nz);
          const maxR = this.arenaRadius - 1.0;
          this.x = nr > maxR ? nx * (maxR / nr) : nx;
          this.z = nr > maxR ? nz * (maxR / nr) : nz;
          this.yaw = Math.atan2(this.xFlashTarget.x - this.x, this.xFlashTarget.z - this.z);
          sound?.playDemonPunch?.(rates[i], 0.88);
          particles?.spawnSparks(this.xFlashTarget.x, 1.25, this.xFlashTarget.z, i === 3 ? 16 : 8, i === 3 ? DEMON_MOON.palette.silver : DEMON_MOON.palette.crimson);
          if (i === 3) {
            this.xBlastRadius = 0.8;
            this.blastRing.position.set(this.xFlashTarget.x, 0.14, this.xFlashTarget.z);
            this.blastRing.visible = true;
            sound?.playDemonExplosion?.(1.04, 0.82);
            onImpactShake?.(0.56);
          }
          this.xHitIdx++;
        }
        if (this.stateTimer >= 0.68) {
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      }
    } else if (this.state === 'RECOVER') {
      if (this.stateTimer >= 0.68) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    }

    const r = Math.hypot(this.x, this.z);
    if (r > this.arenaRadius - 0.9) {
      const s = (this.arenaRadius - 0.9) / r;
      this.x *= s;
      this.z *= s;
    }

    this._animateBody();
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  _animateKneeling() {
    const { torso, leftLeg, rightLeg, leftArm, rightArm, head } = this.parts;
    this.bodyGroup.position.y = -0.34;
    leftLeg.rotation.x = -1.12;
    rightLeg.rotation.x = 0.92;
    torso.rotation.set(0.32, 0.08, 0);
    head.rotation.set(0.28, 0, 0);
    rightArm.rotation.set(-0.35, 0, -0.18);
    leftArm.rotation.set(0.18, 0, 0.2);
  }

  _animateBody() {
    const { torso, leftLeg, rightLeg, leftArm, rightArm, head } = this.parts;
    this.bodyGroup.position.y = 0;
    head.rotation.set(0, 0, 0);
    if (this.state === 'APPROACH') {
      const sw = Math.sin(this.stepPhase) * 0.52;
      leftLeg.rotation.x = sw;
      rightLeg.rotation.x = -sw;
      torso.rotation.set(0.14, sw * 0.12, 0);
      leftArm.rotation.set(-sw * 0.45, 0, 0.16);
      rightArm.rotation.set(sw * 0.45, 0, -0.16);
    } else if (this.state === 'TELEGRAPH') {
      leftLeg.rotation.x = 0.28;
      rightLeg.rotation.x = -0.28;
      torso.rotation.set(0.32, -0.35, 0);
      rightArm.rotation.set(0.55, 0, -0.35);
      leftArm.rotation.set(-0.65, 0, 0.28);
    } else if (this.state === 'ATTACK') {
      leftLeg.rotation.x = -0.45;
      rightLeg.rotation.x = 0.48;
      torso.rotation.set(0.36, 0.4, 0);
      rightArm.rotation.set(-1.55, 0.1, -0.2);
      leftArm.rotation.set(-1.35, -0.1, 0.2);
    } else if (this.state === 'STUNNED') {
      const w = Math.sin(this.stateTimer * 10);
      torso.rotation.set(0.35, w * 0.18, w * 0.1);
      rightArm.rotation.set(0.4, 0, -0.35);
      leftArm.rotation.set(0.4, 0, 0.35);
    } else {
      const b = Math.sin(performance.now() * 0.003);
      leftLeg.rotation.x = 0;
      rightLeg.rotation.x = 0;
      torso.rotation.set(0.06, -0.15, 0);
      rightArm.rotation.set(-0.35 + b * 0.05, 0, -0.2);
      leftArm.rotation.set(0.15 + b * 0.05, 0, 0.2);
    }
  }
}

// ===== IGRIS — Hồng Huyết Chỉ Huy & Bóng Chỉ Huy (Non-voxel sleek gothic knight) =====

function createIgrisTelegraphTexture(mode) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  if (mode === 'lane') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255, 42, 74, 0.05)');
    grad.addColorStop(0.2, 'rgba(255, 28, 62, 0.42)');
    grad.addColorStop(1, 'rgba(220, 18, 48, 0.78)');
    ctx.fillStyle = grad;
    ctx.fillRect(18, 6, 220, 244);
    ctx.strokeStyle = 'rgba(255, 195, 210, 0.96)';
    ctx.lineWidth = 7;
    ctx.strokeRect(20, 8, 216, 240);
    // Chevron guides
    ctx.strokeStyle = 'rgba(255, 120, 145, 0.72)';
    ctx.lineWidth = 5;
    for (let y = 52; y < 220; y += 52) {
      ctx.beginPath();
      ctx.moveTo(64, y + 18);
      ctx.lineTo(128, y - 10);
      ctx.lineTo(192, y + 18);
      ctx.stroke();
    }
  } else if (mode === 'circle') {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 122);
    grad.addColorStop(0, 'rgba(180, 48, 255, 0.66)');
    grad.addColorStop(0.68, 'rgba(255, 24, 62, 0.42)');
    grad.addColorStop(0.92, 'rgba(255, 92, 130, 0.92)');
    grad.addColorStop(1, 'rgba(255, 92, 130, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 214, 255, 0.95)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mode === 'fan') {
    ctx.save();
    ctx.translate(128, 236);
    const r = 216;
    const half = (82 * Math.PI) / 180;
    const grad = ctx.createRadialGradient(0, 0, 16, 0, 0, r);
    grad.addColorStop(0, 'rgba(255, 42, 74, 0.8)');
    grad.addColorStop(0.65, 'rgba(162, 32, 240, 0.48)');
    grad.addColorStop(1, 'rgba(255, 92, 130, 0.08)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, -Math.PI / 2 - half, -Math.PI / 2 + half);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 206, 230, 0.96)';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLongswordOfTheKing(trackGeo, mats) {
  const sword = new THREE.Group();

  // Grip & ruby pommel
  const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.62, 10)), mats.under);
  grip.position.y = -0.32;
  sword.add(grip);

  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.044, 0.009, 6, 12)), mats.armor);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.14 - i * 0.13;
    sword.add(ring);
  }

  const pommel = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.085, 0)), mats.armor);
  pommel.scale.set(0.9, 1.3, 0.62);
  pommel.position.y = -0.68;
  sword.add(pommel);

  const pommelCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.042, 0)), mats.edgeGlow);
  pommelCore.position.set(0, -0.68, 0.03);
  sword.add(pommelCore);

  // Swept winged gothic crossguard
  const guardShape = new THREE.Shape();
  guardShape.moveTo(0, -0.14);
  guardShape.quadraticCurveTo(0.18, -0.02, 0.48, 0.16);
  guardShape.quadraticCurveTo(0.32, 0.18, 0.22, 0.06);
  guardShape.lineTo(0.12, 0.16);
  guardShape.lineTo(0, 0.24);
  guardShape.lineTo(-0.12, 0.16);
  guardShape.lineTo(-0.22, 0.06);
  guardShape.quadraticCurveTo(-0.32, 0.18, -0.48, 0.16);
  guardShape.quadraticCurveTo(-0.18, -0.02, 0, -0.14);
  const guardGeo = trackGeo(new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.075,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 2,
  }));
  guardGeo.translate(0, 0, -0.0375);
  const guard = new THREE.Mesh(guardGeo, mats.armor);
  guard.position.y = 0.02;
  sword.add(guard);

  const guardGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.055, 0)), mats.edgeGlow);
  guardGem.scale.set(0.85, 1.35, 0.7);
  guardGem.position.set(0, 0.05, 0);
  sword.add(guardGem);

  // Sleek beveled gothic greatsword blade (~2.85m blade length)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 2.86);
  bladeShape.lineTo(0.115, 2.24);
  bladeShape.lineTo(0.165, 1.15);
  bladeShape.lineTo(0.195, 0.36);
  bladeShape.lineTo(0.135, 0.2);
  bladeShape.lineTo(0.185, 0.08);
  bladeShape.lineTo(-0.185, 0.08);
  bladeShape.lineTo(-0.135, 0.2);
  bladeShape.lineTo(-0.195, 0.36);
  bladeShape.lineTo(-0.165, 1.15);
  bladeShape.lineTo(-0.115, 2.24);
  bladeShape.closePath();

  const bladeGeo = trackGeo(new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  bladeGeo.translate(0, 0, -0.019);
  const bladeMesh = new THREE.Mesh(bladeGeo, mats.under);
  bladeMesh.position.y = 0.0;
  sword.add(bladeMesh);

  // Full-length glowing outer crimson/violet energy edge
  const edgeShape = new THREE.Shape();
  edgeShape.moveTo(0, 2.94);
  edgeShape.lineTo(0.145, 2.24);
  edgeShape.lineTo(0.195, 1.15);
  edgeShape.lineTo(0.228, 0.35);
  edgeShape.lineTo(0.195, 0.07);
  edgeShape.lineTo(0.142, 0.07);
  edgeShape.lineTo(0.165, 0.35);
  edgeShape.lineTo(0.135, 1.15);
  edgeShape.lineTo(0.088, 2.24);
  edgeShape.lineTo(0, 2.74);
  edgeShape.lineTo(-0.088, 2.24);
  edgeShape.lineTo(-0.135, 1.15);
  edgeShape.lineTo(-0.165, 0.35);
  edgeShape.lineTo(-0.142, 0.07);
  edgeShape.lineTo(-0.195, 0.07);
  edgeShape.lineTo(-0.228, 0.35);
  edgeShape.lineTo(-0.195, 1.15);
  edgeShape.lineTo(-0.145, 2.24);
  edgeShape.closePath();

  const edgeGeo = trackGeo(new THREE.ExtrudeGeometry(edgeShape, {
    depth: 0.016,
    bevelEnabled: false,
  }));
  edgeGeo.translate(0, 0, -0.008);
  const edgeMesh = new THREE.Mesh(edgeGeo, mats.bladeEdge);
  sword.add(edgeMesh);

  // Center raised crimson fuller spine running full blade length
  const spineGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.024, 2.66, 6));
  const spine = new THREE.Mesh(spineGeo, mats.armor);
  spine.position.set(0, 1.44, 0.028);
  const spineBack = new THREE.Mesh(spineGeo, mats.armor);
  spineBack.position.set(0, 1.44, -0.028);
  sword.add(spine, spineBack);

  return sword;
}

function createChevronPlateGeo(trackGeo, width, height, dip, depth = 0.06) {
  const s = new THREE.Shape();
  s.moveTo(0, -dip);
  s.lineTo(width, height * 0.55);
  s.lineTo(width * 0.82, height * 0.85);
  s.lineTo(0, height * 0.25);
  s.lineTo(-width * 0.82, height * 0.85);
  s.lineTo(-width, height * 0.55);
  s.closePath();
  const geo = trackGeo(new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
  }));
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function buildIgrisVisualRig(owner, isShadowInit = false) {
  const P = IGRIS.palette;
  const trackGeo = (g) => {
    owner.ownedDisposables.push(g);
    return g;
  };
  const trackMat = (m) => {
    owner.ownedDisposables.push(m);
    return m;
  };

  // Smooth metallic crimson/shadow armor materials
  const armorMat = trackMat(new THREE.MeshStandardMaterial({
    color: isShadowInit ? P.shadowArmor : P.crimsonArmor,
    metalness: isShadowInit ? 0.86 : 0.78,
    roughness: isShadowInit ? 0.19 : 0.24,
    emissive: isShadowInit ? P.shadowViolet : 0x5c0510,
    emissiveIntensity: isShadowInit ? 0.42 : 0.55,
  }));
  const armorLowMat = trackMat(new THREE.MeshLambertMaterial({
    color: isShadowInit ? 0x161128 : 0xe01c2e,
    emissive: isShadowInit ? 0x3b1a7a : 0x5a0612,
    emissiveIntensity: isShadowInit ? 0.55 : 0.48,
  }));
  const underMat = trackMat(new THREE.MeshStandardMaterial({
    color: P.obsidianJoint,
    metalness: 0.35,
    roughness: 0.62,
  }));
  const edgeGlowMat = trackMat(new THREE.MeshBasicMaterial({
    color: isShadowInit ? P.shadowVioletGlow : P.crimsonBright,
    toneMapped: false,
  }));
  const bladeEdgeMat = trackMat(new THREE.MeshBasicMaterial({
    color: isShadowInit ? 0xc084fc : 0xff2238,
    toneMapped: false,
  }));
  const visorMat = trackMat(new THREE.MeshBasicMaterial({
    color: isShadowInit ? 0xd8b4fe : P.visorWhiteViolet,
    toneMapped: false,
  }));
  // Mào lông ngựa đỏ tươi — LUÔN GIỮ MÀU ĐỎ ngay cả khi thành Bóng!
  const plumeMat = trackMat(new THREE.MeshStandardMaterial({
    color: 0xf51630,
    emissive: 0xaa081e,
    emissiveIntensity: 0.72,
    roughness: 0.42,
    metalness: 0.14,
    side: THREE.DoubleSide,
  }));
  const cloakMat = trackMat(new THREE.MeshStandardMaterial({
    color: isShadowInit ? 0x0f0b1d : 0x990e20,
    emissive: isShadowInit ? 0x2f1568 : 0x36040b,
    emissiveIntensity: isShadowInit ? 0.48 : 0.32,
    roughness: 0.72,
    metalness: 0.08,
    side: THREE.DoubleSide,
  }));

  const matEntries = [
    { std: armorMat, low: armorLowMat, baseColor: new THREE.Color(armorMat.color), baseEmissive: new THREE.Color(armorMat.emissive), baseEmissiveIntensity: armorMat.emissiveIntensity },
  ];

  const armorMesh = (geo) => {
    const m = new THREE.Mesh(geo, armorMat);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.igrisArmor = true;
    return m;
  };

  const body = new THREE.Group();
  const pelvisY = 1.62;

  // Pelvis / hip joint
  const pelvis = new THREE.Group();
  pelvis.position.y = pelvisY;
  body.add(pelvis);

  const pelvisCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.2, 0.26, 12)), underMat);
  pelvis.add(pelvisCore);
  const pelvisPlate = armorMesh(createChevronPlateGeo(trackGeo, 0.3, 0.26, 0.18, 0.08));
  pelvisPlate.position.set(0, -0.02, 0.16);
  pelvis.add(pelvisPlate);

  // Armored hip tassets (4 sharp flaring skirts around hips)
  const tassetShape = new THREE.Shape();
  tassetShape.moveTo(-0.14, 0.14);
  tassetShape.lineTo(0.14, 0.14);
  tassetShape.lineTo(0.24, -0.62);
  tassetShape.lineTo(0.02, -0.82);
  tassetShape.lineTo(-0.18, -0.45);
  tassetShape.closePath();
  const tassetGeo = trackGeo(new THREE.ExtrudeGeometry(tassetShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.01,
    bevelSegments: 1,
  }));
  for (const sx of [-1, 1]) {
    const t = armorMesh(tassetGeo);
    t.position.set(sx * 0.24, -0.02, 0.06);
    t.rotation.set(-0.08, sx * 1.15, sx * 0.26);
    pelvis.add(t);

    const tBack = armorMesh(tassetGeo);
    tBack.position.set(sx * 0.18, -0.04, -0.14);
    tBack.scale.set(0.9, 1.05, 1);
    tBack.rotation.set(0.24, sx * 2.55, sx * 0.16);
    pelvis.add(tBack);
  }

  // Torso (V-tapered chevron waist & broad heroic chest)
  const torso = new THREE.Group();
  torso.position.y = 0.1;
  pelvis.add(torso);

  const absCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.29, 0.21, 0.62, 12)), underMat);
  absCore.position.y = 0.29;
  absCore.scale.set(1.16, 1, 0.78);
  torso.add(absCore);

  // 3 stacked V-chevron waist plates
  for (let i = 0; i < 3; i++) {
    const chev = armorMesh(createChevronPlateGeo(trackGeo, 0.25 + i * 0.045, 0.16, 0.12, 0.06));
    chev.position.set(0, 0.14 + i * 0.14, 0.18 + i * 0.012);
    torso.add(chev);
  }

  // Broad heroic chest cuirass
  const chestPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.27, 0.05),
    new THREE.Vector2(0.38, 0.26),
    new THREE.Vector2(0.45, 0.56),
    new THREE.Vector2(0.34, 0.72),
    new THREE.Vector2(0.14, 0.78),
    new THREE.Vector2(0.01, 0.78),
  ];
  const chestGeo = trackGeo(new THREE.LatheGeometry(chestPts, 14));
  chestGeo.scale(1.22, 1.0, 0.76);
  const chestMesh = armorMesh(chestGeo);
  chestMesh.position.y = 0.44;
  torso.add(chestMesh);

  // 3 layered sharp chest chevrons echoing Solo Leveling Igris plate design
  for (let i = 0; i < 3; i++) {
    const p = armorMesh(createChevronPlateGeo(trackGeo, 0.36 + i * 0.085, 0.22, 0.17, 0.07));
    p.position.set(0, 0.58 + i * 0.16, 0.26 + i * 0.02);
    p.rotation.x = -0.14;
    torso.add(p);
  }
  // Glowing thin collar core accent
  const chestTrim = new THREE.Mesh(trackGeo(createChevronPlateGeo(trackGeo, 0.34, 0.05, 0.1, 0.025)), edgeGlowMat);
  chestTrim.position.set(0, 1.08, 0.31);
  torso.add(chestTrim);

  // Winged / Horned Gothic Helmet
  const head = new THREE.Group();
  head.position.set(0, 1.32, 0.04);
  torso.add(head);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 10)), underMat);
  neck.position.y = -0.05;
  head.add(neck);

  const helmPts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.13, 0.05),
    new THREE.Vector2(0.19, 0.2),
    new THREE.Vector2(0.20, 0.38),
    new THREE.Vector2(0.14, 0.52),
    new THREE.Vector2(0.05, 0.62),
    new THREE.Vector2(0.01, 0.66),
  ];
  const helmGeo = trackGeo(new THREE.LatheGeometry(helmPts, 14));
  helmGeo.scale(0.86, 1.0, 1.08);
  const helm = armorMesh(helmGeo);
  helm.position.y = -0.02;
  head.add(helm);

  // Vertical sharp faceplate ridge
  const maskRidge = armorMesh(new THREE.ConeGeometry(0.06, 0.42, 4));
  maskRidge.rotation.x = Math.PI;
  maskRidge.position.set(0, 0.18, 0.22);
  head.add(maskRidge);

  // Sweeping twin gothic horns/wings flanking helmet
  const hornShape = new THREE.Shape();
  hornShape.moveTo(0, 0);
  hornShape.quadraticCurveTo(0.12, 0.16, 0.14, 0.44);
  hornShape.lineTo(0.04, 0.58);
  hornShape.quadraticCurveTo(0.02, 0.28, -0.06, 0.12);
  hornShape.closePath();
  const hornGeo = trackGeo(new THREE.ExtrudeGeometry(hornShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 }));
  for (const sx of [-1, 1]) {
    const h = armorMesh(hornGeo);
    h.position.set(sx * 0.15, 0.22, 0.03);
    h.rotation.set(-0.22, sx * 0.34, sx * -0.28);
    head.add(h);
  }

  // Glowing white-violet Y-shaped visor
  const visorBarGeo = trackGeo(new THREE.BoxGeometry(0.026, 0.16, 0.024));
  const vLeft = new THREE.Mesh(visorBarGeo, visorMat);
  vLeft.position.set(-0.048, 0.27, 0.228);
  vLeft.rotation.z = 0.62;
  const vRight = new THREE.Mesh(visorBarGeo, visorMat);
  vRight.position.set(0.048, 0.27, 0.228);
  vRight.rotation.z = -0.62;
  const vStem = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.11, 0.024)), visorMat);
  vStem.position.set(0, 0.18, 0.232);
  head.add(vLeft, vRight, vStem);

  // Massive sweeping curved crimson horsehair plume (9 layered TubeGeometry strands!)
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(0, 0.54, -0.08);
  head.add(plumeGroup);
  const plumeClasp = armorMesh(new THREE.CylinderGeometry(0.075, 0.06, 0.14, 10));
  plumeClasp.rotation.x = -0.35;
  plumeGroup.add(plumeClasp);

  const plumeStrands = [];
  for (let i = 0; i < 9; i++) {
    const fanX = ((i - 4) / 4) * 0.36;
    const lenScale = 1.0 - Math.abs(i - 4) * 0.08;
    const dropY = 0.25 + (i % 3) * 0.24;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fanX * 0.08, 0.0, 0.0),
      new THREE.Vector3(fanX * 0.3, 0.42 * lenScale, -0.34),
      new THREE.Vector3(fanX * 0.72, 0.24 * lenScale, -0.96),
      new THREE.Vector3(fanX * 1.15, -dropY * lenScale, -1.52 * lenScale),
      new THREE.Vector3(fanX * 1.4, (-dropY - 0.65) * lenScale, -1.85 * lenScale),
    ]);
    const radius = i === 4 ? 0.13 : 0.075 + (1 - Math.abs(i - 4) / 5) * 0.04;
    const geo = trackGeo(new THREE.TubeGeometry(curve, 14, radius, 6, false));
    // Taper tip smoothly
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const z = pos.getZ(k);
      const t = THREE.MathUtils.clamp(-z / 1.8, 0, 1);
      const shrink = 1 - t * 0.78;
      if (t > 0.12) {
        pos.setY(k, pos.getY(k) + (1 - shrink) * 0.02);
      }
    }
    const strand = new THREE.Mesh(geo, plumeMat);
    plumeGroup.add(strand);
    plumeStrands.push({ mesh: strand, phase: i * 0.72 });
  }

  // Broad sharp layered pauldrons + sleek arms
  const buildArm = (sx) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.56, 1.06, 0);
    torso.add(arm);

    const shoulderJoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), underMat);
    arm.add(shoulderJoint);

    // Multi-tiered flared gothic pauldron
    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0.18);
    pShape.quadraticCurveTo(0.28, 0.28, 0.44, 0.42);
    pShape.lineTo(0.32, 0.08);
    pShape.lineTo(0.46, -0.06);
    pShape.lineTo(0.16, -0.22);
    pShape.lineTo(-0.08, -0.06);
    pShape.closePath();
    const pGeo = trackGeo(new THREE.ExtrudeGeometry(pShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
    }));
    pGeo.translate(0, 0, -0.17);
    const pMain = armorMesh(pGeo);
    pMain.scale.set(sx, 1, 1);
    pMain.position.set(sx * 0.04, 0.05, 0);
    pMain.rotation.z = sx * -0.12;
    arm.add(pMain);

    const pAccent = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.38, 4)), edgeGlowMat);
    pAccent.position.set(sx * 0.38, 0.28, 0);
    pAccent.rotation.z = sx * -0.82;
    arm.add(pAccent);

    // Upper arm
    const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.085, 0.56, 10)), underMat);
    upper.position.y = -0.32;
    arm.add(upper);

    const upperGuard = armorMesh(new THREE.CylinderGeometry(0.128, 0.105, 0.36, 8));
    upperGuard.position.set(sx * 0.02, -0.28, 0.02);
    arm.add(upperGuard);

    // Forearm & sharp elbow spike
    const elbow = new THREE.Group();
    elbow.position.y = -0.6;
    arm.add(elbow);

    const elbowSpike = armorMesh(new THREE.ConeGeometry(0.075, 0.32, 4));
    elbowSpike.position.set(sx * 0.08, 0.04, -0.12);
    elbowSpike.rotation.x = -0.85;
    elbow.add(elbowSpike);

    const vambracePts = [
      new THREE.Vector2(0.075, -0.58),
      new THREE.Vector2(0.095, -0.36),
      new THREE.Vector2(0.118, -0.1),
      new THREE.Vector2(0.1, 0.02),
    ];
    const vambrace = armorMesh(trackGeo(new THREE.LatheGeometry(vambracePts, 10)));
    elbow.add(vambrace);

    const hand = new THREE.Group();
    hand.position.y = -0.62;
    elbow.add(hand);
    const gauntlet = armorMesh(new THREE.SphereGeometry(0.1, 10, 8));
    gauntlet.scale.set(0.92, 1.2, 0.85);
    hand.add(gauntlet);

    return { arm, elbow, hand };
  };

  const leftArmRig = buildArm(-1);
  const rightArmRig = buildArm(1);

  // Longsword of the King in right hand
  const handSword = createLongswordOfTheKing(trackGeo, {
    armor: armorMat,
    under: underMat,
    edgeGlow: edgeGlowMat,
    bladeEdge: bladeEdgeMat,
  });
  handSword.position.set(0, -0.05, 0.12);
  handSword.rotation.set(Math.PI * 0.42, 0, 0);
  rightArmRig.hand.add(handSword);

  // Tattered multi-strip crimson cloak (7 flaring jagged strips)
  const cloakGroup = new THREE.Group();
  cloakGroup.position.set(0, 1.12, -0.26);
  torso.add(cloakGroup);

  const cloakStrips = [];
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) / 3;
    const wTop = 0.24 + (1 - Math.abs(t)) * 0.09;
    const len = 2.65 + (1 - Math.abs(t)) * 0.35 + (i % 2) * 0.18;
    const geo = trackGeo(new THREE.PlaneGeometry(wTop, len, 2, 6));
    geo.translate(0, -len * 0.5, 0);
    const pos = geo.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const y = pos.getY(k);
      const frac = THREE.MathUtils.clamp(-y / len, 0, 1);
      // Flare wider and tatters jagged at tip
      pos.setX(k, pos.getX(k) * (1 + frac * 1.45) + t * frac * 0.22);
      if (frac > 0.86) {
        const jag = Math.abs(Math.sin(i * 2.1 + k * 1.7)) * 0.38;
        pos.setY(k, y + jag);
      }
      pos.setZ(k, -frac * frac * 0.65);
    }
    geo.computeVertexNormals();
    const strip = new THREE.Mesh(geo, cloakMat);
    strip.position.set(t * 0.38, 0, -Math.abs(t) * 0.06);
    strip.rotation.y = -t * 0.28;
    cloakGroup.add(strip);
    cloakStrips.push({ mesh: strip, baseRotX: 0.16 + Math.abs(t) * 0.06, phase: i * 0.9 });
  }

  // Elongated sleek armored legs with pointed sabatons
  const buildLeg = (sx) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.22, -0.02, 0);
    pelvis.add(leg);

    const thigh = armorMesh(trackGeo(new THREE.CylinderGeometry(0.145, 0.105, 0.78, 10)));
    thigh.position.y = -0.38;
    leg.add(thigh);

    const kneeJoint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 10, 8)), underMat);
    kneeJoint.position.y = -0.78;
    leg.add(kneeJoint);

    const kneePole = armorMesh(new THREE.ConeGeometry(0.085, 0.26, 4));
    kneePole.position.set(0, -0.74, 0.12);
    kneePole.rotation.x = 0.55;
    leg.add(kneePole);

    const shinGroup = new THREE.Group();
    shinGroup.position.y = -0.78;
    leg.add(shinGroup);

    const greavePts = [
      new THREE.Vector2(0.078, -0.82),
      new THREE.Vector2(0.095, -0.52),
      new THREE.Vector2(0.122, -0.18),
      new THREE.Vector2(0.1, 0.0),
    ];
    const greave = armorMesh(trackGeo(new THREE.LatheGeometry(greavePts, 10)));
    shinGroup.add(greave);

    const sabaton = armorMesh(new THREE.ConeGeometry(0.095, 0.44, 6));
    sabaton.rotation.x = Math.PI * 0.5;
    sabaton.scale.set(1.0, 1.0, 0.65);
    sabaton.position.set(0, -0.82, 0.16);
    shinGroup.add(sabaton);

    return { leg, shinGroup };
  };

  const leftLegRig = buildLeg(-1);
  const rightLegRig = buildLeg(1);

  const applyShadowTransform = (toShadow = true) => {
    if (toShadow) {
      armorMat.color.setHex(P.shadowArmor);
      armorMat.emissive.setHex(P.shadowViolet);
      armorMat.emissiveIntensity = 0.44;
      armorMat.roughness = 0.18;
      armorLowMat.color.setHex(0x18102c);
      armorLowMat.emissive.setHex(0x4c1d95);
      armorLowMat.emissiveIntensity = 0.6;
      edgeGlowMat.color.setHex(P.shadowVioletGlow);
      bladeEdgeMat.color.setHex(0xc084fc);
      visorMat.color.setHex(0xd8b4fe);
      cloakMat.color.setHex(0x0f0b1d);
      cloakMat.emissive.setHex(0x2f1568);
      cloakMat.emissiveIntensity = 0.5;
      // Giữ nguyên màu đỏ tươi cho mào lông ngựa (plumeMat) theo đúng Solo Leveling!
      plumeMat.color.setHex(0xf51630);
      plumeMat.emissive.setHex(0xb30920);
      plumeMat.emissiveIntensity = 0.78;
      matEntries[0].baseColor.copy(armorMat.color);
      matEntries[0].baseEmissive.copy(armorMat.emissive);
      matEntries[0].baseEmissiveIntensity = armorMat.emissiveIntensity;
    }
  };

  const setQuality = (useStandard) => {
    body.traverse((obj) => {
      if (obj.isMesh && obj.userData.igrisArmor) {
        obj.material = useStandard ? armorMat : armorLowMat;
        obj.castShadow = useStandard;
      }
    });
  };

  return {
    root: body,
    pelvis,
    torso,
    head,
    leftArm: leftArmRig.arm,
    leftElbow: leftArmRig.elbow,
    rightArm: rightArmRig.arm,
    rightElbow: rightArmRig.elbow,
    rightHand: rightArmRig.hand,
    leftLeg: leftLegRig.leg,
    leftShin: leftLegRig.shinGroup,
    rightLeg: rightLegRig.leg,
    rightShin: rightLegRig.shinGroup,
    handSword,
    cloakGroup,
    cloakStrips,
    plumeGroup,
    plumeStrands,
    mats: { armorMat, armorLowMat, underMat, edgeGlowMat, bladeEdgeMat, visorMat, plumeMat, cloakMat },
    matEntries,
    applyShadowTransform,
    setQuality,
  };
}

export class IgrisBoss extends DungeonBaseEnemy {
  constructor(scene, scalingState = null) {
    const stats = computeIgrisBossStats(scalingState);
    const hall = IGRIS.hall;
    super(scene, {
      name: IGRIS.boss.name,
      isBoss: true,
      maxHp: stats.maxHp,
      hitRadius: IGRIS.boss.hitRadius,
      chestHeight: IGRIS.boss.chestHeight,
      rewardCoins: IGRIS.boss.rewardCoins,
      arenaRadius: 34,
      nonLethalOnZeroHp: true,
      x: 0,
      z: hall.throneZ + 1.6,
      yaw: 0,
    });
    this.stats = stats;
    this.lightDmg = stats.lightDmg;
    this.heavyDmg = stats.heavyDmg;
    this.isShadowForm = false;

    this.rig = buildIgrisVisualRig(this, false);
    this.bodyGroup.add(this.rig.root);
    this.materialEntries = this.rig.matEntries;

    // Seated high on the throne dais initially
    this.state = 'INTRO_SEATED';
    this.group.position.set(0, 1.68, hall.throneZ + 1.6);
    this.introStartZ = hall.throneZ + 1.6;
    this.introEndZ = hall.daisZ + 5.8;

    this.attackOrder = ['pierce', 'throwSword', 'tempest', 'lightning', 'shadowStep'];
    this.attackIdx = 0;
    this.dashStart = { x: 0, z: 0 };
    this.dashEnd = { x: 0, z: 0 };
    this.afterimageCooldown = 0;

    // Thrown spinning Longsword (Thao Túng Kiếm)
    this.thrownSword = {
      active: false,
      phase: 'out',
      x: 0,
      z: 0,
      dx: 0,
      dz: 0,
      traveled: 0,
      maxDist: 17.5,
      hitOut: false,
      hitBack: false,
      pauseTimer: 0,
      mesh: null,
    };

    // Tempest / Shockwave / Lightning hazards
    this.tempestSlamDone = false;
    this.tempestHitsDone = 0;
    this.shockRingActive = false;
    this.shockRingRadius = 0;
    this.shockRingHit = false;
    this.lightningMarks = [];
    this.lightningBolts = [];
    this.afterimages = [];
    this.shadowPillar = null;
    this.kneelMist = null;
    this.ariseGlowLight = null;

    this._buildTelegraphsAndHazards();
    this._animateSeated();
  }

  _clampHall(x, z) {
    const hw = IGRIS.hall.width * 0.5 - 1.5;
    const minZ = -IGRIS.hall.length * 0.5 + 9.2;
    const maxZ = IGRIS.hall.length * 0.5 - 2.0;
    return {
      x: THREE.MathUtils.clamp(x, -hw, hw),
      z: THREE.MathUtils.clamp(z, minZ, maxZ),
    };
  }

  applyKnockback(dx, dz, distance) {
    if (this.state === 'DEAD' || this.state === 'KNEELING' || this.state === 'INTRO_SEATED' || this.state === 'INTRO_RISE') return;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return;
    const kDist = distance * 0.25;
    const clamped = this._clampHall(this.x + (dx / len) * kDist, this.z + (dz / len) * kDist);
    this.x = clamped.x;
    this.z = clamped.z;
    this.group.position.x = this.x;
    this.group.position.z = this.z;
  }

  setGraphicsQuality(preset) {
    this.useStandard = Boolean(preset.useStandardMaterial);
    this.rig.setQuality(this.useStandard);
    if (this.ariseGlowLight) this.ariseGlowLight.visible = this.useStandard && this.state === 'KNEELING';
  }

  _buildTelegraphsAndHazards() {
    const laneTex = createIgrisTelegraphTexture('lane');
    const circleTex = createIgrisTelegraphTexture('circle');
    const fanTex = createIgrisTelegraphTexture('fan');
    this.ownedDisposables.push(laneTex, circleTex, fanTex);

    const laneGeo = this._trackGeo(new THREE.PlaneGeometry(3.4, 18.0));
    laneGeo.rotateX(-Math.PI / 2);
    laneGeo.translate(0, 0.09, 9.0);
    const laneMat = new THREE.MeshBasicMaterial({ map: laneTex, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide });
    this.ownedDisposables.push(laneMat);
    this.laneTele = new THREE.Mesh(laneGeo, laneMat);
    this.telegraphRoot.add(this.laneTele);

    const circleGeo = this._trackGeo(new THREE.CircleGeometry(6.8, 36));
    circleGeo.rotateX(-Math.PI / 2);
    circleGeo.translate(0, 0.09, 0);
    const circleMat = new THREE.MeshBasicMaterial({ map: circleTex, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide });
    this.ownedDisposables.push(circleMat);
    this.circleTele = new THREE.Mesh(circleGeo, circleMat);
    this.telegraphRoot.add(this.circleTele);

    const fanGeo = this._trackGeo(new THREE.PlaneGeometry(11.6, 8.8));
    fanGeo.rotateX(-Math.PI / 2);
    fanGeo.translate(0, 0.09, 3.8);
    const fanMat = new THREE.MeshBasicMaterial({ map: fanTex, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    this.ownedDisposables.push(fanMat);
    this.fanTele = new THREE.Mesh(fanGeo, fanMat);
    this.telegraphRoot.add(this.fanTele);

    // Thrown Longsword mesh
    const throwGroup = createLongswordOfTheKing((g) => this._trackGeo(g), {
      armor: this.rig.mats.armorMat,
      under: this.rig.mats.underMat,
      edgeGlow: this.rig.mats.edgeGlowMat,
      bladeEdge: this.rig.mats.bladeEdgeMat,
    });
    throwGroup.rotation.x = Math.PI * 0.5;
    throwGroup.visible = false;
    this.hazardRoot.add(throwGroup);
    this.thrownSword.mesh = throwGroup;

    // Expanding shockwave ring (tempest slam / lightning / intro)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.ownedDisposables.push(ringMat);
    this.shockRingMesh = new THREE.Mesh(this._trackGeo(new THREE.RingGeometry(0.78, 1.0, 40)), ringMat);
    this.shockRingMesh.rotation.x = -Math.PI / 2;
    this.shockRingMesh.position.y = 0.16;
    this.shockRingMesh.visible = false;
    this.hazardRoot.add(this.shockRingMesh);

    // Tempest swirling crimson-black vortex rings
    const vortexGeo = this._trackGeo(new THREE.TorusGeometry(3.2, 0.14, 6, 32, Math.PI * 1.45));
    this.vortexRings = [];
    for (let i = 0; i < 3; i++) {
      const vm = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0x1a0924 : 0xff1e3a,
        transparent: true,
        opacity: 0.84,
        toneMapped: false,
      });
      this.ownedDisposables.push(vm);
      const mesh = new THREE.Mesh(vortexGeo, vm);
      mesh.rotation.x = Math.PI * 0.5;
      mesh.visible = false;
      this.hazardRoot.add(mesh);
      this.vortexRings.push(mesh);
    }

    // 6 lightning telegraph discs + jagged bolts
    const markGeo = this._trackGeo(new THREE.CircleGeometry(2.35, 24));
    markGeo.rotateX(-Math.PI / 2);
    const boltGeo = this._trackGeo(new THREE.CylinderGeometry(0.18, 0.52, 22, 6));
    for (let i = 0; i < 6; i++) {
      const mm = new THREE.MeshBasicMaterial({ map: circleTex, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
      const bm = new THREE.MeshBasicMaterial({ color: 0xe68aff, transparent: true, opacity: 0.95, toneMapped: false });
      this.ownedDisposables.push(mm, bm);
      const mark = new THREE.Mesh(markGeo, mm);
      mark.visible = false;
      const bolt = new THREE.Mesh(boltGeo, bm);
      bolt.visible = false;
      this.hazardRoot.add(mark, bolt);
      this.lightningMarks.push({ mesh: mark, mat: mm, bolt, boltMat: bm, x: 0, z: 0, active: false, struck: false, hitApplied: false, timer: 0 });
    }

    // Afterimages for Crimson Pierce
    const aiGeo = this._trackGeo(new THREE.ConeGeometry(0.85, 3.2, 8));
    for (let i = 0; i < 4; i++) {
      const am = new THREE.MeshBasicMaterial({
        color: 0xff1c36,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        toneMapped: false,
      });
      this.ownedDisposables.push(am);
      const mesh = new THREE.Mesh(aiGeo, am);
      mesh.visible = false;
      this.hazardRoot.add(mesh);
      this.afterimages.push({ mesh, mat: am, life: 0 });
    }

    // Dark-violet kneeling mist pool + ARISE eruption smoke pillar
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x5c20cc,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ownedDisposables.push(mistMat);
    this.kneelMist = new THREE.Mesh(this._trackGeo(new THREE.CircleGeometry(4.2, 32)), mistMat);
    this.kneelMist.rotation.x = -Math.PI / 2;
    this.kneelMist.position.y = 0.07;
    this.kneelMist.visible = false;
    this.hazardRoot.add(this.kneelMist);

    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0x9b5cff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.ownedDisposables.push(pillarMat);
    this.shadowPillar = new THREE.Mesh(this._trackGeo(new THREE.CylinderGeometry(2.0, 2.8, 28, 16, 1, true)), pillarMat);
    this.shadowPillar.visible = false;
    this.hazardRoot.add(this.shadowPillar);

    this.ariseGlowLight = new THREE.PointLight(0x8c52ff, 0, 14, 1.5);
    this.ariseGlowLight.visible = false;
    this.hazardRoot.add(this.ariseGlowLight);
  }

  _showTelegraph(atk, x, z, yaw) {
    this.telegraphRoot.position.set(x, 0, z);
    this.telegraphRoot.rotation.y = yaw;
    this.telegraphRoot.visible = true;
    this.laneTele.visible = atk === 'pierce' || atk === 'throwSword';
    this.circleTele.visible = atk === 'tempest' || atk === 'lightning';
    this.fanTele.visible = atk === 'shadowStep';
  }

  onEnterKneeling() {
    this.state = 'KNEELING';
    this.stateTimer = 0;
    this.telegraphRoot.visible = false;
    this.thrownSword.active = false;
    this.thrownSword.mesh.visible = false;
    this.rig.handSword.visible = true;
    this.shockRingActive = false;
    this.shockRingMesh.visible = false;
    for (const vr of this.vortexRings) vr.visible = false;
    for (const lm of this.lightningMarks) {
      lm.active = false;
      lm.mesh.visible = false;
      lm.bolt.visible = false;
    }
    this.hazardRoot.visible = true;
    this.kneelMist.position.set(this.x, 0.07, this.z);
    this.kneelMist.visible = true;
    if (this.ariseGlowLight) {
      this.ariseGlowLight.position.set(this.x, 2.0, this.z);
      this.ariseGlowLight.intensity = 4.2;
      this.ariseGlowLight.visible = this.useStandard;
    }
    this.group.position.set(this.x, 0, this.z);
    this._animateKneeling();
  }

  playAriseFailEffect(attemptIdx, particles, sound, onShake) {
    this.hazardRoot.visible = true;
    this.kneelMist.material.opacity = attemptIdx === 2 ? 0.72 : 0.56;
    if (this.ariseGlowLight) {
      this.ariseGlowLight.intensity = attemptIdx === 2 ? 9.0 : 6.0;
    }
    particles?.spawnSparks(this.x, 1.5, this.z, attemptIdx === 2 ? 22 : 12, 0xb388ff);
    if (attemptIdx === 2) {
      // Brief lightning flicker around planted sword on attempt 2
      const lm = this.lightningMarks[0];
      lm.bolt.position.set(this.x + 0.5, 11, this.z + 0.8);
      lm.bolt.visible = true;
      lm.boltMat.opacity = 0.85;
      lm.timer = 0.42;
      lm.active = true;
      lm.struck = true;
      lm.hitApplied = true;
    }
    sound?.playBossTelegraph?.('slam');
    onShake?.(attemptIdx === 2 ? 0.48 : 0.28);
  }

  playAriseSuccessTransform(particles, sound, onShake) {
    this.isShadowForm = true;
    this.rig.applyShadowTransform(true);
    this.hazardRoot.visible = true;
    this.shadowPillar.position.set(this.x, 14, this.z);
    this.shadowPillar.material.opacity = 0.88;
    this.shadowPillar.visible = true;
    this.kneelMist.material.color.setHex(0x7c4dff);
    this.kneelMist.material.opacity = 0.85;
    if (this.ariseGlowLight) {
      this.ariseGlowLight.intensity = 14.0;
      this.ariseGlowLight.color.setHex(0xc084fc);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const lm = this.lightningMarks[i];
      lm.bolt.position.set(this.x + Math.cos(a) * 2.2, 11, this.z + Math.sin(a) * 2.2);
      lm.bolt.visible = true;
      lm.boltMat.opacity = 0.95;
      lm.timer = 0.85;
      lm.active = true;
      lm.struck = true;
      lm.hitApplied = true;
    }
    this.shockRingActive = true;
    this.shockRingRadius = 1.0;
    this.shockRingHit = true;
    this.shockRingMesh.material.color.setHex(0x9b5cff);
    this.shockRingMesh.position.set(this.x, 0.16, this.z);
    this.shockRingMesh.visible = true;
    particles?.spawnSparks(this.x, 1.8, this.z, 34, 0xc084fc);
    particles?.spawnDust(this.x, this.z, 22);
    sound?.playDemonExplosion?.(0.84, 0.98);
    onShake?.(0.82);
  }

  getCurrentAttackSpec() {
    const heavy = this.currentAttack === 'tempest' || this.currentAttack === 'lightning' || this.currentAttack === 'shadowStep';
    return { damage: heavy ? this.heavyDmg : this.lightDmg, shake: heavy ? 0.56 : 0.38 };
  }

  isPlayerInDangerWindow() {
    return this.state === 'ATTACK' || (this.state === 'TELEGRAPH' && this.stateTimer >= 0.32);
  }

  checkActiveAttackHit(px, pz, pad) {
    if (this.state !== 'ATTACK') return null;
    if (this.currentAttack === 'pierce' && !this.attackHitApplied && this.stateTimer <= 0.44) {
      if (pointInOrientedBox(px, pz, this.x, this.z, this.telegraphYaw, 3.2, 2.8, pad)) {
        return { damage: this.lightDmg };
      }
    } else if (this.currentAttack === 'shadowStep' && !this.attackHitApplied && this.stateTimer >= 0.04 && this.stateTimer <= 0.24) {
      if (pointInSector(px, pz, this.x, this.z, this.telegraphYaw, 6.2 + pad, 162)) {
        return { damage: this.heavyDmg };
      }
    }
    return null;
  }

  checkHazardDanger(px, pz, pad) {
    if (!this.hazardRoot.visible || this.state === 'KNEELING' || this.state === 'DEAD') return null;
    if (this.thrownSword.active) {
      const hitFlag = this.thrownSword.phase === 'out' ? this.thrownSword.hitOut : this.thrownSword.hitBack;
      if (!hitFlag && Math.hypot(px - this.thrownSword.x, pz - this.thrownSword.z) <= 1.75 + pad) {
        return { tag: `sword_${this.thrownSword.phase}`, damage: this.lightDmg, shake: 0.42 };
      }
    }
    if (this.state === 'ATTACK' && this.currentAttack === 'tempest') {
      if (this.tempestHitsDone < 3 && this.stateTimer >= 0.14 + this.tempestHitsDone * 0.22) {
        if (Math.hypot(px - this.x, pz - this.z) <= 4.3 + pad) {
          return { tag: `tempest_${this.tempestHitsDone}`, damage: Math.round(this.lightDmg * 0.72), shake: 0.32 };
        }
      }
    }
    if (this.shockRingActive && !this.shockRingHit) {
      if (pointOnExpandingRing(px, pz, this.shockRingMesh.position.x, this.shockRingMesh.position.z, this.shockRingRadius, 1.5, pad)) {
        return { tag: 'shockRing', damage: this.heavyDmg, shake: 0.56 };
      }
    }
    for (let i = 0; i < this.lightningMarks.length; i++) {
      const lm = this.lightningMarks[i];
      if (!lm.active || !lm.struck || lm.hitApplied) continue;
      if (Math.hypot(px - lm.x, pz - lm.z) <= 2.35 + pad * 0.5) {
        return { tag: `bolt_${i}`, damage: this.heavyDmg, shake: 0.5 };
      }
    }
    return null;
  }

  consumeHazardHit(tag) {
    if (tag === 'sword_out') this.thrownSword.hitOut = true;
    else if (tag === 'sword_back') this.thrownSword.hitBack = true;
    else if (tag === 'shockRing') this.shockRingHit = true;
    else if (tag && tag.startsWith('tempest_')) this.tempestHitsDone++;
    else if (tag && tag.startsWith('bolt_')) {
      const idx = Number(tag.slice(5));
      if (this.lightningMarks[idx]) this.lightningMarks[idx].hitApplied = true;
    }
  }

  triggerIntroRise(sound, onShake) {
    if (this.state !== 'INTRO_SEATED') return;
    this.state = 'INTRO_RISE';
    this.stateTimer = 0;
    sound?.playBossSpawnRoar?.(14);
    onShake?.(0.45);
  }

  takeDamage(amount) {
    if (this.state === 'INTRO_SEATED') {
      this.triggerIntroRise(null, null);
      return false;
    }
    if (this.state === 'INTRO_RISE' || this.state === 'KNEELING' || this.state === 'DEAD') {
      return false;
    }
    return super.takeDamage(amount);
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, _pillars, spawnDamageNumber, onPhase2) {
    this._tickCommon(simDt, rawDt, spawnDamageNumber);
    const tNow = performance.now() * 0.001;

    // Gentle living plume & cloak animation always runs
    for (let i = 0; i < this.rig.plumeStrands.length; i++) {
      const s = this.rig.plumeStrands[i];
      s.mesh.rotation.y = Math.sin(tNow * 3.8 + s.phase) * 0.07;
      s.mesh.rotation.x = Math.cos(tNow * 3.1 + s.phase) * 0.05;
    }
    for (let i = 0; i < this.rig.cloakStrips.length; i++) {
      const cs = this.rig.cloakStrips[i];
      cs.mesh.rotation.x = cs.baseRotX + Math.sin(tNow * 2.9 + cs.phase) * 0.09 + (this.state === 'ATTACK' ? 0.35 : 0);
    }

    // Update afterimages
    let anyHazard = this.kneelMist.visible || this.shadowPillar.visible;
    for (let i = 0; i < this.afterimages.length; i++) {
      const ai = this.afterimages[i];
      if (ai.life > 0) {
        ai.life = Math.max(0, ai.life - rawDt);
        ai.mat.opacity = ai.life * 1.4;
        if (ai.life === 0) ai.mesh.visible = false;
        else anyHazard = true;
      }
    }

    // Update shadow pillar fade
    if (this.shadowPillar.visible) {
      this.shadowPillar.material.opacity = Math.max(0, this.shadowPillar.material.opacity - rawDt * 0.42);
      this.shadowPillar.rotation.y += rawDt * 2.4;
      if (this.shadowPillar.material.opacity <= 0.01) this.shadowPillar.visible = false;
    }

    // Update shockwave ring
    if (this.shockRingActive) {
      anyHazard = true;
      this.shockRingRadius += 19.0 * rawDt;
      this.shockRingMesh.scale.set(this.shockRingRadius, this.shockRingRadius, 1);
      this.shockRingMesh.material.opacity = Math.max(0, 1 - this.shockRingRadius / 13.5);
      if (this.shockRingRadius >= 13.5) {
        this.shockRingActive = false;
        this.shockRingMesh.visible = false;
      }
    }

    // Update lightning marks & bolts
    for (let i = 0; i < this.lightningMarks.length; i++) {
      const lm = this.lightningMarks[i];
      if (!lm.active) continue;
      anyHazard = true;
      lm.timer -= rawDt;
      if (!lm.struck) {
        lm.mat.opacity = 0.55 + Math.sin(tNow * 24) * 0.28;
        if (lm.timer <= 0) {
          lm.struck = true;
          lm.timer = 0.34;
          lm.bolt.position.set(lm.x, 11, lm.z);
          lm.bolt.visible = true;
          lm.boltMat.opacity = 1.0;
          particles?.spawnSparks(lm.x, 1.0, lm.z, 10, 0xe08cff);
          sound?.playDemonExplosion?.(1.18, 0.72);
          onImpactShake?.(0.32);
        }
      } else {
        lm.boltMat.opacity = Math.max(0, lm.timer / 0.34);
        lm.mat.opacity = Math.max(0, lm.timer / 0.34) * 0.6;
        if (lm.timer <= 0) {
          lm.active = false;
          lm.mesh.visible = false;
          lm.bolt.visible = false;
        }
      }
    }

    // Update thrown spinning greatsword (Thao Túng Kiếm)
    if (this.thrownSword.active) {
      anyHazard = true;
      const ts = this.thrownSword;
      ts.mesh.rotation.z += rawDt * 18.0;
      if (ts.phase === 'out') {
        const step = 23.0 * simDt;
        ts.x += ts.dx * step;
        ts.z += ts.dz * step;
        ts.traveled += step;
        const c = this._clampHall(ts.x, ts.z);
        ts.x = c.x;
        ts.z = c.z;
        if (ts.traveled >= ts.maxDist) {
          ts.phase = 'pause';
          ts.pauseTimer = 0.28;
        }
      } else if (ts.phase === 'pause') {
        ts.pauseTimer -= simDt;
        if (ts.pauseTimer <= 0) ts.phase = 'back';
      } else {
        const rdx = this.x - ts.x;
        const rdz = this.z - ts.z;
        const rdist = Math.hypot(rdx, rdz);
        const step = 27.0 * simDt;
        if (rdist <= Math.max(1.25, step)) {
          ts.active = false;
          ts.mesh.visible = false;
          this.rig.handSword.visible = true;
          sound?.playParrySuccess?.();
        } else {
          ts.x += (rdx / rdist) * step;
          ts.z += (rdz / rdist) * step;
        }
      }
      ts.mesh.position.set(ts.x, 1.55, ts.z);
    }

    this.hazardRoot.visible = anyHazard;

    if (this.state === 'INTRO_SEATED') {
      this._animateSeated();
      if (playerPos.z <= IGRIS.hall.introTriggerZ) {
        this.triggerIntroRise(sound, onImpactShake);
      }
      return;
    }

    if (this.state === 'INTRO_RISE') {
      this.stateTimer += rawDt;
      const p = Math.min(1, this.stateTimer / 1.45);
      const ease = 1 - Math.pow(1 - p, 2);
      this.z = THREE.MathUtils.lerp(this.introStartZ, this.introEndZ, ease);
      const py = THREE.MathUtils.lerp(1.68, 0.0, ease);
      this.group.position.set(0, py, this.z);
      this._animateCombatPose('APPROACH', ease * 6);
      if (p >= 1) {
        this.state = 'IDLE';
        this.stateTimer = 0.25;
        this.shockRingActive = true;
        this.shockRingRadius = 1.0;
        this.shockRingHit = true; // visual only intro shockwave
        this.shockRingMesh.material.color.setHex(0xff2244);
        this.shockRingMesh.position.set(this.x, 0.16, this.z);
        this.shockRingMesh.visible = true;
        this.hazardRoot.visible = true;
        onImpactShake?.(0.55);
      }
      return;
    }

    if (this.state === 'KNEELING') {
      this._animateKneeling();
      return;
    }
    if (this.state === 'DEAD') return;

    // Phase 2 trigger at <50% HP
    if (this.phase === 1 && this.hp <= this.maxHp * IGRIS.boss.phase2Threshold) {
      this.phase = 2;
      this.rig.mats.edgeGlowMat.color.setHex(0xc084fc);
      onPhase2?.();
    }

    this.stateTimer += simDt;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angToPlayer = Math.atan2(dx, dz);
    const spdMul = (this.phase === 2 ? 1.18 : 1.0) * (1 - this.slowFactor * 0.45);

    if (this.state === 'STUNNED') {
      this.stunTimer -= simDt;
      this._animateCombatPose('STUNNED', this.stateTimer * 10);
      if (this.stunTimer <= 0) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    } else if (this.state === 'IDLE' || this.state === 'APPROACH') {
      this.yaw = dampAngle(this.yaw, angToPlayer, 7.0, simDt);
      if (dist <= 13.5 && this.stateTimer >= 0.35 && !this.thrownSword.active) {
        const seq = this.phase === 2
          ? ['pierce', 'shadowStep', 'throwSword', 'tempest', 'lightning', 'shadowStep']
          : this.attackOrder;
        this.currentAttack = seq[this.attackIdx % seq.length];
        this.attackIdx++;
        this.state = 'TELEGRAPH';
        this.stateTimer = 0;
        this.attackHitApplied = false;
        this.tempestHitsDone = 0;
        this.tempestSlamDone = false;

        if (this.currentAttack === 'shadowStep') {
          // Dissolve and blink right behind player!
          particles?.spawnSparks(this.x, 1.8, this.z, 14, 0xc084fc);
          const behindX = playerPos.x - Math.sin(playerPos.yaw || 0) * 3.1;
          const behindZ = playerPos.z - Math.cos(playerPos.yaw || 0) * 3.1;
          const clamped = this._clampHall(behindX, behindZ);
          this.x = clamped.x;
          this.z = clamped.z;
          this.telegraphYaw = Math.atan2(playerPos.x - this.x, playerPos.z - this.z);
          this.yaw = this.telegraphYaw;
          particles?.spawnSparks(this.x, 1.8, this.z, 16, 0xff2244);
        } else {
          this.telegraphYaw = angToPlayer;
        }
        this._showTelegraph(this.currentAttack, this.x, this.z, this.telegraphYaw);
        sound?.playBossTelegraph?.(this.currentAttack === 'lightning' ? 'slam' : 'charge');
      } else {
        this.state = 'APPROACH';
        const spd = IGRIS.boss.moveSpeed * spdMul;
        const c = this._clampHall(this.x + Math.sin(this.yaw) * spd * simDt, this.z + Math.cos(this.yaw) * spd * simDt);
        this.x = c.x;
        this.z = c.z;
        this.stepPhase += spd * simDt * 1.4;
      }
      this._animateCombatPose(this.state, this.stepPhase);
    } else if (this.state === 'TELEGRAPH') {
      const tDur = IGRIS.boss.telegraph[this.currentAttack] || 0.7;
      if (this.stateTimer >= tDur) {
        this.telegraphRoot.visible = false;
        this.state = 'ATTACK';
        this.stateTimer = 0;
        this.yaw = this.telegraphYaw;

        if (this.currentAttack === 'pierce') {
          this.dashStart.x = this.x;
          this.dashStart.z = this.z;
          const end = this._clampHall(this.x + Math.sin(this.telegraphYaw) * 16.5, this.z + Math.cos(this.telegraphYaw) * 16.5);
          this.dashEnd = end;
          this.afterimageCooldown = 0;
          sound?.playBossCharge?.();
        } else if (this.currentAttack === 'throwSword') {
          const ts = this.thrownSword;
          ts.active = true;
          ts.phase = 'out';
          ts.hitOut = false;
          ts.hitBack = false;
          ts.traveled = 0;
          ts.x = this.x + Math.sin(this.telegraphYaw) * 1.6;
          ts.z = this.z + Math.cos(this.telegraphYaw) * 1.6;
          ts.dx = Math.sin(this.telegraphYaw);
          ts.dz = Math.cos(this.telegraphYaw);
          ts.mesh.visible = true;
          this.rig.handSword.visible = false;
          this.hazardRoot.visible = true;
          sound?.playBossSweep?.();
        } else if (this.currentAttack === 'tempest') {
          this.hazardRoot.visible = true;
          for (let i = 0; i < this.vortexRings.length; i++) {
            this.vortexRings[i].visible = true;
            this.vortexRings[i].position.set(this.x, 1.1 + i * 0.55, this.z);
          }
          sound?.playBossSweep?.();
        } else if (this.currentAttack === 'lightning') {
          this.hazardRoot.visible = true;
          this.shockRingActive = true;
          this.shockRingRadius = 1.0;
          this.shockRingHit = false;
          this.shockRingMesh.material.color.setHex(0xb05cff);
          this.shockRingMesh.position.set(this.x, 0.16, this.z);
          this.shockRingMesh.visible = true;
          const count = this.phase === 2 ? 6 : 4;
          for (let i = 0; i < count; i++) {
            const lm = this.lightningMarks[i];
            const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
            const r = i === 0 ? 0.5 : 4.0 + Math.random() * 4.5;
            const target = this._clampHall(playerPos.x + Math.cos(ang) * r, playerPos.z + Math.sin(ang) * r);
            lm.x = target.x;
            lm.z = target.z;
            lm.mesh.position.set(lm.x, 0.1, lm.z);
            lm.mesh.visible = true;
            lm.bolt.visible = false;
            lm.active = true;
            lm.struck = false;
            lm.hitApplied = false;
            lm.timer = 0.68 + i * 0.08;
          }
          sound?.playDemonExplosion?.(0.88, 0.86);
          onImpactShake?.(0.55);
        } else if (this.currentAttack === 'shadowStep') {
          sound?.playBossSweep?.();
          particles?.spawnSparks(this.x + Math.sin(this.telegraphYaw) * 2.5, 1.6, this.z + Math.cos(this.telegraphYaw) * 2.5, 18, 0xff2244);
          onImpactShake?.(0.46);
        }
      }
      this._animateCombatPose('TELEGRAPH', this.stateTimer);
    } else if (this.state === 'ATTACK') {
      if (this.currentAttack === 'pierce') {
        const p = Math.min(1, this.stateTimer / 0.36);
        const eased = 1 - Math.pow(1 - p, 2);
        this.x = THREE.MathUtils.lerp(this.dashStart.x, this.dashEnd.x, eased);
        this.z = THREE.MathUtils.lerp(this.dashStart.z, this.dashEnd.z, eased);
        this.afterimageCooldown -= simDt;
        if (this.afterimageCooldown <= 0) {
          this.afterimageCooldown = 0.075;
          const slot = this.afterimages.find((a) => a.life <= 0);
          if (slot) {
            slot.mesh.position.set(this.x, 1.6, this.z);
            slot.mesh.visible = true;
            slot.life = 0.35;
          }
        }
        if (this.stateTimer >= 0.48) {
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      } else if (this.currentAttack === 'tempest') {
        const p = Math.min(1, this.stateTimer / 0.92);
        this.yaw += simDt * 18.0;
        for (let i = 0; i < this.vortexRings.length; i++) {
          const vr = this.vortexRings[i];
          vr.position.set(this.x, 0.95 + i * 0.55, this.z);
          vr.rotation.z += simDt * (16 - i * 4);
        }
        if (p >= 0.72 && !this.tempestSlamDone) {
          this.tempestSlamDone = true;
          for (const vr of this.vortexRings) vr.visible = false;
          this.shockRingActive = true;
          this.shockRingRadius = 1.0;
          this.shockRingHit = false;
          this.shockRingMesh.material.color.setHex(0xff2244);
          this.shockRingMesh.position.set(this.x, 0.16, this.z);
          this.shockRingMesh.visible = true;
          sound?.playDemonExplosion?.(0.95, 0.88);
          onImpactShake?.(0.58);
        }
        if (this.stateTimer >= 0.98) {
          for (const vr of this.vortexRings) vr.visible = false;
          this.state = 'RECOVER';
          this.stateTimer = 0;
        }
      } else if (this.currentAttack === 'throwSword' && this.stateTimer >= 0.42) {
        this.state = 'RECOVER';
        this.stateTimer = 0;
      } else if (this.currentAttack === 'lightning' && this.stateTimer >= 0.52) {
        this.state = 'RECOVER';
        this.stateTimer = 0;
      } else if (this.currentAttack === 'shadowStep' && this.stateTimer >= 0.36) {
        this.state = 'RECOVER';
        this.stateTimer = 0;
      }
      this._animateCombatPose('ATTACK', this.stateTimer);
    } else if (this.state === 'RECOVER') {
      const recDur = IGRIS.boss.recovery[this.currentAttack] || 1.15;
      this._animateCombatPose('IDLE', tNow);
      if (this.stateTimer >= recDur) {
        this.state = 'IDLE';
        this.stateTimer = 0;
      }
    }

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  _animateSeated() {
    const r = this.rig;
    r.pelvis.position.y = 1.1;
    r.torso.rotation.set(0.08, 0, 0);
    r.head.rotation.set(0.24, 0, 0);
    r.leftLeg.rotation.x = -1.35;
    r.leftShin.rotation.x = 1.3;
    r.rightLeg.rotation.x = -1.35;
    r.rightShin.rotation.x = 1.3;
    r.rightArm.rotation.set(-0.65, 0, -0.25);
    r.rightElbow.rotation.x = -0.3;
    r.leftArm.rotation.set(-0.85, 0.25, 0.22);
    r.handSword.rotation.set(Math.PI * 0.85, 0, 0);
    this.group.rotation.y = 0;
  }

  _animateKneeling() {
    const r = this.rig;
    r.pelvis.position.y = 0.94;
    r.torso.rotation.set(0.38, 0, 0);
    r.head.rotation.set(0.35, 0, 0);
    r.leftLeg.rotation.x = -1.32;
    r.leftShin.rotation.x = 1.25;
    r.rightLeg.rotation.x = 0.65;
    r.rightShin.rotation.x = 1.25;
    // Right arm plunges Longsword of the King vertically straight into the stone floor!
    r.rightArm.rotation.set(-0.92, 0, -0.14);
    r.rightElbow.rotation.x = -0.12;
    r.handSword.rotation.set(Math.PI * 1.1, 0, 0);
    r.leftArm.rotation.set(-0.35, 0.25, 0.2);
  }

  _animateCombatPose(mode, phase) {
    const r = this.rig;
    r.pelvis.position.y = 1.62;
    r.leftShin.rotation.x = 0;
    r.rightShin.rotation.x = 0;
    r.handSword.rotation.set(Math.PI * 0.42, 0, 0);
    if (mode === 'APPROACH') {
      const sw = Math.sin(phase) * 0.48;
      r.leftLeg.rotation.x = sw;
      r.rightLeg.rotation.x = -sw;
      r.torso.rotation.set(0.16, sw * 0.12, 0);
      r.head.rotation.set(-0.08, 0, 0);
      r.rightArm.rotation.set(-0.42 + sw * 0.3, 0, -0.22);
      r.leftArm.rotation.set(0.18 - sw * 0.3, 0, 0.24);
    } else if (mode === 'TELEGRAPH') {
      r.leftLeg.rotation.x = 0.24;
      r.rightLeg.rotation.x = -0.24;
      r.torso.rotation.set(0.2, -0.45, 0);
      r.head.rotation.set(-0.1, 0.25, 0);
      r.rightArm.rotation.set(0.85, 0.2, -0.42);
      r.leftArm.rotation.set(-0.5, 0, 0.3);
    } else if (mode === 'ATTACK') {
      r.leftLeg.rotation.x = -0.42;
      r.rightLeg.rotation.x = 0.42;
      r.torso.rotation.set(0.32, 0.55, 0);
      r.head.rotation.set(-0.12, -0.2, 0);
      r.rightArm.rotation.set(-1.35, -0.15, -0.28);
      r.leftArm.rotation.set(0.22, 0, 0.36);
    } else if (mode === 'STUNNED') {
      const w = Math.sin(phase) * 0.18;
      r.torso.rotation.set(0.32, w, w * 0.5);
      r.head.rotation.set(0.25, 0, 0);
      r.rightArm.rotation.set(0.3, 0, -0.32);
      r.leftArm.rotation.set(0.3, 0, 0.32);
    } else {
      const b = Math.sin(phase * 2.2) * 0.04;
      r.leftLeg.rotation.x = 0.05;
      r.rightLeg.rotation.x = -0.05;
      r.torso.rotation.set(0.06, -0.14, 0);
      r.head.rotation.set(0.02 + b, 0.06, 0);
      r.rightArm.rotation.set(-0.32 + b, 0, -0.22);
      r.leftArm.rotation.set(0.14 + b, 0, 0.22);
    }
  }
}

export class IgrisShadowAlly {
  constructor(scene) {
    this.scene = scene;
    this.ownedDisposables = [];
    this.group = new THREE.Group();
    this.group.scale.setScalar(0.84);
    this.rig = buildIgrisVisualRig(this, true);
    this.group.add(this.rig.root);
    this.scene.add(this.group);

    this.x = -2.8;
    this.z = 2.0;
    this.yaw = 0;
    this.visible = false;
    this.group.visible = false;
    this.useStandard = true;

    this.guardMode = false;
    this.reviveTimer = 0;
    this.attackCooldown = 0.6;
    this.skillCycle = 0;
    this.attackAnimTimer = 0;
    this.stepPhase = 0;

    // Shadow ally boomerang sword + violet lightning bolt
    const poolMat = new THREE.MeshBasicMaterial({
      color: 0x7c4dff,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.ownedDisposables.push(poolMat);
    const poolGeo = new THREE.CircleGeometry(1.75, 24);
    poolGeo.rotateX(-Math.PI / 2);
    this.ownedDisposables.push(poolGeo);
    this.poolMesh = new THREE.Mesh(poolGeo, poolMat);
    this.poolMesh.visible = false;
    this.poolTimer = 0;
    this.scene.add(this.poolMesh);

    const boltGeo = new THREE.CylinderGeometry(0.14, 0.42, 16, 6);
    this.ownedDisposables.push(boltGeo);
    const boltMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    this.ownedDisposables.push(boltMat);
    this.boltMesh = new THREE.Mesh(boltGeo, boltMat);
    this.boltMesh.visible = false;
    this.boltTimer = 0;
    this.scene.add(this.boltMesh);

    this.thrownSword = createLongswordOfTheKing((g) => {
      this.ownedDisposables.push(g);
      return g;
    }, {
      armor: this.rig.mats.armorMat,
      under: this.rig.mats.underMat,
      edgeGlow: this.rig.mats.edgeGlowMat,
      bladeEdge: this.rig.mats.bladeEdgeMat,
    });
    this.thrownSword.rotation.x = Math.PI * 0.5;
    this.thrownSword.visible = false;
    this.scene.add(this.thrownSword);
    this.throwState = { active: false, t: 0, sx: 0, sz: 0, tx: 0, tz: 0, target: null, hit: false };
  }

  setVisible(v) {
    this.visible = Boolean(v);
    this.group.visible = this.visible && this.reviveTimer <= 0;
    if (!this.visible) {
      this.poolMesh.visible = false;
      this.boltMesh.visible = false;
      this.thrownSword.visible = false;
      this.throwState.active = false;
    }
  }

  setGraphicsQuality(preset) {
    this.useStandard = Boolean(preset.useStandardMaterial);
    this.rig.setQuality(this.useStandard);
  }

  spawnBehindPlayer(player) {
    const yaw = player.yaw || 0;
    this.x = player.x - Math.sin(yaw) * 2.8 - Math.cos(yaw) * 1.4;
    this.z = player.z - Math.cos(yaw) * 2.8 + Math.sin(yaw) * 1.4;
    this.yaw = yaw;
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.poolMesh.position.set(this.x, 0.06, this.z);
    this.poolMesh.visible = true;
    this.poolTimer = 0.55;
  }

  onBossHitNearby(damageRatio) {
    if (!this.visible || this.reviveTimer > 0) return;
    if (damageRatio >= 0.45) {
      this.reviveTimer = IGRIS.ally.reviveSeconds;
      this.group.visible = false;
      this.poolMesh.position.set(this.x, 0.06, this.z);
      this.poolMesh.visible = true;
      this.poolTimer = 0.6;
    }
  }

  update(simDt, rawDt, player, targets, lockedTarget, safePause, sound, particles, spawnDamageNumber) {
    if (!this.visible) return;
    const tNow = performance.now() * 0.001;

    if (this.poolTimer > 0) {
      this.poolTimer = Math.max(0, this.poolTimer - rawDt);
      this.poolMesh.material.opacity = (this.poolTimer / 0.6) * 0.72;
      if (this.poolTimer === 0) this.poolMesh.visible = false;
    }
    if (this.boltTimer > 0) {
      this.boltTimer = Math.max(0, this.boltTimer - rawDt);
      this.boltMesh.material.opacity = (this.boltTimer / 0.34) * 0.92;
      if (this.boltTimer === 0) this.boltMesh.visible = false;
    }

    if (this.reviveTimer > 0) {
      this.reviveTimer -= rawDt;
      if (this.reviveTimer <= 0) {
        this.reviveTimer = 0;
        this.spawnBehindPlayer(player);
        this.group.visible = true;
        particles?.spawnSparks(this.x, 1.4, this.z, this.useStandard ? 14 : 6, 0xc084fc);
      }
      return;
    }

    // Update ally boomerang sword
    if (this.throwState.active) {
      const ts = this.throwState;
      ts.t += simDt * 2.2;
      this.thrownSword.rotation.z += rawDt * 18;
      if (ts.t < 0.5) {
        const u = ts.t * 2;
        this.thrownSword.position.set(THREE.MathUtils.lerp(ts.sx, ts.tx, u), 1.4, THREE.MathUtils.lerp(ts.sz, ts.tz, u));
      } else {
        if (!ts.hit && ts.target && ts.target.state !== 'DEAD' && ts.target.state !== 'KNEELING') {
          ts.hit = true;
          const dmg = Math.max(12, Math.round(24 * (player.stageDamageMul || 1) * 0.72));
          ts.target.takeDamage?.(dmg, sound);
          spawnDamageNumber?.(ts.target.x, (ts.target.chestHeight || 2.2) + 0.4, ts.target.z, dmg, 'normal');
          particles?.spawnSparks(ts.target.x, 1.5, ts.target.z, this.useStandard ? 10 : 4, 0xc084fc);
        }
        const u = Math.min(1, (ts.t - 0.5) * 2);
        this.thrownSword.position.set(THREE.MathUtils.lerp(ts.tx, this.x, u), 1.4, THREE.MathUtils.lerp(ts.tz, this.z, u));
        if (ts.t >= 1.0) {
          ts.active = false;
          this.thrownSword.visible = false;
          this.rig.handSword.visible = true;
        }
      }
    }

    // Dissolve & teleport behind player if > 13m away
    const dp = Math.hypot(this.x - player.x, this.z - player.z);
    if (dp > IGRIS.ally.teleportDist) {
      this.spawnBehindPlayer(player);
      particles?.spawnSparks(this.x, 1.5, this.z, this.useStandard ? 12 : 5, 0x9b5cff);
    }

    // Gentle cape & crimson plume sway
    for (let i = 0; i < this.rig.plumeStrands.length; i++) {
      this.rig.plumeStrands[i].mesh.rotation.y = Math.sin(tNow * 3.8 + i) * 0.06;
    }
    for (let i = 0; i < this.rig.cloakStrips.length; i++) {
      this.rig.cloakStrips[i].mesh.rotation.x = this.rig.cloakStrips[i].baseRotX + Math.sin(tNow * 2.8 + i) * 0.08;
    }

    // Find prioritized target
    const arr = Array.isArray(targets) ? targets : (targets ? [targets] : []);
    let target = null;
    if (!safePause) {
      if (lockedTarget && lockedTarget.state !== 'DEAD' && lockedTarget.state !== 'KNEELING' && !lockedTarget.dissolving) {
        target = lockedTarget;
      } else {
        let bestD = Infinity;
        for (let i = 0; i < arr.length; i++) {
          const e = arr[i];
          if (!e || e.state === 'DEAD' || e.state === 'KNEELING' || e.dissolving) continue;
          const d = Math.hypot(e.x - this.x, e.z - this.z);
          if (d < bestD) {
            bestD = d;
            target = e;
          }
        }
      }
    }

    if (this.attackCooldown > 0) this.attackCooldown -= simDt;
    if (this.attackAnimTimer > 0) this.attackAnimTimer -= simDt;

    if (!target || safePause) {
      // Follow politely behind/beside player (kneel during safe NPC talk)
      const fy = player.yaw || 0;
      const goalX = player.x - Math.sin(fy) * 2.5 - Math.cos(fy) * 1.45;
      const goalZ = player.z - Math.cos(fy) * 2.5 + Math.sin(fy) * 1.45;
      const gd = Math.hypot(goalX - this.x, goalZ - this.z);
      if (gd > 0.35) {
        const spd = Math.min(8.5, gd * 4.2);
        this.x += ((goalX - this.x) / gd) * spd * simDt;
        this.z += ((goalZ - this.z) / gd) * spd * simDt;
        this.yaw = dampAngle(this.yaw, Math.atan2(goalX - this.x, goalZ - this.z), 8.5, simDt);
        this.stepPhase += spd * simDt * 1.8;
        this.rig.pelvis.position.y = 1.62;
        const sw = Math.sin(this.stepPhase) * 0.45;
        this.rig.leftLeg.rotation.x = sw;
        this.rig.rightLeg.rotation.x = -sw;
        this.rig.torso.rotation.set(0.1, 0, 0);
        this.rig.rightArm.rotation.set(-0.3, 0, -0.2);
      } else {
        this.yaw = dampAngle(this.yaw, fy, 6.0, simDt);
        if (safePause) {
          this.rig.pelvis.position.y = 0.96;
          this.rig.leftLeg.rotation.x = -1.25;
          this.rig.rightLeg.rotation.x = 0.65;
          this.rig.torso.rotation.set(0.32, 0, 0);
        } else {
          this.rig.pelvis.position.y = 1.62;
          this.rig.leftLeg.rotation.x = 0;
          this.rig.rightLeg.rotation.x = 0;
          this.rig.torso.rotation.set(0.05, 0, 0);
        }
      }
    } else {
      const dx = target.x - this.x;
      const dz = target.z - this.z;
      const dist = Math.hypot(dx, dz);
      this.yaw = dampAngle(this.yaw, Math.atan2(dx, dz), 10.5, simDt);
      if (dist > 3.6) {
        const spd = 8.8;
        this.x += (dx / dist) * spd * simDt;
        this.z += (dz / dist) * spd * simDt;
        this.stepPhase += spd * simDt * 1.9;
        this.rig.pelvis.position.y = 1.62;
        const sw = Math.sin(this.stepPhase) * 0.52;
        this.rig.leftLeg.rotation.x = sw;
        this.rig.rightLeg.rotation.x = -sw;
        this.rig.torso.rotation.set(0.16, 0, 0);
      } else if (this.attackCooldown <= 0) {
        this.skillCycle = (this.skillCycle + 1) % 3;
        this.attackCooldown = 1.95;
        this.attackAnimTimer = 0.34;
        const baseDmg = Math.max(12, Math.round(24 * (player.stageDamageMul || 1) * 0.58));
        if (this.skillCycle === 0) {
          // Dark-violet sword slash
          target.takeDamage?.(baseDmg, sound);
          spawnDamageNumber?.(target.x, (target.chestHeight || 2.2) + 0.35, target.z, baseDmg, 'normal');
          particles?.spawnSparks(target.x, 1.4, target.z, this.useStandard ? 9 : 4, 0xc084fc);
        } else if (this.skillCycle === 1 && !this.throwState.active) {
          // Thao Túng Kiếm
          this.throwState = { active: true, t: 0, sx: this.x, sz: this.z, tx: target.x, tz: target.z, target, hit: false };
          this.thrownSword.visible = true;
          this.rig.handSword.visible = false;
        } else {
          // Lôi Trảm Tím
          const lDmg = Math.round(baseDmg * 1.3);
          this.boltMesh.position.set(target.x, 8, target.z);
          this.boltMesh.visible = true;
          this.boltTimer = 0.34;
          target.takeDamage?.(lDmg, sound);
          spawnDamageNumber?.(target.x, (target.chestHeight || 2.2) + 0.55, target.z, lDmg, 'crit');
          particles?.spawnSparks(target.x, 1.5, target.z, this.useStandard ? 14 : 6, 0xd8b4fe);
        }
      }
      if (this.attackAnimTimer > 0) {
        this.rig.rightArm.rotation.set(-1.35, 0, -0.25);
        this.rig.torso.rotation.set(0.28, 0.35, 0);
      } else if (dist <= 3.6) {
        this.rig.rightArm.rotation.set(-0.35, 0, -0.2);
        this.rig.torso.rotation.set(0.08, -0.1, 0);
      }
    }

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
  }

  dispose() {
    this.scene.remove(this.group);
    this.scene.remove(this.poolMesh);
    this.scene.remove(this.boltMesh);
    this.scene.remove(this.thrownSword);
    for (let i = 0; i < this.ownedDisposables.length; i++) {
      this.ownedDisposables[i]?.dispose?.();
    }
    this.ownedDisposables.length = 0;
  }
}


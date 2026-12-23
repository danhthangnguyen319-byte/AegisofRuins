import * as THREE from 'three';
import { ARENA, BOSS, ENCOUNTER_FX, MINIONS, PLAYER, STAGES } from './config.js';
import { normalizeAngle, pointInSector, pointInOrientedBox, resolveCircleObstacles } from './combat.js';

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

    // Xung gầm chuyển pha 2 (chỉ để hiệu ứng, không gây sát thương)
    this.roarPulseScale = 0;

    // Juice & Stun
    this.stunTimer = 0;
    this.stunDuration = 1.5;
    this.flashTimer = 0;
    this.stepPhase = 0;
    this.lastStepSign = 1;
    this.parts = {};

    this._buildModel();
    this._buildMinionModels();
    this._buildTelegraphs();
    this._buildShockwave();
    this._buildPortal();
    this._buildContactShadow();

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.yaw;
    this.scene.add(this.group);
  }

  _regMat(stdOpts, lambertOpts, isCoreGlow = false) {
    const entry = createMatPair(stdOpts, lambertOpts);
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
    const p1Color = this.stageCfg?.id === 2 ? 0x2dd4bf : this.stageCfg?.id === 3 ? 0xc084fc : 0xffa62b;
    const p1Emissive = this.stageCfg?.id === 2 ? 0x0d9488 : this.stageCfg?.id === 3 ? 0x7e22ce : 0xd95800;
    const colorHex = isP2 ? 0xc81d4e : p1Color;
    const emissiveHex = isP2 ? 0x8b2cf5 : p1Emissive;
    const intensity = isP2 ? 2.9 : 2.2;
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
    if (this.telegraphBaseMat) {
      this.telegraphBaseMat.color.setHex(isP2 ? 0xd8a8ff : 0xffffff);
      this.telegraphLaneBaseMat.color.setHex(isP2 ? 0xd8a8ff : 0xffffff);
      this.telegraphFillMat.color.setHex(isP2 ? 0xc026d3 : 0xff3b2f);
      this.telegraphBorderMat.color.setHex(isP2 ? 0xe9b8ff : 0xffe8d2);
    }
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
      damage: base.damage !== undefined ? Math.max(1, Math.round(base.damage * dmgMul)) : undefined,
      slamDamage: base.slamDamage !== undefined ? Math.max(1, Math.round(base.slamDamage * dmgMul)) : undefined,
      waveDamage: base.waveDamage !== undefined ? Math.max(1, Math.round(base.waveDamage * dmgMul)) : undefined,
    };
  }

  getWaveDamage() {
    const dmgMul = this.stageCfg?.dmgMul ?? 1.0;
    return Math.max(1, Math.round(BOSS.attacks.slam.waveDamage * dmgMul));
  }

  _getTelegraphDuration() {
    const tMul = this.stageCfg?.telegraphMul ?? 1.0;
    if (this.entityType === 'melee') return MINIONS.melee.telegraphDuration * tMul;
    if (this.entityType === 'charger') return MINIONS.charger.telegraphDuration * tMul;
    return (this.phase === 2 ? BOSS.telegraphDuration.p2 : BOSS.telegraphDuration.p1) * tMul;
  }

  _getRecoverDuration() {
    const tMul = this.stageCfg?.telegraphMul ?? 1.0;
    if (this.entityType === 'melee') return MINIONS.melee.recoverDuration * Math.max(0.85, tMul);
    if (this.entityType === 'charger') return MINIONS.charger.recoverDuration * Math.max(0.85, tMul);
    return (this.phase === 2 ? BOSS.recoverDuration.p2 : BOSS.recoverDuration.p1) * Math.max(0.85, tMul);
  }

  spawnWave(stageIndex, waveIndex, x, z, yaw) {
    this.stageIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    this.stageCfg = STAGES[this.stageIndex];
    this.waveIndex = waveIndex;
    this.entityType = this.stageCfg.waves[waveIndex] || 'boss';
    this.isBoss = this.entityType === 'boss';

    if (this.entityType === 'melee') {
      const m = MINIONS.melee;
      this.name = m.name;
      this.maxHp = Math.max(20, Math.round(m.maxHp * this.stageCfg.hpMul));
      this.hitRadius = m.hitRadius;
      this.chestHeight = m.chestHeight;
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
      this.rewardCoins = c.rewardCoins;
      this.attackOrder = ['charge'];
      this.currentAttack = 'charge';
      this.activeBody = this.chargerGroup;
      this.contactShadow.scale.set(0.46, 1, 0.46);
    } else {
      this.name = this.stageCfg.bossName;
      this.maxHp = this.stageCfg.bossMaxHp;
      this.hitRadius = BOSS.hitRadius;
      this.chestHeight = BOSS.chestHeight;
      this.rewardCoins = MINIONS.bossRewardCoins;
      this.attackOrder = ['sweep', 'charge', 'slam'];
      this.currentAttack = 'sweep';
      this.activeBody = this.bodyGroup;
      this.contactShadow.scale.set(1, 1, 1);
    }

    this.bodyGroup.visible = this.isBoss;
    this.meleeGroup.visible = this.entityType === 'melee';
    this.chargerGroup.visible = this.entityType === 'charger';
    this.bodyGroup.scale.set(1, 1, 1);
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
    this.roarMesh.visible = false;
    this.roarPulseScale = 0;
    this.stunTimer = 0;
    this.stunDuration = 1.5;
    this.flashTimer = 0;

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
    this.waveActive = false;
    this.waveMesh.visible = false;
    this.waveBand.visible = false;
    sound?.playDissolve?.();
    particles?.spawnSparks(this.x, this.chestHeight * 0.75, this.z, this.isBoss ? 28 : 16, 0xbae6fd);
    particles?.spawnDust(this.x, this.z, this.isBoss ? 14 : 8);
  }

  updateDissolve(rawDt, particles) {
    if (!this.dissolving) return false;
    this.dissolveTimer += rawDt;
    const p = Math.min(1, this.dissolveTimer / ENCOUNTER_FX.dissolveDuration);
    const shrink = Math.max(0.01, 1 - p * p);
    this.activeBody.scale.set(shrink, shrink * (1 + p * 0.25), shrink);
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
    this.attackHitApplied = true;
    this.chainRemaining = 0;
    this.triggerFlash(0.14);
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
      this.waveActive = false;
      this.waveMesh.visible = false;
      this.waveBand.visible = false;
      this.chainRemaining = 0;
      this.roarPulseScale = 1.0;
      this.roarMesh.visible = true;
      this._applyCorePalette();
      sound?.playPhase2Roar();
      onPhase2?.();
    }
    return true;
  }

  _pickNextAttack() {
    const id = this.attackOrder[this.attackCursor % this.attackOrder.length];
    this.attackCursor++;
    return id;
  }

  _showTelegraph(attackId) {
    this.telegraphRoot.visible = true;
    this.telegraphOrigin.x = this.x;
    this.telegraphOrigin.z = this.z;
    this.telegraphYaw = this.yaw;

    this.telegraphRoot.position.set(this.x, 0, this.z);
    this.telegraphRoot.rotation.y = this.yaw;

    this.sectorGroup.visible = attackId === 'sweep';
    this.laneGroup.visible = attackId === 'charge';
    this.slamGroup.visible = attackId === 'slam';

    const spec = this.getCurrentAttackSpec();
    if (attackId === 'sweep' && spec) {
      const s = spec.radius / BOSS.attacks.sweep.radius;
      this.sectorGroup.scale.set(s, 1, s);
      this.sectorFill.scale.set(0.01, 1, 0.01);
    }
    if (attackId === 'charge' && spec) {
      const sx = spec.width / BOSS.attacks.charge.width;
      const sz = spec.length / BOSS.attacks.charge.length;
      this.laneGroup.scale.set(sx, 1, sz);
      this.laneFill.scale.set(1, 1, 0.01);
    }
    if (attackId === 'slam') {
      this.slamGroup.scale.set(1, 1, 1);
      this.slamFill.scale.set(0.01, 1, 0.01);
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
    this.parts.rightArm.rotation.set(-0.22, 0, -0.14);
    this.parts.leftArm.rotation.set(0.1 + Math.sin(t) * 0.04, 0, 0.14);
  }

  update(simDt, rawDt, playerPos, sound, particles, onImpactShake, pillars = null) {
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - rawDt);
      if (this.flashTimer === 0) this._applyFlashVisual(false);
    }

    this.parts.core.rotation.y += simDt * (this.phase === 2 ? 3.2 : 1.4);
    this.parts.core.rotation.x += simDt * 0.8;
    if (this.parts.coreRingOuter) this.parts.coreRingOuter.rotation.z += simDt * (this.phase === 2 ? 2.4 : 0.9);
    if (this.parts.coreRingInner) this.parts.coreRingInner.rotation.z -= simDt * (this.phase === 2 ? 3.1 : 1.35);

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

    // Xung gầm chuyển pha 2
    if (this.roarMesh.visible) {
      this.roarPulseScale += rawDt * 22;
      this.roarMesh.position.set(this.x, 1.8, this.z);
      this.roarMesh.scale.set(this.roarPulseScale, 1, this.roarPulseScale);
      this.roarMat.opacity = Math.max(0, 0.9 - this.roarPulseScale / 18);
      if (this.roarPulseScale >= 16) this.roarMesh.visible = false;
    }

    this.stateTimer += simDt;
    const isP2 = this.phase === 2;
    const dx = playerPos.x - this.x;
    const dz = playerPos.z - this.z;
    const dist = Math.hypot(dx, dz);
    const angleToPlayer = Math.atan2(dx, dz);

    if (this.state === 'DEAD') {
      return;
    }

    const sMul = this.stageCfg?.speedMul ?? 1.0;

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
      this.yaw = dampAngle(this.yaw, angleToPlayer, 4.0, simDt);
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
      const turnSpd = this.isBoss
        ? (isP2 ? BOSS.turnSpeed.p2 : BOSS.turnSpeed.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.turnSpeed : MINIONS.charger.turnSpeed);
      this.yaw = dampAngle(this.yaw, angleToPlayer, turnSpd, simDt);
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
      const turnSpd = this.isBoss
        ? (isP2 ? BOSS.turnSpeed.p2 : BOSS.turnSpeed.p1)
        : (this.entityType === 'melee' ? MINIONS.melee.turnSpeed : MINIONS.charger.turnSpeed);
      this.yaw = dampAngle(this.yaw, angleToPlayer, turnSpd, simDt);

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
        this._showTelegraph(this.currentAttack);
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
        this._showTelegraph(this.currentAttack);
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
      if (this.currentAttack === 'sweep') {
        torso.rotation.set(0.05, -1.05 * p, 0);
        rightArm.rotation.set(-1.35 * p, -0.45 * p, -0.95 * p);
        leftArm.rotation.set(-0.4 * p, 0.3, 0.2);
      } else if (this.currentAttack === 'charge') {
        torso.rotation.set(0.45 * p, 0, 0);
        torso.position.y = 2.5 - 0.38 * p;
        rightArm.rotation.set(0.95 * p, 0, -0.35);
        leftArm.rotation.set(0.65 * p, 0, 0.3);
      } else if (this.currentAttack === 'slam') {
        torso.rotation.set(-0.35 * p, 0, 0);
        rightArm.rotation.set(-2.55 * p, 0, -0.1);
        leftArm.rotation.set(-2.25 * p, 0, 0.18);
      }
    } else if (this.state === 'ATTACK') {
      const spec = BOSS.attacks[this.currentAttack];
      const p = Math.min(1, this.stateTimer / spec.duration);
      if (this.currentAttack === 'sweep') {
        const swing = THREE.MathUtils.lerp(-1.05, 1.35, Math.min(1, p * 1.45));
        torso.rotation.set(0.18, swing, 0);
        rightArm.rotation.set(-1.42, swing * 0.4, -1.1);
      } else if (this.currentAttack === 'charge') {
        torso.rotation.set(0.55, 0, 0);
        torso.position.y = 2.15;
        rightArm.rotation.set(-0.7, 0.2, -0.95);
        leftArm.rotation.set(0.6, 0, 0.35);
      } else if (this.currentAttack === 'slam') {
        const smash = Math.min(1, this.stateTimer / spec.impactTime);
        torso.rotation.set(THREE.MathUtils.lerp(-0.35, 0.62, smash), 0, 0);
        rightArm.rotation.set(THREE.MathUtils.lerp(-2.55, -0.25, smash), 0, -0.05);
        leftArm.rotation.set(THREE.MathUtils.lerp(-2.25, -0.15, smash), 0, 0.1);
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

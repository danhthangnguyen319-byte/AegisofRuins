import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  ARENA,
  BOSS,
  CAMERA,
  ENCOUNTER_FX,
  GRAPHICS,
  HOTBAR_SLOTS,
  JUICE,
  PLAYER,
  STAGES,
  STATS_CONFIG,
  computePlayerStats,
  detectDefaultGraphicsQuality,
  isTouchDevice,
  loadProgress,
  saveProgress,
  totalSpentStatPoints,
} from './config.js';
import { Player } from './player.js';
import { Boss } from './boss.js';
import { CombatSystem, DebrisPool, ParticlePool, SoundEngine, VfxPool } from './combat.js';

// ===== DOM refs =====
const canvas = document.getElementById('game-canvas');
const coinCountEl = document.getElementById('coin-count');
const btnStats = document.getElementById('btn-stats');
const statsBadgeDot = document.getElementById('stats-badge-dot');
const btnGraphics = document.getElementById('btn-graphics');
const btnAudio = document.getElementById('btn-audio');
const btnPause = document.getElementById('btn-pause');
const iconAudioOn = document.getElementById('icon-audio-on');
const iconAudioOff = document.getElementById('icon-audio-off');
const btnStart = document.getElementById('btn-start');
const btnRetry = document.getElementById('btn-retry');
const btnEndStats = document.getElementById('btn-end-stats');
const screenTitle = document.getElementById('screen-title');
const screenEnd = document.getElementById('screen-end');
const endSub = document.getElementById('end-sub');
const endTitle = document.getElementById('end-title');
const statTimeLabel = document.getElementById('stat-time-label');
const statTime = document.getElementById('stat-time');
const statDamage = document.getElementById('stat-damage');
const statDodges = document.getElementById('stat-dodges');

const statsModal = document.getElementById('stats-modal');
const statsCoinsEl = document.getElementById('stats-coins');
const statsListEl = document.getElementById('stats-list');
const btnStatsReset = document.getElementById('btn-stats-reset');
const btnStatsClose = document.getElementById('btn-stats-close');

const pauseModal = document.getElementById('pause-modal');
const btnPauseGraphics = document.getElementById('btn-pause-graphics');
const btnPauseAudio = document.getElementById('btn-pause-audio');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseResume = document.getElementById('btn-pause-resume');

const hotbarButtons = Array.from(document.querySelectorAll('#hotbar-dock .hotbar-slot'));
const hotbarSlotSkill = document.getElementById('hotbar-slot-skill');
const hotbarSkillCdBg = document.getElementById('hotbar-skill-cd-bg');
const hotbarSkillCdText = document.getElementById('hotbar-skill-cd-text');

const stageClearModal = document.getElementById('stage-clear-modal');
const clearStageSub = document.getElementById('clear-stage-sub');
const clearTitle = document.getElementById('clear-title');
const btnClearStats = document.getElementById('btn-clear-stats');
const btnNextStage = document.getElementById('btn-next-stage');

const bossHudEl = document.getElementById('boss-hud');
const stageProgressPillEl = document.getElementById('stage-progress-pill');
const bossNameEl = document.getElementById('boss-name');
const bossHpNumEl = document.getElementById('boss-hp-num');
const bossBarTrackEl = document.getElementById('boss-bar-track');
const bossHpFillEl = document.getElementById('boss-hp-fill');
const bossHpLagEl = document.getElementById('boss-hp-lag');

const playerHpNumEl = document.getElementById('player-hp-num');
const playerHpFillEl = document.getElementById('player-hp-fill');
const playerHpLagEl = document.getElementById('player-hp-lag');
const playerStaminaNumEl = document.getElementById('player-stamina-num');
const playerStaminaTrackEl = document.getElementById('player-stamina-track');
const playerStaminaFillEl = document.getElementById('player-stamina-fill');
const buffIndicatorEl = document.getElementById('buff-indicator');
const lockReticleEl = document.getElementById('lock-reticle');
const lowHpVignetteEl = document.getElementById('low-hp-vignette');
const dodgeVignetteEl = document.getElementById('dodge-vignette');
const calloutBannerEl = document.getElementById('callout-banner');
const damageLayerEl = document.getElementById('damage-layer');

const deskSlotLock = document.getElementById('desk-slot-lock');
const deskLockState = document.getElementById('desk-lock-state');
const deskSlotParry = document.getElementById('desk-slot-parry');
const deskParryCdBg = document.getElementById('desk-parry-cd-bg');
const deskParryTimer = document.getElementById('desk-parry-timer');
const deskSlotDash = document.getElementById('desk-slot-dash');
const deskSlotSkill = document.getElementById('desk-slot-skill');
const deskDashCdBg = document.getElementById('desk-dash-cd-bg');
const deskSkillCdBg = document.getElementById('desk-skill-cd-bg');
const deskDashTimer = document.getElementById('desk-dash-timer');
const deskSkillTimer = document.getElementById('desk-skill-timer');
const deskComboPips = Array.from(document.querySelectorAll('#desk-combo-pips .pip'));

const touchLayer = document.getElementById('touch-layer');
const cameraSwipeZone = document.getElementById('camera-swipe-zone');
const joystickZone = document.getElementById('joystick-zone');
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
const btnLock = document.getElementById('btn-lock');
const btnAttack = document.getElementById('btn-attack');
const btnParry = document.getElementById('btn-parry');
const btnDash = document.getElementById('btn-dash');
const btnSkill = document.getElementById('btn-skill');
const parryRingFg = document.getElementById('parry-ring-fg');
const dashRingFg = document.getElementById('dash-ring-fg');
const skillRingFg = document.getElementById('skill-ring-fg');
const touchSkillTimer = document.getElementById('touch-skill-timer');
const touchComboPips = Array.from(document.querySelectorAll('#touch-combo-pips .pip'));
const RING_CIRCUMFERENCE = 2 * Math.PI * 29;

const touchMode = isTouchDevice();
if (touchMode) {
  document.body.classList.add('is-touch');
}

bossNameEl.textContent = STAGES[0].bossName;

// ===== Khởi tạo 1 WebGL context duy nhất (tránh probe context gây lỗi trên GPU/driver cũ) =====
function acquireWebGLContext(targetCanvas) {
  const attempts = [
    ['webgl2', { alpha: false, depth: true, stencil: false, antialias: true, powerPreference: 'default', failIfMajorPerformanceCaveat: false }],
    ['webgl2', { alpha: false, depth: true, stencil: false, antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false }],
    ['webgl', { alpha: false, depth: true, stencil: false, antialias: true, powerPreference: 'default', failIfMajorPerformanceCaveat: false }],
    ['webgl', { alpha: false, depth: true, stencil: false, antialias: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false }],
    ['experimental-webgl', { alpha: false, depth: true, stencil: false, antialias: false }],
  ];
  for (const [kind, attrs] of attempts) {
    try {
      const ctx = targetCanvas.getContext(kind, attrs);
      if (ctx && !ctx.isContextLost()) {
        return { ctx, kind, antialias: Boolean(attrs.antialias) };
      }
    } catch {
      // Thử chế độ dự phòng tiếp theo
    }
  }
  return null;
}

function detectSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function showWebGLUnavailable() {
  const notice = document.createElement('p');
  notice.style.cssText = 'max-width:420px;margin:8px auto 0;text-align:center;font-size:14px;line-height:1.5;color:#f4ecdf;opacity:0.9;';
  notice.textContent = 'Trình duyệt hoặc GPU hiện tại không thể khởi tạo WebGL. Vui lòng bật tăng tốc phần cứng (Hardware Acceleration) hoặc mở bằng Chrome/Safari phiên bản mới hơn.';
  btnStart.disabled = true;
  btnStart.textContent = 'Không hỗ trợ WebGL';
  btnStart.style.opacity = '0.6';
  btnStart.style.cursor = 'not-allowed';
  btnStart.parentElement?.appendChild(notice);
  throw new Error('WebGL context unavailable');
}

const acquiredGl = acquireWebGLContext(canvas);
if (!acquiredGl) {
  showWebGLUnavailable();
}

const isSoftwareGl = detectSoftwareRenderer(acquiredGl.ctx);

// ===== Khởi tạo Renderer & Scene =====
const renderer = new THREE.WebGLRenderer({
  canvas,
  context: acquiredGl.ctx,
  antialias: acquiredGl.antialias && !isSoftwareGl,
  powerPreference: 'default',
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const SUN_DIR = new THREE.Vector3(0.42, 0.72, -0.55).normalize();
const SKY_P1 = {
  top: new THREE.Color(0x215b9c),
  mid: new THREE.Color(0x619ed4),
  horizon: new THREE.Color(0xd0e3f4),
  bottom: new THREE.Color(0x7c93aa),
  cloud: new THREE.Color(0xf2f7fc),
  fog: new THREE.Color(0xc2d8ec),
  bg: new THREE.Color(0x619ed4),
};
const SKY_P2 = {
  top: new THREE.Color(0x1b2f45),
  mid: new THREE.Color(0x435b73),
  horizon: new THREE.Color(0x90a8bd),
  bottom: new THREE.Color(0x526476),
  cloud: new THREE.Color(0xb8c8d8),
  fog: new THREE.Color(0x8299ae),
  bg: new THREE.Color(0x435b73),
};
const _tmpColor = new THREE.Color();

const scene = new THREE.Scene();
scene.background = SKY_P1.bg.clone();
const fog = new THREE.FogExp2(SKY_P1.fog.getHex(), GRAPHICS.HIGH.fogDensity);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(CAMERA.fovNormal, window.innerWidth / window.innerHeight, 0.25, 220);

// Môi trường phản xạ vòm trời trưa nướng 1 lần duy nhất khi bật mức đồ họa Cao (giải phóng scene tạm ngay)
let bakedHighEnvMap = null;
function getHighEnvMap() {
  if (bakedHighEnvMap) return bakedHighEnvMap;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 16, 12);
    const domeMat = new THREE.MeshBasicMaterial({
      color: 0x6ea6dc,
      side: THREE.BackSide,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    envScene.add(dome);

    const horizonGeo = new THREE.CylinderGeometry(18, 18, 8, 16, 1, true);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0xdbe9f6, side: THREE.BackSide });
    const horizon = new THREE.Mesh(horizonGeo, horizonMat);
    horizon.position.y = -2;
    envScene.add(horizon);

    const groundGeo = new THREE.CircleGeometry(18, 16);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshBasicMaterial({ color: 0x5c6674 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -6;
    envScene.add(ground);

    const sunGeo = new THREE.SphereGeometry(2.2, 10, 8);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.copy(SUN_DIR).multiplyScalar(14);
    envScene.add(sun);

    bakedHighEnvMap = pmrem.fromScene(envScene, 0.035).texture;
    pmrem.dispose();
    domeGeo.dispose();
    domeMat.dispose();
    horizonGeo.dispose();
    horizonMat.dispose();
    groundGeo.dispose();
    groundMat.dispose();
    sunGeo.dispose();
    sunMat.dispose();
  } catch {
    bakedHighEnvMap = null;
  }
  return bakedHighEnvMap;
}

// ===== Ánh sáng ban ngày giữa trưa trong trẻo (cân bằng cùng IBL tĩnh để đá xám không bị cháy sáng) =====
const hemiLight = new THREE.HemisphereLight(0xb5d9ff, 0x3b4452, 0.62);
hemiLight.position.set(0, 42, 0);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff4db, 1.62);
keyLight.position.set(16, 36, 12);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(GRAPHICS.HIGH.shadowMapSize, GRAPHICS.HIGH.shadowMapSize);
keyLight.shadow.camera.near = 12;
keyLight.shadow.camera.far = 68;
keyLight.shadow.camera.left = -20.5;
keyLight.shadow.camera.right = 20.5;
keyLight.shadow.camera.top = 20.5;
keyLight.shadow.camera.bottom = -20.5;
keyLight.shadow.bias = -0.00035;
keyLight.shadow.normalBias = 0.025;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0xd4e8ff, 0.68);
rimLight.position.set(-18, 16, -16);
rimLight.castShadow = false;
scene.add(rimLight);

// ===== Texture đá cổ xám mát thủ tục (512x512 PBR cho Cao, 256x256 gọn nhẹ cho Thấp) =====
function createArenaTextures(size, buildPbrMaps) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  let bCtx = null;
  let rCtx = null;
  let mCtx = null;
  let bumpCanvas = null;
  let roughCanvas = null;
  let metalCanvas = null;

  if (buildPbrMaps) {
    bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    bCtx = bumpCanvas.getContext('2d');
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    rCtx = roughCanvas.getContext('2d');
    rCtx.fillStyle = '#d7d7d7'; // đá nhám ~0.84
    rCtx.fillRect(0, 0, size, size);

    metalCanvas = document.createElement('canvas');
    metalCanvas.width = size;
    metalCanvas.height = size;
    mCtx = metalCanvas.getContext('2d');
    mCtx.fillStyle = '#101010'; // đá gần như không kim loại ~0.06
    mCtx.fillRect(0, 0, size, size);
  }

  const s = size / 512;
  const cx = size / 2;
  const cy = size / 2;

  // Nền đá xám lạnh sắc độ trung tính đậm vừa phải để giữ chi tiết vân đá dưới nắng trưa
  ctx.fillStyle = '#6c7684';
  ctx.fillRect(0, 0, size, size);

  // Mảng đá biến sắc tinh tế theo từng ô vòng đồng tâm
  const bandRadii = [248, 224, 178, 128, 78, 36];
  for (let i = 0; i < bandRadii.length - 1; i++) {
    const outerR = bandRadii[i] * s;
    const innerR = bandRadii[i + 1] * s;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 99, 114, 0.42)' : 'rgba(128, 138, 152, 0.28)';
    ctx.fill();
  }

  // Nhiễu hạt đá mịn tự nhiên
  const specks = buildPbrMaps ? 4200 : 1200;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < specks; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = (1.2 + rand() * 4.2) * s;
    const v = 86 + Math.floor(rand() * 52);
    ctx.fillStyle = `rgba(${v - 4}, ${v + 1}, ${v + 9}, 0.28)`;
    ctx.fillRect(x, y, w, w);

    if (bCtx) {
      const bv = 96 + Math.floor(rand() * 68);
      bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.36)`;
      bCtx.fillRect(x, y, w, w);
    }
    if (rCtx && i % 3 === 0) {
      const rv = 192 + Math.floor(rand() * 48);
      rCtx.fillStyle = `rgba(${rv}, ${rv}, ${rv}, 0.3)`;
      rCtx.fillRect(x, y, w * 1.4, w * 1.4);
    }
  }

  // Các vòng tròn đồng tâm khắc đá + khảm đồng/bạc bóng loáng
  for (let i = 0; i < bandRadii.length; i++) {
    const r = bandRadii[i] * s;
    const isInlay = i === 1 || i === 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isInlay ? 'rgba(218, 178, 92, 0.88)' : 'rgba(62, 70, 82, 0.68)';
    ctx.lineWidth = (i === 0 ? 6 : isInlay ? 4.2 : 2.6) * s;
    ctx.stroke();

    if (bCtx) {
      bCtx.beginPath();
      bCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bCtx.strokeStyle = isInlay ? '#b0b0b0' : '#323232';
      bCtx.lineWidth = (isInlay ? 4.5 : 3.2) * s;
      bCtx.stroke();
    }
    if (isInlay && rCtx && mCtx) {
      rCtx.beginPath();
      rCtx.arc(cx, cy, r, 0, Math.PI * 2);
      rCtx.strokeStyle = '#383838'; // đồng/bạc bóng mượt ~0.22
      rCtx.lineWidth = 5 * s;
      rCtx.stroke();

      mCtx.beginPath();
      mCtx.arc(cx, cy, r, 0, Math.PI * 2);
      mCtx.strokeStyle = '#d8d8d8'; // kim loại cao ~0.85
      mCtx.lineWidth = 5 * s;
      mCtx.stroke();
    }
  }

  // Đường mạch gạch hướng tâm
  const spokes = 16;
  for (let i = 0; i < spokes; i++) {
    const ang = (i / spokes) * Math.PI * 2;
    const x1 = cx + Math.cos(ang) * 36 * s;
    const y1 = cy + Math.sin(ang) * 36 * s;
    const x2 = cx + Math.cos(ang) * 248 * s;
    const y2 = cy + Math.sin(ang) * 248 * s;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = i % 4 === 0 ? 'rgba(202, 212, 224, 0.56)' : 'rgba(60, 68, 80, 0.58)';
    ctx.lineWidth = (i % 4 === 0 ? 3.2 : 2.1) * s;
    ctx.stroke();

    if (bCtx) {
      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.lineTo(x2, y2);
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 2.6 * s;
      bCtx.stroke();
    }
    if (i % 4 === 0 && rCtx && mCtx) {
      rCtx.beginPath();
      rCtx.moveTo(x1, y1);
      rCtx.lineTo(x2, y2);
      rCtx.strokeStyle = '#4a4a4a';
      rCtx.lineWidth = 3.4 * s;
      rCtx.stroke();

      mCtx.beginPath();
      mCtx.moveTo(x1, y1);
      mCtx.lineTo(x2, y2);
      mCtx.strokeStyle = '#c8c8c8';
      mCtx.lineWidth = 3.4 * s;
      mCtx.stroke();
    }
  }

  // Chữ cổ ngữ khảm đồng/bạc quanh vòng giữa
  const drawRunes = (c, stroke, width) => {
    c.save();
    c.translate(cx, cy);
    c.strokeStyle = stroke;
    c.lineWidth = width * s;
    const runes = 24;
    for (let i = 0; i < runes; i++) {
      c.save();
      c.rotate((i / runes) * Math.PI * 2);
      c.beginPath();
      c.moveTo(0, -161 * s);
      c.lineTo(0, -143 * s);
      if (i % 2 === 0) {
        c.moveTo(-6 * s, -154 * s);
        c.lineTo(6 * s, -150 * s);
      } else {
        c.moveTo(-5.5 * s, -146 * s);
        c.lineTo(0, -159 * s);
        c.lineTo(5.5 * s, -146 * s);
      }
      c.stroke();
      c.restore();
    }
    c.restore();
  };
  drawRunes(ctx, 'rgba(222, 184, 96, 0.72)', 2.4);
  if (rCtx && mCtx) {
    drawRunes(rCtx, '#3c3c3c', 3.0);
    drawRunes(mCtx, '#d6d6d6', 3.0);
  }

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = buildPbrMaps ? maxAniso : 1;

  if (!buildPbrMaps) {
    return { colorTex, bumpTex: null, roughnessTex: null, metalnessTex: null };
  }

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = maxAniso;
  const roughnessTex = new THREE.CanvasTexture(roughCanvas);
  roughnessTex.anisotropy = maxAniso;
  const metalnessTex = new THREE.CanvasTexture(metalCanvas);
  metalnessTex.anisotropy = maxAniso;

  return { colorTex, bumpTex, roughnessTex, metalnessTex };
}

function createRadialGlowTexture(size, stops) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// ===== Dựng bầu trời ban ngày giữa trưa & Đấu trường đá xám cổ =====
const arenaMaterialEntries = [];
const floatingRocks = [];
const pillars = [];
const sunbeams = [];
let rimGlowMat = null;
let skyUniforms = null;
let sunFlareGroup = null;
let distantRuinsMesh = null;
let dustPoints = null;
let dustVelocities = null;
let skyStormBlend = 0;

function regArenaMat(stdOpts, lambertOpts) {
  const entry = {
    std: new THREE.MeshStandardMaterial(stdOpts),
    low: new THREE.MeshLambertMaterial(lambertOpts),
  };
  arenaMaterialEntries.push(entry);
  return entry;
}

function buildSkyDome() {
  const skyGeo = new THREE.SphereGeometry(142, 28, 18);
  skyUniforms = {
    topColor: { value: SKY_P1.top.clone() },
    midColor: { value: SKY_P1.mid.clone() },
    horizonColor: { value: SKY_P1.horizon.clone() },
    bottomColor: { value: SKY_P1.bottom.clone() },
    cloudColor: { value: SKY_P1.cloud.clone() },
    sunDir: { value: SUN_DIR.clone() },
    uTime: { value: 0 },
    uStorm: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision mediump float;
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      uniform vec3 cloudColor;
      uniform vec3 sunDir;
      uniform float uTime;
      uniform float uStorm;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = dir.y;
        vec3 col;
        if (h >= 0.0) {
          float t1 = smoothstep(0.0, 0.24, h);
          float t2 = smoothstep(0.18, 0.82, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.35, h));
        }

        // Dải mây mỏng trôi nhẹ trên nền trời xanh trưa
        if (h > 0.03) {
          vec2 cuv = dir.xz / (h + 0.28);
          float drift = uTime * 0.015;
          float w1 = sin(cuv.x * 2.1 + drift) * cos(cuv.y * 1.7 - drift * 0.6);
          float w2 = sin(cuv.x * 4.3 - drift * 1.2 + cuv.y * 2.8) * 0.5;
          float cloudMask = smoothstep(0.32, 0.88, w1 + w2) * smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.6, 0.96, h));
          col = mix(col, cloudColor, cloudMask * mix(0.34, 0.48, uStorm));
        }

        // Hào quang mặt trời giữa trưa trắng-vàng nhạt dịu mắt
        float sunAmt = max(dot(dir, sunDir), 0.0);
        float sunFade = mix(1.0, 0.42, uStorm);
        col += vec3(1.0, 0.97, 0.88) * pow(sunAmt, 16.0) * 0.26 * sunFade;
        col += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 180.0) * 0.72 * sunFade;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
}

function buildSunAndAtmosphere() {
  sunFlareGroup = new THREE.Group();

  // Đĩa nắng trưa trắng-vàng mềm mại
  const sunTex = createRadialGlowTexture(128, [
    [0.0, 'rgba(255, 253, 244, 1.0)'],
    [0.24, 'rgba(255, 248, 224, 0.82)'],
    [0.58, 'rgba(255, 242, 206, 0.22)'],
    [1.0, 'rgba(255, 242, 206, 0.0)'],
  ]);
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  }));
  sunSprite.position.copy(SUN_DIR).multiplyScalar(110);
  sunSprite.scale.set(28, 28, 1);
  sunFlareGroup.add(sunSprite);

  // 2 vòng quầng tán xạ mỏng tinh tế (lens flare nhẹ)
  const flareRingTex = createRadialGlowTexture(128, [
    [0.0, 'rgba(255, 250, 232, 0.0)'],
    [0.64, 'rgba(255, 250, 232, 0.1)'],
    [0.78, 'rgba(220, 242, 255, 0.65)'],
    [0.9, 'rgba(255, 246, 214, 0.15)'],
    [1.0, 'rgba(255, 246, 214, 0.0)'],
  ]);
  const flare1 = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flareRingTex,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  }));
  flare1.position.copy(SUN_DIR).multiplyScalar(78);
  flare1.scale.set(16, 16, 1);
  sunFlareGroup.add(flare1);

  const flare2 = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flareRingTex,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  }));
  flare2.position.copy(SUN_DIR).multiplyScalar(50);
  flare2.scale.set(9, 9, 1);
  sunFlareGroup.add(flare2);

  scene.add(sunFlareGroup);

  // 4 luồng nắng xiên trắng-vàng có alpha mờ dần 2 đầu (không bị cắt cạnh cứng)
  const beamCanvas = document.createElement('canvas');
  beamCanvas.width = 128;
  beamCanvas.height = 128;
  const bCtx = beamCanvas.getContext('2d');
  const vGrad = bCtx.createLinearGradient(0, 0, 0, 128);
  vGrad.addColorStop(0.0, 'rgba(255, 250, 232, 0.0)');
  vGrad.addColorStop(0.22, 'rgba(255, 250, 232, 0.65)');
  vGrad.addColorStop(0.55, 'rgba(255, 248, 224, 0.92)');
  vGrad.addColorStop(0.88, 'rgba(255, 246, 218, 0.22)');
  vGrad.addColorStop(1.0, 'rgba(255, 246, 218, 0.0)');
  bCtx.fillStyle = vGrad;
  bCtx.fillRect(0, 0, 128, 128);
  bCtx.globalCompositeOperation = 'destination-in';
  const hGrad = bCtx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0.0, 'rgba(255,255,255,0.0)');
  hGrad.addColorStop(0.28, 'rgba(255,255,255,0.9)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1.0)');
  hGrad.addColorStop(0.72, 'rgba(255,255,255,0.9)');
  hGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  bCtx.fillStyle = hGrad;
  bCtx.fillRect(0, 0, 128, 128);
  const beamTex = new THREE.CanvasTexture(beamCanvas);
  beamTex.needsUpdate = true;

  const beamGeo = new THREE.PlaneGeometry(7.2, 34);
  const beamPositions = [
    [-7.8, 12.5, -10.5],
    [8.4, 12.8, -9.8],
    [-12.2, 11.8, -2.5],
    [12.0, 11.8, -1.8],
  ];
  const upAxis = new THREE.Vector3(0, 1, 0);
  const beamQuat = new THREE.Quaternion().setFromUnitVectors(upAxis, SUN_DIR);
  for (let i = 0; i < beamPositions.length; i++) {
    const bp = beamPositions[i];
    const bMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xfff8e2,
      transparent: true,
      opacity: i === 0 ? 0.14 : 0.11,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(beamGeo, bMat);
    beam.position.set(bp[0], bp[1], bp[2]);
    beam.quaternion.copy(beamQuat);
    beam.userData.baseOpacity = bMat.opacity;
    beam.userData.phase = i * 1.65;
    scene.add(beam);
    sunbeams.push(beam);
  }

  // 1 hệ thống hạt bụi sáng tinh tế lơ lửng trong nắng trưa (chỉ hiển thị ở mức Cao)
  const count = 64;
  const positions = new Float32Array(count * 3);
  dustVelocities = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (ARENA.radius - 1.5);
    positions[i * 3] = Math.cos(ang) * rad;
    positions[i * 3 + 1] = 0.6 + Math.random() * 8.5;
    positions[i * 3 + 2] = Math.sin(ang) * rad;
    dustVelocities[i * 3] = (Math.random() - 0.5) * 0.25;
    dustVelocities[i * 3 + 1] = 0.14 + Math.random() * 0.24;
    dustVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const dustTex = createRadialGlowTexture(32, [
    [0.0, 'rgba(255, 250, 224, 1.0)'],
    [0.45, 'rgba(255, 245, 200, 0.55)'],
    [1.0, 'rgba(255, 245, 200, 0.0)'],
  ]);
  const dustMat = new THREE.PointsMaterial({
    map: dustTex,
    color: 0xfff6d8,
    size: 0.14,
    transparent: true,
    opacity: 0.4,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);
}

function buildArena() {
  const highTex = createArenaTextures(GRAPHICS.HIGH.textureSize, true);
  const lowTex = createArenaTextures(GRAPHICS.LOW.textureSize, false);

  const floorMat = regArenaMat(
    {
      color: 0xffffff,
      map: highTex.colorTex,
      bumpMap: highTex.bumpTex,
      bumpScale: 0.14,
      roughnessMap: highTex.roughnessTex,
      roughness: 1.0,
      metalnessMap: highTex.metalnessTex,
      metalness: 1.0,
      envMapIntensity: 0.34,
    },
    {
      color: 0xffffff,
      map: lowTex.colorTex,
    },
  );
  const stoneMat = regArenaMat(
    { color: 0x6f7986, roughness: 0.82, metalness: 0.08, envMapIntensity: 0.32 },
    { color: 0x7c8694 },
  );
  const rockUnderMat = regArenaMat(
    { color: 0x4b5563, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.28 },
    { color: 0x566170 },
  );
  const brassTrimMat = regArenaMat(
    { color: 0xc2963f, roughness: 0.32, metalness: 0.82, envMapIntensity: 0.68 },
    { color: 0xd0a24a },
  );

  // Mặt sàn tròn chính
  const floorGeo = new THREE.CylinderGeometry(ARENA.radius, ARENA.radius + 0.35, ARENA.floorThickness, 48);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat.std);
  floorMesh.position.y = -ARENA.floorThickness / 2;
  floorMesh.receiveShadow = true;
  floorMesh.userData.matEntry = floorMat;
  scene.add(floorMesh);

  // Khối đá nhọn phía dưới tạo cảm giác đảo đá cổ nổi giữa trời xanh
  const underGeo = new THREE.ConeGeometry(ARENA.radius + 0.2, 22, 18, 2);
  underGeo.rotateX(Math.PI);
  const posAttr = underGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vy = posAttr.getY(i);
    if (vy < -0.5) {
      const jitter = 0.88 + Math.sin(i * 3.17) * 0.14;
      posAttr.setX(i, posAttr.getX(i) * jitter);
      posAttr.setZ(i, posAttr.getZ(i) * jitter);
    }
  }
  underGeo.computeVertexNormals();
  const underMesh = new THREE.Mesh(underGeo, rockUnderMat.std);
  underMesh.position.y = -ARENA.floorThickness - 10.6;
  underMesh.userData.matEntry = rockUnderMat;
  scene.add(underMesh);

  // Bậc đá viền ngoài & khối đá chẻ trang trí low-poly
  const curbGeo = new THREE.TorusGeometry(ARENA.radius + 0.12, 0.42, 8, 56);
  curbGeo.rotateX(Math.PI / 2);
  const curbMesh = new THREE.Mesh(curbGeo, stoneMat.std);
  curbMesh.position.y = 0.12;
  curbMesh.receiveShadow = true;
  curbMesh.userData.matEntry = stoneMat;
  scene.add(curbMesh);

  const curbAccentGeo = new THREE.BoxGeometry(1.15, 0.34, 0.56);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.13;
    const block = new THREE.Mesh(curbAccentGeo, i % 3 === 0 ? brassTrimMat.std : stoneMat.std);
    block.position.set(Math.cos(ang) * (ARENA.radius + 0.16), 0.32, Math.sin(ang) * (ARENA.radius + 0.16));
    block.rotation.y = -ang + Math.PI / 2;
    block.userData.matEntry = i % 3 === 0 ? brassTrimMat : stoneMat;
    scene.add(block);
  }

  // Đường viền khảm đồng sắc nét quanh mép đấu trường (dùng NormalBlending để không lóa trắng)
  const glowRingGeo = new THREE.RingGeometry(ARENA.radius - 0.52, ARENA.radius - 0.18, 64);
  glowRingGeo.rotateX(-Math.PI / 2);
  rimGlowMat = new THREE.MeshBasicMaterial({
    color: 0xe3b14d,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const glowRing = new THREE.Mesh(glowRingGeo, rimGlowMat);
  glowRing.position.y = 0.025;
  scene.add(glowRing);

  // 6 cột đá cổ có thể bị boss lao trúng làm vỡ (kèm đá vụn low-poly sát chân cột)
  const plinthGeo = new THREE.BoxGeometry(2.2, 0.72, 2.2);
  const capGeo = new THREE.BoxGeometry(1.9, 0.42, 1.9);
  const stubGeo = new THREE.CylinderGeometry(0.88, 1.02, 0.92, 7);
  const shardGeo = new THREE.DodecahedronGeometry(0.36, 0);
  const chipGeo = new THREE.DodecahedronGeometry(0.24, 0);
  const brassBandGeo = new THREE.CylinderGeometry(1.02, 1.04, 0.18, 8);
  for (const p of ARENA.pillars) {
    const px = Math.cos(p.angle) * p.radius;
    const pz = Math.sin(p.angle) * p.radius;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);
    pGroup.rotation.y = -p.angle;

    const plinth = new THREE.Mesh(plinthGeo, stoneMat.std);
    plinth.position.y = 0.34;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.userData.matEntry = stoneMat;
    pGroup.add(plinth);

    // 3 mảnh đá vụn nhỏ sát chân bệ tăng chi tiết kiến trúc
    for (let c = 0; c < 3; c++) {
      const a = c * 2.25 + p.angle * 1.3;
      const chip = new THREE.Mesh(chipGeo, stoneMat.std);
      chip.position.set(Math.cos(a) * 1.28, 0.1, Math.sin(a) * 1.28);
      chip.scale.set(0.9 + c * 0.25, 0.48, 0.75 + (c % 2) * 0.3);
      chip.rotation.set(c * 0.5, a, 0.25);
      chip.userData.matEntry = stoneMat;
      pGroup.add(chip);
    }

    const intactGroup = new THREE.Group();
    const colGeo = new THREE.CylinderGeometry(p.colRadius * 0.9, p.colRadius, p.height, 8);
    const col = new THREE.Mesh(colGeo, stoneMat.std);
    col.position.y = p.height / 2 + 0.55;
    col.rotation.z = (p.angle % 0.3 - 0.15) * 0.12;
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.matEntry = stoneMat;
    intactGroup.add(col);

    const band = new THREE.Mesh(brassBandGeo, brassTrimMat.std);
    band.position.y = 1.15;
    band.userData.matEntry = brassTrimMat;
    intactGroup.add(band);

    if (p.height > 4.8) {
      const cap = new THREE.Mesh(capGeo, stoneMat.std);
      cap.position.y = p.height + 0.55;
      cap.userData.matEntry = stoneMat;
      intactGroup.add(cap);
    }
    pGroup.add(intactGroup);

    const stubGroup = new THREE.Group();
    const stub = new THREE.Mesh(stubGeo, stoneMat.std);
    stub.position.y = 0.85;
    stub.rotation.set(0.08, p.angle, -0.1);
    stub.userData.matEntry = stoneMat;
    stubGroup.add(stub);
    for (let s = 0; s < 3; s++) {
      const sh = new THREE.Mesh(shardGeo, stoneMat.std);
      const a = s * 2.1 + p.angle;
      sh.position.set(Math.cos(a) * 0.78, 0.24, Math.sin(a) * 0.78);
      sh.scale.set(0.85 + s * 0.2, 0.55, 0.95);
      sh.rotation.set(s, a, 0.4);
      sh.userData.matEntry = stoneMat;
      stubGroup.add(sh);
    }
    stubGroup.visible = false;
    pGroup.add(stubGroup);

    scene.add(pGroup);
    pillars.push({
      x: px,
      z: pz,
      colRadius: p.colRadius,
      height: p.height,
      breakable: Boolean(p.breakable),
      intact: true,
      intactGroup,
      stubGroup,
    });
  }

  // Các tảng đá bay xa xa trên nền trời xanh trưa
  const rockGeo = new THREE.ConeGeometry(1.0, 2.2, 7);
  rockGeo.rotateX(Math.PI);
  const distantDefs = [
    { angle: 0.65, dist: 50, y: -7, s: [4.8, 5.2, 4.4] },
    { angle: 1.5, dist: 62, y: -11, s: [6.5, 6.2, 5.6] },
    { angle: 2.32, dist: 54, y: -9, s: [5.4, 4.8, 4.6] },
    { angle: 3.12, dist: 64, y: -10, s: [6.2, 5.8, 5.2] },
    { angle: 3.92, dist: 56, y: -8, s: [4.6, 5.4, 4.2] },
    { angle: 4.78, dist: 66, y: -12, s: [7.0, 6.5, 5.8] },
    { angle: 5.52, dist: 52, y: -9, s: [4.4, 4.8, 4.0] },
  ];
  for (let i = 0; i < distantDefs.length; i++) {
    const d = distantDefs[i];
    const m = new THREE.Mesh(rockGeo, rockUnderMat.std);
    m.position.set(Math.cos(d.angle) * d.dist, d.y, Math.sin(d.angle) * d.dist);
    m.scale.set(d.s[0], d.s[1], d.s[2]);
    m.rotation.set(0.08, i * 0.9, (i % 2 === 0 ? 1 : -1) * 0.08);
    m.userData.matEntry = rockUnderMat;
    scene.add(m);
    floatingRocks.push({ mesh: m, baseY: d.y, phase: i * 1.1 });
  }
}

function buildDistantRuins() {
  // Vành đai tàn tích xa (r = 34..56) gộp 1 draw call duy nhất bằng mergeGeometries, chỉ hiện ở mức Cao
  const geos = [];
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  const pushPart = (rawGeo, px, py, pz, rx, ry, rz, sx, sy, sz) => {
    const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    pos.set(px, py, pz);
    scl.set(sx, sy, sz);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    geos.push(g);
  };

  const baseCol = new THREE.CylinderGeometry(0.95, 1.25, 1.0, 6);
  const baseBlock = new THREE.BoxGeometry(1.0, 1.0, 1.0);
  const baseShard = new THREE.OctahedronGeometry(1.0, 0);

  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const count = 14;
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const dist = 35 + rand() * 19;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const baseY = -10.5 - rand() * 4.5;

    if (i % 3 === 0) {
      // Cặp cột vòm đá gãy
      const h = 11 + rand() * 7;
      const spread = 2.6;
      const tx = -Math.sin(ang) * spread;
      const tz = Math.cos(ang) * spread;
      pushPart(baseCol, bx + tx, baseY + h * 0.5, bz + tz, 0, ang, (rand() - 0.5) * 0.12, 1.0, h, 1.0);
      pushPart(baseCol, bx - tx, baseY + h * 0.42, bz - tz, 0, ang, (rand() - 0.5) * 0.16, 1.0, h * 0.84, 1.0);
      pushPart(baseBlock, bx, baseY + h * 0.9, bz, 0, -ang, (rand() - 0.5) * 0.08, spread * 2.2, 1.4, 1.9);
    } else if (i % 3 === 1) {
      // Cột đá đơn nghiêng khổng lồ
      const h = 13 + rand() * 9;
      pushPart(baseBlock, bx, baseY + h * 0.5, bz, (rand() - 0.5) * 0.14, -ang, (rand() - 0.5) * 0.24, 2.2, h, 1.8);
    } else {
      // Mảnh đá tàn tích lơ lửng xa xa
      pushPart(baseShard, bx, -2 + rand() * 9.5, bz, rand() * 0.5, rand() * 3.1, rand() * 0.4, 1.6 + rand() * 1.4, 2.8 + rand() * 2.4, 1.4 + rand());
    }
  }

  baseCol.dispose();
  baseBlock.dispose();
  baseShard.dispose();

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  if (!merged) return;

  const ruinsMat = new THREE.MeshStandardMaterial({
    color: 0x6f7f94,
    roughness: 0.9,
    metalness: 0.05,
    envMapIntensity: 0.22,
    flatShading: true,
  });
  distantRuinsMesh = new THREE.Mesh(merged, ruinsMat);
  distantRuinsMesh.castShadow = false;
  distantRuinsMesh.receiveShadow = false;
  scene.add(distantRuinsMesh);
}

buildSkyDome();
buildSunAndAtmosphere();
buildArena();
buildDistantRuins();

// ===== Thực thể game =====
const particles = new ParticlePool(scene, GRAPHICS.HIGH.sparkPoolSize, GRAPHICS.HIGH.dustPoolSize);
const debris = new DebrisPool(scene, GRAPHICS.HIGH.debrisPoolSize);
const vfx = new VfxPool(scene);
const sound = new SoundEngine();
const progress = loadProgress();
const player = new Player(scene);
player.setVfx(vfx);
player.applyStatLevels(progress.stats, false);
player.reset();
const boss = new Boss(scene);
boss.spawnWave(0, 4, 0, -5.5, 0); // Trưng bày Boss Màn 1 trên màn hình bắt đầu

let viewportW = window.innerWidth;
let viewportH = window.innerHeight;
let lockOn = false;

function triggerHaptic(pattern) {
  if (touchMode && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported browsers
    }
  }
}

function setPillarIntact(pillar, intact) {
  pillar.intact = intact;
  pillar.intactGroup.visible = intact;
  pillar.stubGroup.visible = !intact;
}

function resetPillars() {
  for (let i = 0; i < pillars.length; i++) {
    setPillarIntact(pillars[i], true);
  }
}

// ===== Số sát thương nổi chiếu từ 3D -> 2D =====
const floatingNumbers = [];
const _projVec = new THREE.Vector3();

function spawnDamageNumber(wx, wy, wz, value, kind) {
  const el = document.createElement('div');
  el.className = 'dmg-num' + (kind !== 'normal' ? ` dmg-num--${kind}` : '');
  el.textContent = kind === 'player' ? `-${value}` : kind === 'coin' ? String(value) : `${value}`;
  damageLayerEl.appendChild(el);
  const isCoin = kind === 'coin';
  const isCrit = kind === 'crit';
  floatingNumbers.push({
    el,
    wx: wx + (isCoin ? 0 : (Math.random() - 0.5) * 0.65),
    wy,
    wz: wz + (isCoin ? 0 : (Math.random() - 0.5) * 0.65),
    vy: isCoin ? 2.15 : isCrit ? 2.5 : 1.9,
    life: isCoin ? 1.25 : isCrit ? 0.95 : 0.72,
    maxLife: isCoin ? 1.25 : isCrit ? 0.95 : 0.72,
  });
}

function clearFloatingNumbers() {
  for (const n of floatingNumbers) {
    n.el.remove();
  }
  floatingNumbers.length = 0;
}

function updateFloatingNumbers(dt) {
  for (let i = floatingNumbers.length - 1; i >= 0; i--) {
    const n = floatingNumbers[i];
    n.life -= dt;
    if (n.life <= 0) {
      n.el.remove();
      floatingNumbers.splice(i, 1);
      continue;
    }
    n.wy += n.vy * dt;
    n.vy *= 0.94;
    _projVec.set(n.wx, n.wy, n.wz).project(camera);
    if (_projVec.z < -1 || _projVec.z > 1) {
      n.el.style.opacity = '0';
      continue;
    }
    const sx = (_projVec.x * 0.5 + 0.5) * viewportW;
    const sy = (-_projVec.y * 0.5 + 0.5) * viewportH;
    const p = n.life / n.maxLife;
    const scale = p > 0.78 ? 1.25 : 1.0;
    n.el.style.opacity = String(Math.min(1, p * 2.2));
    n.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) scale(${scale})`;
  }
}

function updateLockReticle() {
  if (gameState !== 'playing' || !lockOn || wavePhase !== 'fighting' || boss.state === 'DEAD') {
    lockReticleEl.hidden = true;
    return;
  }
  _projVec.set(boss.x, boss.chestHeight, boss.z).project(camera);
  if (_projVec.z < -1 || _projVec.z > 1) {
    lockReticleEl.hidden = true;
    return;
  }
  const sx = (_projVec.x * 0.5 + 0.5) * viewportW;
  const sy = (-_projVec.y * 0.5 + 0.5) * viewportH;
  lockReticleEl.hidden = false;
  lockReticleEl.style.left = `${sx.toFixed(1)}px`;
  lockReticleEl.style.top = `${sy.toFixed(1)}px`;
}

// ===== Nhãn trạng thái thoáng qua =====
let calloutTimer = 0;
function showCallout(text, isPhase2 = false, duration = 0.95) {
  calloutBannerEl.textContent = text;
  calloutBannerEl.classList.toggle('is-phase2', isPhase2);
  calloutBannerEl.classList.add('is-visible');
  calloutTimer = duration;
}

let dodgeVignetteTimer = 0;
const combat = new CombatSystem(particles, sound, {
  onPerfectDodge: () => {
    showCallout('NÉ HOÀN HẢO!', false, 0.92);
    dodgeVignetteEl.classList.add('is-active');
    dodgeVignetteTimer = 0.34;
    triggerHaptic(22);
  },
  onParrySuccess: () => {
    showCallout('PHẢN ĐÒN!', false, 0.92);
    dodgeVignetteEl.classList.add('is-active');
    dodgeVignetteTimer = 0.3;
    triggerHaptic([18, 20, 28]);
  },
  onPillarShatter: (pillar) => {
    setPillarIntact(pillar, false);
    showCallout('VỠ CỘT!', false, 1.05);
    triggerHaptic([24, 30, 40]);
  },
  onPhase2: () => {
    showCallout('PHA 2', true, 1.35);
    bossBarTrackEl.classList.add('is-phase2');
  },
  onDamageNumber: spawnDamageNumber,
}, debris, vfx);

// ===== Hệ thống 2 mức đồ họa (chuyển đổi nóng không reset trận) =====
let currentQuality = detectDefaultGraphicsQuality();

function applyGraphicsQuality(qualityId) {
  currentQuality = qualityId === 'HIGH' ? 'HIGH' : 'LOW';
  const preset = GRAPHICS[currentQuality];

  const pr = preset.fixedPixelRatio !== null
    ? preset.fixedPixelRatio
    : Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap);
  renderer.setPixelRatio(isSoftwareGl ? Math.min(pr, 1.0) : pr);

  renderer.shadowMap.enabled = !isSoftwareGl && preset.shadowsEnabled;
  keyLight.castShadow = !isSoftwareGl && preset.shadowsEnabled;
  if (keyLight.castShadow && keyLight.shadow.mapSize.x !== preset.shadowMapSize) {
    keyLight.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
    if (keyLight.shadow.map) {
      keyLight.shadow.map.dispose();
      keyLight.shadow.map = null;
    }
  }
  scene.environment = preset.useStandardMaterial ? getHighEnvMap() : null;
  hemiLight.intensity = preset.useStandardMaterial ? 0.62 : 1.15;
  keyLight.intensity = preset.useStandardMaterial ? 1.62 : 1.65;
  rimLight.intensity = preset.useStandardMaterial ? 0.68 : 0.6;

  if (preset.fogEnabled) {
    fog.density = preset.fogDensity;
    scene.fog = fog;
  } else {
    scene.fog = null;
  }

  if (sunFlareGroup) sunFlareGroup.visible = Boolean(preset.showSunFlare);
  if (distantRuinsMesh) distantRuinsMesh.visible = Boolean(preset.useStandardMaterial);
  if (dustPoints) dustPoints.visible = Boolean(preset.showDustMotes);
  for (let i = 0; i < sunbeams.length; i++) {
    const beam = sunbeams[i];
    beam.visible = i < preset.sunbeamsVisible;
    beam.material.opacity = preset.useStandardMaterial ? beam.userData.baseOpacity : 0.075;
  }

  scene.traverse((obj) => {
    if (obj.isMesh && obj.userData.matEntry && arenaMaterialEntries.includes(obj.userData.matEntry)) {
      obj.material = preset.useStandardMaterial ? obj.userData.matEntry.std : obj.userData.matEntry.low;
      obj.castShadow = preset.shadowsEnabled && obj.geometry.type !== 'CylinderGeometry';
      obj.receiveShadow = preset.shadowsEnabled;
    }
  });

  player.setGraphicsQuality(preset);
  boss.setGraphicsQuality(preset);
  particles.setGraphicsQuality(preset);
  debris.setGraphicsQuality(preset);

  const label = `Đồ họa: ${preset.label}`;
  btnGraphics.textContent = label;
  if (btnPauseGraphics) btnPauseGraphics.textContent = label;
  document.body.dataset.graphics = currentQuality;
  updateViewportSize();
}

function syncAudioUI() {
  const muted = sound.muted;
  iconAudioOn.hidden = muted;
  iconAudioOff.hidden = !muted;
  btnAudio.setAttribute('aria-pressed', String(muted));
  if (btnPauseAudio) btnPauseAudio.textContent = muted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật';
}

function syncHotbarUI() {
  for (const btn of hotbarButtons) {
    const slotId = btn.dataset.slot;
    btn.classList.toggle('is-equipped', slotId === player.equippedSlot);
  }
}

function selectHotbarSlot(slotId) {
  const def = HOTBAR_SLOTS.find((s) => s.id === slotId);
  if (!def) return;
  sound.unlock();
  if (def.locked) {
    showCallout('SẮP MỞ!', false, 0.72);
    return;
  }
  if (def.kind === 'skill') {
    if (gameState === 'playing') player.requestAction('skill');
    return;
  }
  player.setEquippedSlot(slotId);
  syncHotbarUI();
  if (gameState === 'playing') {
    showCallout(def.name.toUpperCase(), false, 0.65);
  }
}

for (const btn of hotbarButtons) {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.currentTarget.blur();
    selectHotbarSlot(btn.dataset.slot);
  });
}

btnStats.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (activeModal === 'stats') closeActiveModal();
  else openModal('stats');
});

btnPause.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (activeModal === 'pause') closeActiveModal();
  else openModal('pause');
});

btnStatsClose.addEventListener('click', () => {
  sound.unlock();
  closeActiveModal();
});

btnPauseResume.addEventListener('click', () => {
  sound.unlock();
  closeActiveModal();
});

btnPauseGraphics.addEventListener('click', () => {
  sound.unlock();
  applyGraphicsQuality(currentQuality === 'HIGH' ? 'LOW' : 'HIGH');
});

btnPauseAudio.addEventListener('click', () => {
  sound.unlock();
  sound.toggleMute();
  syncAudioUI();
});

btnPauseRestart.addEventListener('click', () => {
  sound.unlock();
  activeModal = null;
  pausedFromState = null;
  pauseModal.hidden = true;
  startStage(stageIndex, true, false);
});

btnStatsReset.addEventListener('click', () => {
  sound.unlock();
  resetStatAllocations();
});

btnClearStats.addEventListener('click', () => {
  sound.unlock();
  openModal('stats');
});

btnEndStats.addEventListener('click', () => {
  sound.unlock();
  openModal('stats');
});

btnNextStage.addEventListener('click', () => {
  sound.unlock();
  stageClearModal.hidden = true;
  startStage(stageIndex + 1, true, false);
});

btnGraphics.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  applyGraphicsQuality(currentQuality === 'HIGH' ? 'LOW' : 'HIGH');
});

btnAudio.addEventListener('click', (e) => {
  sound.unlock();
  sound.toggleMute();
  syncAudioUI();
  e.currentTarget.blur();
});

// Nút đóng × dùng chung + bấm nền mờ ngoài hộp thoại
document.querySelectorAll('[data-close-modal="true"]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    closeActiveModal();
  });
});

for (const backdrop of [statsModal, pauseModal, stageClearModal, screenEnd]) {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      sound.unlock();
      closeActiveModal();
    }
  });
}

// ===== Quản lý kích thước viewport / visualViewport =====
function updateViewportSize() {
  const vv = window.visualViewport;
  viewportW = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  viewportH = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  document.documentElement.style.setProperty('--app-h', `${viewportH}px`);
  camera.aspect = viewportW / viewportH;
  camera.updateProjectionMatrix();
  renderer.setSize(viewportW, viewportH, false);
}

window.addEventListener('resize', updateViewportSize);
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', updateViewportSize);
  window.visualViewport.addEventListener('scroll', updateViewportSize);
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
});

// ===== Điều khiển thích nghi (Bàn phím / Chuột & Đa chạm PointerEvent) =====
const keysHeld = new Set();
const moveInput = { x: 0, y: 0 };

const joystickState = {
  pointerId: null,
  originX: 0,
  originY: 0,
  dx: 0,
  dy: 0,
  maxRadius: 44,
  sprinting: false,
};

const camSwipeState = {
  pointerId: null,
  lastX: 0,
  lastY: 0,
};

const mouseDragState = {
  pointerId: null,
  button: -1,
  startX: 0,
  startY: 0,
  lastX: 0,
  lastY: 0,
  downTime: 0,
  dragging: false,
};

function resetJoystickVisual() {
  joystickBase.classList.remove('is-active', 'is-sprinting');
  joystickBase.style.left = '';
  joystickBase.style.top = '';
  joystickBase.style.bottom = '';
  joystickKnob.style.transform = 'translate(0px, 0px)';
}

function clearAllInputs() {
  keysHeld.clear();
  moveInput.x = 0;
  moveInput.y = 0;

  joystickState.pointerId = null;
  joystickState.dx = 0;
  joystickState.dy = 0;
  joystickState.sprinting = false;
  resetJoystickVisual();

  camSwipeState.pointerId = null;
  mouseDragState.pointerId = null;
  mouseDragState.dragging = false;
  btnLock.classList.remove('is-pressed');
  btnAttack.classList.remove('is-pressed');
  btnParry.classList.remove('is-pressed');
  btnDash.classList.remove('is-pressed');
  btnSkill.classList.remove('is-pressed');
}

function toggleLockOn() {
  if (gameState !== 'playing' || wavePhase !== 'fighting' || boss.state === 'DEAD') return;
  lockOn = !lockOn;
  syncLockOnUI();
  triggerHaptic(10);
}

function syncLockOnUI() {
  deskSlotLock.classList.toggle('is-active', lockOn);
  deskLockState.textContent = lockOn ? 'Bật' : 'Tắt';
  btnLock.classList.toggle('is-active', lockOn);
  btnLock.setAttribute('aria-pressed', String(lockOn));
}

window.addEventListener('blur', clearAllInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearAllInputs();
});

function updateKeyboardMove() {
  if (joystickState.pointerId !== null) {
    moveInput.x = joystickState.dx;
    moveInput.y = joystickState.dy;
    return;
  }
  let ix = 0;
  let iy = 0;
  if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) iy += 1;
  if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) iy -= 1;
  if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) ix += 1;
  if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) ix -= 1;
  const len = Math.hypot(ix, iy);
  if (len > 1) {
    ix /= len;
    iy /= len;
  }
  moveInput.x = ix;
  moveInput.y = iy;
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  sound.unlock();

  if (!e.repeat && (e.code === 'KeyC' || e.code === 'Tab')) {
    if (activeModal === 'stats') closeActiveModal();
    else openModal('stats');
    return;
  }
  if (!e.repeat && e.code === 'Escape') {
    if (gameState === 'paused' || gameState === 'stage_clear' || gameState === 'gameover') {
      closeActiveModal();
    } else if (gameState === 'playing') {
      openModal('pause');
    }
    return;
  }

  if (gameState === 'paused') return;

  if (gameState === 'title') {
    if (e.code === 'Enter' || e.code === 'Space') startGame();
    return;
  }
  if (gameState === 'stage_clear') {
    if (e.code === 'Enter' || e.code === 'Space') {
      stageClearModal.hidden = true;
      startStage(stageIndex + 1, true, false);
    }
    return;
  }
  if (gameState === 'gameover') {
    if (e.code === 'Enter' || e.code === 'Space') {
      const replayFromStart = lastOutcome === 'victory';
      startStage(replayFromStart ? 0 : stageIndex, true, replayFromStart);
    }
    return;
  }

  keysHeld.add(e.code);
  if (!e.repeat) {
    if (e.code === 'Space') {
      player.requestAction('dash');
    } else if (e.code === 'KeyF') {
      player.requestAction('parry');
    } else if (e.code === 'KeyQ') {
      toggleLockOn();
    } else if (e.code === 'KeyE' || e.code === 'Digit3') {
      player.requestAction('skill');
    } else if (e.code === 'KeyJ') {
      player.requestAction('attack');
    } else if (e.code === 'Digit1') {
      selectHotbarSlot('brawler');
    } else if (e.code === 'Digit2') {
      selectHotbarSlot('sword');
    } else if (e.code === 'Digit4') {
      selectHotbarSlot('locked_4');
    }
  }
});

window.addEventListener('keyup', (e) => {
  keysHeld.delete(e.code);
});

// Chuột trên canvas (phân biệt nhấp nhanh < 6px & < 200ms để đánh với kéo xoay camera)
canvas.addEventListener('pointerdown', (e) => {
  if (touchMode && e.pointerType === 'touch') return;
  if (e.button === 1) e.preventDefault();
  sound.unlock();
  if (gameState !== 'playing') return;
  if (mouseDragState.pointerId !== null) return;
  mouseDragState.pointerId = e.pointerId;
  mouseDragState.button = e.button;
  mouseDragState.startX = e.clientX;
  mouseDragState.startY = e.clientY;
  mouseDragState.lastX = e.clientX;
  mouseDragState.lastY = e.clientY;
  mouseDragState.downTime = performance.now();
  mouseDragState.dragging = false;
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== mouseDragState.pointerId) return;
  const distFromStart = Math.hypot(e.clientX - mouseDragState.startX, e.clientY - mouseDragState.startY);
  if (distFromStart >= CAMERA.dragThresholdPx) {
    mouseDragState.dragging = true;
  }
  if (mouseDragState.dragging) {
    const dx = e.clientX - mouseDragState.lastX;
    const dy = e.clientY - mouseDragState.lastY;
    player.rotateCamera(dx * CAMERA.mouseSensitivity, dy * CAMERA.mouseSensitivity);
  }
  mouseDragState.lastX = e.clientX;
  mouseDragState.lastY = e.clientY;
});

function handleMouseUp(e) {
  if (e.pointerId !== mouseDragState.pointerId) return;
  const wasDrag = mouseDragState.dragging;
  const elapsedMs = performance.now() - mouseDragState.downTime;
  const btn = mouseDragState.button;
  mouseDragState.pointerId = null;
  mouseDragState.dragging = false;
  try {
    canvas.releasePointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  if (gameState !== 'playing') return;
  if (!wasDrag && elapsedMs < CAMERA.clickMaxMs) {
    if (btn === 0) player.requestAction('attack');
    else if (btn === 1) toggleLockOn();
    else if (btn === 2) player.requestAction('skill');
  }
}

canvas.addEventListener('pointerup', handleMouseUp);
canvas.addEventListener('pointercancel', handleMouseUp);

// Cần điều khiển ảo dạng nổi (hiện tại điểm chạm vùng trái, đẩy hết biên tự chạy nhanh)
joystickZone.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (gameState !== 'playing' || joystickState.pointerId !== null) return;
  e.preventDefault();
  joystickState.pointerId = e.pointerId;
  joystickState.originX = e.clientX;
  joystickState.originY = e.clientY;
  const half = joystickBase.offsetWidth / 2 || 56;
  joystickBase.style.left = `${(e.clientX - half).toFixed(1)}px`;
  joystickBase.style.top = `${(e.clientY - half).toFixed(1)}px`;
  joystickBase.style.bottom = 'auto';
  joystickBase.classList.add('is-active');
  joystickState.maxRadius = Math.max(36, half * 0.8);
  try {
    joystickZone.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  updateJoystickPointer(e.clientX, e.clientY);
});

joystickZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joystickState.pointerId) return;
  e.preventDefault();
  updateJoystickPointer(e.clientX, e.clientY);
});

function releaseJoystick(e) {
  if (e.pointerId !== joystickState.pointerId) return;
  joystickState.pointerId = null;
  joystickState.dx = 0;
  joystickState.dy = 0;
  joystickState.sprinting = false;
  resetJoystickVisual();
}
joystickZone.addEventListener('pointerup', releaseJoystick);
joystickZone.addEventListener('pointercancel', releaseJoystick);

function updateJoystickPointer(cx, cy) {
  const rx = cx - joystickState.originX;
  const ry = cy - joystickState.originY;
  const dist = Math.hypot(rx, ry);
  const maxR = joystickState.maxRadius;
  const clamped = Math.min(dist, maxR);
  const nx = dist > 0.001 ? rx / dist : 0;
  const ny = dist > 0.001 ? ry / dist : 0;
  joystickKnob.style.transform = `translate(${(nx * clamped).toFixed(1)}px, ${(ny * clamped).toFixed(1)}px)`;

  const norm = clamped / maxR;
  const dead = 0.14;
  if (norm < dead) {
    joystickState.dx = 0;
    joystickState.dy = 0;
    joystickState.sprinting = false;
  } else {
    const scaled = (norm - dead) / (1 - dead);
    joystickState.dx = nx * scaled;
    joystickState.dy = -ny * scaled;
    joystickState.sprinting = norm >= PLAYER.sprintJoystickThreshold;
  }
  joystickBase.classList.toggle('is-sprinting', joystickState.sprinting);
}

// Vùng vuốt xoay camera nửa phải màn hình
cameraSwipeZone.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (gameState !== 'playing' || camSwipeState.pointerId !== null) return;
  e.preventDefault();
  camSwipeState.pointerId = e.pointerId;
  camSwipeState.lastX = e.clientX;
  camSwipeState.lastY = e.clientY;
  try {
    cameraSwipeZone.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
});

cameraSwipeZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== camSwipeState.pointerId) return;
  e.preventDefault();
  const dx = e.clientX - camSwipeState.lastX;
  const dy = e.clientY - camSwipeState.lastY;
  camSwipeState.lastX = e.clientX;
  camSwipeState.lastY = e.clientY;
  player.rotateCamera(dx * CAMERA.touchSensitivity, dy * CAMERA.touchSensitivity);
});

function releaseCamSwipe(e) {
  if (e.pointerId !== camSwipeState.pointerId) return;
  camSwipeState.pointerId = null;
}
cameraSwipeZone.addEventListener('pointerup', releaseCamSwipe);
cameraSwipeZone.addEventListener('pointercancel', releaseCamSwipe);

// Cụm nút bấm cảm ứng đa điểm (theo dõi từng pointerId độc lập)
function bindActionButton(btn, action, hapticMs = 10) {
  let heldPointerId = null;
  btn.addEventListener('pointerdown', (e) => {
    sound.unlock();
    e.preventDefault();
    e.stopPropagation();
    heldPointerId = e.pointerId;
    btn.classList.add('is-pressed');
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (gameState === 'playing') {
      player.requestAction(action);
      triggerHaptic(hapticMs);
    }
  });
  const clear = (e) => {
    if (e.pointerId !== heldPointerId) return;
    heldPointerId = null;
    btn.classList.remove('is-pressed');
  };
  btn.addEventListener('pointerup', clear);
  btn.addEventListener('pointercancel', clear);
}
bindActionButton(btnAttack, 'attack', 8);
bindActionButton(btnParry, 'parry', 14);
bindActionButton(btnDash, 'dash', 12);
bindActionButton(btnSkill, 'skill', 18);

let lockHeldPointerId = null;
btnLock.addEventListener('pointerdown', (e) => {
  sound.unlock();
  e.preventDefault();
  e.stopPropagation();
  lockHeldPointerId = e.pointerId;
  btnLock.classList.add('is-pressed');
  try {
    btnLock.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  toggleLockOn();
});
const clearLockBtn = (e) => {
  if (e.pointerId !== lockHeldPointerId) return;
  lockHeldPointerId = null;
  btnLock.classList.remove('is-pressed');
};
btnLock.addEventListener('pointerup', clearLockBtn);
btnLock.addEventListener('pointercancel', clearLockBtn);

// ===== Trạng thái trò chơi, Màn chơi, Xu & Chỉ số =====
let gameState = 'title'; // 'title' | 'playing' | 'paused' | 'stage_clear' | 'gameover'
let pausedFromState = null;
let activeModal = null; // 'stats' | 'pause' | null
let lastOutcome = null; // 'victory' | 'defeat' | null
let stageIndex = 0;
let waveIndex = 0;
let wavePhase = 'fighting'; // 'fighting' | 'dissolving' | 'summoning'
let portalTimer = 0;
let portalTarget = { x: 0, z: -9, isBoss: false };
let prevLockOnBeforeDissolve = false;

let runTotalTime = 0;
let runTotalDamage = 0;
let runTotalDodges = 0;

let bossHpLag = boss.maxHp;
let playerHpLag = player.maxHp;
let endBeatTimer = 0;
let pendingOutcome = null; // 'defeat' | null

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function applyStageTheme(idx) {
  const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, idx))];
  SKY_P1.top.setHex(st.skyTop);
  SKY_P1.mid.setHex(st.skyMid);
  SKY_P1.bg.setHex(st.skyMid);
  if (rimGlowMat) rimGlowMat.color.setHex(st.rimHex);
}

function syncCoinUI() {
  coinCountEl.textContent = String(progress.coins);
  statsBadgeDot.hidden = progress.coins <= 0;
}

function getBranchSummary(branchId, computed) {
  if (branchId === 'melee') {
    return `Quyền ${computed.brawlerDamage} · Lao ${computed.skillDamage} · Đỡ ${computed.parryDamage}`;
  }
  if (branchId === 'defense') {
    return `Máu tối đa ${computed.maxHp}`;
  }
  if (branchId === 'energy') {
    return `Thể lực ${computed.maxStamina} · Hồi ${computed.staminaRegen.toFixed(1)}/s`;
  }
  const c1 = Math.round((PLAYER.combo[0].baseDamage + computed.comboBonus) * PLAYER.combo[0].multiplier);
  const c2 = Math.round((PLAYER.combo[1].baseDamage + computed.comboBonus) * PLAYER.combo[1].multiplier);
  const c3 = Math.round((PLAYER.combo[2].baseDamage + computed.comboBonus) * PLAYER.combo[2].multiplier);
  return `Combo ${c1} / ${c2} / ${c3}`;
}

function renderStatsModal() {
  const computed = computePlayerStats(progress.stats);
  statsCoinsEl.textContent = `${progress.coins} xu`;
  const spent = totalSpentStatPoints(progress.stats);
  btnStatsReset.disabled = spent <= 0;

  statsListEl.innerHTML = '';
  for (const branch of STATS_CONFIG.branches) {
    const lvl = progress.stats[branch.id] || 0;
    const row = document.createElement('div');
    row.className = 'stat-row';

    const info = document.createElement('div');
    info.className = 'stat-row-info';

    const head = document.createElement('div');
    head.className = 'stat-row-head';
    const nameEl = document.createElement('span');
    nameEl.className = 'stat-row-name';
    nameEl.textContent = branch.label;
    const lvlEl = document.createElement('span');
    lvlEl.className = 'stat-row-lvl tabular';
    lvlEl.textContent = `Cấp ${lvl}`;
    head.append(nameEl, lvlEl);

    const descEl = document.createElement('div');
    descEl.className = 'stat-row-desc tabular';
    descEl.textContent = `${branch.desc} · ${getBranchSummary(branch.id, computed)}`;
    info.append(head, descEl);

    const plusBtn = document.createElement('button');
    plusBtn.type = 'button';
    plusBtn.className = 'stat-plus-btn';
    plusBtn.textContent = '+';
    plusBtn.dataset.branch = branch.id;
    plusBtn.disabled = progress.coins < 1;
    plusBtn.setAttribute('aria-label', `Tăng 1 điểm ${branch.label} (tốn 1 xu)`);
    plusBtn.addEventListener('click', () => upgradeStatBranch(branch.id));

    row.append(info, plusBtn);
    statsListEl.appendChild(row);
  }
}

function upgradeStatBranch(branchId) {
  if (progress.coins < 1) return;
  if (!(branchId in progress.stats)) return;
  sound.unlock();
  progress.coins -= 1;
  progress.stats[branchId] += 1;
  saveProgress(progress);
  player.applyStatLevels(progress.stats, true);
  playerHpLag = Math.max(playerHpLag, player.hp);
  sound.playCoin();
  syncCoinUI();
  renderStatsModal();
  updateHud(0.016);
}

function resetStatAllocations() {
  const spent = totalSpentStatPoints(progress.stats);
  if (spent <= 0) return;
  progress.coins += spent;
  progress.stats.melee = 0;
  progress.stats.defense = 0;
  progress.stats.energy = 0;
  progress.stats.sword = 0;
  saveProgress(progress);
  player.applyStatLevels(progress.stats, false);
  playerHpLag = player.hp;
  syncCoinUI();
  renderStatsModal();
  updateHud(0.016);
}

function openModal(kind) {
  if (activeModal === kind) return;
  if (gameState !== 'paused') {
    pausedFromState = gameState;
    gameState = 'paused';
    document.body.dataset.state = 'paused';
  }
  activeModal = kind;
  clearAllInputs();
  statsModal.hidden = kind !== 'stats';
  pauseModal.hidden = kind !== 'pause';
  if (kind === 'stats') {
    renderStatsModal();
  } else if (kind === 'pause') {
    syncAudioUI();
    btnPauseGraphics.textContent = `Đồ họa: ${GRAPHICS[currentQuality].label}`;
  }
}

function closeActiveModal() {
  if (gameState === 'paused') {
    statsModal.hidden = true;
    pauseModal.hidden = true;
    activeModal = null;
    const target = pausedFromState || 'playing';
    pausedFromState = null;
    gameState = target;
    document.body.dataset.state = target;
    updateHud(0.016);
    return;
  }
  if (gameState === 'stage_clear') {
    stageClearModal.hidden = true;
    startStage(stageIndex + 1, true, false);
    return;
  }
  if (gameState === 'gameover') {
    screenEnd.hidden = true;
    if (lastOutcome === 'victory') {
      gameState = 'title';
      document.body.dataset.state = 'title';
      screenTitle.hidden = false;
      boss.spawnWave(0, 4, 0, -5.5, 0);
      player.reset();
      syncHotbarUI();
    } else {
      startStage(stageIndex, true, false);
    }
  }
}

function startStage(idx, fromGesture = true, resetRunTotals = false) {
  if (fromGesture) sound.unlock();
  clearAllInputs();
  clearFloatingNumbers();

  stageIndex = Math.max(0, Math.min(STAGES.length - 1, idx));
  waveIndex = 0;
  wavePhase = 'fighting';
  portalTimer = 0;
  prevLockOnBeforeDissolve = false;

  if (resetRunTotals) {
    runTotalTime = 0;
    runTotalDamage = 0;
    runTotalDodges = 0;
    player.setEquippedSlot('sword');
  }

  applyStageTheme(stageIndex);
  player.applyStatLevels(progress.stats, false);
  player.reset();
  syncHotbarUI();
  boss.hidePortal();
  boss.spawnWave(stageIndex, 0, 0, -9.0, 0);
  particles.reset();
  debris.reset();
  vfx.reset();
  resetPillars();
  combat.reset();
  lockOn = false;
  syncLockOnUI();
  lockReticleEl.hidden = true;

  bossHpLag = boss.maxHp;
  playerHpLag = player.maxHp;
  skyStormBlend = 0;
  bossBarTrackEl.classList.remove('is-phase2');
  calloutBannerEl.classList.remove('is-visible');
  calloutTimer = 0;
  dodgeVignetteEl.classList.remove('is-active');
  dodgeVignetteTimer = 0;
  pendingOutcome = null;
  endBeatTimer = 0;
  lastOutcome = null;
  activeModal = null;
  pausedFromState = null;

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  document.body.dataset.bossPhase = '1';
  screenTitle.hidden = true;
  screenEnd.hidden = true;
  stageClearModal.hidden = true;
  statsModal.hidden = true;
  pauseModal.hidden = true;

  const st = STAGES[stageIndex];
  showCallout(`MÀN ${st.id} · ${st.name.toUpperCase()}`, false, 1.2);

  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }
  syncCoinUI();
  updateHud(0.016);
}

function startGame(fromGesture = true) {
  startStage(0, fromGesture, true);
}

function showStageClearModal() {
  gameState = 'stage_clear';
  document.body.dataset.state = 'stage_clear';
  clearAllInputs();
  const st = STAGES[stageIndex];
  clearStageSub.textContent = `MÀN ${st.id} · ${st.name.toUpperCase()}`;
  clearTitle.textContent = `HOÀN THÀNH MÀN ${st.id}`;
  btnNextStage.textContent = `Sang Màn ${st.id + 1}`;
  stageClearModal.hidden = false;
  sound.playVictory();
}

function showEndScreen(outcome) {
  gameState = 'gameover';
  lastOutcome = outcome;
  document.body.dataset.state = 'gameover';
  clearAllInputs();

  const isWin = outcome === 'victory';
  const st = STAGES[stageIndex];
  endSub.textContent = isWin ? 'CHINH PHỤC 3/3 MÀN' : `MÀN ${st.id} · ${st.name.toUpperCase()}`;
  endTitle.textContent = isWin ? 'CHIẾN THẮNG' : 'GỤC NGÃ';
  endTitle.classList.toggle('is-defeat', !isWin);
  statTimeLabel.textContent = isWin ? 'Tổng thời gian' : 'Thời gian trụ được';
  statTime.textContent = formatTime(isWin ? runTotalTime : combat.elapsedTime);
  statDamage.textContent = String(isWin ? runTotalDamage : combat.totalDamageDealt);
  statDodges.textContent = String(isWin ? runTotalDodges : combat.perfectDodges);
  btnRetry.textContent = isWin ? 'Chơi lại từ Màn 1' : 'Chơi lại màn này';
  screenEnd.hidden = false;
}

btnStart.addEventListener('click', () => startGame(true));
btnRetry.addEventListener('click', () => {
  const replayFromStart = lastOutcome === 'victory';
  startStage(replayFromStart ? 0 : stageIndex, true, replayFromStart);
});

syncCoinUI();
applyStageTheme(0);

// ===== Cập nhật HUD gọn nhẹ =====
function updateComboPips(pips, state, comboResetTimer, activeIdx) {
  const showIdx = state.startsWith('attack') ? activeIdx : comboResetTimer > 0 ? activeIdx : -1;
  for (let i = 0; i < 3; i++) {
    const pip = pips[i];
    pip.classList.toggle('is-active', i <= showIdx && i < 2);
    pip.classList.toggle('is-finisher', i === 2 && showIdx === 2);
  }
}

function updateHud(rawDt) {
  const st = STAGES[stageIndex];
  const isBossWave = waveIndex >= 4;
  if (isBossWave) {
    stageProgressPillEl.textContent = `Màn ${st.id}/${STAGES.length} · BOSS · ${st.name}`;
  } else {
    stageProgressPillEl.textContent = `Màn ${st.id}/${STAGES.length} · Quái ${Math.min(4, waveIndex + 1)}/4 · ${st.name}`;
  }
  bossHudEl.classList.toggle('is-minion', !isBossWave);
  bossHudEl.classList.toggle('is-summoning', wavePhase === 'summoning');
  bossNameEl.textContent = wavePhase === 'summoning' ? 'Đang triệu hồi...' : (boss.name || st.bossName);

  // Vạch trễ thanh máu quái/boss & người chơi
  const lagK = 1 - Math.exp(-3.2 * rawDt);
  bossHpLag += (boss.hp - bossHpLag) * lagK;
  playerHpLag += (player.hp - playerHpLag) * lagK;

  const bossRatio = boss.maxHp > 0 ? Math.max(0, Math.min(1, boss.hp / boss.maxHp)) : 0;
  const bossLagRatio = boss.maxHp > 0 ? Math.max(bossRatio, Math.min(1, bossHpLag / boss.maxHp)) : 0;
  bossHpFillEl.style.transform = `scaleX(${bossRatio.toFixed(4)})`;
  bossHpLagEl.style.transform = `scaleX(${bossLagRatio.toFixed(4)})`;
  bossHpNumEl.textContent = wavePhase === 'summoning' ? '—' : `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
  document.body.dataset.bossPhase = String(isBossWave ? boss.phase : 1);

  const playerRatio = Math.max(0, Math.min(1, player.hp / player.maxHp));
  const playerLagRatio = Math.max(playerRatio, Math.min(1, playerHpLag / player.maxHp));
  playerHpFillEl.style.transform = `scaleX(${playerRatio.toFixed(4)})`;
  playerHpLagEl.style.transform = `scaleX(${playerLagRatio.toFixed(4)})`;
  playerHpFillEl.classList.toggle('is-low', playerRatio <= 0.3);
  playerHpNumEl.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

  const staminaRatio = Math.max(0, Math.min(1, player.stamina / player.maxStamina));
  playerStaminaFillEl.style.transform = `scaleX(${staminaRatio.toFixed(4)})`;
  playerStaminaNumEl.textContent = `${Math.floor(player.stamina)}`;
  playerStaminaTrackEl.classList.toggle('is-depleted', player.staminaFlashTimer > 0);

  lowHpVignetteEl.style.opacity = gameState === 'playing' && playerRatio <= 0.32 ? String((0.32 - playerRatio) / 0.32 * 0.9) : '0';
  buffIndicatorEl.hidden = !player.empowered;

  // Hồi chiêu Phản đòn
  const parryFrac = Math.max(0, Math.min(1, player.parryCooldown / PLAYER.parry.cooldown));
  deskParryCdBg.style.transform = `scaleY(${parryFrac.toFixed(3)})`;
  deskSlotParry.classList.toggle('is-cooldown', parryFrac > 0.01);
  deskSlotParry.classList.toggle('is-active', player.isParrying());
  deskParryTimer.textContent = parryFrac > 0.01 ? `${player.parryCooldown.toFixed(1)}s` : '';
  parryRingFg.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - parryFrac)).toFixed(2));
  btnParry.classList.toggle('is-cooldown', parryFrac > 0.01);
  btnParry.classList.toggle('is-active', player.isParrying());

  // Hồi chiêu Lướt
  const dashFrac = Math.max(0, Math.min(1, player.dashCooldown / PLAYER.dash.cooldown));
  deskDashCdBg.style.transform = `scaleY(${dashFrac.toFixed(3)})`;
  deskSlotDash.classList.toggle('is-cooldown', dashFrac > 0.01);
  deskSlotDash.classList.toggle('is-ready-flash', player.dashReadyFlash > 0);
  deskDashTimer.textContent = dashFrac > 0.01 ? `${player.dashCooldown.toFixed(1)}s` : '';

  dashRingFg.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - dashFrac)).toFixed(2));
  btnDash.classList.toggle('is-cooldown', dashFrac > 0.01);
  btnDash.classList.toggle('is-ready-flash', player.dashReadyFlash > 0);

  // Hồi chiêu Kỹ năng lao chém 4.0s
  const skillFrac = Math.max(0, Math.min(1, player.skillCooldown / PLAYER.skill.cooldown));
  deskSkillCdBg.style.transform = `scaleY(${skillFrac.toFixed(3)})`;
  deskSlotSkill.classList.toggle('is-cooldown', skillFrac > 0.01);
  deskSkillTimer.textContent = skillFrac > 0.01 ? `${player.skillCooldown.toFixed(1)}s` : '';

  skillRingFg.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - skillFrac)).toFixed(2));
  btnSkill.classList.toggle('is-cooldown', skillFrac > 0.01);
  touchSkillTimer.textContent = skillFrac > 0.01 ? String(Math.ceil(player.skillCooldown)) : '';

  if (hotbarSkillCdBg) hotbarSkillCdBg.style.transform = `scaleY(${skillFrac.toFixed(3)})`;
  if (hotbarSlotSkill) hotbarSlotSkill.classList.toggle('is-cooldown', skillFrac > 0.01);
  if (hotbarSkillCdText) hotbarSkillCdText.textContent = skillFrac > 0.01 ? `${Math.ceil(player.skillCooldown)}` : '';

  // Combo pips
  updateComboPips(deskComboPips, player.state, player.comboResetTimer, player.attackIndex);
  updateComboPips(touchComboPips, player.state, player.comboResetTimer, player.attackIndex);

  // Callout & vignette Né Hoàn Hảo
  if (calloutTimer > 0) {
    calloutTimer -= rawDt;
    if (calloutTimer <= 0) calloutBannerEl.classList.remove('is-visible');
  }
  if (dodgeVignetteTimer > 0) {
    dodgeVignetteTimer -= rawDt;
    if (dodgeVignetteTimer <= 0) dodgeVignetteEl.classList.remove('is-active');
  }
}

// ===== Khởi tạo đồ họa mặc định & autostart =====
applyGraphicsQuality(currentQuality);

if (!isSoftwareGl) {
  try {
    renderer.compile(scene, camera);
  } catch {
    // ignore
  }
}

if (new URLSearchParams(window.location.search).get('autostart') === '1') {
  startGame(false);
}

// ===== Vòng lặp game với kẹp dt <= 0.05 & hỗ trợ pacing trên software WebGL =====
let lastTime = performance.now();
let frameId = 0;

function afterDraw(cb) {
  const gl = renderer.getContext();
  if (!gl || typeof gl.fenceSync !== 'function') {
    frameId = window.setTimeout(cb, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      frameId = window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      frameId = window.setTimeout(cb, 80);
    }
  };
  frameId = window.setTimeout(poll, 5);
}

function tick(now) {
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  // Hoạt ảnh nhẹ cho tảng đá bay, bầu trời, tia nắng và bụi nắng
  const tSec = now * 0.0005;
  for (let i = 0; i < floatingRocks.length; i++) {
    const r = floatingRocks[i];
    r.mesh.position.y = r.baseY + Math.sin(tSec + r.phase) * 0.65;
  }

  if (skyUniforms) {
    skyUniforms.uTime.value = now * 0.001;
    const stormTarget = boss.phase === 2 ? 1 : 0;
    skyStormBlend += (stormTarget - skyStormBlend) * (1 - Math.exp(-1.4 * rawDt));
    skyUniforms.uStorm.value = skyStormBlend;
    skyUniforms.topColor.value.copy(SKY_P1.top).lerp(SKY_P2.top, skyStormBlend);
    skyUniforms.midColor.value.copy(SKY_P1.mid).lerp(SKY_P2.mid, skyStormBlend);
    skyUniforms.horizonColor.value.copy(SKY_P1.horizon).lerp(SKY_P2.horizon, skyStormBlend);
    skyUniforms.bottomColor.value.copy(SKY_P1.bottom).lerp(SKY_P2.bottom, skyStormBlend);
    skyUniforms.cloudColor.value.copy(SKY_P1.cloud).lerp(SKY_P2.cloud, skyStormBlend);
    _tmpColor.copy(SKY_P1.fog).lerp(SKY_P2.fog, skyStormBlend);
    fog.color.copy(_tmpColor);
    scene.background.copy(SKY_P1.bg).lerp(SKY_P2.bg, skyStormBlend);

    const highKey = currentQuality === 'HIGH';
    const baseKey = highKey ? 1.62 : 1.65;
    keyLight.intensity = baseKey - skyStormBlend * (highKey ? 0.36 : 0.25);
  }

  if (currentQuality === 'HIGH') {
    for (let i = 0; i < sunbeams.length; i++) {
      const b = sunbeams[i];
      b.material.opacity = b.userData.baseOpacity * (0.85 + 0.15 * Math.sin(tSec * 1.4 + b.userData.phase)) * (1 - skyStormBlend * 0.52);
    }
    if (dustPoints && dustPoints.visible) {
      const posArr = dustPoints.geometry.attributes.position.array;
      const limit = ARENA.radius - 1.5;
      for (let i = 0; i < dustVelocities.length; i += 3) {
        posArr[i] += dustVelocities[i] * rawDt;
        posArr[i + 1] += dustVelocities[i + 1] * rawDt;
        posArr[i + 2] += dustVelocities[i + 2] * rawDt;
        if (posArr[i + 1] > 9.2) posArr[i + 1] = 0.6;
        if (posArr[i] * posArr[i] + posArr[i + 2] * posArr[i + 2] > limit * limit) {
          posArr[i] *= -0.9;
          posArr[i + 2] *= -0.9;
        }
      }
      dustPoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  if (gameState === 'title') {
    boss.updateIdleVisual(rawDt);
    player.updateCamera(camera, rawDt, boss, pillars, { x: 0, y: 0, z: 0 }, 0, true, false);
    lockReticleEl.hidden = true;
  } else if (gameState === 'playing') {
    updateKeyboardMove();
    const isSprintRequested = joystickState.sprinting || keysHeld.has('ShiftLeft') || keysHeld.has('ShiftRight');
    const simDt = combat.updateTiming(rawDt);

    if (simDt > 0) {
      player.update(
        simDt,
        rawDt,
        moveInput,
        boss,
        sound,
        () => (wavePhase === 'fighting' ? combat.tryTriggerPerfectDodge(player, boss) : false),
        isSprintRequested,
        pillars,
      );

      if (wavePhase === 'fighting') {
        boss.update(
          simDt,
          rawDt,
          player,
          sound,
          particles,
          (shake) => combat.addShake(shake),
          pillars,
        );
        combat.resolveCombat(player, boss, pillars);

        if (!pendingOutcome) {
          if (player.state === 'dead') {
            pendingOutcome = 'defeat';
            endBeatTimer = JUICE.endBeatDuration;
            lockOn = false;
            syncLockOnUI();
            sound.playDefeat();
          } else if (boss.state === 'DEAD') {
            const reward = boss.rewardCoins || (boss.isBoss ? 5 : 1);
            progress.coins += reward;
            saveProgress(progress);
            syncCoinUI();
            spawnDamageNumber(boss.x, boss.chestHeight + 0.55, boss.z, `+${reward} xu`, 'coin');
            sound.playCoin();

            prevLockOnBeforeDissolve = lockOn;
            lockOn = false;
            syncLockOnUI();
            boss.startDissolve(particles, sound);
            wavePhase = 'dissolving';
          }
        }
      } else if (wavePhase === 'dissolving') {
        const dissolveDone = boss.updateDissolve(rawDt, particles);
        if (dissolveDone) {
          if (boss.isBoss) {
            runTotalTime += combat.elapsedTime;
            runTotalDamage += combat.totalDamageDealt;
            runTotalDodges += combat.perfectDodges;
            if (stageIndex < STAGES.length - 1) {
              showStageClearModal();
            } else {
              sound.playVictory();
              showEndScreen('victory');
            }
          } else {
            waveIndex += 1;
            wavePhase = 'summoning';
            portalTimer = 0;
            const st = STAGES[stageIndex];
            if (waveIndex >= 4) {
              const healed = player.healRatio(ENCOUNTER_FX.preBossHealRatio, true);
              playerHpLag = Math.max(playerHpLag, player.hp);
              showCallout(`+${healed} HP · BOSS XUẤT HIỆN!`, true, 1.35);
              portalTarget = { x: 0, z: -2.6, isBoss: true };
            } else {
              const oppAng = Math.atan2(player.x, player.z) + Math.PI + (Math.random() - 0.5) * 0.55;
              portalTarget = {
                x: Math.sin(oppAng) * 12.6,
                z: Math.cos(oppAng) * 12.6,
                isBoss: false,
              };
            }
            boss.showPortal(portalTarget.x, portalTarget.z, st.portalHex, portalTarget.isBoss);
            sound.playPortal(portalTarget.isBoss);
          }
        }
      } else if (wavePhase === 'summoning') {
        portalTimer += rawDt;
        const p = Math.min(1, portalTimer / ENCOUNTER_FX.portalDuration);
        boss.updatePortal(rawDt, p);
        if (portalTimer >= ENCOUNTER_FX.portalDuration) {
          boss.hidePortal();
          const facePlayerYaw = Math.atan2(player.x - portalTarget.x, player.z - portalTarget.z);
          boss.spawnWave(stageIndex, waveIndex, portalTarget.x, portalTarget.z, facePlayerYaw);
          bossHpLag = boss.maxHp;
          bossBarTrackEl.classList.remove('is-phase2');
          wavePhase = 'fighting';
          if (prevLockOnBeforeDissolve) {
            lockOn = true;
            syncLockOnUI();
          }
          showCallout(
            boss.isBoss ? STAGES[stageIndex].bossName : boss.name.toUpperCase(),
            boss.isBoss,
            boss.isBoss ? 1.25 : 0.85,
          );
          updateHud(0.016);
        }
      }

      particles.update(simDt);
      debris.update(simDt);
      vfx.update(simDt, camera);

      // Sáng nhẹ viền khảm đồng khi người chơi áp sát giới hạn đấu trường
      const pDist = Math.hypot(player.x, player.z);
      const edgeT = THREE.MathUtils.clamp((pDist - ARENA.edgeGlowStart) / (ARENA.playerMaxRadius - ARENA.edgeGlowStart), 0, 1);
      rimGlowMat.opacity = 0.28 + edgeT * 0.42;
    }

    if (pendingOutcome) {
      endBeatTimer -= rawDt;
      if (endBeatTimer <= 0) {
        showEndScreen(pendingOutcome);
      }
    }

    player.updateCamera(camera, rawDt, boss, pillars, combat.shakeOffset, combat.shakeRoll, false, lockOn && wavePhase === 'fighting');
    updateLockReticle();
    updateFloatingNumbers(rawDt);
    updateHud(rawDt);
  } else if (gameState === 'paused' || gameState === 'stage_clear') {
    lockReticleEl.hidden = true;
    updateFloatingNumbers(rawDt * 0.25);
  } else if (gameState === 'gameover') {
    particles.update(rawDt * 0.6);
    debris.update(rawDt * 0.6);
    vfx.update(rawDt * 0.6, camera);
    player.updateCamera(camera, rawDt, boss, pillars, { x: 0, y: 0, z: 0 }, 0, false, false);
    lockReticleEl.hidden = true;
    updateFloatingNumbers(rawDt);
  }

  renderer.render(scene, camera);

  if (isSoftwareGl) {
    afterDraw(() => tick(performance.now()));
  } else {
    frameId = requestAnimationFrame(tick);
  }
}

updateViewportSize();
frameId = requestAnimationFrame(tick);

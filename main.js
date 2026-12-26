import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ARENA,
  BLESSING_STAGES,
  CAMERA,
  DEMON_MOON,
  DEV_SWORD,
  DUNGEON,
  ENCOUNTER_FX,
  FEEDBACK_FORM_CONFIG,
  FRUIT_BY_ID,
  FRUITS,
  GRAPHICS,
  HOTBAR_SLOTS,
  IGRIS,
  JUICE,
  PLAYER,
  REROLL_COSTS,
  SKINS,
  SKIN_BY_ID,
  STAGES,
  SWORDS,
  SWORD_BY_ID,
  activateDevMode,
  computeDemonMoonComboDamage,
  computeDemonMoonSkillDamage,
  computeFruitSkillDamage,
  computePlayerStats,
  computeSwordComboDamage,
  deactivateDevMode,
  detectDefaultGraphicsQuality,
  detectRuntimeEnvironment,
  formatRuntimeMetaLabel,
  getBlessingCardView,
  getBossRewardCoins,
  isDevModeActive,
  isTouchDevice,
  loadProgress,
  rollBlessingChoices,
  saveProgress,
  verifyDevAccessCode,
} from './config.js';
import { Player } from './player.js';
import { Boss, DemonMoonMasterBoss, DungeonHoundEnemy, IgrisBoss, IgrisShadowAlly, ThreeHeadedHoundBoss } from './boss.js';
import { CombatSystem, DebrisPool, ParticlePool, SoundEngine, VfxPool, cameraPullInFraction } from './combat.js';
import { createHubWorld, HUB_CONFIG } from './hub.js';
import { ADMIN_BOSS_CONFIG, AdminThangBoss, buildAdminArena } from './adminBoss.js';
import {
  MYSTERY_TOWN_CONFIG,
  TOWN_CLUE_ENTRIES,
  buildMysteryTownWorld,
  playAnvilStrikeSfx,
  playTownBellSfx,
  playTownDistortedBellSfx,
  playTownGlitchSfx,
  playTownWhisperSfx,
  readTownProgress,
  resetTownStoryKeepEndings,
  saveTownProgress,
} from './mysteryTown.js';

// ===== DOM refs =====
const canvas = document.getElementById('game-canvas');
const coinCountEl = document.getElementById('coin-count');
const btnBlessingHud = document.getElementById('btn-blessing-hud');
const blessingHudIcon = document.getElementById('blessing-hud-icon');
const blessingHudLabel = document.getElementById('blessing-hud-label');
const btnSkills = document.getElementById('btn-skills');
const skillsBadgeDot = document.getElementById('skills-badge-dot');
const btnStages = document.getElementById('btn-stages');
const btnGraphics = document.getElementById('btn-graphics');
const btnAudio = document.getElementById('btn-audio');
const btnPause = document.getElementById('btn-pause');
const iconAudioOn = document.getElementById('icon-audio-on');
const iconAudioOff = document.getElementById('icon-audio-off');

const btnStart = document.getElementById('btn-start');
const btnTitleStages = document.getElementById('btn-title-stages');
const btnTitleSkills = document.getElementById('btn-title-skills');
const btnTitleSettings = document.getElementById('btn-title-settings');
const btnRetry = document.getElementById('btn-retry');
const btnEndSkills = document.getElementById('btn-end-skills');
const btnOpenBrowser = document.getElementById('btn-open-browser');
const btnOpenBrowserLabel = document.getElementById('btn-open-browser-label');
const browserTipPopover = document.getElementById('browser-tip-popover');
const browserTipTitle = document.getElementById('browser-tip-title');
const browserTipDesc = document.getElementById('browser-tip-desc');
const btnCloseBrowserTip = document.getElementById('btn-close-browser-tip');
const btnCopyLink = document.getElementById('btn-copy-link');

const screenTitle = document.getElementById('screen-title');
const titleKnightStage = document.getElementById('title-knight-stage');
const introOverlay = document.getElementById('intro-overlay');
const hubZonePill = document.getElementById('hub-zone-pill');
const hubInteractBtn = document.getElementById('hub-interact-btn');
const hubInteractLabel = document.getElementById('hub-interact-label');
const hubSkinToast = document.getElementById('hub-skin-toast');
const screenEnd = document.getElementById('screen-end');
const endCard = document.getElementById('end-card');
const endSub = document.getElementById('end-sub');
const endTitle = document.getElementById('end-title');
const endStatsGrid = document.getElementById('end-stats-grid');
const statTimeLabel = document.getElementById('stat-time-label');
const statTime = document.getElementById('stat-time');
const statDamage = document.getElementById('stat-damage');
const statDodgesItem = document.getElementById('stat-dodges-item');
const statDodges = document.getElementById('stat-dodges');
const statCoinsItem = document.getElementById('stat-coins-item');
const statCoins = document.getElementById('stat-coins');
const statFruitsItem = document.getElementById('stat-fruits-item');
const statFruits = document.getElementById('stat-fruits');
const endTribute = document.getElementById('end-tribute');

const blessingSelectModal = document.getElementById('blessing-select-modal');
const blessingSelectSubtitle = document.getElementById('blessing-select-subtitle');
const blessingCoinsEl = document.getElementById('blessing-coins');
const blessingCardsGrid = document.getElementById('blessing-cards-grid');
const btnBlessingReroll = document.getElementById('btn-blessing-reroll');

const blessingDetailModal = document.getElementById('blessing-detail-modal');
const blessingDetailContent = document.getElementById('blessing-detail-content');
const btnBlessingDetailClose = document.getElementById('btn-blessing-detail-close');

const skillShopModal = document.getElementById('skill-shop-modal');
const skillShopSubtitle = document.getElementById('skill-shop-subtitle');
const tabShopFruits = document.getElementById('tab-shop-fruits');
const tabShopSwords = document.getElementById('tab-shop-swords');
const tabShopSkins = document.getElementById('tab-shop-skins');
const shopCoinsEl = document.getElementById('shop-coins');
const skillShopListEl = document.getElementById('skill-shop-list');
const btnShopClose = document.getElementById('btn-shop-close');

const stageSelectModal = document.getElementById('stage-select-modal');
const stageUnlockedPill = document.getElementById('stage-unlocked-pill');
const stageSelectGrid = document.getElementById('stage-select-grid');
const btnStagesClose = document.getElementById('btn-stages-close');

const pauseModal = document.getElementById('pause-modal');
const pauseModalTitle = document.getElementById('pause-modal-title');
const btnPauseGraphics = document.getElementById('btn-pause-graphics');
const btnPauseAudio = document.getElementById('btn-pause-audio');
const btnPauseSkills = document.getElementById('btn-pause-skills');
const btnPauseStages = document.getElementById('btn-pause-stages');
const btnPauseHub = document.getElementById('btn-pause-hub');
const btnPauseRestart = document.getElementById('btn-pause-restart');
const btnPauseResume = document.getElementById('btn-pause-resume');
const devCodeRow = document.getElementById('dev-code-row');
const devCodeInput = document.getElementById('dev-code-input');
const btnDevConfirm = document.getElementById('btn-dev-confirm');
const devCodeFeedback = document.getElementById('dev-code-feedback');

const adminFeedbackModalEl = document.getElementById('admin-feedback-modal');
const adminFbIntroEl = document.getElementById('admin-fb-intro');
const adminFbFormEl = document.getElementById('admin-fb-form');
const btnFbOpenFormEl = document.getElementById('btn-fb-open-form');
const btnFbCloseIntroEl = document.getElementById('btn-fb-close-intro');
const adminFbTextareaEl = document.getElementById('admin-fb-textarea');
const adminFbCounterEl = document.getElementById('admin-fb-counter');
const adminFbStatusEl = document.getElementById('admin-fb-status');
const btnFbCancelEl = document.getElementById('btn-fb-cancel');
const btnFbFallbackLinkEl = document.getElementById('btn-fb-fallback-link');
const btnFbSubmitEl = document.getElementById('btn-fb-submit');

const btnDevMenu = document.getElementById('btn-dev-menu');
const devModal = document.getElementById('dev-modal');
const btnDevAddCoins = document.getElementById('btn-dev-add-coins');
const btnDevJumpBoss = document.getElementById('btn-dev-jump-boss');
const btnDevHeal = document.getElementById('btn-dev-heal');
const btnDevExit = document.getElementById('btn-dev-exit');

const hotbarButtons = Array.from(document.querySelectorAll('#hotbar-dock .hotbar-slot'));
const hotbarSlotBrawler = document.getElementById('hotbar-slot-brawler');
const hotbarBrawlerIconWrap = document.getElementById('hotbar-brawler-icon-wrap');
const hotbarBrawlerLabel = document.getElementById('hotbar-brawler-label');
const hotbarSlotSword = document.getElementById('hotbar-slot-sword');
const hotbarSwordIconWrap = document.getElementById('hotbar-sword-icon-wrap');
const hotbarSwordLabel = document.getElementById('hotbar-sword-label');
const hotbarSlotFruit = document.getElementById('hotbar-slot-fruit');
const hotbarFruitIconWrap = document.getElementById('hotbar-fruit-icon-wrap');
const hotbarFruitLabel = document.getElementById('hotbar-fruit-label');
const hotbarSlot4IconWrap = document.getElementById('hotbar-slot4-icon-wrap');

const npcInteractBtn = document.getElementById('npc-interact-btn');
const npcInteractLabel = document.getElementById('npc-interact-label');
const npcDialogueModal = document.getElementById('npc-dialogue-modal');
const npcDialogueCard = npcDialogueModal ? npcDialogueModal.querySelector('.npc-dialogue-card') : null;
const npcDialogueKicker = document.getElementById('npc-dialogue-kicker');
const npcDialogueTitle = document.getElementById('npc-dialogue-title');
const npcDialogueText = document.getElementById('npc-dialogue-text');
const npcBtnLater = document.getElementById('npc-btn-later');
const npcBtnEnterDungeon = document.getElementById('npc-btn-enter-dungeon');
const npcBtnEnterIgris = document.getElementById('npc-btn-enter-igris');
const npcBtnClaimUnlock = document.getElementById('npc-btn-claim-unlock');
const npcBtnIgrisReturn = document.getElementById('npc-btn-igris-return');
const ariseHudWrap = document.getElementById('arise-hud-wrap');
const ariseActionBtn = document.getElementById('arise-action-btn');
const ariseActionLabel = document.getElementById('arise-action-label');
const ariseFeedbackText = document.getElementById('arise-feedback-text');
const demonUnlockModal = document.getElementById('demon-unlock-modal');
const demonUnlockIconWrap = document.getElementById('demon-unlock-icon-wrap');
const demonUnlockSkills = document.getElementById('demon-unlock-skills');
const btnDemonReturnStage10 = document.getElementById('btn-demon-return-stage10');
const btnDungeonRetryFloor = document.getElementById('btn-dungeon-retry-floor');
const btnDungeonExit = document.getElementById('btn-dungeon-exit');

const hubAdminTitleEl = document.getElementById('hub-admin-title');
const sharinganIntroEl = document.getElementById('sharingan-intro');
const adminDialogueBoxEl = document.getElementById('admin-dialogue-box');
const adminDialogueTextEl = document.getElementById('admin-dialogue-text');
const adminPcHudEl = document.getElementById('admin-pc-hud');
const adminPcTimerEl = document.getElementById('admin-pc-timer');
const adminPcFillEl = document.getElementById('admin-pc-fill');
const adminErrorOverlayEl = document.getElementById('admin-error-overlay');
const adminResultModalEl = document.getElementById('admin-result-modal');
const adminStatTimeEl = document.getElementById('admin-stat-time');
const adminStatBestEl = document.getElementById('admin-stat-best');
const adminStatWinsEl = document.getElementById('admin-stat-wins');
const btnAdminRetryEl = document.getElementById('btn-admin-retry');
const btnAdminHubEl = document.getElementById('btn-admin-hub');

const hubDecoderTitleEl = document.getElementById('hub-decoder-title');
const townQuestBarEl = document.getElementById('town-quest-bar');
const townQuestTextEl = document.getElementById('town-quest-text');
const townDirArrowEl = document.getElementById('town-dir-arrow');
const townDirSvgEl = townDirArrowEl ? townDirArrowEl.querySelector('svg') : null;
const townDirDistEl = document.getElementById('town-dir-dist');
const townJournalBtnEl = document.getElementById('town-journal-btn');
const townJournalCountEl = document.getElementById('town-journal-count');
const townInteractBtnEl = document.getElementById('town-interact-btn');
const townInteractLabelEl = document.getElementById('town-interact-label');
const townGlitchOverlayEl = document.getElementById('town-glitch-overlay');
const townDialogueModalEl = document.getElementById('town-dialogue-modal');
const townDialogueKickerEl = document.getElementById('town-dialogue-kicker');
const townDialogueSpeakerEl = document.getElementById('town-dialogue-speaker');
const townDialogueTextEl = document.getElementById('town-dialogue-text');
const townDialogueHintEl = document.getElementById('town-dialogue-hint');
const townDialogueChoicesEl = document.getElementById('town-dialogue-choices');
const townJournalModalEl = document.getElementById('town-journal-modal');
const townEndingsPillEl = document.getElementById('town-endings-pill');
const townJournalListEl = document.getElementById('town-journal-list');
const btnTownJournalCloseEl = document.getElementById('btn-town-journal-close');
const townEndingModalEl = document.getElementById('town-ending-modal');
const townEndingCardEl = townEndingModalEl ? townEndingModalEl.querySelector('.town-ending-card') : null;
const townEndingSubEl = document.getElementById('town-ending-sub');
const townEndingTitleEl = document.getElementById('town-ending-title');
const townEndingTextEl = document.getElementById('town-ending-text');
const townEndingBadgeNoteEl = document.getElementById('town-ending-badge-note');
const townEndingProgressEl = document.getElementById('town-ending-progress');
const btnTownEndContinueEl = document.getElementById('btn-town-end-continue');
const btnTownEndRestartEl = document.getElementById('btn-town-end-restart');
const btnTownEndHubEl = document.getElementById('btn-town-end-hub');
const btnTownEndGate3El = document.getElementById('btn-town-end-gate3');
const townFadeOverlayEl = document.getElementById('town-fade-overlay');
const townBadWhisperOverlayEl = document.getElementById('town-bad-whisper-overlay');
const townBadWhisperTextEl = document.getElementById('town-bad-whisper-text');

const stageClearModal = document.getElementById('stage-clear-modal');
const clearStageSub = document.getElementById('clear-stage-sub');
const clearTitle = document.getElementById('clear-title');
const clearRewardText = document.getElementById('clear-reward-text');
const btnClearBlessing = document.getElementById('btn-clear-blessing');
const btnClearSkills = document.getElementById('btn-clear-skills');
const btnNextStage = document.getElementById('btn-next-stage');

const bossHudEl = document.getElementById('boss-hud');
const stageProgressPillEl = document.getElementById('stage-progress-pill');
const bossNameEl = document.getElementById('boss-name');
const bossHpNumEl = document.getElementById('boss-hp-num');
const bossBarTrackEl = document.getElementById('boss-bar-track');
const bossHpFillEl = document.getElementById('boss-hp-fill');
const bossHpLagEl = document.getElementById('boss-hp-lag');
const bossHpFlashEl = document.getElementById('boss-hp-flash');
const bossHpDmgLayerEl = document.getElementById('boss-hp-dmg-layer');

const playerHpBarWrapEl = document.getElementById('player-hp-bar-wrap');
const playerHpTrackEl = document.getElementById('player-hp-track');
const playerHpNumEl = document.getElementById('player-hp-num');
const playerHpFillEl = document.getElementById('player-hp-fill');
const playerHpLagEl = document.getElementById('player-hp-lag');
const playerHpFlashEl = document.getElementById('player-hp-flash');
const playerHpDmgLayerEl = document.getElementById('player-hp-dmg-layer');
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
const deskAttackTitle = document.getElementById('desk-attack-title');
const deskSlotParry = document.getElementById('desk-slot-parry');
const deskParryCdBg = document.getElementById('desk-parry-cd-bg');
const deskParryTimer = document.getElementById('desk-parry-timer');
const deskSlotDash = document.getElementById('desk-slot-dash');
const deskDashCdBg = document.getElementById('desk-dash-cd-bg');
const deskDashTimer = document.getElementById('desk-dash-timer');
const deskSlotSkillZ = document.getElementById('desk-slot-skill-z');
const deskSkillZCdBg = document.getElementById('desk-skill-z-cd-bg');
const deskSkillZTitle = document.getElementById('desk-skill-z-title');
const deskSkillZTimer = document.getElementById('desk-skill-z-timer');
const deskSlotSkillX = document.getElementById('desk-slot-skill-x');
const deskSkillXCdBg = document.getElementById('desk-skill-x-cd-bg');
const deskSkillXTitle = document.getElementById('desk-skill-x-title');
const deskSkillXTimer = document.getElementById('desk-skill-x-timer');
const deskComboPips = Array.from(document.querySelectorAll('#desk-combo-pips .pip'));

const cameraSwipeZone = document.getElementById('camera-swipe-zone');
const joystickZone = document.getElementById('joystick-zone');
const joystickBase = document.getElementById('joystick-base');
const joystickKnob = document.getElementById('joystick-knob');
const btnLock = document.getElementById('btn-lock');
const btnAttack = document.getElementById('btn-attack');
const touchAttackIcon = document.getElementById('touch-attack-icon');
const touchAttackLabel = document.getElementById('touch-attack-label');
const btnParry = document.getElementById('btn-parry');
const btnDash = document.getElementById('btn-dash');
const btnSkillZ = document.getElementById('btn-skill-z');
const btnSkillX = document.getElementById('btn-skill-x');
const skillZRingFg = document.getElementById('skill-z-ring-fg');
const skillXRingFg = document.getElementById('skill-x-ring-fg');
const touchSkillZIcon = document.getElementById('touch-skill-z-icon');
const touchSkillXIcon = document.getElementById('touch-skill-x-icon');
const touchSkillZLabel = document.getElementById('touch-skill-z-label');
const touchSkillXLabel = document.getElementById('touch-skill-x-label');
const touchSkillZTimer = document.getElementById('touch-skill-z-timer');
const touchSkillXTimer = document.getElementById('touch-skill-x-timer');
const parryRingFg = document.getElementById('parry-ring-fg');
const dashRingFg = document.getElementById('dash-ring-fg');
const touchComboPips = Array.from(document.querySelectorAll('#touch-combo-pips .pip'));
const RING_CIRCUMFERENCE = 2 * Math.PI * 29;

const touchMode = isTouchDevice();
if (touchMode) {
  document.body.classList.add('is-touch');
}

bossNameEl.textContent = STAGES[0].bossName;

// ===== Icon SVG 2 tông nét dày đồng bộ =====
const WEAPON_SVG = {
  sword: `<svg class="btn-icon btn-icon--lg svg-2tone" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon class="svg-fill-tone" points="19,3 21,5 9.5,16.5 7.5,14.5"></polygon><path d="M14.5 17.5L3 6V3h3l11.5 11.5"></path><path d="M7 15l12-12 2 2-12 12"></path><path d="M5 13l6 6"></path><path d="M4 20l3-3"></path></svg>`,
  brawler: `<svg class="btn-icon btn-icon--lg svg-2tone" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M6 12.5V8a1.6 1.6 0 0 1 3 0v3V6.8a1.6 1.6 0 0 1 3 0V11V7.2a1.6 1.6 0 0 1 3 0V11V8.6a1.5 1.5 0 0 1 3 0v5.2a5.5 5.5 0 0 1-5.5 5.5H10a4 4 0 0 1-4-4v-2.8z"></path><path d="M6 12.5V8a1.6 1.6 0 0 1 3 0v3.5"></path><path d="M9 11V6.8a1.6 1.6 0 0 1 3 0V11"></path><path d="M12 11V7.2a1.6 1.6 0 0 1 3 0V11.5"></path><path d="M15 11.5V8.6a1.5 1.5 0 0 1 3 0v5.2a5.5 5.5 0 0 1-5.5 5.5H10a4 4 0 0 1-4-4v-2.8"></path></svg>`,
};

const EMPTY_FRUIT_SVG = `<svg class="hotbar-icon svg-2tone" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M12 5a6.5 6.5 0 0 1 6.5 6.5c0 4-3 7.5-6.5 7.5s-6.5-3.5-6.5-7.5A6.5 6.5 0 0 1 12 5z"></path><path d="M12 5c0-1.8 1.4-2.8 3-2.8"></path><path d="M12 5a6.5 6.5 0 0 1 6.5 6.5c0 4-3 7.5-6.5 7.5s-6.5-3.5-6.5-7.5A6.5 6.5 0 0 1 12 5z"></path><path d="M9.5 11.5l2.5 2.5 2.5-2.5"></path></svg>`;

function getFruitSvg(fruitId, size = 22) {
  const w = size;
  const cls = 'svg-2tone';
  switch (fruitId) {
    case 'rubber':
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle class="svg-fill-tone" cx="12" cy="12" r="8"></circle><path d="M8 14c0-3 2-5 5-5 2.2 0 3.5 1.3 3.5 3 0 2-1.8 3.2-3.8 3.2-1.5 0-2.7-.8-2.7-2.2"></path><path d="M5 17l3-3"></path></svg>`;
    case 'lightning':
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon class="svg-fill-tone" points="13,2 4,14 11,14 10,22 20,10 13,10"></polygon><polygon points="13,2 4,14 11,14 10,22 20,10 13,10"></polygon></svg>`;
    case 'flame':
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M12 2c2.8 3.4 6 6.2 6 10.5a6 6 0 1 1-12 0c0-2.4 1-4.5 2.5-6.2.2 1.6 1 2.7 2.2 3.2C10.5 6.8 11 4.2 12 2z"></path><path d="M12 2c2.8 3.4 6 6.2 6 10.5a6 6 0 1 1-12 0c0-2.4 1-4.5 2.5-6.2.2 1.6 1 2.7 2.2 3.2C10.5 6.8 11 4.2 12 2z"></path><path d="M12 18.5a2.4 2.4 0 0 0 2.4-2.4c0-1.3-.9-2.2-2.4-3.3-1.5 1.1-2.4 2-2.4 3.3a2.4 2.4 0 0 0 2.4 2.4z"></path></svg>`;
    case 'ice':
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon class="svg-fill-tone" points="12,3 15.5,8.5 21,12 15.5,15.5 12,21 8.5,15.5 3,12 8.5,8.5"></polygon><line x1="12" y1="2.5" x2="12" y2="21.5"></line><line x1="3.5" y1="7.5" x2="20.5" y2="16.5"></line><line x1="20.5" y1="7.5" x2="3.5" y2="16.5"></line></svg>`;
    case 'dragon':
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M4 17c2-6 5-10 9-12l-1 4 4-2c-1 4 1 7 4 9-3 2-6 3-10 3-3 0-5-.8-6-2z"></path><path d="M4 17c2-6 5-10 9-12l-1 4 4-2c-1 4 1 7 4 9-3 2-6 3-10 3-3 0-5-.8-6-2z"></path><circle cx="12.5" cy="12.5" r="1.4" fill="currentColor" stroke="none"></circle></svg>`;
    default:
      return EMPTY_FRUIT_SVG;
  }
}

function getFruitSkillSvg(fruitId, key) {
  if (key === 'z') return getFruitSvg(fruitId, 20);
  // Chiêu X mang hình vòng bùng nổ / thiên giáng
  return `<svg class="svg-2tone" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle class="svg-fill-tone" cx="12" cy="12" r="7.5"></circle><polygon points="12,3 14.4,9.6 21,12 14.4,14.4 12,21 9.6,14.4 3,12 9.6,9.6"></polygon></svg>`;
}

function getDemonMoonSkillSvg(key) {
  if (key === 'z') {
    return `<svg class="svg-2tone" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M16.5 3.5A8.5 8.5 0 1 0 20.5 16a7 7 0 1 1-4-12.5z"></path><path d="M16.5 3.5A8.5 8.5 0 1 0 20.5 16a7 7 0 1 1-4-12.5z"></path><path d="M11 11l6-2-2 6"></path></svg>`;
  }
  return `<svg class="svg-2tone" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle class="svg-fill-tone" cx="12" cy="12" r="5"></circle><line x1="12" y1="2" x2="12" y2="7"></line><line x1="12" y1="17" x2="12" y2="22"></line><line x1="2" y1="12" x2="7" y2="12"></line><line x1="17" y1="12" x2="22" y2="12"></line></svg>`;
}

function mountDemonMoonIconImg(container, fallbackSize = 26, imgBoxClass = '') {
  if (!container) return;
  if (imgBoxClass) container.classList.add(imgBoxClass);
  container.innerHTML = '';
  const img = document.createElement('img');
  img.className = 'fruit-icon-img';
  img.src = DEMON_MOON.icon;
  img.alt = DEMON_MOON.name;
  img.decoding = 'async';
  img.draggable = false;
  img.addEventListener(
    'error',
    () => {
      if (imgBoxClass) container.classList.remove(imgBoxClass);
      container.innerHTML = WEAPON_SVG.brawler;
    },
    { once: true },
  );
  container.appendChild(img);
}

function mountFruitIconImg(container, fruitId, fallbackSize = 26, imgBoxClass = '') {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit || !fruit.icon) {
    if (imgBoxClass) container.classList.remove(imgBoxClass);
    container.innerHTML = getFruitSvg(fruitId, fallbackSize);
    return;
  }
  if (imgBoxClass) container.classList.add(imgBoxClass);
  container.innerHTML = '';
  const img = document.createElement('img');
  img.className = 'fruit-icon-img';
  img.src = fruit.icon;
  img.alt = fruit.fullName;
  img.decoding = 'async';
  img.draggable = false;
  img.addEventListener(
    'error',
    () => {
      if (imgBoxClass) container.classList.remove(imgBoxClass);
      container.innerHTML = getFruitSvg(fruitId, fallbackSize);
    },
    { once: true },
  );
  container.appendChild(img);
}

function mountSwordIconImg(container, swordId, fallbackSize = 26, imgBoxClass = '') {
  const sword = SWORD_BY_ID[swordId] || SWORD_BY_ID.rune;
  if (!sword || !sword.icon) {
    if (imgBoxClass) container.classList.remove(imgBoxClass);
    container.innerHTML = getSwordSvg(swordId, fallbackSize);
    return;
  }
  if (imgBoxClass) container.classList.add(imgBoxClass);
  container.innerHTML = '';
  const img = document.createElement('img');
  img.className = 'fruit-icon-img';
  img.src = sword.icon;
  img.alt = sword.fullName || sword.name;
  img.decoding = 'async';
  img.draggable = false;
  img.addEventListener(
    'error',
    () => {
      if (imgBoxClass) container.classList.remove(imgBoxClass);
      container.innerHTML = getSwordSvg(swordId, fallbackSize);
    },
    { once: true },
  );
  container.appendChild(img);
}

function getSwordSvg(swordId, size = 22) {
  const w = size;
  const cls = 'svg-2tone';
  switch (swordId) {
    case 'wado':
      // Katana mảnh trắng thanh thoát, tsuba tròn đơn giản
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M20 3.5c-3 1.2-7.4 4.8-12.2 9.6l1.7 1.7C14.4 10 18.2 6.2 20 3.5z"></path><path d="M20 3.5c-3 1.2-7.4 4.8-12.2 9.6l1.7 1.7C14.4 10 18.2 6.2 20 3.5z"></path><circle cx="7.4" cy="15.2" r="2.1"></circle><path d="M3.8 19.6l2.4-2.8"></path></svg>`;
    case 'sandai':
      // Katana nguyền rủa với tsuba chữ thập sắc nhọn
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M20.5 3c-3.5 1-8.2 4.8-13 9.8l2 2c5-4.8 9.2-9 11-11.8z"></path><path d="M20.5 3c-3.5 1-8.2 4.8-13 9.8l2 2c5-4.8 9.2-9 11-11.8z"></path><path d="M5.5 11.8l5.8 5.8"></path><path d="M10.8 12.2l-5.2 5.2"></path><path d="M3.5 20.5l3-3"></path></svg>`;
    case 'shusui':
      // Hắc kiếm lưỡi rộng với đường sóng trăng khuyết
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M21 3c-4 1-9.2 4.6-14 9.6l2.4 2.4c5-4.8 9.4-8.8 11.6-12z"></path><path d="M21 3c-4 1-9.2 4.6-14 9.6l2.4 2.4c5-4.8 9.4-8.8 11.6-12z"></path><path d="M11 11.2c1.2-.2 2.2-1 2.8-2"></path><polygon points="6.2,13.6 9.6,17 7.6,17.8 5.4,15.6"></polygon><path d="M3.5 20.5l2.7-2.7"></path></svg>`;
    case 'enma':
      // Thần kiếm Diêm Vương với tsuba cánh hoa & tia sấm tím
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path class="svg-fill-tone" d="M20.8 3c-3.8 1.1-8.8 4.9-13.5 9.8l2.2 2.2c5-4.8 9.2-8.8 11.3-12z"></path><path d="M20.8 3c-3.8 1.1-8.8 4.9-13.5 9.8l2.2 2.2c5-4.8 9.2-8.8 11.3-12z"></path><path d="M5.2 12.2c1.4 0 2.6.8 3.2 2 .8.4 1.6 1.2 2 2.4"></path><path d="M14.5 3.5l-1.5 2.5h2.2l-1.4 2.4"></path><path d="M3.4 20.6l3.2-3.2"></path></svg>`;
    default:
      // Kiếm Cổ Ngữ mặc định
      return `<svg class="${cls}" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon class="svg-fill-tone" points="19,3 21,5 9.5,16.5 7.5,14.5"></polygon><path d="M14.5 17.5L3 6V3h3l11.5 11.5"></path><path d="M7 15l12-12 2 2-12 12"></path><path d="M5 13l6 6"></path><path d="M4 20l3-3"></path></svg>`;
  }
}

// ===== Khởi tạo 1 WebGL context duy nhất =====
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

// ===== Renderer & Scene =====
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

const THEME_EXPOSURES = {
  default: 0.96,
  stage5: 0.96,
  stage10: 0.95,
  stage15: 0.99,
  stage20: 0.94,
  stage25: 0.93,
};

let composer = null;
let composerRenderPass = null;
let bloomPass = null;
let bloomInitFailed = false;
let bloomPulseExtra = 0;
let bloomPulseTimer = 0;
let bloomPulseDuration = 0.12;
let contextLost = false;

function triggerBloomPulse(peakStrength = 0.32, duration = 0.12) {
  if (currentQuality !== 'HIGH' || !bloomPass) return;
  const base = GRAPHICS.HIGH.bloomStrength ?? 0.24;
  const extra = Math.max(0, peakStrength - base);
  if (extra <= 0) return;
  const curRemaining = bloomPulseDuration > 0 ? bloomPulseExtra * (bloomPulseTimer / bloomPulseDuration) : 0;
  if (extra >= curRemaining) {
    bloomPulseExtra = extra;
    bloomPulseDuration = Math.max(0.06, duration);
    bloomPulseTimer = bloomPulseDuration;
  }
}

function disposeHighComposer() {
  try {
    if (composer) {
      if (composer.renderTarget1 && typeof composer.renderTarget1.dispose === 'function') composer.renderTarget1.dispose();
      if (composer.renderTarget2 && typeof composer.renderTarget2.dispose === 'function') composer.renderTarget2.dispose();
      if (typeof composer.dispose === 'function') composer.dispose();
    }
    if (bloomPass && typeof bloomPass.dispose === 'function') {
      bloomPass.dispose();
    }
  } catch {
    // ignore disposal error
  }
  composer = null;
  composerRenderPass = null;
  bloomPass = null;
  try {
    renderer.setRenderTarget(null);
  } catch {
    // ignore
  }
}

function syncComposerSize() {
  if (!composer || !viewportW || !viewportH) return;
  try {
    const pr = renderer.getPixelRatio();
    composer.setPixelRatio(pr);
    composer.setSize(viewportW, viewportH);
    if (bloomPass && bloomPass.resolution) {
      const halfBufW = Math.max(1, Math.floor(viewportW * pr * 0.5));
      const halfBufH = Math.max(1, Math.floor(viewportH * pr * 0.5));
      bloomPass.resolution.set(halfBufW, halfBufH);
    }
  } catch {
    disposeHighComposer();
    bloomInitFailed = true;
  }
}

function ensureHighComposer() {
  if (contextLost || bloomInitFailed) return null;
  if (composer) {
    if (composerRenderPass) {
      composerRenderPass.scene = scene;
      composerRenderPass.camera = camera;
    }
    return composer;
  }
  if (isSoftwareGl && !renderer.capabilities.isWebGL2) return null;
  try {
    const pr = renderer.getPixelRatio();
    const halfBufW = Math.max(1, Math.floor(viewportW * pr * 0.5));
    const halfBufH = Math.max(1, Math.floor(viewportH * pr * 0.5));
    const comp = new EffectComposer(renderer);
    comp.setPixelRatio(pr);
    comp.setSize(viewportW, viewportH);
    const renderPass = new RenderPass(scene, camera);
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(halfBufW, halfBufH),
      GRAPHICS.HIGH.bloomStrength ?? 0.24,
      GRAPHICS.HIGH.bloomRadius ?? 0.35,
      GRAPHICS.HIGH.bloomThreshold ?? 1.05,
    );
    const outputPass = new OutputPass();
    comp.addPass(renderPass);
    comp.addPass(bloom);
    comp.addPass(outputPass);
    composer = comp;
    composerRenderPass = renderPass;
    bloomPass = bloom;
    syncComposerSize();
    renderer.setRenderTarget(null);
    return composer;
  } catch {
    disposeHighComposer();
    bloomInitFailed = true;
    return null;
  }
}

function renderCurrentFrame(rawDt, hubMode = false) {
  if (contextLost) return;
  const gl = renderer.getContext?.();
  if (gl && typeof gl.isContextLost === 'function' && gl.isContextLost()) return;

  if (currentQuality === 'HIGH' && !bloomInitFailed && composer && bloomPass && composerRenderPass) {
    composerRenderPass.scene = scene;
    composerRenderPass.camera = camera;
    if (hubMode) {
      bloomPass.strength = GRAPHICS.HIGH.bloomStrength ?? 0.22;
    } else {
      const baseStrength = GRAPHICS.HIGH.bloomStrength ?? 0.24;
      if (bloomPulseTimer > 0) {
        bloomPulseTimer = Math.max(0, bloomPulseTimer - rawDt);
        const frac = bloomPulseDuration > 0 ? bloomPulseTimer / bloomPulseDuration : 0;
        bloomPass.strength = baseStrength + bloomPulseExtra * frac;
        if (bloomPulseTimer === 0) bloomPulseExtra = 0;
      } else {
        bloomPass.strength = baseStrength;
      }
    }
    try {
      composer.render(rawDt);
      renderer.setRenderTarget(null);
      return;
    } catch {
      disposeHighComposer();
      bloomInitFailed = true;
    }
  }
  try {
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  } catch {
    // ignore transient context error
  }
}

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
const SAND_SKY_P1 = {
  top: new THREE.Color(0x7c4618),
  mid: new THREE.Color(0xc97d2e),
  horizon: new THREE.Color(0xf2c67e),
  bottom: new THREE.Color(0x8f5d2a),
  cloud: new THREE.Color(0xffe1ac),
  fog: new THREE.Color(0xd9a05c),
  bg: new THREE.Color(0xc97d2e),
};
const SAND_SKY_P2 = {
  top: new THREE.Color(0x522b0e),
  mid: new THREE.Color(0x9b5a20),
  horizon: new THREE.Color(0xdba25e),
  bottom: new THREE.Color(0x69401c),
  cloud: new THREE.Color(0xf0c283),
  fog: new THREE.Color(0xb67b3e),
  bg: new THREE.Color(0x9b5a20),
};
const DEFAULT_SKY_BOTTOM = SKY_P1.bottom.clone();
const DEFAULT_SKY_HORIZON = SKY_P1.horizon.clone();
const DEFAULT_SKY_CLOUD = SKY_P1.cloud.clone();
const DEFAULT_SKY_FOG = SKY_P1.fog.clone();
const _tmpColor = new THREE.Color();

const scene = new THREE.Scene();
scene.background = SKY_P1.bg.clone();
const fog = new THREE.FogExp2(SKY_P1.fog.getHex(), GRAPHICS.HIGH.fogDensity);
scene.fog = fog;

const camera = new THREE.PerspectiveCamera(CAMERA.fovNormal, window.innerWidth / window.innerHeight, 0.25, 220);

let bakedHighEnvMap = null;
function getHighEnvMap() {
  if (bakedHighEnvMap) return bakedHighEnvMap;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 16, 12);
    const domeMat = new THREE.MeshBasicMaterial({ color: 0x6ea6dc, side: THREE.BackSide });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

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

// ===== Ánh sáng nắng trưa trong trẻo (giữ nguyên cho mọi màn) =====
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

const igrisAmbientLight = new THREE.AmbientLight(0x4d73b8, 0);
igrisAmbientLight.visible = false;
scene.add(igrisAmbientLight);

const hubAmbientLight = new THREE.AmbientLight(0xfff4df, 0);
hubAmbientLight.visible = false;
scene.add(hubAmbientLight);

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

// ===== Bầu trời nắng trưa & Tia nắng =====
const sunbeams = [];
let skyMesh = null;
let skyUniforms = null;
let sunFlareGroup = null;
let dustPoints = null;
let dustVelocities = null;
let skyStormBlend = 0;
let activeSkyMode = 'default'; // 'default' | 'stage10' | 'stage25'
let sandPoints = null;
let sandVelocities = null;
let mysticSkyMesh = null;
let mysticSkyTex = null;
let mysticStars = null;
let mysticStarGeo = null;
let mysticStarMat = null;

function disposeStageSpecialSky() {
  if (sandPoints) {
    scene.remove(sandPoints);
    sandPoints.geometry?.dispose?.();
    sandPoints.material?.dispose?.();
    sandPoints = null;
    sandVelocities = null;
  }
  if (mysticStars) {
    scene.remove(mysticStars);
    mysticStarGeo?.dispose?.();
    mysticStarMat?.dispose?.();
    mysticStars = null;
    mysticStarGeo = null;
    mysticStarMat = null;
  }
  if (mysticSkyMesh) {
    scene.remove(mysticSkyMesh);
    mysticSkyMesh.geometry?.dispose?.();
    mysticSkyMesh.material?.dispose?.();
    mysticSkyMesh = null;
  }
  if (mysticSkyTex) {
    mysticSkyTex.dispose();
    mysticSkyTex = null;
  }
}

function buildSandstormParticles() {
  const isHigh = currentQuality === 'HIGH';
  const count = isHigh ? 190 : 90;
  const positions = new Float32Array(count * 3);
  sandVelocities = new Float32Array(count * 3);
  const spread = ARENA.radius + 11;
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() * 2 - 1) * spread;
    positions[i * 3 + 1] = 0.35 + Math.random() * 8.6;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * spread;
    sandVelocities[i * 3] = 10.5 + Math.random() * 7.5;
    sandVelocities[i * 3 + 1] = -0.35 + Math.random() * 0.7;
    sandVelocities[i * 3 + 2] = 1.6 + Math.random() * 2.4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffd28a,
    size: isHigh ? 0.24 : 0.28,
    transparent: true,
    opacity: isHigh ? 0.56 : 0.44,
    depthWrite: false,
    fog: true,
  });
  sandPoints = new THREE.Points(geo, mat);
  sandPoints.frustumCulled = false;
  scene.add(sandPoints);
}

function createMysticSkyTexture() {
  const w = 1024;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  // Nền trời vũ trụ tím-chàm huyền ảo
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#120a2f');
  grad.addColorStop(0.28, '#21144f');
  grad.addColorStop(0.5, '#2b1b5e');
  grad.addColorStop(0.68, '#3b1e58');
  grad.addColorStop(0.84, '#1b1a44');
  grad.addColorStop(1.0, '#0c0b24');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dải cực quang đa sắc (cyan, magenta, vàng kim)
  const ribbons = [
    { y: 150, amp: 28, freq: 2.0, phase: 0.4, color: 'rgba(56, 232, 255, 0.28)', width: 58 },
    { y: 192, amp: 34, freq: 3.0, phase: 1.8, color: 'rgba(232, 72, 212, 0.26)', width: 64 },
    { y: 228, amp: 22, freq: 2.0, phase: 3.1, color: 'rgba(255, 206, 86, 0.22)', width: 42 },
    { y: 120, amp: 24, freq: 4.0, phase: 0.9, color: 'rgba(130, 120, 255, 0.24)', width: 46 },
  ];
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const rb of ribbons) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) {
      const t = (x / w) * Math.PI * 2;
      const py = rb.y + Math.sin(t * rb.freq + rb.phase) * rb.amp + Math.cos(t * (rb.freq + 1) - rb.phase) * (rb.amp * 0.35);
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.strokeStyle = rb.color;
    ctx.lineWidth = rb.width;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.strokeStyle = rb.color.replace(/0\.\d+\)$/, '0.45)');
    ctx.lineWidth = rb.width * 0.22;
    ctx.stroke();
  }
  ctx.restore();

  // Ấn ký thiên văn đồng tâm & đường vạch cổ ngữ trên vòm trời
  const drawSealRing = (cx, cy, r, color, dashes = false) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    if (dashes) ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.lineTo(cx + Math.cos(a) * (r + 6), cy + Math.sin(a) * (r + 6));
      ctx.stroke();
    }
    ctx.restore();
  };
  drawSealRing(w * 0.25, 138, 56, 'rgba(255, 222, 138, 0.36)', false);
  drawSealRing(w * 0.25, 138, 78, 'rgba(104, 240, 255, 0.28)', true);
  drawSealRing(w * 0.75, 162, 62, 'rgba(244, 134, 255, 0.32)', false);
  drawSealRing(w * 0.75, 162, 86, 'rgba(255, 214, 118, 0.24)', true);

  // Chòm sao nối nét
  const constellations = [
    [[110, 88], [156, 74], [196, 102], [234, 86], [268, 122]],
    [[410, 96], [448, 72], [492, 92], [536, 118], [574, 88]],
    [[648, 112], [692, 82], [730, 108], [776, 76]],
    [[862, 126], [904, 92], [948, 112], [984, 82]],
  ];
  ctx.strokeStyle = 'rgba(196, 232, 255, 0.42)';
  ctx.lineWidth = 1.25;
  for (const pts of constellations) {
    ctx.beginPath();
    pts.forEach(([x, y], idx) => {
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    for (const [x, y] of pts) {
      ctx.fillStyle = '#fff9df';
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bụi sao lấp lánh khắp vòm trời
  const colors = ['#ffffff', '#a5f3fc', '#f9a8d4', '#fde68a', '#c4b5fd'];
  for (let i = 0; i < 320; i++) {
    const sx = Math.random() * w;
    const sy = Math.random() * h * 0.78;
    const sr = 0.6 + Math.random() * 1.9;
    ctx.fillStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.35 + Math.random() * 0.62;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Vầng nhật/nguyệt huyền ảo ngang chân trời
  const gGlow = ctx.createLinearGradient(0, h * 0.44, 0, h * 0.64);
  gGlow.addColorStop(0.0, 'rgba(255, 198, 112, 0.0)');
  gGlow.addColorStop(0.5, 'rgba(116, 212, 255, 0.24)');
  gGlow.addColorStop(1.0, 'rgba(232, 92, 200, 0.0)');
  ctx.fillStyle = gGlow;
  ctx.fillRect(0, h * 0.44, w, h * 0.2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function buildMysticSkyDome() {
  mysticSkyTex = createMysticSkyTexture();
  const geo = new THREE.SphereGeometry(138, 32, 20);
  const mat = new THREE.MeshBasicMaterial({
    map: mysticSkyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  mysticSkyMesh = new THREE.Mesh(geo, mat);
  scene.add(mysticSkyMesh);

  if (currentQuality === 'HIGH') {
    const starCount = 150;
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0x9ff6ff),
      new THREE.Color(0xffb5f0),
      new THREE.Color(0xffe79e),
      new THREE.Color(0xffffff),
    ];
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const rad = 98 + Math.random() * 24;
      pos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
      pos[i * 3 + 1] = Math.cos(phi) * rad + 6;
      pos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
      const c = palette[i % palette.length];
      col[i * 3] = c.r * 1.18;
      col[i * 3 + 1] = c.g * 1.18;
      col[i * 3 + 2] = c.b * 1.18;
    }
    mysticStarGeo = new THREE.BufferGeometry();
    mysticStarGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    mysticStarGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    mysticStarMat = new THREE.PointsMaterial({
      size: 0.92,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      fog: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    });
    mysticStars = new THREE.Points(mysticStarGeo, mysticStarMat);
    scene.add(mysticStars);
  }
}

function applyStageSkyEnvironment(idx) {
  disposeStageSpecialSky();
  if (inDungeon) {
    if (skyMesh) skyMesh.visible = false;
    return;
  }
  const preset = GRAPHICS[currentQuality];
  const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, idx))];

  if (idx === 9) {
    // Màn 10: Bầu trời bão cát sa mạc (sáng rõ để nhìn chiêu đỏ & boss)
    activeSkyMode = 'stage10';
    if (skyMesh) skyMesh.visible = true;
    SKY_P1.top.copy(SAND_SKY_P1.top);
    SKY_P1.mid.copy(SAND_SKY_P1.mid);
    SKY_P1.horizon.copy(SAND_SKY_P1.horizon);
    SKY_P1.bottom.copy(SAND_SKY_P1.bottom);
    SKY_P1.cloud.copy(SAND_SKY_P1.cloud);
    SKY_P1.fog.copy(SAND_SKY_P1.fog);
    SKY_P1.bg.copy(SAND_SKY_P1.bg);
    hemiLight.color.setHex(0xffddb0);
    hemiLight.groundColor.setHex(0x6e4a28);
    keyLight.color.setHex(0xffe9c2);
    keyLight.position.set(18, 34, 14);
    rimLight.color.setHex(0xffc985);
    scene.background.copy(SAND_SKY_P1.bg);
    fog.color.copy(SAND_SKY_P1.fog);
    fog.density = preset.useStandardMaterial ? 0.0115 : 0.0075;
    scene.fog = fog;
    if (sunFlareGroup) sunFlareGroup.visible = Boolean(preset.showSunFlare);
    for (let i = 0; i < sunbeams.length; i++) {
      sunbeams[i].visible = i < preset.sunbeamsVisible;
    }
    buildSandstormParticles();
    return;
  }

  if (idx === 24) {
    // Màn 25: Vòm trời huyền ảo đa sắc xoay chậm
    activeSkyMode = 'stage25';
    if (skyMesh) skyMesh.visible = false;
    if (sunFlareGroup) sunFlareGroup.visible = false;
    for (let i = 0; i < sunbeams.length; i++) {
      sunbeams[i].visible = false;
    }
    hemiLight.color.setHex(0xb8c8ff);
    hemiLight.groundColor.setHex(0x3a2654);
    keyLight.color.setHex(0xfff1d6);
    keyLight.position.set(16, 36, 12);
    rimLight.color.setHex(0xd4a8ff);
    scene.background.setHex(0x1f1446);
    if (preset.fogEnabled) {
      fog.color.setHex(0x2d1f54);
      fog.density = 0.0042;
      scene.fog = fog;
    } else {
      scene.fog = null;
    }
    buildMysticSkyDome();
    return;
  }

  // Mặc định & Màn 20 (giữ nguyên 100%)
  activeSkyMode = 'default';
  if (skyMesh) skyMesh.visible = true;
  SKY_P1.top.setHex(st.skyTop);
  SKY_P1.mid.setHex(st.skyMid);
  SKY_P1.horizon.copy(DEFAULT_SKY_HORIZON);
  SKY_P1.bottom.copy(DEFAULT_SKY_BOTTOM);
  SKY_P1.cloud.copy(DEFAULT_SKY_CLOUD);
  SKY_P1.fog.copy(DEFAULT_SKY_FOG);
  SKY_P1.bg.setHex(st.skyMid);
  hemiLight.color.setHex(0xb5d9ff);
  hemiLight.groundColor.setHex(0x3b4452);
  keyLight.color.setHex(0xfff4db);
  keyLight.position.set(16, 36, 12);
  rimLight.color.setHex(0xd4e8ff);
  scene.background.copy(SKY_P1.bg);
  fog.color.copy(SKY_P1.fog);
  if (preset.fogEnabled) {
    fog.density = preset.fogDensity;
    scene.fog = fog;
  } else {
    scene.fog = null;
  }
  if (sunFlareGroup) sunFlareGroup.visible = Boolean(preset.showSunFlare);
  for (let i = 0; i < sunbeams.length; i++) {
    sunbeams[i].visible = i < preset.sunbeamsVisible;
  }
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

        if (h > 0.03) {
          vec2 cuv = dir.xz / (h + 0.28);
          float drift = uTime * 0.015;
          float w1 = sin(cuv.x * 2.1 + drift) * cos(cuv.y * 1.7 - drift * 0.6);
          float w2 = sin(cuv.x * 4.3 - drift * 1.2 + cuv.y * 2.8) * 0.5;
          float cloudMask = smoothstep(0.32, 0.88, w1 + w2) * smoothstep(0.03, 0.2, h) * (1.0 - smoothstep(0.6, 0.96, h));
          col = mix(col, cloudColor, cloudMask * mix(0.34, 0.48, uStorm));
        }

        float sunAmt = max(dot(dir, sunDir), 0.0);
        float sunFade = mix(1.0, 0.42, uStorm);
        col += vec3(1.0, 0.97, 0.88) * pow(sunAmt, 16.0) * 0.26 * sunFade;
        col += vec3(1.0, 0.98, 0.92) * pow(sunAmt, 180.0) * 0.72 * sunFade;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);
}

function buildSunAndAtmosphere() {
  sunFlareGroup = new THREE.Group();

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

// ===== Đại dương nắng trưa, bọt sóng ven bờ & dải gió lướt cao (tái sử dụng 100%, zero GC) =====
const OCEAN_Y = -6.2;
let oceanGroup = null;
let oceanColorTex = null;
let oceanGlintTex = null;
let oceanMat = null;
let oceanGlintMesh = null;
let oceanGlintMat = null;
let shoreFoamMesh = null;
let shoreFoamMat = null;
const windRibbons = [];
let activeWindCap = GRAPHICS.HIGH.windRibbonCount;

function createOceanWaveTextures() {
  const size = 256;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#1d7ca8';
  cCtx.fillRect(0, 0, size, size);

  // Vệt sóng liền mạch (vẽ lặp biên 3x3 để không bao giờ lộ đường nối UV)
  for (let i = 0; i < 46; i++) {
    const bx = ((i * 67) % size);
    const by = ((i * 43) % size);
    const len = 26 + (i % 5) * 8;
    const isBright = i % 3 === 0;
    cCtx.strokeStyle = isBright ? 'rgba(116, 214, 240, 0.42)' : 'rgba(14, 84, 122, 0.36)';
    cCtx.lineWidth = isBright ? 2.4 : 3.6;
    cCtx.lineCap = 'round';
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = bx + ox;
        const py = by + oy;
        cCtx.beginPath();
        cCtx.moveTo(px - len * 0.5, py);
        cCtx.quadraticCurveTo(px, py - (isBright ? 5 : -4), px + len * 0.5, py);
        cCtx.stroke();
      }
    }
  }
  const colorTex = new THREE.CanvasTexture(cCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.wrapS = THREE.RepeatWrapping;
  colorTex.wrapT = THREE.RepeatWrapping;
  colorTex.repeat.set(16, 16);
  colorTex.needsUpdate = true;

  // Texture ánh nắng lấp lánh trên đỉnh sóng (chỉ bật ở mức Cao)
  const gCanvas = document.createElement('canvas');
  gCanvas.width = size;
  gCanvas.height = size;
  const gCtx = gCanvas.getContext('2d');
  for (let i = 0; i < 54; i++) {
    const gx = ((i * 53 + 19) % size);
    const gy = ((i * 89 + 11) % size);
    const r = 4 + (i % 4) * 2.2;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const grad = gCtx.createRadialGradient(gx + ox, gy + oy, 0, gx + ox, gy + oy, r * 2.2);
        grad.addColorStop(0.0, 'rgba(255, 252, 232, 0.85)');
        grad.addColorStop(0.45, 'rgba(186, 240, 255, 0.34)');
        grad.addColorStop(1.0, 'rgba(186, 240, 255, 0.0)');
        gCtx.fillStyle = grad;
        gCtx.fillRect(gx + ox - r * 2.2, gy + oy - r * 2.2, r * 4.4, r * 4.4);
      }
    }
  }
  const glintTex = new THREE.CanvasTexture(gCanvas);
  glintTex.colorSpace = THREE.SRGBColorSpace;
  glintTex.wrapS = THREE.RepeatWrapping;
  glintTex.wrapT = THREE.RepeatWrapping;
  glintTex.repeat.set(20, 20);
  glintTex.needsUpdate = true;

  return { colorTex, glintTex };
}

function createShoreFoamTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;
  const g = ctx.createRadialGradient(c, c, c * 0.62, c, c, c * 0.99);
  g.addColorStop(0.0, 'rgba(240, 252, 255, 0.0)');
  g.addColorStop(0.18, 'rgba(240, 252, 255, 0.82)');
  g.addColorStop(0.38, 'rgba(204, 244, 255, 0.45)');
  g.addColorStop(0.62, 'rgba(245, 253, 255, 0.58)');
  g.addColorStop(0.84, 'rgba(186, 236, 252, 0.24)');
  g.addColorStop(1.0, 'rgba(186, 236, 252, 0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createWindRibbonTexture() {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  for (let x = 0; x < w; x++) {
    const u = x / (w - 1);
    const tip = Math.pow(Math.sin(u * Math.PI), 0.95);
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0.0)');
    g.addColorStop(0.35, `rgba(232, 248, 255, ${(tip * 0.55).toFixed(3)})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${(tip * 0.92).toFixed(3)})`);
    g.addColorStop(0.65, `rgba(232, 248, 255, ${(tip * 0.55).toFixed(3)})`);
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 1, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildOceanAndWind() {
  oceanGroup = new THREE.Group();
  const { colorTex, glintTex } = createOceanWaveTextures();
  oceanColorTex = colorTex;
  oceanGlintTex = glintTex;

  const seaGeo = new THREE.CircleGeometry(141, 48);
  seaGeo.rotateX(-Math.PI / 2);
  oceanMat = new THREE.MeshBasicMaterial({
    map: oceanColorTex,
    color: 0xffffff,
    fog: true,
  });
  const seaMesh = new THREE.Mesh(seaGeo, oceanMat);
  seaMesh.position.y = OCEAN_Y;
  oceanGroup.add(seaMesh);

  oceanGlintMat = new THREE.MeshBasicMaterial({
    map: oceanGlintTex,
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
  });
  oceanGlintMesh = new THREE.Mesh(seaGeo, oceanGlintMat);
  oceanGlintMesh.position.y = OCEAN_Y + 0.03;
  oceanGroup.add(oceanGlintMesh);

  // Vòng bọt sóng trắng ven chân đảo đá
  const foamGeo = new THREE.RingGeometry(ARENA.radius + 4.8, ARENA.radius + 8.3, 64);
  foamGeo.rotateX(-Math.PI / 2);
  const foamUv = foamGeo.attributes.uv;
  const foamPos = foamGeo.attributes.position;
  const maxR = ARENA.radius + 8.3;
  for (let i = 0; i < foamPos.count; i++) {
    const px = foamPos.getX(i);
    const pz = foamPos.getZ(i);
    foamUv.setXY(i, 0.5 + px / (maxR * 2), 0.5 + pz / (maxR * 2));
  }
  foamUv.needsUpdate = true;
  shoreFoamMat = new THREE.MeshBasicMaterial({
    map: createShoreFoamTexture(),
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: true,
  });
  shoreFoamMesh = new THREE.Mesh(foamGeo, shoreFoamMat);
  shoreFoamMesh.position.y = OCEAN_Y + 0.05;
  oceanGroup.add(shoreFoamMesh);
  scene.add(oceanGroup);

  // Pool dải gió lướt cong mảnh ở trên cao (y = 2.2..8.5, không che vệt đỏ boss dưới đất)
  const windGeo = new THREE.PlaneGeometry(0.3, 6.2, 1, 12);
  windGeo.rotateX(-Math.PI / 2);
  const wPos = windGeo.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const pz = wPos.getZ(i);
    const frac = (pz + 3.1) / 6.2;
    const arch = Math.sin(frac * Math.PI);
    wPos.setX(i, wPos.getX(i) * (0.25 + 0.75 * arch) + Math.sin(frac * Math.PI * 1.5) * 0.55);
    wPos.setY(i, arch * 0.42);
  }
  windGeo.computeVertexNormals();

  const windTex = createWindRibbonTexture();
  const windYaw = Math.atan2(0.86, -0.51);
  const maxRibbons = GRAPHICS.HIGH.windRibbonCount;
  for (let i = 0; i < maxRibbons; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: windTex,
      color: i % 3 === 0 ? 0xf8fcff : 0xdbf4ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: true,
    });
    const mesh = new THREE.Mesh(windGeo, mat);
    const life = 2.6 + (i % 4) * 0.55;
    const phase = (i / maxRibbons) * life;
    mesh.rotation.y = windYaw;
    scene.add(mesh);
    windRibbons.push({
      mesh,
      mat,
      x: ((i * 19.7) % 66) - 33,
      y: 2.3 + ((i * 1.37) % 6.1),
      z: ((i * 23.3) % 66) - 33,
      speed: 9.5 + (i % 5) * 1.8,
      life: phase,
      maxLife: life,
      baseOpacity: 0.22 + (i % 3) * 0.06,
      scaleLen: 0.85 + (i % 4) * 0.22,
    });
  }
}

function updateOceanAndWind(rawDt, tNowSec) {
  if (oceanColorTex) {
    oceanColorTex.offset.x = (oceanColorTex.offset.x + rawDt * 0.032) % 1;
    oceanColorTex.offset.y = (oceanColorTex.offset.y - rawDt * 0.019) % 1;
  }
  if (oceanGlintTex && oceanGlintMesh?.visible) {
    oceanGlintTex.offset.x = (oceanGlintTex.offset.x + rawDt * 0.048) % 1;
    oceanGlintTex.offset.y = (oceanGlintTex.offset.y + rawDt * 0.024) % 1;
  }
  if (oceanMat) {
    _tmpColor.setHex(0xffffff).lerp(_oceanStormTint, skyStormBlend);
    oceanMat.color.copy(_tmpColor);
  }
  if (shoreFoamMesh && shoreFoamMat) {
    const wavePulse = Math.sin(tNowSec * 1.75);
    const sc = 1.0 + wavePulse * 0.026;
    shoreFoamMesh.scale.set(sc, 1, sc);
    shoreFoamMesh.rotation.y += rawDt * 0.022;
    shoreFoamMat.opacity = 0.64 + wavePulse * 0.14;
  }

  const dx = 0.86;
  const dz = -0.51;
  for (let i = 0; i < windRibbons.length; i++) {
    const w = windRibbons[i];
    if (i >= activeWindCap) {
      w.mesh.visible = false;
      continue;
    }
    w.mesh.visible = true;
    w.life += rawDt;
    if (w.life >= w.maxLife) {
      w.life = 0;
      w.x = -34 + (Math.random() - 0.5) * 28;
      w.z = 22 + (Math.random() - 0.5) * 44;
      w.y = 2.25 + Math.random() * 6.1;
    }
    w.x += dx * w.speed * rawDt;
    w.z += dz * w.speed * rawDt;
    if (w.x > 38) w.x -= 76;
    if (w.z < -38) w.z += 76;
    const t = w.life / w.maxLife;
    const env = Math.sin(t * Math.PI);
    w.mesh.position.set(w.x, w.y + Math.sin(t * Math.PI * 2 + i) * 0.25, w.z);
    w.mesh.scale.set(1, 1, w.scaleLen * (0.85 + env * 0.35));
    w.mat.opacity = w.baseOpacity * env * (1 + skyStormBlend * 0.25);
  }
}
const _oceanStormTint = new THREE.Color(0x90abbf);

// ===== Quản lý 1 đấu trường duy nhất trong bộ nhớ & chuyển map theo mốc 5/10/15/20/25 =====
const arenaGroup = new THREE.Group();
scene.add(arenaGroup);

const arenaMaterialEntries = [];
const arenaDisposables = { geometries: [], materials: [], textures: [] };
const floatingRocks = [];
const pillars = [];
let rimGlowMat = null;
let distantRuinsMesh = null;
let currentArenaThemeId = null;
let sanctuaryNpc = null;
const sanctuaryMeshes = [];
let heraldNpc = null;
const heraldMeshes = [];

function trackArenaGeo(geo) {
  arenaDisposables.geometries.push(geo);
  return geo;
}

function trackArenaTex(tex) {
  if (tex) arenaDisposables.textures.push(tex);
  return tex;
}

function regArenaMat(stdOpts, lambertOpts) {
  const entry = {
    std: new THREE.MeshStandardMaterial(stdOpts),
    low: new THREE.MeshLambertMaterial(lambertOpts),
  };
  arenaMaterialEntries.push(entry);
  arenaDisposables.materials.push(entry.std, entry.low);
  return entry;
}

function disposeCurrentArena() {
  while (arenaGroup.children.length > 0) {
    arenaGroup.remove(arenaGroup.children[0]);
  }
  for (const g of arenaDisposables.geometries) g.dispose();
  for (const m of arenaDisposables.materials) m.dispose();
  for (const t of arenaDisposables.textures) t.dispose();
  arenaDisposables.geometries.length = 0;
  arenaDisposables.materials.length = 0;
  arenaDisposables.textures.length = 0;
  arenaMaterialEntries.length = 0;
  floatingRocks.length = 0;
  pillars.length = 0;
  rimGlowMat = null;
  distantRuinsMesh = null;
  sanctuaryNpc = null;
  sanctuaryMeshes.length = 0;
  heraldNpc = null;
  heraldMeshes.length = 0;
}

function createArenaTextures(size, buildPbrMaps, themeId) {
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

  const paletteMap = {
    default: { bg: '#6c7684', bandA: 'rgba(90,99,114,0.42)', bandB: 'rgba(128,138,152,0.28)', inlay: 'rgba(218,178,92,0.88)', seam: 'rgba(62,70,82,0.68)', roughBase: '#d7d7d7', metalBase: '#101010', inlayRough: '#383838', inlayMetal: '#d8d8d8' },
    stage5: { bg: '#8f8675', bandA: 'rgba(122,113,96,0.42)', bandB: 'rgba(156,148,128,0.28)', inlay: 'rgba(196,158,72,0.84)', seam: 'rgba(72,68,54,0.72)', roughBase: '#dcdcdc', metalBase: '#0d0d0d', inlayRough: '#545454', inlayMetal: '#b0b0b0' },
    stage10: { bg: '#507294', bandA: 'rgba(64,100,136,0.44)', bandB: 'rgba(116,162,202,0.3)', inlay: 'rgba(186,230,253,0.9)', seam: 'rgba(34,58,86,0.65)', roughBase: '#2d2d2d', metalBase: '#3c3c3c', inlayRough: '#181818', inlayMetal: '#e6e6e6' },
    stage15: { bg: '#262c36', bandA: 'rgba(32,37,46,0.52)', bandB: 'rgba(52,60,74,0.36)', inlay: 'rgba(245,184,58,0.94)', seam: 'rgba(14,17,24,0.78)', roughBase: '#b8b8b8', metalBase: '#181818', inlayRough: '#2a2a2a', inlayMetal: '#eaeaea' },
    stage20: { bg: '#d8e0eb', bandA: 'rgba(198,210,226,0.48)', bandB: 'rgba(238,244,252,0.36)', inlay: 'rgba(108,162,218,0.88)', seam: 'rgba(130,146,168,0.6)', roughBase: '#585858', metalBase: '#222222', inlayRough: '#222222', inlayMetal: '#e2e2e2' },
    stage25: { bg: '#eadfc9', bandA: 'rgba(220,204,174,0.45)', bandB: 'rgba(250,242,224,0.38)', inlay: 'rgba(234,174,48,0.96)', seam: 'rgba(148,124,84,0.58)', roughBase: '#646464', metalBase: '#1f1f1f', inlayRough: '#202020', inlayMetal: '#f0f0f0' },
  };
  const pal = paletteMap[themeId] || paletteMap.default;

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
    rCtx.fillStyle = pal.roughBase;
    rCtx.fillRect(0, 0, size, size);

    metalCanvas = document.createElement('canvas');
    metalCanvas.width = size;
    metalCanvas.height = size;
    mCtx = metalCanvas.getContext('2d');
    mCtx.fillStyle = pal.metalBase;
    mCtx.fillRect(0, 0, size, size);
  }

  const s = size / 512;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, size, size);

  const bandRadii = [248, 224, 178, 128, 78, 36];
  for (let i = 0; i < bandRadii.length - 1; i++) {
    const outerR = bandRadii[i] * s;
    const innerR = bandRadii[i + 1] * s;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
    ctx.fillStyle = i % 2 === 0 ? pal.bandA : pal.bandB;
    ctx.fill();
  }

  const specks = buildPbrMaps ? 3800 : 1100;
  let seed = 1337 + themeId.length * 97;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < specks; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = (1.2 + rand() * 4.0) * s;
    if (themeId === 'stage5' && Math.hypot(x - cx, y - cy) > 155 * s && rand() > 0.72) {
      ctx.fillStyle = `rgba(${78 + Math.floor(rand() * 24)}, ${106 + Math.floor(rand() * 28)}, 54, 0.34)`;
    } else if (themeId === 'stage20' || themeId === 'stage25') {
      const v = 195 + Math.floor(rand() * 48);
      ctx.fillStyle = `rgba(${v}, ${v - 4}, ${themeId === 'stage25' ? v - 18 : v + 6}, 0.25)`;
    } else if (themeId === 'stage15') {
      const v = 26 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgba(${v}, ${v + 4}, ${v + 12}, 0.32)`;
    } else {
      const v = 84 + Math.floor(rand() * 52);
      ctx.fillStyle = `rgba(${v - 4}, ${v + 1}, ${v + 9}, 0.26)`;
    }
    ctx.fillRect(x, y, w, w);

    if (bCtx) {
      const bv = 96 + Math.floor(rand() * 68);
      bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.32)`;
      bCtx.fillRect(x, y, w, w);
    }
  }

  for (let i = 0; i < bandRadii.length; i++) {
    const r = bandRadii[i] * s;
    const isInlay = i === 1 || i === 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = isInlay ? pal.inlay : pal.seam;
    ctx.lineWidth = (i === 0 ? 6 : isInlay ? 4.4 : 2.6) * s;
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
      rCtx.strokeStyle = pal.inlayRough;
      rCtx.lineWidth = 5 * s;
      rCtx.stroke();

      mCtx.beginPath();
      mCtx.arc(cx, cy, r, 0, Math.PI * 2);
      mCtx.strokeStyle = pal.inlayMetal;
      mCtx.lineWidth = 5 * s;
      mCtx.stroke();
    }
  }

  // Hoa văn đặc trưng từng map mốc
  if (themeId === 'stage15') {
    // Rãnh bát giác vàng Hắc Thạch Điện
    for (const rad of [195 * s, 102 * s]) {
      ctx.beginPath();
      for (let k = 0; k <= 8; k++) {
        const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = pal.inlay;
      ctx.lineWidth = 4.2 * s;
      ctx.stroke();
    }
  } else if (themeId === 'stage20') {
    // Cặp chữ cổ ngữ trung tâm Bạch Kim Thánh Điện
    for (const off of [-42 * s, 42 * s]) {
      ctx.beginPath();
      ctx.arc(cx + off, cy, 24 * s, 0, Math.PI * 2);
      ctx.strokeStyle = pal.inlay;
      ctx.lineWidth = 3.6 * s;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + off, cy - 16 * s);
      ctx.lineTo(cx + off, cy + 16 * s);
      ctx.moveTo(cx + off - 12 * s, cy);
      ctx.lineTo(cx + off + 12 * s, cy);
      ctx.stroke();
    }
  } else if (themeId === 'stage25') {
    // Vòng mặt trời vàng rực trung tâm Thái Dương Thần Điện
    ctx.beginPath();
    ctx.arc(cx, cy, 52 * s, 0, Math.PI * 2);
    ctx.strokeStyle = pal.inlay;
    ctx.lineWidth = 6 * s;
    ctx.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 52 * s, cy + Math.sin(a) * 52 * s);
      ctx.lineTo(cx + Math.cos(a) * 116 * s, cy + Math.sin(a) * 116 * s);
      ctx.strokeStyle = pal.inlay;
      ctx.lineWidth = (i % 2 === 0 ? 4.5 : 2.2) * s;
      ctx.stroke();
    }
  }

  const spokes = themeId === 'stage10' ? 12 : 16;
  for (let i = 0; i < spokes; i++) {
    const ang = (i / spokes) * Math.PI * 2;
    const x1 = cx + Math.cos(ang) * 36 * s;
    const y1 = cy + Math.sin(ang) * 36 * s;
    const x2 = cx + Math.cos(ang) * 248 * s;
    const y2 = cy + Math.sin(ang) * 248 * s;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = i % 4 === 0 ? pal.inlay : pal.seam;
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
  }

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const colorTex = trackArenaTex(new THREE.CanvasTexture(colorCanvas));
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = buildPbrMaps ? maxAniso : 1;

  if (!buildPbrMaps) {
    return { colorTex, bumpTex: null, roughnessTex: null, metalnessTex: null };
  }

  const bumpTex = trackArenaTex(new THREE.CanvasTexture(bumpCanvas));
  bumpTex.anisotropy = maxAniso;
  const roughnessTex = trackArenaTex(new THREE.CanvasTexture(roughCanvas));
  roughnessTex.anisotropy = maxAniso;
  const metalnessTex = trackArenaTex(new THREE.CanvasTexture(metalCanvas));
  metalnessTex.anisotropy = maxAniso;

  return { colorTex, bumpTex, roughnessTex, metalnessTex };
}

function createMergedGeometry(parts) {
  const geos = [];
  const mat4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();

  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    euler.set(part.rx || 0, part.ry || 0, part.rz || 0);
    quat.setFromEuler(euler);
    pos.set(part.px || 0, part.py || 0, part.pz || 0);
    scl.set(part.sx ?? 1, part.sy ?? 1, part.sz ?? 1);
    mat4.compose(pos, quat, scl);
    g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return merged ? trackArenaGeo(merged) : null;
}

function buildArenaForTheme(themeId) {
  disposeCurrentArena();
  currentArenaThemeId = themeId;

  const highTex = createArenaTextures(GRAPHICS.HIGH.textureSize, true, themeId);
  const lowTex = createArenaTextures(GRAPHICS.LOW.textureSize, false, themeId);

  const themeMats = {
    default: { stone: 0x6f7986, stoneLow: 0x7c8694, under: 0x4b5563, underLow: 0x566170, trim: 0xc2963f, trimLow: 0xd0a24a, ruins: 0x6f7f94, rim: 0xe3b14d, floorEnv: 0.34 },
    stage5: { stone: 0x918775, stoneLow: 0x9e9482, under: 0x595e4c, underLow: 0x666b57, trim: 0x6c8046, trimLow: 0x788e52, ruins: 0x898272, rim: 0xd97706, floorEnv: 0.32 },
    stage10: { stone: 0x5d82a6, stoneLow: 0x6d93b8, under: 0x354d68, underLow: 0x415c7a, trim: 0xa5e6ff, trimLow: 0xbae6fd, ruins: 0x739bc2, rim: 0xbae6fd, floorEnv: 0.85 },
    stage15: { stone: 0x2a313d, stoneLow: 0x353e4d, under: 0x181c24, underLow: 0x222833, trim: 0xe6a82e, trimLow: 0xf5b942, ruins: 0x3b4454, rim: 0xf59e0b, floorEnv: 0.44 },
    stage20: { stone: 0xd4dde8, stoneLow: 0xe0e8f2, under: 0x7a899c, underLow: 0x8b99ab, trim: 0x7eb8e6, trimLow: 0x93c5fd, ruins: 0xc6d2e0, rim: 0xe2e8f0, floorEnv: 0.56 },
    stage25: { stone: 0xe8ddc6, stoneLow: 0xf0e6d2, under: 0x8f7d61, underLow: 0x9e8b6d, trim: 0xe8a92c, trimLow: 0xf5b83b, ruins: 0xdacbb0, rim: 0xfbbf24, floorEnv: 0.62 },
  }[themeId] || { stone: 0x6f7986, stoneLow: 0x7c8694, under: 0x4b5563, underLow: 0x566170, trim: 0xc2963f, trimLow: 0xd0a24a, ruins: 0x6f7f94, rim: 0xe3b14d, floorEnv: 0.34 };

  const floorMat = regArenaMat(
    {
      color: 0xffffff,
      map: highTex.colorTex,
      bumpMap: highTex.bumpTex,
      bumpScale: themeId === 'stage10' ? 0.05 : 0.14,
      roughnessMap: highTex.roughnessTex,
      roughness: 1.0,
      metalnessMap: highTex.metalnessTex,
      metalness: 1.0,
      envMapIntensity: themeMats.floorEnv,
    },
    { color: 0xffffff, map: lowTex.colorTex },
  );
  const stoneMat = regArenaMat(
    { color: themeMats.stone, roughness: themeId === 'stage10' ? 0.32 : 0.78, metalness: themeId === 'stage10' ? 0.35 : 0.1, envMapIntensity: 0.38 },
    { color: themeMats.stoneLow },
  );
  const rockUnderMat = regArenaMat(
    { color: themeMats.under, roughness: 0.92, metalness: 0.04, envMapIntensity: 0.28 },
    { color: themeMats.underLow },
  );
  const trimMat = regArenaMat(
    {
      color: themeMats.trim,
      roughness: themeId === 'stage10' ? 0.18 : 0.3,
      metalness: themeId === 'stage5' ? 0.22 : 0.8,
      emissive: themeId === 'stage25' ? 0x3b2606 : themeId === 'stage10' ? 0x0c2d48 : 0x000000,
      emissiveIntensity: themeId === 'stage25' || themeId === 'stage10' ? 0.25 : 0,
      envMapIntensity: 0.72,
    },
    { color: themeMats.trimLow },
  );

  // Sàn tròn chính
  const floorGeo = trackArenaGeo(new THREE.CylinderGeometry(ARENA.radius, ARENA.radius + 0.35, ARENA.floorThickness, 48));
  const floorMesh = new THREE.Mesh(floorGeo, floorMat.std);
  floorMesh.position.y = -ARENA.floorThickness / 2;
  floorMesh.receiveShadow = true;
  floorMesh.userData.matEntry = floorMat;
  arenaGroup.add(floorMesh);

  // Nền vách đá đảo cổ vát dốc gồ ghề mở rộng xuống biển (chỉ để nhìn, giữ nguyên vùng di chuyển)
  const cliffTopR = ARENA.radius + 0.35;
  const cliffMidR = ARENA.radius + 5.8;
  const cliffBotR = ARENA.radius + 9.2;
  const upperCliffGeo = trackArenaGeo(new THREE.CylinderGeometry(cliffTopR, cliffMidR, 4.6, 26, 3));
  const uPos = upperCliffGeo.attributes.position;
  for (let i = 0; i < uPos.count; i++) {
    const px = uPos.getX(i);
    const py = uPos.getY(i);
    const pz = uPos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 1.0 && py < 2.1) {
      const ang = Math.atan2(pz, px);
      const ridge = 1.0 + Math.sin(ang * 7.0 + py * 0.85) * 0.065 + Math.cos(ang * 13.0) * 0.035;
      uPos.setX(i, px * ridge);
      uPos.setZ(i, pz * ridge);
    }
  }
  upperCliffGeo.computeVertexNormals();
  const upperCliffMesh = new THREE.Mesh(upperCliffGeo, rockUnderMat.std);
  upperCliffMesh.position.y = -ARENA.floorThickness - 2.1;
  upperCliffMesh.receiveShadow = true;
  upperCliffMesh.userData.matEntry = rockUnderMat;
  arenaGroup.add(upperCliffMesh);

  const lowerReefGeo = trackArenaGeo(new THREE.CylinderGeometry(cliffMidR - 0.3, cliffBotR, 4.6, 22, 2));
  const lPos = lowerReefGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const px = lPos.getX(i);
    const py = lPos.getY(i);
    const pz = lPos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 1.0) {
      const ang = Math.atan2(pz, px);
      const ridge = 1.0 + Math.sin(ang * 6.0 - py * 0.6) * 0.08 + Math.cos(ang * 11.0) * 0.04;
      lPos.setX(i, px * ridge);
      lPos.setZ(i, pz * ridge);
    }
  }
  lowerReefGeo.computeVertexNormals();
  const lowerReefMesh = new THREE.Mesh(lowerReefGeo, rockUnderMat.std);
  lowerReefMesh.position.y = OCEAN_Y - 1.5;
  lowerReefMesh.userData.matEntry = rockUnderMat;
  arenaGroup.add(lowerReefMesh);

  // Mỏm đá ven bờ vươn ra mặt nước (1 draw call gộp gọn)
  const shoreRockBase = new THREE.DodecahedronGeometry(1.0, 0);
  const shoreParts = [];
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + 0.22;
    const rad = ARENA.radius + 4.8 + (i % 3) * 1.45;
    const h = 2.6 + (i % 4) * 0.75;
    shoreParts.push({
      geo: shoreRockBase,
      px: Math.cos(ang) * rad,
      py: OCEAN_Y + h * 0.22,
      pz: Math.sin(ang) * rad,
      rx: (i % 3 - 1) * 0.2,
      ry: ang,
      rz: 0.14,
      sx: 2.2 + (i % 3) * 0.7,
      sy: h,
      sz: 1.9 + ((i + 1) % 3) * 0.6,
    });
  }
  shoreRockBase.dispose();
  const mergedShore = createMergedGeometry(shoreParts);
  if (mergedShore) {
    const shoreMesh = new THREE.Mesh(mergedShore, rockUnderMat.std);
    shoreMesh.userData.matEntry = rockUnderMat;
    arenaGroup.add(shoreMesh);
  }

  // Viền đá bo quanh đấu trường
  const curbGeo = trackArenaGeo(new THREE.TorusGeometry(ARENA.radius + 0.12, 0.42, 8, 56));
  curbGeo.rotateX(Math.PI / 2);
  const curbMesh = new THREE.Mesh(curbGeo, stoneMat.std);
  curbMesh.position.y = 0.12;
  curbMesh.receiveShadow = true;
  curbMesh.userData.matEntry = stoneMat;
  arenaGroup.add(curbMesh);

  // Gộp toàn bộ khối kiến trúc viền ngoài + cổng vòm (Màn 20 & 25) bằng mergeGeometries()
  const baseBox = new THREE.BoxGeometry(1, 1, 1);
  const baseCyl = new THREE.CylinderGeometry(0.5, 0.6, 1, 8);
  const basePrism = new THREE.CylinderGeometry(0.45, 0.62, 1, 6);
  const stoneParts = [];
  const trimParts = [];

  if (themeId === 'stage5') {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + 0.1;
      const r = ARENA.radius + 0.25;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      if (i % 2 === 0) {
        const h = 1.2 + (i % 5) * 0.42;
        stoneParts.push({ geo: baseCyl, px, py: h * 0.5, pz, rx: (i % 3 - 1) * 0.08, ry: -ang, rz: 0.06, sx: 0.9, sy: h, sz: 0.9 });
      } else {
        stoneParts.push({ geo: baseBox, px, py: 0.35, pz, ry: -ang + Math.PI / 2, sx: 1.5, sy: 0.55, sz: 0.72 });
      }
      if (i % 4 === 0) {
        trimParts.push({ geo: baseBox, px, py: 0.2, pz, ry: -ang, sx: 1.3, sy: 0.34, sz: 0.9 });
      }
    }
  } else if (themeId === 'stage10') {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.18;
      const r = ARENA.radius + 0.28;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      const h = 1.4 + (i % 3) * 0.65;
      trimParts.push({ geo: basePrism, px, py: h * 0.5, pz, ry: ang, sx: 0.68, sy: h, sz: 0.68 });
      stoneParts.push({ geo: baseBox, px, py: 0.25, pz, ry: -ang, sx: 1.3, sy: 0.45, sz: 0.9 });
    }
  } else if (themeId === 'stage15') {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.13;
      const r = ARENA.radius + 0.26;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      const h = 1.6 + (i % 2) * 0.7;
      stoneParts.push({ geo: baseBox, px, py: h * 0.5, pz, ry: -ang + Math.PI / 2, sx: 1.05, sy: h, sz: 0.7 });
      trimParts.push({ geo: baseBox, px, py: h + 0.08, pz, ry: -ang + Math.PI / 2, sx: 1.15, sy: 0.18, sz: 0.78 });
    }
  } else if (themeId === 'stage20' || themeId === 'stage25') {
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const r = ARENA.radius + 0.24;
      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      if (pz < -16.5 && Math.abs(px) < 4.5) continue; // Chừa chỗ cho Cổng Vòm lớn sau lưng Boss
      stoneParts.push({ geo: baseCyl, px, py: 1.05, pz, sx: 0.72, sy: 2.1, sz: 0.72 });
      trimParts.push({ geo: baseBox, px, py: 2.18, pz, ry: -ang, sx: 0.98, sy: 0.22, sz: 0.98 });
    }
    // Cổng vòm thánh tích phía sau Boss (z = -19.1, trang trí ngoài vùng di chuyển)
    const gateZ = -19.1;
    const gateSpan = themeId === 'stage25' ? 4.4 : 3.9;
    const gateH = themeId === 'stage25' ? 9.4 : 8.2;
    stoneParts.push({ geo: baseBox, px: -gateSpan, py: gateH * 0.5, pz: gateZ, sx: 1.55, sy: gateH, sz: 1.55 });
    stoneParts.push({ geo: baseBox, px: gateSpan, py: gateH * 0.5, pz: gateZ, sx: 1.55, sy: gateH, sz: 1.55 });
    stoneParts.push({ geo: baseBox, px: 0, py: gateH + 0.65, pz: gateZ, sx: gateSpan * 2 + 2.6, sy: 1.35, sz: 1.8 });
    trimParts.push({ geo: baseBox, px: 0, py: gateH + 1.45, pz: gateZ, sx: gateSpan * 1.4, sy: 0.42, sz: 1.4 });
    trimParts.push({ geo: baseBox, px: -gateSpan, py: 1.2, pz: gateZ, sx: 1.72, sy: 0.3, sz: 1.72 });
    trimParts.push({ geo: baseBox, px: gateSpan, py: 1.2, pz: gateZ, sx: 1.72, sy: 0.3, sz: 1.72 });
    if (themeId === 'stage25') {
      const sunDiscGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.32, 16);
      sunDiscGeo.rotateX(Math.PI / 2);
      trimParts.push({ geo: sunDiscGeo, px: 0, py: gateH + 3.15, pz: gateZ, sx: 1, sy: 1, sz: 1 });
      sunDiscGeo.dispose();
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.13;
      const px = Math.cos(ang) * (ARENA.radius + 0.16);
      const pz = Math.sin(ang) * (ARENA.radius + 0.16);
      const target = i % 3 === 0 ? trimParts : stoneParts;
      target.push({ geo: baseBox, px, py: 0.32, pz, ry: -ang + Math.PI / 2, sx: 1.15, sy: 0.34, sz: 0.56 });
    }
  }

  baseBox.dispose();
  baseCyl.dispose();
  basePrism.dispose();

  if (stoneParts.length > 0) {
    const mergedStone = createMergedGeometry(stoneParts);
    if (mergedStone) {
      const m = new THREE.Mesh(mergedStone, stoneMat.std);
      m.userData.matEntry = stoneMat;
      arenaGroup.add(m);
    }
  }
  if (trimParts.length > 0) {
    const mergedTrim = createMergedGeometry(trimParts);
    if (mergedTrim) {
      const m = new THREE.Mesh(mergedTrim, trimMat.std);
      m.userData.matEntry = trimMat;
      arenaGroup.add(m);
    }
  }

  // Đường viền khảm quanh mép đấu trường
  const glowRingGeo = trackArenaGeo(new THREE.RingGeometry(ARENA.radius - 0.52, ARENA.radius - 0.18, 64));
  glowRingGeo.rotateX(-Math.PI / 2);
  rimGlowMat = new THREE.MeshBasicMaterial({
    color: themeMats.rim,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  arenaDisposables.materials.push(rimGlowMat);
  const glowRing = new THREE.Mesh(glowRingGeo, rimGlowMat);
  glowRing.position.y = 0.025;
  arenaGroup.add(glowRing);

  // 6 cột đá cổ có thể bị boss lao trúng làm vỡ (cùng tọa độ & bán kính va chạm ở mọi màn)
  const plinthGeo = trackArenaGeo(new THREE.BoxGeometry(2.2, 0.72, 2.2));
  const capGeo = trackArenaGeo(new THREE.BoxGeometry(1.9, 0.42, 1.9));
  const stubGeo = trackArenaGeo(new THREE.CylinderGeometry(0.88, 1.02, 0.92, 7));
  const shardGeo = trackArenaGeo(new THREE.DodecahedronGeometry(0.36, 0));
  const chipGeo = trackArenaGeo(new THREE.DodecahedronGeometry(0.24, 0));
  const bandGeo = trackArenaGeo(new THREE.CylinderGeometry(1.02, 1.04, 0.18, 8));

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
    const colGeo = trackArenaGeo(new THREE.CylinderGeometry(p.colRadius * 0.9, p.colRadius, p.height, 8));
    const col = new THREE.Mesh(colGeo, stoneMat.std);
    col.position.y = p.height / 2 + 0.55;
    col.rotation.z = (p.angle % 0.3 - 0.15) * 0.12;
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.matEntry = stoneMat;
    intactGroup.add(col);

    const band = new THREE.Mesh(bandGeo, trimMat.std);
    band.position.y = 1.15;
    band.userData.matEntry = trimMat;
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

    arenaGroup.add(pGroup);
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

  // Các cụm đá đảo xa nhô lên khỏi mặt biển nắng trưa
  const rockGeo = trackArenaGeo(new THREE.ConeGeometry(1.0, 2.4, 7));
  const distantDefs = [
    { angle: 0.65, dist: 50, y: OCEAN_Y + 1.4, s: [4.8, 3.8, 4.4] },
    { angle: 1.5, dist: 62, y: OCEAN_Y + 2.0, s: [6.5, 4.6, 5.6] },
    { angle: 2.32, dist: 54, y: OCEAN_Y + 1.5, s: [5.4, 3.6, 4.6] },
    { angle: 3.12, dist: 64, y: OCEAN_Y + 2.2, s: [6.2, 4.8, 5.2] },
    { angle: 3.92, dist: 56, y: OCEAN_Y + 1.6, s: [4.6, 4.0, 4.2] },
    { angle: 4.78, dist: 66, y: OCEAN_Y + 2.4, s: [7.0, 5.0, 5.8] },
    { angle: 5.52, dist: 52, y: OCEAN_Y + 1.3, s: [4.4, 3.5, 4.0] },
  ];
  for (let i = 0; i < distantDefs.length; i++) {
    const d = distantDefs[i];
    const m = new THREE.Mesh(rockGeo, rockUnderMat.std);
    m.position.set(Math.cos(d.angle) * d.dist, d.y, Math.sin(d.angle) * d.dist);
    m.scale.set(d.s[0], d.s[1], d.s[2]);
    m.rotation.set(0.05, i * 0.9, (i % 2 === 0 ? 1 : -1) * 0.06);
    m.userData.matEntry = rockUnderMat;
    arenaGroup.add(m);
    floatingRocks.push({ mesh: m, baseY: d.y, phase: i * 1.1 });
  }

  // Vành đai tàn tích xa (1 draw call duy nhất, chỉ hiện ở mức Cao)
  const rParts = [];
  const dCol = new THREE.CylinderGeometry(0.95, 1.25, 1.0, 6);
  const dBlock = new THREE.BoxGeometry(1.0, 1.0, 1.0);
  const dShard = new THREE.OctahedronGeometry(1.0, 0);
  let seed = 4201 + themeId.length * 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const dist = 35 + rand() * 19;
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const baseY = -10.5 - rand() * 4.5;
    if (i % 3 === 0) {
      const h = 11 + rand() * 7;
      const spread = 2.6;
      const tx = -Math.sin(ang) * spread;
      const tz = Math.cos(ang) * spread;
      rParts.push({ geo: dCol, px: bx + tx, py: baseY + h * 0.5, pz: bz + tz, ry: ang, rz: (rand() - 0.5) * 0.12, sy: h });
      rParts.push({ geo: dCol, px: bx - tx, py: baseY + h * 0.42, pz: bz - tz, ry: ang, rz: (rand() - 0.5) * 0.16, sy: h * 0.84 });
      rParts.push({ geo: dBlock, px: bx, py: baseY + h * 0.9, pz: bz, ry: -ang, rz: (rand() - 0.5) * 0.08, sx: spread * 2.2, sy: 1.4, sz: 1.9 });
    } else if (i % 3 === 1) {
      const h = 13 + rand() * 9;
      rParts.push({ geo: dBlock, px: bx, py: baseY + h * 0.5, pz: bz, rx: (rand() - 0.5) * 0.14, ry: -ang, rz: (rand() - 0.5) * 0.24, sx: 2.2, sy: h, sz: 1.8 });
    } else {
      rParts.push({ geo: dShard, px: bx, py: -2 + rand() * 9.5, pz: bz, rx: rand() * 0.5, ry: rand() * 3.1, rz: rand() * 0.4, sx: 1.6 + rand() * 1.4, sy: 2.8 + rand() * 2.4, sz: 1.4 + rand() });
    }
  }
  dCol.dispose();
  dBlock.dispose();
  dShard.dispose();

  const mergedRuins = createMergedGeometry(rParts);
  if (mergedRuins) {
    const ruinsMat = new THREE.MeshStandardMaterial({
      color: themeMats.ruins,
      roughness: themeId === 'stage10' ? 0.35 : 0.88,
      metalness: themeId === 'stage10' ? 0.3 : 0.06,
      envMapIntensity: 0.24,
      flatShading: true,
    });
    arenaDisposables.materials.push(ruinsMat);
    distantRuinsMesh = new THREE.Mesh(mergedRuins, ruinsMat);
    distantRuinsMesh.castShadow = false;
    distantRuinsMesh.receiveShadow = false;
    arenaGroup.add(distantRuinsMesh);
  }

  if (themeId === 'stage10' && !progress.hasDemonMoonStyle) {
    buildStage10Sanctuary(stoneMat, trimMat, rockUnderMat);
  }
  if ((themeId === 'stage5' || themeId === 'stage15') && !progress.hasIgrisShadow) {
    buildIgrisHeraldTerrace(stoneMat, trimMat, rockUnderMat, themeId === 'stage15');
  }
}

function buildStage10Sanctuary(stoneMat, trimMat, rockUnderMat) {
  const sGroup = new THREE.Group();
  const bridgeLen = DUNGEON.sanctuaryBridgeEndX - DUNGEON.sanctuaryBridgeStartX;
  const bridgeMidX = (DUNGEON.sanctuaryBridgeStartX + DUNGEON.sanctuaryBridgeEndX) * 0.5;

  // Cầu đá nối từ mép Đông Màn 10 ra khu biệt lập
  const deckGeo = trackArenaGeo(new THREE.BoxGeometry(bridgeLen + 1.8, 0.72, 4.4));
  const deck = new THREE.Mesh(deckGeo, stoneMat.std);
  deck.position.set(bridgeMidX, -0.36, 0);
  deck.receiveShadow = true;
  deck.userData.matEntry = stoneMat;
  sGroup.add(deck);

  const railGeo = trackArenaGeo(new THREE.BoxGeometry(bridgeLen + 1.0, 0.38, 0.28));
  for (const sz of [-2.12, 2.12]) {
    const rail = new THREE.Mesh(railGeo, trimMat.std);
    rail.position.set(bridgeMidX, 0.19, sz);
    rail.userData.matEntry = trimMat;
    sGroup.add(rail);
  }

  // Bục tròn khu vực biệt lập của Tông Sư Quỷ Nguyệt
  const tx = DUNGEON.sanctuaryTerraceX;
  const tz = DUNGEON.sanctuaryTerraceZ;
  const tr = DUNGEON.sanctuaryTerraceRadius;
  const terraceGeo = trackArenaGeo(new THREE.CylinderGeometry(tr, tr + 0.45, 0.9, 28));
  const terrace = new THREE.Mesh(terraceGeo, stoneMat.std);
  terrace.position.set(tx, -0.45, tz);
  terrace.receiveShadow = true;
  terrace.userData.matEntry = stoneMat;
  sGroup.add(terrace);

  const baseGeo = trackArenaGeo(new THREE.CylinderGeometry(tr + 0.45, tr + 2.8, 6.2, 18));
  const baseRock = new THREE.Mesh(baseGeo, rockUnderMat.std);
  baseRock.position.set(tx, -3.9, tz);
  baseRock.userData.matEntry = rockUnderMat;
  sGroup.add(baseRock);

  const curbGeo = trackArenaGeo(new THREE.TorusGeometry(tr, 0.24, 8, 32));
  curbGeo.rotateX(Math.PI / 2);
  const curb = new THREE.Mesh(curbGeo, trimMat.std);
  curb.position.set(tx, 0.08, tz);
  curb.userData.matEntry = trimMat;
  sGroup.add(curb);

  // Vòng ấn đỏ-bạc & 2 trụ đèn đá cổ bên Tông Sư
  const moonSealMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  arenaDisposables.materials.push(moonSealMat);
  const sealGeo = trackArenaGeo(new THREE.RingGeometry(1.75, 2.08, 32));
  sealGeo.rotateX(-Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, moonSealMat);
  sealMesh.position.set(tx + 0.55, 0.03, tz);
  sGroup.add(sealMesh);

  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.glowCrimson,
    toneMapped: false,
  });
  arenaDisposables.materials.push(lanternGlowMat);
  const postGeo = trackArenaGeo(new THREE.CylinderGeometry(0.24, 0.3, 2.25, 7));
  const orbGeo = trackArenaGeo(new THREE.OctahedronGeometry(0.26, 0));
  for (const lz of [-3.3, 3.3]) {
    const post = new THREE.Mesh(postGeo, stoneMat.std);
    post.position.set(tx + 1.4, 1.12, lz);
    post.userData.matEntry = stoneMat;
    sGroup.add(post);

    const orb = new THREE.Mesh(orbGeo, lanternGlowMat);
    orb.position.set(tx + 1.4, 2.48, lz);
    sGroup.add(orb);
  }

  // Mô hình NPC Tông Sư Quỷ Nguyệt đứng trên bục nhìn về phía cầu đá
  const npcGrp = new THREE.Group();
  const npcX = tx + 0.55;
  const npcZ = tz;
  npcGrp.position.set(npcX, 0, npcZ);
  npcGrp.rotation.y = -Math.PI / 2;

  const npcCloth = regArenaMat({ color: 0x160c14, roughness: 0.78 }, { color: 0x1f121c });
  const npcHaori = regArenaMat(
    { color: 0x8f1122, emissive: 0x3b050b, emissiveIntensity: 0.32, roughness: 0.62 },
    { color: 0xa3162a },
  );
  const npcSkin = regArenaMat({ color: 0xdcb8a2, roughness: 0.7 }, { color: 0xe6c3ad });
  const npcKasa = regArenaMat({ color: 0x261914, roughness: 0.8 }, { color: 0x36241d });

  const npcLegGeo = trackArenaGeo(new THREE.CylinderGeometry(0.15, 0.22, 0.9, 7));
  for (const sx of [-0.18, 0.18]) {
    const leg = new THREE.Mesh(npcLegGeo, npcCloth.std);
    leg.position.set(sx, 0.45, 0);
    leg.userData.matEntry = npcCloth;
    npcGrp.add(leg);
  }
  const npcTorsoGeo = trackArenaGeo(new THREE.CylinderGeometry(0.32, 0.26, 0.78, 8));
  const npcTorso = new THREE.Mesh(npcTorsoGeo, npcHaori.std);
  npcTorso.position.y = 1.28;
  npcTorso.userData.matEntry = npcHaori;
  npcGrp.add(npcTorso);

  const npcHeadGeo = trackArenaGeo(new THREE.SphereGeometry(0.19, 10, 8));
  const npcHead = new THREE.Mesh(npcHeadGeo, npcSkin.std);
  npcHead.position.y = 1.82;
  npcHead.userData.matEntry = npcSkin;
  npcGrp.add(npcHead);

  const npcKasaGeo = trackArenaGeo(new THREE.ConeGeometry(0.62, 0.25, 14));
  const npcKasaMesh = new THREE.Mesh(npcKasaGeo, npcKasa.std);
  npcKasaMesh.position.y = 1.98;
  npcKasaMesh.userData.matEntry = npcKasa;
  npcGrp.add(npcKasaMesh);

  const npcCrestGeo = trackArenaGeo(new THREE.TorusGeometry(0.13, 0.02, 6, 14, Math.PI * 1.2));
  const npcCrest = new THREE.Mesh(npcCrestGeo, lanternGlowMat);
  npcCrest.position.set(0, 2.08, 0.24);
  npcCrest.rotation.z = Math.PI * 0.85;
  npcGrp.add(npcCrest);

  const npcArmGeo = trackArenaGeo(new THREE.CylinderGeometry(0.09, 0.08, 0.62, 7));
  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(npcArmGeo, npcCloth.std);
    arm.position.set(sx, 1.25, 0.06);
    arm.rotation.x = -0.32;
    arm.userData.matEntry = npcCloth;
    npcGrp.add(arm);
  }

  sGroup.add(npcGrp);
  arenaGroup.add(sGroup);
  sanctuaryMeshes.push(sGroup);
  sanctuaryNpc = {
    group: npcGrp,
    sealMesh,
    x: npcX,
    z: npcZ,
    baseY: 0,
  };
}

function stage10ClampBounds(x, z) {
  // Cho phép đi tự do trên đảo tròn chính (r <= ARENA.playerMaxRadius), cầu đá phía Đông và bục tròn Tông Sư
  const r = Math.hypot(x, z);
  if (r <= ARENA.playerMaxRadius) return { x, z };
  const tx = DUNGEON.sanctuaryTerraceX;
  const tz = DUNGEON.sanctuaryTerraceZ;
  const maxTerraceR = DUNGEON.sanctuaryTerraceRadius - 0.65;
  const dTerrace = Math.hypot(x - tx, z - tz);
  if (dTerrace <= maxTerraceR) return { x, z };
  const onBridge = x >= 15.8 && x <= 26.8 && Math.abs(z) <= 1.85;
  if (onBridge) return { x, z };

  if (x > 16.0) {
    if (x >= 25.0) {
      const s = maxTerraceR / Math.max(1e-4, dTerrace);
      return { x: tx + (x - tx) * s, z: tz + (z - tz) * s };
    }
    return {
      x: THREE.MathUtils.clamp(x, 16.0, 26.8),
      z: THREE.MathUtils.clamp(z, -1.85, 1.85),
    };
  }
  const s = ARENA.playerMaxRadius / Math.max(1e-4, r);
  return { x: x * s, z: z * s };
}

function stage10CameraPull(px, pz, desiredX, desiredZ, pillarsArg) {
  // Khi đang đi trên cầu đá / bục Tông Sư phía Đông, không kéo camera về tâm đảo
  if (px >= 15.5 || desiredX >= 15.5) {
    return 1.0;
  }
  return cameraPullInFraction(px, pz, desiredX, desiredZ, pillarsArg, ARENA.radius - 0.45, 0.55);
}

function buildIgrisHeraldTerrace(stoneMat, trimMat, rockUnderMat, isStage15) {
  const H = IGRIS.herald;
  const sGroup = new THREE.Group();
  const bridgeLen = Math.abs(H.terraceBridgeEndX - H.terraceBridgeStartX);
  const bridgeMidX = (H.terraceBridgeStartX + H.terraceBridgeEndX) * 0.5;

  // Cầu đá phương Tây dẫn sang đài đá Sứ Giả Ngai Trống
  const deckGeo = trackArenaGeo(new THREE.BoxGeometry(bridgeLen + 1.8, 0.72, 4.4));
  const deck = new THREE.Mesh(deckGeo, stoneMat.std);
  deck.position.set(bridgeMidX, -0.36, 0);
  deck.receiveShadow = true;
  deck.userData.matEntry = stoneMat;
  sGroup.add(deck);

  const railGeo = trackArenaGeo(new THREE.BoxGeometry(bridgeLen + 1.0, 0.36, 0.26));
  for (const sz of [-2.12, 2.12]) {
    const rail = new THREE.Mesh(railGeo, trimMat.std);
    rail.position.set(bridgeMidX, 0.18, sz);
    rail.userData.matEntry = trimMat;
    sGroup.add(rail);
  }

  const tx = H.terraceX;
  const tz = H.terraceZ;
  const tr = H.terraceRadius;
  const terrace = new THREE.Mesh(trackArenaGeo(new THREE.CylinderGeometry(tr, tr + 0.45, 0.9, 28)), stoneMat.std);
  terrace.position.set(tx, -0.45, tz);
  terrace.receiveShadow = true;
  terrace.userData.matEntry = stoneMat;
  sGroup.add(terrace);

  const baseRock = new THREE.Mesh(trackArenaGeo(new THREE.CylinderGeometry(tr + 0.45, tr + 2.8, 6.2, 18)), rockUnderMat.std);
  baseRock.position.set(tx, -3.9, tz);
  baseRock.userData.matEntry = rockUnderMat;
  sGroup.add(baseRock);

  const curbGeo = trackArenaGeo(new THREE.TorusGeometry(tr, 0.24, 8, 32));
  curbGeo.rotateX(Math.PI / 2);
  const curb = new THREE.Mesh(curbGeo, trimMat.std);
  curb.position.set(tx, 0.08, tz);
  curb.userData.matEntry = trimMat;
  sGroup.add(curb);

  // Vòng ấn xanh dương-tím huyền bí trên bục đá
  const sealMat = new THREE.MeshBasicMaterial({
    color: isStage15 ? 0x608dff : 0x5c47c9,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  arenaDisposables.materials.push(sealMat);
  const sealGeo = trackArenaGeo(new THREE.RingGeometry(1.75, 2.08, 32));
  sealGeo.rotateX(-Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  sealMesh.position.set(tx - 0.45, 0.03, tz);
  sGroup.add(sealMesh);

  const orbMat = new THREE.MeshBasicMaterial({
    color: isStage15 ? 0x64b5f6 : 0x8b6dff,
    toneMapped: false,
  });
  arenaDisposables.materials.push(orbMat);
  const postGeo = trackArenaGeo(new THREE.CylinderGeometry(0.22, 0.28, 2.4, 7));
  const orbGeo = trackArenaGeo(new THREE.OctahedronGeometry(0.24, 0));
  for (const lz of [-3.3, 3.3]) {
    const post = new THREE.Mesh(postGeo, stoneMat.std);
    post.position.set(tx - 1.3, 1.2, lz);
    post.userData.matEntry = stoneMat;
    sGroup.add(post);
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(tx - 1.3, 2.6, lz);
    sGroup.add(orb);
  }

  // Mô hình NPC "Sứ Giả Ngai Trống" áo choàng trùm đầu đen–xanh tím (KHÔNG PHẢI Igris!)
  const npcGrp = new THREE.Group();
  const npcX = tx - 0.45;
  const npcZ = tz;
  npcGrp.position.set(npcX, 0, npcZ);
  npcGrp.rotation.y = Math.PI / 2;

  const cloakOuter = regArenaMat(
    { color: 0x0e1326, emissive: 0x161b48, emissiveIntensity: 0.45, roughness: 0.72, metalness: 0.14 },
    { color: 0x182040 },
  );
  const trimBlue = regArenaMat(
    { color: 0x3b4d8a, emissive: 0x2952cc, emissiveIntensity: 0.55, roughness: 0.5 },
    { color: 0x4b62ad },
  );
  const voidFace = new THREE.MeshBasicMaterial({ color: 0x04060d });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x89b4ff, toneMapped: false });
  arenaDisposables.materials.push(voidFace, eyeMat);

  // Flowing tall hooded robe cone
  const robeMesh = new THREE.Mesh(trackArenaGeo(new THREE.CylinderGeometry(0.28, 0.78, 2.05, 14)), cloakOuter.std);
  robeMesh.position.y = 1.02;
  robeMesh.userData.matEntry = cloakOuter;
  npcGrp.add(robeMesh);

  // Mantle cape over shoulders
  const mantle = new THREE.Mesh(trackArenaGeo(new THREE.CylinderGeometry(0.42, 0.62, 0.72, 12)), trimBlue.std);
  mantle.position.y = 1.72;
  mantle.userData.matEntry = trimBlue;
  npcGrp.add(mantle);

  // Pointed deep hooded cowl
  const hood = new THREE.Mesh(trackArenaGeo(new THREE.ConeGeometry(0.36, 0.82, 12)), cloakOuter.std);
  hood.position.set(0, 2.34, -0.06);
  hood.rotation.x = -0.18;
  hood.userData.matEntry = cloakOuter;
  npcGrp.add(hood);

  // Dark shadowed interior + two subtle pale blue eyes
  const faceSphere = new THREE.Mesh(trackArenaGeo(new THREE.SphereGeometry(0.18, 10, 8)), voidFace);
  faceSphere.position.set(0, 2.08, 0.14);
  npcGrp.add(faceSphere);
  const eyeGeo = trackArenaGeo(new THREE.SphereGeometry(0.028, 6, 6));
  for (const sx of [-0.065, 0.065]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 2.1, 0.29);
    npcGrp.add(eye);
  }

  // Faint dark blue-violet aura ring floating behind shoulders
  const auraGeo = trackArenaGeo(new THREE.TorusGeometry(0.75, 0.022, 6, 28));
  const auraRing = new THREE.Mesh(auraGeo, sealMat);
  auraRing.position.set(0, 1.8, -0.35);
  npcGrp.add(auraRing);

  sGroup.add(npcGrp);
  arenaGroup.add(sGroup);
  heraldMeshes.push(sGroup);
  heraldNpc = {
    group: npcGrp,
    sealMesh,
    auraRing,
    x: npcX,
    z: npcZ,
    isStage15,
  };
}

function heraldClampBounds(x, z) {
  const r = Math.hypot(x, z);
  if (r <= ARENA.playerMaxRadius) return { x, z };
  const H = IGRIS.herald;
  const maxTerraceR = H.terraceRadius - 0.65;
  const dTerrace = Math.hypot(x - H.terraceX, z - H.terraceZ);
  if (dTerrace <= maxTerraceR) return { x, z };
  const onBridge = x <= -15.8 && x >= -26.8 && Math.abs(z) <= 1.85;
  if (onBridge) return { x, z };

  if (x < -16.0) {
    if (x <= -25.0) {
      const s = maxTerraceR / Math.max(1e-4, dTerrace);
      return { x: H.terraceX + (x - H.terraceX) * s, z: H.terraceZ + (z - H.terraceZ) * s };
    }
    return {
      x: THREE.MathUtils.clamp(x, -26.8, -16.0),
      z: THREE.MathUtils.clamp(z, -1.85, 1.85),
    };
  }
  const s = ARENA.playerMaxRadius / Math.max(1e-4, r);
  return { x: x * s, z: z * s };
}

function heraldCameraPull(px, pz, desiredX, desiredZ, pillarsArg) {
  if (px <= -15.5 || desiredX <= -15.5) return 1.0;
  return cameraPullInFraction(px, pz, desiredX, desiredZ, pillarsArg, ARENA.radius - 0.45, 0.55);
}

function syncStage10BoundsHandler() {
  if (!inDungeon && stageIndex === 9 && !progress.hasDemonMoonStyle) {
    player.setBoundsHandlers(stage10ClampBounds, stage10CameraPull);
  } else if (!inDungeon && (stageIndex === 4 || stageIndex === 14) && !progress.hasIgrisShadow) {
    player.setBoundsHandlers(heraldClampBounds, heraldCameraPull);
  } else if (!inDungeon) {
    player.setBoundsHandlers(null, null);
  }
}

function ensureArenaTheme(themeId) {
  const target = themeId || 'default';
  const needsSanctuaryRebuild =
    target === 'stage10' &&
    ((!progress.hasDemonMoonStyle && !sanctuaryNpc) || (progress.hasDemonMoonStyle && sanctuaryNpc));
  const needsHeraldRebuild =
    (target === 'stage5' || target === 'stage15') &&
    ((!progress.hasIgrisShadow && !heraldNpc) || (progress.hasIgrisShadow && heraldNpc));
  if (currentArenaThemeId !== target || needsSanctuaryRebuild || needsHeraldRebuild) {
    buildArenaForTheme(target);
    applyGraphicsQuality(currentQuality);
  }
  renderer.toneMappingExposure = THEME_EXPOSURES[target] ?? 0.96;
}

buildSkyDome();
buildSunAndAtmosphere();
buildOceanAndWind();

// ===== Thực thể game =====
const particles = new ParticlePool(scene, GRAPHICS.HIGH.sparkPoolSize, GRAPHICS.HIGH.dustPoolSize);
const debris = new DebrisPool(scene, GRAPHICS.HIGH.debrisPoolSize);
const vfx = new VfxPool(scene);
const sound = new SoundEngine();
syncAudioUI();
const progress = loadProgress();
const player = new Player(scene);
player.setVfx(vfx);
player.setParticles(particles);
player.setDevMode(isDevModeActive());
player.setStageContext(1, progress.activeBlessing, false);
player.setEquippedFruit(progress.equippedFruit);
player.setEquippedSword(progress.equippedSword);
player.setDemonMoonStyle(progress.hasDemonMoonStyle);
player.setEquippedSkin(progress.equippedSkin);
player.reset();
if (demonUnlockIconWrap) mountDemonMoonIconImg(demonUnlockIconWrap, 48, '');
const boss = new Boss(scene);
boss.spawnWave(0, 4, 0, -5.5, 0, { progress, playerMaxHp: player.maxHp });
const igrisAlly = new IgrisShadowAlly(scene);
igrisAlly.setVisible(false);

let rawViewportW = window.innerWidth;
let rawViewportH = window.innerHeight;
let viewportW = rawViewportW;
let viewportH = rawViewportH;
let isPortraitRotated = false;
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

// ===== Số sát thương & Xu nổi chiếu từ 3D -> 2D =====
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
    isCoin,
    wx: wx + (isCoin ? 0 : (Math.random() - 0.5) * 0.65),
    wy,
    wz: wz + (isCoin ? 0 : (Math.random() - 0.5) * 0.65),
    vy: isCoin ? 2.15 : isCrit ? 2.5 : 1.9,
    life: isCoin ? 1.25 : isCrit ? 0.95 : 0.72,
    maxLife: isCoin ? 1.25 : isCrit ? 0.95 : 0.72,
  });
}

function clearFloatingNumbers() {
  for (const n of floatingNumbers) n.el.remove();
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
    // Số xu nổi lệch lên trên cao hơn số sát thương 28px để không đè lên nhau
    const sy = (-_projVec.y * 0.5 + 0.5) * viewportH - (n.isCoin ? 28 : 0);
    const p = n.life / n.maxLife;
    const scale = p > 0.78 ? 1.25 : 1.0;
    n.el.style.opacity = String(Math.min(1, p * 2.2));
    n.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%) scale(${scale})`;
  }
}

function getActivePrimaryTarget() {
  if (appMode === 'admin_boss' && adminBoss) {
    if (adminBoss.pcActive && adminBoss.pcEntity.hp > 0) return adminBoss.pcEntity;
    return adminBoss;
  }
  if (inDungeon) {
    let firstAlive = null;
    let bestDist = Infinity;
    for (let i = 0; i < dungeonEnemies.length; i++) {
      const e = dungeonEnemies[i];
      if (!e || e.state === 'DEAD' || e.state === 'KNEELING' || e.dissolving) continue;
      const d = Math.hypot(e.x - player.x, e.z - player.z);
      if (d < bestDist) {
        bestDist = d;
        firstAlive = e;
      }
    }
    return firstAlive || dungeonEnemies[0] || null;
  }
  return boss;
}

function updateLockReticle() {
  const target = getActivePrimaryTarget();
  const fighting =
    appMode === 'admin_boss'
      ? Boolean(adminBoss && target && adminBoss.state !== 'DEAD' && adminBoss.state !== 'ENDING')
      : inDungeon
        ? (dungeonFloor >= 2 && target && target.state !== 'DEAD' && target.state !== 'KNEELING' && !target.dissolving)
        : (wavePhase === 'fighting' && target && target.state !== 'DEAD' && !target.dissolving);
  const show = gameState === 'playing' && lockOn && fighting;
  if (!show) {
    lockReticleEl.hidden = true;
    return;
  }
  _projVec.set(target.x, target.chestHeight || 2.2, target.z).project(camera);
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
    triggerBloomPulse(0.34, 0.13);
    triggerHaptic([18, 20, 28]);
  },
  onPillarShatter: (pillar) => {
    setPillarIntact(pillar, false);
    showCallout('VỠ CỘT!', false, 1.05);
    triggerBloomPulse(0.31, 0.12);
    triggerHaptic([24, 30, 40]);
  },
  onPhase2: () => {
    showCallout('PHA 2', true, 1.35);
    bossBarTrackEl.classList.add('is-phase2');
    triggerBloomPulse(0.34, 0.16);
  },
  onBloomPulse: (peak, dur) => triggerBloomPulse(peak, dur),
  onDamageNumber: spawnDamageNumber,
}, debris, vfx);
player.setCombat(combat);
player.setBloomPulseCallback?.((peak, dur) => triggerBloomPulse(peak, dur));

// ===== Hệ thống 2 mức đồ họa =====
let currentQuality = detectDefaultGraphicsQuality();

function applyGraphicsQuality(qualityId) {
  currentQuality = qualityId === 'HIGH' ? 'HIGH' : 'LOW';
  const preset = GRAPHICS[currentQuality];

  const pr = preset.fixedPixelRatio !== null
    ? preset.fixedPixelRatio
    : Math.min(window.devicePixelRatio || 1, currentQuality === 'HIGH' ? 1.5 : 1.0);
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
  if (appMode === 'hub' && hubWorld) {
    applyHubLighting();
    hubWorld.setQuality(currentQuality);
    player.setGraphicsQuality(preset);
    if (igrisAlly) igrisAlly.setGraphicsQuality(preset);
    particles.setGraphicsQuality(preset);
    debris.setGraphicsQuality(preset);
    combat.setGraphicsQuality(preset);

    const hubLabel = `Đồ họa: ${preset.label}`;
    if (btnGraphics) btnGraphics.textContent = hubLabel;
    if (btnPauseGraphics) btnPauseGraphics.textContent = hubLabel;
    document.body.dataset.graphics = currentQuality;
    renderer.toneMappingExposure = 1.06;

    if (preset.bloomEnabled) {
      bloomInitFailed = false;
      ensureHighComposer();
      if (bloomPass) {
        bloomPass.threshold = preset.bloomThreshold ?? 1.05;
        bloomPass.strength = preset.bloomStrength ?? 0.22;
        bloomPass.radius = preset.bloomRadius ?? 0.32;
      }
    } else {
      bloomPulseTimer = 0;
      bloomPulseExtra = 0;
      disposeHighComposer();
    }
    updateViewportSize();
    return;
  }
  if (appMode === 'mystery_town' && townWorld) {
    rebuildTownWorldForQuality();
    player.setGraphicsQuality(preset);
    particles.setGraphicsQuality(preset);
    debris.setGraphicsQuality(preset);
    combat.setGraphicsQuality(preset);
    const townLabel = `Đồ họa: ${preset.label}`;
    if (btnGraphics) btnGraphics.textContent = townLabel;
    if (btnPauseGraphics) btnPauseGraphics.textContent = townLabel;
    document.body.dataset.graphics = currentQuality;
    if (preset.bloomEnabled) {
      bloomInitFailed = false;
      ensureHighComposer();
      if (bloomPass) {
        bloomPass.threshold = preset.bloomThreshold ?? 1.05;
        bloomPass.strength = preset.bloomStrength ?? 0.22;
        bloomPass.radius = preset.bloomRadius ?? 0.32;
      }
    } else {
      bloomPulseTimer = 0;
      bloomPulseExtra = 0;
      disposeHighComposer();
    }
    updateViewportSize();
    return;
  }
  if (appMode === 'admin_boss' && adminArena) {
    applyAdminLighting();
    player.setGraphicsQuality(preset);
    if (igrisAlly) igrisAlly.setGraphicsQuality(preset);
    particles.setGraphicsQuality(preset);
    debris.setGraphicsQuality(preset);
    combat.setGraphicsQuality(preset);
    const adminLabel = `Đồ họa: ${preset.label}`;
    if (btnGraphics) btnGraphics.textContent = adminLabel;
    if (btnPauseGraphics) btnPauseGraphics.textContent = adminLabel;
    document.body.dataset.graphics = currentQuality;
    if (preset.bloomEnabled) {
      bloomInitFailed = false;
      ensureHighComposer();
      if (bloomPass) {
        bloomPass.threshold = preset.bloomThreshold ?? 1.05;
        bloomPass.strength = preset.bloomStrength ?? 0.24;
        bloomPass.radius = preset.bloomRadius ?? 0.35;
      }
    } else {
      bloomPulseTimer = 0;
      bloomPulseExtra = 0;
      disposeHighComposer();
    }
    updateViewportSize();
    return;
  }

  const isIgrisCastle = inDungeon && dungeonMode === 'igris';
  scene.environment = !isIgrisCastle && preset.useStandardMaterial ? getHighEnvMap() : null;
  if (isIgrisCastle) {
    applyIgrisLighting(igrisZone === 'hall' ? 'hall' : 'corridor');
  } else {
    igrisAmbientLight.visible = false;
    igrisAmbientLight.intensity = 0;
    hubAmbientLight.visible = false;
    hubAmbientLight.intensity = 0;
    hemiLight.intensity = preset.useStandardMaterial ? 0.62 : 1.15;
    keyLight.intensity = preset.useStandardMaterial ? 1.62 : 1.65;
    rimLight.intensity = preset.useStandardMaterial ? 0.68 : 0.6;

    if (!inDungeon && activeSkyMode === 'stage10') {
      fog.color.copy(SAND_SKY_P1.fog);
      fog.density = preset.useStandardMaterial ? 0.0115 : 0.0075;
      scene.fog = fog;
    } else if (!inDungeon && activeSkyMode === 'stage25') {
      if (preset.fogEnabled) {
        fog.color.setHex(0x2d1f54);
        fog.density = 0.0042;
        scene.fog = fog;
      } else {
        scene.fog = null;
      }
    } else if (preset.fogEnabled) {
      fog.density = preset.fogDensity;
      scene.fog = fog;
    } else {
      scene.fog = null;
    }
  }

  if (sunFlareGroup) sunFlareGroup.visible = !inDungeon && activeSkyMode !== 'stage25' && Boolean(preset.showSunFlare);
  if (distantRuinsMesh) distantRuinsMesh.visible = !inDungeon && Boolean(preset.useStandardMaterial);
  if (dustPoints) dustPoints.visible = !inDungeon && activeSkyMode === 'default' && Boolean(preset.showDustMotes);
  if (oceanGlintMesh) oceanGlintMesh.visible = !inDungeon && Boolean(preset.oceanSpecular);
  if (!inDungeon && activeSkyMode === 'stage10') {
    disposeStageSpecialSky();
    buildSandstormParticles();
  } else if (!inDungeon && activeSkyMode === 'stage25') {
    disposeStageSpecialSky();
    buildMysticSkyDome();
  }
  activeWindCap = inDungeon ? 0 : (preset.windRibbonCount || (preset.useStandardMaterial ? 14 : 7));
  for (let i = 0; i < sunbeams.length; i++) {
    const beam = sunbeams[i];
    beam.visible = !inDungeon && activeSkyMode !== 'stage25' && i < preset.sunbeamsVisible;
    beam.material.opacity = preset.useStandardMaterial ? beam.userData.baseOpacity : 0.075;
  }

  arenaGroup.traverse((obj) => {
    if (obj.isMesh && obj.userData.matEntry && arenaMaterialEntries.includes(obj.userData.matEntry)) {
      obj.material = preset.useStandardMaterial ? obj.userData.matEntry.std : obj.userData.matEntry.low;
      obj.castShadow = preset.shadowsEnabled && obj.geometry.type !== 'CylinderGeometry';
      obj.receiveShadow = preset.shadowsEnabled;
    }
  });
  if (inDungeon && dungeonGroup) {
    dungeonGroup.traverse((obj) => {
      if (obj.isMesh && obj.userData.matEntry) {
        obj.material = preset.useStandardMaterial ? obj.userData.matEntry.std : obj.userData.matEntry.low;
        obj.receiveShadow = preset.shadowsEnabled;
      }
      if (obj.isPointLight) {
        obj.visible = Boolean(preset.useStandardMaterial);
      }
    });
    for (let i = 0; i < dungeonEnemies.length; i++) {
      dungeonEnemies[i]?.setGraphicsQuality?.(preset);
    }
  }

  player.setGraphicsQuality(preset);
  boss.setGraphicsQuality(preset);
  igrisAlly.setGraphicsQuality(preset);
  particles.setGraphicsQuality(preset);
  debris.setGraphicsQuality(preset);
  combat.setGraphicsQuality(preset);

  const label = `Đồ họa: ${preset.label}`;
  if (btnGraphics) btnGraphics.textContent = label;
  if (btnPauseGraphics) btnPauseGraphics.textContent = label;
  document.body.dataset.graphics = currentQuality;
  renderer.toneMappingExposure = isIgrisCastle
    ? 1.0
    : (inDungeon ? 1.04 : (THEME_EXPOSURES[currentArenaThemeId] ?? 0.96));

  if (preset.bloomEnabled) {
    bloomInitFailed = false;
    ensureHighComposer();
    if (bloomPass) {
      bloomPass.threshold = preset.bloomThreshold ?? 1.05;
      bloomPass.strength = preset.bloomStrength ?? 0.24;
      bloomPass.radius = preset.bloomRadius ?? 0.35;
    }
  } else {
    bloomPulseTimer = 0;
    bloomPulseExtra = 0;
    disposeHighComposer();
  }

  updateViewportSize();
}

function syncAudioUI() {
  const muted = sound.muted;
  if (iconAudioOn) iconAudioOn.hidden = muted;
  if (iconAudioOff) iconAudioOff.hidden = !muted;
  if (btnAudio) btnAudio.setAttribute('aria-pressed', String(muted));
  if (btnPauseAudio) btnPauseAudio.textContent = muted ? 'Âm thanh: Tắt' : 'Âm thanh: Bật';
}

// ===== Đồng bộ thanh trang bị, nút Đánh & 2 chiêu Z/X theo Trái / Quỷ Nguyệt đang cầm =====
function syncFruitAndWeaponHUD() {
  const fruit = progress.equippedFruit ? FRUIT_BY_ID[progress.equippedFruit] : null;
  const sword = SWORD_BY_ID[progress.equippedSword] || SWORD_BY_ID.rune;
  const hasDemon = Boolean(progress.hasDemonMoonStyle);
  const isDemonSelected = hasDemon && player.equippedSlot === 'brawler';
  const isFruitSelected = Boolean(fruit && player.equippedSlot === 'fruit');
  const activeWeapon = player._activeWeaponKind();
  const useDemonBrawler = hasDemon && activeWeapon === 'brawler';

  // Ô 1 (Quyền / Quỷ Nguyệt Quyền)
  if (hotbarSlotBrawler && hotbarBrawlerIconWrap && hotbarBrawlerLabel) {
    hotbarSlotBrawler.classList.toggle('is-demon-moon', hasDemon);
    const wanted = hasDemon ? 'demon' : 'brawler';
    if (hotbarBrawlerIconWrap.dataset.renderedBrawler !== wanted) {
      if (hasDemon) {
        mountDemonMoonIconImg(hotbarBrawlerIconWrap, 22, 'is-fruit-img-box');
      } else {
        hotbarBrawlerIconWrap.classList.remove('is-fruit-img-box');
        hotbarBrawlerIconWrap.innerHTML = WEAPON_SVG.brawler;
      }
      hotbarBrawlerIconWrap.dataset.renderedBrawler = wanted;
    }
    hotbarBrawlerLabel.textContent = hasDemon ? DEMON_MOON.shortName : 'Quyền';
  }

  // Icon nút Đánh khớp vũ khí đang dùng (Quỷ Nguyệt / Quyền / Kiếm thật / Kiếm DEV)
  const useDevSword = activeWeapon === 'dev_sword';
  btnAttack.classList.toggle('is-demon-moon', useDemonBrawler);
  btnAttack.classList.toggle('is-dev-sword', useDevSword);
  if (useDevSword) {
    if (touchAttackIcon.dataset.renderedWeapon !== 'dev_sword') {
      touchAttackIcon.innerHTML = `<svg class="svg-2tone" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#facc15" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5" fill="rgba(220,38,38,0.45)"></path><path d="M7 15l12-12 2 2-12 12"></path><path d="M5 13l6 6"></path><path d="M4 20l3-3"></path><path d="M19 14l1 4-4-1"></path></svg>`;
      touchAttackIcon.dataset.renderedWeapon = 'dev_sword';
    }
    touchAttackLabel.textContent = DEV_SWORD.shortName;
    deskAttackTitle.textContent = DEV_SWORD.name;
  } else if (useDemonBrawler) {
    if (touchAttackIcon.dataset.renderedWeapon !== 'demon') {
      mountDemonMoonIconImg(touchAttackIcon, 30, '');
      touchAttackIcon.dataset.renderedWeapon = 'demon';
    }
    touchAttackLabel.textContent = DEMON_MOON.shortName;
    deskAttackTitle.textContent = DEMON_MOON.name;
  } else {
    touchAttackIcon.dataset.renderedWeapon = activeWeapon;
    touchAttackIcon.innerHTML = activeWeapon === 'brawler' ? WEAPON_SVG.brawler : getSwordSvg(sword.id, 30);
    touchAttackLabel.textContent = activeWeapon === 'brawler' ? 'Đấm' : sword.id === 'rune' ? 'Chém' : sword.name;
    deskAttackTitle.textContent = activeWeapon === 'brawler' ? 'Đấm' : sword.name;
  }

  // Ô 2 (Kiếm) trên thanh trang bị đáy giữa
  if (hotbarSlotSword && hotbarSwordIconWrap && hotbarSwordLabel) {
    const isCustomSword = sword.id !== 'rune';
    hotbarSlotSword.classList.toggle('is-sword-custom', isCustomSword);
    hotbarSlotSword.style.setProperty('--sword-color', sword.cssPrimary);
    if (hotbarSwordIconWrap.dataset.renderedSword !== sword.id) {
      mountSwordIconImg(hotbarSwordIconWrap, sword.id, 22, 'is-fruit-img-box');
      hotbarSwordIconWrap.dataset.renderedSword = sword.id;
    }
    hotbarSwordLabel.textContent = sword.id === 'rune' ? 'Kiếm' : sword.name;
  }

  // Ô 3 trên thanh trang bị đáy giữa
  hotbarSlotFruit.classList.toggle('is-fruit-empty', !fruit);
  hotbarSlotFruit.classList.toggle('is-fruit-ready', Boolean(fruit));
  if (fruit) {
    hotbarSlotFruit.style.setProperty('--fruit-color', fruit.cssPrimary);
    if (hotbarFruitIconWrap.dataset.renderedFruit !== fruit.id) {
      mountFruitIconImg(hotbarFruitIconWrap, fruit.id, 22, 'is-fruit-img-box');
      hotbarFruitIconWrap.dataset.renderedFruit = fruit.id;
    }
    hotbarFruitLabel.textContent = fruit.name;
  } else {
    hotbarSlotFruit.style.removeProperty('--fruit-color');
    hotbarFruitIconWrap.classList.remove('is-fruit-img-box');
    if (hotbarFruitIconWrap.dataset.renderedFruit !== '') {
      hotbarFruitIconWrap.innerHTML = EMPTY_FRUIT_SVG;
      hotbarFruitIconWrap.dataset.renderedFruit = '';
    }
    hotbarFruitLabel.textContent = 'Trái';
  }

  for (const btn of hotbarButtons) {
    const slotId = btn.dataset.slot;
    btn.classList.toggle(
      'is-equipped',
      slotId === player.equippedSlot || (slotId === 'locked_4' && player.equippedSlot === 'dev_sword'),
    );
  }

  // Nút Z & X hiện khi cầm Trái (Ô 3) HOẶC cầm Quỷ Nguyệt Quyền (Ô 1 đã mở khóa)
  const showZX = isFruitSelected || isDemonSelected;
  btnSkillZ.hidden = !showZX;
  btnSkillX.hidden = !showZX;
  deskSlotSkillZ.hidden = !showZX;
  deskSlotSkillX.hidden = !showZX;

  btnSkillZ.classList.toggle('is-demon-moon', isDemonSelected);
  btnSkillX.classList.toggle('is-demon-moon', isDemonSelected);
  skillZRingFg.classList.toggle('is-demon-moon', isDemonSelected);
  skillXRingFg.classList.toggle('is-demon-moon', isDemonSelected);
  deskSlotSkillZ.classList.toggle('is-demon-moon', isDemonSelected);
  deskSlotSkillX.classList.toggle('is-demon-moon', isDemonSelected);

  if (isDemonSelected) {
    btnSkillZ.style.setProperty('--fruit-color', DEMON_MOON.cssPrimary);
    btnSkillX.style.setProperty('--fruit-color', DEMON_MOON.cssPrimary);
    touchSkillZIcon.innerHTML = getDemonMoonSkillSvg('z');
    touchSkillXIcon.innerHTML = getDemonMoonSkillSvg('x');
    touchSkillZLabel.textContent = DEMON_MOON.z.shortName;
    touchSkillXLabel.textContent = DEMON_MOON.x.shortName;
    deskSkillZTitle.textContent = DEMON_MOON.z.shortName;
    deskSkillXTitle.textContent = DEMON_MOON.x.shortName;
  } else if (fruit) {
    btnSkillZ.style.setProperty('--fruit-color', fruit.cssPrimary);
    btnSkillX.style.setProperty('--fruit-color', fruit.cssPrimary);
    touchSkillZIcon.innerHTML = getFruitSkillSvg(fruit.id, 'z');
    touchSkillXIcon.innerHTML = getFruitSkillSvg(fruit.id, 'x');
    touchSkillZLabel.textContent = fruit.z.name.split(' ').slice(0, 2).join(' ');
    touchSkillXLabel.textContent = fruit.x.name.split(' ').slice(0, 2).join(' ');
    deskSkillZTitle.textContent = fruit.z.name;
    deskSkillXTitle.textContent = fruit.x.name;
  }
}

function selectHotbarSlot(slotId, silent = false) {
  const def = HOTBAR_SLOTS.find((s) => s.id === slotId);
  if (!def) return;
  sound.unlock();
  if (def.locked) {
    if (!isDevModeActive()) {
      if (!silent) showCallout('SẮP MỞ!', false, 0.72);
      return;
    }
    if (slotId === 'locked_4') {
      player.setEquippedSlot('dev_sword');
      syncFruitAndWeaponHUD();
      sound.playSwordEquip();
      if (!silent && gameState === 'playing') {
        showCallout('KIẾM VÔ HẠN (DEV)', false, 0.78);
      }
      return;
    }
    const ids = FRUITS.map((f) => f.id);
    const curIdx = ids.indexOf(progress.equippedFruit);
    const nextId = ids[(curIdx + 1) % ids.length];
    progress.equippedFruit = nextId;
    saveProgress(progress);
    player.setEquippedFruit(nextId);
    player.setEquippedSlot('fruit');
    syncFruitAndWeaponHUD();
    sound.playCoin();
    const f = FRUIT_BY_ID[nextId];
    if (f && !silent) showCallout(f.fullName.toUpperCase(), false, 0.85);
    return;
  }
  if (def.kind === 'fruit') {
    if (!progress.equippedFruit) {
      openModal('skills');
      return;
    }
    player.setEquippedSlot('fruit');
    syncFruitAndWeaponHUD();
    if (!silent && gameState === 'playing') {
      const f = FRUIT_BY_ID[progress.equippedFruit];
      showCallout(f ? f.fullName.toUpperCase() : 'TRÁI NĂNG LỰC', false, 0.7);
    }
    return;
  }
  const prevSlot = player.equippedSlot;
  player.setEquippedSlot(slotId);
  syncFruitAndWeaponHUD();
  if (!silent && slotId === 'sword' && (prevSlot !== 'sword' || gameState === 'playing')) {
    sound.playSwordEquip();
  }
  if (!silent && gameState === 'playing') {
    const label = slotId === 'brawler' && progress.hasDemonMoonStyle ? DEMON_MOON.name.toUpperCase() : def.name.toUpperCase();
    showCallout(label, false, 0.65);
  }
}

function triggerFruitSkill(key) {
  if (gameState !== 'playing' || !isCombatMode()) return;
  if (player.equippedSlot === 'brawler' && progress.hasDemonMoonStyle) {
    player.requestAction(key === 'x' ? 'fruit_x' : 'fruit_z');
    return;
  }
  if (!progress.equippedFruit) {
    showCallout('CHƯA CÓ TRÁI!', false, 0.85);
    return;
  }
  if (player.equippedSlot !== 'fruit') {
    player.setEquippedSlot('fruit');
    syncFruitAndWeaponHUD();
  }
  player.requestAction(key === 'x' ? 'fruit_x' : 'fruit_z');
}

for (const btn of hotbarButtons) {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    e.currentTarget.blur();
    selectHotbarSlot(btn.dataset.slot);
  });
}

if (btnBlessingHud) {
  btnBlessingHud.addEventListener('click', (e) => {
    sound.unlock();
    e.currentTarget.blur();
    if (!progress.activeBlessing) return;
    if (activeModal === 'blessing_detail') closeActiveModal();
    else openModal('blessing_detail');
  });
}

btnSkills.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (activeModal === 'skills') closeActiveModal();
  else openModal('skills');
});

btnStages.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (activeModal === 'stages') closeActiveModal();
  else openModal('stages');
});

btnPause.addEventListener('click', (e) => {
  sound.unlock();
  e.currentTarget.blur();
  if (activeModal === 'pause') closeActiveModal();
  else openModal('pause');
});

if (btnTitleStages) {
  btnTitleStages.addEventListener('click', () => {
    sound.unlock();
    if (isIntroRunning) return;
    openModal('stages');
  });
}

if (btnTitleSkills) {
  btnTitleSkills.addEventListener('click', () => {
    sound.unlock();
    if (isIntroRunning) return;
    openModal('skills');
  });
}

if (btnTitleSettings) {
  btnTitleSettings.addEventListener('click', () => {
    sound.unlock();
    if (isIntroRunning) return;
    openModal('pause');
  });
}

if (btnBlessingDetailClose) {
  btnBlessingDetailClose.addEventListener('click', () => {
    sound.unlock();
    closeActiveModal();
  });
}
btnShopClose.addEventListener('click', () => {
  sound.unlock();
  closeActiveModal();
});
btnStagesClose.addEventListener('click', () => {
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
  sound.playUiClick();
});

btnPauseSkills.addEventListener('click', () => {
  sound.unlock();
  openModal('skills');
});

btnPauseStages.addEventListener('click', () => {
  sound.unlock();
  openModal('stages');
});

if (btnPauseHub) {
  btnPauseHub.addEventListener('click', () => {
    sound.unlock();
    returnToHubFromGame();
  });
}

btnPauseRestart.addEventListener('click', () => {
  sound.unlock();
  activeModal = null;
  pausedFromState = null;
  pauseModal.hidden = true;
  if (appMode === 'hub') {
    enterHubMode(true);
    return;
  }
  if (appMode === 'admin_boss') {
    retryAdminBoss();
    return;
  }
  if (appMode === 'mystery_town') {
    enterMysteryTownMode(true);
    return;
  }
  if (inDungeon) {
    if (dungeonMode === 'igris') enterIgrisCorridor();
    else enterDungeonFloor(dungeonFloor);
  } else {
    startStage(stageIndex, true, false);
  }
});

if (btnAdminRetryEl) {
  btnAdminRetryEl.addEventListener('click', () => {
    sound.unlock();
    retryAdminBoss();
  });
}
if (btnAdminHubEl) {
  btnAdminHubEl.addEventListener('click', () => {
    sound.unlock();
    exitAdminBossToHub();
  });
}

if (hubInteractBtn) {
  hubInteractBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    sound.unlock();
    triggerHubInteract();
  });
}

if (townInteractBtnEl) {
  townInteractBtnEl.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (townFading || townBadEndingActive) return;
    sound.unlock();
    triggerTownInteract();
  });
}
if (townJournalBtnEl) {
  townJournalBtnEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (townFading || townBadEndingActive) return;
    sound.unlock();
    openTownJournal();
  });
}
if (btnTownJournalCloseEl) {
  btnTownJournalCloseEl.addEventListener('click', () => {
    sound.unlock();
    closeActiveModal();
  });
}
function bindDialogueActionButton(btn, handler) {
  if (!btn || typeof handler !== 'function') return;
  let lastPointerTs = 0;
  btn.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    lastPointerTs = performance.now();
    sound.unlock();
    handler(e);
  });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (performance.now() - lastPointerTs < 450) return;
    sound.unlock();
    handler(e);
  });
}

if (townDialogueTextEl) {
  townDialogueTextEl.addEventListener('click', () => {
    finishTownTypingNow();
  });
}
if (btnTownEndContinueEl) {
  btnTownEndContinueEl.addEventListener('click', () => {
    sound.unlock();
    closeActiveModal();
  });
}
if (btnTownEndRestartEl) {
  btnTownEndRestartEl.addEventListener('click', () => {
    sound.unlock();
    restartMysteryTownFromScratch();
  });
}
if (btnTownEndHubEl) {
  btnTownEndHubEl.addEventListener('click', () => {
    sound.unlock();
    exitTownToHub();
  });
}
if (btnTownEndGate3El) {
  btnTownEndGate3El.addEventListener('click', () => {
    sound.unlock();
    exitTownToAdminGate();
  });
}

// Parallax 2.5D nhẹ cho hiệp sĩ trên màn hình mở đầu (chỉ desktop, GPU transform)
if (screenTitle && titleKnightStage && typeof window !== 'undefined' && !window.matchMedia('(pointer: coarse)').matches) {
  screenTitle.addEventListener('pointermove', (e) => {
    if (appMode !== 'title') return;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const nx = (e.clientX / w - 0.5) * 2;
    const ny = (e.clientY / h - 0.5) * 2;
    titleKnightStage.style.setProperty('--px', `${(nx * 6).toFixed(2)}px`);
    titleKnightStage.style.setProperty('--py', `${(ny * 6).toFixed(2)}px`);
  }, { passive: true });
  screenTitle.addEventListener('pointerleave', () => {
    titleKnightStage.style.setProperty('--px', '0px');
    titleKnightStage.style.setProperty('--py', '0px');
  }, { passive: true });
}

if (npcInteractBtn) {
  npcInteractBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    if (gameState === 'playing' && canInteractWithNpc()) {
      openNpcDialogue(false);
    }
  });
}

bindDialogueActionButton(npcBtnLater, () => {
  closeActiveModal();
});

bindDialogueActionButton(npcBtnEnterDungeon, () => {
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  activeModal = null;
  pausedFromState = null;
  gameState = 'playing';
  document.body.dataset.state = 'playing';
  enterDungeonFloor(1);
});

bindDialogueActionButton(npcBtnEnterIgris, () => {
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  activeModal = null;
  pausedFromState = null;
  gameState = 'playing';
  document.body.dataset.state = 'playing';
  enterIgrisCorridor();
});

bindDialogueActionButton(npcBtnIgrisReturn, () => {
  completeIgrisShadowUnlock();
});

if (ariseActionBtn) {
  ariseActionBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    sound.unlock();
    triggerAriseAttempt();
  });
}

bindDialogueActionButton(npcBtnClaimUnlock, () => {
  openDemonUnlockModal();
});

if (btnDemonReturnStage10) {
  btnDemonReturnStage10.addEventListener('click', () => {
    sound.unlock();
    completeDemonMoonUnlock();
  });
}

if (btnDungeonRetryFloor) {
  btnDungeonRetryFloor.addEventListener('click', () => {
    sound.unlock();
    screenEnd.hidden = true;
    if (dungeonMode === 'igris') {
      enterIgrisThroneHall();
    } else {
      enterDungeonFloor(Math.max(1, dungeonFloor));
    }
  });
}

if (btnDungeonExit) {
  btnDungeonExit.addEventListener('click', () => {
    sound.unlock();
    screenEnd.hidden = true;
    if (dungeonMode === 'igris') {
      exitIgrisCastleToStage15();
    } else {
      exitDungeonToStage10();
    }
  });
}

if (btnBlessingReroll) {
  btnBlessingReroll.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sound.unlock();
    rerollBlessingOffer();
  });
}

if (btnClearBlessing) {
  btnClearBlessing.addEventListener('click', () => {
    sound.unlock();
    const stId = STAGES[stageIndex].id;
    if (BLESSING_STAGES.includes(stId) && blessingPickedForStage !== stId) {
      openBlessingSelectModal(stId, 'stage_clear');
    }
  });
}

btnClearSkills.addEventListener('click', () => {
  sound.unlock();
  openModal('skills');
});

btnEndSkills.addEventListener('click', () => {
  sound.unlock();
  openModal('skills');
});

btnNextStage.addEventListener('click', () => {
  sound.unlock();
  stageClearModal.hidden = true;
  startStage(stageIndex + 1, true, false);
});

if (btnGraphics) {
  btnGraphics.addEventListener('click', (e) => {
    sound.unlock();
    e.currentTarget.blur();
    applyGraphicsQuality(currentQuality === 'HIGH' ? 'LOW' : 'HIGH');
  });
}

if (btnAudio) {
  btnAudio.addEventListener('click', (e) => {
    sound.unlock();
    sound.toggleMute();
    syncAudioUI();
    sound.playUiClick();
    e.currentTarget.blur();
  });
}

// Chuẩn đóng mọi pop-up: nút × góc trên phải + bấm nền mờ bên ngoài
document.querySelectorAll('[data-close-modal="true"]').forEach((btn) => {
  if (btn.classList.contains('bf-dialogue-close')) {
    bindDialogueActionButton(btn, () => {
      closeActiveModal();
    });
    return;
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    closeActiveModal();
  });
});

for (const backdrop of [blessingSelectModal, blessingDetailModal, skillShopModal, stageSelectModal, pauseModal, devModal, stageClearModal, screenEnd, npcDialogueModal, demonUnlockModal, adminResultModalEl, townDialogueModalEl, townJournalModalEl, townEndingModalEl, adminFeedbackModalEl]) {
  if (!backdrop) continue;
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) {
      sound.unlock();
      if (backdrop === adminResultModalEl) {
        exitAdminBossToHub();
        return;
      }
      if (backdrop === townEndingModalEl && townEndingCardEl?.classList.contains('is-bad-ending')) {
        return;
      }
      closeActiveModal();
    }
  });
}

// ===== Hộp thoại góp ý NPC Admin Thăng tại Sảnh Chung (Google Forms thực tế) =====
let adminFbSubmitting = false;

function buildAdminFeedbackFallbackUrl(fullText) {
  const base = FEEDBACK_FORM_CONFIG.FORM_VIEW_URL || '';
  const entry = FEEDBACK_FORM_CONFIG.ENTRY_MESSAGE || '';
  if (!base || !entry) return base || '#';
  const joiner = base.includes('?') ? '&' : '?';
  return `${base}${joiner}${encodeURIComponent(entry)}=${encodeURIComponent(fullText || '')}`;
}

function setAdminFeedbackStatus(text, kind = '') {
  if (!adminFbStatusEl) return;
  if (!text) {
    adminFbStatusEl.hidden = true;
    adminFbStatusEl.textContent = '';
    adminFbStatusEl.className = 'admin-fb-status';
    return;
  }
  adminFbStatusEl.textContent = text;
  adminFbStatusEl.className = `admin-fb-status${kind ? ` is-${kind}` : ''}`;
  adminFbStatusEl.hidden = false;
}

function syncAdminFeedbackCounter() {
  if (!adminFbTextareaEl || !adminFbCounterEl) return;
  const len = adminFbTextareaEl.value.length;
  adminFbCounterEl.textContent = `${len}/${FEEDBACK_FORM_CONFIG.MAX_CHARS}`;
  if (btnFbFallbackLinkEl) {
    const trimmed = adminFbTextareaEl.value.trim();
    const meta = formatRuntimeMetaLabel(progress.unlockedStage);
    const fullText = trimmed ? `${trimmed}\n---\n[${meta}]` : `[${meta}]`;
    btnFbFallbackLinkEl.href = buildAdminFeedbackFallbackUrl(fullText);
  }
}

function showAdminFeedbackStep(stepName) {
  const isForm = stepName === 'form';
  if (adminFbIntroEl) adminFbIntroEl.hidden = isForm;
  if (adminFbFormEl) adminFbFormEl.hidden = !isForm;
  setAdminFeedbackStatus('');
  if (btnFbFallbackLinkEl) btnFbFallbackLinkEl.hidden = true;
  if (isForm && adminFbTextareaEl) {
    try {
      const pending = window.localStorage?.getItem(FEEDBACK_FORM_CONFIG.PENDING_STORAGE_KEY);
      if (pending && !adminFbTextareaEl.value.trim()) {
        adminFbTextareaEl.value = pending.slice(0, FEEDBACK_FORM_CONFIG.MAX_CHARS);
        setAdminFeedbackStatus('Đã khôi phục bản nháp chưa gửi trước đó.', 'warn');
      }
    } catch {
      // ignore storage errors
    }
    syncAdminFeedbackCounter();
    window.setTimeout(() => {
      adminFbTextareaEl?.focus?.();
    }, 60);
  }
}

function openAdminFeedbackModal() {
  showAdminFeedbackStep('intro');
  openModal('admin_feedback');
}

async function submitAdminFeedbackForm() {
  if (adminFbSubmitting) return;
  const raw = adminFbTextareaEl ? adminFbTextareaEl.value : '';
  const message = String(raw || '').trim();
  if (!message) {
    setAdminFeedbackStatus('Vui lòng nhập nội dung góp ý trước khi gửi.', 'error');
    adminFbTextareaEl?.focus?.();
    return;
  }
  if (message.length > FEEDBACK_FORM_CONFIG.MAX_CHARS) {
    setAdminFeedbackStatus(`Nội dung vượt quá ${FEEDBACK_FORM_CONFIG.MAX_CHARS} ký tự.`, 'error');
    return;
  }

  let lastSentAt = 0;
  try {
    lastSentAt = Number(window.localStorage?.getItem(FEEDBACK_FORM_CONFIG.COOLDOWN_STORAGE_KEY)) || 0;
  } catch {
    lastSentAt = 0;
  }
  const elapsedSinceLast = Date.now() - lastSentAt;
  if (lastSentAt > 0 && elapsedSinceLast < FEEDBACK_FORM_CONFIG.COOLDOWN_MS) {
    const waitSec = Math.max(1, Math.ceil((FEEDBACK_FORM_CONFIG.COOLDOWN_MS - elapsedSinceLast) / 1000));
    setAdminFeedbackStatus(`Bạn vừa gửi góp ý xong. Vui lòng đợi thêm ${waitSec} giây rồi gửi tiếp.`, 'warn');
    return;
  }

  const meta = formatRuntimeMetaLabel(progress.unlockedStage);
  const fullText = `${message}\n---\n[${meta}]`;
  if (btnFbFallbackLinkEl) {
    btnFbFallbackLinkEl.href = buildAdminFeedbackFallbackUrl(fullText);
  }

  const actionUrl = FEEDBACK_FORM_CONFIG.FORM_ACTION_URL;
  if (!actionUrl || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    try {
      window.localStorage?.setItem(FEEDBACK_FORM_CONFIG.PENDING_STORAGE_KEY, message);
    } catch {
      // ignore storage errors
    }
    if (btnFbFallbackLinkEl) btnFbFallbackLinkEl.hidden = false;
    setAdminFeedbackStatus('Đã ghi nhận tạm trên máy, hãy thử gửi lại khi có mạng.', 'warn');
    return;
  }

  adminFbSubmitting = true;
  if (btnFbSubmitEl) btnFbSubmitEl.disabled = true;
  setAdminFeedbackStatus('Đang gửi góp ý đến Nhà Phát Triển...', '');

  try {
    const formData = new FormData();
    formData.append(FEEDBACK_FORM_CONFIG.ENTRY_MESSAGE, fullText);
    if (FEEDBACK_FORM_CONFIG.ENTRY_META) {
      formData.append(FEEDBACK_FORM_CONFIG.ENTRY_META, meta);
    }
    await fetch(actionUrl, {
      method: 'POST',
      mode: 'no-cors',
      body: formData,
    });
    try {
      window.localStorage?.setItem(FEEDBACK_FORM_CONFIG.COOLDOWN_STORAGE_KEY, String(Date.now()));
      window.localStorage?.removeItem(FEEDBACK_FORM_CONFIG.PENDING_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    if (adminFbTextareaEl) adminFbTextareaEl.value = '';
    syncAdminFeedbackCounter();
    if (btnFbFallbackLinkEl) btnFbFallbackLinkEl.hidden = false;
    setAdminFeedbackStatus('Đã gửi góp ý đến Nhà Phát Triển Admin Thăng! Cảm ơn bạn.', 'success');
    sound.playCoin?.();
  } catch {
    try {
      window.localStorage?.setItem(FEEDBACK_FORM_CONFIG.PENDING_STORAGE_KEY, message);
    } catch {
      // ignore storage errors
    }
    if (btnFbFallbackLinkEl) btnFbFallbackLinkEl.hidden = false;
    setAdminFeedbackStatus('Đã ghi nhận tạm trên máy, hãy thử gửi lại khi có mạng.', 'warn');
  } finally {
    adminFbSubmitting = false;
    if (btnFbSubmitEl) btnFbSubmitEl.disabled = false;
  }
}

if (btnFbOpenFormEl) {
  btnFbOpenFormEl.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    sound.playUiClick();
    showAdminFeedbackStep('form');
  });
}
if (btnFbCloseIntroEl) {
  btnFbCloseIntroEl.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    closeActiveModal();
  });
}
if (btnFbCancelEl) {
  btnFbCancelEl.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    closeActiveModal();
  });
}
if (btnFbSubmitEl) {
  btnFbSubmitEl.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    submitAdminFeedbackForm();
  });
}
if (adminFbTextareaEl) {
  adminFbTextareaEl.addEventListener('input', syncAdminFeedbackCounter);
}

// ===== Chế độ kiểm thử DEV (ẩn hoàn toàn với người chơi bình thường) =====
function replaceActiveProgress(next) {
  progress.coins = next.coins;
  progress.ownedFruits = [...next.ownedFruits];
  progress.equippedFruit = next.equippedFruit;
  progress.ownedSwords = [...(next.ownedSwords || ['rune'])];
  progress.equippedSword = next.equippedSword || 'rune';
  progress.ownedSkins = [...(next.ownedSkins || ['knight'])];
  progress.equippedSkin = next.equippedSkin || 'knight';
  progress.unlockedStage = next.unlockedStage;
  progress.hasDemonMoonStyle = Boolean(next.hasDemonMoonStyle);
  progress.hasIgrisShadow = Boolean(next.hasIgrisShadow);
  progress.metIgrisHeraldStage5 = Boolean(next.metIgrisHeraldStage5);
  progress.activeBlessing = next.activeBlessing || null;
  if (typeof igrisAlly !== 'undefined' && igrisAlly) {
    igrisAlly.setVisible(progress.hasIgrisShadow && gameState === 'playing' && !(inDungeon && dungeonMode === 'igris'));
  }
}

function setDevFeedback(text, kind = '') {
  if (!devCodeFeedback) return;
  if (!text) {
    devCodeFeedback.hidden = true;
    devCodeFeedback.textContent = '';
    devCodeFeedback.className = 'dev-code-feedback';
    return;
  }
  devCodeFeedback.textContent = text;
  devCodeFeedback.className = `dev-code-feedback${kind ? ` is-${kind}` : ''}`;
  devCodeFeedback.hidden = false;
}

function playDevErrorSound() {
  if (!sound._canPlay('devErr', 80)) return;
  sound._tone(0.11, 138, 70, 0.24, 'triangle', 0, 320, 0.08, 0.004);
  sound._noiseBurst(0.085, 340, 115, 0.2, 'lowpass', 1.15, 0, 0.08, 0.004);
}

const LOCK_SLOT_SVG = `<svg class="hotbar-icon hotbar-icon--lock svg-2tone" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect class="svg-fill-tone" x="5" y="11" width="14" height="9" rx="2"></rect><rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path></svg>`;
const DEV_SWORD_SLOT_SVG = `<svg class="hotbar-icon svg-2tone" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#facc15" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5" fill="rgba(220,38,38,0.48)"></path><path d="M7 15l12-12 2 2-12 12"></path><path d="M5 13l6 6"></path><path d="M4 20l3-3"></path></svg>`;

let devCodeRowUnlocked = true;

function syncDevCodeRowVisibility() {
  if (devCodeRow) {
    devCodeRow.hidden = !(devCodeRowUnlocked || isDevModeActive());
  }
}

let pauseTitleTapCount = 0;
let pauseTitleTapTimer = null;
if (pauseModalTitle) {
  pauseModalTitle.addEventListener('click', () => {
    pauseTitleTapCount += 1;
    if (pauseTitleTapTimer) window.clearTimeout(pauseTitleTapTimer);
    if (pauseTitleTapCount >= 5) {
      pauseTitleTapCount = 0;
      devCodeRowUnlocked = !devCodeRowUnlocked;
      syncDevCodeRowVisibility();
      if (devCodeRowUnlocked) devCodeInput?.focus?.();
      return;
    }
    pauseTitleTapTimer = window.setTimeout(() => {
      pauseTitleTapCount = 0;
    }, 1800);
  });
}

function syncDevUI() {
  const active = isDevModeActive();
  if (btnDevMenu) {
    btnDevMenu.hidden = !active;
  }
  syncDevCodeRowVisibility();
  for (const btn of hotbarButtons) {
    const slotId = btn.dataset.slot;
    if (slotId !== 'locked_4' && slotId !== 'locked_plus') continue;
    btn.classList.toggle('is-locked', !active);
    btn.classList.toggle('is-dev-unlocked', active && slotId === 'locked_plus');
    btn.classList.toggle('is-dev-sword-slot', active && slotId === 'locked_4');
    if (slotId === 'locked_4' && hotbarSlot4IconWrap) {
      hotbarSlot4IconWrap.innerHTML = active ? DEV_SWORD_SLOT_SVG : LOCK_SLOT_SVG;
      btn.setAttribute('aria-label', active ? 'Kiếm Vô Hạn DEV Ô 4 (phím 4)' : 'Ô trang bị sắp mở (phím 4)');
    }
    const labelEl = btn.querySelector('.hotbar-label');
    if (labelEl) {
      labelEl.textContent = active ? (slotId === 'locked_4' ? DEV_SWORD.shortName : 'Đổi Trái') : 'Sắp mở';
    }
  }
}

function handleDevCodeSubmit() {
  sound.unlock();
  const raw = devCodeInput ? devCodeInput.value : '';
  if (!verifyDevAccessCode(raw)) {
    playDevErrorSound();
    setDevFeedback('Mã kiểm thử không đúng', 'error');
    return;
  }

  const devProg = activateDevMode();
  replaceActiveProgress(devProg);
  player.setDevMode(true);
  player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  if (appMode !== 'hub' || !hubPreviewSkinId) {
    player.setEquippedSkin(progress.equippedSkin);
  }
  playerHpLag = player.maxHp;
  syncCoinUI();
  syncBlessingHud();
  syncFruitAndWeaponHUD();
  syncDevUI();
  sound.playFruitPurchase();
  setDevFeedback('Đã kích hoạt chế độ kiểm thử', 'success');
  if (devCodeInput) {
    devCodeInput.value = '';
    devCodeInput.blur();
  }
}

if (btnDevConfirm) {
  btnDevConfirm.addEventListener('click', handleDevCodeSubmit);
}

if (btnDevMenu) {
  btnDevMenu.addEventListener('click', (e) => {
    sound.unlock();
    e.currentTarget.blur();
    if (!isDevModeActive()) return;
    if (activeModal === 'dev') closeActiveModal();
    else openModal('dev');
  });
}

if (btnDevAddCoins) {
  btnDevAddCoins.addEventListener('click', () => {
    if (!isDevModeActive()) return;
    sound.unlock();
    progress.coins += 100;
    saveProgress(progress);
    syncCoinUI();
    sound.playCoin();
    showCallout('+100 XU (DEV)', false, 0.85);
  });
}

if (btnDevJumpBoss) {
  btnDevJumpBoss.addEventListener('click', () => {
    if (!isDevModeActive()) return;
    sound.unlock();
    if (inDungeon) {
      disposeDungeonFloor();
      inDungeon = false;
      dungeonFloor = 0;
      restoreIslandLightingAndSky();
    }
    if (appMode === 'hub') {
      disposeHubWorld();
      restoreGameKeyLightFrustum();
      restoreIslandLightingAndSky();
      setAppMode('game');
    }
    const fromTitle = pausedFromState === 'title' || gameState === 'title';
    devModal.hidden = true;
    activeModal = null;
    if (fromTitle || appMode !== 'game') {
      pausedFromState = null;
      startStage(stageIndex, true, false);
    } else {
      closeActiveModal();
    }
    waveIndex = 4;
    wavePhase = 'fighting';
    portalTimer = 0;
    pendingOutcome = null;
    endBeatTimer = 0;
    boss.hidePortal();
    resetPillars();
    combat.reset();
    player.healRatio(1.0, true);
    playerHpLag = player.hp;
    const bossX = 0;
    const bossZ = -3.2;
    const facePlayerYaw = Math.atan2(player.x - bossX, player.z - bossZ);
    boss.spawnWave(stageIndex, 4, bossX, bossZ, facePlayerYaw, { progress, playerMaxHp: player.maxHp });
    bossHpLag = boss.maxHp;
    bossBarTrackEl.classList.remove('is-phase2');
    document.body.dataset.bossPhase = '1';
    sound.playBossSpawnRoar(stageIndex);
    syncSoundAmbience();
    showCallout(STAGES[stageIndex].bossName, true, 1.25);
    updateHud(0.016);
  });
}

if (btnDevHeal) {
  btnDevHeal.addEventListener('click', () => {
    if (!isDevModeActive()) return;
    sound.unlock();
    player.healRatio(1.0, true);
    if (player.state === 'hit' || player.state === 'dead') {
      player.state = 'idle';
      player.stateTimer = 0;
    }
    playerHpLag = player.maxHp;
    closeActiveModal();
    sound.playPerfectDodge();
    showCallout('ĐẦY MÁU & THỂ LỰC!', false, 0.9);
    updateHud(0.016);
  });
}

if (btnDevExit) {
  btnDevExit.addEventListener('click', () => {
    sound.unlock();
    const restored = deactivateDevMode();
    replaceActiveProgress(restored);
    player.setDevMode(false);
    player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, false);
    player.setEquippedFruit(progress.equippedFruit);
    player.setEquippedSword(progress.equippedSword);
    player.setDemonMoonStyle(progress.hasDemonMoonStyle);
    player.setEquippedSkin(progress.equippedSkin);
    if (player.equippedSlot === 'fruit' && !progress.equippedFruit) {
      player.setEquippedSlot('sword');
    }
    playerHpLag = Math.min(playerHpLag, player.maxHp);
    if (stageIndex + 1 > (progress.unlockedStage || 1)) {
      stageIndex = Math.max(0, (progress.unlockedStage || 1) - 1);
    }
    syncCoinUI();
    syncBlessingHud();
    syncFruitAndWeaponHUD();
    syncDevUI();
    setDevFeedback('');
    if (devCodeInput) devCodeInput.value = '';
    closeActiveModal();
    showCallout('ĐÃ TẮT CHẾ ĐỘ DEV', false, 0.95);
  });
}

// ===== Tiện ích mở ngoài trình duyệt (Zalo WebView) =====
const btnInstallApp = document.getElementById('btn-install-app');
const iosInstallPopover = document.getElementById('ios-install-popover');
const btnCloseIosInstall = document.getElementById('btn-close-ios-install');

function setBrowserTipOpen(open) {
  if (!browserTipPopover || !btnOpenBrowser) return;
  if (open) setIosInstallOpen(false);
  browserTipPopover.hidden = !open;
  btnOpenBrowser.setAttribute('aria-expanded', String(open));
}

function setIosInstallOpen(open) {
  if (!iosInstallPopover || !btnInstallApp) return;
  if (open && browserTipPopover) {
    browserTipPopover.hidden = true;
    if (btnOpenBrowser) btnOpenBrowser.setAttribute('aria-expanded', 'false');
  }
  iosInstallPopover.hidden = !open;
  btnInstallApp.setAttribute('aria-expanded', String(open));
}

if (btnOpenBrowser) {
  btnOpenBrowser.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    setBrowserTipOpen(browserTipPopover.hidden);
  });
}

if (btnCloseBrowserTip) {
  btnCloseBrowserTip.addEventListener('click', (e) => {
    e.stopPropagation();
    setBrowserTipOpen(false);
  });
}

if (btnCloseIosInstall) {
  btnCloseIosInstall.addEventListener('click', (e) => {
    e.stopPropagation();
    setIosInstallOpen(false);
  });
}

// ===== Hỗ trợ môi trường (itch.io iframe / Zalo / Messenger / Facebook / Chrome / Safari PWA) =====
(() => {
  const env = detectRuntimeEnvironment();
  const isStandalone =
    (window.matchMedia &&
      (window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches)) ||
    window.navigator.standalone === true;

  if (btnOpenBrowser) {
    if (env.isInIframe || !env.isInAppBrowser) {
      btnOpenBrowser.hidden = true;
      if (browserTipPopover) browserTipPopover.hidden = true;
    } else {
      btnOpenBrowser.hidden = false;
      const appName = env.isZalo ? 'Zalo' : env.isMessenger ? 'Messenger' : 'Facebook';
      if (btnOpenBrowserLabel) btnOpenBrowserLabel.textContent = `Mở ngoài ${appName}`;
      if (browserTipTitle) browserTipTitle.textContent = `Mở ngoài ${appName} để chơi mượt hơn`;
      if (browserTipDesc) {
        browserTipDesc.innerHTML = env.isZalo
          ? 'Bấm dấu <strong>⋮</strong> ở góc trên phải → chọn <strong>Mở bằng trình duyệt</strong> (Chrome / Safari). Bạn vẫn có thể bấm <em>CHƠI</em> ngay tại đây.'
          : 'Bấm dấu <strong>⋯</strong> hoặc <strong>⋮</strong> ở góc trên → chọn <strong>Mở trong trình duyệt</strong> (Chrome / Safari). Bạn vẫn có thể bấm <em>CHƠI</em> ngay tại đây.';
      }
    }
  }

  let deferredInstallPrompt = null;
  if (btnInstallApp) {
    if (env.isInIframe || env.isInAppBrowser || isStandalone) {
      btnInstallApp.hidden = true;
      if (iosInstallPopover) iosInstallPopover.hidden = true;
    } else {
      if (env.isIOS) {
        btnInstallApp.hidden = false;
      }
      window.addEventListener('beforeinstallprompt', (e) => {
        if (env.isInIframe || env.isInAppBrowser) return;
        e.preventDefault();
        deferredInstallPrompt = e;
        btnInstallApp.hidden = false;
      });
      window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        btnInstallApp.hidden = true;
        setIosInstallOpen(false);
      });
      btnInstallApp.addEventListener('click', async (e) => {
        e.stopPropagation();
        sound.unlock();
        if (deferredInstallPrompt) {
          try {
            await deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              btnInstallApp.hidden = true;
            }
            deferredInstallPrompt = null;
          } catch {
            setIosInstallOpen(true);
          }
          return;
        }
        setIosInstallOpen(iosInstallPopover ? iosInstallPopover.hidden : true);
      });
    }
  }

  // CHỈ đăng ký Service Worker khi mở trực tiếp (tránh xung đột cache bên trong iframe itch.io)
  try {
    if (
      !env.isInIframe &&
      'serviceWorker' in navigator &&
      (window.location.protocol === 'https:' || window.location.hostname === 'localhost')
    ) {
      window.addEventListener('load', () => {
        try {
          navigator.serviceWorker.register('./sw.js').catch(() => {});
        } catch {
          // ignore preview / webview SW errors
        }
      });
    }
  } catch {
    // ignore SW availability errors
  }
})();

if (btnCopyLink) {
  btnCopyLink.addEventListener('click', async (e) => {
    e.stopPropagation();
    const url = window.location.href;
    let copied = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        ta.remove();
      } catch {
        copied = false;
      }
    }
    btnCopyLink.textContent = copied ? 'Đã chép link!' : 'Nhấn giữ URL để chép';
    window.setTimeout(() => {
      btnCopyLink.textContent = 'Sao chép link';
    }, 1800);
  });
}

screenTitle.addEventListener('click', (e) => {
  if (!e.target.closest('.title-browser-helper')) {
    if (browserTipPopover && !browserTipPopover.hidden) setBrowserTipOpen(false);
    if (iosInstallPopover && !iosInstallPopover.hidden) setIosInstallOpen(false);
  }
});

// ===== Quản lý kích thước viewport / visualViewport & tự xoay ngang 90° trong WebView dọc =====
function toAppCoords(clientX, clientY) {
  if (!isPortraitRotated) {
    return { x: clientX, y: clientY };
  }
  return {
    x: clientY,
    y: rawViewportW - clientX,
  };
}

function updateViewportSize() {
  const vv = window.visualViewport;
  const rawW = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  const rawH = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  const nextRotated = touchMode && rawH > rawW;
  const rotatedChanged = nextRotated !== isPortraitRotated;

  rawViewportW = rawW;
  rawViewportH = rawH;
  isPortraitRotated = nextRotated;
  viewportW = isPortraitRotated ? rawH : rawW;
  viewportH = isPortraitRotated ? rawW : rawH;

  document.documentElement.style.setProperty('--app-w', `${rawViewportW}px`);
  document.documentElement.style.setProperty('--app-h', `${rawViewportH}px`);
  document.documentElement.style.setProperty('--game-w', `${viewportW}px`);
  document.documentElement.style.setProperty('--game-h', `${viewportH}px`);
  document.body.classList.toggle('is-rotated', isPortraitRotated);

  if (rotatedChanged && typeof clearAllInputs === 'function') {
    clearAllInputs();
  }

  camera.aspect = viewportW / viewportH;
  camera.updateProjectionMatrix();
  renderer.setSize(viewportW, viewportH, false);
  syncComposerSize();
}

window.addEventListener('resize', updateViewportSize);
window.addEventListener('orientationchange', () => {
  updateViewportSize();
  window.setTimeout(updateViewportSize, 80);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', updateViewportSize);
  window.visualViewport.addEventListener('scroll', updateViewportSize);
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  contextLost = true;
  disposeHighComposer();
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  bloomInitFailed = false;
  if (currentQuality === 'HIGH') {
    ensureHighComposer();
  }
  updateViewportSize();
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
  btnSkillZ.classList.remove('is-pressed');
  btnSkillX.classList.remove('is-pressed');
}

function toggleLockOn() {
  if (gameState !== 'playing' || !isCombatMode()) return;
  lockOn = !lockOn;
  syncLockOnUI();
  updateLockReticle();
  triggerHaptic(12);
}

function syncLockOnUI() {
  deskSlotLock.classList.toggle('is-active', lockOn);
  deskLockState.textContent = lockOn ? 'Bật' : 'Tắt';
  btnLock.classList.toggle('is-active', lockOn);
  btnLock.setAttribute('aria-pressed', String(lockOn));
}

deskSlotLock.addEventListener('click', (e) => {
  e.stopPropagation();
  sound.unlock();
  toggleLockOn();
});

window.addEventListener('pointerdown', () => {
  if (!sound.unlocked || sound._bgmNeedsRetry) {
    sound.unlock();
    syncSoundAmbience();
  }
}, { capture: true });
document.addEventListener(
  'click',
  (e) => {
    const btn = e.target?.closest?.('button, #desk-slot-lock');
    if (!btn || btn.disabled) return;
    if (
      btn.id === 'btn-audio' ||
      btn.id === 'btn-pause-audio' ||
      btn.id === 'btn-dev-confirm' ||
      btn.id === 'hotbar-slot-sword' ||
      btn.classList.contains('touch-btn') ||
      btn.id === 'btn-attack' ||
      btn.id === 'btn-parry' ||
      btn.id === 'btn-dash' ||
      btn.id === 'btn-skill-z' ||
      btn.id === 'btn-skill-x' ||
      btn.id === 'btn-lock'
    ) {
      return;
    }
    sound.unlock();
    sound.playUiClick();
  },
  true,
);
window.addEventListener('blur', clearAllInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearAllInputs();
  sound.setVisibilityHidden(Boolean(document.hidden));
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
  const activeTag = document.activeElement?.tagName;
  const isTyping =
    activeTag === 'INPUT' ||
    activeTag === 'TEXTAREA' ||
    Boolean(document.activeElement?.isContentEditable);
  if (isTyping) {
    if (e.code === 'Enter' && document.activeElement === devCodeInput) {
      e.preventDefault();
      handleDevCodeSubmit();
    } else if (e.code === 'Escape') {
      document.activeElement.blur();
      if (gameState === 'paused') closeActiveModal();
    }
    return;
  }

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  sound.unlock();

  if (!e.repeat && e.ctrlKey && e.altKey && e.shiftKey && e.code === 'KeyD') {
    devCodeRowUnlocked = !devCodeRowUnlocked;
    syncDevCodeRowVisibility();
    if (activeModal !== 'pause' && devCodeRowUnlocked) {
      openModal('pause');
    }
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
  if (!e.repeat && (e.code === 'KeyC' || e.code === 'Tab')) {
    if (appMode !== 'game') return;
    if (progress.activeBlessing) {
      if (activeModal === 'blessing_detail') closeActiveModal();
      else openModal('blessing_detail');
    }
    return;
  }
  if (!e.repeat && e.code === 'KeyK') {
    if (appMode !== 'game') return;
    if (activeModal === 'skills') closeActiveModal();
    else openModal('skills');
    return;
  }

  if (gameState === 'paused' || gameState === 'intro') return;

  if (gameState === 'title') {
    if (e.code === 'Enter' || e.code === 'Space') enterHubMode(true);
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
      if (inDungeon) {
        screenEnd.hidden = true;
        enterDungeonFloor(Math.max(1, dungeonFloor));
      } else {
        const replayFromStart = lastOutcome === 'victory';
        startStage(replayFromStart ? 0 : stageIndex, true, replayFromStart);
      }
    }
    return;
  }

  keysHeld.add(e.code);
  if (!e.repeat) {
    if (appMode === 'hub') {
      if (e.code === 'KeyE') {
        triggerHubInteract();
      }
      return;
    }
    if (appMode === 'mystery_town') {
      if (townFading || townBadEndingActive) return;
      if (e.code === 'KeyE' || e.code === 'Space') {
        triggerTownInteract();
      } else if (e.code === 'KeyJ' || e.code === 'KeyM') {
        openTownJournal();
      }
      return;
    }
    if (e.code === 'KeyE') {
      if (inDungeon && dungeonMode === 'igris' && dungeonSubState === 'igris_kneeling' && ariseAttemptsDone < 3) {
        triggerAriseAttempt();
      } else if (canInteractWithNpc()) {
        openNpcDialogue(false);
      }
    } else if (e.code === 'Space') {
      player.requestAction('dash');
    } else if (e.code === 'KeyF') {
      player.requestAction('parry');
    } else if (e.code === 'KeyQ') {
      toggleLockOn();
    } else if (e.code === 'KeyZ') {
      triggerFruitSkill('z');
    } else if (e.code === 'KeyX') {
      triggerFruitSkill('x');
    } else if (e.code === 'KeyJ') {
      player.requestAction('attack');
    } else if (e.code === 'Digit1') {
      selectHotbarSlot('brawler');
    } else if (e.code === 'Digit2') {
      selectHotbarSlot('sword');
    } else if (e.code === 'Digit3') {
      selectHotbarSlot('fruit');
    } else if (e.code === 'Digit4') {
      selectHotbarSlot('locked_4');
    }
  }
});

window.addEventListener('keyup', (e) => {
  keysHeld.delete(e.code);
});

canvas.tabIndex = -1;
canvas.addEventListener('pointerdown', (e) => {
  if (touchMode && e.pointerType === 'touch') return;
  if (e.button === 1) e.preventDefault();
  sound.unlock();
  if (gameState !== 'playing') return;
  try {
    canvas.focus({ preventScroll: true });
  } catch {
    // ignore focus errors inside sandboxed frames
  }
  if (mouseDragState.pointerId !== null) return;
  const pt = toAppCoords(e.clientX, e.clientY);
  mouseDragState.pointerId = e.pointerId;
  mouseDragState.button = e.button;
  mouseDragState.startX = pt.x;
  mouseDragState.startY = pt.y;
  mouseDragState.lastX = pt.x;
  mouseDragState.lastY = pt.y;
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
  const pt = toAppCoords(e.clientX, e.clientY);
  const distFromStart = Math.hypot(pt.x - mouseDragState.startX, pt.y - mouseDragState.startY);
  if (distFromStart >= CAMERA.dragThresholdPx) {
    mouseDragState.dragging = true;
  }
  if (mouseDragState.dragging) {
    const dx = pt.x - mouseDragState.lastX;
    const dy = pt.y - mouseDragState.lastY;
    player.rotateCamera(dx * CAMERA.mouseSensitivity, dy * CAMERA.mouseSensitivity);
  }
  mouseDragState.lastX = pt.x;
  mouseDragState.lastY = pt.y;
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
    if (appMode === 'hub') {
      if (btn === 0 && hubWorld) {
        const pt = toAppCoords(e.clientX, e.clientY);
        const ndcX = (pt.x / Math.max(1, viewportW)) * 2 - 1;
        const ndcY = -(pt.y / Math.max(1, viewportH)) * 2 + 1;
        const hit = hubWorld.raycastDummy(ndcX, ndcY);
        if (hit) {
          applyHubSkinPreview(hit.skinId, hit.skinName);
        } else if (hubWorld.raycastAdminNpc?.(ndcX, ndcY)) {
          openAdminHubDialogue();
        }
      }
      return;
    }
    if (appMode === 'mystery_town') {
      if (townFading || townBadEndingActive) return;
      if (btn === 0 && townActiveInteract) {
        triggerTownInteract();
      }
      return;
    }
    if (btn === 0) player.requestAction('attack');
    else if (btn === 1) toggleLockOn();
    else if (btn === 2) player.requestAction('parry');
  }
}

canvas.addEventListener('pointerup', handleMouseUp);
canvas.addEventListener('pointercancel', handleMouseUp);

// Cần điều khiển ảo dạng nổi (tự chạy nhanh khi đẩy hết biên)
joystickZone.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (gameState !== 'playing' || joystickState.pointerId !== null) return;
  e.preventDefault();
  const pt = toAppCoords(e.clientX, e.clientY);
  joystickState.pointerId = e.pointerId;
  joystickState.originX = pt.x;
  joystickState.originY = pt.y;
  const half = joystickBase.offsetWidth / 2 || 56;
  joystickBase.style.left = `${(pt.x - half).toFixed(1)}px`;
  joystickBase.style.top = `${(pt.y - half).toFixed(1)}px`;
  joystickBase.style.bottom = 'auto';
  joystickBase.classList.add('is-active');
  joystickState.maxRadius = Math.max(36, half * 0.8);
  try {
    joystickZone.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  updateJoystickPointer(pt.x, pt.y);
});

joystickZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joystickState.pointerId) return;
  e.preventDefault();
  const pt = toAppCoords(e.clientX, e.clientY);
  updateJoystickPointer(pt.x, pt.y);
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

// Vuốt xoay camera nửa phải màn hình (và chạm nhanh vào dummy skin tại Sảnh Chung)
let camSwipeStartX = 0;
let camSwipeStartY = 0;
let camSwipeDownTime = 0;
let camSwipeDragged = false;
cameraSwipeZone.addEventListener('pointerdown', (e) => {
  sound.unlock();
  if (gameState !== 'playing' || camSwipeState.pointerId !== null) return;
  e.preventDefault();
  const pt = toAppCoords(e.clientX, e.clientY);
  camSwipeState.pointerId = e.pointerId;
  camSwipeState.lastX = pt.x;
  camSwipeState.lastY = pt.y;
  camSwipeStartX = pt.x;
  camSwipeStartY = pt.y;
  camSwipeDownTime = performance.now();
  camSwipeDragged = false;
  try {
    cameraSwipeZone.setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
});

cameraSwipeZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== camSwipeState.pointerId) return;
  e.preventDefault();
  const pt = toAppCoords(e.clientX, e.clientY);
  if (Math.hypot(pt.x - camSwipeStartX, pt.y - camSwipeStartY) >= CAMERA.dragThresholdPx) {
    camSwipeDragged = true;
  }
  const dx = pt.x - camSwipeState.lastX;
  const dy = pt.y - camSwipeState.lastY;
  camSwipeState.lastX = pt.x;
  camSwipeState.lastY = pt.y;
  player.rotateCamera(dx * CAMERA.touchSensitivity, dy * CAMERA.touchSensitivity);
});

function releaseCamSwipe(e) {
  if (e.pointerId !== camSwipeState.pointerId) return;
  const wasDrag = camSwipeDragged;
  const elapsedMs = performance.now() - camSwipeDownTime;
  camSwipeState.pointerId = null;
  camSwipeDragged = false;
  if (appMode === 'hub' && gameState === 'playing' && !wasDrag && elapsedMs < CAMERA.clickMaxMs && hubWorld) {
    const pt = toAppCoords(e.clientX, e.clientY);
    const ndcX = (pt.x / Math.max(1, viewportW)) * 2 - 1;
    const ndcY = -(pt.y / Math.max(1, viewportH)) * 2 + 1;
    const hit = hubWorld.raycastDummy(ndcX, ndcY);
    if (hit) {
      applyHubSkinPreview(hit.skinId, hit.skinName);
    } else if (hubWorld.raycastAdminNpc?.(ndcX, ndcY)) {
      openAdminHubDialogue();
    }
  }
}
cameraSwipeZone.addEventListener('pointerup', releaseCamSwipe);
cameraSwipeZone.addEventListener('pointercancel', releaseCamSwipe);

// Cụm nút cảm ứng phản hồi tức thì ngay khi pointerdown (scale 0.9 + viền sáng + rung nhẹ 12ms)
function bindActionButton(btn, onTrigger) {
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
    if (gameState === 'playing' && isCombatMode()) {
      onTrigger();
      triggerHaptic(12);
    }
  });
  const clear = (e) => {
    if (e.pointerId !== heldPointerId) return;
    heldPointerId = null;
    btn.classList.remove('is-pressed');
  };
  btn.addEventListener('pointerup', clear);
  btn.addEventListener('pointercancel', clear);
  btn.addEventListener('lostpointercapture', clear);
}

bindActionButton(btnAttack, () => player.requestAction('attack'));
bindActionButton(btnParry, () => player.requestAction('parry'));
bindActionButton(btnDash, () => player.requestAction('dash'));
bindActionButton(btnSkillZ, () => triggerFruitSkill('z'));
bindActionButton(btnSkillX, () => triggerFruitSkill('x'));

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
  if (gameState === 'playing' && isCombatMode()) {
    toggleLockOn();
  }
});
const clearLockBtn = (e) => {
  if (e.pointerId !== lockHeldPointerId) return;
  lockHeldPointerId = null;
  btnLock.classList.remove('is-pressed');
};
btnLock.addEventListener('pointerup', clearLockBtn);
btnLock.addEventListener('pointercancel', clearLockBtn);
btnLock.addEventListener('lostpointercapture', clearLockBtn);

// ===== Trạng thái trò chơi, 25 Màn chơi, Xu, Chỉ số & Cửa hàng Skill =====
let appMode = 'title'; // 'title' | 'hub' | 'game' | 'admin_boss'
function isCombatMode() {
  return appMode === 'game' || appMode === 'admin_boss';
}
let hubPreviewSkinId = null;
let hubWorld = null;
let hubElapsed = 0;
let hubCamYOffset = 0;
let hubSkinToastTimer = 0;
let hubPortalEntered = false;
let hubTransitioning = false;
let hubActiveInteract = null;

// ===== Trạng thái riêng cho chế độ thử thách Boss Admin (Admin Thăng) =====
let adminArena = null;
let adminBoss = null;
let adminElapsed = 0;
let adminDialogueTimer = 0;
let adminTimers = [];
let adminIntroRunning = false;
let adminDefeatHandled = false;

// ===== Trạng thái riêng cho Thị Trấn Đêm Vĩnh Hằng (Cổng 1 — KHÔNG chiến đấu) =====
let townWorld = null;
let townElapsed = 0;
let townProgress = readTownProgress();
let townActiveInteract = null;
let townTypingTimer = null;
let townTypingFullText = '';
let townTypingDoneCb = null;
let townGlitchTimer = null;
let townPuzzleSeq = [];
let townFading = false;
let townFadeTimers = [];
let townBadEndingActive = false;
let townBadEndingTime = 0;
let townBadBellPlayed = false;
let townBadClockFlipped = false;
let townWarnerWarnedOnce = false;
let townWarnerInsideZone = false;
let alleyWarningPassed = false;
let tinBaoLongTalkCount = 0;
let tinBaoLongLastRandomIdx = -1;
const townBadCamStart = { x: 0, y: 0, z: 0 };
const _townColorFrom = new THREE.Color();
const _townColorTo = new THREE.Color();

let gameState = 'title'; // 'title' | 'intro' | 'playing' | 'paused' | 'stage_clear' | 'gameover'
let pausedFromState = null;
let activeModal = null; // 'stats' | 'skills' | 'stages' | 'pause' | null
let isIntroRunning = false;
let lastOutcome = null; // 'victory' | 'defeat' | null
let stageIndex = 0;
let waveIndex = 0;
let wavePhase = 'fighting'; // 'fighting' | 'dissolving' | 'summoning'
let portalTimer = 0;
let portalTarget = { x: 0, z: -9, isBoss: false };

let runTotalTime = 0;
let runTotalDamage = 0;
let runTotalDodges = 0;

let bossHpLag = boss.maxHp;
let playerHpLag = player.maxHp;
let endBeatTimer = 0;
let pendingOutcome = null;

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function applyStageTheme(idx) {
  const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, idx))];
  ensureArenaTheme(st.mapTheme || 'default');
  if (!inDungeon) {
    applyStageSkyEnvironment(idx);
  }
  if (rimGlowMat) rimGlowMat.color.setHex(st.rimHex);
}

function hasAffordableUnownedItem() {
  const canBuyFruit = FRUITS.some((f) => !progress.ownedFruits.includes(f.id) && progress.coins >= f.price);
  const canBuySword = SWORDS.some((s) => !(progress.ownedSwords || ['rune']).includes(s.id) && progress.coins >= s.price);
  const canBuySkin = SKINS.some((sk) => !(progress.ownedSkins || ['knight']).includes(sk.id) && progress.coins >= sk.price);
  return canBuyFruit || canBuySword || canBuySkin;
}

function totalAccumulatedCoins() {
  const spentFruits = progress.ownedFruits.reduce((sum, id) => sum + (FRUIT_BY_ID[id]?.price || 0), 0);
  const spentSwords = (progress.ownedSwords || ['rune']).reduce((sum, id) => sum + (SWORD_BY_ID[id]?.price || 0), 0);
  const spentSkins = (progress.ownedSkins || ['knight']).reduce((sum, id) => sum + (SKIN_BY_ID[id]?.price || 0), 0);
  return progress.coins + spentFruits + spentSwords + spentSkins;
}

function syncCoinUI() {
  coinCountEl.textContent = String(progress.coins);
  if (blessingCoinsEl) blessingCoinsEl.textContent = `${progress.coins} xu`;
  if (skillsBadgeDot) {
    skillsBadgeDot.hidden = !hasAffordableUnownedItem();
  }
  syncRerollButton();
}

// ===== Hệ thống 3 Thẻ Chúc Phúc theo cụm màn =====
let blessingOfferStageId = 1;
let blessingOfferChoices = [];
let blessingRerollCount = 0;
let blessingReturnTo = 'none';
let blessingPickedForStage = -1;

function syncBlessingHud() {
  if (!btnBlessingHud) return;
  const view = getBlessingCardView(progress.activeBlessing);
  if (!view) {
    btnBlessingHud.hidden = true;
    btnBlessingHud.className = 'util-btn util-btn--blessing is-empty';
    return;
  }
  btnBlessingHud.hidden = false;
  btnBlessingHud.className = `util-btn util-btn--blessing ${view.cssClass}`;
  if (blessingHudIcon) blessingHudIcon.textContent = view.icon;
  if (blessingHudLabel) blessingHudLabel.textContent = view.miniLabel;
  btnBlessingHud.setAttribute('aria-label', `Chúc Phúc: ${view.name} (${view.durationLabel})`);
}

function checkBlessingExpiry(stageId) {
  const cur = progress.activeBlessing;
  if (!cur || !BLESSING_STAGES.includes(stageId)) return false;
  if (cur.expiresBeforeStage !== null && stageId >= cur.expiresBeforeStage) {
    progress.activeBlessing = null;
    saveProgress(progress);
    syncBlessingHud();
    return true;
  }
  return false;
}

function buildBlessingCardElement(view, clickable = true, onPick = null) {
  const el = document.createElement(clickable ? 'button' : 'div');
  if (clickable) el.type = 'button';
  el.className = `blessing-card ${view.cssClass}`;

  const top = document.createElement('div');
  top.className = 'blessing-card-top';
  const typeBadge = document.createElement('span');
  typeBadge.className = 'blessing-type-badge';
  typeBadge.textContent = view.typeLabel;
  const rarityEl = document.createElement('span');
  rarityEl.className = 'blessing-rarity-label';
  rarityEl.textContent = view.rarityLabel;
  top.append(typeBadge, rarityEl);

  const head = document.createElement('div');
  head.className = 'blessing-card-head';
  const iconEl = document.createElement('span');
  iconEl.className = 'blessing-card-icon';
  iconEl.textContent = view.icon;
  const nameEl = document.createElement('span');
  nameEl.className = 'blessing-card-name';
  nameEl.textContent = view.name;
  head.append(iconEl, nameEl);

  const descEl = document.createElement('div');
  descEl.className = 'blessing-card-desc';
  descEl.textContent = view.desc;

  const durEl = document.createElement('div');
  durEl.className = 'blessing-card-duration';
  durEl.textContent = view.durationLabel;

  el.append(top, head, descEl, durEl);
  if (clickable && typeof onPick === 'function') {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.unlock();
      onPick();
    });
  }
  return el;
}

function syncRerollButton() {
  if (!btnBlessingReroll) return;
  if (blessingRerollCount >= REROLL_COSTS.length) {
    btnBlessingReroll.disabled = true;
    btnBlessingReroll.textContent = 'Đã hết lượt đổi lại';
    return;
  }
  const cost = REROLL_COSTS[blessingRerollCount];
  const missing = cost - progress.coins;
  if (missing > 0) {
    btnBlessingReroll.disabled = true;
    btnBlessingReroll.textContent = `Đổi lại (${cost} xu · thiếu ${missing} xu)`;
  } else {
    btnBlessingReroll.disabled = false;
    btnBlessingReroll.textContent = `Đổi lại 3 thẻ (${cost} xu)`;
  }
}

function renderBlessingSelectModal() {
  if (!blessingCardsGrid) return;
  if (blessingCoinsEl) blessingCoinsEl.textContent = `${progress.coins} xu`;
  if (blessingSelectSubtitle) {
    blessingSelectSubtitle.textContent = blessingOfferStageId >= 25
      ? 'Phần thưởng cuối hành trình · Có hiệu lực cho lần chơi lại'
      : `Mốc Màn ${blessingOfferStageId} · Chọn 1 trong 3 thẻ (thay thế thẻ cũ nếu có)`;
  }
  blessingCardsGrid.innerHTML = '';
  for (let i = 0; i < blessingOfferChoices.length; i++) {
    const pick = blessingOfferChoices[i];
    const view = getBlessingCardView(pick);
    if (!view) continue;
    const cardEl = buildBlessingCardElement(view, true, () => chooseBlessingCard(pick));
    blessingCardsGrid.appendChild(cardEl);
  }
  syncRerollButton();
}

function renderBlessingDetailModal() {
  if (!blessingDetailContent) return;
  blessingDetailContent.innerHTML = '';
  const view = getBlessingCardView(progress.activeBlessing);
  if (!view) return;
  blessingDetailContent.appendChild(buildBlessingCardElement(view, false, null));
}

function openBlessingSelectModal(sourceStageId, returnTo = 'stage_clear') {
  blessingOfferStageId = sourceStageId;
  blessingRerollCount = 0;
  blessingReturnTo = returnTo;
  blessingOfferChoices = rollBlessingChoices(sourceStageId, []);
  if (stageClearModal) stageClearModal.hidden = true;
  if (screenEnd) screenEnd.hidden = true;
  openModal('blessing_select');
}

function rerollBlessingOffer() {
  if (activeModal !== 'blessing_select') return;
  if (blessingRerollCount >= REROLL_COSTS.length) return;
  const cost = REROLL_COSTS[blessingRerollCount];
  if (progress.coins < cost) return;
  progress.coins -= cost;
  blessingRerollCount += 1;
  saveProgress(progress);
  const currentIds = blessingOfferChoices.map((c) => c.id);
  blessingOfferChoices = rollBlessingChoices(blessingOfferStageId, currentIds);
  sound.playCoin();
  syncCoinUI();
  renderBlessingSelectModal();
}

function chooseBlessingCard(pick) {
  progress.activeBlessing = {
    id: pick.id,
    type: pick.type,
    rarity: pick.rarity,
    sourceStage: pick.sourceStage,
    expiresBeforeStage: pick.expiresBeforeStage,
  };
  blessingPickedForStage = pick.sourceStage;
  saveProgress(progress);
  player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, true);
  playerHpLag = Math.max(playerHpLag, player.hp);
  sound.playPerfectDodge();
  syncBlessingHud();
  if (btnClearBlessing) btnClearBlessing.hidden = true;
  const view = getBlessingCardView(progress.activeBlessing);
  if (view) {
    showCallout(`CHÚC PHÚC: ${view.name.toUpperCase()}`, view.rarity === 'legendary', 1.45);
  }
  closeActiveModal();
}


// ===== Cửa hàng Skill: 5 Trái năng lực (Ô 3), 5 Thanh Kiếm (Ô 2) & Skin Nhân Vật =====
let activeShopTab = 'fruits';

function setShopTab(tabId) {
  activeShopTab = tabId === 'swords' || tabId === 'skins' ? tabId : 'fruits';
  if (activeModal === 'skills') {
    renderSkillShopModal();
  }
}

if (tabShopFruits) {
  tabShopFruits.addEventListener('click', () => {
    sound.unlock();
    sound.playUiClick();
    setShopTab('fruits');
  });
}
if (tabShopSwords) {
  tabShopSwords.addEventListener('click', () => {
    sound.unlock();
    sound.playUiClick();
    setShopTab('swords');
  });
}
if (tabShopSkins) {
  tabShopSkins.addEventListener('click', () => {
    sound.unlock();
    sound.playUiClick();
    setShopTab('skins');
  });
}

const KNIGHT_SKIN_SVG = `<svg viewBox="0 0 80 100" width="76%" height="76%" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="kn-g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#e2e8f0"/>
      <stop offset="55%" stop-color="#94a3b8"/>
      <stop offset="100%" stop-color="#334155"/>
    </linearGradient>
    <linearGradient id="kn-g2" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fbbf24"/>
      <stop offset="100%" stop-color="#b45309"/>
    </linearGradient>
  </defs>
  <path d="M40 10L64 20V46C64 66 53 81 40 90C27 81 16 66 16 46V20L40 10Z" fill="url(#kn-g1)" stroke="url(#kn-g2)" stroke-width="3"/>
  <path d="M40 18L56 25V45C56 60 49 71 40 79C31 71 24 60 24 45V25L40 18Z" fill="#1e293b" opacity="0.72"/>
  <path d="M40 24V72M27 42H53" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="40" cy="42" r="5" fill="#fbbf24"/>
</svg>`;

function renderSkillShopModal() {
  shopCoinsEl.textContent = `${progress.coins} xu`;
  skillShopListEl.innerHTML = '';

  const isFruitsTab = activeShopTab === 'fruits';
  const isSwordsTab = activeShopTab === 'swords';
  const isSkinsTab = activeShopTab === 'skins';
  skillShopListEl.classList.toggle('shop-list--skins', isSkinsTab);

  if (tabShopFruits) {
    tabShopFruits.classList.toggle('is-active', isFruitsTab);
    tabShopFruits.setAttribute('aria-selected', String(isFruitsTab));
  }
  if (tabShopSwords) {
    tabShopSwords.classList.toggle('is-active', isSwordsTab);
    tabShopSwords.setAttribute('aria-selected', String(isSwordsTab));
  }
  if (tabShopSkins) {
    tabShopSkins.classList.toggle('is-active', isSkinsTab);
    tabShopSkins.setAttribute('aria-selected', String(isSkinsTab));
  }
  if (skillShopSubtitle) {
    if (isSkinsTab) {
      skillShopSubtitle.textContent = 'Đổi ngoại hình 3D & nhận nội tại nhẹ · Mua xong tự động mặc ngay';
    } else if (isSwordsTab) {
      skillShopSubtitle.textContent = 'Trang bị vào Ô 2 · Mỗi thanh kiếm có tốc độ, tầm chém và nội tại riêng';
    } else {
      skillShopSubtitle.textContent = 'Trang bị vào Ô 3 · Mở 2 chiêu Z & X tăng theo Cận chiến';
    }
  }

  if (isSkinsTab) {
    const ownedSkins = progress.ownedSkins || ['knight'];
    const equippedSkinId = progress.equippedSkin || 'knight';
    for (const skin of SKINS) {
      const owned = ownedSkins.includes(skin.id);
      const equipped = equippedSkinId === skin.id;
      const canAfford = progress.coins >= skin.price;

      const card = document.createElement('div');
      card.className = 'skin-card' + (equipped ? ' is-equipped' : '');
      card.style.setProperty('--skin-color', skin.cssPrimary || '#f5c96e');

      const media = document.createElement('div');
      media.className = 'skin-card-media';
      if (skin.icon) {
        const img = document.createElement('img');
        img.className = 'skin-card-img';
        img.src = skin.icon;
        img.alt = skin.name;
        img.decoding = 'async';
        if (skin.iconFallback) {
          img.addEventListener('error', () => {
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = '1';
            img.src = skin.iconFallback;
          });
        }
        media.appendChild(img);
      } else {
        media.innerHTML = KNIGHT_SKIN_SVG;
      }

      const badge = document.createElement('span');
      badge.className = 'skin-card-badge tabular';
      badge.textContent = equipped ? 'Đang dùng' : owned ? 'Đã sở hữu' : `${skin.price} xu`;
      media.appendChild(badge);

      const body = document.createElement('div');
      body.className = 'skin-card-body';

      const nameEl = document.createElement('div');
      nameEl.className = 'skin-card-name';
      nameEl.textContent = skin.name;

      const passiveEl = document.createElement('div');
      passiveEl.className = 'skin-card-passive';
      passiveEl.textContent = skin.subtitle;

      const descEl = document.createElement('div');
      descEl.className = 'skin-card-desc';
      descEl.textContent = skin.desc;

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'fruit-action-btn skin-card-btn tabular';
      if (equipped) {
        actionBtn.classList.add('is-equipped');
        actionBtn.textContent = 'Đang dùng';
        actionBtn.disabled = true;
      } else if (owned) {
        actionBtn.classList.add('is-equip');
        actionBtn.textContent = 'Chọn';
        actionBtn.addEventListener('click', () => equipSkin(skin.id));
      } else {
        actionBtn.textContent = `Mua ${skin.price} xu`;
        actionBtn.disabled = !canAfford;
        actionBtn.addEventListener('click', () => buySkin(skin.id));
      }

      body.append(nameEl, passiveEl, descEl, actionBtn);
      card.append(media, body);
      skillShopListEl.appendChild(card);
    }
    return;
  }

  if (isSwordsTab) {
    const curStageId = STAGES[stageIndex].id;
    const ownedSwords = progress.ownedSwords || ['rune'];
    const equippedSwordId = progress.equippedSword || 'rune';

    for (const sword of SWORDS) {
      const owned = ownedSwords.includes(sword.id);
      const equipped = equippedSwordId === sword.id;
      const canAfford = progress.coins >= sword.price;
      const c1 = computeSwordComboDamage(sword.id, 0, curStageId);
      const c2 = computeSwordComboDamage(sword.id, 1, curStageId);
      const c3 = computeSwordComboDamage(sword.id, 2, curStageId);

      const card = document.createElement('div');
      card.className = 'fruit-card' + (equipped ? ' is-equipped' : '');
      card.style.setProperty('--fruit-color', sword.cssPrimary);

      const left = document.createElement('div');
      left.className = 'fruit-card-left';

      const emblem = document.createElement('div');
      emblem.className = 'fruit-emblem';
      mountSwordIconImg(emblem, sword.id, 26, 'fruit-emblem--img');

      const info = document.createElement('div');
      info.className = 'fruit-info';

      const titleRow = document.createElement('div');
      titleRow.className = 'fruit-title-row';
      const nameEl = document.createElement('span');
      nameEl.className = 'fruit-name';
      nameEl.textContent = sword.fullName || sword.name;
      const priceEl = document.createElement('span');
      priceEl.className = 'fruit-price-tag tabular' + (owned ? ' is-owned' : '');
      priceEl.textContent = owned ? (equipped ? 'Đang trang bị' : 'Đã sở hữu') : `${sword.price} xu`;
      titleRow.append(nameEl, priceEl);

      const lines = document.createElement('div');
      lines.className = 'fruit-skill-lines';
      const lineStats = document.createElement('div');
      lineStats.innerHTML = `<span class="fruit-skill-key">ST</span><strong>Combo ${c1}/${c2}/${c3}</strong> · ${sword.summary || sword.subtitle}`;
      const linePassive = document.createElement('div');
      linePassive.innerHTML = `<span class="fruit-skill-key">NT</span>${sword.desc}`;
      lines.append(lineStats, linePassive);

      info.append(titleRow, lines);
      left.append(emblem, info);

      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'fruit-action-btn tabular';
      if (equipped) {
        actionBtn.classList.add('is-equipped');
        actionBtn.textContent = 'Đang dùng';
        actionBtn.disabled = true;
      } else if (owned) {
        actionBtn.classList.add('is-equip');
        actionBtn.textContent = 'Trang bị';
        actionBtn.addEventListener('click', () => equipSword(sword.id));
      } else {
        actionBtn.textContent = `Mua (${sword.price} xu)`;
        actionBtn.disabled = !canAfford;
        actionBtn.addEventListener('click', () => buySword(sword.id));
      }

      card.append(left, actionBtn);
      skillShopListEl.appendChild(card);
    }
    return;
  }

  const curStageId = STAGES[stageIndex].id;
  for (const fruit of FRUITS) {
    const owned = progress.ownedFruits.includes(fruit.id);
    const equipped = progress.equippedFruit === fruit.id;
    const canAfford = progress.coins >= fruit.price;
    const zDmg = computeFruitSkillDamage(fruit.id, 'z', curStageId);
    const xDmg = computeFruitSkillDamage(fruit.id, 'x', curStageId);

    const card = document.createElement('div');
    card.className = 'fruit-card' + (equipped ? ' is-equipped' : '');
    card.style.setProperty('--fruit-color', fruit.cssPrimary);

    const left = document.createElement('div');
    left.className = 'fruit-card-left';

    const emblem = document.createElement('div');
    emblem.className = 'fruit-emblem';
    mountFruitIconImg(emblem, fruit.id, 26, 'fruit-emblem--img');

    const info = document.createElement('div');
    info.className = 'fruit-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'fruit-title-row';
    const nameEl = document.createElement('span');
    nameEl.className = 'fruit-name';
    nameEl.textContent = fruit.fullName;
    const priceEl = document.createElement('span');
    priceEl.className = 'fruit-price-tag tabular' + (owned ? ' is-owned' : '');
    priceEl.textContent = owned ? (equipped ? 'Đang trang bị' : 'Đã sở hữu') : `${fruit.price} xu`;
    titleRow.append(nameEl, priceEl);

    const lines = document.createElement('div');
    lines.className = 'fruit-skill-lines';
    const lineZ = document.createElement('div');
    lineZ.innerHTML = `<span class="fruit-skill-key">Z</span><strong>${fruit.z.name}</strong> (${zDmg} ST · CD ${fruit.z.cooldown}s) — ${fruit.z.desc}`;
    const lineX = document.createElement('div');
    lineX.innerHTML = `<span class="fruit-skill-key">X</span><strong>${fruit.x.name}</strong> (${xDmg} ST · CD ${fruit.x.cooldown}s) — ${fruit.x.desc}`;
    lines.append(lineZ, lineX);

    info.append(titleRow, lines);
    left.append(emblem, info);

    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'fruit-action-btn tabular';
    if (equipped) {
      actionBtn.classList.add('is-equipped');
      actionBtn.textContent = 'Đang dùng';
      actionBtn.disabled = true;
    } else if (owned) {
      actionBtn.classList.add('is-equip');
      actionBtn.textContent = 'Trang bị';
      actionBtn.addEventListener('click', () => equipFruit(fruit.id));
    } else {
      actionBtn.textContent = `Mua (${fruit.price} xu)`;
      actionBtn.disabled = !canAfford;
      actionBtn.addEventListener('click', () => buyFruit(fruit.id));
    }

    card.append(left, actionBtn);
    skillShopListEl.appendChild(card);
  }
}

function buyFruit(fruitId) {
  const fruit = FRUIT_BY_ID[fruitId];
  if (!fruit) return;
  if (progress.ownedFruits.includes(fruitId)) {
    equipFruit(fruitId);
    return;
  }
  if (progress.coins < fruit.price) return;
  sound.unlock();
  progress.coins -= fruit.price;
  progress.ownedFruits.push(fruitId);
  progress.equippedFruit = fruitId;
  saveProgress(progress);

  player.setEquippedFruit(fruitId);
  player.setEquippedSlot('fruit');
  syncCoinUI();
  syncFruitAndWeaponHUD();
  renderSkillShopModal();
  sound.playFruitPurchase();
  showCallout(`ĐÃ MỞ ${fruit.fullName.toUpperCase()}!`, false, 1.15);
}

function equipFruit(fruitId) {
  if (!progress.ownedFruits.includes(fruitId)) return;
  const fruit = FRUIT_BY_ID[fruitId];
  sound.unlock();
  progress.equippedFruit = fruitId;
  saveProgress(progress);
  player.setEquippedFruit(fruitId);
  player.setEquippedSlot('fruit');
  syncFruitAndWeaponHUD();
  renderSkillShopModal();
  sound.playCoin();
  if (fruit) showCallout(`TRANG BỊ ${fruit.fullName.toUpperCase()}`, false, 0.9);
}

function buySword(swordId) {
  const sword = SWORD_BY_ID[swordId];
  if (!sword) return;
  if (!Array.isArray(progress.ownedSwords)) progress.ownedSwords = ['rune'];
  if (progress.ownedSwords.includes(swordId)) {
    equipSword(swordId);
    return;
  }
  if (progress.coins < sword.price) return;
  sound.unlock();
  progress.coins -= sword.price;
  progress.ownedSwords.push(swordId);
  progress.equippedSword = swordId;
  saveProgress(progress);

  player.setEquippedSword(swordId);
  player.setEquippedSlot('sword');
  syncCoinUI();
  syncFruitAndWeaponHUD();
  renderSkillShopModal();
  sound.playFruitPurchase();
  showCallout(`ĐÃ RÈN ${sword.fullName.toUpperCase()}!`, false, 1.15);
}

function equipSword(swordId) {
  if (!Array.isArray(progress.ownedSwords)) progress.ownedSwords = ['rune'];
  if (!progress.ownedSwords.includes(swordId)) return;
  const sword = SWORD_BY_ID[swordId];
  sound.unlock();
  progress.equippedSword = swordId;
  saveProgress(progress);
  player.setEquippedSword(swordId);
  player.setEquippedSlot('sword');
  syncFruitAndWeaponHUD();
  renderSkillShopModal();
  sound.playSwordEquip();
  if (sword) showCallout(`TRANG BỊ ${sword.fullName.toUpperCase()}`, false, 0.9);
}

function buySkin(skinId) {
  const skin = SKIN_BY_ID[skinId];
  if (!skin) return;
  if (!Array.isArray(progress.ownedSkins)) progress.ownedSkins = ['knight'];
  if (progress.ownedSkins.includes(skinId)) {
    equipSkin(skinId);
    return;
  }
  if (progress.coins < skin.price) return;
  sound.unlock();
  progress.coins -= skin.price;
  progress.ownedSkins.push(skinId);
  progress.equippedSkin = skinId;
  saveProgress(progress);

  player.setEquippedSkin(skinId);
  syncCoinUI();
  renderSkillShopModal();
  sound.playFruitPurchase();
  showCallout(`ĐÃ MẶC SKIN ${skin.name.toUpperCase()}!`, false, 1.2);
}

function equipSkin(skinId) {
  if (!Array.isArray(progress.ownedSkins)) progress.ownedSkins = ['knight'];
  if (!progress.ownedSkins.includes(skinId)) return;
  const skin = SKIN_BY_ID[skinId];
  sound.unlock();
  progress.equippedSkin = skinId;
  saveProgress(progress);
  player.setEquippedSkin(skinId);
  renderSkillShopModal();
  sound.playUiClick();
  if (skin) showCallout(`TRANG BỊ SKIN ${skin.name.toUpperCase()}`, false, 0.9);
}

// ===== Bảng Chọn Màn (1–25) =====
function renderStageSelectModal() {
  const unlocked = Math.max(1, Math.min(STAGES.length, progress.unlockedStage || 1));
  stageUnlockedPill.textContent = `Đã mở: ${unlocked}/${STAGES.length}`;
  stageSelectGrid.innerHTML = '';

  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    const isUnlocked = st.id <= unlocked;
    const isMilestone = st.mapTheme && st.mapTheme !== 'default';
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'stage-tile' + (i === stageIndex ? ' is-current' : '') + (isMilestone ? ' is-milestone' : '');
    tile.disabled = !isUnlocked;

    const top = document.createElement('div');
    top.className = 'stage-tile-top';
    const numEl = document.createElement('span');
    numEl.className = 'stage-tile-num tabular';
    numEl.textContent = `Màn ${st.id}`;
    top.appendChild(numEl);

    if (isMilestone) {
      const tagEl = document.createElement('span');
      tagEl.className = 'stage-tile-tag';
      tagEl.textContent = st.bonusCoins > 0 ? `+${st.bonusCoins} xu` : 'Map mới';
      top.appendChild(tagEl);
    }

    const nameEl = document.createElement('div');
    nameEl.className = 'stage-tile-name';
    nameEl.textContent = isUnlocked ? st.name : 'Chưa mở khóa';

    tile.append(top, nameEl);
    if (isUnlocked) {
      tile.addEventListener('click', () => {
        sound.unlock();
        stageSelectModal.hidden = true;
        activeModal = null;
        pausedFromState = null;
        startStage(i, true, i === 0);
      });
    }
    stageSelectGrid.appendChild(tile);
  }
}

// ===== Hệ thống NPC Tông Sư Màn 10 & Hầm Ngục 3 Tầng =====
let inDungeon = false;
let dungeonMode = 'demon_moon'; // 'demon_moon' | 'igris'
let igrisZone = 'none'; // 'corridor' | 'hall'
let igrisMotes = null;
let igrisMoteVel = null;
let igrisAuraLight = null;
let igrisTexCache = null;
let ariseAttemptsDone = 0;
let ariseBusy = false;
let ariseFeedbackTimer = 0;
let dungeonFloor = 0;
let dungeonSubState = 'none'; // 'corridor' | 'wave1' | 'wave2' | 'boss_summoning' | 'boss' | 'floor_clear' | 'master_kneeling' | 'igris_kneeling'
let dungeonTimer = 0;
let dungeonHoundsDefeated = 0;
let dungeonPostWinPending = false;

const dungeonGroup = new THREE.Group();
scene.add(dungeonGroup);
const dungeonDisposables = { geometries: [], materials: [], textures: [] };
const dungeonEnemies = [];
const dungeonBanners = [];
const dungeonTorchFlames = [];
let dungeonPortalObj = null;

function trackDungeonGeo(geo) {
  dungeonDisposables.geometries.push(geo);
  return geo;
}

function regDungeonMat(stdOpts, lambertOpts) {
  const entry = {
    std: new THREE.MeshStandardMaterial(stdOpts),
    low: new THREE.MeshLambertMaterial(lambertOpts),
  };
  dungeonDisposables.materials.push(entry.std, entry.low);
  return entry;
}

function addDungeonMesh(parent, geo, matEntry, receiveShadow = true) {
  trackDungeonGeo(geo);
  const mesh = new THREE.Mesh(geo, currentQuality === 'HIGH' ? matEntry.std : matEntry.low);
  mesh.castShadow = false;
  mesh.receiveShadow = Boolean(receiveShadow && GRAPHICS[currentQuality].shadowsEnabled);
  mesh.userData.matEntry = matEntry;
  parent.add(mesh);
  return mesh;
}

function disposeDungeonFloor() {
  for (let i = 0; i < dungeonEnemies.length; i++) {
    dungeonEnemies[i]?.dispose?.();
  }
  dungeonEnemies.length = 0;
  dungeonBanners.length = 0;
  dungeonTorchFlames.length = 0;
  dungeonPortalObj = null;
  igrisMotes = null;
  igrisMoteVel = null;
  igrisAuraLight = null;
  igrisTexCache = null;
  if (ariseHudWrap) ariseHudWrap.hidden = true;
  if (ariseFeedbackText) ariseFeedbackText.hidden = true;

  while (dungeonGroup.children.length > 0) {
    dungeonGroup.remove(dungeonGroup.children[0]);
  }
  for (const g of dungeonDisposables.geometries) g.dispose();
  for (const m of dungeonDisposables.materials) m.dispose();
  for (const t of dungeonDisposables.textures) t.dispose();
  dungeonDisposables.geometries.length = 0;
  dungeonDisposables.materials.length = 0;
  dungeonDisposables.textures.length = 0;
}

function setIslandWorldVisible(visible) {
  if (skyMesh) skyMesh.visible = visible && activeSkyMode !== 'stage25';
  if (mysticSkyMesh) mysticSkyMesh.visible = visible;
  if (mysticStars) mysticStars.visible = visible;
  if (sandPoints) sandPoints.visible = visible;
  if (oceanGroup) oceanGroup.visible = visible;
  if (arenaGroup) arenaGroup.visible = visible;
  if (sunFlareGroup) sunFlareGroup.visible = visible && activeSkyMode !== 'stage25' && Boolean(GRAPHICS[currentQuality].showSunFlare);
  if (dustPoints) dustPoints.visible = visible && activeSkyMode === 'default' && Boolean(GRAPHICS[currentQuality].showDustMotes);
  for (let i = 0; i < sunbeams.length; i++) {
    sunbeams[i].visible = visible && activeSkyMode !== 'stage25' && i < GRAPHICS[currentQuality].sunbeamsVisible;
  }
  for (let i = 0; i < windRibbons.length; i++) {
    if (!visible) windRibbons[i].mesh.visible = false;
  }
  if (boss) {
    if (boss.group) boss.group.visible = visible;
    if (boss.telegraphRoot) boss.telegraphRoot.visible = false;
    if (boss.hazardRoot) boss.hazardRoot.visible = false;
    if (boss.portalGroup) boss.portalGroup.visible = false;
  }
  if (sanctuaryNpc && sanctuaryNpc.group) sanctuaryNpc.group.visible = visible;
  if (heraldNpc && heraldNpc.group) heraldNpc.group.visible = visible;
}

function restoreIslandLightingAndSky() {
  const preset = GRAPHICS[currentQuality];
  igrisAmbientLight.visible = false;
  igrisAmbientLight.intensity = 0;
  scene.environment = preset.useStandardMaterial ? getHighEnvMap() : null;
  hemiLight.intensity = preset.useStandardMaterial ? 0.62 : 1.15;
  keyLight.intensity = preset.useStandardMaterial ? 1.62 : 1.65;
  rimLight.intensity = preset.useStandardMaterial ? 0.68 : 0.6;
  renderer.toneMappingExposure = THEME_EXPOSURES[currentArenaThemeId] ?? 0.96;
  setIslandWorldVisible(true);
  applyStageSkyEnvironment(stageIndex);
  player.setBoundsHandlers(null, null);
}

function buildDungeonPortalMesh(x, z, radius = 1.9) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);

  const ringMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.glowCrimson,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.silver,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const floorMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  dungeonDisposables.materials.push(ringMat, coreMat, floorMat);

  const arch = new THREE.Mesh(trackDungeonGeo(new THREE.TorusGeometry(radius, 0.14, 8, 28)), ringMat);
  arch.position.y = radius + 0.1;
  const inner = new THREE.Mesh(trackDungeonGeo(new THREE.CircleGeometry(radius * 0.88, 24)), coreMat);
  inner.position.y = radius + 0.1;
  const pad = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(radius * 0.55, radius * 1.15, 28)), floorMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.05;

  grp.add(arch, inner, pad);
  dungeonGroup.add(grp);
  return { group: grp, arch, inner, pad, x, z, radius: 2.35, active: true };
}

function createDungeonTorchWall(x, y, z, sideSign) {
  const holderMat = regDungeonMat({ color: 0x261d2b, roughness: 0.6, metalness: 0.5 }, { color: 0x33273a });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff493b,
    toneMapped: false,
  });
  dungeonDisposables.materials.push(flameMat);

  const bracket = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(0.26, 0.18, 0.24), holderMat, false);
  bracket.position.set(x, y, z);

  const bowl = addDungeonMesh(dungeonGroup, new THREE.CylinderGeometry(0.16, 0.09, 0.28, 6), holderMat, false);
  bowl.position.set(x - sideSign * 0.14, y + 0.12, z);

  const flame = new THREE.Mesh(trackDungeonGeo(new THREE.ConeGeometry(0.14, 0.42, 6)), flameMat);
  flame.position.set(x - sideSign * 0.14, y + 0.4, z);
  dungeonGroup.add(flame);
  dungeonTorchFlames.push({ mesh: flame, baseScaleY: 1, phase: (x + z) * 0.7 });
}

function floor1ClampBounds(x, z) {
  return {
    x: THREE.MathUtils.clamp(x, -4.0, 4.0),
    z: THREE.MathUtils.clamp(z, -24.8, 5.4),
  };
}

function floor1CameraPull(px, pz, desiredX, desiredZ) {
  const dx = desiredX - px;
  const dz = desiredZ - pz;
  let t = 1.0;
  if (desiredX < -4.2 && dx < -1e-4) t = Math.min(t, (-4.2 - px) / dx);
  if (desiredX > 4.2 && dx > 1e-4) t = Math.min(t, (4.2 - px) / dx);
  if (desiredZ < -25.4 && dz < -1e-4) t = Math.min(t, (-25.4 - pz) / dz);
  if (desiredZ > 6.2 && dz > 1e-4) t = Math.min(t, (6.2 - pz) / dz);
  return THREE.MathUtils.clamp(t, 0.22, 1.0);
}

function buildDungeonFloor1() {
  const stoneMat = regDungeonMat({ color: 0x22202f, roughness: 0.86, metalness: 0.08 }, { color: 0x2d2a3d });
  const darkWallMat = regDungeonMat({ color: 0x161420, roughness: 0.9, metalness: 0.06 }, { color: 0x1f1c2c });
  const runeMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.65,
  });
  const bannerMat = new THREE.MeshBasicMaterial({
    color: 0x8f1122,
    side: THREE.DoubleSide,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xb8d4ff,
    transparent: true,
    opacity: 0.085,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  dungeonDisposables.materials.push(runeMat, bannerMat, beamMat);

  // Sàn đá hành lang dài ~33m
  const floor = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(10.0, 0.8, 34.0), stoneMat, true);
  floor.position.set(0, -0.4, -9.5);

  // Đường rune đỏ thẫm chạy dọc giữa hành lang dẫn về Cổng Tầng 2
  const centerStrip = new THREE.Mesh(trackDungeonGeo(new THREE.PlaneGeometry(0.45, 29.0)), runeMat);
  centerStrip.rotation.x = -Math.PI / 2;
  centerStrip.position.set(0, 0.025, -9.5);
  dungeonGroup.add(centerStrip);

  // Hai tường đá hai bên & trần đá có khe sáng trăng
  for (const sx of [-1, 1]) {
    const wall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(0.9, 6.2, 34.0), darkWallMat, true);
    wall.position.set(sx * 4.95, 3.1, -9.5);
  }
  const backWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(10.6, 6.2, 0.9), darkWallMat, false);
  backWall.position.set(0, 3.1, 7.2);
  const farWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(10.6, 6.2, 0.9), darkWallMat, false);
  farWall.position.set(0, 3.1, -26.2);

  // Dãy cột vòm, cờ rủ & đuốc tường
  const colGeo = new THREE.BoxGeometry(0.85, 6.0, 0.85);
  const lintelGeo = new THREE.BoxGeometry(9.6, 0.75, 0.85);
  const bannerGeo = trackDungeonGeo(new THREE.PlaneGeometry(0.95, 2.6, 1, 4));
  bannerGeo.translate(0, -1.3, 0);
  const beamGeo = trackDungeonGeo(new THREE.PlaneGeometry(2.6, 8.8));

  for (let i = 0; i < 5; i++) {
    const zPos = 3.0 - i * 6.0;
    for (const sx of [-1, 1]) {
      const col = addDungeonMesh(dungeonGroup, colGeo, stoneMat, true);
      col.position.set(sx * 4.2, 3.0, zPos);
      createDungeonTorchWall(sx * 4.3, 2.65, zPos + 2.8, sx);

      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(sx * 3.72, 4.7, zPos);
      banner.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      dungeonGroup.add(banner);
      dungeonBanners.push({ mesh: banner, phase: i * 1.1 + sx });
    }
    const lintel = addDungeonMesh(dungeonGroup, lintelGeo, darkWallMat, false);
    lintel.position.set(0, 5.9, zPos);

    if (i < 4) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0.4, 3.2, zPos - 3.0);
      beam.rotation.z = -0.24;
      dungeonGroup.add(beam);
    }
  }

  // Đèn điểm ấm tạo chiều sâu trên mức Đồ họa Cao
  for (const lz of [1.0, -11.0, -22.5]) {
    const pt = new THREE.PointLight(0xff4a3d, 6.5, 16, 1.8);
    pt.position.set(0, 3.4, lz);
    pt.visible = GRAPHICS[currentQuality].useStandardMaterial;
    dungeonGroup.add(pt);
  }

  dungeonPortalObj = buildDungeonPortalMesh(0, -23.5, 1.85);
}

function buildDungeonFloor2() {
  const r = DUNGEON.floor2.arenaRadius;
  const stoneMat = regDungeonMat({ color: 0x201e2e, roughness: 0.85, metalness: 0.1 }, { color: 0x2b283c });
  const darkMat = regDungeonMat({ color: 0x15121f, roughness: 0.9, metalness: 0.08 }, { color: 0x1d192a });
  const trimMat = regDungeonMat(
    { color: 0x8f1122, emissive: 0x45060e, emissiveIntensity: 0.45, roughness: 0.45 },
    { color: 0xa3162a },
  );

  const floor = addDungeonMesh(dungeonGroup, new THREE.CylinderGeometry(r, r + 0.5, 0.9, 8), stoneMat, true);
  floor.position.y = -0.45;

  const runeMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  dungeonDisposables.materials.push(runeMat);
  const outerRing = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(r - 1.1, r - 0.72, 32)), runeMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.03;
  dungeonGroup.add(outerRing);

  const midRing = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(5.6, 5.9, 32)), runeMat);
  midRing.rotation.x = -Math.PI / 2;
  midRing.position.y = 0.03;
  dungeonGroup.add(midRing);

  // 8 cột đá + chậu lửa đỏ quanh rìa bát giác
  const colGeo = new THREE.CylinderGeometry(0.82, 0.98, 5.2, 7);
  const capGeo = new THREE.BoxGeometry(1.85, 0.42, 1.85);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff3b4d, toneMapped: false });
  dungeonDisposables.materials.push(flameMat);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * (r + 0.35);
    const pz = Math.sin(a) * (r + 0.35);
    const col = addDungeonMesh(dungeonGroup, colGeo, darkMat, true);
    col.position.set(px, 2.6, pz);
    const cap = addDungeonMesh(dungeonGroup, capGeo, trimMat, false);
    cap.position.set(px, 5.3, pz);
    const flame = new THREE.Mesh(trackDungeonGeo(new THREE.ConeGeometry(0.36, 0.85, 6)), flameMat);
    flame.position.set(px, 5.95, pz);
    dungeonGroup.add(flame);
    dungeonTorchFlames.push({ mesh: flame, baseScaleY: 1, phase: i * 0.9 });
  }

  for (const [lx, lz] of [[-8, -8], [8, -8], [0, 8]]) {
    const pt = new THREE.PointLight(0xff384c, 8.5, 24, 1.7);
    pt.position.set(lx, 4.5, lz);
    pt.visible = GRAPHICS[currentQuality].useStandardMaterial;
    dungeonGroup.add(pt);
  }
}

function buildDungeonFloor3() {
  const r = DUNGEON.floor3.arenaRadius;
  const stoneMat = regDungeonMat({ color: 0x1b1e2d, roughness: 0.78, metalness: 0.16 }, { color: 0x252a3d });
  const obeliskMat = regDungeonMat({ color: 0x12131f, roughness: 0.85, metalness: 0.12 }, { color: 0x1b1d2e });

  const floor = addDungeonMesh(dungeonGroup, new THREE.CylinderGeometry(r, r + 0.5, 0.9, 40), stoneMat, true);
  floor.position.y = -0.45;

  // Vòng trăng khuyết & ấn ký bạc-đỏ trên nền đỉnh tháp
  const silverSealMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.silver,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const crimsonSealMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  dungeonDisposables.materials.push(silverSealMat, crimsonSealMat);

  const rimRing = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(r - 0.8, r - 0.48, 48)), crimsonSealMat);
  rimRing.rotation.x = -Math.PI / 2;
  rimRing.position.y = 0.03;
  dungeonGroup.add(rimRing);

  const centerRing = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(6.2, 6.55, 48)), silverSealMat);
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.03;
  dungeonGroup.add(centerRing);

  // Vầng Nguyệt Ảnh khổng lồ tỏa sáng phía Bắc sân đấu mở
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xffd2de,
    fog: false,
    toneMapped: false,
  });
  const moonHaloMat = new THREE.MeshBasicMaterial({
    color: DEMON_MOON.palette.crimson,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  dungeonDisposables.materials.push(moonMat, moonHaloMat);

  const moonDisc = new THREE.Mesh(trackDungeonGeo(new THREE.CircleGeometry(13.5, 40)), moonMat);
  moonDisc.position.set(0, 18.5, -58);
  dungeonGroup.add(moonDisc);

  const moonHalo = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(13.2, 18.5, 40)), moonHaloMat);
  moonHalo.position.set(0, 18.5, -58.2);
  dungeonGroup.add(moonHalo);

  // Các trụ đá vỡ viền ngoài đỉnh tháp
  const pillarGeo = new THREE.BoxGeometry(1.1, 4.4, 1.1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const hScale = 0.65 + (i % 3) * 0.35;
    const p = addDungeonMesh(dungeonGroup, pillarGeo, obeliskMat, false);
    p.position.set(Math.cos(a) * (r + 0.65), 2.2 * hScale, Math.sin(a) * (r + 0.65));
    p.scale.y = hScale;
    p.rotation.y = -a;
  }
}

function applyDungeonLighting(floorNum) {
  disposeStageSpecialSky();
  setIslandWorldVisible(false);
  if (skyMesh) skyMesh.visible = false;
  const preset = GRAPHICS[currentQuality];
  const isPeak = floorNum === 3;
  scene.background.setHex(isPeak ? 0x070916 : 0x0a0814);
  if (preset.fogEnabled) {
    fog.color.setHex(isPeak ? 0x0b0e20 : 0x0d0b1a);
    fog.density = isPeak ? 0.014 : 0.022;
    scene.fog = fog;
  } else {
    scene.fog = null;
  }
  hemiLight.color.setHex(isPeak ? 0x9ab8ff : 0x798cc4);
  hemiLight.groundColor.setHex(0x1e131d);
  hemiLight.intensity = preset.useStandardMaterial ? (isPeak ? 0.88 : 0.72) : 1.08;

  keyLight.color.setHex(isPeak ? 0xe6efff : 0xcbd8ff);
  keyLight.intensity = preset.useStandardMaterial ? (isPeak ? 1.24 : 0.96) : 1.18;
  keyLight.position.set(6, 28, -14);

  rimLight.color.setHex(0xff4c66);
  rimLight.intensity = 0.62;
  renderer.toneMappingExposure = 1.04;
}

function enterDungeonFloor(floorNum) {
  sound.unlock();
  disposeDungeonFloor();
  inDungeon = true;
  dungeonMode = 'demon_moon';
  igrisZone = 'none';
  dungeonFloor = floorNum;
  dungeonPostWinPending = false;
  pendingOutcome = null;
  endBeatTimer = 0;
  lastOutcome = null;
  lockOn = false;
  syncLockOnUI();
  lockReticleEl.hidden = true;
  clearAllInputs();
  clearFloatingNumbers();
  particles.reset();
  debris.reset();
  vfx.reset();
  combat.reset();
  bossBarTrackEl.classList.remove('is-phase2');
  document.body.dataset.bossPhase = '1';

  applyDungeonLighting(floorNum);
  player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.reset();
  if (floorNum === 1) {
    player.x = 0;
    player.z = 4.5;
    player.group.position.set(0, 0, 4.5);
    player.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, 4.5 + CAMERA.distance);
    player.camLook.set(CAMERA.shoulderOffset, CAMERA.lookHeight, -4.5);
    player.setBoundsHandlers(floor1ClampBounds, floor1CameraPull);
    buildDungeonFloor1();
    dungeonSubState = 'corridor';
    dungeonHoundsDefeated = 0;
    showCallout('TẦNG 1 · HÀNH LANG HUYỀN BÍ', false, 1.45);
  } else if (floorNum === 2) {
    player.x = 0;
    player.z = 12.0;
    player.group.position.set(0, 0, 12.0);
    player.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, 12.0 + CAMERA.distance);
    player.camLook.set(CAMERA.shoulderOffset, CAMERA.lookHeight, 3.0);
    player.setBoundsHandlers(null, null);
    buildDungeonFloor2();
    dungeonSubState = 'wave1';
    dungeonHoundsDefeated = 0;
    const h1 = new DungeonHoundEnemy(scene, -4.5, -5.5, 0);
    const h2 = new DungeonHoundEnemy(scene, 4.5, -5.5, 0);
    dungeonEnemies.push(h1, h2);
    bossHpLag = DUNGEON.floor2.hound.maxHp * 2;
    showCallout('TẦNG 2 · ĐỢT 1: QUỶ KHUYỂN', true, 1.35);
  } else {
    player.x = 0;
    player.z = 11.5;
    player.group.position.set(0, 0, 11.5);
    player.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, 11.5 + CAMERA.distance);
    player.camLook.set(CAMERA.shoulderOffset, CAMERA.lookHeight, 2.5);
    player.setBoundsHandlers(null, null);
    buildDungeonFloor3();
    dungeonSubState = 'boss';
    const master = new DemonMoonMasterBoss(scene, 0, -5.5);
    dungeonEnemies.push(master);
    bossHpLag = master.maxHp;
    sound.playBossSpawnRoar(9);
    showCallout('TẦNG 3 · VÕ SƯ QUỶ NGUYỆT', true, 1.5);
  }

  playerHpLag = player.maxHp;
  applyGraphicsQuality(currentQuality);
  syncFruitAndWeaponHUD();

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  screenEnd.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  if (demonUnlockModal) demonUnlockModal.hidden = true;
  syncSoundAmbience();
  updateHud(0.016);
}

function exitDungeonToStage10() {
  disposeDungeonFloor();
  inDungeon = false;
  dungeonMode = 'demon_moon';
  igrisZone = 'none';
  dungeonFloor = 0;
  dungeonSubState = 'none';
  dungeonPostWinPending = false;
  restoreIslandLightingAndSky();
  startStage(9, true, false);
}

// ===== Lâu Đài Cấm Vực — Hành Lang Cấm Vực & Đại Sảnh Ngai Vàng (Màn 15 / Igris) =====
function applyIgrisLighting(zone) {
  disposeStageSpecialSky();
  setIslandWorldVisible(false);
  if (skyMesh) skyMesh.visible = false;
  const preset = GRAPHICS[currentQuality];
  const isHigh = Boolean(preset.useStandardMaterial);
  // Nền & sương mù xanh đêm (#0e1d38), giảm nhẹ mật độ để nhìn rõ vách tường & chiều sâu tới ngai vàng
  scene.background.setHex(0x0a162d);
  fog.color.setHex(0x0e1d38);
  fog.density = zone === 'corridor' ? 0.0085 : 0.0068;
  scene.fog = fog;
  // Tắt RoomEnvironment ban ngày để đá không bị bệt phản xạ nắng
  scene.environment = null;

  // Cân bằng ánh sáng xanh dương lạnh: giữ nét u tối gothic nhưng đủ sáng thấy rõ xung quanh & vân đá
  igrisAmbientLight.visible = true;
  igrisAmbientLight.color.setHex(0x5d84c9);
  igrisAmbientLight.intensity = isHigh ? 0.78 : 0.85;

  hemiLight.color.setHex(0x6e98e6);
  hemiLight.groundColor.setHex(0x32425c);
  hemiLight.intensity = isHigh ? 0.82 : 0.9;

  // Đèn chính xanh lạnh xéo từ trên cao lộ rõ khối cột, gờ gothic, vân tường & viền nhân vật
  keyLight.color.setHex(0xa0c2ff);
  keyLight.intensity = 0.95;
  keyLight.position.set(12, 26, 18);

  rimLight.color.setHex(0x6e96dc);
  rimLight.intensity = 0.56;
  renderer.toneMappingExposure = 1.12;
}

function getMaxTexAnisotropy() {
  try {
    return Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
  } catch {
    return 1;
  }
}

function trackCloneDungeonTex(baseTex, repeatX, repeatY) {
  if (repeatX === baseTex.repeat.x && repeatY === baseTex.repeat.y) return baseTex;
  const t = baseTex.clone();
  t.needsUpdate = true;
  t.repeat.set(repeatX, repeatY);
  dungeonDisposables.textures.push(t);
  return t;
}

function createGothicFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Khe vữa tối rõ nét
  ctx.fillStyle = '#0f182a';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tileSize = 512 / tiles;
  const shades = ['#263654', '#2c3d5e', '#304468', '#364b72', '#22304a', '#293a59'];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let row = 0; row < tiles; row++) {
    const offsetX = row % 2 === 1 ? tileSize * 0.5 : 0;
    for (let col = -1; col <= tiles; col++) {
      const x = col * tileSize + offsetX + 3;
      const y = row * tileSize + 3;
      const w = tileSize - 6;
      const h = tileSize - 6;
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(x, y, w, h);

      // Mép đá vát nhẹ để lộ rõ từng phiến gạch cổ
      ctx.strokeStyle = 'rgba(110, 140, 192, 0.36)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
      ctx.strokeStyle = 'rgba(5, 9, 18, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x + w, y);
      ctx.stroke();

      // Vết nứt tối ngẫu nhiên trên vài phiến đá
      if (rand() > 0.52) {
        ctx.strokeStyle = 'rgba(5, 9, 18, 0.78)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let cx = x + 18 + rand() * (w - 36);
        let cy = y + 12 + rand() * (h - 24);
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 3; s++) {
          cx += (rand() - 0.5) * 38;
          cy += (rand() - 0.5) * 38;
          ctx.lineTo(Math.max(x + 2, Math.min(x + w - 2, cx)), Math.max(y + 2, Math.min(y + h - 2, cy)));
        }
        ctx.stroke();
      }
    }
  }

  // Vân hạt đá mịn tự nhiên
  for (let i = 0; i < 900; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const sz = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(120, 150, 200, 0.12)' : 'rgba(5, 9, 18, 0.22)';
    ctx.fillRect(px, py, sz, sz);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = getMaxTexAnisotropy();
  return tex;
}

function createGothicFloorRoughnessTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Khe vữa nhám hoàn toàn (gần trắng = roughness cao)
  ctx.fillStyle = 'rgb(242,242,242)';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 4;
  const tileSize = 512 / tiles;
  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let row = 0; row < tiles; row++) {
    const offsetX = row % 2 === 1 ? tileSize * 0.5 : 0;
    for (let col = -1; col <= tiles; col++) {
      const x = col * tileSize + offsetX + 4;
      const y = row * tileSize + 4;
      const w = tileSize - 8;
      const h = tileSize - 8;
      // Mặt phiến đá mịn vừa (roughness ~0.40–0.58) bắt bóng mờ lửa xanh & ánh đỏ Igris
      const v = 104 + Math.floor(rand() * 44);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, w, h);
    }
  }
  // Loang ẩm nhẹ & xước mờ trên mặt sàn
  for (let i = 0; i < 65; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const r = 18 + rand() * 46;
    const v = rand() > 0.45 ? 165 : 88;
    ctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  // Linear data map (KHÔNG đặt SRGBColorSpace cho roughnessMap)
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = getMaxTexAnisotropy();
  return tex;
}

function createGothicStoneWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Khe vữa tối rõ đường gạch
  ctx.fillStyle = '#121d33';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  const shades = ['#2f4161', '#2b3b58', '#35496c', '#3b5076', '#405780'];
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let r = 0; r < rows; r++) {
    const ox = r % 2 === 1 ? cw * 0.5 : 0;
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + ox + 2;
      const y = r * rh + 2;
      ctx.fillStyle = shades[Math.floor(rand() * shades.length)];
      ctx.fillRect(x, y, cw - 4, rh - 4);
      // Cạnh trên đá bắt ánh lạnh rõ nét để nổi khối gạch cổ
      ctx.fillStyle = 'rgba(118, 148, 198, 0.3)';
      ctx.fillRect(x, y, cw - 4, 3);
      ctx.fillStyle = 'rgba(6, 10, 20, 0.45)';
      ctx.fillRect(x, y + rh - 7, cw - 4, 3);
    }
  }
  // Vệt rêu/ẩm chảy dọc tường đá cổ
  for (let i = 0; i < 24; i++) {
    const sx = rand() * 512;
    const sw = 6 + rand() * 20;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, 'rgba(5, 9, 18, 0.32)');
    grad.addColorStop(0.5, 'rgba(8, 14, 26, 0.06)');
    grad.addColorStop(1, 'rgba(4, 7, 15, 0.36)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, 512);
  }
  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(120, 150, 200, 0.12)' : 'rgba(5, 9, 18, 0.22)';
    ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = getMaxTexAnisotropy();
  return tex;
}

function createTatteredCarpetTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  // Đỏ nhung rượu sẫm (#6e1423)
  ctx.fillStyle = '#6e1423';
  ctx.fillRect(0, 0, 256, 512);

  // Sớ vải nhung mịn dệt dọc/ngang
  for (let y = 0; y < 512; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(18, 3, 7, 0.16)' : 'rgba(110, 24, 38, 0.06)';
    ctx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(24, 4, 9, 0.08)';
    ctx.fillRect(x, 0, 2, 512);
  }
  // Đổ tối nhẹ hai rìa thảm
  const edgeGrad = ctx.createLinearGradient(0, 0, 256, 0);
  edgeGrad.addColorStop(0, 'rgba(10, 2, 6, 0.65)');
  edgeGrad.addColorStop(0.14, 'rgba(10, 2, 6, 0.0)');
  edgeGrad.addColorStop(0.86, 'rgba(10, 2, 6, 0.0)');
  edgeGrad.addColorStop(1, 'rgba(10, 2, 6, 0.65)');
  ctx.fillStyle = edgeGrad;
  ctx.fillRect(0, 0, 256, 512);

  // Viền chỉ vàng đồng sẫm (#8f6b2a)
  ctx.strokeStyle = '#8f6b2a';
  ctx.lineWidth = 8;
  ctx.strokeRect(18, 0, 220, 512);
  ctx.strokeStyle = 'rgba(143, 107, 42, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(32, 0, 192, 512);

  // Họa tiết quả trám cổ nhỏ dọc viền & giữa thảm
  ctx.strokeStyle = 'rgba(143, 107, 42, 0.28)';
  ctx.lineWidth = 2;
  for (let cy = 64; cy < 512; cy += 128) {
    ctx.beginPath();
    ctx.moveTo(128, cy - 26);
    ctx.lineTo(152, cy);
    ctx.lineTo(128, cy + 26);
    ctx.lineTo(104, cy);
    ctx.closePath();
    ctx.stroke();
  }

  // Bụi bẩn & vết mòn thời gian mờ
  for (let i = 0; i < 42; i++) {
    ctx.fillStyle = `rgba(10, 8, 16, ${0.14 + (i % 4) * 0.07})`;
    ctx.beginPath();
    ctx.ellipse((i * 73) % 256, (i * 97) % 512, 14 + (i % 3) * 14, 9 + (i % 4) * 9, 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = getMaxTexAnisotropy();
  return tex;
}

function createGothicBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  // Hình dáng cờ đuôi én chữ V rách nhẹ cổ đại
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(238, 0);
  ctx.lineTo(234, 438);
  ctx.lineTo(212, 466);
  ctx.lineTo(192, 452);
  ctx.lineTo(164, 488);
  ctx.lineTo(128, 392);
  ctx.lineTo(94, 492);
  ctx.lineTo(66, 454);
  ctx.lineTo(44, 472);
  ctx.lineTo(22, 424);
  ctx.closePath();
  ctx.clip();

  // Nền vải đỏ rượu (#6e1423) gradient cũ rõ nét
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#6e1423');
  bg.addColorStop(0.5, '#59101d');
  bg.addColorStop(1, '#340811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // Sớ vải mờ
  for (let y = 0; y < 512; y += 5) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(x, 0, 1.5, 512);
  }

  // Viền vàng đồng mờ hai bên cạnh cờ
  ctx.strokeStyle = 'rgba(143, 107, 42, 0.72)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.lineTo(30, 442);
  ctx.moveTo(224, 0);
  ctx.lineTo(226, 442);
  ctx.stroke();
  ctx.fillStyle = 'rgba(143, 107, 42, 0.75)';
  ctx.fillRect(18, 0, 220, 14);

  // Họa tiết trăng khuyết & thanh kiếm cổ chính giữa cờ
  ctx.strokeStyle = 'rgba(178, 138, 68, 0.78)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 198, 52, 0.45, Math.PI * 2 - 0.45);
  ctx.stroke();
  ctx.fillStyle = 'rgba(59, 8, 17, 0.92)';
  ctx.beginPath();
  ctx.arc(128, 184, 42, 0, Math.PI * 2);
  ctx.fill();

  // Thanh kiếm thẳng đứng xuyên qua vầng trăng
  ctx.fillStyle = 'rgba(198, 162, 92, 0.85)';
  ctx.beginPath();
  ctx.moveTo(128, 86);
  ctx.lineTo(136, 114);
  ctx.lineTo(134, 296);
  ctx.lineTo(128, 326);
  ctx.lineTo(122, 296);
  ctx.lineTo(120, 114);
  ctx.closePath();
  ctx.fill();
  // Chắn kiếm & chuôi kiếm
  ctx.fillRect(100, 134, 56, 8);
  ctx.fillRect(123, 106, 10, 28);
  ctx.beginPath();
  ctx.arc(128, 102, 7, 0, Math.PI * 2);
  ctx.fill();

  // Kim cương nhỏ dưới lưỡi kiếm
  ctx.strokeStyle = 'rgba(143, 107, 42, 0.62)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(128, 344);
  ctx.lineTo(142, 362);
  ctx.lineTo(128, 380);
  ctx.lineTo(114, 362);
  ctx.closePath();
  ctx.stroke();

  // Bụi tối loang ở mép dưới
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = 'rgba(8, 4, 10, 0.24)';
    ctx.beginPath();
    ctx.ellipse((i * 53) % 256, 260 + (i * 41) % 240, 22, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = getMaxTexAnisotropy();
  return tex;
}

function createBlueFlameSpriteTexture(isCore = false) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 192);

  if (isCore) {
    const g = ctx.createRadialGradient(64, 124, 2, 64, 108, 48);
    g.addColorStop(0.0, 'rgba(235, 250, 255, 0.98)');
    g.addColorStop(0.28, 'rgba(179, 229, 252, 0.9)');
    g.addColorStop(0.62, 'rgba(30, 136, 229, 0.35)');
    g.addColorStop(1.0, 'rgba(30, 136, 229, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 36);
    ctx.bezierCurveTo(96, 98, 98, 152, 64, 162);
    ctx.bezierCurveTo(30, 152, 32, 98, 64, 36);
    ctx.fill();
  } else {
    const g = ctx.createRadialGradient(64, 118, 6, 64, 100, 74);
    g.addColorStop(0.0, 'rgba(179, 229, 252, 0.85)');
    g.addColorStop(0.32, 'rgba(30, 136, 229, 0.72)');
    g.addColorStop(0.68, 'rgba(18, 78, 168, 0.28)');
    g.addColorStop(1.0, 'rgba(12, 42, 110, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(64, 12);
    ctx.bezierCurveTo(106, 68, 114, 138, 64, 178);
    ctx.bezierCurveTo(14, 138, 22, 68, 64, 12);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlueTorchHaloTexture() {
  return createRadialGlowTexture(128, [
    [0.0, 'rgba(130, 204, 255, 0.42)'],
    [0.32, 'rgba(30, 136, 229, 0.2)'],
    [0.72, 'rgba(16, 62, 148, 0.06)'],
    [1.0, 'rgba(8, 28, 74, 0.0)'],
  ]);
}

function createSoftDustTexture() {
  return createRadialGlowTexture(64, [
    [0.0, 'rgba(210, 232, 255, 0.92)'],
    [0.35, 'rgba(130, 178, 255, 0.45)'],
    [0.75, 'rgba(54, 108, 220, 0.1)'],
    [1.0, 'rgba(30, 72, 168, 0.0)'],
  ]);
}

function getIgrisCastleTextures() {
  if (igrisTexCache) return igrisTexCache;
  const floorTex = createGothicFloorTexture();
  const floorRoughTex = createGothicFloorRoughnessTexture();
  const wallTex = createGothicStoneWallTexture();
  const carpetTex = createTatteredCarpetTexture();
  const bannerTex = createGothicBannerTexture();
  const flameOuterTex = createBlueFlameSpriteTexture(false);
  const flameCoreTex = createBlueFlameSpriteTexture(true);
  const flameHaloTex = createBlueTorchHaloTexture();
  const dustTex = createSoftDustTexture();
  dungeonDisposables.textures.push(
    floorTex,
    floorRoughTex,
    wallTex,
    carpetTex,
    bannerTex,
    flameOuterTex,
    flameCoreTex,
    flameHaloTex,
    dustTex,
  );
  igrisTexCache = {
    floorTex,
    floorRoughTex,
    wallTex,
    carpetTex,
    bannerTex,
    flameOuterTex,
    flameCoreTex,
    flameHaloTex,
    dustTex,
  };
  return igrisTexCache;
}

function addBlueSpriteFlame(parent, x, y, z, scaleW, scaleH, phase, haloScale = 2.0, haloOpacity = 0.28) {
  const T = getIgrisCastleTextures();
  const haloMat = new THREE.SpriteMaterial({
    map: T.flameHaloTex,
    transparent: true,
    opacity: haloOpacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const outerMat = new THREE.SpriteMaterial({
    map: T.flameOuterTex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const coreMat = new THREE.SpriteMaterial({
    map: T.flameCoreTex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  dungeonDisposables.materials.push(haloMat, outerMat, coreMat);

  const halo = new THREE.Sprite(haloMat);
  halo.position.set(x, y + scaleH * 0.22, z);
  halo.scale.set(haloScale, haloScale * 0.92, 1);

  const outer = new THREE.Sprite(outerMat);
  outer.position.set(x, y + scaleH * 0.34, z);
  outer.scale.set(scaleW, scaleH, 1);

  const core = new THREE.Sprite(coreMat);
  core.position.set(x, y + scaleH * 0.22, z);
  core.scale.set(scaleW * 0.56, scaleH * 0.62, 1);

  parent.add(halo, outer, core);
  dungeonTorchFlames.push({
    mesh: outer,
    isSprite: true,
    baseScaleX: scaleW,
    baseScaleY: scaleH,
    baseX: x,
    baseY: y + scaleH * 0.34,
    baseOpacity: 0.92,
    phase,
  });
  dungeonTorchFlames.push({
    mesh: core,
    isSprite: true,
    baseScaleX: scaleW * 0.56,
    baseScaleY: scaleH * 0.62,
    baseX: x,
    baseY: y + scaleH * 0.22,
    baseOpacity: 0.95,
    phase: phase + 1.37,
  });
  dungeonTorchFlames.push({
    mesh: halo,
    isSprite: true,
    isHalo: true,
    baseScaleX: haloScale,
    baseScaleY: haloScale * 0.92,
    baseX: x,
    baseY: y + scaleH * 0.22,
    baseOpacity: haloOpacity,
    phase: phase + 0.6,
  });
}

function addIgrisBlueTorch(x, y, z, sideSign) {
  const holderMat = regDungeonMat({ color: 0x111622, roughness: 0.52, metalness: 0.72 }, { color: 0x181f30 });
  const bracket = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(0.28, 0.22, 0.28), holderMat, false);
  bracket.position.set(x, y, z);
  const bowl = addDungeonMesh(dungeonGroup, new THREE.CylinderGeometry(0.24, 0.11, 0.34, 8), holderMat, false);
  bowl.position.set(x - sideSign * 0.2, y + 0.14, z);
  const rim = addDungeonMesh(dungeonGroup, new THREE.TorusGeometry(0.23, 0.035, 6, 12), holderMat, false);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(x - sideSign * 0.2, y + 0.31, z);

  addBlueSpriteFlame(dungeonGroup, x - sideSign * 0.2, y + 0.24, z, 0.56, 0.92, (x + z) * 0.65, 2.25, 0.24);
}

function addIgrisChandelier(zPos, heightY) {
  const ironMat = regDungeonMat({ color: 0x0e1320, roughness: 0.48, metalness: 0.8 }, { color: 0x171e30 });

  const grp = new THREE.Group();
  grp.position.set(0, heightY, zPos);

  const chain = addDungeonMesh(grp, new THREE.CylinderGeometry(0.08, 0.08, 12.0, 6), ironMat, false);
  chain.position.y = 6.0;

  const mainRing = addDungeonMesh(grp, new THREE.TorusGeometry(2.85, 0.12, 8, 28), ironMat, false);
  mainRing.rotation.x = Math.PI / 2;
  const upperRing = addDungeonMesh(grp, new THREE.TorusGeometry(1.55, 0.09, 8, 22), ironMat, false);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 1.65;

  const spokeGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.9, 6);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const spoke = addDungeonMesh(grp, spokeGeo, ironMat, false);
    spoke.position.set(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = -a;

    addBlueSpriteFlame(grp, Math.cos(a) * 2.85, 0.08, Math.sin(a) * 2.85, 0.44, 0.72, zPos + i * 0.85, 1.55, 0.2);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addBlueSpriteFlame(grp, Math.cos(a) * 1.55, 1.72, Math.sin(a) * 1.55, 0.38, 0.62, zPos + i * 1.15, 1.35, 0.18);
  }

  // Ánh sáng xanh dịu tỏa rộng trên cao
  const pt = new THREE.PointLight(0x2890f0, 7.2, 30, 1.75);
  pt.position.set(0, -1.2, 0);
  pt.visible = GRAPHICS[currentQuality].useStandardMaterial;
  grp.add(pt);

  dungeonGroup.add(grp);
}

function igrisCorridorClampBounds(x, z) {
  const hw = IGRIS.corridor.width * 0.5 - 1.1;
  return {
    x: THREE.MathUtils.clamp(x, -hw, hw),
    z: THREE.MathUtils.clamp(z, -IGRIS.corridor.length * 0.5 + 1.8, IGRIS.corridor.length * 0.5 - 1.8),
  };
}

function igrisCorridorCameraPull(px, pz, desiredX, desiredZ) {
  const hw = IGRIS.corridor.width * 0.5 - 0.65;
  const dx = desiredX - px;
  const dz = desiredZ - pz;
  let t = 1.0;
  if (desiredX < -hw && dx < -1e-4) t = Math.min(t, (-hw - px) / dx);
  if (desiredX > hw && dx > 1e-4) t = Math.min(t, (hw - px) / dx);
  const maxZ = IGRIS.corridor.length * 0.5 - 0.8;
  const minZ = -IGRIS.corridor.length * 0.5 + 0.8;
  if (desiredZ < minZ && dz < -1e-4) t = Math.min(t, (minZ - pz) / dz);
  if (desiredZ > maxZ && dz > 1e-4) t = Math.min(t, (maxZ - pz) / dz);
  return THREE.MathUtils.clamp(t, 0.25, 1.0);
}

function buildIgrisCorridor() {
  const C = IGRIS.corridor;
  const P = IGRIS.palette;
  const T = getIgrisCastleTextures();
  const floorTex = trackCloneDungeonTex(T.floorTex, 2, 12);
  const floorRough = trackCloneDungeonTex(T.floorRoughTex, 2, 12);
  const wallSideTex = trackCloneDungeonTex(T.wallTex, 8, 3);
  const wallEndTex = trackCloneDungeonTex(T.wallTex, 2, 3);
  const pillarTex = trackCloneDungeonTex(T.wallTex, 1, 3);
  const carpetTex = trackCloneDungeonTex(T.carpetTex, 1, 6);

  const stoneMat = regDungeonMat(
    { map: floorTex, roughnessMap: floorRough, roughness: 1.0, metalness: 0.2 },
    { map: floorTex, color: 0xffffff },
  );
  const pillarMat = regDungeonMat(
    { map: pillarTex, color: 0xe8f0ff, roughness: 0.8, metalness: 0.12 },
    { map: pillarTex, color: 0xe8f0ff },
  );
  const trimMat = regDungeonMat(
    { color: 0x283856, roughness: 0.68, metalness: 0.22 },
    { color: 0x324568 },
  );
  const wallMat = regDungeonMat(
    { map: wallSideTex, color: 0xdbe6f8, roughness: 0.88, metalness: 0.06 },
    { map: wallSideTex, color: 0xdbe6f8 },
  );
  const endWallMat = regDungeonMat(
    { map: wallEndTex, color: 0xdbe6f8, roughness: 0.88, metalness: 0.06 },
    { map: wallEndTex, color: 0xdbe6f8 },
  );
  const carpetMat = regDungeonMat(
    { map: carpetTex, roughness: 0.9, metalness: 0.04 },
    { map: carpetTex },
  );
  const bannerMat = regDungeonMat(
    { map: T.bannerTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.86, metalness: 0.06 },
    { map: T.bannerTex, alphaTest: 0.45, side: THREE.DoubleSide },
  );
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x0e1f40, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
  const runeDoorMat = new THREE.MeshBasicMaterial({ color: 0x5c94ff, transparent: true, opacity: 0.88, toneMapped: false });
  const vaultMat = new THREE.MeshStandardMaterial({ color: 0x1b2944, roughness: 0.92, metalness: 0.05, side: THREE.BackSide });
  const rodMat = regDungeonMat({ color: 0x5a4420, roughness: 0.45, metalness: 0.72 }, { color: 0x6b5228 });
  dungeonDisposables.materials.push(mistMat, runeDoorMat, vaultMat);

  // Sàn đá phiến gothic tối 60m x rộng 9.6m (kín 100%, KHÔNG cửa sổ!)
  const floor = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(C.width + 1.2, 0.9, C.length + 1.2), stoneMat, true);
  floor.position.set(0, -0.45, 0);

  // Thảm đỏ nhung sẫm cũ viền vàng đồng kéo thẳng tới cửa đá lớn
  const carpet = new THREE.Mesh(trackDungeonGeo(new THREE.PlaneGeometry(3.2, C.length - 4.0)), currentQuality === 'HIGH' ? carpetMat.std : carpetMat.low);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.025, -0.8);
  carpet.userData.matEntry = carpetMat;
  dungeonGroup.add(carpet);

  // Lớp sương xanh đen thấp mờ trên mặt sàn
  const mistLayer = new THREE.Mesh(trackDungeonGeo(new THREE.PlaneGeometry(C.width, C.length)), mistMat);
  mistLayer.rotation.x = -Math.PI / 2;
  mistLayer.position.set(0, 0.24, 0);
  dungeonGroup.add(mistLayer);

  // Tường đá kín hoàn toàn (KHÔNG cửa sổ) & trần vòm gothic cao 17m
  for (const sx of [-1, 1]) {
    const wall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(1.1, C.height + 1.0, C.length + 2.0), wallMat, false);
    wall.position.set(sx * (C.width * 0.5 + 0.55), C.height * 0.5, 0);
  }
  const backWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(C.width + 2.4, C.height + 1.0, 1.2), endWallMat, false);
  backWall.position.set(0, C.height * 0.5, C.length * 0.5 + 0.6);
  const farWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(C.width + 2.4, C.height + 1.0, 1.2), endWallMat, false);
  farWall.position.set(0, C.height * 0.5, -C.length * 0.5 - 0.6);

  // Vòm trần đá liền kín
  const vaultGeo = trackDungeonGeo(new THREE.CylinderGeometry(C.width * 0.56, C.width * 0.56, C.length + 2.0, 18, 1, true, 0, Math.PI));
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.position.set(0, C.height - 4.4, 0);
  dungeonGroup.add(vault);

  // 2 hàng cột gothic có bệ dày 2 tầng + gờ đá đầu cột (capitals) + gân vòm + cờ rách + đuốc lửa sprite xanh
  const colGeo = new THREE.BoxGeometry(1.15, C.height - 2.6, 1.15);
  const baseLowerGeo = new THREE.BoxGeometry(1.9, 0.72, 1.9);
  const baseUpperGeo = new THREE.BoxGeometry(1.55, 0.75, 1.55);
  const capLowerGeo = new THREE.BoxGeometry(1.5, 0.45, 1.5);
  const capUpperGeo = new THREE.BoxGeometry(1.88, 0.52, 1.88);
  const archGeo = new THREE.TorusGeometry(C.width * 0.5 - 0.25, 0.36, 6, 20, Math.PI);
  const bannerGeo = trackDungeonGeo(new THREE.PlaneGeometry(1.18, 3.6, 1, 4));
  bannerGeo.translate(0, -1.8, 0);
  const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.32, 6);
  rodGeo.rotateZ(Math.PI / 2);

  for (let z = 24; z >= -24; z -= 8) {
    for (const sx of [-1, 1]) {
      const px = sx * (C.width * 0.5 - 0.6);
      const col = addDungeonMesh(dungeonGroup, colGeo, pillarMat, true);
      col.position.set(px, (C.height - 2.6) * 0.5, z);
      const baseLow = addDungeonMesh(dungeonGroup, baseLowerGeo, trimMat, true);
      baseLow.position.set(px, 0.36, z);
      const baseUp = addDungeonMesh(dungeonGroup, baseUpperGeo, trimMat, true);
      baseUp.position.set(px, 1.09, z);
      const capLow = addDungeonMesh(dungeonGroup, capLowerGeo, trimMat, false);
      capLow.position.set(px, C.height - 5.15, z);
      const capUp = addDungeonMesh(dungeonGroup, capUpperGeo, trimMat, false);
      capUp.position.set(px, C.height - 4.65, z);
      addIgrisBlueTorch(sx * (C.width * 0.5 - 1.18), 3.1, z, sx);

      if (Math.abs(z) === 16 || z === 0) {
        const bx = px - sx * 0.66;
        const rod = addDungeonMesh(dungeonGroup, rodGeo, rodMat, false);
        rod.position.set(bx, 8.95, z);
        rod.rotation.y = Math.PI / 2;
        const banner = new THREE.Mesh(bannerGeo, currentQuality === 'HIGH' ? bannerMat.std : bannerMat.low);
        banner.position.set(bx, 8.9, z);
        banner.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
        banner.userData.matEntry = bannerMat;
        dungeonGroup.add(banner);
        dungeonBanners.push({ mesh: banner, phase: z * 0.3 + sx });
      }
    }
    const arch = addDungeonMesh(dungeonGroup, archGeo, trimMat, false);
    arch.position.set(0, C.height - 4.8, z);
    if (z === 16 || z === 0 || z === -16) {
      const pt = new THREE.PointLight(P.torchBlue, 6.0, 26, 1.75);
      pt.position.set(0, 3.8, z);
      pt.visible = GRAPHICS[currentQuality].useStandardMaterial;
      dungeonGroup.add(pt);
    }
  }

  // Cánh cửa đá khổng lồ viền cổ ngữ xanh–tím cuối hành lang dẫn vào Đại Sảnh
  const doorFrame = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(6.8, 10.6, 1.1), pillarMat, false);
  doorFrame.position.set(0, 5.3, -C.length * 0.5 + 0.7);
  const doorSlab = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(5.2, 9.2, 0.6), trimMat, false);
  doorSlab.position.set(0, 4.6, -C.length * 0.5 + 1.05);
  const runeArch = new THREE.Mesh(trackDungeonGeo(new THREE.TorusGeometry(2.65, 0.14, 6, 28, Math.PI)), runeDoorMat);
  runeArch.position.set(0, 6.0, -C.length * 0.5 + 1.4);
  const runeFloor = new THREE.Mesh(trackDungeonGeo(new THREE.RingGeometry(1.5, 2.35, 28)), runeDoorMat);
  runeFloor.rotation.x = -Math.PI / 2;
  runeFloor.position.set(0, 0.08, C.doorZ);
  dungeonGroup.add(runeArch, runeFloor);
  dungeonPortalObj = { x: 0, z: C.doorZ, radius: C.doorTriggerRadius, pad: runeFloor, arch: runeArch, active: true };

  // Hạt bụi tròn nhỏ mịn lơ lửng trong Hành Lang (giảm một nửa trên đồ họa Thấp)
  const moteCount = GRAPHICS[currentQuality].useStandardMaterial ? 56 : 28;
  const motePos = new Float32Array(moteCount * 3);
  const moteVel = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * (C.width - 2.0);
    motePos[i * 3 + 1] = 0.8 + Math.random() * 10.0;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * (C.length - 6.0);
    moteVel[i] = 0.16 + Math.random() * 0.28;
  }
  const moteGeo = trackDungeonGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: T.dustTex,
    color: 0xb8d4ff,
    size: 0.14,
    alphaTest: 0.01,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  dungeonDisposables.materials.push(moteMat);
  igrisMotes = new THREE.Points(moteGeo, moteMat);
  igrisMoteVel = moteVel;
  dungeonGroup.add(igrisMotes);
}

function igrisHallClampBounds(x, z) {
  const hw = IGRIS.hall.width * 0.5 - 1.5;
  const minZ = -IGRIS.hall.length * 0.5 + 9.2;
  const maxZ = IGRIS.hall.length * 0.5 - 2.0;
  return {
    x: THREE.MathUtils.clamp(x, -hw, hw),
    z: THREE.MathUtils.clamp(z, minZ, maxZ),
  };
}

function igrisHallCameraPull(px, pz, desiredX, desiredZ) {
  const hw = IGRIS.hall.width * 0.5 - 0.85;
  const dx = desiredX - px;
  const dz = desiredZ - pz;
  let t = 1.0;
  if (desiredX < -hw && dx < -1e-4) t = Math.min(t, (-hw - px) / dx);
  if (desiredX > hw && dx > 1e-4) t = Math.min(t, (hw - px) / dx);
  const maxZ = IGRIS.hall.length * 0.5 - 0.8;
  const minZ = -IGRIS.hall.length * 0.5 + 1.5;
  if (desiredZ < minZ && dz < -1e-4) t = Math.min(t, (minZ - pz) / dz);
  if (desiredZ > maxZ && dz > 1e-4) t = Math.min(t, (maxZ - pz) / dz);
  return THREE.MathUtils.clamp(t, 0.25, 1.0);
}

function buildIgrisThroneHall() {
  const H = IGRIS.hall;
  const P = IGRIS.palette;
  const T = getIgrisCastleTextures();
  const floorTex = trackCloneDungeonTex(T.floorTex, 4, 13);
  const floorRough = trackCloneDungeonTex(T.floorRoughTex, 4, 13);
  const wallSideTex = trackCloneDungeonTex(T.wallTex, 10, 4);
  const wallEndTex = trackCloneDungeonTex(T.wallTex, 3, 4);
  const pillarTex = trackCloneDungeonTex(T.wallTex, 1, 5);
  const carpetTex = trackCloneDungeonTex(T.carpetTex, 1, 7);

  // Sàn đá phiến xanh đậm (#1a253a–#263552) có vân gạch + roughnessMap bắt phản xạ mờ
  const stoneMat = regDungeonMat(
    { map: floorTex, roughnessMap: floorRough, roughness: 1.0, metalness: 0.22 },
    { map: floorTex, color: 0xffffff },
  );
  const pillarMat = regDungeonMat(
    { map: pillarTex, color: 0xe8f0ff, roughness: 0.8, metalness: 0.12 },
    { map: pillarTex, color: 0xe8f0ff },
  );
  const wallMat = regDungeonMat(
    { map: wallSideTex, color: 0xdbe6f8, roughness: 0.88, metalness: 0.06 },
    { map: wallSideTex, color: 0xdbe6f8 },
  );
  const endWallMat = regDungeonMat(
    { map: wallEndTex, color: 0xdbe6f8, roughness: 0.88, metalness: 0.06 },
    { map: wallEndTex, color: 0xdbe6f8 },
  );
  const throneMat = regDungeonMat(
    { color: 0x263552, roughness: 0.5, metalness: 0.42 },
    { color: 0x314468 },
  );
  const carpetMat = regDungeonMat(
    { map: carpetTex, roughness: 0.9, metalness: 0.04 },
    { map: carpetTex },
  );
  const bannerMat = regDungeonMat(
    { map: T.bannerTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.86, metalness: 0.06 },
    { map: T.bannerTex, alphaTest: 0.45, side: THREE.DoubleSide },
  );
  const rodMat = regDungeonMat({ color: 0x73592a, roughness: 0.45, metalness: 0.72 }, { color: 0x826530 });
  const mistMat = new THREE.MeshBasicMaterial({ color: 0x0d1c3b, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  const vaultMat = new THREE.MeshStandardMaterial({ color: 0x17243d, roughness: 0.92, metalness: 0.05, side: THREE.BackSide });
  dungeonDisposables.materials.push(mistMat, vaultMat);

  // Sàn đá phiến tối phản xạ nhẹ (76m x 22m)
  const floor = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(H.width + 2.0, 1.0, H.length + 2.0), stoneMat, true);
  floor.position.set(0, -0.5, 0);

  // Thảm đỏ nhung sẫm cũ viền vàng đồng chạy thẳng lên bậc Ngai Vàng
  const carpet = new THREE.Mesh(trackDungeonGeo(new THREE.PlaneGeometry(4.4, H.length - 18.0)), currentQuality === 'HIGH' ? carpetMat.std : carpetMat.low);
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.03, 5.2);
  carpet.userData.matEntry = carpetMat;
  dungeonGroup.add(carpet);

  // Sương xanh đen thấp mờ quanh chân cột
  const floorMist = new THREE.Mesh(trackDungeonGeo(new THREE.PlaneGeometry(H.width, H.length)), mistMat);
  floorMist.rotation.x = -Math.PI / 2;
  floorMist.position.set(0, 0.24, 0);
  dungeonGroup.add(floorMist);

  // Tường đá kín hoàn toàn (KHÔNG cửa sổ!) & mái vòm gothic cao 30m
  for (const sx of [-1, 1]) {
    const wall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(1.4, H.height + 2.0, H.length + 2.0), wallMat, false);
    wall.position.set(sx * (H.width * 0.5 + 0.7), H.height * 0.5, 0);
  }
  const backWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(H.width + 3.0, H.height + 2.0, 1.4), endWallMat, false);
  backWall.position.set(0, H.height * 0.5, H.length * 0.5 + 0.7);
  const farWall = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(H.width + 3.0, H.height + 2.0, 1.4), endWallMat, false);
  farWall.position.set(0, H.height * 0.5, -H.length * 0.5 - 0.7);

  const vaultGeo = trackDungeonGeo(new THREE.CylinderGeometry(H.width * 0.56, H.width * 0.56, H.length + 2.0, 20, 1, true, 0, Math.PI));
  vaultGeo.rotateZ(Math.PI / 2);
  vaultGeo.rotateY(Math.PI / 2);
  const vault = new THREE.Mesh(vaultGeo, vaultMat);
  vault.position.set(0, H.height - 9.0, 0);
  dungeonGroup.add(vault);

  // 2 hàng cột gothic khổng lồ có bệ dày 2 tầng + gờ đá đầu cột + cờ rách họa tiết + đuốc sprite xanh + tượng hiệp sĩ cổ
  const colGeo = new THREE.BoxGeometry(1.85, H.height - 4.0, 1.85);
  const baseLowerGeo = new THREE.BoxGeometry(3.05, 1.1, 3.05);
  const baseUpperGeo = new THREE.BoxGeometry(2.45, 1.15, 2.45);
  const capLowerGeo = new THREE.BoxGeometry(2.38, 0.72, 2.38);
  const capUpperGeo = new THREE.BoxGeometry(2.96, 0.85, 2.96);
  const ribGeo = new THREE.TorusGeometry(H.width * 0.48, 0.5, 6, 24, Math.PI);
  const bannerGeo = trackDungeonGeo(new THREE.PlaneGeometry(2.05, 7.2, 1, 5));
  bannerGeo.translate(0, -3.6, 0);
  const rodGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.25, 6);
  rodGeo.rotateZ(Math.PI / 2);
  const statuePedGeo = new THREE.BoxGeometry(1.6, 1.4, 1.6);
  const statueBodyGeo = new THREE.CylinderGeometry(0.45, 0.65, 3.2, 8);
  const statueHeadGeo = new THREE.SphereGeometry(0.32, 8, 8);

  for (let z = 26; z >= -24; z -= 12.5) {
    for (const sx of [-1, 1]) {
      const px = sx * (H.width * 0.5 - 2.3);
      const col = addDungeonMesh(dungeonGroup, colGeo, pillarMat, true);
      col.position.set(px, (H.height - 4.0) * 0.5, z);
      const baseLow = addDungeonMesh(dungeonGroup, baseLowerGeo, throneMat, true);
      baseLow.position.set(px, 0.55, z);
      const baseUp = addDungeonMesh(dungeonGroup, baseUpperGeo, throneMat, true);
      baseUp.position.set(px, 1.68, z);
      const capLow = addDungeonMesh(dungeonGroup, capLowerGeo, throneMat, false);
      capLow.position.set(px, H.height - 10.65, z);
      const capUp = addDungeonMesh(dungeonGroup, capUpperGeo, throneMat, false);
      capUp.position.set(px, H.height - 9.85, z);

      // Nguồn sáng trang trí 1: Đuốc lửa xanh dương sprite lập lòe gắn cột
      addIgrisBlueTorch(px - sx * 0.95, 4.6, z, sx);
      if (z === 13.5 || z === -11.5) {
        const torchPt = new THREE.PointLight(P.torchBlue, 5.2, 25, 1.75);
        torchPt.position.set(px - sx * 1.4, 5.2, z);
        torchPt.visible = GRAPHICS[currentQuality].useStandardMaterial;
        dungeonGroup.add(torchPt);
      }

      // Cờ đỏ rượu sẫm đuôi V rách có họa tiết kiếm/trăng & thanh treo đồng
      const bx = px - sx * 1.08;
      const rod = addDungeonMesh(dungeonGroup, rodGeo, rodMat, false);
      rod.position.set(bx, 14.56, z);
      rod.rotation.y = Math.PI / 2;
      const banner = new THREE.Mesh(bannerGeo, currentQuality === 'HIGH' ? bannerMat.std : bannerMat.low);
      banner.position.set(bx, 14.5, z);
      banner.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      banner.userData.matEntry = bannerMat;
      dungeonGroup.add(banner);
      dungeonBanners.push({ mesh: banner, phase: z * 0.25 + sx });

      // Tượng hiệp sĩ cổ nép trong bóng tối sát tường
      if (z > -20) {
        const ped = addDungeonMesh(dungeonGroup, statuePedGeo, throneMat, false);
        ped.position.set(sx * (H.width * 0.5 - 1.15), 0.7, z + 6.2);
        const sb = addDungeonMesh(dungeonGroup, statueBodyGeo, wallMat, false);
        sb.position.set(sx * (H.width * 0.5 - 1.15), 3.0, z + 6.2);
        const sh = addDungeonMesh(dungeonGroup, statueHeadGeo, wallMat, false);
        sh.position.set(sx * (H.width * 0.5 - 1.15), 4.95, z + 6.2);
      }
    }
    const rib = addDungeonMesh(dungeonGroup, ribGeo, throneMat, false);
    rib.position.set(0, H.height - 9.8, z);
  }

  // Nguồn sáng trang trí 2: Đèn chùm gothic sắt uốn treo cao trên trần vòm
  addIgrisChandelier(10.0, 17.5);
  addIgrisChandelier(-12.0, 18.2);

  // Bậc đá rộng dẫn lên bục Ngai Vàng + 4 chậu lửa sprite xanh lập lòe
  for (let i = 0; i < 4; i++) {
    const step = addDungeonMesh(dungeonGroup, new THREE.BoxGeometry(11.6 - i * 0.55, 0.42, 10.5 - i * 1.5), throneMat, true);
    step.position.set(0, 0.21 + i * 0.42, H.throneZ + 2.4 - i * 0.7);
  }
  const brazierBaseGeo = new THREE.CylinderGeometry(0.48, 0.34, 1.35, 8);
  const brazierRimGeo = new THREE.TorusGeometry(0.46, 0.06, 6, 14);
  for (const [bx, bz] of [[-5.6, H.daisZ - 0.6], [5.6, H.daisZ - 0.6], [-4.8, H.throneZ + 0.5], [4.8, H.throneZ + 0.5]]) {
    const br = addDungeonMesh(dungeonGroup, brazierBaseGeo, throneMat, false);
    br.position.set(bx, 1.65, bz);
    const brRim = addDungeonMesh(dungeonGroup, brazierRimGeo, rodMat, false);
    brRim.rotation.x = Math.PI / 2;
    brRim.position.set(bx, 2.33, bz);
    addBlueSpriteFlame(dungeonGroup, bx, 2.32, bz, 0.92, 1.48, bx + bz, 2.8, 0.26);
  }

  // Ánh sáng đỏ yếu tỏa quanh Igris để giáp đỏ rực nổi bật tuyệt đối giữa nền tối
  igrisAuraLight = new THREE.PointLight(0xd91426, 4.2, 15.0, 1.75);
  igrisAuraLight.position.set(0, 2.6, H.daisZ);
  igrisAuraLight.visible = GRAPHICS[currentQuality].useStandardMaterial;
  dungeonGroup.add(igrisAuraLight);

  // Ngai vàng trống đồ sộ phong cách gothic có gai nhọn vươn cao
  const throne = new THREE.Group();
  throne.position.set(0, 1.68, H.throneZ);
  const seat = addDungeonMesh(throne, new THREE.BoxGeometry(3.4, 0.95, 2.4), throneMat, true);
  seat.position.y = 0.48;
  const backrest = addDungeonMesh(throne, new THREE.BoxGeometry(3.0, 6.2, 0.72), throneMat, true);
  backrest.position.set(0, 3.6, -0.92);
  for (let i = -2; i <= 2; i++) {
    const spireH = 2.8 - Math.abs(i) * 0.55;
    const spire = addDungeonMesh(throne, new THREE.ConeGeometry(0.28, spireH, 6), throneMat, false);
    spire.position.set(i * 0.64, 6.7 + spireH * 0.45, -0.92);
  }
  for (const sx of [-1, 1]) {
    const arm = addDungeonMesh(throne, new THREE.BoxGeometry(0.48, 1.35, 2.3), throneMat, true);
    arm.position.set(sx * 1.55, 1.25, 0.05);
  }
  dungeonGroup.add(throne);

  // Hạt bụi tròn nhỏ mịn phát sáng nhẹ trôi lơ lửng (giảm một nửa trên đồ họa Thấp!)
  const moteCount = GRAPHICS[currentQuality].useStandardMaterial ? 90 : 45;
  const motePos = new Float32Array(moteCount * 3);
  const moteVel = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * (H.width - 3);
    motePos[i * 3 + 1] = 1.0 + Math.random() * 14.0;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * (H.length - 6);
    moteVel[i] = 0.18 + Math.random() * 0.34;
  }
  const moteGeo = trackDungeonGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: T.dustTex,
    color: 0xaecbff,
    size: 0.14,
    alphaTest: 0.01,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  dungeonDisposables.materials.push(moteMat);
  igrisMotes = new THREE.Points(moteGeo, moteMat);
  igrisMoteVel = moteVel;
  dungeonGroup.add(igrisMotes);
}

function enterIgrisCorridor() {
  sound.unlock();
  disposeDungeonFloor();
  inDungeon = true;
  dungeonMode = 'igris';
  igrisZone = 'corridor';
  dungeonFloor = 1;
  dungeonSubState = 'igris_corridor';
  ariseAttemptsDone = 0;
  ariseBusy = false;
  pendingOutcome = null;
  lastOutcome = null;
  lockOn = false;
  syncLockOnUI();
  lockReticleEl.hidden = true;
  igrisAlly.setVisible(false);
  clearAllInputs();
  clearFloatingNumbers();
  particles.reset();
  debris.reset();
  vfx.reset();
  combat.reset();
  bossBarTrackEl.classList.remove('is-phase2');

  applyIgrisLighting('corridor');
  player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.reset();
  player.x = 0;
  player.z = IGRIS.corridor.spawnZ;
  player.yaw = Math.PI;
  player.group.position.set(0, 0, player.z);
  player.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.6, player.z + CAMERA.distance);
  player.camLook.set(0, CAMERA.lookHeight, player.z - 10);
  player.setBoundsHandlers(igrisCorridorClampBounds, igrisCorridorCameraPull);
  buildIgrisCorridor();
  playerHpLag = player.maxHp;
  applyGraphicsQuality(currentQuality);
  syncFruitAndWeaponHUD();

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  screenEnd.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  syncSoundAmbience();
  showCallout('HÀNH LANG CẤM VỰC', false, 1.5);
  updateHud(0.016);
}

function enterIgrisThroneHall() {
  sound.unlock();
  disposeDungeonFloor();
  inDungeon = true;
  dungeonMode = 'igris';
  igrisZone = 'hall';
  dungeonFloor = 2;
  dungeonSubState = 'igris_boss';
  ariseAttemptsDone = 0;
  ariseBusy = false;
  pendingOutcome = null;
  lastOutcome = null;
  lockOn = false;
  syncLockOnUI();
  lockReticleEl.hidden = true;
  igrisAlly.setVisible(false);
  clearAllInputs();
  clearFloatingNumbers();
  particles.reset();
  debris.reset();
  vfx.reset();
  combat.reset();
  bossBarTrackEl.classList.remove('is-phase2');
  document.body.dataset.bossPhase = '1';

  applyIgrisLighting('hall');
  player.setStageContext(STAGES[stageIndex].id, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.reset();
  player.x = 0;
  player.z = IGRIS.hall.spawnZ;
  player.yaw = Math.PI;
  player.group.position.set(0, 0, player.z);
  player.camPos.set(CAMERA.shoulderOffset, CAMERA.heightOffset + 0.8, player.z + CAMERA.distance);
  player.camLook.set(0, 2.2, IGRIS.hall.throneZ);
  player.setBoundsHandlers(igrisHallClampBounds, igrisHallCameraPull);

  buildIgrisThroneHall();
  const igris = new IgrisBoss(scene, { progress, playerMaxHp: player.maxHp });
  dungeonEnemies.push(igris);
  bossHpLag = igris.maxHp;
  playerHpLag = player.maxHp;
  applyGraphicsQuality(currentQuality);
  syncFruitAndWeaponHUD();

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  screenEnd.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  syncSoundAmbience();
  showCallout('ĐẠI SẢNH NGAI VÀNG · IGRIS', true, 1.65);
  updateHud(0.016);
}

function exitIgrisCastleToStage15() {
  disposeDungeonFloor();
  inDungeon = false;
  dungeonMode = 'demon_moon';
  igrisZone = 'none';
  dungeonFloor = 0;
  dungeonSubState = 'none';
  ariseAttemptsDone = 0;
  ariseBusy = false;
  if (ariseHudWrap) ariseHudWrap.hidden = true;
  restoreIslandLightingAndSky();
  startStage(14, true, false);
}

function triggerAriseAttempt() {
  if (ariseBusy || dungeonMode !== 'igris' || dungeonSubState !== 'igris_kneeling') return;
  const igris = dungeonEnemies[0];
  if (!igris) return;
  const step = IGRIS.arise.attempts[ariseAttemptsDone];
  if (!step) return;

  ariseAttemptsDone++;
  if (ariseFeedbackText) {
    ariseFeedbackText.textContent = step.text;
    ariseFeedbackText.hidden = false;
    ariseFeedbackTimer = 3.2;
  }

  if (step.chance < 100) {
    igris.playAriseFailEffect(ariseAttemptsDone, particles, sound, (s) => combat.addShake(s));
    const nextStep = IGRIS.arise.attempts[ariseAttemptsDone];
    if (nextStep && ariseActionLabel) {
      ariseActionLabel.textContent = nextStep.label;
    }
    showCallout(`THẤT BẠI (${ariseAttemptsDone}/3)`, false, 1.35);
    triggerHaptic(26);
  } else {
    ariseBusy = true;
    if (ariseHudWrap) ariseHudWrap.hidden = true;
    igris.playAriseSuccessTransform(particles, sound, (s) => combat.addShake(s));
    showCallout('THẦN PHỤC THÀNH CÔNG!', true, 1.8);
    triggerHaptic([35, 30, 50]);
    window.setTimeout(() => {
      if (dungeonMode === 'igris' && dungeonSubState === 'igris_kneeling') {
        openIgrisOathDialogue();
      }
    }, 1550);
  }
}

function openIgrisOathDialogue() {
  npcPostVictoryMode = false;
  npcMode = 'igris_oath';
  if (npcDialogueCard) npcDialogueCard.classList.add('is-igris-theme');
  if (npcDialogueKicker) npcDialogueKicker.textContent = 'BÓNG CHỈ HUY · LỜI THỀ VĨNH CỬU';
  if (npcDialogueTitle) npcDialogueTitle.textContent = 'IGRIS · HỒNG HUYẾT CHỈ HUY';
  if (npcDialogueText) {
    npcDialogueText.innerHTML = '';
    const p = document.createElement('p');
    p.textContent = `"${IGRIS.arise.attempts[2].text}"`;
    npcDialogueText.appendChild(p);
  }
  if (npcBtnLater) npcBtnLater.hidden = true;
  if (npcBtnEnterDungeon) npcBtnEnterDungeon.hidden = true;
  if (npcBtnEnterIgris) npcBtnEnterIgris.hidden = true;
  if (npcBtnClaimUnlock) npcBtnClaimUnlock.hidden = true;
  if (npcBtnIgrisReturn) npcBtnIgrisReturn.hidden = false;
  openModal('npc');
}

function completeIgrisShadowUnlock() {
  progress.hasIgrisShadow = true;
  saveProgress(progress);
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  if (npcDialogueCard) npcDialogueCard.classList.remove('is-igris-theme');
  activeModal = null;
  pausedFromState = null;
  exitIgrisCastleToStage15();
  sound.playFruitPurchase();
  showCallout('ĐÃ TRIỆU HỒI IGRIS — BÓNG CHỈ HUY!', true, 1.9);
}

function updateDungeonPlaying(simDt, rawDt) {
  const tNow = performance.now() * 0.001;
  for (let i = 0; i < dungeonBanners.length; i++) {
    const b = dungeonBanners[i];
    b.mesh.rotation.z = Math.sin(tNow * 2.2 + b.phase) * 0.08;
  }
  if (dungeonTorchFlames.length > 0) {
    for (let i = 0; i < dungeonTorchFlames.length; i++) {
      const f = dungeonTorchFlames[i];
      if (f.isSprite) {
        const w1 = Math.sin(tNow * 8.5 + f.phase);
        const w2 = Math.sin(tNow * 15.7 + f.phase * 1.9);
        const flick = 0.9 + w1 * 0.08 + w2 * 0.05;
        if (f.isHalo) {
          const hs = 0.92 + w1 * 0.07;
          f.mesh.scale.set(f.baseScaleX * hs, f.baseScaleY * hs, 1);
          if (f.mesh.material) f.mesh.material.opacity = f.baseOpacity * (0.86 + w2 * 0.12);
        } else {
          f.mesh.scale.set(f.baseScaleX * (0.94 + w2 * 0.06), f.baseScaleY * flick, 1);
          f.mesh.position.x = f.baseX + Math.sin(tNow * 6.2 + f.phase) * 0.025;
          f.mesh.position.y = f.baseY + (flick - 1.0) * f.baseScaleY * 0.35;
          if (f.mesh.material) f.mesh.material.opacity = f.baseOpacity * (0.88 + w1 * 0.1);
        }
      } else {
        const s = 0.86 + Math.sin(tNow * 14.0 + f.phase) * 0.16;
        f.mesh.scale.set(1, s, 1);
      }
    }
  }
  if (igrisMotes && igrisMoteVel) {
    const pos = igrisMotes.geometry.attributes.position.array;
    for (let i = 0; i < igrisMoteVel.length; i++) {
      pos[i * 3 + 1] += igrisMoteVel[i] * rawDt;
      if (pos[i * 3 + 1] > 16.0) pos[i * 3 + 1] = 1.0;
    }
    igrisMotes.geometry.attributes.position.needsUpdate = true;
  }
  if (dungeonPortalObj && dungeonPortalObj.active) {
    dungeonPortalObj.arch.rotation.z += rawDt * 1.4;
    dungeonPortalObj.pad.rotation.z -= rawDt * 0.9;
  }
  if (ariseFeedbackTimer > 0) {
    ariseFeedbackTimer -= rawDt;
    if (ariseFeedbackTimer <= 0 && ariseFeedbackText && dungeonSubState !== 'igris_kneeling') {
      ariseFeedbackText.hidden = true;
    }
  }

  const targets = dungeonEnemies;
  for (let i = 0; i < targets.length; i++) {
    targets[i].updateVisualShake?.(rawDt);
  }

  player.update(
    simDt,
    rawDt,
    moveInput,
    targets,
    sound,
    () => (
      dungeonMode === 'igris'
        ? (igrisZone === 'hall' && dungeonSubState === 'igris_boss' ? combat.tryTriggerPerfectDodge(player, targets) : false)
        : (dungeonFloor >= 2 && dungeonSubState !== 'master_kneeling' && dungeonSubState !== 'floor_clear' ? combat.tryTriggerPerfectDodge(player, targets) : false)
    ),
    joystickState.sprinting ||
      keysHeld.has('ControlLeft') ||
      keysHeld.has('ControlRight') ||
      keysHeld.has('ShiftLeft') ||
      keysHeld.has('ShiftRight'),
    null,
    lockOn,
  );

  // Chế độ Lâu Đài Cấm Vực (Màn 15 — Hành Lang Cấm Vực & Đại Sảnh Ngai Vàng)
  if (dungeonMode === 'igris') {
    if (igrisZone === 'corridor') {
      if (dungeonPortalObj && Math.hypot(player.x - dungeonPortalObj.x, player.z - dungeonPortalObj.z) <= dungeonPortalObj.radius) {
        sound.playDungeonGate();
        enterIgrisThroneHall();
        return;
      }
    } else if (igrisZone === 'hall') {
      const igris = targets[0];
      if (igrisAuraLight && igris) {
        igrisAuraLight.visible = Boolean(GRAPHICS[currentQuality].useStandardMaterial);
        igrisAuraLight.position.set(igris.x, 2.55, igris.z);
        if (igris.isShadow || igris.state === 'KNEELING') {
          igrisAuraLight.intensity = Math.max(0, igrisAuraLight.intensity - rawDt * 4.5);
        } else {
          igrisAuraLight.intensity = 3.5 + Math.sin(tNow * 4.2) * 0.45;
        }
      }
      if (igris) {
        igris.update(
          simDt,
          rawDt,
          player,
          sound,
          particles,
          (s) => combat.addShake(s),
          null,
          spawnDamageNumber,
          () => {
            showCallout('PHA 2 · HUYẾT ẢNH BỘ', true, 1.45);
            bossBarTrackEl.classList.add('is-phase2');
            document.body.dataset.bossPhase = '2';
            triggerBloomPulse(0.36, 0.2);
          },
        );
        if (dungeonSubState === 'igris_boss') {
          combat.updateFruitEffects(simDt, player, targets, null);
          combat.resolveCombat(player, targets, null);
          if (igris.state === 'KNEELING') {
            dungeonSubState = 'igris_kneeling';
            ariseAttemptsDone = 0;
            ariseBusy = false;
            lockOn = false;
            syncLockOnUI();
            if (ariseHudWrap) ariseHudWrap.hidden = false;
            if (ariseActionLabel) ariseActionLabel.textContent = IGRIS.arise.attempts[0].label;
            if (ariseFeedbackText) ariseFeedbackText.hidden = true;
            sound.playStageClear();
            syncSoundAmbience();
            showCallout('IGRIS QUỲ GỐI · THẦN PHỤC!', true, 1.75);
          }
        }
      }
      if (!pendingOutcome && player.state === 'dead' && dungeonSubState !== 'igris_kneeling') {
        pendingOutcome = 'defeat';
        endBeatTimer = JUICE.endBeatDuration;
        lockOn = false;
        syncLockOnUI();
        sound.playDefeat();
      }
    }
    return;
  }

  // Cho phép Bóng Igris đồng hành trong Hầm Ngục Quỷ Nguyệt (nếu đã mở)
  if (progress.hasIgrisShadow && dungeonMode === 'demon_moon') {
    igrisAlly.setVisible(true);
    igrisAlly.update(simDt, rawDt, player, targets, lockOn ? getActivePrimaryTarget() : null, dungeonSubState === 'master_kneeling' || dungeonSubState === 'floor_clear' || dungeonFloor === 1, sound, particles, spawnDamageNumber);
  }

  if (dungeonFloor === 1) {
    if (dungeonPortalObj && Math.hypot(player.x - dungeonPortalObj.x, player.z - dungeonPortalObj.z) <= dungeonPortalObj.radius) {
      sound.playDungeonGate();
      enterDungeonFloor(2);
      return;
    }
  } else if (dungeonFloor === 2) {
    if (dungeonSubState === 'wave1' || dungeonSubState === 'wave2') {
      let aliveCount = 0;
      let allDissolved = true;
      for (let i = 0; i < targets.length; i++) {
        const e = targets[i];
        e.update(simDt, rawDt, player, sound, particles, (s) => combat.addShake(s), null, spawnDamageNumber);
        if (e.state === 'DEAD') {
          if (!e.dissolving) {
            const reward = e.rewardCoins || 1;
            progress.coins += reward;
            saveProgress(progress);
            syncCoinUI();
            spawnDamageNumber(e.x, e.chestHeight + 0.5, e.z, `+${reward} xu`, 'coin');
            sound.playCoin();
            e.startDissolve(particles, sound);
            dungeonHoundsDefeated++;
          }
          if (!e.updateDissolve(rawDt)) {
            allDissolved = false;
          }
        } else {
          aliveCount++;
          allDissolved = false;
        }
      }
      combat.updateFruitEffects(simDt, player, targets, null);
      combat.resolveCombat(player, targets, null);

      if (aliveCount === 0 && allDissolved) {
        for (let i = 0; i < targets.length; i++) targets[i].dispose();
        targets.length = 0;
        if (dungeonSubState === 'wave1') {
          dungeonSubState = 'wave2';
          const spawns = [[-6.5, -7.0], [0, -10.0], [6.5, -7.0]];
          for (const [hx, hz] of spawns) {
            dungeonEnemies.push(new DungeonHoundEnemy(scene, hx, hz, 0));
          }
          applyGraphicsQuality(currentQuality);
          bossHpLag = DUNGEON.floor2.hound.maxHp * 3;
          showCallout('ĐỢT 2 · BẦY QUỶ KHUYỂN!', true, 1.25);
        } else {
          dungeonSubState = 'boss_summoning';
          dungeonTimer = 1.45;
          const healed = player.healRatio(0.3, true);
          playerHpLag = Math.max(playerHpLag, player.hp);
          sound.playPortal(true);
          showCallout(`+${healed} HP · TAM ĐẦU KHUYỂN!`, true, 1.45);
        }
      }
    } else if (dungeonSubState === 'boss_summoning') {
      dungeonTimer -= rawDt;
      if (dungeonTimer <= 0) {
        const houndBoss = new ThreeHeadedHoundBoss(scene, 0, -6.5);
        dungeonEnemies.push(houndBoss);
        applyGraphicsQuality(currentQuality);
        bossHpLag = houndBoss.maxHp;
        dungeonSubState = 'boss';
        sound.playBossSpawnRoar(9);
        syncSoundAmbience();
      }
    } else if (dungeonSubState === 'boss') {
      const b = targets[0];
      if (b) {
        b.update(simDt, rawDt, player, sound, particles, (s) => combat.addShake(s), null, spawnDamageNumber);
        combat.updateFruitEffects(simDt, player, targets, null);
        combat.resolveCombat(player, targets, null);
        if (b.state === 'DEAD') {
          if (!b.dissolving) {
            const reward = b.rewardCoins || 15;
            progress.coins += reward;
            saveProgress(progress);
            syncCoinUI();
            spawnDamageNumber(b.x, b.chestHeight + 0.55, b.z, `+${reward} xu`, 'coin');
            sound.playCoin();
            sound.playBossDefeatRoar();
            b.startDissolve(particles, sound);
          }
          if (b.updateDissolve(rawDt)) {
            b.dispose();
            dungeonEnemies.length = 0;
            dungeonSubState = 'floor_clear';
            dungeonPortalObj = buildDungeonPortalMesh(0, -13.2, 2.0);
            sound.playDungeonGate();
            showCallout('CỔNG TẦNG 3 ĐÃ MỞ!', false, 1.5);
            syncSoundAmbience();
          }
        }
      }
    } else if (dungeonSubState === 'floor_clear' && dungeonPortalObj) {
      if (Math.hypot(player.x - dungeonPortalObj.x, player.z - dungeonPortalObj.z) <= dungeonPortalObj.radius) {
        sound.playDungeonGate();
        enterDungeonFloor(3);
        return;
      }
    }
  } else if (dungeonFloor === 3) {
    const master = targets[0];
    if (master) {
      master.update(simDt, rawDt, player, sound, particles, (s) => combat.addShake(s), null, spawnDamageNumber);
      if (dungeonSubState === 'boss') {
        combat.updateFruitEffects(simDt, player, targets, null);
        combat.resolveCombat(player, targets, null);
        if (master.state === 'KNEELING') {
          dungeonSubState = 'master_kneeling';
          dungeonPostWinPending = true;
          dungeonTimer = 1.45;
          lockOn = false;
          syncLockOnUI();
          sound.playStageClear();
          syncSoundAmbience();
          showCallout('VÕ SƯ QUỶ NGUYỆT KHUẤT PHỤC!', false, 1.55);
        }
      } else if (dungeonSubState === 'master_kneeling' && dungeonPostWinPending) {
        dungeonTimer -= rawDt;
        if (dungeonTimer <= 0) {
          dungeonPostWinPending = false;
          openNpcDialogue(true);
        }
      }
    }
  }

  if (!pendingOutcome && player.state === 'dead' && dungeonSubState !== 'master_kneeling') {
    pendingOutcome = 'defeat';
    endBeatTimer = JUICE.endBeatDuration;
    lockOn = false;
    syncLockOnUI();
    sound.playDefeat();
  }
}

let npcMode = 'demon_moon'; // 'demon_moon' | 'herald_5' | 'herald_15' | 'igris_oath'
let npcPostVictoryMode = false;

function canInteractWithNpc() {
  if (inDungeon || gameState !== 'playing') return false;
  if (stageIndex === 9 && !progress.hasDemonMoonStyle && sanctuaryNpc) {
    return Math.hypot(player.x - sanctuaryNpc.x, player.z - sanctuaryNpc.z) <= 3.9;
  }
  if ((stageIndex === 4 || stageIndex === 14) && !progress.hasIgrisShadow && heraldNpc) {
    return Math.hypot(player.x - heraldNpc.x, player.z - heraldNpc.z) <= 4.1;
  }
  return false;
}

function openNpcDialogue(isPostVictory = false) {
  if (!isPostVictory && (stageIndex === 4 || stageIndex === 14) && !progress.hasIgrisShadow && heraldNpc) {
    const is15 = stageIndex === 14;
    npcPostVictoryMode = false;
    npcMode = is15 ? 'herald_15' : 'herald_5';
    if (npcDialogueCard) npcDialogueCard.classList.add('is-igris-theme');
    if (npcDialogueKicker) npcDialogueKicker.textContent = is15 ? IGRIS.herald.stage15Kicker : IGRIS.herald.stage5Kicker;
    if (npcDialogueTitle) npcDialogueTitle.textContent = IGRIS.herald.name.toUpperCase();
    if (npcDialogueText) {
      const lines = is15
        ? (progress.metIgrisHeraldStage5 ? IGRIS.herald.stage15Dialogue : IGRIS.herald.stage15DialogueReturning)
        : IGRIS.herald.stage5Dialogue;
      npcDialogueText.innerHTML = '';
      for (const line of lines) {
        const p = document.createElement('p');
        p.textContent = line;
        npcDialogueText.appendChild(p);
      }
    }
    if (!is15) {
      progress.metIgrisHeraldStage5 = true;
      saveProgress(progress);
    }
    if (npcBtnLater) npcBtnLater.hidden = false;
    if (npcBtnLater) npcBtnLater.textContent = is15 ? 'Để sau' : 'Đóng';
    if (npcBtnEnterDungeon) npcBtnEnterDungeon.hidden = true;
    if (npcBtnEnterIgris) npcBtnEnterIgris.hidden = !is15;
    if (npcBtnClaimUnlock) npcBtnClaimUnlock.hidden = true;
    if (npcBtnIgrisReturn) npcBtnIgrisReturn.hidden = true;
    openModal('npc');
    return;
  }

  npcMode = 'demon_moon';
  npcPostVictoryMode = Boolean(isPostVictory);
  if (npcDialogueCard) npcDialogueCard.classList.remove('is-igris-theme');
  if (npcDialogueKicker) {
    npcDialogueKicker.textContent = npcPostVictoryMode
      ? 'TẦNG 3 · ĐỈNH NGUYỆT ẢNH'
      : 'BÍ CẢNH MÀN 10 · CẦU ĐÁ PHƯƠNG ĐÔNG';
  }
  if (npcDialogueTitle) npcDialogueTitle.textContent = 'TÔNG SƯ QUỶ NGUYỆT';
  if (npcDialogueText) {
    const rawDialogue = npcPostVictoryMode ? DUNGEON.npcVictoryDialogue : DUNGEON.npcGreeting;
    const lines = Array.isArray(rawDialogue) ? rawDialogue : [rawDialogue];
    npcDialogueText.innerHTML = '';
    for (const line of lines) {
      const p = document.createElement('p');
      p.textContent = line;
      npcDialogueText.appendChild(p);
    }
  }
  if (npcBtnLater) {
    npcBtnLater.hidden = npcPostVictoryMode;
    npcBtnLater.textContent = 'Để sau';
  }
  if (npcBtnEnterDungeon) npcBtnEnterDungeon.hidden = npcPostVictoryMode;
  if (npcBtnEnterIgris) npcBtnEnterIgris.hidden = true;
  if (npcBtnClaimUnlock) npcBtnClaimUnlock.hidden = !npcPostVictoryMode;
  if (npcBtnIgrisReturn) npcBtnIgrisReturn.hidden = true;
  openModal('npc');
}

function openDemonUnlockModal() {
  if (demonUnlockIconWrap) {
    mountDemonMoonIconImg(demonUnlockIconWrap, 48, '');
  }
  if (demonUnlockSkills) {
    const curStageId = STAGES[stageIndex].id;
    const c1 = computeDemonMoonComboDamage(0, curStageId);
    const c2 = computeDemonMoonComboDamage(1, curStageId);
    const c3 = computeDemonMoonComboDamage(2, curStageId);
    const zDmg = computeDemonMoonSkillDamage('z', curStageId);
    const xDmg = computeDemonMoonSkillDamage('x', curStageId);
    demonUnlockSkills.innerHTML = `
      <div class="demon-skill-item">
        <div class="demon-skill-item-head"><span class="demon-skill-badge">Ô 1</span><span>Quyền Pháp 3 Nhịp · Quỷ Nguyệt</span></div>
        <div>Sát thương ${c1} / ${c2} / ${c3} · Chém trăng khuyết đỏ-bạc &amp; dứt điểm nổ khí.</div>
      </div>
      <div class="demon-skill-item">
        <div class="demon-skill-item-head"><span class="demon-skill-badge">Z</span><span>${DEMON_MOON.z.name}</span></div>
        <div>${zDmg} ST · CD ${DEMON_MOON.z.cooldown}s — ${DEMON_MOON.z.desc}</div>
      </div>
      <div class="demon-skill-item">
        <div class="demon-skill-item-head"><span class="demon-skill-badge">X</span><span>${DEMON_MOON.x.name}</span></div>
        <div>${xDmg} ST · CD ${DEMON_MOON.x.cooldown}s — ${DEMON_MOON.x.desc}</div>
      </div>
    `;
  }
  openModal('demon_unlock');
}

function completeDemonMoonUnlock() {
  progress.hasDemonMoonStyle = true;
  saveProgress(progress);
  player.setDemonMoonStyle(true);
  player.setEquippedSlot('brawler');
  if (demonUnlockModal) demonUnlockModal.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  activeModal = null;
  pausedFromState = null;
  exitDungeonToStage10();
  syncFruitAndWeaponHUD();
  sound.playFruitPurchase();
  showCallout('ĐÃ MỞ QUỶ NGUYỆT QUYỀN!', true, 1.6);
}

function syncSoundAmbience() {
  if (appMode === 'admin_boss') {
    const active = gameState === 'playing' || (gameState === 'paused' && pausedFromState === 'playing');
    sound.setAmbienceState({
      active,
      bossActive: Boolean(active && adminBoss && adminBoss.state !== 'DEAD' && adminBoss.state !== 'ENDING'),
      ducked: gameState !== 'playing',
    });
    // Tái sử dụng final-battle.mp3 có sẵn (getBgmTrackForStage(25, true) => 'milestone')
    sound.setBgmContext(25, true, active || adminIntroRunning);
    return;
  }
  if (appMode === 'mystery_town') {
    const active = gameState === 'playing' || (gameState === 'paused' && pausedFromState === 'playing');
    sound.setAmbienceState({
      active: false,
      bossActive: false,
      ducked: gameState !== 'playing',
    });
    // Stage id 2 (không nằm trong milestoneStages) => ./assets/thin-ocarina.mp3 (nhạc sáo đêm u buồn)
    sound.setBgmContext(2, false, active);
    return;
  }
  if (appMode === 'hub') {
    sound.setAmbienceState({
      active: false,
      bossActive: false,
      ducked: gameState !== 'playing',
    });
    sound.setBgmContext(1, false, true);
    return;
  }
  const inActivePlay = gameState === 'playing' || (gameState === 'paused' && pausedFromState === 'playing');
  let bossAlive = false;
  if (inActivePlay) {
    if (inDungeon) {
      if (dungeonMode === 'igris') {
        bossAlive = igrisZone === 'hall' && dungeonSubState === 'igris_boss';
      } else {
        bossAlive = Boolean(
          (dungeonFloor === 3 && dungeonSubState === 'boss') ||
            (dungeonFloor === 2 && dungeonSubState === 'boss' && dungeonEnemies[0]?.state !== 'DEAD'),
        );
      }
    } else {
      bossAlive = Boolean(waveIndex >= 4 && boss && boss.state !== 'DEAD' && !boss.dissolving);
    }
  }
  const bgmEnabled =
    inActivePlay ||
    gameState === 'intro' ||
    gameState === 'stage_clear' ||
    (gameState === 'paused' && pausedFromState === 'stage_clear');
  sound.setAmbienceState({
    active: inActivePlay,
    bossActive: bossAlive,
    ducked: gameState !== 'playing',
  });
  const stId = STAGES[stageIndex]?.id || 1;
  sound.setBgmContext(stId, inDungeon, bgmEnabled);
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
  if (blessingSelectModal) blessingSelectModal.hidden = kind !== 'blessing_select';
  if (blessingDetailModal) blessingDetailModal.hidden = kind !== 'blessing_detail';
  skillShopModal.hidden = kind !== 'skills';
  stageSelectModal.hidden = kind !== 'stages';
  pauseModal.hidden = kind !== 'pause';
  if (devModal) devModal.hidden = kind !== 'dev';
  if (npcDialogueModal) npcDialogueModal.hidden = kind !== 'npc';
  if (demonUnlockModal) demonUnlockModal.hidden = kind !== 'demon_unlock';
  if (townDialogueModalEl) townDialogueModalEl.hidden = kind !== 'town_dialogue';
  if (townJournalModalEl) townJournalModalEl.hidden = kind !== 'town_journal';
  if (townEndingModalEl) townEndingModalEl.hidden = kind !== 'town_ending';
  if (adminFeedbackModalEl) adminFeedbackModalEl.hidden = kind !== 'admin_feedback';

  if (kind === 'blessing_select') {
    renderBlessingSelectModal();
  } else if (kind === 'blessing_detail') {
    renderBlessingDetailModal();
  } else if (kind === 'skills') {
    renderSkillShopModal();
  } else if (kind === 'stages') {
    renderStageSelectModal();
  } else if (kind === 'pause') {
    syncAudioUI();
    btnPauseGraphics.textContent = `Đồ họa: ${GRAPHICS[currentQuality].label}`;
    btnPauseRestart.hidden = (appMode !== 'game' && appMode !== 'admin_boss') || pausedFromState === 'title';
    btnPauseRestart.textContent = appMode === 'admin_boss' ? 'Thử lại' : 'Chơi lại màn';
    if (btnPauseHub) {
      btnPauseHub.hidden = appMode !== 'game' && appMode !== 'admin_boss' && appMode !== 'mystery_town';
      btnPauseHub.textContent = appMode === 'admin_boss' || appMode === 'mystery_town' ? 'Về Sảnh Chung' : 'Về Sảnh';
    }
    if (btnPauseSkills) btnPauseSkills.hidden = appMode !== 'game';
    if (btnPauseStages) btnPauseStages.hidden = appMode !== 'game';
    syncDevCodeRowVisibility();
    setDevFeedback(isDevModeActive() ? 'Đã kích hoạt chế độ kiểm thử' : '', isDevModeActive() ? 'success' : '');
  }
  syncSoundAmbience();
}

function closeActiveModal() {
  if (activeModal === 'admin_result') {
    exitAdminBossToHub();
    return;
  }
  if (gameState === 'paused') {
    if (activeModal === 'demon_unlock') {
      completeDemonMoonUnlock();
      return;
    }
    if (activeModal === 'npc' && npcMode === 'igris_oath') {
      completeIgrisShadowUnlock();
      return;
    }
    if (activeModal === 'npc' && npcPostVictoryMode) {
      openDemonUnlockModal();
      return;
    }
    const wasBlessingSelect = activeModal === 'blessing_select';
    if (blessingSelectModal) blessingSelectModal.hidden = true;
    if (blessingDetailModal) blessingDetailModal.hidden = true;
    skillShopModal.hidden = true;
    stageSelectModal.hidden = true;
    pauseModal.hidden = true;
    if (devModal) devModal.hidden = true;
    if (npcDialogueModal) npcDialogueModal.hidden = true;
    if (demonUnlockModal) demonUnlockModal.hidden = true;
    if (adminResultModalEl) adminResultModalEl.hidden = true;
    if (townDialogueModalEl) townDialogueModalEl.hidden = true;
    if (townJournalModalEl) townJournalModalEl.hidden = true;
    if (townEndingModalEl) townEndingModalEl.hidden = true;
    if (adminFeedbackModalEl) adminFeedbackModalEl.hidden = true;
    stopTownTyping();
    if (townWorld) townWorld.setTalkingNpc(null);
    activeModal = null;
    const target = pausedFromState || 'playing';
    pausedFromState = null;
    gameState = target;
    document.body.dataset.state = target;
    if (wasBlessingSelect) {
      if (blessingReturnTo === 'stage_clear') {
        if (stageClearModal) stageClearModal.hidden = false;
      } else if (blessingReturnTo === 'victory') {
        if (screenEnd) screenEnd.hidden = false;
      }
      blessingReturnTo = 'none';
    }
    syncSoundAmbience();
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
    if (inDungeon) {
      if (dungeonMode === 'igris') exitIgrisCastleToStage15();
      else exitDungeonToStage10();
      return;
    }
    if (lastOutcome === 'victory') {
      setAppMode('title');
      gameState = 'title';
      document.body.dataset.state = 'title';
      screenTitle.hidden = false;
      applyStageTheme(0);
      boss.spawnWave(0, 4, 0, -5.5, 0, { progress, playerMaxHp: player.maxHp });
      player.reset();
      syncFruitAndWeaponHUD();
      syncSoundAmbience();
    } else {
      startStage(stageIndex, true, false);
    }
  }
}

let introTimers = [];

function clearIntroTimers() {
  for (const id of introTimers) window.clearTimeout(id);
  introTimers = [];
}

function startStage(idx, fromGesture = true, resetRunTotals = false) {
  if (fromGesture) sound.unlock();
  disposeMysteryTownWorld();
  if (inDungeon) {
    disposeDungeonFloor();
    inDungeon = false;
    dungeonMode = 'demon_moon';
    igrisZone = 'none';
    dungeonFloor = 0;
    dungeonSubState = 'none';
    restoreIslandLightingAndSky();
  }
  clearAllInputs();
  clearFloatingNumbers();
  clearIntroTimers();
  isIntroRunning = false;
  if (introOverlay) {
    introOverlay.classList.remove('is-visible');
    introOverlay.hidden = true;
  }
  screenTitle.classList.remove('is-fading-out');

  stageIndex = Math.max(0, Math.min(STAGES.length - 1, idx));
  waveIndex = 0;
  wavePhase = 'fighting';
  portalTimer = 0;
  setBrowserTipOpen(false);

  if (resetRunTotals) {
    runTotalTime = 0;
    runTotalDamage = 0;
    runTotalDodges = 0;
    player.setEquippedSlot('sword');
  }

  const st = STAGES[stageIndex];
  const blessingExpired = checkBlessingExpiry(st.id);

  applyStageTheme(stageIndex);
  player.setStageContext(st.id, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.setWeaponHidden(false);
  player.reset();
  if (progress.hasIgrisShadow) {
    igrisAlly.spawnBehindPlayer(player);
    igrisAlly.setVisible(true);
  } else {
    igrisAlly.setVisible(false);
  }
  syncStage10BoundsHandler();
  syncFruitAndWeaponHUD();
  syncBlessingHud();
  boss.hidePortal();
  boss.spawnWave(stageIndex, 0, 0, -9.0, 0, { progress, playerMaxHp: player.maxHp });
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
  if (blessingSelectModal) blessingSelectModal.hidden = true;
  if (blessingDetailModal) blessingDetailModal.hidden = true;
  skillShopModal.hidden = true;
  stageSelectModal.hidden = true;
  pauseModal.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  if (demonUnlockModal) demonUnlockModal.hidden = true;

  if (blessingExpired) {
    showCallout('Chúc Phúc cũ đã hết hạn — hạ Boss để chọn Chúc Phúc mới!', false, 2.2);
  } else if (stageIndex === 9 && !progress.hasDemonMoonStyle) {
    showCallout('TÔNG SƯ QUỶ NGUYỆT ĐÃ XUẤT HIỆN BÊN RÌA ĐẢO!', false, 1.85);
  } else {
    showCallout(`MÀN ${st.id} · ${st.name.toUpperCase()}`, false, 1.2);
  }

  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }
  syncCoinUI();
  syncSoundAmbience();
  updateHud(0.016);
}

function startGame(fromGesture = true) {
  startStage(0, fromGesture, true);
}

function startGameWithIntro(fromGesture = true) {
  if (fromGesture) sound.unlock();
  if (isIntroRunning || gameState !== 'title') return;

  clearIntroTimers();
  isIntroRunning = true;
  clearAllInputs();
  setBrowserTipOpen(false);
  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }

  gameState = 'intro';
  document.body.dataset.state = 'intro';
  syncSoundAmbience();

  // Chuẩn bị sẵn đấu trường nắng trưa phía sau lớp intro
  applyStageTheme(0);
  player.setStageContext(1, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setEquippedSkin(progress.equippedSkin);
  player.setEquippedSlot('sword');
  player.reset();
  syncFruitAndWeaponHUD();
  syncBlessingHud();
  boss.hidePortal();
  boss.spawnWave(0, 0, 0, -9.0, 0, { progress, playerMaxHp: player.maxHp });
  resetPillars();

  screenTitle.classList.add('is-fading-out');
  if (introOverlay) {
    introOverlay.hidden = false;
    introOverlay.classList.remove('is-visible');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (isIntroRunning) introOverlay.classList.add('is-visible');
      });
    });
  }

  introTimers.push(
    window.setTimeout(() => {
      screenTitle.hidden = true;
      screenTitle.classList.remove('is-fading-out');
    }, 350),
  );

  introTimers.push(
    window.setTimeout(() => {
      startStage(0, false, true);
      if (introOverlay) {
        introOverlay.hidden = false;
        introOverlay.classList.remove('is-visible');
        introTimers.push(
          window.setTimeout(() => {
            introOverlay.hidden = true;
          }, 340),
        );
      }
    }, 1160),
  );
}

function showStageClearModal() {
  gameState = 'stage_clear';
  document.body.dataset.state = 'stage_clear';
  clearAllInputs();
  const st = STAGES[stageIndex];
  const isBlessingStage = BLESSING_STAGES.includes(st.id);
  clearStageSub.textContent = `MÀN ${st.id} · ${st.name.toUpperCase()}`;
  clearTitle.textContent = `HOÀN THÀNH MÀN ${st.id}`;
  clearRewardText.textContent = `+${getBossRewardCoins(stageIndex)} xu`;
  btnNextStage.textContent = `Sang Màn ${st.id + 1}`;
  if (btnClearBlessing) btnClearBlessing.hidden = !isBlessingStage;
  if (isBlessingStage) {
    blessingPickedForStage = -1;
    stageClearModal.hidden = true;
    openBlessingSelectModal(st.id, 'stage_clear');
  } else {
    stageClearModal.hidden = false;
  }
  syncSoundAmbience();
  sound.playStageClear();
}

function showEndScreen(outcome) {
  gameState = 'gameover';
  lastOutcome = outcome;
  document.body.dataset.state = 'gameover';
  clearAllInputs();

  const isWin = outcome === 'victory';
  const isDungeonDefeat = inDungeon && !isWin;
  const st = STAGES[stageIndex];
  endCard.classList.toggle('end-card--grand', isWin);
  endStatsGrid.classList.toggle('end-stats--grand', isWin);

  if (btnRetry) btnRetry.hidden = isDungeonDefeat;
  if (btnDungeonRetryFloor) btnDungeonRetryFloor.hidden = !isDungeonDefeat;
  if (btnDungeonExit) btnDungeonExit.hidden = !isDungeonDefeat;

  if (btnDungeonRetryFloor) {
    btnDungeonRetryFloor.textContent = dungeonMode === 'igris' ? 'Thử lại trận Igris' : 'Thử lại tầng này';
  }
  if (btnDungeonExit) {
    btnDungeonExit.textContent = dungeonMode === 'igris' ? 'Rời lâu đài' : 'Rời hầm ngục';
  }

  if (isWin) {
    endSub.textContent = `CHINH PHỤC ${STAGES.length}/${STAGES.length} MÀN · THÁI DƯƠNG THẦN ĐIỆN`;
    endTitle.textContent = 'PHÁ ĐẢO TÀN TÍCH HỘ THẦN';
    endTitle.classList.remove('is-defeat');
    statTimeLabel.textContent = 'Tổng thời gian';
    statTime.textContent = formatTime(runTotalTime);
    statDamage.textContent = String(runTotalDamage);
    statDodgesItem.hidden = true;
    statCoinsItem.hidden = false;
    statFruitsItem.hidden = false;
    statCoins.textContent = `${totalAccumulatedCoins()} xu`;
    statFruits.textContent = `${progress.ownedFruits.length}/${FRUITS.length}`;
    endTribute.hidden = false;
    btnRetry.textContent = 'Chơi lại';
  } else {
    endSub.textContent = isDungeonDefeat
      ? (dungeonMode === 'igris' ? 'LÂU ĐÀI CẤM VỰC · ĐẠI SẢNH NGAI VÀNG' : `HẦM NGỤC QUỶ NGUYỆT · TẦNG ${dungeonFloor}/3`)
      : `MÀN ${st.id} · ${st.name.toUpperCase()}`;
    endTitle.textContent = 'GỤC NGÃ';
    endTitle.classList.add('is-defeat');
    statTimeLabel.textContent = 'Thời gian trụ được';
    statTime.textContent = formatTime(combat.elapsedTime);
    statDamage.textContent = String(combat.totalDamageDealt);
    statDodgesItem.hidden = false;
    statDodges.textContent = String(combat.perfectDodges);
    statCoinsItem.hidden = true;
    statFruitsItem.hidden = true;
    endTribute.hidden = true;
    btnRetry.textContent = 'Chơi lại màn này';
  }

  screenEnd.hidden = false;
  syncSoundAmbience();
}

// ===== Điều phối 3 trạng thái độc lập: 'title' | 'hub' | 'game' =====
function setAppMode(mode) {
  appMode = mode;
  document.body.dataset.appMode = mode;
  if (hubZonePill) hubZonePill.hidden = mode !== 'hub';
  if (mode !== 'hub') {
    if (hubInteractBtn) hubInteractBtn.hidden = true;
    if (hubSkinToast) hubSkinToast.hidden = true;
    if (hubAdminTitleEl) hubAdminTitleEl.hidden = true;
    if (hubDecoderTitleEl) hubDecoderTitleEl.hidden = true;
    if (adminFeedbackModalEl) adminFeedbackModalEl.hidden = true;
    hubSkinToastTimer = 0;
    hubActiveInteract = null;
  }
  if (mode !== 'mystery_town') {
    player.setFirstPersonMode(false, null);
    if (townQuestBarEl) townQuestBarEl.hidden = true;
    if (townDirArrowEl) townDirArrowEl.hidden = true;
    if (townJournalBtnEl) townJournalBtnEl.hidden = true;
    if (townInteractBtnEl) townInteractBtnEl.hidden = true;
    if (townGlitchOverlayEl) {
      townGlitchOverlayEl.hidden = true;
      townGlitchOverlayEl.style.pointerEvents = 'none';
    }
    if (townBadWhisperOverlayEl) townBadWhisperOverlayEl.hidden = true;
    if (townFadeOverlayEl) townFadeOverlayEl.classList.remove('is-visible');
    townActiveInteract = null;
  }
}

function showHubSkinToast(text, duration = 3.2) {
  if (!hubSkinToast) return;
  hubSkinToast.textContent = text;
  hubSkinToast.hidden = false;
  hubSkinToastTimer = duration;
}

function disposeHubWorld() {
  if (hubWorld) {
    hubWorld.dispose();
    hubWorld = null;
  }
  hubPortalEntered = false;
  hubActiveInteract = null;
  hubCamYOffset = 0;
}

function applyHubLighting() {
  const preset = GRAPHICS[currentQuality];
  if (camera.far < 650) {
    camera.far = 650;
    camera.updateProjectionMatrix();
  }
  igrisAmbientLight.visible = false;
  igrisAmbientLight.intensity = 0;
  hubAmbientLight.visible = true;
  hubAmbientLight.color.setHex(0xffefd2);
  hubAmbientLight.intensity = preset.useStandardMaterial ? 0.18 : 0.34;
  hemiLight.color.setHex(0x9ec4ea);
  hemiLight.groundColor.setHex(0xd4a96a);
  hemiLight.intensity = preset.useStandardMaterial ? 0.74 : 0.92;

  keyLight.color.setHex(0xffdfa0);
  keyLight.intensity = preset.useStandardMaterial ? 2.12 : 1.95;
  keyLight.position.set(
    HUB_CONFIG.sunPosX * 1.38,
    HUB_CONFIG.sunPosY * 1.38,
    HUB_CONFIG.sunPosZ * 1.38,
  );
  keyLight.shadow.camera.left = -46;
  keyLight.shadow.camera.right = 46;
  keyLight.shadow.camera.top = 46;
  keyLight.shadow.camera.bottom = -46;
  keyLight.shadow.camera.near = 8;
  keyLight.shadow.camera.far = 140;
  keyLight.shadow.camera.updateProjectionMatrix();

  rimLight.color.setHex(0xffe7bd);
  rimLight.intensity = preset.useStandardMaterial ? 0.42 : 0.36;
  scene.background.setHex(0xd9cdb8);
  fog.color.setHex(0xd9cdb8);
  fog.density = 0.0046;
  scene.fog = fog;
  scene.environment = preset.useStandardMaterial ? getHighEnvMap() : null;
  renderer.toneMappingExposure = 1.06;
}

function restoreGameKeyLightFrustum() {
  hubAmbientLight.visible = false;
  hubAmbientLight.intensity = 0;
  if (camera.far !== 220) {
    camera.far = 220;
    camera.updateProjectionMatrix();
  }
  keyLight.position.set(16, 36, 12);
  keyLight.shadow.camera.left = -20.5;
  keyLight.shadow.camera.right = 20.5;
  keyLight.shadow.camera.top = 20.5;
  keyLight.shadow.camera.bottom = -20.5;
  keyLight.shadow.camera.near = 12;
  keyLight.shadow.camera.far = 68;
  keyLight.shadow.camera.updateProjectionMatrix();
}

function applyHubSkinPreview(skinId, skinName) {
  if (appMode !== 'hub' || !skinId) return;
  // CHỈ dùng thử tại Sảnh — tuyệt đối KHÔNG ghi vào ownedSkins / equippedSkin / localStorage
  hubPreviewSkinId = skinId;
  player.setEquippedSkin(skinId);
  if (hubWorld) hubWorld.setPreviewSkinHighlight(skinId);
  sound.playUiClick();
  showHubSkinToast(`Đang dùng thử: ${skinName} (chỉ áp dụng tại Sảnh — vào game sẽ về skin đã sở hữu)`, 3.4);
}

function readAdminRecord() {
  let wins = 0;
  let best = null;
  try {
    wins = Math.max(0, Math.floor(Number(window.localStorage?.getItem(ADMIN_BOSS_CONFIG.storageWinsKey)) || 0));
    const rawBest = window.localStorage?.getItem(ADMIN_BOSS_CONFIG.storageBestTimeKey);
    if (rawBest !== null && rawBest !== '') {
      const n = Number(rawBest);
      if (Number.isFinite(n) && n > 0) best = n;
    }
  } catch {
    wins = 0;
    best = null;
  }
  return { wins, best };
}

function saveAdminWinRecord(elapsedSec) {
  const prev = readAdminRecord();
  const wins = prev.wins + 1;
  const best = prev.best === null ? elapsedSec : Math.min(prev.best, elapsedSec);
  try {
    window.localStorage?.setItem(ADMIN_BOSS_CONFIG.storageWinsKey, String(wins));
    window.localStorage?.setItem(ADMIN_BOSS_CONFIG.storageBestTimeKey, best.toFixed(2));
  } catch {
    // ignore storage errors
  }
  return { wins, best };
}

function clearAdminTimers() {
  for (let i = 0; i < adminTimers.length; i++) {
    window.clearTimeout(adminTimers[i]);
  }
  adminTimers.length = 0;
}

function showAdminDialogue(text, duration = null) {
  if (!adminDialogueBoxEl || !adminDialogueTextEl) return;
  const cleanText = String(text || '').trim();
  if (!cleanText) return;
  adminDialogueTextEl.textContent = cleanText;
  adminDialogueBoxEl.hidden = false;
  const autoDuration = Math.min(5.0, Math.max(2.8, cleanText.length * 0.055));
  const resolved = typeof duration === 'number' && Number.isFinite(duration)
    ? Math.min(5.0, Math.max(duration, autoDuration))
    : autoDuration;
  adminDialogueTimer = resolved;
}

function hideAdminOverlays() {
  if (sharinganIntroEl) {
    sharinganIntroEl.hidden = true;
    sharinganIntroEl.style.display = 'none';
    sharinganIntroEl.style.pointerEvents = 'none';
  }
  if (adminDialogueBoxEl) {
    adminDialogueBoxEl.hidden = true;
    adminDialogueBoxEl.style.pointerEvents = 'none';
  }
  if (adminPcHudEl) {
    adminPcHudEl.hidden = true;
    adminPcHudEl.style.pointerEvents = 'none';
  }
  if (adminErrorOverlayEl) {
    adminErrorOverlayEl.hidden = true;
    adminErrorOverlayEl.style.pointerEvents = 'none';
  }
  if (adminResultModalEl) adminResultModalEl.hidden = true;
  if (hubAdminTitleEl) hubAdminTitleEl.hidden = true;
  adminDialogueTimer = 0;
}

function playSharinganIntroSfx() {
  if (sound.muted) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sound.ctx) sound.ctx = new AudioCtx();
    const ctx = sound.ctx;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;

    // 1. Deep ominous whoosh sweep
    const oscLow = ctx.createOscillator();
    const gainLow = ctx.createGain();
    oscLow.type = 'sawtooth';
    oscLow.frequency.setValueAtTime(160, now);
    oscLow.frequency.exponentialRampToValueAtTime(42, now + 1.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 1.5);
    gainLow.gain.setValueAtTime(0.001, now);
    gainLow.gain.linearRampToValueAtTime(0.24, now + 0.14);
    gainLow.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
    oscLow.connect(lp).connect(gainLow).connect(ctx.destination);
    oscLow.start(now);
    oscLow.stop(now + 1.9);

    // 2. Metallic spinning Sharingan ring ping
    const oscRing = ctx.createOscillator();
    const gainRing = ctx.createGain();
    oscRing.type = 'triangle';
    oscRing.frequency.setValueAtTime(880, now + 0.18);
    oscRing.frequency.exponentialRampToValueAtTime(1320, now + 0.52);
    oscRing.frequency.exponentialRampToValueAtTime(640, now + 1.75);
    gainRing.gain.setValueAtTime(0.001, now + 0.18);
    gainRing.gain.linearRampToValueAtTime(0.14, now + 0.34);
    gainRing.gain.exponentialRampToValueAtTime(0.001, now + 1.95);
    oscRing.connect(gainRing).connect(ctx.destination);
    oscRing.start(now + 0.18);
    oscRing.stop(now + 2.0);
  } catch {
    // ignore Web Audio failure
  }
}

function disposeAdminBossWorld() {
  clearAdminTimers();
  adminIntroRunning = false;
  if (adminBoss) {
    adminBoss.dispose();
    adminBoss = null;
  }
  if (adminArena) {
    adminArena.dispose();
    adminArena = null;
  }
  hideAdminOverlays();
  if (camera.far !== 220) {
    camera.far = 220;
    camera.updateProjectionMatrix();
  }
}

function applyAdminLighting() {
  const preset = GRAPHICS[currentQuality];
  igrisAmbientLight.visible = false;
  igrisAmbientLight.intensity = 0;
  hubAmbientLight.visible = true;
  hubAmbientLight.color.setHex(0xd8c8ff);
  hubAmbientLight.intensity = preset.useStandardMaterial ? 0.58 : 0.85;
  hemiLight.color.setHex(0xd8b4fe);
  hemiLight.groundColor.setHex(0x3a3248);
  hemiLight.intensity = preset.useStandardMaterial ? 0.78 : 1.05;
  keyLight.color.setHex(0xfff1f2);
  keyLight.intensity = preset.useStandardMaterial ? 1.85 : 1.65;
  keyLight.position.set(18, 42, 22);
  rimLight.color.setHex(0x38bdf8);
  rimLight.intensity = preset.useStandardMaterial ? 0.85 : 0.65;
  if (skyMesh) skyMesh.visible = false;
  if (mysticSkyMesh) mysticSkyMesh.visible = false;
  scene.background.setHex(0x28144a);
  scene.fog = null;
  if (camera.far < 650) {
    camera.far = 650;
    camera.updateProjectionMatrix();
  }
  renderer.toneMappingExposure = 1.05;
}

function openAdminHubDialogue() {
  openTownDialogue(
    'Admin Thăng',
    'SẢNH CHUNG · NHÀ PHÁT TRIỂN',
    'cảm ơn bạn đã chơi game của mình',
    () => {
      addTownChoice(
        'Góp ý có chú thích · Gửi đến Nhà Phát Triển',
        () => {
          showAdminFeedbackStep('form');
          openModal('admin_feedback');
        },
        'is-primary'
      );
      addTownChoice('Thoát', () => closeActiveModal());
    },
    null
  );
  finishTownTypingNow();
}

function triggerHubInteract() {
  if (appMode !== 'hub' || gameState !== 'playing' || !hubActiveInteract || hubTransitioning) return;
  if (hubActiveInteract.kind === 'gate') {
    enterGameFromHubGate(true);
  } else if (hubActiveInteract.kind === 'admin_gate') {
    startAdminBossIntro();
  } else if (hubActiveInteract.kind === 'town_gate') {
    enterMysteryTownMode(true);
  } else if (hubActiveInteract.kind === 'admin_npc') {
    sound.playUiClick();
    openAdminHubDialogue();
  } else if (hubActiveInteract.kind === 'skin') {
    applyHubSkinPreview(hubActiveInteract.skinId, hubActiveInteract.skinName);
  }
}

// ===== Thị Trấn Đêm Vĩnh Hằng (Cổng 1 — Khám phá bí ẩn, KHÔNG chiến đấu) =====
function stopTownTyping() {
  if (townTypingTimer) {
    window.clearInterval(townTypingTimer);
    townTypingTimer = null;
  }
  townTypingDoneCb = null;
}

function finishTownTypingNow() {
  if (!townTypingTimer) return;
  window.clearInterval(townTypingTimer);
  townTypingTimer = null;
  if (townDialogueTextEl) townDialogueTextEl.textContent = townTypingFullText;
  const cb = townTypingDoneCb;
  townTypingDoneCb = null;
  cb?.();
}

function setTownDialogueText(text, onDone = null) {
  stopTownTyping();
  townTypingFullText = String(text || '');
  townTypingDoneCb = typeof onDone === 'function' ? onDone : null;
  if (!townDialogueTextEl) {
    onDone?.();
    return;
  }
  if (townTypingFullText.length === 0) {
    townDialogueTextEl.textContent = '';
    onDone?.();
    return;
  }
  let idx = 0;
  townDialogueTextEl.textContent = '';
  townTypingTimer = window.setInterval(() => {
    idx += 2;
    if (idx >= townTypingFullText.length) {
      finishTownTypingNow();
      return;
    }
    townDialogueTextEl.textContent = townTypingFullText.slice(0, idx);
  }, 18);
}

function addTownClue(clueId) {
  if (!clueId || !TOWN_CLUE_ENTRIES[clueId]) return;
  if (!townProgress.clues.includes(clueId)) {
    townProgress.clues.push(clueId);
    saveTownProgress(townProgress);
  }
  syncTownJournalBadge();
}

function setTownStep(nextStep) {
  const clamped = Math.max(1, Math.min(7, Math.floor(Number(nextStep) || 1)));
  if (clamped > townProgress.step) {
    townProgress.step = clamped;
    saveTownProgress(townProgress);
  }
}

function unlockTownEnding(endingId) {
  const id = Math.floor(Number(endingId));
  if (id < 1 || id > 4) return;
  if (!townProgress.endings.includes(id)) {
    townProgress.endings.push(id);
    townProgress.endings.sort((a, b) => a - b);
    saveTownProgress(townProgress);
  }
  syncTownJournalBadge();
}

function syncTownJournalBadge() {
  if (townJournalCountEl) townJournalCountEl.textContent = String(townProgress.clues.length);
  if (townEndingsPillEl) townEndingsPillEl.textContent = `Kết thúc: ${townProgress.endings.length}/4`;
}

function clearTownChoices() {
  if (townDialogueChoicesEl) townDialogueChoicesEl.innerHTML = '';
  if (townDialogueHintEl) {
    townDialogueHintEl.hidden = true;
    townDialogueHintEl.textContent = '';
  }
}

function showTownHint(text) {
  if (!townDialogueHintEl) return;
  townDialogueHintEl.textContent = text;
  townDialogueHintEl.hidden = false;
}

function addTownChoice(label, onClick, variant = '') {
  if (!townDialogueChoicesEl) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `town-choice-btn${variant ? ` ${variant}` : ''}`;
  btn.textContent = label;
  bindDialogueActionButton(btn, () => {
    sound.playUiClick();
    onClick();
  });
  townDialogueChoicesEl.appendChild(btn);
}

function openTownDialogue(speaker, kicker, text, buildChoices, npcId = null) {
  if (townDialogueSpeakerEl) townDialogueSpeakerEl.textContent = speaker;
  if (townDialogueKickerEl) townDialogueKickerEl.textContent = kicker;
  clearTownChoices();
  if (townWorld) townWorld.setTalkingNpc(npcId);
  openModal('town_dialogue');
  setTownDialogueText(text, null);
  buildChoices?.();
}

function openTownJournal() {
  if (appMode !== 'mystery_town') return;
  syncTownJournalBadge();
  if (townJournalListEl) {
    townJournalListEl.innerHTML = '';
    if (townProgress.clues.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'town-clue-empty';
      empty.textContent = 'Chưa có manh mối nào. Hãy trò chuyện với Lão Chủ Quán tại Quán Trọ Đèn Lồng.';
      townJournalListEl.appendChild(empty);
    } else {
      for (const id of townProgress.clues) {
        const entry = TOWN_CLUE_ENTRIES[id];
        if (!entry) continue;
        const row = document.createElement('div');
        row.className = 'town-clue-item';
        const icon = document.createElement('div');
        icon.className = 'town-clue-icon';
        icon.textContent = entry.icon;
        const body = document.createElement('div');
        const title = document.createElement('div');
        title.className = 'town-clue-title';
        title.textContent = entry.title;
        const desc = document.createElement('div');
        desc.className = 'town-clue-body';
        desc.textContent = entry.text;
        body.append(title, desc);
        row.append(icon, body);
        townJournalListEl.appendChild(row);
      }
    }
  }
  openModal('town_journal');
}

function showTownEnding(endingId) {
  unlockTownEnding(endingId);
  const meta = {
    1: {
      sub: 'KẾT THÚC 1/4 · THỊ TRẤN ĐÊM VĨNH HẰNG',
      title: 'Quên Đi Trong Sương',
      text: 'Ngươi khép lại Sổ Khởi Nguyên và bước trở ra giữa làn sương xanh lạnh. Đêm 00:00 vẫn lặng lẽ trôi quanh Giếng Đá Cổ.\nCó lẽ mọi câu trả lời chưa dừng lại ở đây — vết nứt đỏ–trắng phía sau căn phòng vẫn đang âm ỉ chờ ngươi.',
      badge: '',
      showGate3: false,
      isBad: false,
    },
    2: {
      sub: 'KẾT THÚC 2/4 · THỊ TRẤN ĐÊM VĨNH HẰNG',
      title: 'Người Giải Mã',
      text: 'Ngươi cầm bút ký tên mình xuống trang cuối Sổ Khởi Nguyên.\nQuỷ Nguyệt rơi xuống hầm sâu vì muốn phá vỡ vòng lặp. Igris quỳ trước Ngai Trống vì trọn vẹn lời thề. Và cả hai đều nằm trong nét chữ của Admin Thăng.\nThị trấn vẫn dừng ở 00:00, nhưng bí mật của nó đã không còn bị lãng quên.',
      badge: 'Đã mở danh hiệu trang trí [Người Giải Mã] tại Sảnh Chung!',
      showGate3: false,
      isBad: false,
    },
    3: {
      sub: 'KẾT THÚC ẨN 3/4 · LỜI MỜI CỦA KẺ VIẾT CODE',
      title: 'Lời Mời Của Kẻ Viết Code',
      text: 'Tia sáng đỏ–trắng ?? bùng lên rồi tan vào màn sương.\nGiọng thì thầm của Admin Thăng vang lên rất gần:\n“À… ngươi lần ra tới tận đây rồi sao? Ra Cổng 3 gặp ta.”',
      badge: 'Đã mở danh hiệu trang trí [Người Giải Mã] tại Sảnh Chung!',
      showGate3: true,
      isBad: false,
    },
    4: {
      sub: 'KẾT THÚC ẨN 4/4 · THỊ TRẤN ĐÊM VĨNH HẰNG',
      title: 'BAD ENDING: BỊ THAY THẾ',
      text: 'Đồng hồ Tháp Chuông đã lùi ngược về 23:59 giữa đêm đen đỏ thẫm.\nKẻ không tên đã bước ra quảng trường mang theo cái bóng của ngươi.\n\nChỉ tiến độ cốt truyện Cổng 1 (Thị Trấn Đêm Vĩnh Hằng) được đặt lại từ đầu. Danh sách Kết thúc đã mở cùng toàn bộ xu, skin, vũ khí, 25 màn, Quỷ Nguyệt Quyền, Igris, Boss Admin Thăng và cài đặt vẫn được giữ nguyên.',
      badge: 'Đã ghi nhận kết thúc ẩn trong bộ sưu tập Cổng 1.',
      showGate3: false,
      isBad: true,
    },
  }[endingId];
  if (!meta) return;
  if (townEndingCardEl) townEndingCardEl.classList.toggle('is-bad-ending', Boolean(meta.isBad));
  if (townEndingSubEl) townEndingSubEl.textContent = meta.sub;
  if (townEndingTitleEl) townEndingTitleEl.textContent = meta.title;
  if (townEndingTextEl) townEndingTextEl.textContent = meta.text;
  if (townEndingBadgeNoteEl) {
    townEndingBadgeNoteEl.textContent = meta.badge;
    townEndingBadgeNoteEl.hidden = !meta.badge;
  }
  if (townEndingProgressEl) {
    townEndingProgressEl.textContent = `Đã mở: ${townProgress.endings.length}/4 kết thúc`;
  }
  if (btnTownEndContinueEl) btnTownEndContinueEl.hidden = Boolean(meta.isBad);
  if (btnTownEndRestartEl) btnTownEndRestartEl.hidden = !meta.isBad;
  if (btnTownEndGate3El) btnTownEndGate3El.hidden = meta.isBad || !meta.showGate3;
  openModal('town_ending');
}

function clearTownFadeTimers() {
  for (const id of townFadeTimers) window.clearTimeout(id);
  townFadeTimers = [];
}

function transitionTownZone(targetZone, destX, destZ, destYaw) {
  if (!townWorld || townFading || townBadEndingActive) return;
  townFading = true;
  clearAllInputs();
  clearTownFadeTimers();
  if (townInteractBtnEl) townInteractBtnEl.hidden = true;
  if (townDirArrowEl) townDirArrowEl.hidden = true;
  if (townFadeOverlayEl) townFadeOverlayEl.classList.add('is-visible');

  townFadeTimers.push(
    window.setTimeout(() => {
      if (appMode !== 'mystery_town' || !townWorld) {
        townFading = false;
        if (townFadeOverlayEl) townFadeOverlayEl.classList.remove('is-visible');
        return;
      }
      townWorld.setZone(targetZone);
      applyTownLighting();
      player.x = destX;
      player.z = destZ;
      player.yaw = destYaw;
      player.camYaw = destYaw - Math.PI;
      player.camTargetYaw = player.camYaw;
      player.group.position.set(destX, 0, destZ);
      player.group.rotation.y = destYaw;
      syncTownFirstPersonCamera();
      townWarnerInsideZone = false;
      townFadeTimers.push(
        window.setTimeout(() => {
          if (townFadeOverlayEl) townFadeOverlayEl.classList.remove('is-visible');
          townFadeTimers.push(
            window.setTimeout(() => {
              townFading = false;
            }, 260),
          );
        }, 120),
      );
    }, 340),
  );
}

function openTownWarnerDialogue(isRepeat = false) {
  if (!townWorld || alleyWarningPassed || townWorld.isWarnerAllowed() || townBadEndingActive) return;
  const text = isRepeat
    ? '“Ta đã nhắc rồi… khoảng sân tối sau Tiệm Rèn Cũ không dành cho người muốn quay về. Ngươi chắc chắn vẫn muốn lại gần chứ?”'
    : '“Khoan đã, người lạ! Đừng bước lại gần khoảng sân tối phía sau Tiệm Rèn Cũ… Chiếc đèn ở đó đã tắt từ lâu lắm rồi. Có thứ gì đó vẫn ngồi im trong bóng tối, đợi người tới thế chỗ. Ngươi có chắc mình vẫn muốn lại gần?”';
  openTownDialogue(
    'Người Dân Cảnh Báo',
    'SÂN TỐI SAU TIỆM RÈN',
    text,
    () => {
      addTownChoice('Quay lại ngay', () => {
        townWarnerInsideZone = false;
        closeActiveModal();
      }, 'is-primary');
      addTownChoice('Ta vẫn muốn vào', () => {
        alleyWarningPassed = true;
        if (townWorld) townWorld.setWarnerAllowed(true);
        townWarnerInsideZone = false;
        closeActiveModal();
      }, 'is-danger');
    },
    'warner',
  );
}

function startTownBadEndingSequence() {
  if (!townWorld || townBadEndingActive) return;
  closeActiveModal();
  clearAllInputs();
  townBadEndingActive = true;
  townBadEndingTime = 0;
  townBadBellPlayed = false;
  townBadClockFlipped = false;
  townBadCamStart.x = camera.position.x;
  townBadCamStart.y = camera.position.y;
  townBadCamStart.z = camera.position.z;
  if (townInteractBtnEl) townInteractBtnEl.hidden = true;
  if (townDirArrowEl) townDirArrowEl.hidden = true;
  if (townQuestBarEl) townQuestBarEl.hidden = true;
  if (townJournalBtnEl) townJournalBtnEl.hidden = true;
  if (townBadWhisperOverlayEl) townBadWhisperOverlayEl.hidden = true;
}

function restartMysteryTownFromScratch() {
  clearTownFadeTimers();
  townBadEndingActive = false;
  townFading = false;
  if (townEndingModalEl) townEndingModalEl.hidden = true;
  if (townBadWhisperOverlayEl) townBadWhisperOverlayEl.hidden = true;
  if (townFadeOverlayEl) townFadeOverlayEl.classList.remove('is-visible');
  activeModal = null;
  pausedFromState = null;
  enterMysteryTownMode(true);
}

function triggerTownGlitchAndEnding3() {
  addTownClue('rift_whisper');
  playTownGlitchSfx(sound);
  if (townGlitchOverlayEl) {
    townGlitchOverlayEl.hidden = false;
    townGlitchOverlayEl.style.pointerEvents = 'none';
  }
  if (townGlitchTimer) window.clearTimeout(townGlitchTimer);
  townGlitchTimer = window.setTimeout(() => {
    townGlitchTimer = null;
    if (townGlitchOverlayEl) {
      townGlitchOverlayEl.hidden = true;
      townGlitchOverlayEl.style.pointerEvents = 'none';
    }
    showTownEnding(3);
  }, 680);
}

function openBlacksmithPuzzleDialogue() {
  townPuzzleSeq = [];
  const symbols = [
    { key: 'moon', label: 'Trăng', icon: '☾' },
    { key: 'sword', label: 'Kiếm', icon: '⚔' },
    { key: 'throne', label: 'Ngai', icon: '♛' },
  ];
  openTownDialogue(
    'Thợ Rèn Câm',
    'BƯỚC 3/6 · TIỆM RÈN CŨ',
    'Thợ Rèn Câm nhận lấy Mảnh Gương Bạc, ánh mắt khẽ run. Ông chỉ tay sang bia đá bên cạnh có khắc ba ấn ký: Trăng · Kiếm · Ngai.\n“Tỉnh thức trong đêm → Chặt đứt xiềng xích → Giữ trọn lời thề cuối cùng.”\nHãy chạm 3 ấn ký theo đúng thứ tự!',
    () => {
      const row = document.createElement('div');
      row.className = 'town-seal-row';
      const syncPicked = () => {
        row.querySelectorAll('.town-seal-btn').forEach((b) => {
          const idx = townPuzzleSeq.indexOf(b.dataset.sealKey);
          b.classList.toggle('is-picked', idx !== -1);
          const sub = b.querySelector('.town-seal-order');
          if (sub) sub.textContent = idx !== -1 ? `(#${idx + 1})` : '';
        });
      };
      for (const s of symbols) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'town-seal-btn';
        b.dataset.sealKey = s.key;
        b.innerHTML = `<span class="town-seal-icon">${s.icon}</span><span>${s.label}</span><span class="town-seal-order" style="font-size:10px;opacity:0.8"></span>`;
        bindDialogueActionButton(b, () => {
          playAnvilStrikeSfx(sound);
          if (townPuzzleSeq.includes(s.key)) return;
          townPuzzleSeq.push(s.key);
          syncPicked();
          if (townPuzzleSeq.length === 3) {
            const ok = townPuzzleSeq[0] === 'moon' && townPuzzleSeq[1] === 'sword' && townPuzzleSeq[2] === 'throne';
            if (ok) {
              addTownClue('rune_puzzle_done');
              addTownClue('igris_letter');
              addTownClue('key_half_a');
              setTownStep(4);
              playTownBellSfx(sound);
              openTownDialogue(
                'Thợ Rèn Câm',
                'BƯỚC 3/6 HOÀN THÀNH',
                'Ba ấn ký phát sáng ấm áp! Ngăn bí mật dưới đe rèn bật mở.\nThợ Rèn Câm trao cho ngươi Lá Thư Của Igris (nét chữ viết: “Ta tự nguyện quỳ trước Ngai Trống...”) và Nửa Chìa Khóa Gãy.\nCuối lá thư có một nét gạch chéo màu đỏ rất lạ. Hãy mang về hỏi Lão Chủ Quán!',
                () => addTownChoice('Đóng & quay lại Quán Trọ Đèn Lồng', () => closeActiveModal(), 'is-primary'),
                'blacksmith',
              );
            } else {
              townPuzzleSeq = [];
              syncPicked();
              showTownHint('Chưa đúng thứ tự! Gợi ý từ bia đá: Trăng (tỉnh thức) → Kiếm (chặt đứt) → Ngai (giữ lời thề).');
            }
          }
        });
        row.appendChild(b);
      }
      townDialogueChoicesEl?.appendChild(row);
      addTownChoice('Để sau', () => closeActiveModal());
    },
    'blacksmith',
  );
}

function openKeeperUnsealStep2() {
  openTownDialogue(
    'Kẻ Giữ Sương',
    'BƯỚC 5/6 · CÂU HỎI 2/2',
    '“Tốt lắm. Câu hỏi thứ hai: Vì sao hiệp sĩ Igris vẫn ở lại trước Ngai Trống?”',
    () => {
      addTownChoice('Vì ông bị một lời nguyền trói chặt không thể rời đi', () => {
        showTownHint('Gợi ý: Đọc lại Lá Thư Của Igris trong Sổ Manh Mối — “Ta không bị xiềng xích…”');
      });
      addTownChoice('Vì ông tự nguyện quỳ giữ trọn lời thề cuối cùng', () => {
        addTownClue('keeper_truth');
        setTownStep(7);
        if (townWorld) townWorld.setTowerOpened(true, false);
        playTownBellSfx(sound);
        openTownDialogue(
          'Kẻ Giữ Sương',
          'PHONG ẤN ĐÃ TAN',
          'Kẻ Giữ Sương giơ cao quyền trượng. Một tiếng chuông 00:00 trầm hùng vang vọng khắp quảng trường.\nLàn sương trước cổng Tháp Chuông tan dần, để lộ Phòng Lưu Trữ Bí Mật bên trong.\n“Hãy bước vào đọc Sổ Khởi Nguyên… và đừng bỏ qua vết nứt đỏ–trắng trên bức tường hậu.”',
          () => addTownChoice('Tiến vào Tháp Chuông!', () => closeActiveModal(), 'is-primary'),
          'keeper',
        );
      }, 'is-primary');
      addTownChoice('Vì ông muốn cướp Chìa Khóa Tháp Chuông', () => {
        showTownHint('Gợi ý: Igris canh Ngai Trống không phải vì tham lam hay chìa khóa.');
      });
    },
    'keeper',
  );
}

function triggerTownInteract() {
  if (appMode !== 'mystery_town' || gameState !== 'playing' || !townActiveInteract || !townWorld || townFading || townBadEndingActive) return;
  const id = townActiveInteract.id;
  const step = townProgress.step;

  if (id === 'enter_inn') {
    transitionTownZone('inn', MYSTERY_TOWN_CONFIG.innInterior.spawnX, MYSTERY_TOWN_CONFIG.innInterior.spawnZ, Math.PI);
    return;
  }
  if (id === 'exit_inn') {
    transitionTownZone('outdoor', MYSTERY_TOWN_CONFIG.innDoorPos.x + 1.4, MYSTERY_TOWN_CONFIG.innDoorPos.z, -Math.PI / 2);
    return;
  }
  if (id === 'enter_forge') {
    transitionTownZone('forge', MYSTERY_TOWN_CONFIG.forgeInterior.spawnX, MYSTERY_TOWN_CONFIG.forgeInterior.spawnZ, Math.PI);
    return;
  }
  if (id === 'exit_forge') {
    transitionTownZone('outdoor', MYSTERY_TOWN_CONFIG.forgeDoorPos.x - 1.4, MYSTERY_TOWN_CONFIG.forgeDoorPos.z, Math.PI / 2);
    return;
  }
  if (id === 'village_gate') {
    openTownDialogue(
      'Cổng Làng',
      'RANH GIỚI THỊ TRẤN',
      'Hai cánh cửa gỗ đóng kín, then sắt lạnh ngắt dưới ánh đèn hổ phách.\nNgươi có muốn rời khỏi Thị Trấn Đêm Vĩnh Hằng để quay về Sảnh Chung không?',
      () => {
        addTownChoice('Rời thị trấn (Về Sảnh Chung)', () => exitTownToHub(), 'is-primary');
        addTownChoice('Ở lại', () => closeActiveModal());
      },
    );
    return;
  }
  if (id === 'warner') {
    townWarnerWarnedOnce = true;
    openTownWarnerDialogue(false);
    return;
  }
  if (id === 'tin_bao_long') {
    const fixedLines = [
      '“Ê ê, lữ khách! Đừng nói với ngài Admin Thăng là ta đang trốn việc nhé… Ngài ấy bắt ta kiểm kê 999 cây đèn lồng trước khi hết 00:00, mà đồng hồ có chạy đâu mà kiểm!”',
      '“Ngươi biết Igris dưới hầm không? Oai phong vậy thôi chứ hồi trước ngài Admin Thăng dọa xóa cái ngai là đứng nghiêm như tượng liền! Còn ta? Ta là Phó Tổng Kiểm Kê Bụi Phố — chức to chưa?”',
      '“Ngươi đi tuốt ra tới Vòng 2 này chi vậy? Nghe đồn ngoài này có kho báu à? À không, ta bịa đấy! Ta ra đây tránh mặt sếp thôi. Nếu ngươi có gặp ngài Admin Thăng ở Cổng 3, nhớ nói ta đang bận chiến đấu với sương mù nhé!”',
    ];
    const randomLines = [
      '“Đừng ra sau Tiệm Rèn gặp tên lạ mặt kia nhé… hắn mượn bóng chứ không có trả đâu!”',
      '“Nếu lỡ đập vỡ máy tính của ngài Admin Thăng, nhớ đừng làm đổ tách trà bên cạnh… ta mới là người phải lau đó!”',
      '“Ở đây lạnh thật, nhưng ít ra không phải làm báo cáo lỗi thời gian cho sếp!”',
    ];
    let text = '';
    if (tinBaoLongTalkCount < fixedLines.length) {
      text = fixedLines[tinBaoLongTalkCount];
    } else {
      let rIdx = Math.floor(Math.random() * randomLines.length);
      if (randomLines.length > 1 && rIdx === tinBaoLongLastRandomIdx) {
        rIdx = (rIdx + 1) % randomLines.length;
      }
      tinBaoLongLastRandomIdx = rIdx;
      text = randomLines[rIdx];
    }
    tinBaoLongTalkCount += 1;
    openTownDialogue(
      'Tin Bảo Long',
      'PHÓ TỔNG KIỂM KÊ BỤI PHỐ',
      text,
      () => addTownChoice('Giữ bí mật giúp ngươi', () => closeActiveModal(), 'is-primary'),
      'tin_bao_long',
    );
    return;
  }
  if (id === 'alley_stranger') {
    if (!alleyWarningPassed) {
      openTownDialogue(
        'Kẻ Ngồi Cuối Ngõ',
        '???',
        '“…Người đứng cạnh tiệm rèn kia đang muốn cản ngươi đấy. Chưa nghe lời hắn nói xong, ta chưa nói chuyện đâu.”',
        () => addTownChoice('Rời đi', () => closeActiveModal()),
        'stranger',
      );
      return;
    }
    const count = Number(townProgress.flags?.strangerTalkCount) || 0;
    if (count === 0) {
      townProgress.flags = { ...(townProgress.flags || {}), strangerTalkCount: 1 };
      saveTownProgress(townProgress);
      playTownWhisperSfx(sound);
      openTownDialogue(
        'Kẻ Ngồi Cuối Ngõ',
        '???',
        '“…Ngươi cũng nghe thấy đồng hồ đứng yên à? Đừng tin những kẻ biết rõ đường đi.”',
        () => addTownChoice('Im lặng lùi lại', () => closeActiveModal()),
        'stranger',
      );
    } else if (count === 1) {
      townProgress.flags = { ...(townProgress.flags || {}), strangerTalkCount: 2 };
      saveTownProgress(townProgress);
      playTownWhisperSfx(sound);
      openTownDialogue(
        'Kẻ Ngồi Cuối Ngõ',
        '???',
        '“Thị trấn này… không phải để ngươi giải cứu. Nó là chỗ cất những thứ bị Admin Thăng xóa nhầm. Ta từng giống ngươi đấy.”',
        () => addTownChoice('Ghi nhớ lời thì thầm lạnh lẽo', () => closeActiveModal()),
        'stranger',
      );
    } else {
      playTownWhisperSfx(sound);
      openTownDialogue(
        'Kẻ Ngồi Cuối Ngõ',
        '???',
        '“Ngươi mệt vì chạy đi chạy lại giữa những căn nhà chưa? Đưa ta cái bóng của ngươi, ta chỉ cho ngươi thứ nằm sau cả 00:00…”',
        () => {
          addTownChoice('Rời đi', () => closeActiveModal());
          addTownChoice('Đưa cái bóng', () => startTownBadEndingSequence(), 'is-danger');
        },
        'stranger',
      );
    }
    return;
  }

  if (id === 'innkeeper') {
    if (step === 1) {
      addTownClue('frozen_midnight');
      setTownStep(2);
      openTownDialogue(
        'Lão Chủ Quán',
        'BƯỚC 1/6 · QUÁN TRỌ ĐÈN LỒNG',
        '“Khách lạ ơi… nhìn lên Tháp Chuông mà xem. Kim sắt đã dừng chết ở đúng 00:00 suốt bao mùa sương rồi.\nTừ đêm ấy, bình minh không còn trở lại. Gần đây ta thấy có vệt sáng lạ dưới đáy Giếng Đá Cổ. Ngươi hãy ra gặp Kẻ Giữ Sương hỏi thử xem sao.”',
        () => addTownChoice('Ta sẽ ra Giếng Đá Cổ ngay', () => closeActiveModal(), 'is-primary'),
        'innkeeper',
      );
    } else if (step === 4) {
      addTownClue('red_slash_mark');
      addTownClue('key_half_b');
      setTownStep(5);
      openTownDialogue(
        'Lão Chủ Quán',
        'BƯỚC 4/6 · DẤU GẠCH ĐỎ',
        'Lão Chủ Quán thoáng biến sắc khi nhìn nét gạch đỏ cuối Lá Thư Của Igris:\n“Nét vẽ này… đúng đêm 00:00 ta từng thấy một kẻ bịt mắt trắng có vệt đỏ đi ngang quầy rượu!\nĐây là Nửa Chìa Khóa Còn Lại khắc số 00:00 ta giấu bao năm nay. Hãy mang cả hai mảnh sang Tiệm Rèn Cũ để hàn lại!”',
        () => addTownChoice('Mang hai mảnh sang Tiệm Rèn Cũ', () => closeActiveModal(), 'is-primary'),
        'innkeeper',
      );
    } else {
      openTownDialogue(
        'Lão Chủ Quán',
        'QUÁN TRỌ ĐÈN LỒNG',
        step < 4
          ? '“Đừng quên chi tiết quan trọng nhất: đồng hồ Tháp Chuông đã dừng chết ở 00:00. Kẻ Giữ Sương ở Giếng Đá Cổ sẽ kiểm tra trí nhớ của ngươi đấy.”'
          : '“Thợ Rèn Câm là người duy nhất đủ sức hàn liền hai mảnh chìa khóa ấy. Chúc ngươi bình an giữa màn sương.”',
        () => addTownChoice('Cảm ơn lão', () => closeActiveModal()),
        'innkeeper',
      );
    }
    return;
  }

  if (id === 'keeper') {
    if (step === 2) {
      openTownDialogue(
        'Kẻ Giữ Sương',
        'BƯỚC 2/6 · GIẾNG ĐÁ CỔ',
        '“Lão Chủ Quán bảo ngươi tới à? Trước khi ta trao thứ vớt được từ đáy giếng, hãy trả lời: chiếc đồng hồ trên Tháp Chuông đã dừng ở giờ nào?”',
        () => {
          addTownChoice('00:00 (nửa đêm)', () => {
            addTownClue('silver_mirror');
            setTownStep(3);
            playTownBellSfx(sound);
            openTownDialogue(
              'Kẻ Giữ Sương',
              'BƯỚC 2/6 HOÀN THÀNH',
              '“Chính xác.” Kẻ Giữ Sương trao cho ngươi Mảnh Gương Bạc.\nMặt gương lạnh lẽo phản chiếu bóng một võ sư bỏ xuống hầm sâu luyện tà quyền để tự chém đứt vòng lặp — Tông Sư Quỷ Nguyệt (Cổng 2, Màn 10).\n“Mang mảnh gương này sang Tiệm Rèn Cũ cho Thợ Rèn Câm nhé.”',
              () => addTownChoice('Tới Tiệm Rèn Cũ', () => closeActiveModal(), 'is-primary'),
              'keeper',
            );
          }, 'is-primary');
          addTownChoice('03:00 (gần sáng)', () => {
            showTownHint('Chưa đúng rồi! Gợi ý: Lão Chủ Quán nhắc khoảnh khắc giữa hai ngày — nhìn lên mặt đồng hồ Tháp Chuông.');
          });
          addTownChoice('12:00 (chính ngọ)', () => {
            showTownHint('Chưa đúng! Gợi ý: Thị trấn chìm trong đêm vĩnh hằng, tức là nửa đêm 00:00.');
          });
        },
        'keeper',
      );
    } else if (step === 6) {
      openTownDialogue(
        'Kẻ Giữ Sương',
        'BƯỚC 5/6 · CÂU HỎI 1/2',
        '“Chìa Khóa Tháp Chuông đã nóng ấm trở lại. Trước khi ta đánh chuông giải phong ấn, hãy chứng minh ngươi hiểu câu chuyện này.\nCâu 1: Vì sao Tông Sư Quỷ Nguyệt lại rời bỏ ánh sáng, rơi xuống hầm sâu?”',
        () => {
          addTownChoice('Vì ông muốn phá vỡ vòng lặp đóng băng này', () => openKeeperUnsealStep2(), 'is-primary');
          addTownChoice('Vì ông sợ ánh nắng mặt trời ban trưa', () => {
            showTownHint('Gợi ý: Hãy nhớ lại hình ảnh trong Mảnh Gương Bạc (Sổ Manh Mối): ông xuống hầm sâu để tự chém đứt vòng lặp.');
          });
          addTownChoice('Vì ông muốn mở quán trọ mới dưới đất', () => {
            showTownHint('Gợi ý: Mục đích của võ sư là chiến đấu phá vòng lặp, không phải buôn bán.');
          });
        },
        'keeper',
      );
    } else {
      openTownDialogue(
        'Kẻ Giữ Sương',
        'GIẾNG ĐÁ CỔ',
        step < 2
          ? '“Khoan đã, khách lạ. Hãy ghé Quán Trọ Đèn Lồng bên Tây gặp Lão Chủ Quán trước.”'
          : step < 6
            ? '“Gương bạc và chìa khóa vẫn còn nằm ở phía Tiệm Rèn Cũ. Khi nào hàn xong hãy mang quay lại đây.”'
            : '“Cổng Tháp Chuông đã mở. Sự thật nằm trong Sổ Khởi Nguyên và vết nứt đỏ–trắng kia.”',
        () => addTownChoice('Rời đi', () => closeActiveModal()),
        'keeper',
      );
    }
    return;
  }

  if (id === 'blacksmith') {
    if (step === 3) {
      openBlacksmithPuzzleDialogue();
    } else if (step === 5) {
      addTownClue('tower_key');
      setTownStep(6);
      townWorld.triggerForgeAnim();
      playAnvilStrikeSfx(sound);
      window.setTimeout(() => playAnvilStrikeSfx(sound), 260);
      openTownDialogue(
        'Thợ Rèn Câm',
        'BƯỚC 5/6 · HÀN CHÌA KHÓA',
        'Keng! Keng! Tia lửa cam văng rực sáng trong đêm xanh.\nThợ Rèn Câm đã hàn liền hai mảnh chìa khóa thành Chìa Khóa Tháp Chuông tỏa ánh hổ phách ấm.\nÔng gật đầu mạnh mẽ, chỉ tay về phía Giếng Đá Cổ nơi Kẻ Giữ Sương đang chờ.',
        () => addTownChoice('Mang Chìa Khóa ra Giếng Đá Cổ', () => closeActiveModal(), 'is-primary'),
        'blacksmith',
      );
    } else {
      openTownDialogue(
        'Thợ Rèn Câm',
        'TIỆM RÈN CŨ',
        step < 3
          ? 'Ông lặng lẽ gõ búa. Chưa có Mảnh Gương Bạc từ Giếng Đá Cổ, ông chưa thể bắt đầu.'
          : 'Ông đặt tay lên ngực mỉm cười nhẹ. Chiếc chìa khóa đã được giao cho ngươi.',
        () => addTownChoice('Gật đầu chào', () => closeActiveModal()),
        'blacksmith',
      );
    }
    return;
  }

  if (id === 'stele') {
    openTownDialogue(
      'Bia Đá 3 Ấn Ký',
      'GỢI Ý GIẢI ĐỐ',
      'Trên phiến đá cổ khắc ba biểu tượng phát sáng yếu ớt:\n1. ☾ Trăng — Tỉnh thức giữa đêm vĩnh hằng\n2. ⚔ Kiếm — Chặt đứt xiềng xích vòng lặp\n3. ♛ Ngai — Giữ trọn lời thề cuối cùng',
      () => addTownChoice('Ghi nhớ', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'notice_board') {
    addTownClue('lore_notice');
    openTownDialogue(
      'Bảng Tin Thị Trấn',
      'MANH MỐI PHỤ',
      'Thông báo cũ rách nát:\n“Đêm thứ 12 không có tiếng gà gáy. Ai nhìn thấy người đàn ông bịt mắt trắng có vệt đỏ đi qua quảng trường, xin lập tức đóng chặt cửa.”',
      () => addTownChoice('Đã ghi vào Sổ Manh Mối', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'bench_note') {
    addTownClue('lore_bench');
    openTownDialogue(
      'Chén Trà Nguội',
      'MANH MỐI PHỤ',
      'Một mẩu giấy kẹp dưới đĩa gốm bên ghế đá:\n“Tôi vẫn đợi đồng hồ điểm 00:01 để về nhà ăn tối. Đã bảy trăm đêm rồi trà vẫn chỉ nguội đến thế thôi.”',
      () => addTownChoice('Đã ghi vào Sổ Manh Mối', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'lantern_note') {
    addTownClue('lore_lantern');
    openTownDialogue(
      'Lời Nhắn Người Tuần Đêm',
      'MANH MỐI PHỤ',
      'Phía sau cột đèn trước Tháp Chuông có khắc nhỏ:\n“Cửa chỉ mở cho kẻ nhớ rõ nỗi đau của cả võ sư lẫn hiệp sĩ.”',
      () => addTownChoice('Đã ghi vào Sổ Manh Mối', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'tower_seal') {
    openTownDialogue(
      'Cửa Tháp Chuông',
      'PHONG ẤN SƯƠNG MÙ',
      'Một bức tường sương xanh lạnh chắn kín lối vào Phòng Lưu Trữ Bí Mật.\nNgươi cần tìm Chìa Khóa Tháp Chuông và nhờ Kẻ Giữ Sương đánh chuông 00:00 để phá vỡ phong ấn này.',
      () => addTownChoice('Quay lại tiếp tục điều tra', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'memory_shade') {
    openTownDialogue(
      'Bóng Ký Ức',
      'PHÒNG LƯU TRỮ BÍ MẬT',
      'Giọng nói trong suốt vang vọng giữa ánh nến:\n“Có những người sinh ra để chiến đấu qua 25 màn. Có người sinh ra chỉ để nhớ. Còn ngươi… ngươi lại chọn lần tới tận trang cuối cùng.”',
      () => addTownChoice('Lặng nghe', () => closeActiveModal()),
    );
    return;
  }

  if (id === 'origin_book') {
    addTownClue('origin_book');
    openTownDialogue(
      'Sổ Khởi Nguyên',
      'BƯỚC 6/6 · SỰ THẬT',
      'Dưới ánh nến ấm, những dòng chữ hiện lên rõ mồn một:\nThị Trấn Đêm Vĩnh Hằng, 25 màn lặp lại, Quỷ Nguyệt và Igris… tất cả đều là những mảnh ký ức bị đóng băng trong thế giới viết ra bởi một kẻ đứng ngoài: Admin Thăng.\n\nNgươi muốn làm gì với cuốn sổ này?',
      () => {
        addTownChoice('Khép sổ & rời đi lặng lẽ (Kết thúc 1: Quên Đi Trong Sương)', () => showTownEnding(1));
        addTownChoice('Ký tên mình vào trang cuối (Kết thúc 2: Người Giải Mã)', () => showTownEnding(2), 'is-primary');
        addTownChoice('Quay sang chạm vết nứt đỏ–trắng ?? (Kết thúc ẩn 3)', () => triggerTownGlitchAndEnding3(), 'is-danger');
      },
    );
    return;
  }

  if (id === 'rift_crack') {
    triggerTownGlitchAndEnding3();
  }
}

function disposeMysteryTownWorld() {
  stopTownTyping();
  clearTownFadeTimers();
  townFading = false;
  townBadEndingActive = false;
  townBadEndingTime = 0;
  townBadBellPlayed = false;
  townBadClockFlipped = false;
  townWarnerInsideZone = false;
  alleyWarningPassed = false;
  tinBaoLongTalkCount = 0;
  tinBaoLongLastRandomIdx = -1;
  if (townGlitchTimer) {
    window.clearTimeout(townGlitchTimer);
    townGlitchTimer = null;
  }
  if (townGlitchOverlayEl) {
    townGlitchOverlayEl.hidden = true;
    townGlitchOverlayEl.style.pointerEvents = 'none';
  }
  if (townBadWhisperOverlayEl) townBadWhisperOverlayEl.hidden = true;
  if (townFadeOverlayEl) townFadeOverlayEl.classList.remove('is-visible');
  if (townDialogueModalEl) townDialogueModalEl.hidden = true;
  if (townJournalModalEl) townJournalModalEl.hidden = true;
  if (townEndingModalEl) townEndingModalEl.hidden = true;
  player.setFirstPersonMode(false, null);
  if (townWorld) {
    townWorld.dispose();
    townWorld = null;
  }
  townActiveInteract = null;
  townPuzzleSeq = [];
  if (appMode !== 'admin_boss' && camera.far !== 220) {
    camera.far = 220;
    camera.updateProjectionMatrix();
  }
}

function syncTownFirstPersonCamera() {
  if (appMode !== 'mystery_town' || !townWorld) {
    player.setFirstPersonMode(false, null);
    return;
  }
  const zone = townWorld.getZone();
  const inIndoorRoom =
    zone === 'inn' ||
    zone === 'forge' ||
    townWorld.isInArchiveRoom(player.x, player.z);
  player.setFirstPersonMode(inIndoorRoom, inIndoorRoom ? townWorld.clampFirstPersonCamera : null);
}

function applyTownLighting() {
  const isHigh = currentQuality === 'HIGH';
  const zone = townWorld ? townWorld.getZone() : 'outdoor';
  const isIndoor = zone === 'inn' || zone === 'forge';
  igrisAmbientLight.visible = false;
  igrisAmbientLight.intensity = 0;
  hubAmbientLight.visible = true;
  if (skyMesh) skyMesh.visible = false;
  if (mysticSkyMesh) mysticSkyMesh.visible = false;
  scene.environment = null;
  if (isIndoor) {
    const isForge = zone === 'forge';
    hubAmbientLight.color.setHex(isForge ? 0xffb380 : 0xffd2a1);
    hubAmbientLight.intensity = isHigh ? 0.62 : 0.92;
    hemiLight.color.setHex(isForge ? 0xff9a52 : 0xffdca8);
    hemiLight.groundColor.setHex(0x2d1e15);
    hemiLight.intensity = isHigh ? 0.68 : 1.05;
    keyLight.color.setHex(isForge ? 0xffa65e : 0xffd9a0);
    keyLight.intensity = isHigh ? 1.1 : 1.25;
    keyLight.position.set(isForge ? 68 : -68, 12, 4);
    rimLight.color.setHex(isForge ? 0xff6229 : 0xffb454);
    rimLight.intensity = isHigh ? 0.52 : 0.38;
    scene.background.setHex(0x160f0c);
    scene.fog = null;
    renderer.toneMappingExposure = 1.06;
  } else {
    hubAmbientLight.color.setHex(0x88b4e6);
    hubAmbientLight.intensity = isHigh ? 0.34 : 0.62;
    hemiLight.color.setHex(0x8ec5ff);
    hemiLight.groundColor.setHex(0x1f2838);
    hemiLight.intensity = isHigh ? 0.56 : 0.92;
    keyLight.color.setHex(0xcbe2ff);
    keyLight.intensity = isHigh ? 1.05 : 1.15;
    keyLight.position.set(16, 36, -18);
    rimLight.color.setHex(0xffb36b);
    rimLight.intensity = isHigh ? 0.42 : 0.32;
    scene.background.setHex(0x0a1322);
    fog.color.setHex(0x0b1524);
    fog.density = isHigh ? 0.022 : 0.015;
    scene.fog = fog;
    renderer.toneMappingExposure = 1.0;
  }
  if (camera.far < 650) {
    camera.far = 650;
    camera.updateProjectionMatrix();
  }
}

function rebuildTownWorldForQuality() {
  if (!townWorld) return;
  const savedX = player.x;
  const savedZ = player.z;
  const savedYaw = player.yaw;
  const savedZone = townWorld.getZone();
  const savedWarnerAllowed = alleyWarningPassed || townWorld.isWarnerAllowed();
  townWorld.dispose();
  townWorld = buildMysteryTownWorld({ scene, renderer, isHigh: currentQuality === 'HIGH' });
  townWorld.setTowerOpened(townProgress.step >= 7, true);
  townWorld.setZone(savedZone);
  townWorld.setWarnerAllowed(savedWarnerAllowed);
  townWorld.setAnvilSparkCallback(() => playAnvilStrikeSfx(sound));
  applyTownLighting();
  player.setBoundsHandlers(townWorld.clampBounds, null);
  player.x = savedX;
  player.z = savedZ;
  player.yaw = savedYaw;
  player.group.position.set(savedX, 0, savedZ);
}

function enterMysteryTownMode(fromGesture = true) {
  if (fromGesture) sound.unlock();
  if (hubTransitioning) return;
  clearIntroTimers();
  disposeHubWorld();
  disposeAdminBossWorld();
  disposeMysteryTownWorld();
  if (inDungeon) {
    disposeDungeonFloor();
    inDungeon = false;
    dungeonMode = 'demon_moon';
    igrisZone = 'none';
    dungeonFloor = 0;
    dungeonSubState = 'none';
  }
  disposeStageSpecialSky();
  setIslandWorldVisible(false);
  if (distantRuinsMesh) distantRuinsMesh.visible = false;
  if (oceanGlintMesh) oceanGlintMesh.visible = false;
  if (sanctuaryNpc && sanctuaryNpc.group) sanctuaryNpc.group.visible = false;
  if (heraldNpc && heraldNpc.group) heraldNpc.group.visible = false;
  if (boss && boss.group) boss.group.visible = false;
  igrisAlly.setVisible(false);
  particles.reset();
  debris.reset();
  vfx.reset();
  clearFloatingNumbers();
  clearAllInputs();
  lockOn = false;
  syncLockOnUI();

  hubPreviewSkinId = null;
  townProgress = readTownProgress();
  townElapsed = 0;
  townWarnerWarnedOnce = false;
  townWarnerInsideZone = false;
  alleyWarningPassed = false;
  tinBaoLongTalkCount = 0;
  tinBaoLongLastRandomIdx = -1;
  townBadEndingActive = false;
  townFading = false;
  townWorld = buildMysteryTownWorld({ scene, renderer, isHigh: currentQuality === 'HIGH' });
  townWorld.setTowerOpened(townProgress.step >= 7, true);
  townWorld.setAnvilSparkCallback(() => playAnvilStrikeSfx(sound));

  setAppMode('mystery_town');
  applyTownLighting();

  player.setBoundsHandlers(townWorld.clampBounds, null);
  player.setStageContext(1, progress.activeBlessing, false);
  player.setEquippedSkin(progress.equippedSkin);
  player.setEquippedSword(progress.equippedSword);
  player.setEquippedSlot('sword');
  player.setWeaponHidden(true);
  player.reset();
  player.x = MYSTERY_TOWN_CONFIG.spawnX;
  player.z = MYSTERY_TOWN_CONFIG.spawnZ;
  player.yaw = Math.PI;
  player.camYaw = 0;
  player.camTargetYaw = 0;
  player.camPitch = 0.08;
  player.camTargetPitch = 0.08;
  player.group.position.set(player.x, 0, player.z);
  player.group.rotation.y = player.yaw;

  if (townQuestBarEl) townQuestBarEl.hidden = false;
  if (townJournalBtnEl) townJournalBtnEl.hidden = false;
  syncTownJournalBadge();

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  activeModal = null;
  pausedFromState = null;
  if (pauseModal) pauseModal.hidden = true;
  if (screenTitle) screenTitle.hidden = true;
  if (screenEnd) screenEnd.hidden = true;
  syncSoundAmbience();
  playTownBellSfx(sound);
}

function exitTownToHub() {
  disposeMysteryTownWorld();
  enterHubMode(true);
}

function exitTownToAdminGate() {
  disposeMysteryTownWorld();
  startAdminBossIntro();
}

function startAdminBossIntro() {
  if (hubTransitioning || adminIntroRunning) return;
  hubTransitioning = true;
  adminIntroRunning = true;
  clearAdminTimers();
  clearAllInputs();
  sound.unlock();
  playSharinganIntroSfx();
  if (sharinganIntroEl) {
    sharinganIntroEl.style.display = 'flex';
    sharinganIntroEl.style.pointerEvents = 'all';
    sharinganIntroEl.hidden = false;
    // Trigger fresh animation replay
    const eyeWrap = sharinganIntroEl.querySelector('.sharingan-eye-wrap');
    if (eyeWrap) {
      eyeWrap.style.animation = 'none';
      void eyeWrap.offsetWidth;
      eyeWrap.style.animation = '';
    }
  }
  adminTimers.push(
    window.setTimeout(() => {
      enterAdminBossMode();
      if (sharinganIntroEl) {
        sharinganIntroEl.hidden = true;
        sharinganIntroEl.style.display = 'none';
        sharinganIntroEl.style.pointerEvents = 'none';
      }
      adminIntroRunning = false;
      hubTransitioning = false;
    }, 2350),
  );
}

function enterAdminBossMode() {
  hubPreviewSkinId = null;
  disposeHubWorld();
  disposeAdminBossWorld();
  if (inDungeon) {
    disposeDungeonFloor();
    inDungeon = false;
    dungeonMode = 'demon_moon';
    igrisZone = 'none';
    dungeonFloor = 0;
    dungeonSubState = 'none';
  }
  disposeStageSpecialSky();
  setIslandWorldVisible(false);
  if (distantRuinsMesh) distantRuinsMesh.visible = false;
  if (oceanGlintMesh) oceanGlintMesh.visible = false;
  if (sanctuaryNpc && sanctuaryNpc.group) sanctuaryNpc.group.visible = false;
  if (heraldNpc && heraldNpc.group) heraldNpc.group.visible = false;
  if (boss && boss.group) boss.group.visible = false;
  particles.reset();
  debris.reset();
  vfx.reset();
  clearFloatingNumbers();
  lockOn = false;
  syncLockOnUI();

  adminArena = buildAdminArena({ scene, renderer });
  adminBoss = new AdminThangBoss(scene, {
    onDialogue: (text, dur) => showAdminDialogue(text, dur),
    onPhase2: () => {
      showCallout('ADMIN OVERRIDE', true, 1.4);
      bossBarTrackEl?.classList.add('is-phase2');
      triggerBloomPulse(0.38, 0.2);
    },
    onPcSummon: (timerVal) => {
      if (adminPcHudEl) adminPcHudEl.hidden = false;
      if (adminPcTimerEl) adminPcTimerEl.textContent = `${timerVal.toFixed(1)}s`;
      if (adminPcFillEl) adminPcFillEl.style.transform = 'scaleX(1)';
      showCallout('PHÁ MÁY TÍNH (1 HP)!', true, 1.8);
    },
    onPcTimerUpdate: (cur, max) => {
      if (adminPcTimerEl) adminPcTimerEl.textContent = `${cur.toFixed(1)}s`;
      if (adminPcFillEl) adminPcFillEl.style.transform = `scaleX(${Math.max(0, cur / max).toFixed(3)})`;
    },
    onPcBroken: () => {
      if (adminPcHudEl) adminPcHudEl.hidden = true;
      showCallout('HỦY CODE THÀNH CÔNG!', false, 1.5);
      combat.addShake(0.65);
      particles.spawnSparks(adminBoss?.pcEntity.x || 3.2, 1.8, adminBoss?.pcEntity.z || -11.4, 24, 0x38ef7d);
    },
    onCodeDeleteDefeat: () => {
      if (adminPcHudEl) adminPcHudEl.hidden = true;
      if (isDevModeActive()) {
        showCallout('DEV CHẶN XÓA PLAYER!', false, 1.5);
        return;
      }
      if (adminErrorOverlayEl) adminErrorOverlayEl.hidden = false;
      sound.playDefeat();
      adminTimers.push(
        window.setTimeout(() => {
          if (adminErrorOverlayEl) adminErrorOverlayEl.hidden = true;
          handleAdminDefeat();
        }, 1250),
      );
    },
    onEndingStart: () => {
      if (adminPcHudEl) adminPcHudEl.hidden = true;
      lockOn = false;
      syncLockOnUI();
    },
    onEndingComplete: () => {
      const rec = saveAdminWinRecord(adminElapsed);
      if (adminStatTimeEl) adminStatTimeEl.textContent = formatTime(adminElapsed);
      if (adminStatBestEl) adminStatBestEl.textContent = formatTime(rec.best);
      if (adminStatWinsEl) adminStatWinsEl.textContent = String(rec.wins);
      if (adminResultModalEl) adminResultModalEl.hidden = false;
      activeModal = 'admin_result';
      gameState = 'paused';
      document.body.dataset.state = 'paused';
      clearAllInputs();
      sound.playVictory();
      syncSoundAmbience();
    },
    onSound: (kind) => {
      if (kind === 'pc_summon') sound.playPortal(false);
      else if (kind === 'pc_break') sound.playPillarShatter();
      else if (kind === 'portal') sound.playPortal(true);
    },
  });

  setAppMode('admin_boss');
  applyAdminLighting();
  adminElapsed = 0;
  adminDefeatHandled = false;

  player.setBoundsHandlers(adminArena.clampBounds, adminArena.cameraPull);
  player.setStageContext(Math.max(15, STAGES[stageIndex]?.id || 15), progress.activeBlessing, true);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.setEquippedSlot(progress.hasDemonMoonStyle ? 'brawler' : 'sword');
  player.setWeaponHidden(false);
  player.reset();
  player.x = 0;
  player.z = 11.5;
  player.yaw = Math.PI;
  player.camYaw = 0;
  player.camTargetYaw = 0;
  player.camPitch = 0.08;
  player.camTargetPitch = 0.08;
  player.group.position.set(player.x, 0, player.z);
  player.group.rotation.y = player.yaw;

  igrisAlly.setVisible(Boolean(progress.hasIgrisShadow));
  if (progress.hasIgrisShadow) igrisAlly.spawnBehindPlayer(player);

  if (bossHudEl) {
    bossHudEl.classList.remove('is-minion', 'is-summoning', 'is-corridor', 'is-dungeon');
  }
  if (bossBarTrackEl) bossBarTrackEl.classList.remove('is-phase2');
  if (stageProgressPillEl) stageProgressPillEl.textContent = 'THỬ THÁCH ?? · ĐẢO ĐÁ HUYỀN BÍ';
  if (bossNameEl) bossNameEl.textContent = ADMIN_BOSS_CONFIG.name;
  if (bossHpNumEl) bossHpNumEl.textContent = `${adminBoss.hp} / ${adminBoss.maxHp}`;

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  activeModal = null;
  pausedFromState = null;
  if (pauseModal) pauseModal.hidden = true;
  if (adminResultModalEl) adminResultModalEl.hidden = true;
  syncFruitAndWeaponHUD();
  syncSoundAmbience();
}

function handleAdminDefeat() {
  if (adminDefeatHandled || appMode !== 'admin_boss') return;
  adminDefeatHandled = true;
  const rec = readAdminRecord();
  if (adminStatTimeEl) adminStatTimeEl.textContent = formatTime(adminElapsed);
  if (adminStatBestEl) adminStatBestEl.textContent = rec.best !== null ? formatTime(rec.best) : '--:--';
  if (adminStatWinsEl) adminStatWinsEl.textContent = String(rec.wins);
  const titleEl = document.getElementById('admin-result-title');
  const noteEl = document.getElementById('admin-result-note');
  if (titleEl) titleEl.textContent = 'Thất bại trước Admin Thăng';
  if (noteEl) noteEl.textContent = 'Hãy né các vạch đỏ và đánh vỡ Máy Tính Của Admin (1 HP) trong 7 giây!';
  if (adminResultModalEl) adminResultModalEl.hidden = false;
  activeModal = 'admin_result';
  gameState = 'paused';
  document.body.dataset.state = 'paused';
  clearAllInputs();
  syncSoundAmbience();
}

function retryAdminBoss() {
  const titleEl = document.getElementById('admin-result-title');
  const noteEl = document.getElementById('admin-result-note');
  if (titleEl) titleEl.textContent = 'Hoàn thành thử thách Boss Admin';
  if (noteEl) noteEl.innerHTML = 'Đã mở danh hiệu trang trí <strong>[Kẻ Hạ Admin]</strong> tại Sảnh Chung (chế độ thử thách không thưởng xu hay chỉ số).';
  if (adminResultModalEl) adminResultModalEl.hidden = true;
  activeModal = null;
  pausedFromState = null;
  startAdminBossIntro();
}

function exitAdminBossToHub() {
  disposeAdminBossWorld();
  enterHubMode(true);
}

function enterHubMode(fromGesture = true) {
  if (fromGesture) sound.unlock();
  if (hubTransitioning) return;
  clearIntroTimers();
  disposeAdminBossWorld();
  disposeMysteryTownWorld();
  isIntroRunning = false;
  clearAllInputs();
  clearFloatingNumbers();
  setBrowserTipOpen(false);
  if (document.activeElement && document.activeElement.blur) {
    document.activeElement.blur();
  }

  // Dọn sạch cảnh game / hầm ngục trước khi dựng Sảnh Chung (chỉ 1 cảnh hoạt động)
  if (inDungeon) {
    disposeDungeonFloor();
    inDungeon = false;
    dungeonMode = 'demon_moon';
    igrisZone = 'none';
    dungeonFloor = 0;
    dungeonSubState = 'none';
  }
  disposeStageSpecialSky();
  setIslandWorldVisible(false);
  if (distantRuinsMesh) distantRuinsMesh.visible = false;
  if (oceanGlintMesh) oceanGlintMesh.visible = false;
  if (sanctuaryNpc && sanctuaryNpc.group) sanctuaryNpc.group.visible = false;
  if (heraldNpc && heraldNpc.group) heraldNpc.group.visible = false;
  if (boss && boss.group) boss.group.visible = false;
  particles.reset();
  debris.reset();
  vfx.reset();
  lockOn = false;
  syncLockOnUI();
  if (lockReticleEl) lockReticleEl.hidden = true;
  if (npcInteractBtn) npcInteractBtn.hidden = true;
  if (ariseHudWrap) ariseHudWrap.hidden = true;

  // Luôn reset skin dùng thử và nạp đúng skin thật từ progress
  hubPreviewSkinId = null;
  hubElapsed = 0;
  hubCamYOffset = 0;
  hubPortalEntered = false;
  hubActiveInteract = null;

  disposeHubWorld();
  hubWorld = createHubWorld({ scene, renderer, camera, PlayerClass: Player });
  hubWorld.build(currentQuality);

  setAppMode('hub');
  applyHubLighting();

  player.setBoundsHandlers(hubWorld.clampBounds, hubWorld.cameraPull);
  player.setStageContext(1, progress.activeBlessing, false);
  player.setEquippedFruit(progress.equippedFruit);
  player.setEquippedSword(progress.equippedSword);
  player.setDemonMoonStyle(progress.hasDemonMoonStyle);
  player.setEquippedSkin(progress.equippedSkin);
  player.setEquippedSlot('sword');
  player.setWeaponHidden(true);
  player.reset();
  player.x = HUB_CONFIG.spawnX;
  player.z = HUB_CONFIG.spawnZ;
  player.yaw = Math.PI;
  player.camYaw = 0;
  player.camTargetYaw = 0;
  player.camPitch = 0.08;
  player.camTargetPitch = 0.08;
  player.group.position.set(player.x, hubWorld.getGroundHeight(player.x, player.z), player.z);
  player.group.rotation.y = player.yaw;

  if (progress.hasIgrisShadow) {
    igrisAlly.spawnBehindPlayer(player);
    igrisAlly.setVisible(true);
  } else {
    igrisAlly.setVisible(false);
  }

  gameState = 'playing';
  document.body.dataset.state = 'playing';
  activeModal = null;
  pausedFromState = null;
  pendingOutcome = null;
  endBeatTimer = 0;
  if (screenTitle) {
    screenTitle.hidden = true;
    screenTitle.classList.remove('is-fading-out');
  }
  if (introOverlay) {
    introOverlay.classList.remove('is-visible');
    introOverlay.hidden = true;
  }
  if (screenEnd) screenEnd.hidden = true;
  if (stageClearModal) stageClearModal.hidden = true;
  if (blessingSelectModal) blessingSelectModal.hidden = true;
  if (blessingDetailModal) blessingDetailModal.hidden = true;
  if (skillShopModal) skillShopModal.hidden = true;
  if (stageSelectModal) stageSelectModal.hidden = true;
  if (pauseModal) pauseModal.hidden = true;
  if (devModal) devModal.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  if (demonUnlockModal) demonUnlockModal.hidden = true;
  if (adminResultModalEl) adminResultModalEl.hidden = true;
  if (townDialogueModalEl) townDialogueModalEl.hidden = true;
  if (townJournalModalEl) townJournalModalEl.hidden = true;
  if (townEndingModalEl) townEndingModalEl.hidden = true;
  if (adminFeedbackModalEl) adminFeedbackModalEl.hidden = true;

  syncCoinUI();
  syncDevUI();
  syncSoundAmbience();
  sound.playUiClick();
  showHubSkinToast('Chào mừng đến Sảnh Chung · Bước vào cổng đá phía Bắc để chơi 25 Màn', 3.4);
}

function enterGameFromHubGate(fromGesture = true) {
  if (fromGesture) sound.unlock();
  if (hubTransitioning) return;
  hubTransitioning = true;
  clearIntroTimers();
  clearAllInputs();
  sound.playPortal(true);

  if (introOverlay) {
    introOverlay.hidden = false;
    introOverlay.classList.remove('is-visible');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        introOverlay.classList.add('is-visible');
      });
    });
  }

  introTimers.push(
    window.setTimeout(() => {
      // Hủy sạch Hub World & xóa skin dùng thử trước khi vào game
      hubPreviewSkinId = null;
      disposeHubWorld();
      restoreGameKeyLightFrustum();
      setAppMode('game');
      restoreIslandLightingAndSky();
      if (distantRuinsMesh) distantRuinsMesh.visible = Boolean(GRAPHICS[currentQuality].useStandardMaterial);
      if (oceanGlintMesh) oceanGlintMesh.visible = Boolean(GRAPHICS[currentQuality].oceanSpecular);
      startStage(0, false, true);
      hubTransitioning = false;
      if (introOverlay) {
        introOverlay.hidden = false;
        introOverlay.classList.remove('is-visible');
        introTimers.push(
          window.setTimeout(() => {
            introOverlay.hidden = true;
          }, 340),
        );
      }
    }, 900),
  );
}

function returnToHubFromGame() {
  activeModal = null;
  pausedFromState = null;
  if (pauseModal) pauseModal.hidden = true;
  if (skillShopModal) skillShopModal.hidden = true;
  if (stageSelectModal) stageSelectModal.hidden = true;
  if (blessingSelectModal) blessingSelectModal.hidden = true;
  if (blessingDetailModal) blessingDetailModal.hidden = true;
  if (devModal) devModal.hidden = true;
  if (npcDialogueModal) npcDialogueModal.hidden = true;
  if (demonUnlockModal) demonUnlockModal.hidden = true;
  if (adminResultModalEl) adminResultModalEl.hidden = true;
  if (townDialogueModalEl) townDialogueModalEl.hidden = true;
  if (townJournalModalEl) townJournalModalEl.hidden = true;
  if (townEndingModalEl) townEndingModalEl.hidden = true;
  if (adminFeedbackModalEl) adminFeedbackModalEl.hidden = true;
  enterHubMode(true);
}

btnStart.addEventListener('click', () => enterHubMode(true));
btnRetry.addEventListener('click', () => {
  const replayFromStart = lastOutcome === 'victory';
  startStage(replayFromStart ? 0 : stageIndex, true, replayFromStart);
});

syncCoinUI();
syncBlessingHud();
syncFruitAndWeaponHUD();
syncDevUI();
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

// ===== Hiệu ứng thanh máu động: trễ trắng kem (0.25s dừng + 0.45s ease-out), chớp sáng, rung ±3px & số -X nổi =====
const playerBarAnim = {
  key: 'player',
  lastHp: 100,
  lastMaxHp: 100,
  lagHp: 100,
  lagStartHp: 100,
  holdTimer: 0,
  easeElapsed: 0,
  easing: false,
  initialized: false,
};
const bossBarAnim = {
  key: '',
  lastHp: 100,
  lastMaxHp: 100,
  lagHp: 100,
  lagStartHp: 100,
  holdTimer: 0,
  easeElapsed: 0,
  easing: false,
  initialized: false,
};

function spawnBarDamagePopup(layerEl, pctPos, amount, isBoss) {
  if (!layerEl || amount < 1) return;
  // Giới hạn tối đa 5 popup đồng thời để tránh tạo quá nhiều DOM node
  while (layerEl.childElementCount >= 5) {
    layerEl.firstElementChild?.remove();
  }
  const el = document.createElement('span');
  el.className = isBoss ? 'vital-dmg-pop is-boss' : 'vital-dmg-pop';
  el.textContent = `-${Math.round(amount)}`;
  el.style.left = `${Math.max(6, Math.min(94, pctPos)).toFixed(1)}%`;
  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    el.remove();
  };
  el.addEventListener('animationend', cleanup, { once: true });
  window.setTimeout(cleanup, 760);
  layerEl.appendChild(el);
}

function triggerBarHitFx(trackEl, flashEl) {
  if (flashEl) {
    flashEl.classList.remove('is-flashing');
    void flashEl.offsetWidth;
    flashEl.classList.add('is-flashing');
  }
  if (trackEl) {
    trackEl.classList.remove('is-hit-shake');
    void trackEl.offsetWidth;
    trackEl.classList.add('is-hit-shake');
  }
}

function updateAnimatedHpBar(state, rawHp, rawMaxHp, rawDt, opts) {
  const maxHp = Math.max(1, Number(rawMaxHp) || 1);
  const hp = Math.max(0, Math.min(maxHp, Number(rawHp) || 0));
  const { key, trackEl, fillEl, lagEl, flashEl, dmgLayerEl, isBoss, suppressPopup } = opts;

  if (!state.initialized || state.key !== key || maxHp !== state.lastMaxHp) {
    state.initialized = true;
    state.key = key;
    state.lastHp = hp;
    state.lastMaxHp = maxHp;
    state.lagHp = hp;
    state.lagStartHp = hp;
    state.holdTimer = 0;
    state.easeElapsed = 0;
    state.easing = false;
    if (dmgLayerEl) dmgLayerEl.textContent = '';
  } else if (hp < state.lastHp - 0.5) {
    const lost = state.lastHp - hp;
    const prevRatio = state.lastHp / maxHp;
    const curRatio = hp / maxHp;
    if (state.lagHp < state.lastHp) {
      state.lagHp = state.lastHp;
    }
    state.lagStartHp = state.lagHp;
    state.holdTimer = 0.25;
    state.easeElapsed = 0;
    state.easing = false;
    if (!suppressPopup && lost >= 1) {
      triggerBarHitFx(trackEl, flashEl);
      const midPct = ((prevRatio + curRatio) * 0.5) * 100;
      spawnBarDamagePopup(dmgLayerEl, midPct, lost, isBoss);
    }
  } else if (hp > state.lastHp + 0.5) {
    // Hồi máu / reset: kéo thanh trễ lên ngay cùng thanh chính
    state.lagHp = Math.max(state.lagHp, hp);
    state.lagStartHp = state.lagHp;
    state.holdTimer = 0;
    state.easing = false;
  }

  state.lastHp = hp;

  if (state.lagHp > hp) {
    if (state.holdTimer > 0) {
      state.holdTimer = Math.max(0, state.holdTimer - rawDt);
      if (state.holdTimer === 0) {
        state.lagStartHp = state.lagHp;
        state.easeElapsed = 0;
        state.easing = true;
      }
    } else if (state.easing) {
      state.easeElapsed += rawDt;
      const t = Math.min(1, state.easeElapsed / 0.45);
      // ease-out cubic: mượt nhẹ như Blox Fruits
      const eased = 1 - Math.pow(1 - t, 3);
      state.lagHp = state.lagStartHp + (hp - state.lagStartHp) * eased;
      if (t >= 1) {
        state.lagHp = hp;
        state.easing = false;
      }
    }
  } else {
    state.lagHp = hp;
    state.holdTimer = 0;
    state.easing = false;
  }

  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  const lagRatio = Math.max(ratio, Math.min(1, state.lagHp / maxHp));
  if (fillEl) fillEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
  if (lagEl) lagEl.style.transform = `scaleX(${lagRatio.toFixed(4)})`;
}

function updateHud(rawDt) {
  if (appMode !== 'game') return;
  const st = STAGES[stageIndex];
  let barHp = boss.hp;
  let barMaxHp = boss.maxHp;
  let isBossWave = waveIndex >= 4;
  let isSummoning = wavePhase === 'summoning';

  const isDungeonCorridor = inDungeon && ((dungeonMode === 'igris' && igrisZone === 'corridor') || (dungeonMode === 'demon_moon' && dungeonFloor === 1));
  bossHudEl.classList.toggle('is-dungeon', inDungeon);
  bossHudEl.classList.toggle('is-corridor', isDungeonCorridor);
  if (inDungeon) {
    if (dungeonMode === 'igris') {
      if (igrisZone === 'corridor') {
        isBossWave = true;
        isSummoning = false;
        stageProgressPillEl.textContent = 'HÀNH LANG CẤM VỰC · Tiến tới cửa cổ ngữ';
        bossNameEl.textContent = '';
        barHp = 1;
        barMaxHp = 1;
        bossHpNumEl.textContent = '';
      } else {
        const ig = dungeonEnemies[0];
        isBossWave = true;
        isSummoning = false;
        barHp = ig ? ig.hp : 0;
        barMaxHp = ig ? ig.maxHp : 1;
        stageProgressPillEl.textContent = 'LÂU ĐÀI CẤM VỰC · ĐẠI SẢNH NGAI VÀNG';
        bossNameEl.textContent = IGRIS.boss.name;
        bossHpNumEl.textContent = ig?.state === 'KNEELING' ? 'Quỳ phục' : `${Math.ceil(barHp)} / ${barMaxHp}`;
      }
    } else if (dungeonFloor === 1) {
      isBossWave = true;
      isSummoning = false;
      stageProgressPillEl.textContent = 'HẦM NGỤC QUỶ NGUYỆT · TẦNG 1/3 · Tìm Cổng Tầng 2';
      bossNameEl.textContent = '';
      barHp = 1;
      barMaxHp = 1;
      bossHpNumEl.textContent = '';
    } else if (dungeonFloor === 2) {
      if (dungeonSubState === 'wave1' || dungeonSubState === 'wave2') {
        isBossWave = false;
        isSummoning = false;
        let hpSum = 0;
        let maxSum = 0;
        let aliveCnt = 0;
        for (let i = 0; i < dungeonEnemies.length; i++) {
          const e = dungeonEnemies[i];
          if (!e) continue;
          maxSum += e.maxHp;
          hpSum += Math.max(0, e.hp);
          if (e.state !== 'DEAD') aliveCnt++;
        }
        barHp = hpSum;
        barMaxHp = Math.max(1, maxSum);
        stageProgressPillEl.textContent = `HẦM NGỤC · TẦNG 2/3 · ĐÃ HẠ ${dungeonHoundsDefeated}/5`;
        bossNameEl.textContent = `QUỶ KHUYỂN (Còn ${aliveCnt})`;
        bossHpNumEl.textContent = `${Math.ceil(barHp)} / ${barMaxHp}`;
      } else if (dungeonSubState === 'boss_summoning') {
        isBossWave = true;
        isSummoning = true;
        stageProgressPillEl.textContent = 'HẦM NGỤC · TẦNG 2/3 · BOSS';
        bossNameEl.textContent = 'Đang triệu hồi...';
        bossHpNumEl.textContent = '—';
      } else if (dungeonSubState === 'floor_clear') {
        isBossWave = true;
        isSummoning = false;
        stageProgressPillEl.textContent = 'HẦM NGỤC · TẦNG 2/3 · HOÀN TẤT';
        bossNameEl.textContent = 'CỔNG TẦNG 3 ĐÃ MỞ';
        barHp = 1;
        barMaxHp = 1;
        bossHpNumEl.textContent = 'Bước vào cổng';
      } else {
        const b = dungeonEnemies[0];
        isBossWave = true;
        isSummoning = false;
        barHp = b ? b.hp : 0;
        barMaxHp = b ? b.maxHp : 1;
        stageProgressPillEl.textContent = 'HẦM NGỤC · TẦNG 2/3 · BOSS';
        bossNameEl.textContent = DUNGEON.floor2.boss.name;
        bossHpNumEl.textContent = `${Math.ceil(barHp)} / ${barMaxHp}`;
      }
    } else {
      const m = dungeonEnemies[0];
      isBossWave = true;
      isSummoning = false;
      barHp = m ? m.hp : 0;
      barMaxHp = m ? m.maxHp : 1;
      stageProgressPillEl.textContent = 'HẦM NGỤC · TẦNG 3/3 · ĐỈNH NGUYỆT ẢNH';
      bossNameEl.textContent = DUNGEON.floor3.boss.name;
      bossHpNumEl.textContent = m?.state === 'KNEELING' ? 'Khuất phục' : `${Math.ceil(barHp)} / ${barMaxHp}`;
    }
  } else {
    if (isBossWave) {
      stageProgressPillEl.textContent = `Màn ${st.id}/${STAGES.length} · BOSS · ${st.name}`;
    } else {
      stageProgressPillEl.textContent = `Màn ${st.id}/${STAGES.length} · Quái ${Math.min(4, waveIndex + 1)}/4 · ${st.name}`;
    }
    bossNameEl.textContent = isSummoning ? 'Đang triệu hồi...' : (boss.name || st.bossName);
    bossHpNumEl.textContent = isSummoning ? '—' : `${Math.ceil(barHp)} / ${barMaxHp}`;
  }

  bossHudEl.classList.toggle('is-minion', !isBossWave);
  bossHudEl.classList.toggle('is-summoning', isSummoning);

  if (npcInteractBtn) {
    npcInteractBtn.hidden = !canInteractWithNpc();
    if (!npcInteractBtn.hidden && npcInteractLabel) {
      npcInteractLabel.textContent = (stageIndex === 4 || stageIndex === 14)
        ? `Nói chuyện · ${IGRIS.herald.name}`
        : 'Nói chuyện · Tông Sư Quỷ Nguyệt';
    }
  }

  const curBossKey = inDungeon ? `d-${dungeonMode}-${dungeonFloor}-${igrisZone}-${dungeonSubState}` : `s-${stageIndex}-${waveIndex}`;
  updateAnimatedHpBar(bossBarAnim, barHp, barMaxHp, rawDt, {
    key: curBossKey,
    trackEl: bossBarTrackEl,
    fillEl: bossHpFillEl,
    lagEl: bossHpLagEl,
    flashEl: bossHpFlashEl,
    dmgLayerEl: bossHpDmgLayerEl,
    isBoss: true,
    suppressPopup: isSummoning || !barMaxHp,
  });
  bossHpLag = bossBarAnim.lagHp;
  document.body.dataset.bossPhase = String(!inDungeon && isBossWave ? boss.phase : 1);

  const playerRatio = player.maxHp > 0 ? Math.max(0, Math.min(1, player.hp / player.maxHp)) : 0;
  updateAnimatedHpBar(playerBarAnim, player.hp, player.maxHp, rawDt, {
    key: 'player',
    trackEl: playerHpTrackEl,
    fillEl: playerHpFillEl,
    lagEl: playerHpLagEl,
    flashEl: playerHpFlashEl,
    dmgLayerEl: playerHpDmgLayerEl,
    isBoss: false,
    suppressPopup: isDevModeActive() || gameState !== 'playing',
  });
  playerHpLag = playerBarAnim.lagHp;
  if (playerHpFillEl) playerHpFillEl.classList.toggle('is-low', playerRatio < 0.25);
  if (playerHpTrackEl) playerHpTrackEl.classList.toggle('is-low', playerRatio < 0.25);
  if (playerHpNumEl) playerHpNumEl.textContent = `Máu ${Math.ceil(player.hp)}/${player.maxHp}`;

  const staminaRatio = player.maxStamina > 0 ? Math.max(0, Math.min(1, player.stamina / player.maxStamina)) : 0;
  if (playerStaminaFillEl) playerStaminaFillEl.style.transform = `scaleX(${staminaRatio.toFixed(4)})`;
  if (playerStaminaNumEl) playerStaminaNumEl.textContent = `Thể lực ${Math.floor(player.stamina)}/${player.maxStamina}`;
  if (playerStaminaTrackEl) playerStaminaTrackEl.classList.toggle('is-depleted', player.staminaFlashTimer > 0);

  if (lowHpVignetteEl) {
    lowHpVignetteEl.style.opacity = gameState === 'playing' && playerRatio < 0.25 ? String((0.25 - playerRatio) / 0.25 * 0.9) : '0';
  }
  if (buffIndicatorEl) buffIndicatorEl.hidden = !player.empowered;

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

  // Hồi chiêu Z & X (Quỷ Nguyệt Quyền hoặc Trái năng lực tùy ô đang cầm)
  const useDemonCd = progress.hasDemonMoonStyle && player.equippedSlot === 'brawler';
  const zCur = useDemonCd ? player.demonCooldownZ : player.fruitCooldownZ;
  const zMax = Math.max(0.1, (useDemonCd ? player.demonCooldownZMax : player.fruitCooldownZMax) || 3.5);
  const zFrac = Math.max(0, Math.min(1, zCur / zMax));
  deskSkillZCdBg.style.transform = `scaleY(${zFrac.toFixed(3)})`;
  deskSlotSkillZ.classList.toggle('is-cooldown', zFrac > 0.01);
  deskSkillZTimer.textContent = zFrac > 0.01 ? `${zCur.toFixed(1)}s` : '';
  skillZRingFg.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - zFrac)).toFixed(2));
  btnSkillZ.classList.toggle('is-cooldown', zFrac > 0.01);
  touchSkillZTimer.textContent = zFrac > 0.01 ? String(Math.ceil(zCur)) : '';

  const xCur = useDemonCd ? player.demonCooldownX : player.fruitCooldownX;
  const xMax = Math.max(0.1, (useDemonCd ? player.demonCooldownXMax : player.fruitCooldownXMax) || 5.0);
  const xFrac = Math.max(0, Math.min(1, xCur / xMax));
  deskSkillXCdBg.style.transform = `scaleY(${xFrac.toFixed(3)})`;
  deskSlotSkillX.classList.toggle('is-cooldown', xFrac > 0.01);
  deskSkillXTimer.textContent = xFrac > 0.01 ? `${xCur.toFixed(1)}s` : '';
  skillXRingFg.style.strokeDashoffset = String((RING_CIRCUMFERENCE * (1 - xFrac)).toFixed(2));
  btnSkillX.classList.toggle('is-cooldown', xFrac > 0.01);
  touchSkillXTimer.textContent = xFrac > 0.01 ? String(Math.ceil(xCur)) : '';

  updateComboPips(deskComboPips, player.state, player.comboResetTimer, player.attackIndex);
  updateComboPips(touchComboPips, player.state, player.comboResetTimer, player.attackIndex);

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

// ===== Vòng lặp game với kẹp dt <= 0.05 =====
let lastTime = performance.now();

function afterDraw(cb) {
  const gl = renderer.getContext();
  if (!gl || typeof gl.fenceSync !== 'function') {
    window.setTimeout(cb, 80);
    return;
  }
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  const poll = () => {
    const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      window.setTimeout(poll, 5);
    } else {
      if (sync) gl.deleteSync(sync);
      window.setTimeout(cb, 80);
    }
  };
  window.setTimeout(poll, 5);
}

function tick(now) {
  const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (appMode === 'hub' && hubWorld) {
    hubElapsed += rawDt;
    hubWorld.update(
      rawDt,
      hubElapsed,
      gameState === 'playing' ? player.x : null,
      gameState === 'playing' ? player.z : null
    );

    if (hubSkinToastTimer > 0) {
      hubSkinToastTimer = Math.max(0, hubSkinToastTimer - rawDt);
      if (hubSkinToastTimer === 0 && hubSkinToast) {
        hubSkinToast.hidden = true;
      }
    }

    if (gameState === 'playing' && !hubTransitioning) {
      updateKeyboardMove();
      const isSprintRequested =
        joystickState.sprinting ||
        keysHeld.has('ControlLeft') ||
        keysHeld.has('ControlRight') ||
        keysHeld.has('ShiftLeft') ||
        keysHeld.has('ShiftRight');

      player.update(rawDt, rawDt, moveInput, null, sound, null, isSprintRequested, null, false);
      const groundY = hubWorld.getGroundHeight(player.x, player.z);
      player.group.position.y = groundY;

      if (progress.hasIgrisShadow) {
        igrisAlly.setVisible(true);
        igrisAlly.update(rawDt, rawDt, player, null, null, true, sound, particles, spawnDamageNumber);
        if (igrisAlly.group) {
          igrisAlly.group.position.y = hubWorld.getGroundHeight(igrisAlly.x ?? player.x, igrisAlly.z ?? player.z);
        }
      }

      const interact = hubWorld.getNearestInteractable(player.x, player.z);
      hubActiveInteract = interact;
      if (hubInteractBtn && hubInteractLabel) {
        if (interact) {
          hubInteractLabel.textContent = interact.label;
          hubInteractBtn.hidden = false;
        } else {
          hubInteractBtn.hidden = true;
        }
      }
      if (interact && interact.autoEnter && !hubPortalEntered) {
        hubPortalEntered = true;
        if (interact.kind === 'admin_gate') {
          startAdminBossIntro();
        } else if (interact.kind === 'town_gate') {
          enterMysteryTownMode(false);
        } else {
          enterGameFromHubGate(false);
        }
      }

      // Hiển thị danh hiệu trang trí [Kẻ Hạ Admin] & [Người Giải Mã] trên đầu nhân vật tại Sảnh
      const adminWins = readAdminRecord().wins;
      const townHasDecoder = readTownProgress().endings.some((e) => e === 2 || e === 3);
      if (hubAdminTitleEl || hubDecoderTitleEl) {
        if (adminWins >= 1 || townHasDecoder) {
          _projVec.set(player.x, groundY + 2.55, player.z).project(camera);
          if (_projVec.z >= -1 && _projVec.z <= 1) {
            const sx = ((_projVec.x * 0.5 + 0.5) * viewportW);
            const sy = ((-_projVec.y * 0.5 + 0.5) * viewportH);
            if (hubAdminTitleEl) {
              if (adminWins >= 1) {
                hubAdminTitleEl.hidden = false;
                hubAdminTitleEl.style.left = `${sx.toFixed(1)}px`;
                hubAdminTitleEl.style.top = `${sy.toFixed(1)}px`;
              } else {
                hubAdminTitleEl.hidden = true;
              }
            }
            if (hubDecoderTitleEl) {
              if (townHasDecoder) {
                hubDecoderTitleEl.hidden = false;
                hubDecoderTitleEl.style.left = `${sx.toFixed(1)}px`;
                hubDecoderTitleEl.style.top = `${(sy - (adminWins >= 1 ? 24 : 0)).toFixed(1)}px`;
              } else {
                hubDecoderTitleEl.hidden = true;
              }
            }
          } else {
            if (hubAdminTitleEl) hubAdminTitleEl.hidden = true;
            if (hubDecoderTitleEl) hubDecoderTitleEl.hidden = true;
          }
        } else {
          if (hubAdminTitleEl) hubAdminTitleEl.hidden = true;
          if (hubDecoderTitleEl) hubDecoderTitleEl.hidden = true;
        }
      }

      player.updateCamera(camera, rawDt, null, null, { x: 0, y: 0, z: 0 }, 0, false, false);
      hubCamYOffset += (groundY - hubCamYOffset) * (1 - Math.exp(-10 * rawDt));
      camera.position.y += hubCamYOffset;
    } else if (gameState === 'paused') {
      if (hubInteractBtn) hubInteractBtn.hidden = true;
      if (hubAdminTitleEl) hubAdminTitleEl.hidden = true;
      if (hubDecoderTitleEl) hubDecoderTitleEl.hidden = true;
    }

    if (lockReticleEl) lockReticleEl.hidden = true;
    renderCurrentFrame(rawDt, true);
    if (isSoftwareGl) {
      afterDraw(() => tick(performance.now()));
    } else {
      requestAnimationFrame(tick);
    }
    return;
  }

  // ===== Vòng lặp riêng cho Thị Trấn Đêm Vĩnh Hằng (Cổng 1 — KHÔNG chiến đấu) =====
  if (appMode === 'mystery_town' && townWorld) {
    townElapsed += rawDt;
    if (townBadEndingActive) {
      townBadEndingTime += rawDt;
      const t = townBadEndingTime;

      if (t >= 0.2 && !townBadBellPlayed) {
        townBadBellPlayed = true;
        playTownDistortedBellSfx(sound);
      }
      if (t >= 0.5 && !townBadClockFlipped) {
        townBadClockFlipped = true;
        townWorld.setClockMode('2359');
      }

      if (t < 0.9) {
        const flick = Math.sin(t * 42) > 0.15 ? 0.9 : 0.08;
        townWorld.setAllLanternsFactor(flick * Math.max(0, 1 - t * 0.65));
      } else {
        townWorld.setAllLanternsFactor(0);
      }

      if (t >= 0.9) {
        const crimsonT = Math.min(1, (t - 0.9) / 2.6);
        _townColorFrom.setHex(0x0b1524);
        _townColorTo.setHex(0x24060c);
        fog.color.copy(_townColorFrom).lerp(_townColorTo, crimsonT);
        fog.density = THREE.MathUtils.lerp(0.02, 0.036, crimsonT);
        scene.fog = fog;
        _townColorFrom.setHex(0x0a1322);
        _townColorTo.setHex(0x080205);
        scene.background.copy(_townColorFrom).lerp(_townColorTo, crimsonT);
        hubAmbientLight.intensity = THREE.MathUtils.lerp(0.38, 0.14, crimsonT);
        hubAmbientLight.color.setHex(0xaa3040);
        hemiLight.intensity = THREE.MathUtils.lerp(0.56, 0.2, crimsonT);
        hemiLight.color.setHex(0x882030);
        keyLight.intensity = THREE.MathUtils.lerp(1.0, 0.32, crimsonT);
        keyLight.color.setHex(0xd45060);

        const walkT = Math.min(1, (t - 0.9) / 2.7);
        townWorld.setStrangerEndingState(walkT);
        const sPos = townWorld.getStrangerWorldPos();
        camera.position.set(
          THREE.MathUtils.lerp(townBadCamStart.x, MYSTERY_TOWN_CONFIG.strangerPos.x + 2.6, walkT),
          THREE.MathUtils.lerp(townBadCamStart.y, 2.35, walkT),
          THREE.MathUtils.lerp(townBadCamStart.z, MYSTERY_TOWN_CONFIG.strangerPos.z - 2.6, walkT),
        );
        camera.lookAt(sPos.x, 1.3, sPos.z);
      }

      if (t >= 3.6 && townBadWhisperOverlayEl && townBadWhisperOverlayEl.hidden) {
        if (townBadWhisperTextEl) {
          townBadWhisperTextEl.textContent = '“Cảm ơn… giờ đến lượt ta bước ra ngoài. Còn ngươi, ngồi yên đây giữ bóng nhé.”';
        }
        townBadWhisperOverlayEl.hidden = false;
      }

      if (t >= 5.2) {
        if (townBadWhisperOverlayEl) townBadWhisperOverlayEl.hidden = true;
        townProgress = resetTownStoryKeepEndings(townProgress);
        syncTownJournalBadge();
        townBadEndingActive = false;
        showTownEnding(4);
      }
    } else if (gameState === 'playing') {
      if (!townFading) {
        updateKeyboardMove();
        const isSprintRequested =
          joystickState.sprinting ||
          keysHeld.has('ControlLeft') ||
          keysHeld.has('ControlRight') ||
          keysHeld.has('ShiftLeft') ||
          keysHeld.has('ShiftRight');

        player.update(rawDt, rawDt, moveInput, null, sound, null, isSprintRequested, null, false);
        player.group.position.y = 0;

        if (!alleyWarningPassed && !townWorld.isWarnerAllowed()) {
          const inWarnerZone = townWorld.getWarnerTrigger(player.x, player.z);
          if (inWarnerZone && !townWarnerInsideZone) {
            townWarnerInsideZone = true;
            const isRepeat = townWarnerWarnedOnce;
            townWarnerWarnedOnce = true;
            openTownWarnerDialogue(isRepeat);
          } else if (!inWarnerZone && townWarnerInsideZone) {
            townWarnerInsideZone = false;
          }
        } else {
          townWarnerInsideZone = false;
        }
      }

      const interact = townFading ? null : townWorld.getNearestInteractable(player.x, player.z, townProgress.step);
      townActiveInteract = interact;
      if (townInteractBtnEl && townInteractLabelEl) {
        if (interact) {
          townInteractLabelEl.textContent = interact.label;
          townInteractBtnEl.hidden = false;
        } else {
          townInteractBtnEl.hidden = true;
        }
      }

      const obj = townWorld.getObjectiveTarget(townProgress.step);
      if (townQuestBarEl && townQuestTextEl) {
        townQuestBarEl.hidden = townFading;
        townQuestTextEl.textContent = obj.label;
      }
      if (townDirArrowEl && townDirSvgEl && townDirDistEl) {
        const dx = obj.x - player.x;
        const dz = obj.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (!townFading && dist > 3.2) {
          const targetAngle = Math.atan2(-dx, -dz);
          const relDeg = ((targetAngle - player.camYaw) * 180) / Math.PI;
          townDirSvgEl.style.transform = `rotate(${(-relDeg).toFixed(1)}deg)`;
          townDirDistEl.textContent = `${Math.round(dist)}m`;
          townDirArrowEl.hidden = false;
        } else {
          townDirArrowEl.hidden = true;
        }
      }

      syncTownFirstPersonCamera();
      player.updateCamera(camera, rawDt, null, null, { x: 0, y: 0, z: 0 }, 0, false, false);
    } else if (gameState === 'paused') {
      if (townInteractBtnEl) townInteractBtnEl.hidden = true;
      if (townDirArrowEl) townDirArrowEl.hidden = true;
    }

    townWorld.update(rawDt, townElapsed, player, townProgress.step, camera.position, particles);
    particles.update(rawDt);

    if (lockReticleEl) lockReticleEl.hidden = true;
    renderCurrentFrame(rawDt, true);
    if (isSoftwareGl) {
      afterDraw(() => tick(performance.now()));
    } else {
      requestAnimationFrame(tick);
    }
    return;
  }

  // ===== Vòng lặp riêng cho chế độ thử thách Boss Admin (Admin Thăng) =====
  if (appMode === 'admin_boss' && adminArena && adminBoss) {
    if (adminDialogueTimer > 0) {
      adminDialogueTimer = Math.max(0, adminDialogueTimer - rawDt);
      if (adminDialogueTimer === 0 && adminDialogueBoxEl) {
        adminDialogueBoxEl.hidden = true;
      }
    }

    if (gameState === 'playing') {
      adminElapsed += rawDt;
      adminArena.update(rawDt, adminElapsed, camera.position);
      updateKeyboardMove();
      const isSprintRequested =
        joystickState.sprinting ||
        keysHeld.has('ControlLeft') ||
        keysHeld.has('ControlRight') ||
        keysHeld.has('ShiftLeft') ||
        keysHeld.has('ShiftRight');
      const simDt = combat.updateTiming(rawDt);
      const targets = adminBoss.getActiveTargets();

      if (simDt > 0) {
        player.update(
          simDt,
          rawDt,
          moveInput,
          targets.length > 0 ? targets : adminBoss,
          sound,
          () => combat.tryTriggerPerfectDodge(player, adminBoss),
          isSprintRequested,
          null,
          lockOn,
        );
        adminBoss.update(simDt, rawDt, player, sound, particles, (shake) => combat.addShake(shake));
        if (targets.length > 0) {
          combat.updateFruitEffects(simDt, player, targets, null);
          combat.resolveCombat(player, targets, null);
        }
        if (progress.hasIgrisShadow) {
          igrisAlly.setVisible(true);
          const allyTarget = adminBoss.pcActive ? adminBoss.pcEntity : adminBoss;
          igrisAlly.update(simDt, rawDt, player, allyTarget, lockOn ? allyTarget : null, adminBoss.state === 'ENDING', sound, particles, spawnDamageNumber);
        }
        particles.update(simDt);
        debris.update(simDt);
        vfx.update(simDt, camera, particles);

        if (player.state === 'dead' && !adminDefeatHandled) {
          sound.playDefeat();
          handleAdminDefeat();
        }
      }

      // Cập nhật thanh máu Boss Admin Thăng & thanh Máu/Thể lực người chơi
      if (bossNameEl) bossNameEl.textContent = ADMIN_BOSS_CONFIG.name;
      if (bossHpNumEl) bossHpNumEl.textContent = `${Math.ceil(adminBoss.hp)} / ${adminBoss.maxHp}`;
      updateAnimatedHpBar(bossBarAnim, adminBoss.hp, adminBoss.maxHp, rawDt, {
        key: 'admin-thang',
        trackEl: bossBarTrackEl,
        fillEl: bossHpFillEl,
        lagEl: bossHpLagEl,
        flashEl: bossHpFlashEl,
        dmgLayerEl: bossHpDmgLayerEl,
        isBoss: true,
        suppressPopup: false,
      });
      const pRatio = player.maxHp > 0 ? Math.max(0, Math.min(1, player.hp / player.maxHp)) : 0;
      updateAnimatedHpBar(playerBarAnim, player.hp, player.maxHp, rawDt, {
        key: 'player',
        trackEl: playerHpTrackEl,
        fillEl: playerHpFillEl,
        lagEl: playerHpLagEl,
        flashEl: playerHpFlashEl,
        dmgLayerEl: playerHpDmgLayerEl,
        isBoss: false,
        suppressPopup: isDevModeActive() || gameState !== 'playing',
      });
      if (playerHpFillEl) playerHpFillEl.classList.toggle('is-low', pRatio < 0.25);
      if (playerHpTrackEl) playerHpTrackEl.classList.toggle('is-low', pRatio < 0.25);
      if (playerHpNumEl) playerHpNumEl.textContent = `Máu ${Math.ceil(player.hp)}/${player.maxHp}`;
      const sRatio = player.maxStamina > 0 ? Math.max(0, Math.min(1, player.stamina / player.maxStamina)) : 0;
      if (playerStaminaFillEl) playerStaminaFillEl.style.transform = `scaleX(${sRatio.toFixed(4)})`;
      if (playerStaminaNumEl) playerStaminaNumEl.textContent = `Thể lực ${Math.floor(player.stamina)}/${player.maxStamina}`;

      if (calloutTimer > 0) {
        calloutTimer -= rawDt;
        if (calloutTimer <= 0) calloutBannerEl.classList.remove('is-visible');
      }

      const camTarget = adminBoss.pcActive ? adminBoss.pcEntity : adminBoss;
      player.updateCamera(camera, rawDt, camTarget, null, combat.shakeOffset, combat.shakeRoll, false, lockOn);
      updateLockReticle();
      updateFloatingNumbers(rawDt);
    } else {
      adminArena.update(rawDt, adminElapsed, camera.position);
      if (lockReticleEl) lockReticleEl.hidden = true;
    }

    renderCurrentFrame(rawDt, false);
    if (isSoftwareGl) {
      afterDraw(() => tick(performance.now()));
    } else {
      requestAnimationFrame(tick);
    }
    return;
  }

  const tSec = now * 0.0005;
  if (!inDungeon) {
    for (let i = 0; i < floatingRocks.length; i++) {
      const r = floatingRocks[i];
      r.mesh.position.y = r.baseY + Math.sin(tSec + r.phase) * 0.14;
    }
    if (sanctuaryNpc) {
      sanctuaryNpc.group.position.y = Math.sin(tSec * 2.2) * 0.04;
      sanctuaryNpc.sealMesh.rotation.z += rawDt * 0.45;
    }
    if (heraldNpc) {
      heraldNpc.group.position.y = Math.sin(tSec * 2.0 + 1.0) * 0.06;
      heraldNpc.sealMesh.rotation.z -= rawDt * 0.35;
      heraldNpc.auraRing.rotation.z += rawDt * 0.4;
    }
    updateOceanAndWind(rawDt, now * 0.001);

    if (activeSkyMode === 'stage25') {
      if (mysticSkyMesh) {
        mysticSkyMesh.rotation.y += rawDt * 0.022;
      }
      if (mysticStars) {
        mysticStars.rotation.y -= rawDt * 0.012;
        if (mysticStarMat) {
          mysticStarMat.opacity = 0.72 + 0.2 * Math.sin(tSec * 2.6);
        }
      }
      const highKey = currentQuality === 'HIGH';
      keyLight.intensity = highKey ? 1.48 : 1.56;
    } else if (skyUniforms) {
      skyUniforms.uTime.value = now * 0.001;
      const stormTarget = boss.phase === 2 ? 1 : 0;
      skyStormBlend += (stormTarget - skyStormBlend) * (1 - Math.exp(-1.4 * rawDt));
      skyUniforms.uStorm.value = skyStormBlend;
      const targetP2 = activeSkyMode === 'stage10' ? SAND_SKY_P2 : SKY_P2;
      skyUniforms.topColor.value.copy(SKY_P1.top).lerp(targetP2.top, skyStormBlend);
      skyUniforms.midColor.value.copy(SKY_P1.mid).lerp(targetP2.mid, skyStormBlend);
      skyUniforms.horizonColor.value.copy(SKY_P1.horizon).lerp(targetP2.horizon, skyStormBlend);
      skyUniforms.bottomColor.value.copy(SKY_P1.bottom).lerp(targetP2.bottom, skyStormBlend);
      skyUniforms.cloudColor.value.copy(SKY_P1.cloud).lerp(targetP2.cloud, skyStormBlend);
      _tmpColor.copy(SKY_P1.fog).lerp(targetP2.fog, skyStormBlend);
      fog.color.copy(_tmpColor);
      scene.background.copy(SKY_P1.bg).lerp(targetP2.bg, skyStormBlend);

      const highKey = currentQuality === 'HIGH';
      const baseKey = highKey ? 1.62 : 1.65;
      keyLight.intensity = baseKey - skyStormBlend * (highKey ? 0.36 : 0.25);
    }

    if (activeSkyMode === 'stage10' && sandPoints && sandVelocities) {
      const posArr = sandPoints.geometry.attributes.position.array;
      const spread = ARENA.radius + 11;
      for (let i = 0; i < sandVelocities.length; i += 3) {
        posArr[i] += sandVelocities[i] * rawDt;
        posArr[i + 1] += sandVelocities[i + 1] * rawDt + Math.sin(tSec * 2.2 + i) * 0.008;
        posArr[i + 2] += sandVelocities[i + 2] * rawDt;
        if (posArr[i] > spread) posArr[i] = -spread;
        if (posArr[i + 2] > spread) posArr[i + 2] = -spread;
        if (posArr[i + 1] < 0.3) posArr[i + 1] = 8.4;
        else if (posArr[i + 1] > 9.0) posArr[i + 1] = 0.6;
      }
      sandPoints.geometry.attributes.position.needsUpdate = true;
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
  }

  if (gameState === 'title' || gameState === 'intro') {
    boss.updateIdleVisual(rawDt);
    player.updateCamera(camera, rawDt, boss, pillars, { x: 0, y: 0, z: 0 }, 0, gameState === 'title', false);
    lockReticleEl.hidden = true;
  } else if (gameState === 'playing') {
    updateKeyboardMove();
    const isSprintRequested =
      joystickState.sprinting ||
      keysHeld.has('ControlLeft') ||
      keysHeld.has('ControlRight') ||
      keysHeld.has('ShiftLeft') ||
      keysHeld.has('ShiftRight');
    const simDt = combat.updateTiming(rawDt);

    if (inDungeon) {
      if (simDt > 0) {
        updateDungeonPlaying(simDt, rawDt);
        particles.update(simDt);
        debris.update(simDt);
        vfx.update(simDt, camera, particles);
      }
      if (pendingOutcome) {
        endBeatTimer -= rawDt;
        if (endBeatTimer <= 0) {
          showEndScreen(pendingOutcome);
        }
      }
      const primaryTarget = getActivePrimaryTarget();
      player.updateCamera(camera, rawDt, primaryTarget, null, combat.shakeOffset, combat.shakeRoll, false, lockOn);
      updateLockReticle();
      updateFloatingNumbers(rawDt);
      updateHud(rawDt);
    } else {
      boss.updateVisualShake(rawDt);

      if (simDt > 0) {
        const npcSafePause =
          (stageIndex === 9 && !progress.hasDemonMoonStyle && player.x > 16.0) ||
          ((stageIndex === 4 || stageIndex === 14) && !progress.hasIgrisShadow && player.x < IGRIS.herald.safePauseX);
        player.update(
          simDt,
          rawDt,
          moveInput,
          boss,
          sound,
          () => (wavePhase === 'fighting' && !npcSafePause ? combat.tryTriggerPerfectDodge(player, boss) : false),
          isSprintRequested,
          pillars,
          lockOn,
        );

        if (wavePhase === 'fighting') {
          if (!npcSafePause) {
            boss.update(
              simDt,
              rawDt,
              player,
              sound,
              particles,
              (shake) => combat.addShake(shake),
              pillars,
              spawnDamageNumber,
              () => {
                showCallout('PHA 2', true, 1.35);
                bossBarTrackEl.classList.add('is-phase2');
                triggerBloomPulse(0.34, 0.16);
              },
            );
            if (stageIndex === 9 && boss.x > 15.8) {
              boss.x = 15.8;
              boss.group.position.x = 15.8;
            }
            if ((stageIndex === 4 || stageIndex === 14) && !progress.hasIgrisShadow && boss.x < -15.8) {
              boss.x = -15.8;
              boss.group.position.x = -15.8;
            }
            combat.updateFruitEffects(simDt, player, boss, pillars);
            combat.resolveCombat(player, boss, pillars);
          }
          if (progress.hasIgrisShadow) {
            igrisAlly.setVisible(true);
            igrisAlly.update(simDt, rawDt, player, boss, lockOn ? boss : null, npcSafePause || wavePhase !== 'fighting', sound, particles, spawnDamageNumber);
          }

          if (!pendingOutcome) {
            if (player.state === 'dead') {
              pendingOutcome = 'defeat';
              endBeatTimer = JUICE.endBeatDuration;
              lockOn = false;
              syncLockOnUI();
              sound.playDefeat();
            } else if (boss.state === 'DEAD') {
              const reward = boss.rewardCoins || (boss.isBoss ? getBossRewardCoins(stageIndex) : 1);
              progress.coins += reward;
              if (boss.isBoss) {
                progress.unlockedStage = Math.max(progress.unlockedStage || 1, Math.min(STAGES.length, stageIndex + 2));
              }
              saveProgress(progress);
              syncCoinUI();
              spawnDamageNumber(boss.x, boss.chestHeight + 0.55, boss.z, `+${reward} xu`, 'coin');
              sound.playCoin();
              if (boss.isBoss) {
                sound.playBossDefeatRoar();
              }

              boss.startDissolve(particles, sound);
              wavePhase = 'dissolving';
              syncSoundAmbience();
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
                if (BLESSING_STAGES.includes(STAGES[stageIndex].id)) {
                  blessingPickedForStage = -1;
                  openBlessingSelectModal(STAGES[stageIndex].id, 'victory');
                }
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
            boss.spawnWave(stageIndex, waveIndex, portalTarget.x, portalTarget.z, facePlayerYaw, { progress, playerMaxHp: player.maxHp });
            if (boss.isBoss) {
              sound.playBossSpawnRoar(stageIndex);
            }
            syncSoundAmbience();
            bossHpLag = boss.maxHp;
            bossBarTrackEl.classList.remove('is-phase2');
            wavePhase = 'fighting';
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
        vfx.update(simDt, camera, particles);

        const pDist = Math.hypot(player.x, player.z);
        const edgeT = THREE.MathUtils.clamp((pDist - ARENA.edgeGlowStart) / (ARENA.playerMaxRadius - ARENA.edgeGlowStart), 0, 1);
        if (rimGlowMat) rimGlowMat.opacity = 0.28 + edgeT * 0.42;
      }

      if (pendingOutcome) {
        endBeatTimer -= rawDt;
        if (endBeatTimer <= 0) {
          showEndScreen(pendingOutcome);
        }
      }

      player.updateCamera(camera, rawDt, boss, pillars, combat.shakeOffset, combat.shakeRoll, false, lockOn);
      updateLockReticle();
      updateFloatingNumbers(rawDt);
      updateHud(rawDt);
    }
  } else if (gameState === 'paused' || gameState === 'stage_clear') {
    lockReticleEl.hidden = true;
    updateFloatingNumbers(rawDt * 0.25);
  } else if (gameState === 'gameover') {
    particles.update(rawDt * 0.6);
    debris.update(rawDt * 0.6);
    vfx.update(rawDt * 0.6, camera, particles);
    const activeTarget = getActivePrimaryTarget();
    player.updateCamera(camera, rawDt, activeTarget, inDungeon ? null : pillars, { x: 0, y: 0, z: 0 }, 0, false, false);
    lockReticleEl.hidden = true;
    updateFloatingNumbers(rawDt);
  }

  renderCurrentFrame(rawDt, false);

  if (isSoftwareGl) {
    afterDraw(() => tick(performance.now()));
  } else {
    requestAnimationFrame(tick);
  }
}

updateViewportSize();
requestAnimationFrame(tick);

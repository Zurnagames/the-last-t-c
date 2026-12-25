(function (global) {
  'use strict';

  const { i18n, achievements, audio, puzzles, LEVELS, LEVEL_ORDER, GameRenderer } = global.CW;
  const SAVE_STORAGE_KEY = 'the_last_tick_save_v1';
  const SETTINGS_STORAGE_KEY = 'the_last_tick_settings_v1';
  const ENDING_IMAGE_EN = 'assets/ending_en.png';
  const ENDING_IMAGE_TR = 'assets/ending_tr.png';
  const CUSTOM_LINK_BUTTON_IMAGE = 'assets/itch_btn.png';
  const CUSTOM_LINK_TARGET_URL = 'https://zurnagames01.itch.io/';
  const FIUBY_BUTTON_IMAGE = 'assets/fiuby_btn.png';
  const FIUBY_TARGET_URL = 'https://fiuby.com/@zurna_gamestudio26';
  const ADMIN_UNLOCKED_STORAGE_KEY = 'the_last_tick_admin_unlocked_v1';
  const ADMIN_SHORTCUT_IMAGE = 'assets/admin_shortcut.png';
  const SOCIAL_LINK_BUTTONS = [
    {
      btnId: 'btn-itch-link',
      canvasId: 'itch-link-canvas',
      fallbackId: 'itch-link-fallback',
      imageSrc: CUSTOM_LINK_BUTTON_IMAGE,
      targetUrl: CUSTOM_LINK_TARGET_URL,
      labelKey: 'menu.itchLabel',
      targetH: 65
    },
    {
      btnId: 'btn-fiuby-link',
      canvasId: 'fiuby-link-canvas',
      fallbackId: 'fiuby-link-fallback',
      imageSrc: FIUBY_BUTTON_IMAGE,
      targetUrl: FIUBY_TARGET_URL,
      labelKey: 'menu.fiubyLabel',
      targetH: 65
    }
  ];
  const ADMIN_SEQUENCE = '354678';
  const DEFAULT_KEYBINDINGS = {
    moveUp: 'KeyW',
    moveDown: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    interact: 'KeyE',
    callFelix: 'KeyF',
    notes: 'KeyN'
  };
  const KEYBIND_ACTIONS = [
    { id: 'moveUp', labelKey: 'bind.moveUp' },
    { id: 'moveDown', labelKey: 'bind.moveDown' },
    { id: 'moveLeft', labelKey: 'bind.moveLeft' },
    { id: 'moveRight', labelKey: 'bind.moveRight' },
    { id: 'interact', labelKey: 'bind.interact' },
    { id: 'callFelix', labelKey: 'bind.callFelix' },
    { id: 'notes', labelKey: 'bind.notes' }
  ];
  const RESERVED_SYSTEM_KEYS = new Set([
    'Escape', 'Enter', 'NumpadEnter', 'Space', 'Tab',
    'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
    'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'ContextMenu',
    'CapsLock', 'NumLock', 'ScrollLock', 'Pause', 'PrintScreen',
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'
  ]);
  const ADMIN_PUZZLE_DEFS = [
    { key: 'admin.puzWorkshop', kind: 'puzzle', id: 'workshop' },
    { key: 'admin.puzStreets', kind: 'puzzle', id: 'streets' },
    { key: 'admin.puzMirror', kind: 'chamber', id: 'mirrorGear', levelId: 'streets' },
    { key: 'admin.puzBazaar', kind: 'puzzle', id: 'bazaar' },
    { key: 'admin.puzKeyWing', kind: 'chamber', id: 'keyWing', levelId: 'bazaar' },
    { key: 'admin.puzRooftops', kind: 'puzzle', id: 'rooftops' },
    { key: 'admin.puzGateMaze', kind: 'chamber', id: 'gateMaze', levelId: 'rooftops' },
    { key: 'admin.puzClocktower', kind: 'puzzle', id: 'clocktower' },
    { key: 'admin.puzShadowLock', kind: 'chamber', id: 'shadowLock', levelId: 'clocktower' }
  ];

  function createDefaultDebugState() {
    return {
      dawnThreshold: 60,
      timeOfDay: 'auto',
      pendulumSpeed: 1.0,
      lanternEnabled: true,
      lanternRangeMult: 1.0,
      lanternDarkMult: 1.0,
      snowEnabled: true,
      snowIntensityMult: 1.0,
      ambientMotesEnabled: true
    };
  }

  const DIFFICULTY_PROFILES = {
    easy: {
      id: 'easy',
      nameKey: 'diff.easy.name',
      rankKey: 'diff.easy.rank',
      descKey: 'diff.easy.desc',
      startCountdown: 450,
      startCookies: 2,
      respawnPenalty: 0,
      gearTimeBonus: 8,
      keyTimeBonus: 28,
      lanternTimeBonus: 18,
      felixHintCooldown: 4,
      felixHintDuration: 7.0,
      coldDrainMult: 0.55,
      windForceMult: 0.65,
      hazardDamageMult: 0.55,
      invulnDuration: 1.65,
      fragileIceTime: 1.35,
      coyoteTime: 0.19,
      jumpBuffer: 0.18,
      shadowSpeedMult: 0.82,
      shadowGazeMult: 0.78,
      shadowWindow: 3.6,
      shadowTickPeriod: 0.85,
      shadowGraceBeats: 1
    },
    normal: {
      id: 'normal',
      nameKey: 'diff.normal.name',
      rankKey: 'diff.normal.rank',
      descKey: 'diff.normal.desc',
      startCountdown: 360,
      startCookies: 1,
      respawnPenalty: 10,
      gearTimeBonus: 5,
      keyTimeBonus: 20,
      lanternTimeBonus: 12,
      felixHintCooldown: 10,
      felixHintDuration: 4.8,
      coldDrainMult: 1.0,
      windForceMult: 1.0,
      hazardDamageMult: 1.0,
      invulnDuration: 1.15,
      fragileIceTime: 0.85,
      coyoteTime: 0.11,
      jumpBuffer: 0.12,
      shadowSpeedMult: 1.0,
      shadowGazeMult: 1.0,
      shadowWindow: 2.2,
      shadowTickPeriod: 0.7,
      shadowGraceBeats: 0
    },
    hard: {
      id: 'hard',
      nameKey: 'diff.hard.name',
      rankKey: 'diff.hard.rank',
      descKey: 'diff.hard.desc',
      startCountdown: 270,
      startCookies: 1,
      respawnPenalty: 18,
      gearTimeBonus: 4,
      keyTimeBonus: 14,
      lanternTimeBonus: 9,
      felixHintCooldown: 20,
      felixHintDuration: 3.2,
      coldDrainMult: 1.35,
      windForceMult: 1.25,
      hazardDamageMult: 1.35,
      invulnDuration: 0.85,
      fragileIceTime: 0.58,
      coyoteTime: 0.08,
      jumpBuffer: 0.09,
      shadowSpeedMult: 1.18,
      shadowGazeMult: 1.15,
      shadowWindow: 1.0,
      shadowTickPeriod: 0.56,
      shadowGraceBeats: 0
    }
  };

  function buildInvSvg(rects) {
    const body = rects
      .map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`)
      .join('');
    return `<svg class="inv-slot-icon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  }

  const INVENTORY_ITEMS = [
    {
      id: 'brass_gear',
      nameKey: 'inv.brass_gear.name',
      descKey: 'inv.brass_gear.desc',
      repairable: true,
      iconSvg: buildInvSvg([
        [6, 1, 4, 2, '#b5630a'],
        [6, 13, 4, 2, '#b5630a'],
        [1, 6, 2, 4, '#b5630a'],
        [13, 6, 2, 4, '#b5630a'],
        [3, 3, 2, 2, '#d99b26'],
        [11, 3, 2, 2, '#d99b26'],
        [3, 11, 2, 2, '#d99b26'],
        [11, 11, 2, 2, '#d99b26'],
        [3, 4, 10, 8, '#d99b26'],
        [4, 3, 8, 10, '#ffd659'],
        [5, 4, 4, 2, '#fff5bf'],
        [6, 6, 4, 4, '#070b18']
      ])
    },
    {
      id: 'winding_key',
      nameKey: 'inv.winding_key.name',
      descKey: 'inv.winding_key.desc',
      repairable: true,
      iconSvg: buildInvSvg([
        [2, 3, 5, 6, '#d99b26'],
        [3, 4, 3, 4, '#ffd659'],
        [4, 5, 1, 2, '#070b18'],
        [7, 5, 7, 2, '#ffd659'],
        [8, 5, 5, 1, '#fff5bf'],
        [10, 7, 2, 3, '#f59e0b'],
        [13, 7, 2, 3, '#d99b26']
      ])
    },
    {
      id: 'lantern_core',
      nameKey: 'inv.lantern_core.name',
      descKey: 'inv.lantern_core.desc',
      repairable: true,
      iconSvg: buildInvSvg([
        [6, 1, 4, 1, '#ffd659'],
        [4, 2, 8, 2, '#475569'],
        [3, 3, 10, 1, '#e2e8f0'],
        [3, 4, 10, 8, '#070b18'],
        [4, 5, 8, 6, '#f59e0b'],
        [5, 6, 6, 4, '#ffd659'],
        [6, 7, 4, 2, '#fff5bf'],
        [4, 12, 8, 2, '#475569'],
        [6, 14, 4, 2, '#334155']
      ])
    },
    {
      id: 'mainspring_clue',
      nameKey: 'inv.mainspring_clue.name',
      descKey: 'inv.mainspring_clue.desc',
      repairable: true,
      iconSvg: buildInvSvg([
        [2, 1, 12, 2, '#d99b26'],
        [2, 13, 12, 2, '#d99b26'],
        [3, 3, 10, 10, '#e3cfa5'],
        [5, 4, 6, 1, '#59301a'],
        [5, 6, 6, 5, '#b5630a'],
        [6, 7, 4, 3, '#ffd659'],
        [7, 8, 2, 1, '#59301a'],
        [11, 4, 2, 2, '#fff5bf']
      ])
    },
    {
      id: 'polar_bell',
      nameKey: 'inv.polar_bell.name',
      descKey: 'inv.polar_bell.desc',
      repairable: false,
      iconSvg: buildInvSvg([
        [4, 1, 4, 2, '#ffd659'],
        [2, 3, 8, 6, '#cbd5e1'],
        [3, 3, 6, 5, '#eef4ff'],
        [4, 4, 2, 2, '#ffffff'],
        [2, 8, 8, 1, '#94a3b8'],
        [5, 8, 2, 2, '#070b18'],
        [5, 11, 10, 4, '#d99b26'],
        [6, 12, 8, 2, '#ffd659'],
        [7, 12, 5, 1, '#fff5bf']
      ])
    }
  ];

  class ClockworkWinterGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.renderer = new GameRenderer(this.canvas);

      // UI Elements
      this.elMainMenu = document.getElementById('main-menu');
      this.elBtnItchLink = document.getElementById('btn-itch-link');
      this.elHud = document.getElementById('hud');
      this.elMinimapPanel = document.getElementById('minimap-panel');
      this.elMinimapCanvas = document.getElementById('minimap-canvas');
      this.elWorldMapOverlay = document.getElementById('worldmap-overlay');
      this.elWorldMapPanel = this.elWorldMapOverlay ? this.elWorldMapOverlay.querySelector('.worldmap-panel') : null;
      this.elWorldMapCanvas = document.getElementById('worldmap-canvas');
      this.elWorldMapSubtitle = document.getElementById('worldmap-subtitle');
      this.elBtnCloseWorldMap = document.getElementById('btn-close-worldmap');
      this.elNoteOverlay = document.getElementById('note-overlay');
      this.elNotePanel = document.getElementById('note-card-panel');
      this.elNoteIconCanvas = document.getElementById('note-card-icon-canvas');
      this.elNoteBadge = document.getElementById('note-card-badge');
      this.elNoteStamp = document.getElementById('note-card-stamp');
      this.elNoteTitle = document.getElementById('note-card-title');
      this.elNoteFrom = document.getElementById('note-card-from');
      this.elNoteTo = document.getElementById('note-card-to');
      this.elNoteBody = document.getElementById('note-card-body');
      this.elNoteProgress = document.getElementById('note-card-progress');
      this.elBtnCloseNote = document.getElementById('btn-close-note');
      this.elBtnNoteContinue = document.getElementById('btn-note-continue');
      this.elBtnFelixHint = document.getElementById('btn-felix-hint');
      this.elBtnFelixChat = document.getElementById('companion-felix-badge');
      this.elBtnKevinChat = document.getElementById('companion-kevin-badge');
      this.elFelixCooldown = document.getElementById('hud-felix-cooldown');
      this.elBtnSaveGame = document.getElementById('btn-save-game');
      this.elBtnContinue = document.getElementById('btn-continue-game');
      this.elContinueSaveInfo = document.getElementById('continue-save-info');
      this.elInventoryBar = document.getElementById('inventory-bar');
      this.elInventorySlots = document.getElementById('inventory-slots');
      this.elKeyringBar = document.getElementById('keyring-bar');
      this.elKeyringSlots = document.getElementById('keyring-slots');
      this._lastKeyringRenderKey = '';
      this.elInvTooltip = document.getElementById('inv-tooltip');
      this.elInvTooltipTitle = document.getElementById('inv-tooltip-title');
      this.elInvTooltipBadge = document.getElementById('inv-tooltip-badge');
      this.elInvTooltipDesc = document.getElementById('inv-tooltip-desc');
      this.selectedInvSlotId = null;
      this._lastInvRenderKey = '';
      this.saveFlashTimer = null;
      this.elObjBanner = document.getElementById('objective-banner');
      this.elObjText = document.getElementById('objective-text');
      this.elPrompt = document.getElementById('interact-prompt');
      this.elPromptKey = document.getElementById('interact-key');
      this.elPromptLabel = document.getElementById('interact-label');
      this.elStageFrame = document.getElementById('stage-frame');
      this.elGameShell = document.getElementById('game-shell');
      this.elOptFullscreen = document.getElementById('opt-fullscreen');
      this.autoFullscreenDone = false;
      this.fullscreenUserOptOut = false;
      this.elDialogue = document.getElementById('dialogue-overlay');
      this.elDialogueBox = document.getElementById('dialogue-box');
      this.elVnSlotLeft = document.getElementById('vn-slot-left');
      this.elVnSlotRight = document.getElementById('vn-slot-right');
      this.elVnTagLeft = document.getElementById('vn-tag-left');
      this.elVnTagRight = document.getElementById('vn-tag-right');
      this.elDlgSpeaker = document.getElementById('dialogue-speaker');
      this.elDlgRole = document.getElementById('dialogue-role');
      this.elDlgText = document.getElementById('dialogue-text');
      this.elDlgTextTyped = document.getElementById('dialogue-text-typed');
      this.elDlgTextGhost = document.getElementById('dialogue-text-ghost');
      this.elDlgProg = document.getElementById('dialogue-progress');
      this.elSettings = document.getElementById('settings-overlay');
      this.elDifficulty = document.getElementById('difficulty-overlay');
      this.elPauseDiffBadge = document.getElementById('pause-difficulty-badge');
      this.elSettingsDiffBadge = document.getElementById('settings-difficulty-badge');
      this.elAchievements = document.getElementById('achievements-overlay');
      this.elPause = document.getElementById('pause-overlay');
      this.elPauseChapter = document.getElementById('pause-chapter-name');
      this.elPauseWarmth = document.getElementById('pause-warmth-pct');
      this.elPauseObjText = document.getElementById('pause-objective-text');
      this.elPauseQualityBtns = Array.from(document.querySelectorAll('#pause-quality-group [data-pause-quality]'));
      this.elPauseDiffBtns = Array.from(document.querySelectorAll('#pause-diff-group [data-pause-diff]'));
      this.elHudChapter = document.getElementById('hud-chapter-name');
      this.elHudGears = document.getElementById('hud-gears');
      this.elHudKeys = document.getElementById('hud-keys');
      this.elHudLanterns = document.getElementById('hud-lanterns');
      this.elHudCookies = document.getElementById('hud-cookies');
      this.elWarmthWrap = document.getElementById('hud-warmth-wrap');
      this.elHudWarmthPct = document.getElementById('hud-warmth-pct');
      this.elHudWarmthFill = document.getElementById('hud-warmth-fill');
      this.elHudTimer = document.getElementById('hud-timer');
      this.elTimerCard = document.getElementById('timer-card');
      this.elTimerStatus = document.getElementById('hud-timer-status');
      this.elBtnHudFelix = document.getElementById('btn-hud-felix');
      this.elBtnHudNote = document.getElementById('btn-hud-note');
      this.elToastContainer = document.getElementById('toast-container');
      this.elOptQuality = document.getElementById('opt-quality');
      this.elOptBloom = document.getElementById('opt-bloom');
      this._hudCache = {};
      this._lastMinimapDraw = 0;
      this.returnPauseFromMap = false;
      this.elEnding = document.getElementById('ending-overlay');
      this.elAdmin = document.getElementById('admin-overlay');
      this.elBtnAdminShortcut = document.getElementById('btn-admin-shortcut');
      this.adminUnlocked = this.loadAdminUnlocked();
      this.returnModeFromAdmin = 'menu';
      this.debug = createDefaultDebugState();
      this.adminCodeBuffer = '';
      this.adminCodeLastAt = 0;
      this.adminActiveTab = 'dawn';
      this.elEndingBannerWrap = document.getElementById('ending-banner-wrap');
      this.elEndingBannerCanvas = document.getElementById('ending-banner-canvas');
      this.endingImages = {};
      this.elCurtain = document.getElementById('transition-curtain');
      this.elCurtainSub = document.getElementById('transition-subtitle');
      this.elBlackFade = document.getElementById('black-fade-curtain');
      this.elAutoReturn = document.getElementById('ending-auto-return');
      this.elTouch = document.getElementById('touch-controls');
      this.elCinematicHud = document.getElementById('cinematic-hud');
      this.elCinematicCaption = document.getElementById('cinematic-caption');
      this.elBtnSkipCinematic = document.getElementById('btn-skip-cinematic');
      this.elGrinchHotspot = document.getElementById('grinch-ornament-hotspot');
      this.elGrinchPopup = document.getElementById('grinch-popup');
      this.elPolarPopup = document.getElementById('polar-popup');
      this.polarPopupTimer = null;
      this.cinematic = null;
      this.autoReturnTimer = null;
      this.autoReturnInterval = null;
      this.grinch = {
        phase: 'idle', // 'idle' | 'creep' | 'grab' | 'retreat' | 'gone'
        t: 0,
        hover: false,
        snatchedSoundPlayed: false,
        sparks: []
      };

      this.settings = {
        quality: 'normal',
        bloom: true,
        hints: true,
        language: 'en'
      };
      this.keybindings = { ...DEFAULT_KEYBINDINGS };
      this.listeningRebindAction = null;
      this.rebindMsgTimer = null;
      this.elSettingsBindingsList = document.getElementById('settings-bindings-list');
      this.elSettingsBindingsMsg = document.getElementById('settings-bindings-msg');
      this.elBtnResetKeybinds = document.getElementById('btn-reset-keybinds');

      this.splash = {
        t: 0,
        alpha: 0,
        fadeIn: 1.0,
        hold: 2.8,
        fadeOut: 0.8,
        skipped: false,
        menuReveal: 0 // >0 fades Main Menu gently up from darkness after splash
      };

      this.mode = 'splash'; // 'splash' | 'menu' | 'playing' | 'dialogue' | 'puzzle' | 'paused' | 'ending' | 'transition'
      this.returnModeFromSettings = 'menu';
      this.keys = {};
      this.justPressed = {};

      // Campaign State
      this.difficulty = 'normal';
      this.countdown = 360; // 06:00 until dawn
      this.totalGears = 0;
      this.totalKeys = 0;
      this.totalLightsRelit = 0;
      this.cookies = 1; // Starts with 1 emergency biscuit, Mrs. Clara gives full batch of 3!
      this.warmth = 100;
      this.hasKevin = false;
      this.hasSilverBell = false;
      this.solvedPuzzles = {};
      this.solvedChambers = {};
      this.savedRoomStates = {};
      this.dialogueFlags = {};
      this.collectedLetters = new Set();
      this.activeLetter = null;
      this.noteOpenedAt = 0;
      this.totalNotesCount = LEVEL_ORDER.reduce(
        (sum, id) => sum + (LEVELS[id] && Array.isArray(LEVELS[id].letters) ? LEVELS[id].letters.length : 0),
        0
      );
      this.activePromptAction = null;
      this.activeDialogueNpc = null;
      this.inventory = this.createEmptyInventory();
      this.currentLevelIdx = 0;

      // Active World State
      this.state = {
        time: 0,
        level: null,
        camera: { x: 0 },
        player: null,
        felix: { x: 80, y: 550, vx: 0, vy: 0, facing: 1 },
        kevin: { x: 70, y: 550, w: 24, h: 44, facing: 1, vx: 0, vy: 0, nearBoost: false },
        particles: [],
        felixSenseTimer: 0,
        felixHintTimer: 0,
        felixHintCooldownTimer: 0,
        felixHintTarget: null,
        felixBubbleTimer: 0,
        felixBubbleDir: 1,
        shakeTime: 0,
        inWindGust: false,
        windWarning: false,
        puzzleSolved: false,
        checkpoint: { x: 90, y: 540 },
        invulnTimer: 0,
        footstepTimer: 0,
        warmth: 100,
        hasKevin: false,
        lanternDir: 1
      };

      this.dialogueQueue = [];
      this.dialogueIdx = 0;
      this.dialogueOnComplete = null;
      this.dialogueLeftState = { id: 'mila', expr: 'neutral' };
      this.dialogueRightState = { id: 'alistair', expr: 'neutral' };
      this.dlgFullText = '';
      this.dlgVisibleChars = 0;
      this.dlgCharAccum = 0;
      this.dlgPauseTimer = 0;
      this.dlgBlipCounter = 0;
      this.dlgIsTyping = false;
      this.dlgCurrentSpeakerId = 'mila';
      this.dlgCurrentExpr = 'neutral';
      this.dlgActiveSide = 'right';
      this.dlgMouthFrame = 0;
      this.dlgLipTimer = 0;
      this.dlgRenderedLeftMouth = 0;
      this.dlgRenderedRightMouth = 0;
      this.closeDialogueVisuals();
      this.lastDialogueAdvance = 0;
      this.seenTriggers = new Set();
      this.transitionTimers = [];
      this.levelEntrySnapshot = null;

      this.bindUI();
      this.bindAdminUI();
      this.bindInput();
      this.initSaveButtonSprite();
      this.initCustomLinkButton();
      this.initAdminShortcutButton();
      this.initEndingImages();
      this.setDifficulty('normal');
      this.loadSettings();
      i18n.setLanguage(this.settings.language);
      this.syncKeybindingsUI();
      this.syncCustomLinkButtonLabels();
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-admin-unlocked', this.adminUnlocked ? 'true' : 'false');
      }
      this.syncAdminShortcutVisibility();
      this.refreshContinueButton();
      if (achievements) achievements.renderPanel();
      this.renderInventoryBar();

      // Optional URL deep-link support (e.g. ?chapter=clocktower, ?puzzle=clocktower, ?preview=ending)
      const params = new URLSearchParams(window.location.search);
      const previewQuality = params.get('quality');
      if (previewQuality === 'low' || previewQuality === 'normal' || previewQuality === 'high') {
        this.setGraphicsQuality(previewQuality, true);
      }
      if (params.get('bell') === '1') {
        this.hasSilverBell = true;
        audio.setSilverBellUnlocked(true);
        this.collectInventoryItem('polar_bell', 1);
      }
      const previewDiff = params.get('difficulty');
      if (previewDiff && DIFFICULTY_PROFILES[previewDiff]) {
        this.setDifficulty(previewDiff);
        const prof = this.getDifficultyProfile();
        this.countdown = prof.startCountdown;
        this.cookies = prof.startCookies;
      }
      const previewChapter = params.get('chapter');
      const previewPuzzle = params.get('puzzle');
      const previewMode = params.get('preview');
      if (previewMode === 'ending') {
        this.countdown = 142;
        this.totalLightsRelit = 14;
        this.totalGears = 18;
        this.elMainMenu.classList.remove('visible');
        this.startEndingCinematic();
      } else if (previewMode === 'dawn' || previewMode === 'fail') {
        this.totalLightsRelit = 3;
        this.totalGears = 4;
        this.elMainMenu.classList.remove('visible');
        this.loadLevel(0, true);
        this.countdown = 0;
        this.triggerEnding(false);
      } else if (previewPuzzle && LEVEL_ORDER.includes(previewPuzzle)) {
        this.countdown = 168;
        this.totalLightsRelit = 12;
        this.totalGears = 15;
        this.elMainMenu.classList.remove('visible');
        this.seenTriggers.add('intro_' + previewPuzzle);
        this.loadLevel(LEVEL_ORDER.indexOf(previewPuzzle));
        this.mode = 'puzzle';
        this.refreshHUD(true);
        puzzles.open(
          previewPuzzle,
          () => {
            this.state.puzzleSolved = true;
            this.totalLightsRelit += 2;
            if (previewPuzzle === 'clocktower') this.triggerEnding(true);
          },
          () => {
            if (this.mode === 'puzzle') {
              this.mode = 'playing';
              this.refreshHUD(true);
            }
          }
        );
      } else if (previewChapter && LEVEL_ORDER.includes(previewChapter)) {
        this.elMainMenu.classList.remove('visible');
        if (params.get('at') === 'spire' && previewChapter === 'clocktower') {
          this.seenTriggers.add('intro_clocktower');
        }
        this.loadLevel(LEVEL_ORDER.indexOf(previewChapter));
        if (params.get('solved') === '1') {
          this.solvedPuzzles[previewChapter] = true;
          this.solvedChambers = {
            mirrorGear: true,
            keyWing: true,
            gateMaze: true,
            shadowLock: true
          };
          if (previewChapter === 'clocktower') {
            this.solvedPuzzles.workshop = true;
            this.solvedPuzzles.bazaar = true;
            this.hasKevin = true;
            this.state.hasKevin = true;
          }
          if (this.state) {
            this.state.puzzleSolved = true;
            this.state.level.lanterns.forEach((l) => { l.lit = true; });
            if (this.state.level.clockworkRoom) {
              this.state.level.roomState = this.createClockworkRoomState(this.state.level, true);
              this.savedRoomStates[this.state.level.clockworkRoom.id] = this.state.level.roomState;
            }
            this.initLevelNpcSchedules(this.state.level, true);
          }
        }
        if (params.get('at') === 'spire' && previewChapter === 'clocktower' && this.state.player) {
          this.state.player.x = 2050;
          this.state.player.y = 222;
          this.state.felix.x = 2015;
          this.state.felix.y = 252;
          this.state.kevin.x = 1995;
          this.state.kevin.y = 231;
          this.state.camera.x = Math.max(0, LEVELS.clocktower.width - 1280);
          this.state.checkpoint = { x: 2050, y: 222 };
          this.refreshHUD();
        } else if (params.get('at') === 'chamber' && this.state.player) {
          const chamberSpawns = {
            streets: { x: 2360, y: 570 },
            bazaar: { x: 2515, y: 570 },
            rooftops: { x: 2635, y: 370 },
            clocktower: { x: 605, y: 580 }
          };
          const sp = chamberSpawns[previewChapter];
          if (sp) {
            this.state.player.x = sp.x;
            this.state.player.y = sp.y;
            this.state.felix.x = sp.x - 36;
            this.state.felix.y = sp.y + 18;
            this.state.kevin.x = sp.x - 54;
            this.state.kevin.y = sp.y + 4;
            this.state.camera.x = Math.max(0, Math.min(this.state.level.width - 1280, sp.x - 420));
            this.state.checkpoint = { x: sp.x, y: sp.y };
            this.refreshHUD();
          }
        }
      }

      this.lastTime = performance.now();
      // Boot-time audio preload, viewport sizing, and automatic fullscreen attempt
      this.syncViewportScale();
      this.enterFullscreen(true);
      audio.boot();
      requestAnimationFrame((t) => this.loop(t));
    }

    bindUI() {
      // Responsive aspect-locked scaling + fullscreen state tracking
      ['resize', 'fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach((evt) => {
        const target = evt === 'resize' ? window : document;
        target.addEventListener(evt, () => {
          this.syncViewportScale();
          this.syncFullscreenUI();
        });
      });

      // Global capture-phase interaction unlock on window: unlocks audio & auto-enters fullscreen on first gesture
      const gestureEvents = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart'];
      const fsGestureEvents = new Set(['click', 'keydown', 'pointerup', 'touchstart']);
      const onFirstGesture = (e) => {
        if (e && e.target && e.target.closest && (e.target.closest('#menu-audio-pill') || e.target.closest('.social-link-btn'))) {
          return;
        }
        audio.unlockFromGesture();
        if (fsGestureEvents.has(e.type) && !this.autoFullscreenDone && !this.fullscreenUserOptOut) {
          this.enterFullscreen(true);
        }
        setTimeout(() => {
          if (audio.isUnlockedAndPlaying() && (this.autoFullscreenDone || this.fullscreenUserOptOut)) {
            gestureEvents.forEach((evt) => {
              window.removeEventListener(evt, onFirstGesture, true);
            });
          }
        }, 100);
      };
      gestureEvents.forEach((evt) => {
        window.addEventListener(evt, onFirstGesture, true);
      });

      // Consume click cleanly during Splash Screen to skip into Main Menu (without click-through)
      window.addEventListener('click', (e) => {
        if (this.mode !== 'splash') return;
        e.stopPropagation();
        this.skipSplash();
      }, true);

      document.getElementById('menu-audio-pill').addEventListener('click', (e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        audio.toggleMusicMute();
      });

      SOCIAL_LINK_BUTTONS.forEach((def) => {
        const btn = document.getElementById(def.btnId);
        if (btn) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            this.openSocialLink(def.targetUrl);
          });
        }
      });

      if (this.elBtnAdminShortcut) {
        this.elBtnAdminShortcut.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          this.toggleAdminPanel();
        });
      }

      if (this.elBtnContinue) {
        this.elBtnContinue.addEventListener('click', (e) => {
          e.currentTarget.blur();
          if (!this.autoFullscreenDone && !this.fullscreenUserOptOut) {
            this.enterFullscreen(true);
          }
          audio.playClick();
          this.continueFromSave();
        });
      }

      document.getElementById('btn-start-game').addEventListener('click', (e) => {
        e.currentTarget.blur();
        if (!this.autoFullscreenDone && !this.fullscreenUserOptOut) {
          this.enterFullscreen(true);
        }
        audio.playClick();
        this.openDifficultyModal();
      });

      if (this.elDifficulty) {
        this.elDifficulty.querySelectorAll('[data-difficulty]').forEach((cardBtn) => {
          cardBtn.addEventListener('click', (e) => {
            e.currentTarget.blur();
            const chosen = e.currentTarget.getAttribute('data-difficulty') || 'normal';
            audio.playClick();
            this.startNewGame(chosen);
          });
        });
        const bindDiffClose = (id) => {
          const el = document.getElementById(id);
          if (el) el.addEventListener('click', () => this.closeDifficultyModal());
        };
        bindDiffClose('btn-diff-back');
        bindDiffClose('btn-close-difficulty');
        this.elDifficulty.addEventListener('click', (e) => {
          if (e.target === this.elDifficulty) this.closeDifficultyModal();
        });
      }

      const btnOpenAch = document.getElementById('btn-open-achievements');
      if (btnOpenAch) {
        btnOpenAch.addEventListener('click', (e) => {
          e.currentTarget.blur();
          audio.playClick();
          this.openAchievements();
        });
      }

      document.getElementById('btn-open-settings').addEventListener('click', (e) => {
        e.currentTarget.blur();
        audio.playClick();
        this.openSettings('menu');
      });

      if (this.elBtnSaveGame) {
        this.elBtnSaveGame.addEventListener('click', (e) => {
          e.currentTarget.blur();
          this.saveProgress();
        });
      }

      document.getElementById('btn-pause-game').addEventListener('click', (e) => {
        e.currentTarget.blur();
        audio.playClick();
        if (this.mode === 'playing') this.pauseGame();
      });

      document.getElementById('btn-clue-journal').addEventListener('click', (e) => {
        e.currentTarget.blur();
        if ((this.mode === 'playing' || this.mode === 'paused') && this.state.level) {
          if (this.mode === 'paused') this.resumeGame();
          this.triggerNoteShortcut();
        }
      });

      if (this.elBtnHudFelix) {
        this.elBtnHudFelix.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (this.mode === 'playing' && this.state.level) {
            this.triggerFelixSense();
          }
        });
      }

      if (this.elBtnHudNote) {
        this.elBtnHudNote.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (this.mode === 'playing' && this.state.level) {
            this.triggerNoteShortcut();
          }
        });
      }

      if (this.elBtnFelixHint) {
        this.elBtnFelixHint.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (this.mode === 'playing' && this.state.level) {
            this.triggerFelixHint();
          }
        });
      }

      if (this.elBtnFelixChat) {
        this.elBtnFelixChat.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if ((this.mode === 'playing' || this.mode === 'paused') && this.state.level) {
            audio.playClick();
            if (this.mode === 'paused') {
              this.elPause.classList.add('hidden');
              this.mode = 'playing';
            }
            this.openFelixChat(false);
          }
        });
      }

      if (this.elBtnKevinChat) {
        this.elBtnKevinChat.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if ((this.mode === 'playing' || this.mode === 'paused') && this.state.level && this.hasKevin) {
            audio.playClick();
            if (this.mode === 'paused') {
              this.elPause.classList.add('hidden');
              this.mode = 'playing';
            }
            this.openKevinChat();
          }
        });
      }

      if (this.elPrompt) {
        this.elPrompt.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          if (this.mode === 'playing' && this.activePromptAction) {
            this.activePromptAction.run();
          }
        });
      }

      if (this.elMinimapPanel) {
        this.elMinimapPanel.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.mode === 'playing') {
            this.openWorldMap();
          } else if (this.mode === 'map') {
            this.closeWorldMap();
          }
        });
        this.elMinimapPanel.addEventListener('keydown', (e) => {
          if (e.code === 'Enter' || e.code === 'Space') {
            e.preventDefault();
            e.stopPropagation();
            if (this.mode === 'playing') this.openWorldMap();
          }
        });
      }

      if (this.elWorldMapOverlay) {
        this.elWorldMapOverlay.addEventListener('click', (e) => {
          if (this.mode === 'map') {
            e.stopPropagation();
            this.closeWorldMap();
          }
        });
      }

      if (this.elBtnCloseWorldMap) {
        this.elBtnCloseWorldMap.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.mode === 'map') {
            this.closeWorldMap();
          }
        });
      }

      if (this.elNoteOverlay) {
        this.elNoteOverlay.addEventListener('click', (e) => {
          if (this.mode !== 'note') return;
          if (performance.now() - this.noteOpenedAt < 120) return;
          e.stopPropagation();
          this.closeLetterCard();
        });
      }
      const closeNoteHandler = (e) => {
        e.stopPropagation();
        if (this.mode === 'note') {
          this.closeLetterCard();
        }
      };
      if (this.elBtnCloseNote) this.elBtnCloseNote.addEventListener('click', closeNoteHandler);
      if (this.elBtnNoteContinue) this.elBtnNoteContinue.addEventListener('click', closeNoteHandler);

      document.addEventListener('pointerdown', (e) => {
        if (this.selectedInvSlotId && !e.target.closest('#inventory-bar')) {
          this.hideInventoryTooltip(true);
        }
      });

      this.elDialogue.addEventListener('click', (e) => {
        if (this.mode !== 'dialogue') return;
        const btn = e.target.closest('button');
        if (btn) btn.blur();
        audio.init();
        this.advanceDialogue();
      });

      ['btn-close-settings', 'btn-settings-done'].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', () => this.closeSettings());
      });

      ['btn-close-achievements', 'btn-achievements-done'].forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', () => this.closeAchievements());
      });
      const btnResetAch = document.getElementById('btn-achievements-reset');
      if (btnResetAch) {
        btnResetAch.addEventListener('click', () => {
          audio.playClick();
          if (achievements) achievements.resetAll();
        });
      }

      // Settings Controls
      const masterSlider = document.getElementById('opt-master-vol');
      const musicSlider = document.getElementById('opt-music-vol');
      const sfxSlider = document.getElementById('opt-sfx-vol');

      masterSlider.addEventListener('input', () => {
        document.getElementById('val-master-vol').textContent = masterSlider.value + '%';
        audio.setVolumes({ master: Number(masterSlider.value) / 100 });
      });
      musicSlider.addEventListener('input', () => {
        document.getElementById('val-music-vol').textContent = musicSlider.value + '%';
        audio.setVolumes({ music: Number(musicSlider.value) / 100 });
      });
      sfxSlider.addEventListener('input', () => {
        document.getElementById('val-sfx-vol').textContent = sfxSlider.value + '%';
        audio.setVolumes({ sfx: Number(sfxSlider.value) / 100 });
      });

      document.getElementById('opt-quality').addEventListener('change', (e) => {
        this.setGraphicsQuality(e.target.value, true);
        this.saveSettings();
        this.syncAdminUI();
      });
      document.getElementById('opt-bloom').addEventListener('change', (e) => {
        this.settings.bloom = e.target.checked;
        this.saveSettings();
      });
      document.getElementById('opt-hints').addEventListener('change', (e) => {
        this.settings.hints = e.target.checked;
        this.saveSettings();
        this.refreshHUD();
      });
      if (this.elOptFullscreen) {
        this.elOptFullscreen.addEventListener('change', (e) => {
          if (e.target.checked) {
            this.fullscreenUserOptOut = false;
            this.enterFullscreen(false);
          } else {
            this.fullscreenUserOptOut = true;
            this.exitFullscreen();
          }
        });
      }
      document.getElementById('opt-language').addEventListener('change', (e) => {
        this.settings.language = e.target.value;
        i18n.setLanguage(this.settings.language);
        audio.updateAudioPill();
        this.syncCustomLinkButtonLabels();
        if (achievements) achievements.renderPanel();
        this.syncDifficultyBadges();
        this.refreshContinueButton();
        this.syncCustomLinkButtonLabels();
        this.renderInventoryBar();
        this.refreshHUD();
        this.syncKeybindingsUI();
        if (this.mode === 'puzzle') puzzles.updateText();
        if (this.mode === 'note' && this.activeLetter) this.renderNoteCardContent(this.activeLetter);
        if (this.mode === 'ending') this.showEndingOverlay(Boolean(this.wonFinale), true);
        this.syncAdminUI();
        this.saveSettings();
      });

      if (this.elSettingsBindingsList) {
        this.elSettingsBindingsList.addEventListener('click', (e) => {
          const cancelBtn = e.target.closest('.keybind-cancel-btn');
          if (cancelBtn) {
            e.stopPropagation();
            audio.playClick();
            this.cancelKeyRebind();
            return;
          }
          const btn = e.target.closest('.keybind-btn');
          if (!btn) return;
          btn.blur();
          const actionId = btn.getAttribute('data-bind-action');
          if (!actionId) return;
          audio.playClick();
          if (this.listeningRebindAction === actionId) {
            this.cancelKeyRebind();
          } else {
            this.startKeyRebind(actionId);
          }
        });
      }

      if (this.elBtnResetKeybinds) {
        this.elBtnResetKeybinds.addEventListener('click', (e) => {
          e.currentTarget.blur();
          audio.playClick();
          this.resetKeybindings();
        });
      }

      // Pause Quick Controls & Actions
      this.elPauseQualityBtns.forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.currentTarget.blur();
          audio.playClick();
          const q = e.currentTarget.getAttribute('data-pause-quality') || 'normal';
          this.setGraphicsQuality(q, true);
          this.saveSettings();
        });
      });
      this.elPauseDiffBtns.forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.currentTarget.blur();
          audio.playClick();
          const d = e.currentTarget.getAttribute('data-pause-diff') || 'normal';
          this.setDifficulty(d);
          this.saveProgress(true);
        });
      });
      const btnPauseMap = document.getElementById('btn-pause-map');
      if (btnPauseMap) {
        btnPauseMap.addEventListener('click', () => {
          this.elPause.classList.add('hidden');
          this.openWorldMap(true);
        });
      }
      document.getElementById('btn-resume').addEventListener('click', () => {
        audio.playClick();
        this.resumeGame();
      });
      document.getElementById('btn-pause-settings').addEventListener('click', () => {
        audio.playClick();
        this.elPause.classList.add('hidden');
        this.openSettings('paused');
      });
      document.getElementById('btn-restart-level').addEventListener('click', () => {
        audio.playClick();
        this.elPause.classList.add('hidden');
        if (this.levelEntrySnapshot) {
          this.countdown = this.levelEntrySnapshot.countdown;
          this.totalGears = this.levelEntrySnapshot.totalGears;
          this.totalKeys = this.levelEntrySnapshot.totalKeys;
          this.totalLightsRelit = this.levelEntrySnapshot.totalLightsRelit;
          this.cookies = this.levelEntrySnapshot.cookies;
          this.warmth = this.levelEntrySnapshot.warmth;
          this.hasKevin = this.levelEntrySnapshot.hasKevin;
        }
        this.loadLevel(this.currentLevelIdx);
      });
      document.getElementById('btn-quit-menu').addEventListener('click', () => {
        audio.playClick();
        this.returnToMainMenu();
      });

      if (this.elBtnSkipCinematic) {
        this.elBtnSkipCinematic.addEventListener('click', () => {
          audio.playClick();
          this.finishCinematicToCredits();
        });
      }

      if (this.elGrinchHotspot) {
        this.elGrinchHotspot.addEventListener('mouseenter', () => {
          this.grinch.hover = true;
        });
        this.elGrinchHotspot.addEventListener('mouseleave', () => {
          this.grinch.hover = false;
        });
        this.elGrinchHotspot.addEventListener('click', (e) => {
          e.stopPropagation();
          e.currentTarget.blur();
          this.triggerGrinchEasterEgg();
        });
      }
    }

    triggerGrinchEasterEgg() {
      if (this.mode !== 'menu' || this.grinch.phase !== 'idle') return;
      audio.init();
      audio.playGrinchCreep();
      this.grinch.phase = 'creep';
      this.grinch.t = 0;
      this.grinch.snatchedSoundPlayed = false;
      this.grinch.sparks = [];
      if (this.elGrinchPopup) {
        this.elGrinchPopup.classList.add('hidden');
        this.elGrinchPopup.classList.remove('fading');
      }
    }

    updateGrinchEasterEgg(dt) {
      const g = this.grinch;
      if (!g) return;

      // Update sparkle particles
      for (let i = g.sparks.length - 1; i >= 0; i--) {
        const sp = g.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 85 * dt;
        sp.life -= dt;
        if (sp.life <= 0) g.sparks.splice(i, 1);
      }

      if (g.phase === 'idle') return;
      g.t += dt;

      if (g.phase === 'creep' && g.t >= 0.85) {
        g.phase = 'grab';
        if (!g.snatchedSoundPlayed) {
          g.snatchedSoundPlayed = true;
          audio.playGrinchSnatch();
          // Burst of mischievous golden & lime-green pixel sparkles off the ornament hook!
          const cols = ['#ffd659', '#fff5bf', '#bef264', '#ff7482'];
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
            const sp = 28 + Math.random() * 48;
            g.sparks.push({
              x: 519,
              y: 218,
              vx: Math.cos(ang) * sp,
              vy: Math.sin(ang) * sp - 18,
              size: i % 3 === 0 ? 2 : 1,
              life: 0.45 + Math.random() * 0.35,
              maxLife: 0.8,
              color: cols[i % cols.length]
            });
          }
          if (this.elGrinchPopup) {
            this.elGrinchPopup.classList.remove('hidden', 'fading');
          }
          if (achievements) achievements.unlock('mean_one');
        }
      } else if (g.phase === 'grab' && g.t >= 1.12) {
        g.phase = 'retreat';
      } else if (g.phase === 'retreat' && g.t >= 1.67) {
        g.phase = 'gone';
      } else if (g.phase === 'gone') {
        if (g.t >= 3.65 && this.elGrinchPopup && !this.elGrinchPopup.classList.contains('fading')) {
          this.elGrinchPopup.classList.add('fading');
        }
        if (g.t >= 4.25) {
          if (this.elGrinchPopup) {
            this.elGrinchPopup.classList.add('hidden');
            this.elGrinchPopup.classList.remove('fading');
          }
          // Restore fresh ornament with tiny golden sparkle so players can trigger it again!
          g.phase = 'idle';
          g.t = 0;
          for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            g.sparks.push({
              x: 519,
              y: 218,
              vx: Math.cos(ang) * 24,
              vy: Math.sin(ang) * 24 - 10,
              size: 1,
              life: 0.4,
              maxLife: 0.4,
              color: '#fff5bf'
            });
          }
        }
      }
    }

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (this.listeningRebindAction && this.elSettings && !this.elSettings.classList.contains('hidden')) {
          e.preventDefault();
          e.stopPropagation();
          if (e.repeat) return;
          this.keys = {};
          this.justPressed = {};
          if (e.code === 'Escape') {
            this.cancelKeyRebind();
            return;
          }
          if (e.code && e.code !== 'Unidentified' && e.code !== 'Dead') {
            this.commitKeyRebind(e.code);
          }
          return;
        }

        if (!this.keys[e.code]) {
          this.justPressed[e.code] = true;
        }
        this.keys[e.code] = true;

        if (this.mode === 'splash') {
          this.skipSplash();
          return;
        }

        if (this.elAdmin && !this.elAdmin.classList.contains('hidden')) {
          if (e.code === 'Escape') {
            e.preventDefault();
            this.closeAdminPanel();
          }
          return;
        }

        if (this.mode === 'menu') {
          const noModalOpen = (
            (!this.elSettings || this.elSettings.classList.contains('hidden')) &&
            (!this.elDifficulty || this.elDifficulty.classList.contains('hidden')) &&
            (!this.elAchievements || this.elAchievements.classList.contains('hidden'))
          );
          if (noModalOpen) {
            let digit = null;
            if (/^[0-9]$/.test(e.key)) digit = e.key;
            else if (/^(Digit|Numpad)[0-9]$/.test(e.code)) digit = e.code.slice(-1);

            if (digit !== null) {
              const nowMs = performance.now();
              if (nowMs - this.adminCodeLastAt > 5000) this.adminCodeBuffer = '';
              this.adminCodeLastAt = nowMs;
              this.adminCodeBuffer += digit;
              while (this.adminCodeBuffer.length > 0 && !ADMIN_SEQUENCE.startsWith(this.adminCodeBuffer)) {
                this.adminCodeBuffer = this.adminCodeBuffer.slice(1);
              }
              if (this.adminCodeBuffer === ADMIN_SEQUENCE) {
                this.adminCodeBuffer = '';
                e.preventDefault();
                this.unlockAdminShortcut();
                this.openAdminPanel();
                return;
              }
            } else if (e.code === 'Escape') {
              this.adminCodeBuffer = '';
            }
          }
        }

        if (this.mode === 'note') {
          if (
            e.code === 'Escape' ||
            e.code === this.keybindings.interact ||
            e.code === this.keybindings.notes ||
            e.code === 'Enter' ||
            e.code === 'Space'
          ) {
            e.preventDefault();
            e.stopPropagation();
            if (performance.now() - this.noteOpenedAt > 80) {
              this.closeLetterCard();
            }
          }
          return;
        }

        if ((e.code === 'F5' || ((e.ctrlKey || e.metaKey) && e.code === 'KeyS')) && (this.mode === 'playing' || this.mode === 'paused')) {
          e.preventDefault();
          this.saveProgress();
          return;
        }

        if (e.code === 'KeyM' && !this.isKeyAssigned('KeyM')) {
          if (this.mode === 'map') {
            e.preventDefault();
            this.closeWorldMap();
            return;
          }
          if (this.mode === 'playing' || this.mode === 'paused') {
            e.preventDefault();
            const fromPause = this.mode === 'paused';
            if (fromPause && this.elPause) this.elPause.classList.add('hidden');
            this.openWorldMap(fromPause);
            return;
          }
        }

        if (e.code === 'Escape' || (e.code === 'KeyP' && !this.isKeyAssigned('KeyP'))) {
          if (this.mode === 'map') {
            if (e.code === 'Escape') {
              e.preventDefault();
              this.closeWorldMap();
            }
          } else if (this.mode === 'puzzle') {
            puzzles.close();
          } else if (this.mode === 'cinematic') {
            this.finishCinematicToCredits();
          } else if (this.mode === 'playing') {
            this.pauseGame();
          } else if (this.mode === 'paused') {
            this.resumeGame();
          } else if (!this.elSettings.classList.contains('hidden')) {
            this.closeSettings();
          } else if (this.elDifficulty && !this.elDifficulty.classList.contains('hidden')) {
            this.closeDifficultyModal();
          } else if (this.elAchievements && !this.elAchievements.classList.contains('hidden')) {
            this.closeAchievements();
          }
        }

        if (this.mode === 'playing' && e.code === 'KeyG' && !this.isKeyAssigned('KeyG')) {
          e.preventDefault();
          audio.playClick();
          this.openFelixChat(false);
          return;
        }

        if (
          this.mode === 'playing' &&
          ((e.code === 'KeyK' && !this.isKeyAssigned('KeyK')) || (e.code === 'KeyL' && !this.isKeyAssigned('KeyL'))) &&
          this.hasKevin
        ) {
          e.preventDefault();
          audio.playClick();
          this.openKevinChat();
          return;
        }

        if (
          this.mode === 'playing' &&
          (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') &&
          !this.isKeyAssigned(e.code)
        ) {
          const rs = this.state && this.state.level && this.state.level.roomState;
          if (rs && rs.kind === 'keyWing' && !rs.solved) {
            const keyOrder = ['tarnished', 'frosted', 'masterwork'];
            const idx = e.code === 'Digit1' ? 0 : e.code === 'Digit2' ? 1 : 2;
            const targetKey = keyOrder[idx];
            if (rs.keys && rs.keys[targetKey]) {
              rs.activeKey = targetKey;
              audio.playClick();
              this._lastKeyringRenderKey = '';
              this.renderKeyringBar();
            }
          }
        }

        if (this.mode === 'puzzle' && (e.code === this.keybindings.callFelix || (!this.isKeyAssigned('KeyF') && e.code === 'KeyF'))) {
          e.preventDefault();
          puzzles.toggleFelixHint();
        }

        if (this.mode === 'puzzle' && ((e.code === 'KeyZ' && !this.isKeyAssigned('KeyZ')) || e.code === 'Backspace')) {
          e.preventDefault();
          puzzles.stepBack();
        }

        if (this.mode === 'ending' && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
          const btns = Array.from(document.querySelectorAll('#ending-actions button'));
          if (btns.length) {
            e.preventDefault();
            const cur = btns.indexOf(document.activeElement);
            const delta = (e.code === 'ArrowLeft' || e.code === 'ArrowUp') ? -1 : 1;
            const next = cur < 0 ? 0 : (cur + delta + btns.length) % btns.length;
            btns[next].focus();
          }
          return;
        }

        if (this.mode === 'dialogue' && (e.code === this.keybindings.interact || e.code === 'Space' || e.code === 'Enter')) {
          e.preventDefault();
          this.justPressed[e.code] = false;
          audio.init();
          this.advanceDialogue();
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
      });

      // Touch buttons for tablet/phone support
      if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
        this.elTouch.classList.remove('hidden');
        if (this.elStageFrame) this.elStageFrame.classList.add('has-touch-controls');
      }
      const touchActionMap = {
        ArrowLeft: 'moveLeft',
        ArrowDown: 'moveDown',
        ArrowRight: 'moveRight',
        KeyF: 'callFelix',
        KeyE: 'interact'
      };
      this.elTouch.querySelectorAll('.touch-btn').forEach((btn) => {
        const rawCode = btn.getAttribute('data-key');
        const mappedAction = touchActionMap[rawCode];
        if (mappedAction) btn.setAttribute('data-touch-action', mappedAction);
        btn.addEventListener('touchstart', (e) => {
          e.preventDefault();
          const code = (mappedAction && this.keybindings && this.keybindings[mappedAction]) || rawCode;
          btn._pressedCode = code;
          if (this.mode === 'note' && (code === this.keybindings.interact || code === this.keybindings.notes || code === 'Space')) {
            this.closeLetterCard();
            return;
          }
          this.keys[code] = true;
          this.justPressed[code] = true;
        });
        btn.addEventListener('touchend', (e) => {
          e.preventDefault();
          const code = btn._pressedCode || (mappedAction && this.keybindings && this.keybindings[mappedAction]) || rawCode;
          this.keys[code] = false;
          btn._pressedCode = null;
        });
      });
    }

    enterMainMenuFromSplash(revealDuration = 0.65) {
      if (this.mode !== 'splash') return;
      this.mode = 'menu';
      this.splash.menuReveal = revealDuration > 0 ? 1.0 : 0;
      this.splash.menuRevealDuration = Math.max(0.1, revealDuration);
      if (this.elMainMenu) {
        this.elMainMenu.classList.add('visible');
      }
      audio.setMood('menu');
      audio.setWindIntensity(0.4);
      audio.updateAudioPill();
      this.refreshContinueButton();
      this.syncAdminShortcutVisibility();
    }

    skipSplash() {
      if (this.mode !== 'splash' || this.splash.skipped) return;
      this.splash.skipped = true;
      audio.init();
      this.enterMainMenuFromSplash(0.4);
    }

    updateSplash(dt) {
      const s = this.splash;
      // Wait briefly for splash image decode before starting fade-in timer (capped at 0.5s)
      if (!this.renderer.splashLoaded && !this.renderer.splashFailed && s.waitElapsed === undefined) {
        s.waitElapsed = 0;
      }
      if (!this.renderer.splashLoaded && !this.renderer.splashFailed && s.waitElapsed < 0.5) {
        s.waitElapsed += dt;
        s.alpha = 0;
        return;
      }

      s.t += dt;
      const tHoldStart = s.fadeIn;
      const tFadeOutStart = s.fadeIn + s.hold;
      const tEnd = tFadeOutStart + s.fadeOut;

      if (s.t < tHoldStart) {
        const p = s.t / s.fadeIn;
        // Smooth ease-in-out curve over 1s
        s.alpha = p * p * (3 - 2 * p);
      } else if (s.t < tFadeOutStart) {
        s.alpha = 1;
      } else if (s.t < tEnd) {
        const p = (s.t - tFadeOutStart) / s.fadeOut;
        s.alpha = 1 - p * p * (3 - 2 * p);
      } else {
        s.alpha = 0;
        this.enterMainMenuFromSplash(0.65);
      }
    }

    isFullscreen() {
      return Boolean(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
    }

    syncViewportScale() {
      if (!this.elStageFrame) return;
      const vw = Math.max(320, window.innerWidth || document.documentElement.clientWidth || 1280);
      const vh = Math.max(180, window.innerHeight || document.documentElement.clientHeight || 720);
      const targetRatio = 16 / 9;
      let stageW = vw;
      let stageH = Math.round(stageW / targetRatio);
      if (stageH > vh) {
        stageH = vh;
        stageW = Math.round(stageH * targetRatio);
      }
      this.elStageFrame.style.width = `${stageW}px`;
      this.elStageFrame.style.height = `${stageH}px`;
      if (this.renderer && this.renderer.ctx) {
        this.renderer.enforceCrisp(this.renderer.ctx);
      }
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-stage-size', `${stageW}x${stageH}`);
      }
    }

    syncFullscreenUI() {
      const fs = this.isFullscreen();
      if (fs) {
        this.autoFullscreenDone = true;
      } else if (this.autoFullscreenDone) {
        // Player exited via ESC or browser control — don't auto-re-force unless re-enabled in Settings
        this.fullscreenUserOptOut = true;
      }
      if (this.elOptFullscreen) {
        this.elOptFullscreen.checked = fs;
      }
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-fullscreen', fs ? 'true' : 'false');
      }
    }

    enterFullscreen(isAuto = false) {
      if (isAuto && (this.autoFullscreenDone || this.fullscreenUserOptOut)) return;
      if (this.isFullscreen()) {
        this.syncFullscreenUI();
        return;
      }
      const root = document.documentElement;
      const req =
        root.requestFullscreen ||
        root.webkitRequestFullscreen ||
        root.mozRequestFullScreen ||
        root.msRequestFullscreen;

      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-fullscreen-attempted', 'true');
      }
      if (!req) {
        this.syncFullscreenUI();
        return;
      }
      try {
        const res = req.call(root);
        if (res && typeof res.then === 'function') {
          res
            .then(() => {
              this.autoFullscreenDone = true;
              this.syncViewportScale();
              this.syncFullscreenUI();
            })
            .catch(() => {
              this.syncFullscreenUI();
            });
        } else {
          this.syncViewportScale();
          this.syncFullscreenUI();
        }
      } catch (e) {
        this.syncFullscreenUI();
      }
    }

    exitFullscreen() {
      if (!this.isFullscreen()) {
        this.syncFullscreenUI();
        return;
      }
      const ex =
        document.exitFullscreen ||
        document.webkitExitFullscreen ||
        document.mozCancelFullScreen ||
        document.msExitFullscreen;
      if (!ex) return;
      try {
        const res = ex.call(document);
        if (res && typeof res.then === 'function') {
          res.then(() => this.syncFullscreenUI()).catch(() => this.syncFullscreenUI());
        } else {
          this.syncFullscreenUI();
        }
      } catch (e) {
        this.syncFullscreenUI();
      }
    }

    normalizeGraphicsQuality(val) {
      if (val === 'low' || val === 'normal' || val === 'high') return val;
      if (val === 'medium') return 'normal';
      return 'normal';
    }

    setGraphicsQuality(val, syncBloom = true) {
      const q = this.normalizeGraphicsQuality(val);
      this.settings.quality = q;
      const optQuality = this.elOptQuality || document.getElementById('opt-quality');
      if (optQuality) optQuality.value = q;
      const optBloom = this.elOptBloom || document.getElementById('opt-bloom');
      if (syncBloom) {
        this.settings.bloom = q !== 'low';
      }
      if (q === 'low') {
        this.settings.bloom = false;
      }
      if (optBloom) {
        optBloom.checked = Boolean(this.settings.bloom && q !== 'low');
        optBloom.disabled = q === 'low';
      }
      this.elPauseQualityBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-pause-quality') === q);
      });
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-graphics-quality', q);
      }
    }

    loadSettings() {
      let parsed = null;
      try {
        if (global.localStorage) {
          const raw = global.localStorage.getItem(SETTINGS_STORAGE_KEY);
          if (raw) parsed = JSON.parse(raw);
        }
      } catch (e) {
        parsed = null;
      }

      const quality = this.normalizeGraphicsQuality(parsed && parsed.quality);
      const bloom = parsed && typeof parsed.bloom === 'boolean' ? parsed.bloom : quality !== 'low';
      const hints = parsed && typeof parsed.hints === 'boolean' ? parsed.hints : true;
      const language = parsed && (parsed.language === 'tr' || parsed.language === 'en') ? parsed.language : 'en';

      this.settings.bloom = quality === 'low' ? false : bloom;
      this.settings.hints = hints;
      this.settings.language = language;
      this.keybindings = this.sanitizeKeybindings(parsed && parsed.keybindings);
      this.setGraphicsQuality(quality, false);

      const optHints = document.getElementById('opt-hints');
      if (optHints) optHints.checked = hints;
      const optLang = document.getElementById('opt-language');
      if (optLang) optLang.value = language;
      this.syncKeybindingsUI();
    }

    saveSettings() {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({
            quality: this.settings.quality,
            bloom: this.settings.bloom,
            hints: this.settings.hints,
            language: this.settings.language,
            keybindings: this.sanitizeKeybindings(this.keybindings)
          }));
        }
      } catch (e) {
        // Ignore storage restrictions cleanly
      }
    }

    sanitizeKeybindings(raw) {
      const result = { ...DEFAULT_KEYBINDINGS };
      const used = new Set();
      if (raw && typeof raw === 'object') {
        for (const def of KEYBIND_ACTIONS) {
          const val = raw[def.id];
          if (typeof val === 'string' && val.length > 0 && !RESERVED_SYSTEM_KEYS.has(val) && !used.has(val)) {
            result[def.id] = val;
            used.add(val);
          } else {
            result[def.id] = null;
          }
        }
        const safeFallbacks = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'KeyE', 'KeyF', 'KeyN', 'KeyQ', 'KeyR', 'KeyT', 'KeyV', 'KeyB'];
        for (const def of KEYBIND_ACTIONS) {
          if (result[def.id]) continue;
          const pref = DEFAULT_KEYBINDINGS[def.id];
          if (!used.has(pref)) {
            result[def.id] = pref;
            used.add(pref);
          } else {
            const alt = safeFallbacks.find((k) => !used.has(k) && !RESERVED_SYSTEM_KEYS.has(k)) || pref;
            result[def.id] = alt;
            used.add(alt);
          }
        }
      }
      return result;
    }

    formatKeyCodeLabel(code) {
      if (!code || typeof code !== 'string') return '?';
      if (code.startsWith('Key') && code.length === 4) return code.slice(3);
      if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
      if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
      const map = {
        ArrowUp: 'Up',
        ArrowDown: 'Down',
        ArrowLeft: 'Left',
        ArrowRight: 'Right',
        BracketLeft: '[',
        BracketRight: ']',
        Backslash: '\\',
        Semicolon: ';',
        Quote: "'",
        Comma: ',',
        Period: '.',
        Slash: '/',
        Minus: '-',
        Equal: '=',
        Backquote: '`',
        Space: 'Space',
        Enter: 'Enter',
        Backspace: 'Bksp'
      };
      return map[code] || code;
    }

    getKeyLabel(actionId) {
      const code = (this.keybindings && this.keybindings[actionId]) || DEFAULT_KEYBINDINGS[actionId] || 'KeyE';
      return this.formatKeyCodeLabel(code);
    }

    getAssignedAction(code, excludeAction = null) {
      for (const def of KEYBIND_ACTIONS) {
        if (def.id === excludeAction) continue;
        if (this.keybindings && this.keybindings[def.id] === code) return def.id;
      }
      return null;
    }

    isKeyAssigned(code) {
      return Boolean(this.getAssignedAction(code));
    }

    showKeybindStatus(text, isError = false) {
      if (!this.elSettingsBindingsMsg) return;
      if (this.rebindMsgTimer) {
        clearTimeout(this.rebindMsgTimer);
        this.rebindMsgTimer = null;
      }
      if (!text) {
        this.elSettingsBindingsMsg.textContent = '';
        this.elSettingsBindingsMsg.classList.add('hidden');
        this.elSettingsBindingsMsg.classList.remove('is-error');
        return;
      }
      this.elSettingsBindingsMsg.textContent = text;
      this.elSettingsBindingsMsg.classList.toggle('is-error', Boolean(isError));
      this.elSettingsBindingsMsg.classList.remove('hidden');
      this.rebindMsgTimer = setTimeout(() => {
        this.rebindMsgTimer = null;
        if (this.elSettingsBindingsMsg) {
          this.elSettingsBindingsMsg.classList.add('hidden');
        }
      }, 3200);
    }

    renderKeybindingsSettings() {
      const container = this.elSettingsBindingsList;
      if (!container) return;
      const frag = document.createDocumentFragment();
      for (const def of KEYBIND_ACTIONS) {
        const row = document.createElement('div');
        row.className = 'keybind-row';

        const label = document.createElement('span');
        label.className = 'keybind-label';
        label.textContent = i18n.t(def.labelKey);
        row.appendChild(label);

        const actions = document.createElement('div');
        actions.className = 'keybind-actions';

        const isListening = this.listeningRebindAction === def.id;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = isListening ? 'keybind-btn is-listening' : 'keybind-btn';
        btn.setAttribute('data-bind-action', def.id);
        btn.setAttribute('data-bound-code', (this.keybindings && this.keybindings[def.id]) || DEFAULT_KEYBINDINGS[def.id]);
        btn.setAttribute('aria-pressed', isListening ? 'true' : 'false');
        btn.textContent = isListening ? i18n.t('settings.rebindPress') : `[${this.getKeyLabel(def.id)}]`;
        actions.appendChild(btn);

        if (isListening) {
          const cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'keybind-cancel-btn';
          cancelBtn.setAttribute('aria-label', i18n.t('settings.rebindCancel'));
          cancelBtn.textContent = i18n.t('settings.rebindCancel');
          actions.appendChild(cancelBtn);
        }

        row.appendChild(actions);
        frag.appendChild(row);
      }
      container.replaceChildren(frag);
    }

    syncKeybindingsUI() {
      const up = this.getKeyLabel('moveUp');
      const down = this.getKeyLabel('moveDown');
      const left = this.getKeyLabel('moveLeft');
      const right = this.getKeyLabel('moveRight');
      const act = this.getKeyLabel('interact');
      const felix = this.getKeyLabel('callFelix');
      const notes = this.getKeyLabel('notes');

      if (this.elBtnHudFelix) {
        const kbd = this.elBtnHudFelix.querySelector('kbd');
        if (kbd) kbd.textContent = felix;
        this.elBtnHudFelix.title = `Felix Glow [${felix}]`;
        this.elBtnHudFelix.setAttribute('aria-label', `Felix Starlight Sense [${felix}]`);
      }
      if (this.elBtnHudNote) {
        const kbd = this.elBtnHudNote.querySelector('kbd');
        if (kbd) kbd.textContent = notes;
        this.elBtnHudNote.title = `Notes & Clue [${notes}]`;
        this.elBtnHudNote.setAttribute('aria-label', `Notes & Clue [${notes}]`);
      }
      const btnDlgNext = document.getElementById('btn-dialogue-next');
      if (btnDlgNext) {
        const kbd = btnDlgNext.querySelector('kbd');
        if (kbd) kbd.textContent = `${act} / Space`;
      }
      const felixCompKey = document.querySelector('#companion-felix-badge .comp-key');
      if (felixCompKey) {
        felixCompKey.textContent = i18n.t('hud.felixKey').replace(/^\[[^\]]+\]/, `[${felix}]`);
      }
      const noteCompKey = document.querySelector('#btn-clue-journal .comp-key');
      if (noteCompKey) {
        noteCompKey.textContent = `[${notes}]`;
      }
      const puzzleFelixSpan = document.querySelector('#btn-puzzle-felix [data-i18n="puzzle.felixHint"]');
      if (puzzleFelixSpan) {
        puzzleFelixSpan.textContent = i18n.t('puzzle.felixHint').replace(/\[[^\]]+\]/, `[${felix}]`);
      }
      const menuHint = document.querySelector('.menu-controls-hint');
      if (menuHint) {
        menuHint.textContent = i18n.t('menu.controlsHintTpl', { up, down, left, right, act, felix, notes });
      }
      const pauseStrip = document.querySelector('.pause-controls-strip');
      if (pauseStrip) {
        pauseStrip.textContent = i18n.t('pause.controlsTpl', { up, down, left, right, act, felix, notes });
      }
      if (this.elTouch) {
        const touchFelix = this.elTouch.querySelector('.touch-btn[data-touch-action="callFelix"]');
        if (touchFelix) touchFelix.textContent = felix;
        const touchAct = this.elTouch.querySelector('.touch-btn[data-touch-action="interact"]');
        if (touchAct) touchAct.textContent = act;
      }

      this.renderKeybindingsSettings();
    }

    startKeyRebind(actionId) {
      if (!KEYBIND_ACTIONS.some((a) => a.id === actionId)) return;
      this.listeningRebindAction = actionId;
      this.showKeybindStatus('');
      this.renderKeybindingsSettings();
    }

    cancelKeyRebind(silent = false) {
      const wasListening = Boolean(this.listeningRebindAction);
      this.listeningRebindAction = null;
      this.renderKeybindingsSettings();
      if (!silent && wasListening) {
        this.showKeybindStatus(i18n.t('settings.rebindCancelled'), false);
      } else if (silent) {
        this.showKeybindStatus('');
      }
    }

    commitKeyRebind(code) {
      const actionId = this.listeningRebindAction;
      if (!actionId) return;
      const keyLabel = this.formatKeyCodeLabel(code);

      if (RESERVED_SYSTEM_KEYS.has(code)) {
        audio.playDullClink();
        this.listeningRebindAction = null;
        this.renderKeybindingsSettings();
        this.showKeybindStatus(i18n.t('settings.rebindReserved', { key: keyLabel }), true);
        return;
      }

      const conflictAction = this.getAssignedAction(code, actionId);
      if (conflictAction) {
        audio.playDullClink();
        this.listeningRebindAction = null;
        this.renderKeybindingsSettings();
        this.showKeybindStatus(
          i18n.t('settings.rebindConflict', { key: keyLabel, action: i18n.t('bind.' + conflictAction) }),
          true
        );
        return;
      }

      this.keybindings[actionId] = code;
      this.listeningRebindAction = null;
      audio.playClick();
      this.saveSettings();
      this.syncKeybindingsUI();
      this.showKeybindStatus(
        i18n.t('settings.rebindSaved', { action: i18n.t('bind.' + actionId), key: keyLabel }),
        false
      );
    }

    resetKeybindings() {
      this.listeningRebindAction = null;
      this.keybindings = { ...DEFAULT_KEYBINDINGS };
      this.saveSettings();
      this.syncKeybindingsUI();
      this.showKeybindStatus(i18n.t('settings.rebindResetDone'), false);
    }

    openSettings(returnMode) {
      this.returnModeFromSettings = returnMode;
      this.listeningRebindAction = null;
      this.showKeybindStatus('');
      this.syncFullscreenUI();
      this.syncDifficultyBadges();
      this.syncKeybindingsUI();
      this.elSettings.classList.remove('hidden');
      this.syncAdminShortcutVisibility();
    }

    getDifficultyProfile(diffId = this.difficulty) {
      return DIFFICULTY_PROFILES[diffId] || DIFFICULTY_PROFILES.normal;
    }

    getDifficultyDisplayText(diffId = this.difficulty) {
      const prof = this.getDifficultyProfile(diffId);
      return `${i18n.t(prof.nameKey)} · ${i18n.t(prof.rankKey)}`;
    }

    setDifficulty(diffId) {
      const validId = DIFFICULTY_PROFILES[diffId] ? diffId : 'normal';
      this.difficulty = validId;
      puzzles.setDifficulty(validId);
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-difficulty', validId);
      }
      this.elPauseDiffBtns.forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-pause-diff') === validId);
      });
      this.syncDifficultyBadges();
    }

    syncDifficultyBadges() {
      const label = `${i18n.t('diff.badgePrefix')}: ${this.getDifficultyDisplayText()}`;
      if (this.elPauseDiffBadge) {
        this.elPauseDiffBadge.textContent = label;
        this.elPauseDiffBadge.setAttribute('data-diff', this.difficulty);
      }
      if (this.elSettingsDiffBadge) {
        this.elSettingsDiffBadge.textContent = label;
        this.elSettingsDiffBadge.setAttribute('data-diff', this.difficulty);
        this.elSettingsDiffBadge.classList.toggle('hidden', this.mode === 'menu' && !this.state.level);
      }
    }

    openDifficultyModal() {
      if (!this.elDifficulty || this.mode === 'transition') return;
      this.elDifficulty.classList.remove('hidden');
      this.syncAdminShortcutVisibility();
    }

    closeDifficultyModal(silent = false) {
      if (!silent) audio.playClick();
      if (this.elDifficulty) {
        this.elDifficulty.classList.add('hidden');
      }
      this.syncAdminShortcutVisibility();
    }

    closeSettings() {
      this.cancelKeyRebind(true);
      audio.playClick();
      this.saveSettings();
      this.elSettings.classList.add('hidden');
      if (this.returnModeFromSettings === 'paused') {
        this.pauseGame();
      }
      this.syncAdminShortcutVisibility();
    }

    openAchievements() {
      if (achievements) achievements.renderPanel();
      if (this.elAchievements) this.elAchievements.classList.remove('hidden');
      this.syncAdminShortcutVisibility();
    }

    closeAchievements() {
      audio.playClick();
      if (this.elAchievements) this.elAchievements.classList.add('hidden');
      this.syncAdminShortcutVisibility();
    }

    getWorldMapContextState() {
      const litCount = (this.state && this.state.level && this.state.level.lanterns)
        ? this.state.level.lanterns.filter((l) => l.lit).length
        : 0;
      const mergedSolved = Object.assign({}, this.solvedPuzzles);
      if (this.state && this.state.level && this.state.puzzleSolved) {
        mergedSolved[this.state.level.id] = true;
      }
      return {
        state: this.state,
        currentLevelIdx: this.currentLevelIdx,
        solvedPuzzles: mergedSolved,
        solvedChambers: { ...this.solvedChambers },
        hasKevin: Boolean(this.hasKevin || (this.state && this.state.hasKevin)),
        litCount,
        getNpcRoute: (lvlId, npc, solvedMap, activeLit, hasKevinFlag) =>
          this.getNpcScheduleRoute(lvlId, npc, solvedMap, activeLit, hasKevinFlag)
      };
    }

    openWorldMap(fromPause = false) {
      const canOpen = this.mode === 'playing' || (fromPause && this.mode === 'paused');
      if (!canOpen || !this.state || !this.state.level) return;
      this.returnPauseFromMap = Boolean(fromPause && this.mode === 'paused');
      audio.playClick();
      this.mode = 'map';
      this.keys = {};
      if (this.state.player) {
        this.state.player.vx = 0;
      }
      if (this.elWorldMapSubtitle && this.state.level) {
        this.elWorldMapSubtitle.textContent = i18n.t('map.currentLoc', {
          name: i18n.t(this.state.level.nameKey)
        });
      }
      if (this.elWorldMapCanvas) {
        this.renderer.renderExpandedWorldMap(this.elWorldMapCanvas, this.getWorldMapContextState());
      }
      if (this.elWorldMapOverlay) {
        this.elWorldMapOverlay.classList.add('is-open');
        this.elWorldMapOverlay.setAttribute('aria-hidden', 'false');
      }
      this.refreshHUD(true);
    }

    closeWorldMap(silent = false) {
      if (!silent) audio.playClick();
      if (this.elWorldMapOverlay) {
        this.elWorldMapOverlay.classList.remove('is-open');
        this.elWorldMapOverlay.setAttribute('aria-hidden', 'true');
      }
      if (this.mode === 'map') {
        if (this.returnPauseFromMap) {
          this.returnPauseFromMap = false;
          this.mode = 'paused';
          if (this.elPause) this.elPause.classList.remove('hidden');
        } else {
          this.mode = 'playing';
        }
      }
      this.refreshHUD(true);
    }

    syncCollectedLettersAttr() {
      if (this.elGameShell) {
        const list = Array.from(this.collectedLetters || []);
        this.elGameShell.setAttribute('data-collected-letters', list.join(','));
        this.elGameShell.setAttribute('data-collected-letters-count', String(list.length));
      }
    }

    renderNoteCardContent(letter) {
      if (!letter) return;
      const isPostcard = letter.kind === 'postcard';
      const key = letter.noteKey;
      const total = Math.max(1, this.totalNotesCount || 5);
      const count = Math.min(total, this.collectedLetters ? this.collectedLetters.size : 1);

      if (this.elNotePanel) {
        this.elNotePanel.setAttribute('data-kind', isPostcard ? 'postcard' : 'letter');
      }
      if (this.elNoteBadge) {
        this.elNoteBadge.textContent = i18n.t(isPostcard ? 'note.badge.postcard' : 'note.badge.letter');
      }
      if (this.elNoteStamp) {
        this.elNoteStamp.textContent = i18n.t(`note.${key}.stamp`);
      }
      if (this.elNoteTitle) {
        this.elNoteTitle.textContent = i18n.t(`note.${key}.title`);
      }
      if (this.elNoteFrom) {
        this.elNoteFrom.textContent = i18n.t(`note.${key}.from`);
      }
      if (this.elNoteTo) {
        this.elNoteTo.textContent = i18n.t(`note.${key}.to`);
      }
      if (this.elNoteBody) {
        this.elNoteBody.textContent = i18n.t(`note.${key}.body`);
      }
      if (this.elNoteProgress) {
        this.elNoteProgress.textContent = i18n.t('note.progress', { n: count, total });
      }
      if (this.elNoteIconCanvas && this.renderer && this.renderer.sprites) {
        const ctx = this.elNoteIconCanvas.getContext('2d');
        const sprKey = isPostcard ? 'postcard_card1' : 'letter_env1';
        const spr = this.renderer.sprites.get(sprKey, 1);
        if (ctx && spr) {
          this.applyCrisp(ctx);
          ctx.clearRect(0, 0, this.elNoteIconCanvas.width, this.elNoteIconCanvas.height);
          ctx.drawImage(spr, 0, 0, this.elNoteIconCanvas.width, this.elNoteIconCanvas.height);
        }
      }
    }

    collectAndOpenLetter(letter) {
      if (!letter) return;
      letter.collected = true;
      if (!this.collectedLetters) this.collectedLetters = new Set();
      this.collectedLetters.add(letter.id);
      this.syncCollectedLettersAttr();
      audio.playLetterChime();
      this.spawnParticles(letter.x, letter.y - 16, letter.kind === 'postcard' ? '#bae6fd' : '#ffd659', 22, 130);
      this.openLetterCard(letter);
    }

    applyCrisp(ctx) {
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.webkitImageSmoothingEnabled = false;
      ctx.mozImageSmoothingEnabled = false;
      ctx.msImageSmoothingEnabled = false;
    }

    setGameplayOverlaysVisible(visible) {
      const hide = !visible;
      if (this._hudCache) this._hudCache.isPlaying = Boolean(visible);
      if (this.elHud) this.elHud.classList.toggle('hidden', hide);
      if (this.elInventoryBar) this.elInventoryBar.classList.toggle('hidden', hide);
      if (this.elMinimapPanel) this.elMinimapPanel.classList.toggle('hidden', hide);
      if (hide) {
        this.hideInventoryTooltip(true);
        if (this.elKeyringBar) this.elKeyringBar.classList.add('hidden');
        if (this.elPrompt) this.elPrompt.classList.add('hidden');
      }
      if (this.elObjBanner) this.elObjBanner.classList.add('hidden');
      this.syncAdminShortcutVisibility();
    }

    openLetterCard(letter) {
      if (!letter) return;
      this.activeLetter = letter;
      this.mode = 'note';
      this.noteOpenedAt = performance.now();
      this.keys = {};
      if (this.state && this.state.player) {
        this.state.player.vx = 0;
      }
      this.renderNoteCardContent(letter);
      this.setGameplayOverlaysVisible(false);
      if (this.elNoteOverlay) {
        this.elNoteOverlay.classList.add('is-open');
        this.elNoteOverlay.setAttribute('aria-hidden', 'false');
      }
      this.refreshHUD();
    }

    closeLetterCard(silent = false) {
      if (this.elNoteOverlay) {
        this.elNoteOverlay.classList.remove('is-open');
        this.elNoteOverlay.setAttribute('aria-hidden', 'true');
      }
      this.activeLetter = null;
      this.keys = {};
      this.justPressed = {};
      if (this.mode === 'note') {
        this.mode = 'playing';
        if (!silent) audio.playClick();
      }
      this.refreshHUD(true);
    }

    pauseGame() {
      this.mode = 'paused';
      this.syncDifficultyBadges();
      this.elPause.classList.remove('hidden');
      this.refreshHUD(true);
    }

    resumeGame() {
      this.elPause.classList.add('hidden');
      this.keys = {};
      this.justPressed = {};
      this.mode = 'playing';
      this.refreshHUD(true);
    }

    clearAutoReturn() {
      if (this.autoReturnTimer) {
        clearTimeout(this.autoReturnTimer);
        this.autoReturnTimer = null;
      }
      if (this.autoReturnInterval) {
        clearInterval(this.autoReturnInterval);
        this.autoReturnInterval = null;
      }
      if (this.elAutoReturn) {
        this.elAutoReturn.classList.add('hidden');
        this.elAutoReturn.textContent = '';
      }
    }

    resetCampaignState() {
      this.clearAutoReturn();
      this.countdown = 360;
      this.totalGears = 0;
      this.totalKeys = 0;
      this.totalLightsRelit = 0;
      this.cookies = 1;
      this.warmth = 100;
      this.hasKevin = false;
      this.hasSilverBell = false;
      this.solvedPuzzles = {};
      this.solvedChambers = {};
      this.savedRoomStates = {};
      this.dialogueFlags = {};
      this.collectedLetters = new Set();
      this._lastKeyringRenderKey = '';
      if (this.elKeyringBar) this.elKeyringBar.classList.add('hidden');
      this.activeLetter = null;
      this.syncCollectedLettersAttr();
      this.closeLetterCard(true);
      this.activePromptAction = null;
      this.activeDialogueNpc = null;
      this.syncDialogueFlagsAttr();
      this.inventory = this.createEmptyInventory();
      this.hideInventoryTooltip(true);
      this.renderInventoryBar();
      if (this.elInventoryBar) this.elInventoryBar.classList.add('hidden');
      audio.setSilverBellUnlocked(false);
      if (this.polarPopupTimer) {
        clearTimeout(this.polarPopupTimer);
        this.polarPopupTimer = null;
      }
      if (this.elPolarPopup) {
        this.elPolarPopup.classList.add('hidden');
      }
      this.wonFinale = false;
      this.currentLevelIdx = 0;
      this.seenTriggers.clear();
      this.levelEntrySnapshot = null;
      this.dialogueQueue = [];
      this.dialogueIdx = 0;
      this.dialogueOnComplete = null;
      this.dialogueLeftState = { id: 'mila', expr: 'neutral' };
      this.dialogueRightState = { id: 'alistair', expr: 'neutral' };
      this.dlgFullText = '';
      this.dlgVisibleChars = 0;
      this.dlgCharAccum = 0;
      this.dlgPauseTimer = 0;
      this.dlgBlipCounter = 0;
      this.dlgIsTyping = false;
      this.dlgCurrentSpeakerId = 'mila';
      this.dlgCurrentExpr = 'neutral';
      this.dlgActiveSide = 'right';
      this.dlgMouthFrame = 0;
      this.dlgLipTimer = 0;
      this.dlgRenderedLeftMouth = 0;
      this.dlgRenderedRightMouth = 0;
      this.closeDialogueVisuals();
      this.closeWorldMap(true);
      this.cinematic = null;
      this.keys = {};
      this.justPressed = {};

      this.grinch.phase = 'idle';
      this.grinch.t = 0;
      this.grinch.hover = false;
      this.grinch.snatchedSoundPlayed = false;
      this.grinch.sparks = [];
      if (this.elGrinchPopup) {
        this.elGrinchPopup.classList.add('hidden');
        this.elGrinchPopup.classList.remove('fading');
      }

      this.state = {
        time: 0,
        level: null,
        camera: { x: 0 },
        player: null,
        felix: { x: 80, y: 550, vx: 0, vy: 0, facing: 1 },
        kevin: { x: 70, y: 550, w: 24, h: 44, facing: 1, vx: 0, vy: 0, nearBoost: false },
        particles: [],
        felixSenseTimer: 0,
        felixHintTimer: 0,
        felixHintCooldownTimer: 0,
        felixHintTarget: null,
        felixBubbleTimer: 0,
        felixBubbleDir: 1,
        shakeTime: 0,
        inWindGust: false,
        windWarning: false,
        puzzleSolved: false,
        checkpoint: { x: 90, y: 540 },
        invulnTimer: 0,
        footstepTimer: 0,
        warmth: 100,
        hasKevin: false,
        lanternDir: 1
      };

      const toasts = document.getElementById('toast-container');
      if (toasts) toasts.innerHTML = '';

      puzzles.resetAllProgress();
    }

    returnToMainMenu() {
      if (this.mode === 'transition') return;
      this.clearAutoReturn();
      this.elPause.classList.add('hidden');
      this.elEnding.classList.add('hidden');
      this.closeDialogueVisuals();
      if (this.elCinematicHud) this.elCinematicHud.classList.add('hidden');
      if (!puzzles.overlay.classList.contains('hidden')) puzzles.close();
      audio.transitionToTrack('menu', 520, 480);
      this.transitionTo(i18n.t('menu.tagline'), () => {
        this.resetCampaignState();
        this.mode = 'menu';
        this.setGameplayOverlaysVisible(false);
        this.elMainMenu.classList.add('visible');
        this.refreshContinueButton();
        audio.setMood('menu');
        audio.setWindIntensity(0.4);
        audio.updateAudioPill();
        this.syncAdminShortcutVisibility();
      });
    }

    fadeToBlackAndReturnToMenu() {
      if (this.mode === 'transition') return;
      this.clearAutoReturn();
      this.transitionTimers.forEach((id) => clearTimeout(id));
      this.transitionTimers = [];
      this.mode = 'transition';
      this.syncAdminShortcutVisibility();

      audio.transitionToTrack('menu', 750, 520);
      if (this.elBlackFade) {
        this.elBlackFade.classList.add('active');
      }

      // After smooth fade-to-black completes, reset all state in background and reveal Main Menu
      const tBlack = setTimeout(() => {
        this.elPause.classList.add('hidden');
        this.elEnding.classList.add('hidden');
        this.closeDialogueVisuals();
        if (this.elCinematicHud) this.elCinematicHud.classList.add('hidden');
        this.setGameplayOverlaysVisible(false);

        this.resetCampaignState();
        this.mode = 'menu';
        this.elMainMenu.classList.add('visible');
        this.refreshContinueButton();
        audio.setMood('menu');
        audio.setWindIntensity(0.4);
        audio.updateAudioPill();
        this.syncAdminShortcutVisibility();
        if (audio.initialized && !audio.bgmMuted) {
          audio.startBgm();
        }

        const tReveal = setTimeout(() => {
          if (this.elBlackFade) {
            this.elBlackFade.classList.remove('active');
          }
        }, 160);
        this.transitionTimers.push(tReveal);
      }, 900);
      this.transitionTimers.push(tBlack);
    }

    transitionTo(subtitle, action) {
      this.transitionTimers.forEach((id) => clearTimeout(id));
      this.transitionTimers = [];
      this.mode = 'transition';
      this.syncAdminShortcutVisibility();
      this.elCurtainSub.textContent = subtitle || '';
      this.elCurtain.classList.remove('active-out');
      this.elCurtain.classList.add('active-in');

      const t1 = setTimeout(() => {
        action();
        const t2 = setTimeout(() => {
          this.elCurtain.classList.remove('active-in');
          this.elCurtain.classList.add('active-out');
        }, 260);
        this.transitionTimers.push(t2);
      }, 650);
      this.transitionTimers.push(t1);
    }

    initSaveButtonSprite() {
      const canvas = document.getElementById('save-btn-canvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        this.applyCrisp(ctx);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        if (this.elBtnSaveGame) {
          this.elBtnSaveGame.setAttribute('data-sprite-loaded', 'true');
        }
      };
      img.src = 'assets/save_icon.png';
    }

    syncCustomLinkButtonLabels() {
      SOCIAL_LINK_BUTTONS.forEach((def) => {
        const btn = document.getElementById(def.btnId);
        if (!btn) return;
        const lbl = i18n.t(def.labelKey);
        btn.setAttribute('aria-label', lbl);
        btn.setAttribute('title', lbl);
      });
      if (this.elBtnAdminShortcut) {
        const admLbl = i18n.t('menu.adminShortcutLabel');
        this.elBtnAdminShortcut.setAttribute('aria-label', admLbl);
        this.elBtnAdminShortcut.setAttribute('title', admLbl);
      }
    }

    loadAdminUnlocked() {
      try {
        if (global.localStorage) {
          return global.localStorage.getItem(ADMIN_UNLOCKED_STORAGE_KEY) === '1';
        }
      } catch (e) {
        // Ignore blocked storage contexts cleanly
      }
      return false;
    }

    unlockAdminShortcut() {
      this.adminUnlocked = true;
      try {
        if (global.localStorage) {
          global.localStorage.setItem(ADMIN_UNLOCKED_STORAGE_KEY, '1');
        }
      } catch (e) {
        // Ignore storage quota / sandbox restrictions cleanly
      }
      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-admin-unlocked', 'true');
      }
      this.syncAdminShortcutVisibility();
    }

    syncAdminShortcutVisibility() {
      if (!this.elBtnAdminShortcut) return;
      const adminOpen = Boolean(this.elAdmin && !this.elAdmin.classList.contains('hidden'));
      const blockedByModal = Boolean(
        (this.elSettings && !this.elSettings.classList.contains('hidden')) ||
        (this.elDifficulty && !this.elDifficulty.classList.contains('hidden')) ||
        (this.elAchievements && !this.elAchievements.classList.contains('hidden')) ||
        (this.elPause && !this.elPause.classList.contains('hidden')) ||
        (this.elEnding && !this.elEnding.classList.contains('hidden')) ||
        (this.elNoteOverlay && this.elNoteOverlay.classList.contains('is-open')) ||
        (this.elWorldMapOverlay && this.elWorldMapOverlay.classList.contains('is-open'))
      );
      const allowedMode = this.mode === 'menu' || this.mode === 'playing';
      const show = Boolean(this.adminUnlocked && allowedMode && !adminOpen && !blockedByModal);
      if (this._lastAdminShortcutVis !== show) {
        this._lastAdminShortcutVis = show;
        this.elBtnAdminShortcut.classList.toggle('hidden', !show);
      }
      if (this.elStageFrame) {
        this.elStageFrame.classList.toggle('is-playing', this.mode === 'playing');
      }
    }

    initAdminShortcutButton() {
      if (!this.elBtnAdminShortcut) return;
      this.syncCustomLinkButtonLabels();
      const canvas = document.getElementById('admin-shortcut-canvas');
      const fallback = document.getElementById('admin-shortcut-fallback');
      const ctx = canvas ? canvas.getContext('2d') : null;
      const showFallback = () => {
        if (canvas) canvas.classList.add('hidden');
        if (fallback) fallback.classList.remove('hidden');
        this.elBtnAdminShortcut.setAttribute('data-sprite-fallback', 'true');
      };
      if (!canvas || !ctx) {
        showFallback();
        return;
      }

      const img = new Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const targetH = 42;
          canvas.height = targetH;
          canvas.width = Math.max(20, Math.round(targetH * (img.naturalWidth / img.naturalHeight)));
          this.applyCrisp(ctx);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.classList.remove('hidden');
          if (fallback) fallback.classList.add('hidden');
          this.elBtnAdminShortcut.setAttribute('data-sprite-loaded', 'true');
          this.elBtnAdminShortcut.removeAttribute('data-sprite-fallback');
        } else {
          showFallback();
        }
      };
      img.onerror = showFallback;
      img.src = ADMIN_SHORTCUT_IMAGE;
    }

    initCustomLinkButton() {
      this.syncCustomLinkButtonLabels();
      SOCIAL_LINK_BUTTONS.forEach((def) => {
        const btn = document.getElementById(def.btnId);
        const canvas = document.getElementById(def.canvasId);
        const fallback = document.getElementById(def.fallbackId);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!btn) return;

        const showFallback = () => {
          if (canvas) canvas.classList.add('hidden');
          if (fallback) fallback.classList.remove('hidden');
          btn.setAttribute('data-sprite-fallback', 'true');
        };
        if (!canvas || !ctx) {
          showFallback();
          return;
        }

        const img = new Image();
        img.onload = () => {
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            const targetH = def.targetH || 65;
            canvas.height = targetH;
            canvas.width = Math.max(20, Math.round(targetH * (img.naturalWidth / img.naturalHeight)));
            this.applyCrisp(ctx);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            canvas.classList.remove('hidden');
            if (fallback) fallback.classList.add('hidden');
            btn.setAttribute('data-sprite-loaded', 'true');
            btn.removeAttribute('data-sprite-fallback');
          } else {
            showFallback();
          }
        };
        img.onerror = showFallback;
        img.src = def.imageSrc;
      });
    }

    openSocialLink(url) {
      audio.playClick();
      try {
        global.open(url, '_blank', 'noopener,noreferrer');
      } catch (e) {
        // Ignore popup restrictions cleanly without altering save or active game state
      }
    }

    openCustomLink() {
      this.openSocialLink(CUSTOM_LINK_TARGET_URL);
    }

    migrateLegacySaveData(data) {
      if (!data || typeof data !== 'object') return false;
      let migrated = false;

      if (data.stats && typeof data.stats === 'object' && 'hasLeo' in data.stats) {
        data.stats.hasKevin = Boolean(data.stats.hasKevin || data.stats.hasLeo);
        delete data.stats.hasLeo;
        migrated = true;
      }

      if ('leo' in data) {
        if (!data.kevin && data.leo) data.kevin = data.leo;
        delete data.leo;
        migrated = true;
      }

      if (data.dialogueFlags && typeof data.dialogueFlags === 'object') {
        const nextFlags = {};
        Object.keys(data.dialogueFlags).forEach((k) => {
          const val = data.dialogueFlags[k];
          if (k.startsWith('leo_')) {
            const newKey = 'kevin_' + k.slice(4);
            nextFlags[newKey] = Boolean(nextFlags[newKey] || val);
            migrated = true;
          } else {
            nextFlags[k] = Boolean(nextFlags[k] || val);
          }
        });
        data.dialogueFlags = nextFlags;
      }

      if (Array.isArray(data.seenTriggers)) {
        data.seenTriggers = data.seenTriggers.map((tr) => {
          if (typeof tr === 'string' && tr.toLowerCase().includes('leo')) {
            migrated = true;
            return tr.replace(/leo/gi, 'kevin');
          }
          return tr;
        });
      }

      return migrated;
    }

    getSavedProgress() {
      try {
        if (!global.localStorage) return null;
        const raw = global.localStorage.getItem(SAVE_STORAGE_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data.levelId !== 'string' || !LEVEL_ORDER.includes(data.levelId)) return null;
        if (this.migrateLegacySaveData(data)) {
          try {
            global.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
          } catch (e2) {
            // Keep working with in-memory migrated save even if write fails
          }
        }
        return data;
      } catch (e) {
        return null;
      }
    }

    refreshContinueButton() {
      if (!this.elBtnContinue) return;
      const saved = this.getSavedProgress();
      this.elBtnContinue.classList.toggle('hidden', !saved);
      if (this.elContinueSaveInfo) {
        if (saved && LEVELS[saved.levelId]) {
          const savedDiff = DIFFICULTY_PROFILES[saved.difficulty] ? saved.difficulty : 'normal';
          this.elContinueSaveInfo.textContent = `${i18n.t(LEVELS[saved.levelId].nameKey)} · ${this.getDifficultyDisplayText(savedDiff)}`;
          this.elContinueSaveInfo.classList.remove('hidden');
        } else {
          this.elContinueSaveInfo.textContent = '';
          this.elContinueSaveInfo.classList.add('hidden');
        }
      }
    }

    saveProgress(silent = false) {
      if (this.mode !== 'playing' && this.mode !== 'paused') return false;
      const st = this.state;
      const lvl = st && st.level;
      if (!st || !lvl || !st.player) return false;

      if (st.puzzleSolved) {
        this.solvedPuzzles[lvl.id] = true;
      }

      const payload = {
        version: 1,
        savedAt: Date.now(),
        difficulty: this.difficulty,
        levelId: lvl.id,
        levelIdx: this.currentLevelIdx,
        player: {
          x: Math.round(st.player.x),
          y: Math.round(st.player.y),
          facing: st.player.facing || 1,
          lanternDir: typeof st.lanternDir === 'number' ? Number(st.lanternDir.toFixed(3)) : (st.player.facing || 1)
        },
        checkpoint: {
          x: Math.round(st.checkpoint.x),
          y: Math.round(st.checkpoint.y)
        },
        stats: {
          countdown: Math.max(5, Math.round(this.countdown)),
          warmth: Math.round(st.warmth),
          cookies: this.cookies,
          totalGears: this.totalGears,
          totalKeys: this.totalKeys,
          totalLightsRelit: this.totalLightsRelit,
          hasKevin: Boolean(this.hasKevin)
        },
        solvedPuzzles: { ...this.solvedPuzzles },
        solvedChambers: { ...this.solvedChambers },
        clockworkRooms: this.collectAllRoomStatesForSave(lvl),
        dialogueFlags: { ...this.dialogueFlags },
        collectedLetters: Array.from(this.collectedLetters || []),
        discoveredClues: Array.from(puzzles.discoveredClues || []),
        seenTriggers: Array.from(this.seenTriggers || []),
        easterEggs: {
          silverBell: Boolean(this.hasSilverBell),
          polarCollected: Boolean(lvl.polarEasterEgg && lvl.polarEasterEgg.collected)
        },
        sfxOverrides: {
          silverBellActive: Boolean(audio.hasSilverBell),
          master: audio.settings.master,
          music: audio.settings.music,
          sfx: audio.settings.sfx
        },
        inventory: JSON.parse(JSON.stringify(this.inventory)),
        levelEntities: {
          collectibles: (lvl.collectibles || []).map((c) => Boolean(c.collected)),
          letters: (lvl.letters || []).map((lt) => Boolean(lt.collected)),
          lanterns: (lvl.lanterns || []).map((l) => Boolean(l.lit)),
          hiddenClues: (lvl.hiddenClues || []).map((cl) => Boolean(cl.discovered)),
          npcsHidden: (lvl.npcs || []).map((n) => Boolean(n.hidden)),
          npcsState: (lvl.npcs || []).map((n) => ({
            x: Math.round(n.x),
            y: Math.round(n.y),
            facing: n.facing || 1,
            scheduleStage: n.scheduleStage || 'initial',
            waypointIdx: n.waypointIdx || 0,
            activity: n.activity || 'idle',
            hidden: Boolean(n.hidden)
          }))
        }
      };

      try {
        if (global.localStorage) {
          global.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (e) {
        // Ignore storage restrictions cleanly
      }

      if (this.elGameShell) {
        this.elGameShell.setAttribute('data-last-save-at', String(payload.savedAt));
        this.elGameShell.setAttribute('data-last-save-level', payload.levelId);
        this.elGameShell.setAttribute('data-last-save-difficulty', payload.difficulty);
      }
      if (this.elBtnSaveGame) {
        this.elBtnSaveGame.classList.remove('just-saved');
        void this.elBtnSaveGame.offsetWidth;
        this.elBtnSaveGame.classList.add('just-saved');
        if (this.saveFlashTimer) clearTimeout(this.saveFlashTimer);
        this.saveFlashTimer = setTimeout(() => {
          if (this.elBtnSaveGame) this.elBtnSaveGame.classList.remove('just-saved');
          this.saveFlashTimer = null;
        }, 720);
      }

      this.refreshContinueButton();
      if (!silent) {
        audio.playSaveChime();
        this.showToast(i18n.t('toast.saved'), 2600);
      }
      return true;
    }

    continueFromSave() {
      if (this.mode === 'transition') return;
      const save = this.getSavedProgress();
      if (!save) {
        this.startNewGame();
        return;
      }

      const targetIdx = LEVEL_ORDER.indexOf(save.levelId);
      if (targetIdx < 0) {
        this.startNewGame();
        return;
      }

      this.resetCampaignState();
      const savedDiff = DIFFICULTY_PROFILES[save.difficulty] ? save.difficulty : 'normal';
      this.setDifficulty(savedDiff);
      audio.init();
      audio.transitionToTrack('gameplay', 520, 420);

      const stStats = save.stats || {};
      const eggs = save.easterEggs || {};
      const sfx = save.sfxOverrides || {};

      this.countdown = typeof stStats.countdown === 'number' ? stStats.countdown : 360;
      this.totalGears = typeof stStats.totalGears === 'number' ? stStats.totalGears : 0;
      this.totalKeys = typeof stStats.totalKeys === 'number' ? stStats.totalKeys : 0;
      this.totalLightsRelit = typeof stStats.totalLightsRelit === 'number' ? stStats.totalLightsRelit : 0;
      this.cookies = typeof stStats.cookies === 'number' ? stStats.cookies : 1;
      this.warmth = typeof stStats.warmth === 'number' ? stStats.warmth : 100;
      this.hasKevin = Boolean(stStats.hasKevin !== undefined ? stStats.hasKevin : stStats.hasLeo);
      this.hasSilverBell = Boolean(eggs.silverBell || sfx.silverBellActive);
      this.solvedPuzzles = save.solvedPuzzles ? { ...save.solvedPuzzles } : {};
      this.solvedChambers = save.solvedChambers ? { ...save.solvedChambers } : {};
      this.savedRoomStates = save.clockworkRooms ? JSON.parse(JSON.stringify(save.clockworkRooms)) : {};
      this.dialogueFlags = save.dialogueFlags ? { ...save.dialogueFlags } : {};
      this.collectedLetters = new Set(Array.isArray(save.collectedLetters) ? save.collectedLetters : []);
      this.syncCollectedLettersAttr();
      this.syncDialogueFlagsAttr();
      this.seenTriggers = new Set(Array.isArray(save.seenTriggers) ? save.seenTriggers : []);
      if (Array.isArray(save.discoveredClues)) {
        puzzles.discoveredClues = new Set(save.discoveredClues);
      }

      audio.setSilverBellUnlocked(Boolean(sfx.silverBellActive || eggs.silverBell));
      this.restoreInventoryFromSave(save);
      if (typeof sfx.master === 'number' || typeof sfx.music === 'number' || typeof sfx.sfx === 'number') {
        audio.setVolumes({
          master: typeof sfx.master === 'number' ? sfx.master : audio.settings.master,
          music: typeof sfx.music === 'number' ? sfx.music : audio.settings.music,
          sfx: typeof sfx.sfx === 'number' ? sfx.sfx : audio.settings.sfx
        });
        const mSlider = document.getElementById('opt-master-vol');
        const muSlider = document.getElementById('opt-music-vol');
        const sSlider = document.getElementById('opt-sfx-vol');
        if (mSlider) {
          mSlider.value = String(Math.round(audio.settings.master * 100));
          document.getElementById('val-master-vol').textContent = mSlider.value + '%';
        }
        if (muSlider) {
          muSlider.value = String(Math.round(audio.settings.music * 100));
          document.getElementById('val-music-vol').textContent = muSlider.value + '%';
        }
        if (sSlider) {
          sSlider.value = String(Math.round(audio.settings.sfx * 100));
          document.getElementById('val-sfx-vol').textContent = sSlider.value + '%';
        }
      }

      this.transitionTo(i18n.t(LEVELS[save.levelId].nameKey), () => {
        this.elMainMenu.classList.remove('visible');
        this.loadLevel(targetIdx, true);

        const st = this.state;
        const lvl = st && st.level;
        if (st && lvl) {
          if (save.player && typeof save.player.x === 'number' && typeof save.player.y === 'number') {
            st.player.x = save.player.x;
            st.player.y = save.player.y;
            st.player.facing = save.player.facing || 1;
            st.lanternDir = typeof save.player.lanternDir === 'number'
              ? save.player.lanternDir
              : st.player.facing;
            st.felix.x = st.player.x - 36;
            st.felix.y = st.player.y + 24;
            st.kevin.x = st.player.x - 54;
            st.kevin.y = st.player.y + 4;
            st.camera.x = Math.max(0, Math.min(lvl.width - 1280, st.player.x - 540));
          }
          if (save.checkpoint && typeof save.checkpoint.x === 'number') {
            st.checkpoint = { x: save.checkpoint.x, y: save.checkpoint.y };
          }
          st.warmth = this.warmth;
          st.hasKevin = this.hasKevin;
          st.puzzleSolved = Boolean(this.solvedPuzzles[lvl.id]);
          if (lvl.polarEasterEgg && eggs.polarCollected) {
            lvl.polarEasterEgg.collected = true;
          }
          const ent = save.levelEntities || {};
          if (Array.isArray(ent.collectibles)) {
            (lvl.collectibles || []).forEach((c, idx) => {
              if (ent.collectibles[idx] !== undefined) c.collected = Boolean(ent.collectibles[idx]);
            });
          }
          if (lvl.letters) {
            lvl.letters.forEach((lt, idx) => {
              if (this.collectedLetters.has(lt.id) || (Array.isArray(ent.letters) && ent.letters[idx])) {
                lt.collected = true;
                this.collectedLetters.add(lt.id);
              } else {
                lt.collected = false;
              }
            });
            this.syncCollectedLettersAttr();
          }
          if (Array.isArray(ent.lanterns)) {
            (lvl.lanterns || []).forEach((l, idx) => {
              if (ent.lanterns[idx] !== undefined) l.lit = Boolean(ent.lanterns[idx]);
            });
          }
          if (Array.isArray(ent.hiddenClues)) {
            (lvl.hiddenClues || []).forEach((cl, idx) => {
              if (ent.hiddenClues[idx] !== undefined) cl.discovered = Boolean(ent.hiddenClues[idx]);
            });
          }
          if (Array.isArray(ent.npcsHidden)) {
            (lvl.npcs || []).forEach((n, idx) => {
              if (ent.npcsHidden[idx] !== undefined) n.hidden = Boolean(ent.npcsHidden[idx]);
            });
          }
          if (Array.isArray(ent.npcsState)) {
            (lvl.npcs || []).forEach((n, idx) => {
              const savedNpc = ent.npcsState[idx];
              if (!savedNpc) return;
              if (typeof savedNpc.x === 'number') n.x = savedNpc.x;
              if (typeof savedNpc.y === 'number') n.y = savedNpc.y;
              if (typeof savedNpc.facing === 'number') n.facing = savedNpc.facing;
              if (typeof savedNpc.scheduleStage === 'string') n.scheduleStage = savedNpc.scheduleStage;
              if (typeof savedNpc.waypointIdx === 'number') n.waypointIdx = savedNpc.waypointIdx;
              if (typeof savedNpc.activity === 'string') n.activity = savedNpc.activity;
              if (savedNpc.hidden !== undefined) n.hidden = Boolean(savedNpc.hidden);
              n.vx = 0;
              n.hopY = 0;
              n.pausedForTalk = false;
            });
          } else {
            this.initLevelNpcSchedules(lvl, true);
          }
          this.syncScheduledNpcRoutesOnly(lvl);
          if (lvl.clockworkRoom) {
            const roomId = lvl.clockworkRoom.id;
            const savedRs = this.savedRoomStates && this.savedRoomStates[roomId];
            if (savedRs) {
              lvl.roomState = Object.assign(this.createClockworkRoomState(lvl, Boolean(this.solvedChambers[roomId])), savedRs);
            } else {
              lvl.roomState = this.createClockworkRoomState(lvl, Boolean(this.solvedChambers[roomId] || st.puzzleSolved));
            }
          }
          this.renderInventoryBar();
          this._lastKeyringRenderKey = '';
          this.renderKeyringBar();
          this.refreshHUD();
        }
      });
    }

    createEmptyInventory() {
      const inv = {};
      INVENTORY_ITEMS.forEach((item) => {
        inv[item.id] = { collected: false, count: 0, used: false };
      });
      return inv;
    }

    collectInventoryItem(id, amount = 1) {
      if (!this.inventory || !this.inventory[id]) return;
      const slot = this.inventory[id];
      slot.collected = true;
      slot.count = Math.max(1, (slot.count || 0) + amount);
      slot.used = false;
      this.renderInventoryBar();
    }

    markPuzzleItemsRepaired() {
      if (!this.inventory) return;
      INVENTORY_ITEMS.forEach((def) => {
        if (!def.repairable) return;
        const slot = this.inventory[def.id];
        if (slot && slot.collected) {
          slot.used = true;
        }
      });
      this.renderInventoryBar();
    }

    restoreInventoryFromSave(save) {
      const inv = this.createEmptyInventory();
      if (save && save.inventory && typeof save.inventory === 'object') {
        INVENTORY_ITEMS.forEach((def) => {
          const src = save.inventory[def.id];
          if (src && typeof src === 'object') {
            inv[def.id] = {
              collected: Boolean(src.collected),
              count: Math.max(0, Number(src.count) || 0),
              used: Boolean(src.used)
            };
          }
        });
      } else if (save) {
        const stStats = save.stats || {};
        const eggs = save.easterEggs || {};
        const clues = Array.isArray(save.discoveredClues) ? save.discoveredClues : [];
        if (stStats.totalGears > 0) inv.brass_gear = { collected: true, count: stStats.totalGears, used: Boolean(save.solvedPuzzles && save.solvedPuzzles[save.levelId]) };
        if (stStats.totalKeys > 0) inv.winding_key = { collected: true, count: stStats.totalKeys, used: Boolean(save.solvedPuzzles && save.solvedPuzzles[save.levelId]) };
        if (stStats.totalLightsRelit > 1) inv.lantern_core = { collected: true, count: stStats.totalLightsRelit - 1, used: false };
        if (clues.length > 0) inv.mainspring_clue = { collected: true, count: clues.length, used: Boolean(save.solvedPuzzles && save.solvedPuzzles[save.levelId]) };
        if (eggs.silverBell) inv.polar_bell = { collected: true, count: 1, used: false };
      }
      this.inventory = inv;
      this.hideInventoryTooltip(true);
      this.renderInventoryBar();
    }

    showInventoryTooltip(itemDef) {
      if (!this.elInvTooltip || !this.elInvTooltipTitle || !this.elInvTooltipDesc || !itemDef) return;
      const slot = this.inventory && this.inventory[itemDef.id];
      if (!slot || !slot.collected) return;
      this.elInvTooltipTitle.textContent = i18n.t(itemDef.nameKey);
      this.elInvTooltipDesc.textContent = i18n.t(itemDef.descKey);
      if (this.elInvTooltipBadge) {
        this.elInvTooltipBadge.textContent = i18n.t('inv.usedBadge');
        this.elInvTooltipBadge.classList.toggle('hidden', !slot.used);
      }
      this.elInvTooltip.classList.remove('hidden');
    }

    hideInventoryTooltip(clearSelected = false) {
      if (clearSelected) {
        this.selectedInvSlotId = null;
        this._lastInvRenderKey = '';
        if (this.elInventorySlots) {
          this.elInventorySlots.querySelectorAll('.inv-slot.is-selected').forEach((btn) => btn.classList.remove('is-selected'));
        }
      }
      if (this.elInvTooltip) {
        this.elInvTooltip.classList.add('hidden');
      }
    }

    renderInventoryBar() {
      if (!this.elInventorySlots) return;
      const sig = JSON.stringify({
        lang: i18n.getLanguage(),
        inv: this.inventory,
        sel: this.selectedInvSlotId
      });
      if (sig === this._lastInvRenderKey) return;
      this._lastInvRenderKey = sig;

      this.elInventorySlots.innerHTML = '';
      INVENTORY_ITEMS.forEach((def) => {
        const state = (this.inventory && this.inventory[def.id]) || { collected: false, count: 0, used: false };
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `inv-slot ${state.collected ? 'is-collected' : 'is-empty'}${state.used ? ' is-used' : ''}${this.selectedInvSlotId === def.id ? ' is-selected' : ''}`;
        btn.setAttribute('data-item-id', def.id);
        btn.setAttribute('data-collected', state.collected ? 'true' : 'false');
        btn.setAttribute('data-used', state.used ? 'true' : 'false');
        btn.setAttribute('aria-label', state.collected ? i18n.t(def.nameKey) : 'Empty Inventory Slot');
        btn.innerHTML = def.iconSvg;

        if (state.collected) {
          if (state.count > 1) {
            const qty = document.createElement('span');
            qty.className = 'inv-slot-qty';
            qty.textContent = `x${state.count}`;
            btn.appendChild(qty);
          }
          if (state.used) {
            const chk = document.createElement('span');
            chk.className = 'inv-slot-check';
            chk.textContent = '✓';
            btn.appendChild(chk);
          }

          btn.addEventListener('mouseenter', () => {
            this.showInventoryTooltip(def);
          });
          btn.addEventListener('mouseleave', () => {
            if (!this.selectedInvSlotId) {
              this.hideInventoryTooltip(false);
            } else {
              const selDef = INVENTORY_ITEMS.find((it) => it.id === this.selectedInvSlotId);
              if (selDef) this.showInventoryTooltip(selDef);
            }
          });
          btn.addEventListener('focus', () => this.showInventoryTooltip(def));
          btn.addEventListener('blur', () => {
            if (!this.selectedInvSlotId) this.hideInventoryTooltip(false);
          });
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            btn.blur();
            if (this.selectedInvSlotId === def.id) {
              this.hideInventoryTooltip(true);
            } else {
              this.selectedInvSlotId = def.id;
              this.showInventoryTooltip(def);
              this.renderInventoryBar();
            }
          });
        } else {
          btn.tabIndex = -1;
        }

        this.elInventorySlots.appendChild(btn);
      });

      const anyCollected = INVENTORY_ITEMS.some(
        (def) => this.inventory && this.inventory[def.id] && this.inventory[def.id].collected
      );
      if (this.elInventoryBar) {
        this.elInventoryBar.classList.toggle('is-all-empty', !anyCollected);
      }

      if (this.selectedInvSlotId) {
        const selDef = INVENTORY_ITEMS.find((it) => it.id === this.selectedInvSlotId);
        if (selDef && this.inventory[selDef.id] && this.inventory[selDef.id].collected) {
          this.showInventoryTooltip(selDef);
        } else {
          this.hideInventoryTooltip(true);
        }
      }
    }

    startNewGame(selectedDifficulty) {
      if (this.mode === 'transition') return;
      this.closeDifficultyModal(true);
      this.resetCampaignState();
      this.setDifficulty(selectedDifficulty || this.difficulty || 'normal');
      const prof = this.getDifficultyProfile();
      this.countdown = prof.startCountdown;
      this.cookies = prof.startCookies;
      audio.init();
      audio.transitionToTrack('gameplay', 520, 420);

      this.transitionTo(i18n.t(LEVELS.workshop.nameKey), () => {
        this.elMainMenu.classList.remove('visible');
        this.loadLevel(0);
      });
    }

    loadLevel(idx, skipIntro = false) {
      this.currentLevelIdx = idx;
      this.closeDialogueVisuals();
      this.closeLetterCard(true);
      this.elPause.classList.add('hidden');
      this.elEnding.classList.add('hidden');
      if (!puzzles.overlay.classList.contains('hidden')) puzzles.close();

      const lvlId = LEVEL_ORDER[idx];
      // Deep clone template so restarts & lantern states reset cleanly
      const level = JSON.parse(JSON.stringify(LEVELS[lvlId]));
      if (level.polarEasterEgg && this.hasSilverBell) {
        level.polarEasterEgg.collected = true;
      }

      level.platforms.forEach((p) => {
        p.baseY = p.y;
        p.currentY = p.y;
        p.crackTimer = 0;
        p.broken = false;
        p.respawnTimer = 0;
      });
      level.shadows.forEach((s) => {
        s.vx = s.speed;
      });
      level.fallingIce = (level.fallingIce || []).map((ice) => ({
        ...ice,
        y: ice.topY,
        vy: 0,
        state: 'hang',
        timer: ice.phase || 0
      }));
      level.steamVents = (level.steamVents || []).map((sv) => ({
        ...sv,
        state: 'calm'
      }));
      level.hiddenClues = (level.hiddenClues || []).map((cl) => ({
        ...cl,
        discovered: puzzles.discoveredClues.has(cl.id)
      }));
      level.letters = (level.letters || []).map((lt) => ({
        ...lt,
        collected: Boolean(this.collectedLetters && this.collectedLetters.has(lt.id))
      }));

      // Preserve any solved or in-progress chamber state across transitions
      if (this.state && this.state.level && this.state.level.clockworkRoom && this.state.level.roomState) {
        this.savedRoomStates[this.state.level.clockworkRoom.id] = JSON.parse(JSON.stringify(this.state.level.roomState));
      }
      if (level.clockworkRoom) {
        const rmId = level.clockworkRoom.id;
        const alreadySolved = Boolean(this.solvedChambers[rmId] || this.solvedPuzzles[lvlId]);
        const cached = this.savedRoomStates && this.savedRoomStates[rmId];
        if (cached) {
          level.roomState = Object.assign(this.createClockworkRoomState(level, alreadySolved), cached);
        } else {
          level.roomState = this.createClockworkRoomState(level, alreadySolved);
        }
      } else {
        level.roomState = null;
      }

      this.hasKevin = this.hasKevin || level.startsWithKevin;

      this.levelEntrySnapshot = {
        countdown: this.countdown,
        totalGears: this.totalGears,
        totalKeys: this.totalKeys,
        totalLightsRelit: this.totalLightsRelit,
        cookies: this.cookies,
        warmth: Math.max(80, this.warmth),
        hasKevin: this.hasKevin,
        lanternDir: 1
      };

      this.state = {
        time: 0,
        level,
        camera: { x: 0 },
        player: {
          x: level.spawn.x,
          y: level.spawn.y,
          w: 28,
          h: 48,
          vx: 0,
          vy: 0,
          facing: 1,
          onGround: false,
          onIce: false,
          crouching: false,
          coyoteTimer: 0,
          jumpBuffer: 0,
          standingPlat: null
        },
        felix: { x: level.spawn.x - 38, y: level.spawn.y + 24, vx: 0, vy: 0, facing: 1, activity: 'follow', patrolDir: 1, patrolX: 0 },
        kevin: { x: level.spawn.x - 56, y: level.spawn.y + 4, w: 24, h: 44, facing: 1, vx: 0, vy: 0, nearBoost: false, activity: 'follow', hopY: 0 },
        particles: [],
        felixSenseTimer: 0,
        felixHintTimer: 0,
        felixHintCooldownTimer: 0,
        felixHintTarget: null,
        felixBubbleTimer: 0,
        felixBubbleDir: 1,
        shakeTime: 0,
        inWindGust: false,
        windWarning: false,
        puzzleSolved: Boolean(this.solvedPuzzles[lvlId]),
        checkpoint: { x: level.spawn.x, y: level.spawn.y },
        invulnTimer: 0,
        footstepTimer: 0,
        warmth: Math.max(80, this.warmth),
        hasKevin: this.hasKevin,
        lanternDir: 1
      };

      this.initLevelNpcSchedules(level, true);
      this.warmth = this.state.warmth;
      this._lastKeyringRenderKey = '';
      this._hudCache = {};
      this._lastMinimapDraw = 0;
      this.renderKeyringBar();
      audio.setMood(level.mood);
      audio.setWindIntensity(level.storm ? 0.9 : 0.25);

      this.refreshHUD(true);

      if (!skipIntro && level.introDialogue && !this.seenTriggers.has('intro_' + level.id)) {
        this.seenTriggers.add('intro_' + level.id);
        this.startDialogue(level.introDialogue, null, 0.36);
      } else {
        this.mode = 'playing';
        this.refreshHUD(true);
      }
    }

    getCharacterName(id) {
      const fromQueue = this.dialogueQueue && this.dialogueQueue.find((d) => d.id === id);
      if (fromQueue && fromQueue.speaker) return fromQueue.speaker;
      const tr = i18n.getLanguage() === 'tr';
      const names = {
        mila: 'Mila',
        felix: 'Felix',
        alistair: tr ? 'Usta Alistair' : 'Master Alistair',
        kevin: 'Kevin',
        clara: tr ? 'Bayan Clara' : 'Mrs. Clara'
      };
      return names[id] || id;
    }

    syncDialogueFlagsAttr() {
      if (!this.elGameShell) return;
      const activeKeys = Object.keys(this.dialogueFlags || {})
        .filter((k) => Boolean(this.dialogueFlags[k]))
        .sort();
      this.elGameShell.setAttribute('data-dialogue-flags', activeKeys.join(','));
    }

    hasDialogueFlag(key) {
      return Boolean(this.dialogueFlags && this.dialogueFlags[key]);
    }

    markDialogueFlag(key) {
      if (!key) return;
      this.dialogueFlags[key] = true;
      this.syncDialogueFlagsAttr();
    }

    isAreaPuzzleSolved(lvlId) {
      if (!lvlId) return false;
      const curMatch = Boolean(this.state && this.state.level && this.state.level.id === lvlId && this.state.puzzleSolved);
      return Boolean(curMatch || (this.solvedPuzzles && this.solvedPuzzles[lvlId]));
    }

    getNpcScheduleRoute(lvlId, npc, solvedMap, litCount, hasKevin) {
      const wsSolved = Boolean(solvedMap.workshop);
      const stSolved = Boolean(solvedMap.streets);
      const bzSolved = Boolean(solvedMap.bazaar);
      const ctSolved = Boolean(solvedMap.clocktower);

      if (lvlId === 'workshop' && npc.kind === 'alistair') {
        if (ctSolved) {
          return {
            stage: 'restored',
            hidden: false,
            nodes: [
              { x: 350, y: 610, activity: 'walking', facing: 1 },
              { x: 895, y: 610, activity: 'walking', facing: 1 },
              { x: 1090, y: 610, activity: 'looking_up', facing: -1 }
            ]
          };
        }
        if (wsSolved) {
          return {
            stage: 'mid',
            hidden: false,
            nodes: [
              { x: 350, y: 610, activity: 'walking', facing: 1 },
              { x: 640, y: 610, activity: 'walking', facing: 1 },
              { x: 895, y: 610, activity: 'inspecting', facing: 1 }
            ]
          };
        }
        return {
          stage: 'initial',
          hidden: false,
          nodes: [{ x: 255, y: 610, activity: 'bed_rest', facing: 1 }]
        };
      }

      if (lvlId === 'streets' && npc.kind === 'kevin') {
        if (hasKevin) {
          return {
            stage: ctSolved ? 'restored' : 'mid',
            hidden: true,
            nodes: [{ x: 2220, y: 620, activity: 'warming', facing: 1 }]
          };
        }
        if (ctSolved) {
          return {
            stage: 'restored',
            hidden: false,
            nodes: [
              { x: 1620, y: 620, activity: 'walking', facing: 1 },
              { x: 2220, y: 620, activity: 'walking', facing: 1 },
              { x: 2335, y: 620, activity: 'looking_up', facing: 1 }
            ]
          };
        }
        if (stSolved || litCount >= 2) {
          return {
            stage: 'mid',
            hidden: false,
            nodes: [
              { x: 1410, y: 620, activity: 'walking', facing: 1 },
              { x: 1860, y: 620, activity: 'walking', facing: 1 },
              { x: 2220, y: 620, activity: 'warming', facing: 1 }
            ]
          };
        }
        return {
          stage: 'initial',
          hidden: false,
          nodes: [{ x: 1295, y: 620, activity: 'idle', facing: -1 }]
        };
      }

      if (lvlId === 'bazaar' && npc.kind === 'clara') {
        if (ctSolved) {
          return {
            stage: 'restored',
            hidden: false,
            nodes: [
              { x: 1255, y: 620, activity: 'walking', facing: 1 },
              { x: 2450, y: 620, activity: 'walking', facing: 1 },
              { x: 2625, y: 620, activity: 'celebrating', facing: 1 }
            ]
          };
        }
        if (bzSolved) {
          return {
            stage: 'mid',
            hidden: false,
            nodes: [
              { x: 1255, y: 620, activity: 'walking', facing: 1 },
              { x: 1810, y: 620, activity: 'walking', facing: 1 },
              { x: 2450, y: 620, activity: 'warming', facing: 1 }
            ]
          };
        }
        return {
          stage: 'initial',
          hidden: false,
          nodes: [{ x: 1145, y: 620, activity: 'idle', facing: 1 }]
        };
      }

      if (lvlId === 'clocktower') {
        if (npc.kind === 'clara') {
          if (ctSolved) {
            return {
              stage: 'restored',
              hidden: false,
              nodes: [
                { x: 2055, y: 275, activity: 'walking', facing: 1 },
                { x: 2115, y: 275, activity: 'celebrating', facing: 1 }
              ]
            };
          }
          if (bzSolved) {
            return {
              stage: 'mid',
              hidden: false,
              nodes: [
                { x: 180, y: 630, activity: 'walking', facing: 1 },
                { x: 295, y: 630, activity: 'warming', facing: -1 }
              ]
            };
          }
          return {
            stage: 'initial',
            hidden: true,
            nodes: [{ x: 295, y: 630, activity: 'idle', facing: 1 }]
          };
        }
        if (npc.kind === 'alistair') {
          if (ctSolved) {
            return {
              stage: 'restored',
              hidden: false,
              nodes: [
                { x: 1965, y: 275, activity: 'walking', facing: 1 },
                { x: 2020, y: 275, activity: 'looking_up', facing: 1 }
              ]
            };
          }
          return {
            stage: 'initial',
            hidden: true,
            nodes: [{ x: 1995, y: 275, activity: 'idle', facing: 1 }]
          };
        }
        if (npc.kind === 'kevin') {
          if (ctSolved && !hasKevin) {
            return {
              stage: 'restored',
              hidden: false,
              nodes: [
                { x: 2145, y: 275, activity: 'walking', facing: 1 },
                { x: 2175, y: 275, activity: 'looking_up', facing: 1 }
              ]
            };
          }
          return {
            stage: ctSolved ? 'restored' : 'initial',
            hidden: true,
            nodes: [{ x: 2150, y: 275, activity: 'idle', facing: -1 }]
          };
        }
      }

      return {
        stage: 'initial',
        hidden: Boolean(npc.hidden),
        nodes: [{ x: npc.x, y: npc.y, activity: 'idle', facing: npc.facing || 1 }]
      };
    }

    buildScheduleSolvedSnapshot() {
      const snap = { ...(this.solvedPuzzles || {}) };
      if (this.state && this.state.level && this.state.puzzleSolved) {
        snap[this.state.level.id] = true;
      }
      return snap;
    }

    getSupportingPlatformBounds(lvl, wx, wy) {
      if (!lvl || !lvl.platforms) return { minX: 28, maxX: lvl ? lvl.width - 28 : 1250 };
      let best = null;
      let bestDist = Infinity;
      for (const plat of lvl.platforms) {
        if (plat.broken) continue;
        if (wx < plat.x - 16 || wx > plat.x + plat.w + 16) continue;
        const py = plat.currentY !== undefined ? plat.currentY : plat.y;
        const d = Math.abs(py - wy);
        if (d <= 28 && d < bestDist) {
          bestDist = d;
          best = plat;
        }
      }
      if (!best) return { minX: 28, maxX: lvl.width - 28 };
      return { minX: best.x + 20, maxX: best.x + best.w - 20 };
    }

    syncScheduledNpcRoutesOnly(lvl) {
      if (!lvl || !lvl.npcs) return;
      const solvedMap = this.buildScheduleSolvedSnapshot();
      const litCount = (lvl.lanterns || []).filter((l) => l.lit).length;
      lvl.npcs.forEach((npc) => {
        if (npc.homeX === undefined) npc.homeX = npc.x;
        if (npc.homeY === undefined) npc.homeY = npc.y;
        const route = this.getNpcScheduleRoute(lvl.id, npc, solvedMap, litCount, this.hasKevin);
        npc.waypoints = route.nodes;
        if (npc.waypointIdx === undefined || npc.waypointIdx >= route.nodes.length) {
          npc.waypointIdx = Math.max(0, route.nodes.length - 1);
        }
      });
    }

    initLevelNpcSchedules(lvl, snapToMilestone = true) {
      if (!lvl || !lvl.npcs) return;
      const solvedMap = this.buildScheduleSolvedSnapshot();
      const litCount = (lvl.lanterns || []).filter((l) => l.lit).length;
      lvl.npcs.forEach((npc) => {
        if (npc.homeX === undefined) {
          npc.homeX = npc.x;
          npc.homeY = npc.y;
        }
        const route = this.getNpcScheduleRoute(lvl.id, npc, solvedMap, litCount, this.hasKevin);
        npc.waypoints = route.nodes;
        npc.scheduleStage = route.stage;
        npc.vx = 0;
        npc.hopY = 0;
        npc.pausedForTalk = false;
        npc.hidden = Boolean(route.hidden);
        if (snapToMilestone) {
          const dest = route.nodes[route.nodes.length - 1] || { x: npc.homeX, y: npc.homeY, activity: 'idle', facing: 1 };
          npc.waypointIdx = Math.max(0, route.nodes.length - 1);
          npc.x = dest.x;
          npc.y = dest.y;
          npc.facing = dest.facing || 1;
          npc.activity = dest.activity || 'idle';
        }
      });
    }

    updateNpcSchedules(dt) {
      const st = this.state;
      const lvl = st && st.level;
      const p = st && st.player;
      if (!lvl || !lvl.npcs || !p) return;

      const solvedMap = this.buildScheduleSolvedSnapshot();
      const litCount = (lvl.lanterns || []).filter((l) => l.lit).length;

      lvl.npcs.forEach((npc) => {
        const route = this.getNpcScheduleRoute(lvl.id, npc, solvedMap, litCount, this.hasKevin);
        const wasHidden = Boolean(npc.hidden);
        npc.hidden = Boolean(route.hidden);
        if (npc.hidden) {
          npc.vx = 0;
          npc.hopY = 0;
          return;
        }

        if (wasHidden && !npc.hidden) {
          const startNode = route.nodes[0] || { x: npc.homeX, y: npc.homeY };
          npc.x = startNode.x;
          npc.y = startNode.y;
          npc.scheduleStage = route.stage;
          npc.waypoints = route.nodes;
          npc.waypointIdx = route.nodes.length > 1 ? 1 : 0;
          npc.activity = route.nodes.length > 1 ? 'walking' : (startNode.activity || 'idle');
          this.spawnParticles(npc.x, npc.y - 24, '#ffd659', 12, 85);
        } else if (route.stage !== npc.scheduleStage) {
          npc.scheduleStage = route.stage;
          npc.waypoints = route.nodes;
          npc.waypointIdx = 0;
          npc.activity = 'walking';
          if (npc.kind === 'alistair') {
            this.spawnParticles(npc.x + 12, npc.y - 18, '#ffd659', 10, 70);
          }
        }

        if (npc.pausedForTalk || this.mode === 'dialogue') {
          npc.vx = 0;
          npc.hopY = 0;
          return;
        }

        const wp = npc.waypoints && npc.waypoints[npc.waypointIdx];
        if (!wp) return;

        const dx = wp.x - npc.x;
        const speed = npc.kind === 'kevin' ? 86 : 66;
        const step = speed * dt;
        const bounds = this.getSupportingPlatformBounds(lvl, npc.x, npc.y);

        if (Math.abs(dx) > Math.max(2, step)) {
          const dir = dx > 0 ? 1 : -1;
          npc.vx = dir * speed;
          npc.facing = dir;
          npc.activity = 'walking';
          const nextX = Math.max(bounds.minX, Math.min(bounds.maxX, npc.x + dir * step));
          npc.x = nextX;
          npc.y = wp.y;
          npc.hopY = npc.kind === 'kevin' ? Math.abs(Math.sin(st.time * 10)) * 5 : 0;
        } else {
          npc.x = Math.max(bounds.minX, Math.min(bounds.maxX, wp.x));
          npc.y = wp.y;
          if (npc.waypointIdx < npc.waypoints.length - 1) {
            npc.waypointIdx++;
          } else {
            npc.vx = 0;
            npc.hopY = 0;
            npc.activity = wp.activity || 'idle';
            if (Math.hypot(p.x - npc.x, p.y + p.h - npc.y) < 110 && npc.activity !== 'bed_rest' && npc.activity !== 'looking_up') {
              npc.facing = p.x >= npc.x ? 1 : -1;
            } else {
              npc.facing = wp.facing !== undefined ? wp.facing : 1;
            }
          }
        }
      });
    }

    makeDialogueLine(id, expr, partnerId, partnerExpr, text) {
      return {
        speaker: this.getCharacterName(id),
        role: 'role.' + id,
        id,
        expr: expr || 'neutral',
        partnerId: partnerId || 'mila',
        partnerExpr: partnerExpr || 'neutral',
        text
      };
    }

    buildNpcDialogue(npc) {
      const lvl = this.state && this.state.level;
      const lvlId = lvl ? lvl.id : 'workshop';
      const diff = this.difficulty || 'normal';
      const solved = this.isAreaPuzzleSolved(lvlId);
      const hasBell = Boolean(this.hasSilverBell);
      const L = (id, expr, pId, pExpr, textKey) =>
        this.makeDialogueLine(id, expr, pId, pExpr, i18n.t(textKey));

      if (npc.kind === 'alistair') {
        const lines = [];
        if (hasBell && !this.hasDialogueFlag('alistair_bell')) {
          this.markDialogueFlag('alistair_bell');
          lines.push(L('alistair', 'surprised', 'mila', 'smiling', 'dlg.dyn.alistair.bellFirst1'));
          lines.push(L('alistair', 'smiling', 'mila', 'smiling', 'dlg.dyn.alistair.bellFirst2'));
        }
        if (npc.scheduleStage === 'restored' || this.isAreaPuzzleSolved('clocktower')) {
          lines.push(L('alistair', 'smiling', 'mila', 'smiling', 'dlg.sched.alistair.towerLookUp'));
        } else if (solved) {
          if (npc.scheduleStage === 'mid') {
            if (!this.hasDialogueFlag('alistair_sched_bench')) {
              this.markDialogueFlag('alistair_sched_bench');
              lines.push(L('alistair', 'surprised', 'mila', 'smiling', 'dlg.sched.alistair.benchFirst'));
            } else {
              lines.push(L('alistair', 'smiling', 'mila', 'determined', 'dlg.sched.alistair.benchRepeat'));
            }
          }
          if (!this.hasDialogueFlag('alistair_solved')) {
            this.markDialogueFlag('alistair_solved');
            lines.push(L('alistair', 'surprised', 'mila', 'smiling', 'dlg.dyn.alistair.solvedFirst1'));
            lines.push(L('alistair', 'smiling', 'mila', 'determined', 'dlg.dyn.alistair.solvedFirst2'));
          } else if (npc.scheduleStage !== 'mid') {
            lines.push(L('alistair', 'smiling', 'mila', 'determined', 'dlg.dyn.alistair.solvedRepeat'));
          }
        } else {
          if (!this.hasDialogueFlag('alistair_before_hint')) {
            this.markDialogueFlag('alistair_before_hint');
            const base = i18n.t(npc.dialogue);
            if (Array.isArray(base)) {
              base.forEach((entry) => lines.push({ ...entry }));
            }
          } else {
            lines.push(L('alistair', 'smiling', 'mila', 'determined', 'dlg.dyn.alistair.beforeRepeat'));
          }
          if (lvlId === 'clocktower' && !this.solvedChambers.shadowLock) {
            lines.push(L('alistair', 'determined', 'mila', 'determined', 'dlg.dyn.alistair.towerShadow'));
          }
          lines.push(L('alistair', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.alistair.diff.' + diff));
        }
        return lines;
      }

      if (npc.kind === 'clara') {
        const lines = [];
        if (hasBell) {
          if (!this.hasDialogueFlag('clara_bell')) {
            this.markDialogueFlag('clara_bell');
            lines.push(L('clara', 'surprised', 'mila', 'smiling', 'dlg.dyn.clara.bellFirst1'));
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.dyn.clara.bellFirst2'));
          } else {
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.dyn.clara.bellRepeat'));
          }
        }

        if (lvlId === 'clocktower') {
          if (this.isAreaPuzzleSolved('clocktower')) {
            lines.push(L('clara', 'surprised', 'mila', 'smiling', 'dlg.sched.clara.towerCelebrate'));
          } else {
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.sched.clara.foyerWarm'));
          }
          lines.push(L('clara', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.clara.diff.' + diff));
          return lines;
        }

        if (solved) {
          if (npc.scheduleStage === 'mid') {
            if (!this.hasDialogueFlag('clara_sched_plaza')) {
              this.markDialogueFlag('clara_sched_plaza');
              lines.push(L('clara', 'surprised', 'mila', 'smiling', 'dlg.sched.clara.plazaFirst'));
            } else {
              lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.sched.clara.plazaRepeat'));
            }
          }
          if (!this.hasDialogueFlag('clara_solved')) {
            this.markDialogueFlag('clara_solved');
            lines.push(L('clara', 'surprised', 'mila', 'smiling', 'dlg.dyn.clara.solvedFirst1'));
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.dyn.clara.solvedFirst2'));
          } else if (npc.scheduleStage !== 'mid') {
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.dyn.clara.solvedRepeat'));
          }
          lines.push(L('clara', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.clara.diff.' + diff));
        } else {
          if (!this.hasDialogueFlag('clara_intro')) {
            this.markDialogueFlag('clara_intro');
            const base = i18n.t(npc.dialogue);
            if (Array.isArray(base)) {
              base.forEach((entry) => lines.push({ ...entry }));
            }
          } else {
            lines.push(L('clara', 'smiling', 'mila', 'smiling', 'dlg.dyn.clara.unsolvedRepeat'));
          }
          if (lvlId === 'bazaar' && !this.solvedChambers.keyWing) {
            lines.push(L('clara', 'smiling', 'mila', 'determined', 'dlg.dyn.clara.keyHint'));
          }
          lines.push(L('clara', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.clara.diff.' + diff));
        }
        return lines;
      }

      if (npc.kind === 'kevin') {
        const lines = [];
        if (this.isAreaPuzzleSolved('clocktower')) {
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.sched.kevin.towerCelebrate'));
          lines.push(L('kevin', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.kevin.diff.' + diff));
          return lines;
        }
        if (npc.scheduleStage === 'mid') {
          if (!this.hasDialogueFlag('kevin_sched_lamp')) {
            this.markDialogueFlag('kevin_sched_lamp');
            lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.sched.kevin.courtyardLamp'));
          }
        }
        if (solved && !this.hasDialogueFlag('kevin_solved_streets')) {
          this.markDialogueFlag('kevin_solved_streets');
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.solved.streets'));
        }
        const base = i18n.t(npc.dialogue);
        if (Array.isArray(base)) {
          base.forEach((entry) => lines.push({ ...entry }));
        }
        if (hasBell && !this.hasDialogueFlag('kevin_bell')) {
          this.markDialogueFlag('kevin_bell');
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst1'));
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst2'));
          lines.push(L('mila', 'smiling', 'kevin', 'smiling', 'dlg.dyn.kevin.bellFirst3'));
        }
        lines.push(L('kevin', diff === 'hard' ? 'worried' : 'determined', 'mila', 'determined', 'dlg.dyn.kevin.diff.' + diff));
        return lines;
      }

      return npc.dialogue;
    }

    buildKevinCompanionDialogue() {
      const lvl = this.state && this.state.level;
      const lvlId = lvl ? lvl.id : 'streets';
      const diff = this.difficulty || 'normal';
      const solved = this.isAreaPuzzleSolved(lvlId);
      const L = (id, expr, pId, pExpr, textKey) =>
        this.makeDialogueLine(id, expr, pId, pExpr, i18n.t(textKey));

      const lines = [];
      if (this.hasSilverBell) {
        if (!this.hasDialogueFlag('kevin_bell')) {
          this.markDialogueFlag('kevin_bell');
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst1'));
          lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst2'));
          lines.push(L('mila', 'smiling', 'kevin', 'smiling', 'dlg.dyn.kevin.bellFirst3'));
        } else {
          lines.push(L('kevin', 'smiling', 'mila', 'smiling', 'dlg.dyn.kevin.bellRepeat'));
        }
      }

      if (this.isAreaPuzzleSolved('clocktower')) {
        lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.sched.kevin.towerCelebrate'));
      } else if (solved) {
        this.markDialogueFlag('kevin_solved_' + lvlId);
        lines.push(L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.solved.' + lvlId));
      } else {
        const unsolvedKey = LEVELS[lvlId] ? 'dlg.dyn.kevin.unsolved.' + lvlId : 'dlg.dyn.kevin.unsolved.streets';
        lines.push(L('kevin', 'determined', 'mila', 'determined', unsolvedKey));
      }
      lines.push(L('kevin', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', 'dlg.dyn.kevin.diff.' + diff));
      return lines;
    }

    buildFelixDialogue(fromHintBtn = false) {
      const lvl = this.state && this.state.level;
      const lvlId = lvl ? lvl.id : 'workshop';
      const diff = this.difficulty || 'normal';
      const solvedHere = this.isAreaPuzzleSolved(lvlId);
      const solvedCount = LEVEL_ORDER.filter((id) => id !== lvlId && this.isAreaPuzzleSolved(id)).length;
      const L = (id, expr, pId, pExpr, text) =>
        this.makeDialogueLine(id, expr, pId, pExpr, text);

      const lines = [];
      if (this.hasSilverBell) {
        if (!this.hasDialogueFlag('felix_bell')) {
          this.markDialogueFlag('felix_bell');
          lines.push(L('felix', 'surprised', 'mila', 'smiling', i18n.t('dlg.dyn.felix.bellFirst1')));
          lines.push(L('felix', 'smiling', 'mila', 'smiling', i18n.t('dlg.dyn.felix.bellFirst2')));
        } else {
          lines.push(L('felix', 'smiling', 'mila', 'smiling', i18n.t('dlg.dyn.felix.bellRepeat')));
        }
      }

      if (this.state && this.state.felix && this.state.felix.activity === 'patrolling') {
        lines.push(L('felix', 'smiling', 'mila', 'smiling', i18n.t('dlg.dyn.felix.patrolRestored')));
      }
      if (solvedHere) {
        this.markDialogueFlag('felix_solved_' + lvlId);
        lines.push(L('felix', 'smiling', 'mila', 'determined', i18n.t('dlg.dyn.felix.solvedHere')));
      } else {
        const rm = lvl && lvl.clockworkRoom;
        const rs = lvl && lvl.roomState;
        if (rm && rs && !rs.solved) {
          let chKey = 'dlg.dyn.felix.chamber.' + rm.kind;
          if (rm.kind === 'keyWing' && rs.keys && rs.keys.frosted && !rs.frostedWarmed) {
            chKey = 'dlg.dyn.felix.chamber.keyWarm';
          }
          lines.push(L('felix', fromHintBtn ? 'surprised' : 'determined', 'mila', 'determined', i18n.t(chKey)));
        } else {
          if (solvedCount > 0) {
            lines.push(L('felix', 'smiling', 'mila', 'determined', i18n.t('dlg.dyn.felix.priorSolved', { n: solvedCount })));
          }
          lines.push(L('felix', fromHintBtn ? 'surprised' : 'determined', 'mila', 'determined', i18n.t('dlg.dyn.felix.hint.' + lvlId)));
        }
        lines.push(L('felix', diff === 'hard' ? 'worried' : 'smiling', 'mila', 'determined', i18n.t('dlg.dyn.felix.diff.' + diff)));
      }
      return lines;
    }

    openFelixChat(fromHintBtn = false) {
      if (this.mode !== 'playing' || !this.state.level) return;
      audio.playFelixMeow();
      this.spawnParticles(this.state.felix.x + 12, this.state.felix.y + 8, '#ffd659', 14, 90);
      this.startDialogue(this.buildFelixDialogue(fromHintBtn), () => this.refreshHUD());
    }

    openKevinChat() {
      if (this.mode !== 'playing' || !this.state.level || !this.hasKevin) return;
      this.startDialogue(this.buildKevinCompanionDialogue(), () => this.refreshHUD());
    }

    closeDialogueVisuals() {
      if (this.elDialogue) {
        this.elDialogue.classList.remove('vn-open', 'is-typing', 'line-complete');
        this.elDialogue.setAttribute('aria-hidden', 'true');
      }
      if (this.elStageFrame) {
        this.elStageFrame.classList.remove('dialogue-active');
      }
      if (this.activeDialogueNpc) {
        this.activeDialogueNpc.pausedForTalk = false;
        this.activeDialogueNpc = null;
      }
      this.dlgIsTyping = false;
    }

    startDialogue(dialogueOrKey, onComplete, initialDelay = 0.08) {
      const list = Array.isArray(dialogueOrKey) ? dialogueOrKey : i18n.t(dialogueOrKey);
      if (!Array.isArray(list) || !list.length) {
        this.mode = 'playing';
        if (onComplete) onComplete();
        return;
      }
      this.dialogueQueue = list;
      this.dialogueIdx = 0;
      this.dialogueOnComplete = onComplete || null;

      // Determine initial dual-portrait cast (Mila on left, companion on right)
      const first = list[0];
      const firstNonMila = list.find((d) => d.id !== 'mila');
      const initLeftId = first.id === 'mila' ? 'mila' : (first.partnerId || 'mila');
      const initRightId = first.id !== 'mila' ? first.id : (first.partnerId || (firstNonMila ? firstNonMila.id : 'felix'));
      this.dialogueLeftState = { id: initLeftId, expr: first.id === 'mila' ? (first.expr || 'neutral') : (first.partnerExpr || 'neutral') };
      this.dialogueRightState = { id: initRightId, expr: first.id !== 'mila' ? (first.expr || 'neutral') : (first.partnerExpr || 'neutral') };

      this.mode = 'dialogue';
      if (this.state && this.state.player) {
        this.state.player.vx = 0;
      }
      if (this.elStageFrame) {
        this.elStageFrame.classList.add('dialogue-active');
      }
      this.elDialogue.classList.remove('hidden');
      this.elDialogue.setAttribute('aria-hidden', 'false');
      this.elDialogue.classList.add('vn-open');
      this.setGameplayOverlaysVisible(false);
      this.renderDialogueStep(initialDelay);
    }

    renderDialogueStep(initialDelay = 0.03) {
      const item = this.dialogueQueue[this.dialogueIdx];
      const activeSide = item.id === 'mila' ? 'left' : 'right';

      if (activeSide === 'left') {
        this.dialogueLeftState = {
          id: 'mila',
          expr: item.expr || 'neutral'
        };
        if (item.partnerId && item.partnerId !== 'mila') {
          this.dialogueRightState.id = item.partnerId;
        }
        if (item.partnerExpr) {
          this.dialogueRightState.expr = item.partnerExpr;
        }
      } else {
        this.dialogueRightState = {
          id: item.id,
          expr: item.expr || 'neutral'
        };
        if (item.partnerId) {
          this.dialogueLeftState.id = item.partnerId;
        }
        if (item.partnerExpr) {
          this.dialogueLeftState.expr = item.partnerExpr;
        }
      }

      if (this.elVnSlotLeft && this.elVnSlotRight) {
        this.elVnSlotLeft.setAttribute('data-char', this.dialogueLeftState.id);
        this.elVnSlotRight.setAttribute('data-char', this.dialogueRightState.id);
        this.elVnSlotLeft.classList.toggle('is-speaking', activeSide === 'left');
        this.elVnSlotLeft.classList.toggle('is-listening', activeSide !== 'left');
        this.elVnSlotRight.classList.toggle('is-speaking', activeSide === 'right');
        this.elVnSlotRight.classList.toggle('is-listening', activeSide !== 'right');
        if (this.elVnTagLeft) this.elVnTagLeft.textContent = this.getCharacterName(this.dialogueLeftState.id);
        if (this.elVnTagRight) this.elVnTagRight.textContent = this.getCharacterName(this.dialogueRightState.id);
      }

      if (this.elDialogueBox) {
        this.elDialogueBox.setAttribute('data-char', item.id);
      }

      this.dlgActiveSide = activeSide;
      this.dlgMouthFrame = 0;
      this.dlgLipTimer = 0;
      this.dlgRenderedLeftMouth = 0;
      this.dlgRenderedRightMouth = 0;
      if (this.elVnSlotLeft) this.elVnSlotLeft.setAttribute('data-mouth', '0');
      if (this.elVnSlotRight) this.elVnSlotRight.setAttribute('data-mouth', '0');

      this.elDlgSpeaker.textContent = item.speaker;
      this.elDlgRole.textContent = i18n.t(item.role);
      this.elDlgProg.textContent = `${this.dialogueIdx + 1} / ${this.dialogueQueue.length}`;
      this.renderer.renderDualPortraits(this.dialogueLeftState, this.dialogueRightState);

      this.dlgCurrentSpeakerId = item.id;
      this.dlgCurrentExpr = item.expr || 'neutral';
      this.dlgFullText = item.text || '';
      this.dlgVisibleChars = 0;
      this.dlgCharAccum = 0;
      this.dlgPauseTimer = initialDelay;
      this.dlgBlipCounter = 0;
      this.dlgIsTyping = true;
      this.syncDialogueTypewriterDOM();
    }

    applyPortraitMouthStates() {
      const leftMouth = (this.dlgIsTyping && this.dlgActiveSide === 'left') ? this.dlgMouthFrame : 0;
      const rightMouth = (this.dlgIsTyping && this.dlgActiveSide === 'right') ? this.dlgMouthFrame : 0;
      if (leftMouth === this.dlgRenderedLeftMouth && rightMouth === this.dlgRenderedRightMouth) {
        return;
      }
      if (leftMouth !== this.dlgRenderedLeftMouth) {
        const leftCanvas = document.getElementById('dialogue-portrait-left');
        this.renderer.renderPortraitCanvas(
          leftCanvas,
          this.dialogueLeftState.id,
          this.dialogueLeftState.expr || 'neutral',
          1,
          leftMouth
        );
        this.dlgRenderedLeftMouth = leftMouth;
        if (this.elVnSlotLeft) this.elVnSlotLeft.setAttribute('data-mouth', String(leftMouth));
      }
      if (rightMouth !== this.dlgRenderedRightMouth) {
        const rightCanvas = document.getElementById('dialogue-portrait-right');
        this.renderer.renderPortraitCanvas(
          rightCanvas,
          this.dialogueRightState.id,
          this.dialogueRightState.expr || 'neutral',
          -1,
          rightMouth
        );
        this.dlgRenderedRightMouth = rightMouth;
        if (this.elVnSlotRight) this.elVnSlotRight.setAttribute('data-mouth', String(rightMouth));
      }
    }

    syncDialogueTypewriterDOM() {
      const typed = this.dlgFullText.slice(0, this.dlgVisibleChars);
      const rest = this.dlgFullText.slice(this.dlgVisibleChars);
      if (this.elDlgTextTyped && this.elDlgTextGhost) {
        this.elDlgTextTyped.textContent = typed;
        this.elDlgTextGhost.textContent = rest;
      } else {
        this.elDlgText.textContent = typed;
      }
      this.elDialogue.classList.toggle('is-typing', this.dlgIsTyping);
      this.elDialogue.classList.toggle('line-complete', !this.dlgIsTyping);
    }

    updateDialogueTypewriter(dt) {
      if (!this.dlgIsTyping) {
        if (this.dlgMouthFrame !== 0) {
          this.dlgMouthFrame = 0;
          this.applyPortraitMouthStates();
        }
        return;
      }
      if (this.dlgPauseTimer > 0) {
        this.dlgPauseTimer -= dt;
        if (this.dlgMouthFrame !== 0) {
          this.dlgMouthFrame = 0;
          this.applyPortraitMouthStates();
        }
        return;
      }

      this.dlgLipTimer += dt;
      this.dlgCharAccum += dt * 44;
      let changed = false;
      let hitPause = false;

      while (this.dlgCharAccum >= 1 && this.dlgVisibleChars < this.dlgFullText.length) {
        this.dlgCharAccum -= 1;
        const ch = this.dlgFullText[this.dlgVisibleChars];
        const nextCh = this.dlgFullText[this.dlgVisibleChars + 1];
        this.dlgVisibleChars++;
        changed = true;

        if (ch === ' ') {
          // Brief breath beat between words so mouth pauses cleanly
          this.dlgPauseTimer = 0.036;
          hitPause = true;
          break;
        }
        if (ch === ',' || ch === '—') {
          this.dlgPauseTimer = 0.08;
          hitPause = true;
          break;
        }
        if (ch === '.' || ch === '!' || ch === '?') {
          this.dlgPauseTimer = nextCh === '.' ? 0.085 : 0.15;
          hitPause = true;
          break;
        }
        if (ch && !/\s/.test(ch)) {
          if (this.dlgBlipCounter % 2 === 0) {
            audio.playVoiceBlip(this.dlgCurrentSpeakerId, this.dlgCurrentExpr);
          }
          this.dlgBlipCounter++;
        }
      }

      if (this.dlgVisibleChars >= this.dlgFullText.length) {
        this.dlgIsTyping = false;
        this.dlgMouthFrame = 0;
        changed = true;
      } else if (hitPause) {
        this.dlgMouthFrame = 0;
      } else {
        const mouthSeq = [1, 2, 1, 0];
        this.dlgMouthFrame = mouthSeq[Math.floor(this.dlgLipTimer * 13) % mouthSeq.length];
      }

      this.applyPortraitMouthStates();
      if (changed) {
        this.syncDialogueTypewriterDOM();
      }
    }

    advanceDialogue() {
      const now = performance.now();
      if (now - this.lastDialogueAdvance < 75) return;
      this.lastDialogueAdvance = now;

      if (this.dlgIsTyping) {
        this.dlgVisibleChars = this.dlgFullText.length;
        this.dlgIsTyping = false;
        this.dlgMouthFrame = 0;
        audio.playClick();
        this.applyPortraitMouthStates();
        this.syncDialogueTypewriterDOM();
        return;
      }

      audio.playClick();
      this.dialogueIdx++;
      if (this.dialogueIdx >= this.dialogueQueue.length) {
        this.closeDialogueVisuals();
        this.keys = {};
        this.justPressed = {};
        this.mode = 'playing';
        const cb = this.dialogueOnComplete;
        this.dialogueOnComplete = null;
        this.refreshHUD();
        if (cb) cb();
      } else {
        this.renderDialogueStep();
      }
    }

    showToast(msg, duration = 3000) {
      const box = this.elToastContainer || document.getElementById('toast-container');
      if (!box || !msg) return;
      const active = Array.from(box.children);
      if (active.some((node) => node.textContent === msg && node.style.opacity !== '0')) return;
      while (box.children.length >= 2) {
        box.firstElementChild.remove();
      }
      const el = document.createElement('div');
      el.className = 'toast-msg';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s ease';
        setTimeout(() => el.remove(), 320);
      }, duration);
    }

    spawnParticles(x, y, color, count, speed = 120) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 25 + Math.random() * speed;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 35,
          size: 2 + Math.random() * 3.5,
          life: 0.5 + Math.random() * 0.6,
          maxLife: 1.1,
          color
        });
      }
    }

    setHudText(key, el, text) {
      if (el && this._hudCache[key] !== text) {
        this._hudCache[key] = text;
        el.textContent = text;
      }
    }

    refreshHUD(forceMinimap = false) {
      const lvl = this.state.level;
      if (!lvl) return;

      const shortKey = lvl.nameKey.replace('.name', '.short');
      const shortTitle = i18n.t(shortKey);
      this.setHudText('chapter', this.elHudChapter, shortTitle !== shortKey ? shortTitle : i18n.t(lvl.nameKey));
      this.setHudText('pauseChapter', this.elPauseChapter, i18n.t(lvl.nameKey));
      this.setHudText('gears', this.elHudGears, String(this.totalGears));
      this.setHudText('keys', this.elHudKeys, String(this.totalKeys));

      const litHere = lvl.lanterns.filter((l) => l.lit).length;
      this.setHudText('lanterns', this.elHudLanterns, `${litHere}/${lvl.lanterns.length}`);
      this.setHudText('cookies', this.elHudCookies, String(this.cookies));

      const wPct = Math.round(this.state.warmth);
      const wStr = wPct + '%';
      this.setHudText('warmthPct', this.elHudWarmthPct, wStr);
      this.setHudText('pauseWarmth', this.elPauseWarmth, wStr);
      if (this.elHudWarmthFill && this._hudCache.warmthFill !== wStr) {
        this._hudCache.warmthFill = wStr;
        this.elHudWarmthFill.style.width = wStr;
      }
      const showWarmthAlert = wPct < 85;
      if (this.elWarmthWrap && this._hudCache.warmthAlert !== showWarmthAlert) {
        this._hudCache.warmthAlert = showWarmthAlert;
        this.elWarmthWrap.classList.toggle('is-cold-alert', showWarmthAlert);
      }

      const mins = Math.floor(this.countdown / 60);
      const secs = Math.floor(this.countdown % 60);
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.setHudText('timer', this.elHudTimer, timeStr);

      const urgent = this.countdown <= ((this.debug && this.debug.dawnThreshold) || 60);
      if (this.elTimerCard && this._hudCache.urgent !== urgent) {
        this._hudCache.urgent = urgent;
        this.elTimerCard.classList.toggle('urgent', urgent);
      }

      let statusStr = '';
      if (this.mode === 'dialogue') statusStr = i18n.t('hud.pausedStory');
      else if (this.mode === 'puzzle') statusStr = i18n.t('hud.pausedPuzzle');
      else if (this.mode === 'map') statusStr = i18n.t('hud.pausedMap');
      else if (this.mode === 'note') statusStr = i18n.t('hud.pausedNote');
      this.setHudText('timerStatus', this.elTimerStatus, statusStr);

      if (this.elBtnKevinChat && this._hudCache.hasKevin !== Boolean(this.state.hasKevin)) {
        this._hudCache.hasKevin = Boolean(this.state.hasKevin);
        this.elBtnKevinChat.classList.toggle('hidden', !this.state.hasKevin);
      }
      const felixGlow = this.state.felixSenseTimer > 0;
      if (this._hudCache.felixGlow !== felixGlow) {
        this._hudCache.felixGlow = felixGlow;
        if (this.elBtnFelixChat) this.elBtnFelixChat.classList.toggle('active-glow', felixGlow);
        if (this.elBtnHudFelix) this.elBtnHudFelix.classList.toggle('active-glow', felixGlow);
      }

      // Unified single-source-of-truth visibility: show HUD overlays strictly during active gameplay
      const isPlaying = this.mode === 'playing';
      if (this._hudCache.isPlaying !== isPlaying) {
        this._hudCache.isPlaying = isPlaying;
        if (this.elHud) this.elHud.classList.toggle('hidden', !isPlaying);
        if (this.elMinimapPanel) this.elMinimapPanel.classList.toggle('hidden', !isPlaying);
        if (this.elInventoryBar) this.elInventoryBar.classList.toggle('hidden', !isPlaying);
        if (!isPlaying) {
          this.hideInventoryTooltip(true);
          if (this.elPrompt) this.elPrompt.classList.add('hidden');
        }
      }
      if (this.elObjBanner) this.elObjBanner.classList.add('hidden');
      const objStr = i18n.t(lvl.objKey);
      this.setHudText('objText', this.elObjText, objStr);
      this.setHudText('pauseObj', this.elPauseObjText, objStr);

      if (this.elMinimapPanel) {
        const hintActive = this.state.felixHintTimer > 0;
        if (this._hudCache.hintActive !== hintActive) {
          this._hudCache.hintActive = hintActive;
          this.elMinimapPanel.classList.toggle('hint-active', hintActive);
          this.elMinimapPanel.setAttribute('data-hint-active', hintActive ? 'true' : 'false');
        }
        if (isPlaying && this.elMinimapCanvas) {
          const now = performance.now();
          if (forceMinimap || !this._lastMinimapDraw || (now - this._lastMinimapDraw) >= 66) {
            this._lastMinimapDraw = now;
            this.renderer.renderMinimap(this.elMinimapCanvas, this.state);
          }
        }
      }

      if (this.elBtnFelixHint) {
        const hintCd = Math.ceil(this.state.felixHintCooldownTimer || 0);
        const onCooldown = hintCd > 0;
        if (this._hudCache.hintCd !== hintCd) {
          this._hudCache.hintCd = hintCd;
          this.elBtnFelixHint.classList.toggle('on-cooldown', onCooldown);
          if (this.elFelixCooldown) {
            this.elFelixCooldown.textContent = onCooldown ? `${hintCd}s` : '';
            this.elFelixCooldown.classList.toggle('hidden', !onCooldown);
          }
        }
      }

      if (isPlaying && this.elInventoryBar) {
        this.renderInventoryBar();
      }

      if (this.elKeyringBar) {
        this.renderKeyringBar();
      }
      this.syncAdminShortcutVisibility();
    }

    updateParticles(dt) {
      const particles = this.state && this.state.particles;
      if (!particles) return;
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 120 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
    }

    createClockworkRoomState(level, forceSolved = false) {
      const rm = level && level.clockworkRoom;
      if (!rm) return null;
      if (rm.kind === 'mirrorGear') {
        return {
          kind: 'mirrorGear',
          left: forceSolved ? 0 : (rm.initLeft !== undefined ? rm.initLeft : 5),
          right: forceSolved ? 0 : (rm.initRight !== undefined ? rm.initRight : 5),
          clutchLocked: false,
          solved: Boolean(forceSolved),
          flashTimer: 0
        };
      }
      if (rm.kind === 'keyWing') {
        return {
          kind: 'keyWing',
          keys: {
            tarnished: Boolean(forceSolved),
            frosted: Boolean(forceSolved),
            masterwork: Boolean(forceSolved)
          },
          activeKey: forceSolved ? 'masterwork' : null,
          frostedWarmed: Boolean(forceSolved),
          auxUnlocked: Boolean(forceSolved),
          gateUnlocked: Boolean(forceSolved),
          solved: Boolean(forceSolved),
          flashTimer: 0
        };
      }
      if (rm.kind === 'gateMaze') {
        return {
          kind: 'gateMaze',
          g1Open: !forceSolved,
          g2Open: Boolean(forceSolved),
          g_upOpen: true,
          g_deadOpen: false,
          g3Open: Boolean(forceSolved),
          resetPulledTimer: 0,
          solved: Boolean(forceSolved)
        };
      }
      if (rm.kind === 'shadowLock') {
        return {
          kind: 'shadowLock',
          tickCount: 0,
          tickAccum: 0,
          alignTimer: 0,
          aligned: false,
          stepA: 0,
          stepB: 0,
          solved: Boolean(forceSolved),
          flashTimer: 0
        };
      }
      return null;
    }

    collectAllRoomStatesForSave(activeLvl) {
      const map = this.savedRoomStates ? JSON.parse(JSON.stringify(this.savedRoomStates)) : {};
      if (activeLvl && activeLvl.clockworkRoom && activeLvl.roomState) {
        map[activeLvl.clockworkRoom.id] = JSON.parse(JSON.stringify(activeLvl.roomState));
      }
      return map;
    }

    renderKeyringBar() {
      if (!this.elKeyringBar || !this.elKeyringSlots) return;
      const lvl = this.state && this.state.level;
      const rs = lvl && lvl.roomState;
      const show = (
        (this.mode === 'playing' || this.mode === 'paused') &&
        rs &&
        rs.kind === 'keyWing' &&
        !rs.solved &&
        rs.keys &&
        (rs.keys.tarnished || rs.keys.frosted || rs.keys.masterwork)
      );
      this.elKeyringBar.classList.toggle('hidden', !show);
      if (!show) return;

      const sig = JSON.stringify({
        lang: i18n.getLanguage(),
        keys: rs.keys,
        warm: rs.frostedWarmed,
        active: rs.activeKey
      });
      if (sig === this._lastKeyringRenderKey) return;
      this._lastKeyringRenderKey = sig;

      this.elKeyringSlots.innerHTML = '';
      const defs = [
        { id: 'tarnished', spr: 'wing_key_tarnished', labelKey: 'keyring.tarnished', num: '1' },
        {
          id: 'frosted',
          spr: rs.frostedWarmed ? 'wing_key_frosted_warm' : 'wing_key_frosted',
          labelKey: rs.frostedWarmed ? 'keyring.frostedWarm' : 'keyring.frosted',
          num: '2'
        },
        { id: 'masterwork', spr: 'wing_key_masterwork', labelKey: 'keyring.masterwork', num: '3' }
      ];

      defs.forEach((d) => {
        const has = Boolean(rs.keys && rs.keys[d.id]);
        const active = rs.activeKey === d.id && has;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `keyring-btn${active ? ' is-active' : ''}${has ? '' : ' is-missing'}`;
        btn.setAttribute('data-wing-key', d.id);
        btn.setAttribute('data-has-key', has ? 'true' : 'false');
        if (d.id === 'frosted' && has) {
          btn.setAttribute('data-frosted', rs.frostedWarmed ? 'warm' : 'cold');
        }

        const c = document.createElement('canvas');
        c.className = 'keyring-icon';
        c.width = 16;
        c.height = 16;
        if (this.renderer && this.renderer.sprites) {
          const spr = this.renderer.sprites.get(d.spr, 1);
          const ctx = c.getContext('2d');
          if (ctx && spr) {
            ctx.imageSmoothingEnabled = false;
            ctx.clearRect(0, 0, 16, 16);
            ctx.drawImage(spr, 0, 0);
          }
        }
        btn.appendChild(c);

        const lbl = document.createElement('span');
        lbl.textContent = `[${d.num}] ${i18n.t(d.labelKey)}`;
        btn.appendChild(lbl);

        if (has) {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            rs.activeKey = d.id;
            audio.playClick();
            this._lastKeyringRenderKey = '';
            this.renderKeyringBar();
          });
        } else {
          btn.disabled = true;
        }
        this.elKeyringSlots.appendChild(btn);
      });
    }

    getActiveSolidGates(lvl) {
      const rm = lvl && lvl.clockworkRoom;
      const rs = lvl && lvl.roomState;
      if (!rm || !rs) return [];
      const barriers = [];
      if (rm.kind === 'mirrorGear' || rm.kind === 'keyWing' || rm.kind === 'shadowLock') {
        if (!rs.solved) {
          barriers.push({ x: rm.gateX, topY: rm.gateTopY, bottomY: rm.gateBottomY });
        }
      } else if (rm.kind === 'gateMaze') {
        const g = rm.gates;
        if (!rs.g1Open) barriers.push(g.g1);
        if (!rs.g2Open) barriers.push(g.g2);
        if (!rs.g_upOpen) barriers.push(g.g_up);
        if (!rs.g_deadOpen) barriers.push(g.g_dead);
        if (!rs.g3Open) barriers.push(g.g3);
        if (!rs.solved) barriers.push(g.g_floor);
      }
      return barriers;
    }

    updateClockworkRoom(dt) {
      const st = this.state;
      const lvl = st && st.level;
      const p = st && st.player;
      if (!lvl || !lvl.clockworkRoom || !lvl.roomState || !p) return;
      const rm = lvl.clockworkRoom;
      const rs = lvl.roomState;
      const prof = this.getDifficultyProfile();
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h;

      if (rs.flashTimer > 0) rs.flashTimer = Math.max(0, rs.flashTimer - dt);
      if (rs.resetPulledTimer > 0) rs.resetPulledTimer = Math.max(0, rs.resetPulledTimer - dt);

      if (rm.kind === 'keyWing' && !rs.solved && rs.keys && rs.keys.frosted && !rs.frostedWarmed) {
        const nearLitLantern = (lvl.lanterns || []).some((l) => l.lit && Math.hypot(pcx - l.x, pcy - l.y) < 82);
        const nearVent = Math.hypot(pcx - rm.heatVentX, pcy - rm.y) < 82;
        if (nearLitLantern || nearVent) {
          rs.frostedWarmed = true;
          rs.activeKey = 'frosted';
          audio.playWarmMelt();
          this.spawnParticles(pcx, p.y + 18, '#ffd659', 18, 125);
          this.spawnParticles(pcx, p.y + 18, '#5eead4', 12, 95);
          this.showToast(i18n.t('toast.keyFrostedWarmed'), 4200);
          this.renderKeyringBar();
        }
      } else if (rm.kind === 'gateMaze' && !rs.solved && rs.g1Open) {
        if (Math.abs(pcy - rm.plateP1.y) < 16 && Math.abs(pcx - rm.plateP1.x) < 28) {
          rs.g1Open = false;
          rs.g2Open = true;
          audio.playGearShift();
          this.spawnParticles(rm.gates.g1.x, 220, '#f59e0b', 14, 90);
          this.spawnParticles(rm.gates.g2.x, 220, '#5eead4', 16, 100);
          this.showToast(i18n.t('toast.gatePlate'), 3800);
        }
      } else if (rm.kind === 'shadowLock') {
        const pendMult = Math.max(0.2, Math.min(4, (this.debug && this.debug.pendulumSpeed) || 1));
        rs.tickAccum += dt;
        const period = (prof.shadowTickPeriod || 0.7) / pendMult;
        const grace = prof.shadowGraceBeats || 0;
        if (rs.tickAccum >= period) {
          rs.tickAccum -= period;
          rs.tickCount = (rs.tickCount + 1) % 1200;
          rs.stepA = rs.tickCount % rm.periodA;
          rs.stepB = rs.tickCount % rm.periodB;
          if (!rs.solved && Math.abs(pcx - rm.runeX) < 360) {
            audio.playClockTick();
          }
          const isAlignedBeat = (
            Math.abs(rs.stepA - rm.alignStepA) <= grace &&
            Math.abs(rs.stepB - rm.alignStepB) <= grace
          );
          if (!rs.solved && isAlignedBeat) {
            if (!rs.aligned && Math.abs(pcx - rm.runeX) < 380) {
              audio.playShadowBeatAlign();
            }
            rs.alignTimer = prof.shadowWindow || 2.2;
            this.spawnParticles(rm.runeX, rm.runeY - 46, '#ffd659', 12, 70);
          }
        }
        if (rs.alignTimer > 0) {
          rs.alignTimer = Math.max(0, rs.alignTimer - dt);
        }
        rs.aligned = !rs.solved && rs.alignTimer > 0;
      }
    }

    getClockworkRoomAction(lvl, pcx, pcy) {
      const rm = lvl.clockworkRoom;
      const rs = lvl.roomState;
      if (!rm || !rs) return null;

      if (rm.clueX && Math.hypot(pcx - rm.clueX, pcy - rm.y) < 54) {
        return {
          key: 'E',
          label: i18n.t('prompt.readPlaque'),
          run: () => {
            audio.playClick();
            this.showToast(i18n.t(rm.clueKey), 5600);
          }
        };
      }

      if (rm.kind === 'mirrorGear') {
        if (!rs.solved && Math.hypot(pcx - rm.driveLeverX, pcy - rm.y) < 54) {
          return {
            key: 'E',
            label: i18n.t('prompt.lever'),
            run: () => {
              if (!rs.clutchLocked) {
                rs.left = (rs.left + 1) % rm.steps;
              }
              rs.right = (rs.right + rm.steps - 1) % rm.steps;
              if (rs.left === 0 && rs.right === 0) {
                rs.solved = true;
                this.solvedChambers.mirrorGear = true;
                audio.playPuzzleSolve();
                this.spawnParticles(rm.gateX, rm.y - 60, '#ffd659', 26, 150);
                this.showToast(i18n.t('toast.mirrorSolved'), 4200);
              } else {
                audio.playGearShift();
                this.spawnParticles(rm.gearsCenterX, rm.gearsY, '#ffd659', 8, 70);
                this.showToast(i18n.t('toast.mirrorShift', { l: rs.left, r: rs.right }), 2400);
              }
            }
          };
        }
        if (!rs.solved && Math.hypot(pcx - rm.clutchLeverX, pcy - rm.y) < 54) {
          return {
            key: 'E',
            label: i18n.t('prompt.clutch'),
            run: () => {
              rs.clutchLocked = !rs.clutchLocked;
              audio.playGearShift();
              this.spawnParticles(rm.gearsCenterX - 55, rm.gearsY, rs.clutchLocked ? '#5eead4' : '#f59e0b', 10, 75);
              this.showToast(i18n.t(rs.clutchLocked ? 'toast.mirrorClutchOn' : 'toast.mirrorClutchOff'), 2600);
            }
          };
        }
        if (!rs.solved && Math.hypot(pcx - rm.resetX, pcy - rm.y) < 54) {
          return {
            key: 'E',
            label: i18n.t('prompt.resetCrank'),
            run: () => {
              rs.left = rm.initLeft;
              rs.right = rm.initRight;
              rs.clutchLocked = false;
              audio.playGearShift();
              this.showToast(i18n.t('toast.mirrorReset'), 2600);
            }
          };
        }
      } else if (rm.kind === 'keyWing') {
        const nearbyKey = (rm.keys || []).find(
          (k) => !rs.keys[k.id] && Math.hypot(pcx - k.x, pcy - k.y) < 56
        );
        if (nearbyKey) {
          return {
            key: 'E',
            label: i18n.t('prompt.pickupKey'),
            run: () => {
              rs.keys[nearbyKey.id] = true;
              rs.activeKey = nearbyKey.id;
              audio.playCollect(nearbyKey.id === 'masterwork' ? 'key' : 'gear');
              this.spawnParticles(nearbyKey.x, nearbyKey.y - 16, nearbyKey.id === 'frosted' ? '#bae6fd' : '#ffd659', 14, 90);
              const pickMsg = nearbyKey.id === 'tarnished'
                ? 'toast.keyPickTarnished'
                : nearbyKey.id === 'frosted'
                  ? 'toast.keyPickFrosted'
                  : 'toast.keyPickMaster';
              this.showToast(i18n.t(pickMsg), 3600);
              this._lastKeyringRenderKey = '';
              this.renderKeyringBar();
            }
          };
        }
        if (!rs.auxUnlocked && Math.hypot(pcx - rm.auxLockX, pcy - rm.y) < 48) {
          return {
            key: 'E',
            label: i18n.t('prompt.tryAuxLock'),
            run: () => {
              if (!rs.activeKey || !rs.keys[rs.activeKey]) {
                audio.playDullClink();
                this.showToast(i18n.t('toast.keyNeedAny'), 3200);
                return;
              }
              if (rs.activeKey === 'tarnished') {
                audio.playDullClink();
                this.showToast(i18n.t('toast.keyTarnishedJam'), 3200);
                return;
              }
              if (rs.activeKey === 'frosted') {
                if (!rs.frostedWarmed) {
                  audio.playChill();
                  this.showToast(i18n.t('toast.keyFrostedCold'), 3600);
                  return;
                }
                rs.auxUnlocked = true;
                if (rs.keys.masterwork) rs.activeKey = 'masterwork';
                audio.playStageClear();
                this.spawnParticles(rm.auxLockX, rm.y - 26, '#5eead4', 18, 110);
                this.showToast(i18n.t('toast.keyAuxOpen'), 3600);
                this._lastKeyringRenderKey = '';
                this.renderKeyringBar();
                return;
              }
              audio.playDullClink();
              this.showToast(i18n.t('toast.keyAuxWrong'), 3000);
            }
          };
        }
        if (!rs.gateUnlocked && Math.hypot(pcx - rm.mainLockX, pcy - rm.y) < 52) {
          return {
            key: 'E',
            label: i18n.t('prompt.tryMainLock'),
            run: () => {
              if (!rs.activeKey || !rs.keys[rs.activeKey]) {
                audio.playDullClink();
                this.showToast(i18n.t('toast.keyNeedAny'), 3200);
                return;
              }
              if (rs.activeKey === 'tarnished') {
                audio.playDullClink();
                this.showToast(i18n.t('toast.keyTarnishedJam'), 3200);
                return;
              }
              if (rs.activeKey === 'frosted') {
                if (!rs.frostedWarmed) {
                  audio.playChill();
                  this.showToast(i18n.t('toast.keyFrostedCold'), 3600);
                } else {
                  audio.playDullClink();
                  this.showToast(i18n.t('toast.keyMainWrong'), 3200);
                }
                return;
              }
              if (!rs.auxUnlocked) {
                audio.playChill();
                this.showToast(i18n.t('toast.keyNeedAuxFirst'), 3600);
                return;
              }
              rs.gateUnlocked = true;
              rs.solved = true;
              this.solvedChambers.keyWing = true;
              audio.playPuzzleSolve();
              this.spawnParticles(rm.gateX, rm.y - 60, '#ffd659', 28, 155);
              this.showToast(i18n.t('toast.keyMainOpen'), 4200);
              this._lastKeyringRenderKey = '';
              this.renderKeyringBar();
            }
          };
        }
      } else if (rm.kind === 'gateMaze') {
        if (!rs.solved && Math.hypot(pcx - rm.resetX, pcy - rm.resetY) < 54) {
          return {
            key: 'E',
            label: i18n.t('prompt.resetCrank'),
            run: () => {
              rs.g1Open = true;
              rs.g2Open = false;
              rs.g_upOpen = true;
              rs.g_deadOpen = false;
              rs.g3Open = false;
              rs.resetPulledTimer = 0.6;
              audio.playGearShift();
              this.spawnParticles(rm.resetX, rm.resetY - 22, '#38bdf8', 14, 90);
              this.showToast(i18n.t('toast.gateReset'), 3200);
            }
          };
        }
        if (!rs.solved && !rs.g_deadOpen && Math.hypot(pcx - rm.turnstileLow.x, pcy - rm.turnstileLow.y) < 52) {
          return {
            key: 'E',
            label: i18n.t('prompt.turnstile'),
            run: () => {
              rs.g_deadOpen = true;
              rs.g_upOpen = false;
              rs.g2Open = false;
              audio.playGearShift();
              this.spawnParticles(rm.gates.g_dead.x, rm.turnstileLow.y - 24, '#f59e0b', 14, 90);
              this.showToast(i18n.t('toast.gateDeadEnd'), 4200);
            }
          };
        }
        if (!rs.solved && Math.hypot(pcx - rm.turnstileHigh.x, pcy - rm.turnstileHigh.y) < 52) {
          return {
            key: 'E',
            label: i18n.t('prompt.turnstile'),
            run: () => {
              rs.g2Open = false;
              rs.g3Open = true;
              rs.solved = true;
              this.solvedChambers.gateMaze = true;
              audio.playPuzzleSolve();
              this.spawnParticles(rm.gates.g3.x, rm.turnstileHigh.y - 24, '#ffd659', 26, 145);
              this.showToast(i18n.t('toast.gateSolved'), 4200);
            }
          };
        }
      } else if (rm.kind === 'shadowLock') {
        if (!rs.solved && Math.hypot(pcx - rm.runeX, pcy - rm.runeY) < 60) {
          return {
            key: 'E',
            label: i18n.t('prompt.shadowLock'),
            run: () => {
              if (rs.aligned) {
                rs.solved = true;
                this.solvedChambers.shadowLock = true;
                audio.playPuzzleSolve();
                this.spawnParticles(rm.runeX, rm.runeY - 40, '#ffd659', 26, 150);
                this.spawnParticles(rm.runeX, rm.runeY - 40, '#5eead4', 18, 120);
                this.showToast(i18n.t('toast.shadowSolved'), 4500);
              } else {
                rs.flashTimer = 0.65;
                audio.playStepUndo();
                const untilNext = ((3 - ((rs.tickCount || 0) % 12)) + 12) % 12 || 12;
                this.showToast(i18n.t('toast.shadowApproach', { beats: untilNext }), 3000);
              }
            }
          };
        }
      }
      return null;
    }

    loop(now) {
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (this.mode === 'splash') {
        this.updateSplash(dt);
        this.renderer.renderSplashScene(this.splash);
      } else if (this.mode === 'menu') {
        this.state.time += dt;
        if (this.splash.menuReveal > 0) {
          this.splash.menuReveal = Math.max(0, this.splash.menuReveal - dt / (this.splash.menuRevealDuration || 0.65));
        }
        this.updateGrinchEasterEgg(dt);
        this.renderer.updateMenuLights(dt);
        this.renderer.updateAmbientEffects(dt, -12, this.getRenderSettings());
        this.renderer.renderMenuScene(this.state.time, this.getRenderSettings(), this.grinch, this.splash.menuReveal);
      } else if (
        this.mode === 'cinematic' ||
        ((this.mode === 'ending' || this.mode === 'transition') && this.wonFinale && this.cinematic)
      ) {
        this.updateEndingCinematic(dt);
        this.renderer.updateAmbientEffects(dt, -8, this.getRenderSettings());
        this.renderer.renderEndingCinematic(this.cinematic, this.getRenderSettings());
      } else {
        if (this.mode === 'playing') {
          this.updatePlaying(dt);
        } else if (this.mode === 'dialogue' || this.mode === 'puzzle' || this.mode === 'ending' || this.mode === 'map' || this.mode === 'note') {
          this.state.time += dt;
          if (this.mode === 'dialogue') {
            this.updateDialogueTypewriter(dt);
          } else if (this.mode === 'map' && this.elWorldMapCanvas) {
            this.renderer.renderExpandedWorldMap(this.elWorldMapCanvas, this.getWorldMapContextState());
          }
          this.renderer.updateAmbientEffects(dt, this.state.level ? this.state.level.wind : -15, this.getRenderSettings());
          this.updateParticles(dt);
          this.refreshHUD();
        }
        if (this.state.level) {
          this.renderer.renderWorld(this.state, this.getRenderSettings());
        }
      }

      this.justPressed = {};
      requestAnimationFrame((t) => this.loop(t));
    }

    triggerFelixSense() {
      const st = this.state;
      if (!st || !st.level) return;
      st.felixSenseTimer = 5.5;
      audio.playFelixMeow();
      this.spawnParticles(st.felix.x + 12, st.felix.y + 8, '#ffd966', 14, 95);
      this.showToast(i18n.t('toast.felix'));
      if (achievements) achievements.unlock('felix_detective');
    }

    triggerNoteShortcut() {
      const lvl = this.state && this.state.level;
      if (!lvl) return;
      audio.playClick();
      this.showToast(i18n.t(lvl.clueKey), 5200);
    }

    updatePlaying(dt) {
      const st = this.state;
      const lvl = st.level;
      const p = st.player;
      const prof = this.getDifficultyProfile();
      st.time += dt;

      // Countdown Clock
      this.countdown = Math.max(0, this.countdown - dt);
      if (this.countdown <= 0) {
        this.triggerEnding(false);
        return;
      }

      if (st.felixSenseTimer > 0) st.felixSenseTimer = Math.max(0, st.felixSenseTimer - dt);
      if (st.felixHintTimer > 0) st.felixHintTimer = Math.max(0, st.felixHintTimer - dt);
      if (st.felixHintCooldownTimer > 0) st.felixHintCooldownTimer = Math.max(0, st.felixHintCooldownTimer - dt);
      if (st.felixBubbleTimer > 0) st.felixBubbleTimer = Math.max(0, st.felixBubbleTimer - dt);
      if (st.invulnTimer > 0) st.invulnTimer = Math.max(0, st.invulnTimer - dt);
      if (st.shakeTime > 0) st.shakeTime = Math.max(0, st.shakeTime - dt);

      // Update moving & fragile cracking ice platforms
      const breakLimit = prof.fragileIceTime;
      lvl.platforms.forEach((plat) => {
        if (plat.moveY) {
          plat.currentY = plat.baseY + Math.sin(st.time * (plat.speed || 1.5)) * plat.moveY;
        }
        if (plat.type === 'fragile_ice') {
          if (plat.broken) {
            plat.respawnTimer -= dt;
            if (plat.respawnTimer <= 0) {
              plat.broken = false;
              plat.crackTimer = 0;
              this.spawnParticles(plat.x + plat.w * 0.5, plat.y, '#bae6fd', 10, 70);
            }
          } else if (p.standingPlat === plat) {
            const prevCrack = plat.crackTimer;
            plat.crackTimer += dt;
            if ((prevCrack < breakLimit * 0.3 && plat.crackTimer >= breakLimit * 0.3) || (prevCrack < breakLimit * 0.68 && plat.crackTimer >= breakLimit * 0.68)) {
              audio.playIceCrack();
              this.spawnParticles(plat.x + plat.w * 0.5, plat.y + 8, '#7dd3fc', 6, 65);
            }
            if (plat.crackTimer >= breakLimit) {
              plat.broken = true;
              plat.respawnTimer = 2.6;
              plat.crackTimer = 0;
              p.standingPlat = null;
              p.onGround = false;
              audio.playIceCrack();
              this.spawnParticles(plat.x + plat.w * 0.5, plat.y + 6, '#38bdf8', 18, 120);
            }
          } else if (plat.crackTimer > 0) {
            plat.crackTimer = Math.max(0, plat.crackTimer - dt * 0.6);
          }
        }
      });

      // Controls: Felix Starlight Sense
      if (this.justPressed[this.keybindings.callFelix]) {
        this.triggerFelixSense();
      }

      // Controls: Eat / Share Gingerbread Cookie (C, unless rebound)
      if (this.justPressed['KeyC'] && !this.isKeyAssigned('KeyC')) {
        if (this.cookies > 0) {
          this.cookies--;
          st.warmth = Math.min(100, st.warmth + 40);
          this.warmth = st.warmth;
          audio.playCookie();
          this.spawnParticles(p.x + p.w * 0.5, p.y + 20, '#f59e0b', 16, 100);
          this.showToast(i18n.t('toast.cookieEat'));
        } else {
          this.showToast(i18n.t('toast.cookieNone'));
        }
      }

      // Controls: Felix Hint to Unsolved Puzzle (H, unless rebound)
      if (this.justPressed['KeyH'] && !this.isKeyAssigned('KeyH')) {
        this.triggerFelixHint();
      }

      // Controls: Letters / Postcards & Alistair's Note
      if (this.justPressed[this.keybindings.notes]) {
        this.triggerNoteShortcut();
      }

      // Horizontal Movement + Ice Slippery Traction!
      const moveLeft = Boolean(this.keys[this.keybindings.moveLeft] || (!this.isKeyAssigned('ArrowLeft') && this.keys['ArrowLeft']));
      const moveRight = Boolean(this.keys[this.keybindings.moveRight] || (!this.isKeyAssigned('ArrowRight') && this.keys['ArrowRight']));
      p.crouching = Boolean(this.keys[this.keybindings.moveDown] || (!this.isKeyAssigned('ArrowDown') && this.keys['ArrowDown']));

      const maxSpeed = p.crouching ? 135 : 285;
      const accel = p.onIce ? 780 : 2300;
      const decel = p.onIce ? 340 : 2500;

      if (moveLeft && !moveRight) {
        p.vx -= accel * dt;
        if (p.vx < -maxSpeed) p.vx = -maxSpeed;
        p.facing = -1;
      } else if (moveRight && !moveLeft) {
        p.vx += accel * dt;
        if (p.vx > maxSpeed) p.vx = maxSpeed;
        p.facing = 1;
      } else {
        if (p.vx > 0) p.vx = Math.max(0, p.vx - decel * dt);
        else if (p.vx < 0) p.vx = Math.min(0, p.vx + decel * dt);
      }

      // Smoothly sweep directional hand-lantern cone toward Mila's facing direction
      const targetLanternDir = p.facing || 1;
      const curLanternDir = typeof st.lanternDir === 'number' ? st.lanternDir : targetLanternDir;
      const nextLanternDir = curLanternDir + (targetLanternDir - curLanternDir) * Math.min(1, 6.2 * dt);
      st.lanternDir = Math.abs(targetLanternDir - nextLanternDir) < 0.01 ? targetLanternDir : nextLanternDir;
      if (this.elGameShell) {
        const roundedDir = st.lanternDir.toFixed(2);
        if (this._lastShellLanternDir !== roundedDir) {
          this._lastShellLanternDir = roundedDir;
          this.elGameShell.setAttribute('data-lantern-dir', roundedDir);
        }
        const fStr = String(targetLanternDir);
        if (this._lastShellPlayerFacing !== fStr) {
          this._lastShellPlayerFacing = fStr;
          this.elGameShell.setAttribute('data-player-facing', fStr);
        }
      }

      // Cyclic Sudden Blizzard Wind Gust Zone check (Telegraphed timing hazard!)
      st.inWindGust = false;
      st.windWarning = false;
      const pcx = p.x + p.w * 0.5;
      const nearCover = lvl.covers.some(
        (c) => Math.abs(pcx - (c.x + c.w * 0.5)) < c.w * 0.85 && Math.abs(p.y + p.h - c.y) < 38
      );
      for (const wz of lvl.windZones) {
        const cycle = wz.cycle || 0;
        let gustState = 'active';
        if (cycle > 0) {
          const tMod = (st.time + (wz.phase || 0)) % cycle;
          const warnDur = wz.warnDur || 0.9;
          const activeDur = wz.activeDur || 2.0;
          gustState = tMod < warnDur ? 'warn' : tMod < warnDur + activeDur ? 'active' : 'calm';
        }
        wz.state = gustState;
        const inZone = pcx >= wz.x && pcx <= wz.x + wz.w;
        if (inZone && gustState === 'warn') {
          st.windWarning = true;
        } else if (inZone && gustState === 'active' && !nearCover) {
          st.inWindGust = true;
          p.vx += wz.force * prof.windForceMult * dt;
        }
      }

      // Jump & Kevin Boost check
      const jumpJustPressed = Boolean(
        this.justPressed['Space'] ||
        this.justPressed[this.keybindings.moveUp] ||
        (!this.isKeyAssigned('ArrowUp') && this.justPressed['ArrowUp'])
      );
      if (jumpJustPressed) {
        p.jumpBuffer = prof.jumpBuffer;
      } else if (p.jumpBuffer > 0) {
        p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      }

      if (p.onGround) {
        p.coyoteTimer = prof.coyoteTime;
      } else if (p.coyoteTimer > 0) {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      const nearBoost = st.hasKevin
        ? lvl.boostSpots.find((b) => Math.abs(pcx - b.x) < 62 && Math.abs(p.y + p.h - b.y) < 42)
        : null;

      if (p.jumpBuffer > 0 && p.coyoteTimer > 0) {
        p.vy = nearBoost ? -795 : -615;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.standingPlat = null;
        audio.playJump();
        this.spawnParticles(pcx, p.y + p.h, nearBoost ? '#5eead4' : '#e2e8f0', nearBoost ? 14 : 6, 80);
      }

      // Gravity
      p.vy += 1550 * dt;
      if (p.vy > 980) p.vy = 980;

      // Move X, Solid Clockwork Gates & Clamp to World
      const prevPx = p.x;
      p.x += p.vx * dt;
      const solidGates = this.getActiveSolidGates(lvl);
      for (const gate of solidGates) {
        const halfW = 10;
        if (p.y + p.h > gate.topY + 2 && p.y < gate.bottomY - 2) {
          if (p.x + p.w > gate.x - halfW && p.x < gate.x + halfW) {
            p.x = prevPx + p.w * 0.5 <= gate.x ? gate.x - halfW - p.w : gate.x + halfW;
            p.vx = 0;
          }
        }
      }
      if (p.x < 12) {
        p.x = 12;
        p.vx = 0;
      }
      if (p.x + p.w > lvl.width - 12) {
        p.x = lvl.width - 12 - p.w;
        p.vx = 0;
      }

      // Move Y & Platform Collisions
      const prevBottom = p.y + p.h;
      const wasOnGround = p.onGround;
      const prevStanding = p.standingPlat;
      p.y += p.vy * dt;
      p.onGround = false;
      p.onIce = false;
      p.standingPlat = null;

      for (const plat of lvl.platforms) {
        if (plat.broken) continue;
        const py = plat.currentY !== undefined ? plat.currentY : plat.y;
        const horizOverlap = p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2;
        if (!horizOverlap) continue;

        const stickySnap = prevStanding === plat && p.vy >= 0 && Math.abs(p.y + p.h - py) <= 24;
        if (plat.oneWay) {
          if ((p.vy >= 0 && prevBottom <= py + 14 && p.y + p.h >= py) || stickySnap) {
            p.y = py - p.h;
            p.vy = 0;
            p.onGround = true;
            p.onIce = plat.surface === 'ice';
            p.standingPlat = plat;
          }
        } else if (plat.solid) {
          if ((p.vy >= 0 && prevBottom <= py + 22 && p.y + p.h >= py) || stickySnap) {
            p.y = py - p.h;
            p.vy = 0;
            p.onGround = true;
            p.onIce = plat.surface === 'ice';
            p.standingPlat = plat;
          }
        }
      }

      if (!wasOnGround && p.onGround) {
        audio.playLand(p.onIce);
        const puffCol = p.onIce ? '#bae6fd' : lvl.theme === 'workshop' ? '#e3cfa5' : '#eef4ff';
        this.spawnParticles(pcx, p.y + p.h - 2, puffCol, 5, 55);
      }

      // Footsteps
      if (p.onGround && Math.abs(p.vx) > 40) {
        st.footstepTimer -= dt;
        if (st.footstepTimer <= 0) {
          audio.playFootstep(p.onIce);
          if (lvl.theme !== 'workshop') {
            this.spawnParticles(pcx - p.facing * 6, p.y + p.h - 2, p.onIce ? '#bae6fd' : '#eef4ff', 2, 35);
          }
          st.footstepTimer = p.onIce ? 0.34 : 0.28;
        }
      }

      // Gentle Snow Fall Respawn (Rooftops)
      if (p.y > 760) {
        this.respawnAtCheckpoint('toast.chilled');
        return;
      }

      // Warmth System: Lit Lanterns warm Mila; storm chills her gently
      const nearLitLantern = lvl.lanterns.some((l) => l.lit && Math.hypot(pcx - l.x, p.y + p.h - l.y) < 155);
      if (nearLitLantern || !lvl.storm) {
        st.warmth = Math.min(100, st.warmth + 16 * dt);
      } else {
        const drain = (st.inWindGust ? 6.5 : 2.1) * prof.coldDrainMult;
        st.warmth = Math.max(0, st.warmth - drain * dt);
        if (st.warmth <= 0) {
          if (this.cookies > 0) {
            this.cookies--;
            st.warmth = 45;
            audio.playCookie();
            this.showToast(i18n.t('toast.cookieEat'));
          } else {
            this.respawnAtCheckpoint('toast.chilled');
            return;
          }
        }
      }
      this.warmth = st.warmth;

      // Environmental Hazards: Falling Glacial Ice Blocks & Pressurized Steam Vents!
      for (const ice of lvl.fallingIce || []) {
        const cyc = ice.cycle || 4.2;
        ice.timer += dt;
        if (ice.state === 'hang') {
          ice.y = ice.topY;
          ice.vy = 0;
          if (ice.timer >= cyc * 0.45) {
            ice.state = 'warn';
            ice.timer = 0;
          }
        } else if (ice.state === 'warn') {
          ice.y = ice.topY;
          if (ice.timer >= 0.78) {
            ice.state = 'fall';
            ice.vy = 40;
            ice.timer = 0;
            audio.playIceCrack();
          }
        } else if (ice.state === 'fall') {
          ice.vy += 1180 * dt;
          ice.y += ice.vy * dt;
          if (
            st.invulnTimer <= 0 &&
            Math.abs(pcx - ice.x) < 25 &&
            Math.abs(p.y + 24 - ice.y) < 28
          ) {
            ice.state = 'shatter';
            ice.timer = 0;
            st.shakeTime = 0.24;
            st.invulnTimer = prof.invulnDuration;
            st.warmth = Math.max(0, st.warmth - Math.round(28 * prof.hazardDamageMult));
            p.vx = -p.facing * 170;
            p.vy = -210;
            audio.playIceCrack();
            this.spawnParticles(ice.x, ice.y, '#7dd3fc', 18, 130);
            this.showToast(i18n.t('toast.iceHit'), 2800);
          } else if (ice.y >= ice.groundY - 12) {
            ice.state = 'shatter';
            ice.timer = 0;
            this.spawnParticles(ice.x, ice.groundY - 8, '#bae6fd', 12, 95);
          }
        } else if (ice.state === 'shatter') {
          if (ice.timer >= 1.25) {
            ice.state = 'hang';
            ice.y = ice.topY;
            ice.timer = 0;
          }
        }
      }

      for (const sv of lvl.steamVents || []) {
        const cyc = sv.cycle || 3.8;
        const tMod = (st.time + (sv.phase || 0)) % cyc;
        const warnDur = sv.warnDur || 0.8;
        const activeDur = sv.activeDur || 1.2;
        const prevState = sv.state;
        sv.state = tMod < warnDur ? 'warn' : tMod < warnDur + activeDur ? 'active' : 'calm';
        if (prevState !== 'active' && sv.state === 'active' && Math.abs(pcx - sv.x) < 340) {
          audio.playSteamHiss();
        }
        if (
          sv.state === 'active' &&
          st.invulnTimer <= 0 &&
          Math.abs(pcx - sv.x) < 24 &&
          p.y + p.h > sv.y - 108 &&
          p.y < sv.y + 6
        ) {
          st.invulnTimer = prof.invulnDuration;
          st.shakeTime = 0.2;
          st.warmth = Math.max(0, st.warmth - Math.round(18 * prof.hazardDamageMult));
          p.vy = -380;
          p.vx = -p.facing * 190;
          audio.playSteamHiss();
          this.spawnParticles(sv.x, sv.y - 36, '#fff5bf', 16, 120);
          this.showToast(i18n.t('toast.steamHit'), 2600);
        }
      }

      // Hidden Felix Combination Clue Plaques Discovery!
      if (st.felixSenseTimer > 0 && lvl.hiddenClues && lvl.hiddenClues.length) {
        for (const cl of lvl.hiddenClues) {
          if (cl.discovered) continue;
          if (Math.hypot(pcx - cl.x, p.y + p.h - cl.y) < 250) {
            cl.discovered = true;
            puzzles.markClueDiscovered(cl.id);
            this.collectInventoryItem('mainspring_clue', 1);
            audio.playCollect('key');
            this.spawnParticles(cl.x, cl.y - 24, '#ffd659', 22, 130);
            this.showToast(i18n.t(cl.toastKey), 5200);
          }
        }
      }

      // Automatic Item Collection!
      for (const col of lvl.collectibles) {
        if (col.collected) continue;
        if (Math.hypot(pcx - col.x, p.y + 24 - col.y) < 44) {
          col.collected = true;
          audio.playCollect(col.kind);
          this.spawnParticles(col.x, col.y, '#ffd966', 18, 130);
          if (col.kind === 'gear') {
            this.totalGears++;
            this.countdown += prof.gearTimeBonus;
            this.collectInventoryItem('brass_gear', 1);
            this.showToast(i18n.t('toast.gear'));
            if (achievements) achievements.unlock('first_gear');
          } else {
            this.totalKeys++;
            this.countdown += prof.keyTimeBonus;
            st.warmth = Math.min(100, st.warmth + 25);
            this.collectInventoryItem('winding_key', 1);
            this.showToast(i18n.t('toast.key'));
          }
        }
      }

      // Polar Express Silver Sleigh Bell Easter Egg walk-over collection
      if (lvl.polarEasterEgg && !lvl.polarEasterEgg.collected) {
        const egg = lvl.polarEasterEgg;
        if (Math.hypot(pcx - egg.x, p.y + p.h - egg.y) < 42) {
          this.collectPolarBell(egg);
        }
      }

      // Tip Triggers
      if (lvl.tipTriggers) {
        for (const trig of lvl.tipTriggers) {
          if (!this.seenTriggers.has(trig.id) && pcx >= trig.x && pcx <= trig.x + trig.w) {
            this.seenTriggers.add(trig.id);
            this.startDialogue(trig.dialogue);
            return;
          }
        }
      }

      // Shadows of Time Patrol & Stealth Detection (Zero Combat!)
      const hiddenBehindCover = p.crouching && nearCover;
      for (const s of lvl.shadows) {
        s.x += s.vx * prof.shadowSpeedMult * dt;
        if (s.x < s.minX) {
          s.x = s.minX;
          s.vx = Math.abs(s.speed);
        } else if (s.x > s.maxX) {
          s.x = s.maxX;
          s.vx = -Math.abs(s.speed);
        }

        if (st.invulnTimer <= 0 && !hiddenBehindCover) {
          const dir = s.vx >= 0 ? 1 : -1;
          const dx = pcx - s.x;
          const dy = Math.abs(p.y + 24 - s.y);
          const effGaze = s.gazeRange * prof.shadowGazeMult;
          const inGaze = dir > 0 ? dx > -18 && dx < effGaze : dx < 18 && dx > -effGaze;
          if (inGaze && dy < 48) {
            st.shakeTime = 0.25;
            this.respawnAtCheckpoint('toast.shadow');
            return;
          }
        }
      }

      // Companions & NPC Schedule Routines
      this.updateNpcSchedules(dt);

      // Clockwork Puzzle Chambers (Warming keys, Pressure Plates, Tick-Offset Shadows)
      this.updateClockworkRoom(dt);

      const prevFelixX = st.felix.x;
      const prevFelixY = st.felix.y;
      const mech = lvl.puzzleTerminal;
      const nearSolvedMech = Boolean(st.puzzleSolved && mech && Math.hypot(p.x - mech.x, p.y + p.h - mech.y) < 340);

      if (st.felixHintTimer > 0 && st.felixHintTarget) {
        st.felix.activity = 'hint';
        const target = st.felixHintTarget;
        const visMinX = st.camera.x + 42;
        const visMaxX = st.camera.x + 1238;
        const dirToTarget = target.x >= p.x ? 1 : -1;
        const onScreen = target.x >= visMinX && target.x <= visMaxX;
        const goalX = onScreen
          ? Math.max(visMinX, Math.min(visMaxX, target.x - dirToTarget * 34))
          : (dirToTarget > 0 ? visMaxX : visMinX);
        const groundY = lvl.platforms[0] ? lvl.platforms[0].y - 22 : p.y + p.h - 22;
        const goalY = onScreen
          ? (target.y - 22)
          : Math.min(groundY, Math.max(target.y - 22, p.y + p.h - 22));

        const dx = goalX - st.felix.x;
        const maxSprint = 395 * dt;
        st.felix.x += Math.abs(dx) > maxSprint ? Math.sign(dx) * maxSprint : dx;
        st.felix.y += (goalY - st.felix.y) * Math.min(1, 6.8 * dt);
        st.felix.vx = (st.felix.x - prevFelixX) / dt;
        st.felix.vy = (st.felix.y - prevFelixY) / dt;
        st.felix.facing = Math.abs(st.felix.vx) > 12
          ? (st.felix.vx > 0 ? 1 : -1)
          : (target.x >= st.felix.x ? 1 : -1);
        const remX = target.x - st.felix.x;
        st.felixBubbleDir = Math.abs(remX) <= 58 ? 0 : (remX > 0 ? 1 : -1);
      } else if (nearSolvedMech && Math.abs(p.vx) < 12 && this.mode === 'playing') {
        // Felix playfully patrols back & forth beside the awakened central clockwork mechanism!
        st.felix.activity = 'patrolling';
        const b = this.getSupportingPlatformBounds(lvl, mech.x, mech.y);
        const pMin = Math.max(b.minX, mech.x - 120);
        const pMax = Math.min(b.maxX, mech.x + 45);
        if (!st.felix.patrolDir) st.felix.patrolDir = 1;
        const patrolSpeed = 58;
        st.felix.x += st.felix.patrolDir * patrolSpeed * dt;
        if (st.felix.x >= pMax) {
          st.felix.x = pMax;
          st.felix.patrolDir = -1;
        } else if (st.felix.x <= pMin) {
          st.felix.x = pMin;
          st.felix.patrolDir = 1;
        }
        st.felix.y += ((mech.y - 22) - st.felix.y) * Math.min(1, 7.0 * dt);
        st.felix.vx = st.felix.patrolDir * patrolSpeed;
        st.felix.vy = (st.felix.y - prevFelixY) / dt;
        st.felix.facing = st.felix.patrolDir;
      } else {
        st.felix.activity = 'follow';
        const targetFelixX = p.x - p.facing * 38;
        const targetFelixY = p.y + p.h - 22;
        st.felix.x += (targetFelixX - st.felix.x) * Math.min(1, 5.5 * dt);
        st.felix.y += (targetFelixY - st.felix.y) * Math.min(1, 6.2 * dt);
        st.felix.vx = (st.felix.x - prevFelixX) / dt;
        st.felix.vy = (st.felix.y - prevFelixY) / dt;
        if (Math.abs(st.felix.vx) > 12) {
          st.felix.facing = st.felix.vx > 0 ? 1 : -1;
        } else {
          st.felix.facing = p.facing;
        }
      }

      if (st.hasKevin) {
        const isTowerRestored = Boolean(lvl.id === 'clocktower' && st.puzzleSolved);
        const kevinDestX = isTowerRestored
          ? 2165
          : (nearBoost ? nearBoost.x - 12 : p.x - p.facing * 56);
        const kevinDestY = isTowerRestored
          ? 275 - st.kevin.h
          : (nearBoost ? nearBoost.y - st.kevin.h : p.y + p.h - st.kevin.h);
        const prevKevinX = st.kevin.x;
        const prevKevinY = st.kevin.y;
        st.kevin.x += (kevinDestX - st.kevin.x) * Math.min(1, 4.8 * dt);
        st.kevin.y += (kevinDestY - st.kevin.y) * Math.min(1, 5.6 * dt);
        st.kevin.vx = (st.kevin.x - prevKevinX) / dt;
        st.kevin.vy = (st.kevin.y - prevKevinY) / dt;
        st.kevin.nearBoost = Boolean(nearBoost);
        st.kevin.activity = isTowerRestored ? 'looking_up' : (nearSolvedMech && Math.abs(st.kevin.vx) < 10 ? 'celebrating' : 'follow');
        st.kevin.facing = isTowerRestored ? 1 : (Math.abs(st.kevin.vx) > 10 ? (st.kevin.vx > 0 ? 1 : -1) : (st.kevin.x < p.x ? 1 : -1));
      }

      // Update particles
      this.updateParticles(dt);

      // Update Camera
      const targetCamX = Math.max(0, Math.min(lvl.width - 1280, p.x - 540));
      st.camera.x += (targetCamX - st.camera.x) * Math.min(1, 6.5 * dt);

      // Update Snow & Warm Ambient Motes
      this.renderer.updateAmbientEffects(dt, lvl.wind + (st.inWindGust ? -45 : 0), this.getRenderSettings());

      // Contextual Interactables & [E] Prompt
      this.handleInteractions(nearBoost);

      this.refreshHUD();
    }

    getNearestUnsolvedPuzzleTarget() {
      const st = this.state;
      const lvl = st && st.level;
      if (!lvl) return null;
      const rm = lvl.clockworkRoom;
      const rs = lvl.roomState;
      if (rm && rs && !rs.solved) {
        if (rm.kind === 'keyWing' && rs.keys && rs.keys.frosted && !rs.frostedWarmed) {
          return { x: rm.heatVentX, y: rm.y, kind: 'chamber' };
        }
        return { x: rm.hintX || rm.clueX, y: rm.hintY || rm.y, kind: 'chamber' };
      }
      if (lvl.puzzleTerminal && !st.puzzleSolved) {
        return { x: lvl.puzzleTerminal.x, y: lvl.puzzleTerminal.y, kind: 'puzzle' };
      }
      if (lvl.exitDoor) {
        return { x: lvl.exitDoor.x, y: lvl.exitDoor.y, kind: 'door' };
      }
      return null;
    }

    triggerFelixHint() {
      if (this.mode !== 'playing' || !this.state.level) return;
      const st = this.state;
      const prof = this.getDifficultyProfile();
      if (st.felixHintCooldownTimer > 0) {
        audio.playClick();
        this.showToast(
          i18n.t('toast.felixCooldown', { s: Math.ceil(st.felixHintCooldownTimer) }),
          2400
        );
        return;
      }

      const target = this.getNearestUnsolvedPuzzleTarget();
      audio.playFelixMeow();
      this.spawnParticles(st.felix.x + 12, st.felix.y + 8, '#ffd659', 16, 95);
      st.felixSenseTimer = Math.max(st.felixSenseTimer, prof.felixHintDuration * 0.75);
      st.felixBubbleTimer = prof.felixHintDuration;
      st.felixHintCooldownTimer = prof.felixHintCooldown;

      if (target) {
        st.felixHintTarget = target;
        st.felixHintTimer = prof.felixHintDuration;
        const remX = target.x - st.felix.x;
        st.felixBubbleDir = Math.abs(remX) <= 58 ? 0 : (remX > 0 ? 1 : -1);
        const toastKey = target.kind === 'chamber'
          ? 'toast.felixHintChamber'
          : target.kind === 'puzzle'
            ? 'toast.felixHint'
            : 'toast.felixHintExit';
        this.showToast(i18n.t(toastKey), 3600);
      } else {
        st.felixBubbleDir = 0;
      }
      if (achievements) achievements.unlock('felix_detective');
      this.refreshHUD();
      this.openFelixChat(true);
    }

    collectPolarBell(egg) {
      if (!egg || egg.collected) return;
      egg.collected = true;
      this.hasSilverBell = true;
      audio.setSilverBellUnlocked(true);
      audio.playSleighBell();

      this.spawnParticles(egg.x, egg.y - 16, '#eef4ff', 20, 130);
      this.spawnParticles(egg.x + 8, egg.y - 10, '#ffd659', 14, 110);

      if (this.elPolarPopup) {
        const titleEl = document.getElementById('polar-popup-title');
        const subEl = document.getElementById('polar-popup-sub');
        if (titleEl) titleEl.textContent = i18n.t('polar.foundTitle');
        if (subEl) subEl.textContent = i18n.t('polar.foundSub');
        this.elPolarPopup.classList.remove('hidden');
        if (this.polarPopupTimer) clearTimeout(this.polarPopupTimer);
        this.polarPopupTimer = setTimeout(() => {
          if (this.elPolarPopup) this.elPolarPopup.classList.add('hidden');
          this.polarPopupTimer = null;
        }, 4400);
      }
      this.collectInventoryItem('polar_bell', 1);
      this.refreshHUD();
      if (achievements) achievements.unlock('believe');
    }

    respawnAtCheckpoint(toastKey) {
      const prof = this.getDifficultyProfile();
      audio.playChill();
      this.countdown = Math.max(5, this.countdown - prof.respawnPenalty);
      this.state.warmth = 75;
      this.warmth = 75;
      if (this.state.level && this.state.level.platforms) {
        this.state.level.platforms.forEach((plat) => {
          if (plat.type === 'fragile_ice') {
            plat.broken = false;
            plat.crackTimer = 0;
            plat.respawnTimer = 0;
          }
        });
      }
      this.state.player.x = this.state.checkpoint.x;
      this.state.player.y = this.state.checkpoint.y - 52;
      this.state.player.vx = 0;
      this.state.player.vy = 0;
      this.state.invulnTimer = 2.0;
      this.showToast(i18n.t(toastKey), 3600);
    }

    handleInteractions(nearBoost) {
      const st = this.state;
      const lvl = st.level;
      const p = st.player;
      const pcx = p.x + p.w * 0.5;
      const pcy = p.y + p.h;

      let action = null;

      // 1. Unlit Lanterns
      const unlit = lvl.lanterns.find((l) => !l.lit && Math.hypot(pcx - l.x, pcy - l.y) < 64);
      if (unlit) {
        action = {
          key: 'E',
          label: i18n.t('prompt.lantern'),
          run: () => {
            const prof = this.getDifficultyProfile();
            unlit.lit = true;
            this.totalLightsRelit++;
            this.countdown += prof.lanternTimeBonus;
            st.warmth = Math.min(100, st.warmth + 35);
            st.checkpoint = { x: unlit.x - 12, y: unlit.y };
            audio.playLantern();
            this.spawnParticles(unlit.x, unlit.y - 80, '#ffd966', 24, 150);
            this.showToast(i18n.t('toast.lantern'));
            this.collectInventoryItem('lantern_core', 1);
            if (achievements) achievements.unlock('lantern_keeper');
          }
        };
      }

      // 2. NPCs (Alistair, Kevin, Mrs. Clara)
      if (!action) {
        const npc = lvl.npcs.find((n) => !n.hidden && Math.hypot(pcx - n.x, pcy - n.y) < 76);
        if (npc) {
          action = {
            key: 'E',
            label: npc.givesCookies ? i18n.t('prompt.cookies') : i18n.t('prompt.talk'),
            run: () => {
              npc.pausedForTalk = true;
              npc.vx = 0;
              npc.facing = p.x >= npc.x ? 1 : -1;
              this.activeDialogueNpc = npc;
              const dynamicScript = this.buildNpcDialogue(npc);
              this.startDialogue(dynamicScript, () => {
                if (npc.recruitsKevin) {
                  npc.hidden = true;
                  this.hasKevin = true;
                  st.hasKevin = true;
                  st.kevin.x = npc.x - 12;
                  st.kevin.y = npc.y - st.kevin.h;
                  this.spawnParticles(npc.x, npc.y - 24, '#5eead4', 20, 110);
                  if (achievements) achievements.unlock('true_friend');
                }
                if (npc.givesCookies) {
                  this.cookies = 3;
                  st.warmth = 100;
                  audio.playCookie();
                  this.showToast(i18n.t('toast.cookieGet'));
                  if (achievements) achievements.unlock('sweet_warmth');
                }
              });
            }
          };
        }
      }

      // 3. Puzzle Terminal
      if (!action && lvl.puzzleTerminal && !st.puzzleSolved) {
        const term = lvl.puzzleTerminal;
        if (Math.hypot(pcx - term.x, pcy - term.y) < 72) {
          action = {
            key: 'E',
            label: i18n.t('prompt.puzzle'),
            run: () => {
              if (lvl.clockworkRoom && lvl.clockworkRoom.kind === 'shadowLock' && lvl.roomState && !lvl.roomState.solved) {
                audio.playDullClink();
                this.showToast(i18n.t('toast.shadowBlockedHeart'), 3600);
                return;
              }
              this.mode = 'puzzle';
              this.refreshHUD(true);
              puzzles.open(
                term.id,
                () => {
                  st.puzzleSolved = true;
                  this.solvedPuzzles[lvl.id] = true;
                  this.markPuzzleItemsRepaired();
                  this.totalLightsRelit += 2;
                  this.spawnParticles(term.x, term.y - 34, '#ffd966', 30, 160);
                  if (term.isFinalHeart) {
                    this.triggerEnding(true);
                  }
                },
                () => {
                  if (this.mode === 'puzzle') {
                    this.mode = 'playing';
                    this.refreshHUD(true);
                  }
                }
              );
            }
          };
        }
      }

      // 3b. In-World Clockwork Chamber Mechanics (Mirror Gears, Decoy Keys, One-Way Gates, Shadow Lock)
      if (!action && lvl.clockworkRoom && lvl.roomState) {
        action = this.getClockworkRoomAction(lvl, pcx, pcy);
      }

      // Polar Express Snowdrift Easter Egg [E] inspect option
      if (!action && lvl.polarEasterEgg && !lvl.polarEasterEgg.collected) {
        const egg = lvl.polarEasterEgg;
        if (Math.hypot(pcx - egg.x, p.y + p.h - egg.y) < 68) {
          action = {
            key: 'E',
            label: i18n.t('prompt.bell'),
            run: () => this.collectPolarBell(egg)
          };
        }
      }

      // Collectible Winter Letters & Holiday Postcards [E] pickup/read option
      if (!action && lvl.letters && lvl.letters.length) {
        const note = lvl.letters.find((lt) => !lt.collected && Math.hypot(pcx - lt.x, pcy - lt.y) < 68);
        if (note) {
          action = {
            key: 'E',
            label: i18n.t(note.kind === 'postcard' ? 'prompt.postcard' : 'prompt.letter'),
            run: () => this.collectAndOpenLetter(note)
          };
        }
      }

      // 4. Exit Door
      if (!action && lvl.exitDoor) {
        const door = lvl.exitDoor;
        if (Math.hypot(pcx - door.x, pcy - door.y) < 68) {
          action = {
            key: 'E',
            label: i18n.t('prompt.door'),
            run: () => {
              if (door.requiresPuzzle && !st.puzzleSolved) {
                audio.playChill();
                this.showToast(i18n.t('toast.needPuzzle'));
                return;
              }
              const nextIdx = LEVEL_ORDER.indexOf(door.nextLevel);
              if (nextIdx >= 0) {
                audio.playLantern();
                this.transitionTo(i18n.t(LEVELS[door.nextLevel].nameKey), () => {
                  this.loadLevel(nextIdx);
                });
              }
            }
          };
        }
      }

      // 5. Kevin Boost prompt if standing on boost spot
      if (!action && nearBoost) {
        action = {
          key: 'Space / E',
          label: i18n.t('prompt.boost'),
          run: () => {
            p.vy = -795;
            p.onGround = false;
            p.coyoteTimer = 0;
            p.jumpBuffer = 0;
            p.standingPlat = null;
            audio.playJump();
            this.spawnParticles(pcx, p.y + p.h, '#5eead4', 14, 90);
          }
        };
      }

      this.activePromptAction = action;
      const interactCode = this.keybindings.interact;
      const interactLabel = this.formatKeyCodeLabel(interactCode);
      if (action) {
        this.elPrompt.classList.remove('hidden');
        this.elPromptKey.textContent = action.key === 'Space / E'
          ? `Space / ${interactLabel}`
          : action.key === 'E'
            ? interactLabel
            : action.key;
        this.elPromptLabel.textContent = action.label;
        if (this.justPressed[interactCode] || this.justPressed['Enter']) {
          action.run();
        }
      } else {
        this.elPrompt.classList.add('hidden');
      }
    }

    triggerEnding(won) {
      this.wonFinale = won;
      this.setGameplayOverlaysVisible(false);

      if (won) {
        if (achievements) achievements.unlock('last_tick_hero');
        this.startEndingCinematic();
      } else {
        this.mode = 'ending';
        this.showEndingOverlay(false);
      }
    }

    startEndingCinematic() {
      this.clearAutoReturn();
      this.mode = 'cinematic';
      this.wonFinale = true;
      this.setGameplayOverlaysVisible(false);
      this.closeDialogueVisuals();
      this.elEnding.classList.add('hidden');
      if (this.elCinematicHud) this.elCinematicHud.classList.remove('hidden');

      audio.setMood('finale');
      audio.setWindIntensity(0.22);

      // Seed shimmering golden stardust particles for the celebration!
      const goldDust = [];
      for (let i = 0; i < 85; i++) {
        goldDust.push({
          x: Math.random() * 640,
          y: Math.random() * 320,
          speedY: 16 + Math.random() * 24,
          speedX: -6 + Math.random() * 12,
          phase: Math.random() * Math.PI * 2,
          size: i % 3 === 0 ? 2 : 1,
          cross: i % 8 === 0,
          color: i % 4 === 0 ? '#fff5bf' : i % 3 === 0 ? '#ffd659' : i % 5 === 0 ? '#ff7482' : '#f59e0b'
        });
      }

      this.cinematic = {
        t: 0,
        tickMarks: [0.6, 1.3, 2.0],
        tickIdx: 0,
        struckMidnight: false,
        cascadeChimed: false,
        squareChimed: false,
        creditsShown: false,
        fireworkTimer: 0.4,
        fireworks: [],
        goldDust
      };
      this.updateCinematicCaption(0);
    }

    updateCinematicCaption(t) {
      if (!this.elCinematicCaption) return;
      let key = 'cin.stage1';
      if (t >= 8.8) key = 'cin.stage3';
      else if (t >= 4.2) key = 'cin.stage2';
      else if (t >= 2.65) key = 'cin.stage1Strike';
      const txt = i18n.t(key);
      if (this.elCinematicCaption.textContent !== txt) {
        this.elCinematicCaption.textContent = txt;
      }
    }

    spawnCinematicFirework() {
      const palette = [
        ['#ffd659', '#fff5bf', '#f59e0b'],
        ['#ff7482', '#d63644', '#fff5bf'],
        ['#5eead4', '#38bdf8', '#eef4ff'],
        ['#ffd659', '#ff7482', '#5eead4']
      ];
      const cols = palette[Math.floor(Math.random() * palette.length)];
      const x = 75 + Math.random() * 490;
      const targetY = 32 + Math.random() * 76;
      this.cinematic.fireworks.push({
        phase: 'rocket',
        x,
        y: 235,
        vy: -195 - Math.random() * 55,
        targetY,
        color: cols[0],
        colors: cols,
        age: 0,
        sparks: []
      });
      audio.playFirework();
    }

    updateEndingCinematic(dt) {
      const cin = this.cinematic;
      if (!cin) return;
      cin.t += dt;

      // Stage 0 discrete clockwork ticks leading up to midnight!
      if (cin.tickIdx < cin.tickMarks.length && cin.t >= cin.tickMarks[cin.tickIdx]) {
        cin.tickIdx++;
        audio.playClockTick();
      }
      if (!cin.struckMidnight && cin.t >= 2.65) {
        cin.struckMidnight = true;
        audio.playClockToll();
      }
      if (!cin.cascadeChimed && cin.t >= 4.4) {
        cin.cascadeChimed = true;
        audio.playLantern();
      }
      if (!cin.squareChimed && cin.t >= 9.0) {
        cin.squareChimed = true;
        audio.playPuzzleSolve();
      }

      // Stage 2+ Fireworks & Falling Golden Starlight Shower!
      if (cin.t >= 8.8) {
        cin.fireworkTimer -= dt;
        if (cin.fireworkTimer <= 0) {
          this.spawnCinematicFirework();
          cin.fireworkTimer = this.mode === 'ending' ? 1.5 : 0.78 + Math.random() * 0.45;
        }

        for (let i = cin.fireworks.length - 1; i >= 0; i--) {
          const fw = cin.fireworks[i];
          if (fw.phase === 'rocket') {
            fw.y += fw.vy * dt;
            if (fw.y <= fw.targetY) {
              fw.phase = 'burst';
              fw.age = 0;
              const rings = 2;
              for (let r = 0; r < rings; r++) {
                const count = r === 0 ? 18 : 10;
                const spBase = r === 0 ? 64 : 34;
                for (let k = 0; k < count; k++) {
                  const ang = (k / count) * Math.PI * 2 + r * 0.2;
                  const sp = spBase + Math.random() * 20;
                  fw.sparks.push({
                    x: fw.x,
                    y: fw.y,
                    vx: Math.cos(ang) * sp,
                    vy: Math.sin(ang) * sp,
                    life: 1.0 + Math.random() * 0.45,
                    maxLife: 1.45,
                    size: r === 0 ? 2 : 1,
                    color: fw.colors[(k + r) % fw.colors.length]
                  });
                }
              }
            }
          } else {
            fw.age += dt;
            let alive = 0;
            for (const sp of fw.sparks) {
              if (sp.life <= 0) continue;
              sp.x += sp.vx * dt;
              sp.y += sp.vy * dt;
              sp.vy += 38 * dt;
              sp.vx *= 0.985;
              sp.life -= dt;
              if (sp.life > 0) alive++;
            }
            if (alive === 0) cin.fireworks.splice(i, 1);
          }
        }

        // Gentle falling golden stardust particles
        for (const gd of cin.goldDust) {
          gd.phase += dt * 2.2;
          gd.y += gd.speedY * dt;
          gd.x += (gd.speedX + Math.sin(gd.phase) * 8) * dt;
          if (gd.y > 312) {
            gd.y = -4;
            gd.x = Math.random() * 640;
          }
        }
      }

      if (this.mode === 'cinematic') {
        this.updateCinematicCaption(cin.t);
        if (cin.t >= 16.0 && !cin.creditsShown) {
          this.finishCinematicToCredits();
        }
      }
    }

    finishCinematicToCredits() {
      if (this.cinematic) {
        this.cinematic.creditsShown = true;
        if (this.cinematic.t < 9.5) this.cinematic.t = 11.2;
      }
      if (this.elCinematicHud) this.elCinematicHud.classList.add('hidden');
      this.mode = 'ending';
      this.showEndingOverlay(true);
    }

    initEndingImages() {
      this.endingImages = {};
      ['en', 'tr'].forEach((lang) => {
        const src = lang === 'tr' ? ENDING_IMAGE_TR : ENDING_IMAGE_EN;
        const img = new Image();
        const entry = { src, img, loaded: false, error: false };
        img.onload = () => {
          entry.loaded = true;
          entry.error = false;
          if (this.mode === 'ending' && !this.wonFinale) {
            this.renderEndingBanner();
          }
        };
        img.onerror = () => {
          entry.loaded = false;
          entry.error = true;
          if (this.mode === 'ending' && !this.wonFinale) {
            this.renderEndingBanner();
          }
        };
        img.src = src;
        this.endingImages[lang] = entry;
      });
    }

    renderEndingBanner() {
      const wrap = this.elEndingBannerWrap || document.getElementById('ending-banner-wrap');
      const canvas = this.elEndingBannerCanvas || document.getElementById('ending-banner-canvas');
      const crest = document.getElementById('ending-crest');
      if (!wrap || !canvas) return false;

      if (this.wonFinale) {
        wrap.classList.add('hidden');
        if (crest) crest.classList.remove('hidden');
        wrap.removeAttribute('data-ending-lang');
        wrap.removeAttribute('data-ending-src');
        wrap.removeAttribute('data-ending-fallback');
        return false;
      }

      const lang = i18n.getLanguage() === 'tr' ? 'tr' : 'en';
      const entry = this.endingImages && this.endingImages[lang];
      wrap.setAttribute('data-ending-lang', lang);
      wrap.setAttribute('data-ending-src', entry ? entry.src : (lang === 'tr' ? ENDING_IMAGE_TR : ENDING_IMAGE_EN));
      if (this.elEnding) {
        this.elEnding.setAttribute('data-ending-lang', lang);
      }

      if (entry && entry.loaded && entry.img.naturalWidth > 0 && entry.img.naturalHeight > 0) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          canvas.width = entry.img.naturalWidth;
          canvas.height = entry.img.naturalHeight;
          this.applyCrisp(ctx);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(entry.img, 0, 0, canvas.width, canvas.height);
          canvas.setAttribute('aria-label', i18n.t('end.bannerAlt'));
          wrap.classList.remove('hidden');
          wrap.removeAttribute('data-ending-fallback');
          if (crest) crest.classList.add('hidden');
          return true;
        }
      }

      // Clean fallback to crisp snowflake crest & localized title if an ending image fails to load
      wrap.classList.add('hidden');
      wrap.setAttribute('data-ending-fallback', 'true');
      if (crest) crest.classList.remove('hidden');
      return false;
    }

    showEndingOverlay(won, preserveTimers = false) {
      this.wonFinale = Boolean(won);
      this.setGameplayOverlaysVisible(false);
      if (this.elPause) this.elPause.classList.add('hidden');
      this.elEnding.classList.remove('hidden');
      const panel = this.elEnding.querySelector('.ending-panel');
      if (panel) panel.classList.toggle('happy-new-year-mode', won);

      const crest = document.getElementById('ending-crest');
      const banner = document.getElementById('ending-ny-banner');
      const title = document.getElementById('ending-title');
      const theEnd = document.getElementById('ending-the-end');
      const msg = document.getElementById('ending-message');
      const stats = document.getElementById('ending-stats');
      const credits = document.getElementById('ending-credits');
      const actions = document.getElementById('ending-actions');

      if (won) {
        crest.innerHTML = '<svg class="px-svg-crest" viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="7" y="2" width="10" height="2" fill="#ffd659"/><rect x="5" y="4" width="14" height="2" fill="#d99b26"/><rect x="4" y="6" width="16" height="12" fill="#ffd659"/><rect x="6" y="8" width="12" height="8" fill="#182347"/><rect x="11" y="9" width="2" height="4" fill="#ffd659"/><rect x="11" y="12" width="4" height="2" fill="#d63644"/><rect x="5" y="18" width="14" height="2" fill="#b5630a"/><rect x="2" y="4" width="2" height="2" fill="#fff5bf"/><rect x="20" y="5" width="2" height="2" fill="#fff5bf"/><rect x="1" y="12" width="2" height="2" fill="#ffd659"/><rect x="21" y="13" width="2" height="2" fill="#ffd659"/></svg>';
        if (banner) {
          banner.classList.remove('hidden');
          banner.textContent = i18n.t('end.happyNewYear');
        }
        title.textContent = i18n.t('end.winTitle');
        if (theEnd) {
          theEnd.classList.remove('hidden');
          theEnd.textContent = i18n.t('end.theEnd');
        }
        msg.textContent = i18n.t('end.winMsg');
        if (credits) {
          credits.classList.remove('hidden');
          credits.innerHTML = `
            <div class="credit-heading">${i18n.t('end.creditsHeading')}</div>
            <div class="credit-cast">
              <span><strong>Mila</strong> · ${i18n.t('role.mila')}</span>
              <span><strong>Felix</strong> · ${i18n.t('role.felix')}</span>
              <span><strong>Kevin</strong> · ${i18n.t('role.kevin')}</span>
              <span><strong>Mrs. Clara</strong> · ${i18n.t('role.clara')}</span>
              <span><strong>Master Alistair</strong> · ${i18n.t('role.alistair')}</span>
            </div>
          `;
        }
      } else {
        crest.innerHTML = '<svg class="px-svg-crest" viewBox="0 0 24 24" shape-rendering="crispEdges"><rect x="11" y="2" width="2" height="20" fill="#bae6fd"/><rect x="2" y="11" width="20" height="2" fill="#bae6fd"/><rect x="5" y="5" width="2" height="2" fill="#38bdf8"/><rect x="17" y="5" width="2" height="2" fill="#38bdf8"/><rect x="5" y="17" width="2" height="2" fill="#38bdf8"/><rect x="17" y="17" width="2" height="2" fill="#38bdf8"/><rect x="7" y="7" width="10" height="10" fill="#0e1630"/><rect x="9" y="9" width="6" height="6" fill="#38bdf8"/><rect x="11" y="10" width="2" height="4" fill="#ffffff"/></svg>';
        if (banner) banner.classList.add('hidden');
        if (theEnd) theEnd.classList.add('hidden');
        if (credits) credits.classList.add('hidden');
        title.textContent = i18n.t('end.loseTitle');
        msg.textContent = i18n.t('end.loseMsg');
      }
      this.renderEndingBanner();

      const mins = Math.floor(this.countdown / 60);
      const secs = Math.floor(this.countdown % 60);
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

      stats.innerHTML = `
        <div class="stat-tile"><strong>${timeStr}</strong><span>${i18n.t('end.statTime')}</span></div>
        <div class="stat-tile"><strong>${this.totalLightsRelit}</strong><span>${i18n.t('end.statLights')}</span></div>
        <div class="stat-tile"><strong>${this.totalGears}</strong><span>${i18n.t('end.statGears')}</span></div>
      `;

      actions.innerHTML = '';
      const makeBtn = (id, cls, label, handler) => {
        const b = document.createElement('button');
        b.id = id;
        b.type = 'button';
        b.className = cls;
        b.textContent = label;
        b.addEventListener('click', handler);
        return b;
      };

      if (won) {
        if (!preserveTimers) {
          this.clearAutoReturn();
          let secsLeft = 6;
          if (this.elAutoReturn) {
            this.elAutoReturn.classList.remove('hidden');
            this.elAutoReturn.textContent = i18n.t('end.autoReturn', { s: secsLeft });
          }
          this.autoReturnInterval = setInterval(() => {
            secsLeft = Math.max(1, secsLeft - 1);
            if (this.elAutoReturn) {
              this.elAutoReturn.textContent = i18n.t('end.autoReturn', { s: secsLeft });
            }
          }, 1000);
          this.autoReturnTimer = setTimeout(() => {
            this.fadeToBlackAndReturnToMenu();
          }, 6000);
        }

        actions.appendChild(makeBtn('btn-ending-continue', 'btn-secondary-glass small', i18n.t('end.exploreTown'), () => {
          audio.playClick();
          this.clearAutoReturn();
          this.elEnding.classList.add('hidden');
          if (this.elCinematicHud) this.elCinematicHud.classList.add('hidden');
          this.solvedPuzzles.clocktower = true;
          this.loadLevel(LEVEL_ORDER.indexOf('clocktower'), true);
          if (this.state && this.state.player) {
            this.state.puzzleSolved = true;
            this.state.level.lanterns.forEach((l) => { l.lit = true; });
            this.state.player.x = 2070;
            this.state.player.y = 222;
            this.state.felix.x = 2215;
            this.state.felix.y = 253;
            this.state.kevin.x = 2165;
            this.state.kevin.y = 231;
            this.state.camera.x = Math.max(0, LEVELS.clocktower.width - 1280);
            this.initLevelNpcSchedules(this.state.level, true);
            this.mode = 'playing';
            this.refreshHUD(true);
          }
        }));
      } else {
        if (this.elAutoReturn) this.elAutoReturn.classList.add('hidden');
        actions.appendChild(makeBtn('btn-ending-continue', 'btn-primary-festive small', i18n.t('end.rewind'), () => {
          audio.playLantern();
          this.clearAutoReturn();
          this.countdown = 60;
          if (this.state) {
            this.state.warmth = 100;
            this.warmth = 100;
            this.state.invulnTimer = 2.0;
            if (this.state.player && this.state.player.y > 680) {
              this.state.player.x = this.state.checkpoint.x;
              this.state.player.y = this.state.checkpoint.y - 52;
              this.state.player.vx = 0;
              this.state.player.vy = 0;
            }
          }
          this.elEnding.classList.add('hidden');
          this.mode = 'playing';
          this.refreshHUD(true);
        }));
      }

      actions.appendChild(makeBtn('btn-ending-restart', won ? 'btn-primary-festive small' : 'btn-secondary-glass small', i18n.t('end.playAgain'), () => {
        audio.playClick();
        this.clearAutoReturn();
        this.elEnding.classList.add('hidden');
        this.startNewGame(this.difficulty);
      }));

      actions.appendChild(makeBtn('btn-ending-menu', 'btn-secondary-glass small', i18n.t('end.mainMenu'), () => {
        audio.playClick();
        this.clearAutoReturn();
        this.returnToMainMenu();
      }));

      if (!preserveTimers && actions.firstElementChild) {
        actions.firstElementChild.focus();
      }
    }

    // =========================================================================
    // SECRET ADMIN / DEBUG CONSOLE (Unlocked on Main Menu via 354678)
    // =========================================================================
    getRenderSettings() {
      return {
        ...this.settings,
        debug: this.debug,
        countdown: this.countdown
      };
    }

    formatSecClock(sec) {
      const s = Math.max(0, Math.round(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    getAllLetterIds() {
      const ids = [];
      LEVEL_ORDER.forEach((lvlId) => {
        const lvl = LEVELS[lvlId];
        if (lvl && Array.isArray(lvl.letters)) {
          lvl.letters.forEach((lt) => ids.push(lt.id));
        }
      });
      return ids;
    }

    getWaypointCoords(lvlId, waypoint = 'spawn') {
      const lvl = LEVELS[lvlId] || LEVELS.workshop;
      if (waypoint === 'chamber') {
        const chamberMap = {
          workshop: { x: 860, y: 560 },
          streets: { x: 2360, y: 570 },
          bazaar: { x: 2515, y: 570 },
          rooftops: { x: 2635, y: 370 },
          clocktower: { x: 605, y: 580 }
        };
        return chamberMap[lvlId] || { x: lvl.spawn.x, y: lvl.spawn.y };
      }
      if (waypoint === 'terminal') {
        if (lvlId === 'clocktower') return { x: 2050, y: 222 };
        if (lvl.puzzleTerminal) return { x: Math.max(80, lvl.puzzleTerminal.x - 45), y: lvl.puzzleTerminal.y - 54 };
      }
      if (waypoint === 'npc') {
        const firstNpc = lvl.npcs && lvl.npcs.length ? lvl.npcs[0] : null;
        if (firstNpc) return { x: Math.max(80, firstNpc.x - 48), y: firstNpc.y - 52 };
        if (lvlId === 'rooftops') return { x: 2120, y: 315 };
      }
      return { x: lvl.spawn.x, y: lvl.spawn.y };
    }

    bindAdminUI() {
      if (!this.elAdmin) return;
      const $ = (id) => document.getElementById(id);

      ['btn-close-admin', 'btn-admin-done'].forEach((id) => {
        const el = $(id);
        if (el) el.addEventListener('click', () => this.closeAdminPanel());
      });
      this.elAdmin.addEventListener('click', (e) => {
        if (e.target === this.elAdmin) this.closeAdminPanel();
      });

      this.elAdmin.querySelectorAll('[data-admin-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          audio.playClick();
          this.setAdminTab(btn.getAttribute('data-admin-tab'));
        });
      });

      const bindRange = (id, handler) => {
        const el = $(id);
        if (el) el.addEventListener('input', (e) => handler(Number(e.target.value)));
      };

      bindRange('admin-countdown', (v) => {
        this.countdown = Math.max(0, v);
        this.syncAdminUI();
      });
      bindRange('admin-dawn-threshold', (v) => {
        this.debug.dawnThreshold = Math.max(10, v);
        this.syncAdminUI();
      });
      bindRange('admin-pendulum-speed', (v) => {
        this.debug.pendulumSpeed = v;
        this.syncAdminUI();
      });
      bindRange('admin-lantern-range', (v) => {
        this.debug.lanternRangeMult = v;
        this.syncAdminUI();
      });
      bindRange('admin-lantern-dark', (v) => {
        this.debug.lanternDarkMult = v;
        this.syncAdminUI();
      });
      bindRange('admin-snow-intensity', (v) => {
        this.debug.snowIntensityMult = v;
        this.syncAdminUI();
      });

      const bindSel = (id, handler) => {
        const el = $(id);
        if (el) el.addEventListener('change', (e) => handler(e.target.value));
      };
      bindSel('admin-time-of-day', (v) => {
        this.debug.timeOfDay = v;
        this.syncAdminUI();
      });
      bindSel('admin-opt-language', (v) => {
        this.settings.language = v === 'tr' ? 'tr' : 'en';
        i18n.setLanguage(this.settings.language);
        const optLang = document.getElementById('opt-language');
        if (optLang) optLang.value = this.settings.language;
        audio.updateAudioPill();
        if (achievements) achievements.renderPanel();
        this.syncDifficultyBadges();
        this.refreshContinueButton();
        this.syncCustomLinkButtonLabels();
        this.renderInventoryBar();
        this.syncKeybindingsUI();
        this.saveSettings();
        this.syncAdminUI();
      });
      bindSel('admin-opt-quality', (v) => {
        this.setGraphicsQuality(v, true);
        this.saveSettings();
        this.syncAdminUI();
      });
      bindSel('admin-opt-difficulty', (v) => {
        this.setDifficulty(v);
        this.syncAdminUI();
      });

      const chkLantern = $('admin-lantern-enabled');
      if (chkLantern) {
        chkLantern.addEventListener('change', (e) => {
          this.debug.lanternEnabled = Boolean(e.target.checked);
          this.syncAdminUI();
        });
      }
      const chkSnow = $('admin-snow-enabled');
      if (chkSnow) {
        chkSnow.addEventListener('change', (e) => {
          this.debug.snowEnabled = Boolean(e.target.checked);
          this.syncAdminUI();
        });
      }
      const chkMotes = $('admin-motes-enabled');
      if (chkMotes) {
        chkMotes.addEventListener('change', (e) => {
          this.debug.ambientMotesEnabled = Boolean(e.target.checked);
          this.syncAdminUI();
        });
      }
      const chkKevin = $('admin-chk-kevin');
      if (chkKevin) {
        chkKevin.addEventListener('change', (e) => {
          this.hasKevin = Boolean(e.target.checked);
          if (this.state) this.state.hasKevin = this.hasKevin;
          this.syncAdminUI();
        });
      }
      const chkLetters = $('admin-chk-letters');
      if (chkLetters) {
        chkLetters.addEventListener('change', (e) => {
          this.adminSetAllLetters(Boolean(e.target.checked));
          this.syncAdminUI();
        });
      }

      const onClick = (id, fn) => {
        const el = $(id);
        if (el) el.addEventListener('click', () => { audio.playClick(); fn(); });
      };

      onClick('admin-btn-trigger-dawn', () => this.adminOpenEndingPreview('dawn_now'));
      onClick('admin-btn-preview-dawn', () => this.adminOpenEndingPreview('dawn'));
      onClick('admin-btn-preview-win', () => this.adminOpenEndingPreview('win'));
      onClick('admin-btn-preview-cinematic', () => this.adminOpenEndingPreview('cinematic'));
      onClick('admin-btn-reset-visuals', () => {
        this.debug = createDefaultDebugState();
        this.countdown = this.getDifficultyProfile().startCountdown;
        this.syncAdminUI();
      });

      onClick('admin-btn-warp', () => {
        const lvlId = ($('admin-jump-level') && $('admin-jump-level').value) || 'workshop';
        const wp = ($('admin-jump-waypoint') && $('admin-jump-waypoint').value) || 'spawn';
        this.adminJumpTo(lvlId, wp);
      });
      onClick('admin-btn-solve-all', () => {
        this.adminSetAllPuzzles(true);
        this.showToast(i18n.t('admin.toastSolvedAll'), 2400);
        this.syncAdminUI();
      });
      onClick('admin-btn-reset-puzzles', () => {
        this.adminSetAllPuzzles(false);
        this.showToast(i18n.t('admin.toastResetPuzzles'), 2400);
        this.syncAdminUI();
      });
      onClick('admin-btn-grant-items', () => {
        INVENTORY_ITEMS.forEach((it) => this.collectInventoryItem(it.id, 1));
        this.hasSilverBell = true;
        audio.setSilverBellUnlocked(true);
        this.adminSetAllLetters(true);
        this.totalGears = Math.max(this.totalGears, 12);
        this.totalKeys = Math.max(this.totalKeys, 3);
        this.showToast(i18n.t('admin.toastGranted'), 2400);
        this.syncAdminUI();
      });
      onClick('admin-btn-clear-items', () => {
        this.inventory = this.createEmptyInventory();
        this.hasSilverBell = false;
        audio.setSilverBellUnlocked(false);
        this.adminSetAllLetters(false);
        this.renderInventoryBar();
        this.showToast(i18n.t('admin.toastClearedItems'), 2400);
        this.syncAdminUI();
      });

      onClick('admin-btn-kevin-meet', () => this.adminTestKevinDialogue('meet'));
      onClick('admin-btn-kevin-solved', () => this.adminTestKevinDialogue('solved'));
      onClick('admin-btn-kevin-bell', () => this.adminTestKevinDialogue('bell'));
      onClick('admin-btn-kevin-tower', () => this.adminTestKevinDialogue('tower'));

      onClick('admin-btn-save', () => this.adminSaveSnapshot());
      onClick('admin-btn-load', () => {
        const save = this.getSavedProgress();
        if (!save) {
          this.showToast(i18n.t('admin.toastNoSave'), 2400);
          return;
        }
        this.closeAdminPanel(true, true);
        this.showToast(i18n.t('admin.toastLoaded'), 2400);
        this.continueFromSave();
      });
      onClick('admin-btn-clear-save', () => this.adminClearSave());
      onClick('admin-btn-unlock-ach', () => {
        if (achievements && typeof achievements.unlockAll === 'function') achievements.unlockAll();
        this.showToast(i18n.t('admin.toastAchUnlocked'), 2400);
        this.syncAdminUI();
      });
      onClick('admin-btn-reset-ach', () => {
        if (achievements) achievements.resetAll();
        this.showToast(i18n.t('admin.toastAchReset'), 2400);
        this.syncAdminUI();
      });
    }

    setAdminTab(tabId) {
      this.adminActiveTab = tabId === 'world' || tabId === 'system' ? tabId : 'dawn';
      if (!this.elAdmin) return;
      this.elAdmin.querySelectorAll('[data-admin-tab]').forEach((b) => {
        const active = b.getAttribute('data-admin-tab') === this.adminActiveTab;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      this.elAdmin.querySelectorAll('[data-admin-pane]').forEach((p) => {
        p.classList.toggle('is-active', p.getAttribute('data-admin-pane') === this.adminActiveTab);
      });
    }

    toggleAdminPanel() {
      if (this.elAdmin && !this.elAdmin.classList.contains('hidden')) {
        this.closeAdminPanel();
      } else {
        this.openAdminPanel();
      }
    }

    openAdminPanel() {
      if (!this.elAdmin) return;
      if (this.mode !== 'menu' && this.mode !== 'playing') return;
      this.returnModeFromAdmin = this.mode;
      this.unlockAdminShortcut();
      this.adminCodeBuffer = '';
      if (this.mode === 'playing') {
        this.keys = {};
        this.justPressed = {};
        if (this.state && this.state.player) {
          this.state.player.vx = 0;
        }
        this.mode = 'paused';
      }
      this.setAdminTab(this.adminActiveTab || 'dawn');
      this.syncAdminUI();
      this.elAdmin.classList.remove('hidden');
      this.syncAdminShortcutVisibility();
      audio.playLantern();
      this.showToast(i18n.t('admin.toastOpened'), 2600);
      const closeBtn = document.getElementById('btn-close-admin');
      if (closeBtn) closeBtn.focus();
    }

    closeAdminPanel(silent = false, skipRestore = false) {
      if (!silent) audio.playClick();
      this.adminCodeBuffer = '';
      if (this.elAdmin) this.elAdmin.classList.add('hidden');
      const prevMode = this.returnModeFromAdmin;
      this.returnModeFromAdmin = 'menu';

      if (!skipRestore) {
        if (prevMode === 'playing' && this.state && this.state.level) {
          const st = this.state;
          const lvl = st.level;
          st.hasKevin = Boolean(this.hasKevin);
          st.puzzleSolved = Boolean(this.solvedPuzzles[lvl.id]);
          if (st.puzzleSolved && lvl.lanterns) {
            lvl.lanterns.forEach((l) => { l.lit = true; });
          }
          if (lvl.clockworkRoom) {
            const rmId = lvl.clockworkRoom.id;
            const chSolved = Boolean(this.solvedChambers[rmId] || st.puzzleSolved);
            lvl.roomState = Object.assign(
              this.createClockworkRoomState(lvl, chSolved),
              this.savedRoomStates && this.savedRoomStates[rmId] ? this.savedRoomStates[rmId] : {}
            );
            lvl.roomState.solved = chSolved;
          }
          this.initLevelNpcSchedules(lvl, true);
          this.keys = {};
          this.justPressed = {};
          this.mode = 'playing';
          this.renderInventoryBar();
          this.renderKeyringBar();
          this.refreshHUD(true);
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
        } else if (this.mode === 'menu') {
          const startBtn = document.getElementById('btn-start-game');
          if (startBtn) startBtn.focus();
        }
      }
      this.syncAdminShortcutVisibility();
    }

    adminSetAllPuzzles(solved) {
      LEVEL_ORDER.forEach((lvlId) => {
        this.solvedPuzzles[lvlId] = Boolean(solved);
      });
      ['mirrorGear', 'keyWing', 'gateMaze', 'shadowLock'].forEach((rmId) => {
        this.solvedChambers[rmId] = Boolean(solved);
      });
      if (solved) {
        this.hasKevin = true;
        this.totalLightsRelit = Math.max(this.totalLightsRelit, 12);
      }
      this.savedRoomStates = {};
      LEVEL_ORDER.forEach((lvlId) => {
        const tpl = LEVELS[lvlId];
        if (tpl && tpl.clockworkRoom) {
          this.savedRoomStates[tpl.clockworkRoom.id] = this.createClockworkRoomState(tpl, Boolean(solved));
        }
      });
    }

    adminSetAllLetters(unlockAll) {
      if (!this.collectedLetters) this.collectedLetters = new Set();
      if (unlockAll) {
        this.getAllLetterIds().forEach((id) => this.collectedLetters.add(id));
      } else {
        this.collectedLetters.clear();
      }
      this.syncCollectedLettersAttr();
    }

    adminOpenEndingPreview(kind) {
      const selLvl = (document.getElementById('admin-jump-level') && document.getElementById('admin-jump-level').value) || 'clocktower';
      const idx = Math.max(0, LEVEL_ORDER.indexOf(selLvl));
      this.closeAdminPanel(true, true);
      if (this.elMainMenu) this.elMainMenu.classList.remove('visible');
      this.loadLevel(idx, true);

      if (kind === 'dawn_now' || kind === 'dawn') {
        this.countdown = 0;
        if (kind === 'dawn_now') this.debug.timeOfDay = 'dawn';
        this.triggerEnding(false);
        return;
      }
      if (kind === 'cinematic') {
        this.totalLightsRelit = Math.max(this.totalLightsRelit, 12);
        this.totalGears = Math.max(this.totalGears, 15);
        this.startEndingCinematic();
        return;
      }
      this.mode = 'ending';
      this.totalLightsRelit = Math.max(this.totalLightsRelit, 14);
      this.totalGears = Math.max(this.totalGears, 18);
      this.showEndingOverlay(true, true);
    }

    adminJumpTo(lvlId, waypoint = 'spawn') {
      const validId = LEVEL_ORDER.includes(lvlId) ? lvlId : 'workshop';
      const idx = LEVEL_ORDER.indexOf(validId);
      const savedCd = this.countdown;
      const savedKevin = this.hasKevin;
      this.closeAdminPanel(true, true);
      if (this.elMainMenu) this.elMainMenu.classList.remove('visible');
      audio.init();
      audio.transitionToTrack('gameplay', 420, 320);

      this.seenTriggers.add('intro_' + validId);
      this.loadLevel(idx, true);
      this.countdown = savedCd;
      this.hasKevin = Boolean(savedKevin || LEVELS[validId].startsWithKevin);
      if (this.state) {
        this.state.hasKevin = this.hasKevin;
        const pos = this.getWaypointCoords(validId, waypoint);
        if (this.state.player) {
          this.state.player.x = pos.x;
          this.state.player.y = pos.y;
          this.state.player.vx = 0;
          this.state.player.vy = 0;
          this.state.felix.x = pos.x - 36;
          this.state.felix.y = pos.y + 18;
          this.state.kevin.x = pos.x - 54;
          this.state.kevin.y = pos.y + 4;
          this.state.checkpoint = { x: pos.x, y: pos.y };
          this.state.camera.x = Math.max(0, Math.min(this.state.level.width - 1280, pos.x - 420));
        }
        if (this.solvedPuzzles[validId]) {
          this.state.puzzleSolved = true;
          this.state.level.lanterns.forEach((l) => { l.lit = true; });
        }
        this.initLevelNpcSchedules(this.state.level, true);
      }
      this.mode = 'playing';
      this.renderInventoryBar();
      this.refreshHUD(true);
    }

    adminTestKevinDialogue(variant) {
      const targetLvl = variant === 'tower' ? 'clocktower' : 'streets';
      if (variant === 'bell') {
        this.hasSilverBell = true;
        audio.setSilverBellUnlocked(true);
        this.collectInventoryItem('polar_bell', 1);
      }
      this.hasKevin = variant !== 'meet';
      this.adminJumpTo(targetLvl, variant === 'tower' ? 'terminal' : 'npc');

      const L = (id, expr, pId, pExpr, textKey) =>
        this.makeDialogueLine(id, expr, pId, pExpr, i18n.t(textKey));
      let script;
      if (variant === 'meet') {
        script = i18n.t('dlg.streets.kevinMeet').map((d) => ({ ...d }));
      } else if (variant === 'solved') {
        script = [
          L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.solved.streets'),
          L('kevin', 'determined', 'mila', 'smiling', 'dlg.sched.kevin.courtyardLamp')
        ];
      } else if (variant === 'bell') {
        script = [
          L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst1'),
          L('kevin', 'surprised', 'mila', 'smiling', 'dlg.dyn.kevin.bellFirst2'),
          L('mila', 'smiling', 'kevin', 'smiling', 'dlg.dyn.kevin.bellFirst3')
        ];
      } else {
        script = [
          L('kevin', 'surprised', 'mila', 'smiling', 'dlg.sched.kevin.towerCelebrate'),
          L('kevin', 'smiling', 'mila', 'smiling', 'dlg.dyn.kevin.diff.' + (this.difficulty || 'normal'))
        ];
      }
      this.startDialogue(script, () => {
        this.hasKevin = true;
        if (this.state) this.state.hasKevin = true;
        this.refreshHUD(true);
      });
    }

    adminSaveSnapshot() {
      const selLvl = (document.getElementById('admin-jump-level') && document.getElementById('admin-jump-level').value) || 'workshop';
      const wp = (document.getElementById('admin-jump-waypoint') && document.getElementById('admin-jump-waypoint').value) || 'spawn';
      const lvlId = LEVEL_ORDER.includes(selLvl) ? selLvl : 'workshop';
      const tpl = LEVELS[lvlId];
      const pos = this.getWaypointCoords(lvlId, wp);
      const clockRooms = {};
      LEVEL_ORDER.forEach((id) => {
        const l = LEVELS[id];
        if (l && l.clockworkRoom) {
          const rmId = l.clockworkRoom.id;
          clockRooms[rmId] = this.savedRoomStates[rmId]
            ? JSON.parse(JSON.stringify(this.savedRoomStates[rmId]))
            : this.createClockworkRoomState(l, Boolean(this.solvedChambers[rmId] || this.solvedPuzzles[id]));
        }
      });

      const payload = {
        version: 1,
        savedAt: Date.now(),
        difficulty: this.difficulty,
        levelId: lvlId,
        levelIdx: LEVEL_ORDER.indexOf(lvlId),
        player: { x: Math.round(pos.x), y: Math.round(pos.y), facing: 1, lanternDir: 1 },
        checkpoint: { x: Math.round(pos.x), y: Math.round(pos.y) },
        stats: {
          countdown: Math.max(5, Math.round(this.countdown)),
          warmth: Math.round(this.warmth),
          cookies: this.cookies,
          totalGears: this.totalGears,
          totalKeys: this.totalKeys,
          totalLightsRelit: this.totalLightsRelit,
          hasKevin: Boolean(this.hasKevin)
        },
        solvedPuzzles: { ...this.solvedPuzzles },
        solvedChambers: { ...this.solvedChambers },
        clockworkRooms: clockRooms,
        dialogueFlags: { ...this.dialogueFlags },
        collectedLetters: Array.from(this.collectedLetters || []),
        discoveredClues: Array.from(puzzles.discoveredClues || []),
        seenTriggers: Array.from(this.seenTriggers || []),
        easterEggs: {
          silverBell: Boolean(this.hasSilverBell),
          polarCollected: Boolean(this.hasSilverBell)
        },
        sfxOverrides: {
          silverBellActive: Boolean(this.hasSilverBell),
          master: audio.settings.master,
          music: audio.settings.music,
          sfx: audio.settings.sfx
        },
        inventory: JSON.parse(JSON.stringify(this.inventory)),
        levelEntities: {
          collectibles: (tpl.collectibles || []).map(() => false),
          letters: (tpl.letters || []).map((lt) => this.collectedLetters.has(lt.id)),
          lanterns: (tpl.lanterns || []).map((l) => Boolean(l.lit || this.solvedPuzzles[lvlId])),
          hiddenClues: (tpl.hiddenClues || []).map(() => false),
          npcsHidden: (tpl.npcs || []).map((n) => Boolean(n.hidden))
        }
      };

      this.migrateLegacySaveData(payload);
      try {
        if (global.localStorage) {
          global.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
        }
      } catch (e) {
        // Ignore storage restrictions cleanly
      }
      this.refreshContinueButton();
      this.showToast(i18n.t('admin.toastSaved'), 2400);
      this.syncAdminUI();
    }

    adminClearSave() {
      try {
        if (global.localStorage) {
          global.localStorage.removeItem(SAVE_STORAGE_KEY);
        }
      } catch (e) {
        // Ignore storage restrictions cleanly
      }
      this.refreshContinueButton();
      this.showToast(i18n.t('admin.toastCleared'), 2400);
      this.syncAdminUI();
    }

    syncAdminUI() {
      if (!this.elAdmin) return;
      const $ = (id) => document.getElementById(id);

      const setVal = (id, v) => { const el = $(id); if (el) el.value = String(v); };
      const setTxt = (id, t) => { const el = $(id); if (el) el.textContent = t; };
      const setChk = (id, b) => { const el = $(id); if (el) el.checked = Boolean(b); };

      setVal('admin-countdown', Math.round(this.countdown));
      setTxt('admin-val-countdown', this.formatSecClock(this.countdown));
      setVal('admin-dawn-threshold', Math.round(this.debug.dawnThreshold));
      setTxt('admin-val-dawn', `${Math.round(this.debug.dawnThreshold)}s`);
      setVal('admin-time-of-day', this.debug.timeOfDay);
      setVal('admin-pendulum-speed', this.debug.pendulumSpeed);
      setTxt('admin-val-pendulum', `${Number(this.debug.pendulumSpeed).toFixed(2)}x`);
      setChk('admin-lantern-enabled', this.debug.lanternEnabled);
      setVal('admin-lantern-range', this.debug.lanternRangeMult);
      setTxt('admin-val-lrange', `${Number(this.debug.lanternRangeMult).toFixed(1)}x`);
      setVal('admin-lantern-dark', this.debug.lanternDarkMult);
      setTxt('admin-val-ldark', `${Number(this.debug.lanternDarkMult).toFixed(1)}x`);
      setChk('admin-snow-enabled', this.debug.snowEnabled);
      setVal('admin-snow-intensity', this.debug.snowIntensityMult);
      setTxt('admin-val-snow', `${Number(this.debug.snowIntensityMult).toFixed(2)}x`);
      setChk('admin-motes-enabled', this.debug.ambientMotesEnabled);

      setVal('admin-opt-language', this.settings.language);
      setVal('admin-opt-quality', this.settings.quality);
      setVal('admin-opt-difficulty', this.difficulty);
      setChk('admin-chk-kevin', this.hasKevin);
      const totalL = this.getAllLetterIds().length;
      setChk('admin-chk-letters', totalL > 0 && this.collectedLetters.size >= totalL);

      const puzWrap = $('admin-puzzle-toggles');
      if (puzWrap) {
        puzWrap.innerHTML = '';
        ADMIN_PUZZLE_DEFS.forEach((def) => {
          const isOn = def.kind === 'puzzle'
            ? Boolean(this.solvedPuzzles[def.id])
            : Boolean(this.solvedChambers[def.id]);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `admin-chip-toggle${isOn ? ' is-on' : ''}`;
          btn.setAttribute('data-admin-puz', def.id);
          btn.innerHTML = `<span>${i18n.t(def.key)}</span><span class="admin-chip-state">${i18n.t(isOn ? 'admin.on' : 'admin.off')}</span>`;
          btn.addEventListener('click', () => {
            audio.playClick();
            const next = !isOn;
            if (def.kind === 'puzzle') {
              this.solvedPuzzles[def.id] = next;
            } else {
              this.solvedChambers[def.id] = next;
              const tpl = LEVELS[def.levelId];
              if (tpl) this.savedRoomStates[def.id] = this.createClockworkRoomState(tpl, next);
            }
            this.syncAdminUI();
          });
          puzWrap.appendChild(btn);
        });
      }

      const itemWrap = $('admin-item-toggles');
      if (itemWrap) {
        itemWrap.innerHTML = '';
        INVENTORY_ITEMS.forEach((def) => {
          const slot = this.inventory[def.id];
          const isOn = Boolean(slot && slot.collected);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `admin-chip-toggle${isOn ? ' is-on' : ''}`;
          btn.setAttribute('data-admin-item', def.id);
          btn.innerHTML = `<span>${i18n.t(def.nameKey)}</span><span class="admin-chip-state">${i18n.t(isOn ? 'admin.on' : 'admin.off')}</span>`;
          btn.addEventListener('click', () => {
            audio.playClick();
            if (isOn) {
              this.inventory[def.id] = { collected: false, count: 0, used: false };
              if (def.id === 'polar_bell') {
                this.hasSilverBell = false;
                audio.setSilverBellUnlocked(false);
              }
            } else {
              this.collectInventoryItem(def.id, 1);
              if (def.id === 'polar_bell') {
                this.hasSilverBell = true;
                audio.setSilverBellUnlocked(true);
              }
            }
            this.renderInventoryBar();
            this.syncAdminUI();
          });
          itemWrap.appendChild(btn);
        });
      }

      const summary = $('admin-save-summary');
      if (summary) {
        const saved = this.getSavedProgress();
        if (!saved) {
          summary.textContent = i18n.t('admin.summaryNone', {
            q: this.settings.quality.toUpperCase(),
            lang: this.settings.language.toUpperCase()
          });
        } else {
          const solvedCount =
            LEVEL_ORDER.filter((id) => saved.solvedPuzzles && saved.solvedPuzzles[id]).length +
            ['mirrorGear', 'keyWing', 'gateMaze', 'shadowLock'].filter((id) => saved.solvedChambers && saved.solvedChambers[id]).length;
          summary.textContent = i18n.t('admin.summaryLine', {
            lvl: saved.levelId,
            diff: saved.difficulty || 'normal',
            t: this.formatSecClock(saved.stats ? saved.stats.countdown : 360),
            solved: solvedCount,
            kevin: saved.stats && saved.stats.hasKevin ? i18n.t('admin.on') : i18n.t('admin.off'),
            letters: Array.isArray(saved.collectedLetters) ? saved.collectedLetters.length : 0,
            totalLetters: totalL,
            bell: saved.easterEggs && saved.easterEggs.silverBell ? i18n.t('admin.on') : i18n.t('admin.off')
          });
        }
      }
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    global.CW.game = new ClockworkWinterGame();
  });
})(window);

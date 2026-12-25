(function (global) {
  'use strict';

  // Crisp 3x5 / 4x5 Pixel Bitmap Font for Puzzle Numbers, Labels & Roman Numerals
  const PIX_FONT = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    '+': ['000', '010', '111', '010', '000'],
    '-': ['000', '000', '111', '000', '000'],
    '<': ['001', '010', '100', '010', '001'],
    '>': ['100', '010', '001', '010', '100'],
    ':': ['0', '1', '0', '1', '0'],
    '/': ['001', '001', '010', '100', '100'],
    '.': ['0', '0', '0', '0', '1'],
    'A': ['010', '101', '111', '101', '101'],
    'B': ['110', '101', '110', '101', '110'],
    'C': ['111', '100', '100', '100', '111'],
    'D': ['110', '101', '101', '101', '110'],
    'E': ['111', '100', '110', '100', '111'],
    'F': ['111', '100', '110', '100', '100'],
    'G': ['111', '100', '101', '101', '111'],
    'H': ['101', '101', '111', '101', '101'],
    'I': ['111', '010', '010', '010', '111'],
    'K': ['101', '101', '110', '101', '101'],
    'L': ['100', '100', '100', '100', '111'],
    'M': ['101', '111', '111', '101', '101'],
    'N': ['110', '101', '101', '101', '101'],
    'O': ['111', '101', '101', '101', '111'],
    'P': ['111', '101', '111', '100', '100'],
    'R': ['110', '101', '110', '101', '101'],
    'S': ['111', '100', '111', '001', '111'],
    'T': ['111', '010', '010', '010', '010'],
    'U': ['101', '101', '101', '101', '111'],
    'V': ['101', '101', '101', '101', '010'],
    'W': ['101', '101', '111', '111', '101'],
    'X': ['101', '101', '010', '101', '101'],
    'Y': ['101', '101', '010', '010', '010'],
    ' ': ['00', '00', '00', '00', '00']
  };

  // Pipe bitmask directions: N=1, E=2, S=4, W=8
  const DIR_N = 1;
  const DIR_E = 2;
  const DIR_S = 4;
  const DIR_W = 8;

  function getPipeMask(kind, rot) {
    let base = 0;
    if (kind === 'S') base = DIR_W | DIR_E;
    else if (kind === 'L') base = DIR_N | DIR_E;
    else if (kind === 'T') base = DIR_N | DIR_E | DIR_S;
    else return 0;

    let mask = base;
    const steps = ((rot % 4) + 4) % 4;
    for (let i = 0; i < steps; i++) {
      let next = 0;
      if (mask & DIR_N) next |= DIR_E;
      if (mask & DIR_E) next |= DIR_S;
      if (mask & DIR_S) next |= DIR_W;
      if (mask & DIR_W) next |= DIR_N;
      mask = next;
    }
    return mask;
  }

  // Difficulty profiles for clockwork mechanisms
  const PUZZLE_DIFF_RULES = {
    easy: {
      timerLimit: 0,
      finaleTimerLimit: 0,
      autoFelixHint: true,
      hintCooldown: 0,
      workshopTolerance: 2,
      workshopOrdered: false,
      rooftopsTolerance: 1,
      clocktowerRpmTolerance: 2.1,
      hardScramble: false,
      hitScale: 1.15,
      solveDelay: 1200,
      rankKey: 'diff.easy.rank'
    },
    normal: {
      timerLimit: 75,
      finaleTimerLimit: 120,
      autoFelixHint: false,
      hintCooldown: 0,
      workshopTolerance: 0,
      workshopOrdered: false,
      rooftopsTolerance: 0,
      clocktowerRpmTolerance: 0.01,
      hardScramble: false,
      hitScale: 1.0,
      solveDelay: 1150,
      rankKey: 'diff.normal.rank'
    },
    hard: {
      timerLimit: 42,
      finaleTimerLimit: 65,
      autoFelixHint: false,
      hintCooldown: 10,
      workshopTolerance: 0,
      workshopOrdered: true,
      rooftopsTolerance: 0,
      clocktowerRpmTolerance: 0.01,
      hardScramble: true,
      hitScale: 0.85,
      solveDelay: 1000,
      rankKey: 'diff.hard.rank'
    }
  };

  class PuzzleManager {
    constructor() {
      this.overlay = document.getElementById('puzzle-overlay');
      this.canvas = document.getElementById('puzzle-canvas');
      this.canvas.width = 380;
      this.canvas.height = 200;
      this.ctx = this.canvas.getContext('2d');
      this.enforceCrisp(this.ctx);

      this.titleEl = document.getElementById('puzzle-title');
      this.clueEl = document.getElementById('puzzle-clue-text');
      this.statusEl = document.getElementById('puzzle-status-msg');
      this.btnUndo = document.getElementById('btn-puzzle-undo');
      this.btnReset = document.getElementById('btn-puzzle-reset');
      this.btnClose = document.getElementById('btn-puzzle-close');
      this.btnFelixHint = document.getElementById('btn-puzzle-felix');
      this.diffBadgeEl = document.getElementById('puzzle-diff-badge');
      this.timerBadgeEl = document.getElementById('puzzle-timer-badge');

      this.difficulty = 'normal';
      this.timerRemaining = 0;
      this.hintCooldownRemaining = 0;
      this.timeoutFlashTimer = 0;
      this.softCalibrateTimer = 0;
      this.lockFlashTimer = 0;
      this.lastLoopTime = 0;
      this.activeId = null;
      this.state = null;
      this.undoStack = [];
      this.solved = false;
      this.stageTransition = 0;
      this.felixHintActive = false;
      this.discoveredClues = new Set();
      this.onSolveCallback = null;
      this.onCloseCallback = null;
      this.animFrame = null;
      this.solveTimer = null;
      this.stageTimer = null;
      this.t = 0;

      this.canvas.addEventListener('click', (e) => this.handleClick(e));
      if (this.btnUndo) {
        this.btnUndo.addEventListener('click', () => this.stepBack());
      }
      this.btnReset.addEventListener('click', () => this.reset());
      this.btnClose.addEventListener('click', () => this.close());
      if (this.btnFelixHint) {
        this.btnFelixHint.addEventListener('click', () => this.toggleFelixHint());
      }
    }

    enforceCrisp(ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.mozImageSmoothingEnabled = false;
      ctx.webkitImageSmoothingEnabled = false;
      ctx.msImageSmoothingEnabled = false;
    }

    markClueDiscovered(clueId) {
      this.discoveredClues.add(clueId);
    }

    resetAllProgress() {
      this.clearTimers();
      this.discoveredClues.clear();
      this.activeId = null;
      this.state = null;
      this.solved = false;
      this.stageTransition = 0;
      this.felixHintActive = false;
      this.onSolveCallback = null;
      this.onCloseCallback = null;
      if (this.animFrame) {
        cancelAnimationFrame(this.animFrame);
        this.animFrame = null;
      }
      if (this.overlay) this.overlay.classList.add('hidden');
      if (this.btnFelixHint) this.btnFelixHint.classList.remove('active-hint');
    }

    setDifficulty(diff) {
      this.difficulty = PUZZLE_DIFF_RULES[diff] ? diff : 'normal';
      this.syncDifficultyUI();
    }

    getDiffRules() {
      return PUZZLE_DIFF_RULES[this.difficulty] || PUZZLE_DIFF_RULES.normal;
    }

    getActiveTimerLimit(puzzleId = this.activeId) {
      const rules = this.getDiffRules();
      if (puzzleId === 'clocktower' && typeof rules.finaleTimerLimit === 'number') {
        return rules.finaleTimerLimit;
      }
      return rules.timerLimit;
    }

    syncUndoUI() {
      if (this.btnUndo) {
        const disabled = !this.activeId || this.solved || this.stageTransition > 0 || !this.undoStack || !this.undoStack.length;
        this.btnUndo.disabled = disabled;
        this.btnUndo.classList.toggle('hidden', this.solved);
      }
    }

    pushUndoSnapshot() {
      if (!this.state) return;
      try {
        this.undoStack.push(JSON.parse(JSON.stringify(this.state)));
        if (this.undoStack.length > 32) this.undoStack.shift();
        this.syncUndoUI();
      } catch (e) {
        // Ignore serialization issues
      }
    }

    stepBack(silent = false) {
      if (!this.activeId || this.solved || this.stageTransition > 0 || !this.undoStack || !this.undoStack.length) {
        return false;
      }
      const prev = this.undoStack.pop();
      if (!prev) return false;
      this.state = prev;
      if (this.state.pipes) this.computeSteamFlow();
      if (!silent) global.CW.audio.playStepUndo();
      this.syncUndoUI();
      this.updateText();
      return true;
    }

    syncDifficultyUI() {
      const t = global.CW.i18n.t;
      const rules = this.getDiffRules();
      const limit = this.getActiveTimerLimit();
      if (this.diffBadgeEl) {
        this.diffBadgeEl.textContent = t(rules.rankKey);
        this.diffBadgeEl.setAttribute('data-diff', this.difficulty);
      }
      if (this.timerBadgeEl) {
        if (limit <= 0) {
          this.timerBadgeEl.textContent = '∞ · ' + t('puz.timerUnlimited');
          this.timerBadgeEl.classList.add('relaxed');
          this.timerBadgeEl.classList.remove('urgent');
        } else {
          const secsLeft = Math.ceil(Math.max(0, this.timerRemaining));
          const mins = Math.floor(secsLeft / 60);
          const secs = secsLeft % 60;
          this.timerBadgeEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          this.timerBadgeEl.classList.remove('relaxed');
          this.timerBadgeEl.classList.toggle('urgent', !this.solved && secsLeft <= 10);
        }
      }
    }

    hasClueFor(puzzleId) {
      if (puzzleId === 'streets') {
        return this.discoveredClues.has('st_clue1') || this.discoveredClues.has('st_clue2');
      }
      if (puzzleId === 'clocktower') {
        return this.discoveredClues.has('ct_clue1') || this.discoveredClues.has('ct_clue2');
      }
      return false;
    }

    toggleFelixHint() {
      if (!this.activeId || this.solved) return;
      const rules = this.getDiffRules();
      const t = global.CW.i18n.t;
      if (!this.felixHintActive && rules.hintCooldown > 0 && this.hintCooldownRemaining > 0) {
        global.CW.audio.playClick();
        if (this.statusEl) {
          this.statusEl.style.color = '#ff7482';
          this.statusEl.textContent = t('puz.hintCooldown', { s: Math.ceil(this.hintCooldownRemaining) });
        }
        return;
      }
      this.felixHintActive = !this.felixHintActive;
      if (this.felixHintActive && rules.hintCooldown > 0) {
        this.hintCooldownRemaining = rules.hintCooldown;
      }
      global.CW.audio.playFelixMeow();
      if (this.btnFelixHint) {
        this.btnFelixHint.classList.toggle('active-hint', this.felixHintActive);
      }
      this.updateText();
    }

    open(puzzleId, onSolve, onClose) {
      this.clearTimers();
      const rules = this.getDiffRules();
      this.activeId = puzzleId;
      this.onSolveCallback = onSolve;
      this.onCloseCallback = onClose;
      this.solved = false;
      this.stageTransition = 0;
      this.timerRemaining = this.getActiveTimerLimit(puzzleId);
      this.hintCooldownRemaining = 0;
      this.timeoutFlashTimer = 0;
      this.softCalibrateTimer = 0;
      this.lockFlashTimer = 0;
      this.undoStack = [];
      this.lastLoopTime = performance.now();
      // Activate Felix clues on Apprentice difficulty or when hidden plaques were discovered
      this.felixHintActive = Boolean(rules.autoFelixHint || this.hasClueFor(puzzleId));
      if (this.btnFelixHint) {
        this.btnFelixHint.classList.toggle('active-hint', this.felixHintActive);
      }
      this.initState(puzzleId);
      this.syncDifficultyUI();
      this.syncUndoUI();
      this.updateText();
      this.overlay.classList.remove('hidden');
      this.startLoop();
    }

    clearTimers() {
      if (this.solveTimer) {
        clearTimeout(this.solveTimer);
        this.solveTimer = null;
      }
      if (this.stageTimer) {
        clearTimeout(this.stageTimer);
        this.stageTimer = null;
      }
    }

    close() {
      if (this.solveTimer) {
        clearTimeout(this.solveTimer);
        this.solveTimer = null;
        if (this.solved && this.onSolveCallback) {
          const solveCb = this.onSolveCallback;
          this.onSolveCallback = null;
          solveCb();
        }
      }
      if (this.stageTimer) {
        clearTimeout(this.stageTimer);
        this.stageTimer = null;
      }
      this.overlay.classList.add('hidden');
      if (this.animFrame) {
        cancelAnimationFrame(this.animFrame);
        this.animFrame = null;
      }
      const cb = this.onCloseCallback;
      this.onCloseCallback = null;
      this.onSolveCallback = null;
      this.activeId = null;
      if (cb) cb(this.solved);
    }

    reset() {
      if (!this.activeId || this.solved || this.stageTransition > 0) return;
      global.CW.audio.playStepUndo();
      this.undoStack = [];
      if (this.activeId === 'streets' && this.state.stage === 1) {
        this.state.tumblers = [0, 0, 0];
      } else if (this.activeId === 'clocktower' && this.state.stage === 1) {
        this.initClocktowerRatio();
      } else if (this.activeId === 'clocktower' && this.state.stage === 2) {
        const hard = this.getDiffRules().hardScramble;
        this.state.rings = hard ? [1, 2, 3] : [2, 1, 3];
      } else {
        this.initState(this.activeId);
      }
      this.syncUndoUI();
      this.updateText();
    }

    initClocktowerRatio() {
      this.state.ratioGears = [
        { teeth: 6, placedSlot: -1, x: 74, y: 164 },
        { teeth: 9, placedSlot: -1, x: 132, y: 164 },
        { teeth: 12, placedSlot: -1, x: 190, y: 164 },
        { teeth: 15, placedSlot: -1, x: 248, y: 164 },
        { teeth: 18, placedSlot: -1, x: 306, y: 164 }
      ];
      this.state.ratioSlots = [
        { x: 150, y: 84, gearIndex: -1 },
        { x: 244, y: 84, gearIndex: -1 }
      ];
    }

    initState(id) {
      const rules = this.getDiffRules();
      const hard = rules.hardScramble;
      if (id === 'workshop') {
        this.state = {
          gears: [
            { teeth: 4, placedSlot: -1, x: 65, y: 159 },
            { teeth: 6, placedSlot: -1, x: 127, y: 159 },
            { teeth: 8, placedSlot: -1, x: 190, y: 159 },
            { teeth: 10, placedSlot: -1, x: 253, y: 159 },
            { teeth: 12, placedSlot: -1, x: 315, y: 159 }
          ],
          slots: [
            { x: 100, y: 72, gearIndex: -1 },
            { x: 190, y: 72, gearIndex: -1 },
            { x: 280, y: 72, gearIndex: -1 }
          ]
        };
      } else if (id === 'streets') {
        // 2-Stage Advanced Puzzle: Stage 0 = 5x3 Steam Rerouting around Ice Blocks, Stage 1 = Coupled Cipher Lock (III-IX-VI)
        this.state = {
          stage: 0,
          gridCols: 5,
          gridRows: 3,
          pipes: [
            // Row 0: [ICE], L(solve 1=ES), S(solve 0=WE), S(solve 0=WE), S(solve 0=WE) -> Outlet A
            [
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'L', rot: 3, solveRot: 1 },
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 }
            ],
            // Row 1: IN -> L(solve 2=SW), T(solve 0=NES), L(solve 2=SW), [ICE], [ICE]
            [
              { kind: 'L', rot: 0, solveRot: 2 },
              { kind: 'T', rot: hard ? 3 : 2, solveRot: 0 },
              { kind: 'L', rot: 0, solveRot: 2 },
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'X', rot: 0, solveRot: 0 }
            ],
            // Row 2: L(solve 0=NE), L(solve 3=WN), L(solve 0=NE), S(solve 0=WE), S(solve 0=WE) -> Outlet B
            [
              { kind: 'L', rot: hard ? 3 : 2, solveRot: 0 },
              { kind: 'L', rot: 1, solveRot: 3 },
              { kind: 'L', rot: 3, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 }
            ]
          ],
          pressurized: [],
          outA: false,
          outB: false,
          // Stage 1: Coupled tumblers targeting III (1), IX (3), VI (2)
          tumblers: hard ? [3, 2, 1] : [0, 0, 0],
          targets: [1, 3, 2],
          targetLabels: ['III', 'IX', 'VI']
        };
        this.computeSteamFlow();
      } else if (id === 'bazaar') {
        this.state = {
          dials: hard ? [1, 2, 3, 0] : [2, 3, 0, 1],
          targets: [0, 1, 2, 3],
          labels: ['XII', 'III', 'VI', 'IX']
        };
      } else if (id === 'rooftops') {
        this.state = {
          weights: [
            { val: 2, active: false, x: 70, y: 165 },
            { val: 3, active: false, x: 130, y: 165 },
            { val: 5, active: false, x: 190, y: 165 },
            { val: 7, active: false, x: 250, y: 165 },
            { val: 9, active: false, x: 310, y: 165 }
          ],
          tilt: -0.25
        };
      } else if (id === 'clocktower') {
        // 3-Stage Master Finale: Stage 0 = Tower Steam Conduit, Stage 1 = Compound Gear Ratio (60->10 RPM), Stage 2 = Coupled 3-Ring Escapement
        this.state = {
          stage: 0,
          gridCols: 5,
          gridRows: 3,
          pipes: [
            // Row 0: [ICE], [ICE], L(solve 1=ES), S(solve 0=WE), S(solve 0=WE) -> Outlet A
            [
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'L', rot: hard ? 0 : 3, solveRot: 1 },
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 }
            ],
            // Row 1: IN -> S(solve 0=WE), L(solve 2=SW), S(solve 1=NS), [ICE], [ICE]
            [
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'L', rot: 0, solveRot: 2 },
              { kind: 'S', rot: 0, solveRot: 1 },
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'X', rot: 0, solveRot: 0 }
            ],
            // Row 2: [ICE], L(solve 0=NE), T(solve 3=WNE), S(solve 0=WE), S(solve 0=WE) -> Outlet B
            [
              { kind: 'X', rot: 0, solveRot: 0 },
              { kind: 'L', rot: hard ? 3 : 2, solveRot: 0 },
              { kind: 'T', rot: 1, solveRot: 3 },
              { kind: 'S', rot: 1, solveRot: 0 },
              { kind: 'S', rot: 1, solveRot: 0 }
            ]
          ],
          pressurized: [],
          outA: false,
          outB: false,
          // Stage 1: Compound Gear Ratio (Input 6T @ 60 RPM -> Slot 1 -> 6T -> Slot 2 -> Target 10 RPM)
          ratioGears: [],
          ratioSlots: [],
          // Stage 2: Coupled Escapement Rings (Outer->Outer+Mid, Mid->Mid+Inner, Inner->Inner)
          rings: hard ? [1, 2, 3] : [2, 1, 3],
          radii: [72, 52, 32]
        };
        this.initClocktowerRatio();
        this.computeSteamFlow();
      }
    }

    // BFS live steam pressure solver for 5x3 grids
    computeSteamFlow() {
      const st = this.state;
      if (!st || !st.pipes) return;
      const rows = st.gridRows;
      const cols = st.gridCols;
      const vis = Array.from({ length: rows }, () => Array(cols).fill(false));
      const queue = [];

      // Inlet enters (1,0) from West
      const startCell = st.pipes[1][0];
      if (getPipeMask(startCell.kind, startCell.rot) & DIR_W) {
        vis[1][0] = true;
        queue.push([1, 0]);
      }

      const dirs = [
        { dr: -1, dc: 0, outBit: DIR_N, inBit: DIR_S },
        { dr: 0, dc: 1, outBit: DIR_E, inBit: DIR_W },
        { dr: 1, dc: 0, outBit: DIR_S, inBit: DIR_N },
        { dr: 0, dc: -1, outBit: DIR_W, inBit: DIR_E }
      ];

      while (queue.length > 0) {
        const [r, c] = queue.shift();
        const mask = getPipeMask(st.pipes[r][c].kind, st.pipes[r][c].rot);
        for (const d of dirs) {
          if (!(mask & d.outBit)) continue;
          const nr = r + d.dr;
          const nc = c + d.dc;
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || vis[nr][nc]) continue;
          const nMask = getPipeMask(st.pipes[nr][nc].kind, st.pipes[nr][nc].rot);
          if (nMask & d.inBit) {
            vis[nr][nc] = true;
            queue.push([nr, nc]);
          }
        }
      }

      st.pressurized = vis;
      st.outA = vis[0][cols - 1] && Boolean(getPipeMask(st.pipes[0][cols - 1].kind, st.pipes[0][cols - 1].rot) & DIR_E);
      st.outB = vis[2][cols - 1] && Boolean(getPipeMask(st.pipes[2][cols - 1].kind, st.pipes[2][cols - 1].rot) & DIR_E);
    }

    getWorkshopSum() {
      return this.state.slots.reduce((acc, s) => {
        if (s.gearIndex >= 0) acc += this.state.gears[s.gearIndex].teeth;
        return acc;
      }, 0);
    }

    getRooftopsSum() {
      return this.state.weights.reduce((acc, w) => acc + (w.active ? w.val : 0), 0);
    }

    getClocktowerRPM() {
      const s0 = this.state.ratioSlots[0];
      const s1 = this.state.ratioSlots[1];
      if (s0.gearIndex < 0) return { mid: null, out: null };
      const g1 = this.state.ratioGears[s0.gearIndex].teeth;
      const mid = (60 * 6) / g1;
      if (s1.gearIndex < 0) return { mid, out: null };
      const g2 = this.state.ratioGears[s1.gearIndex].teeth;
      const out = (mid * 6) / g2;
      return { mid, out };
    }

    updateText() {
      const t = global.CW.i18n.t;
      const rules = this.getDiffRules();
      if (!this.activeId) return;
      this.titleEl.textContent = t('puz.' + this.activeId + '.title');
      this.syncDifficultyUI();

      if (this.solved) {
        this.clueEl.textContent = t('puz.' + this.activeId + '.clue');
        this.statusEl.textContent = t('puz.' + this.activeId + '.solved');
        this.statusEl.style.color = '#ffd659';
        return;
      }

      if (this.timeoutFlashTimer > 0) {
        this.statusEl.style.color = '#ff7482';
        this.statusEl.textContent = t('puz.timerTimeout');
      } else if (this.softCalibrateTimer > 0) {
        this.statusEl.style.color = '#ffd659';
        this.statusEl.textContent = t('puz.clocktower.softCalibrate');
      } else {
        this.statusEl.style.color = '#d8e1f0';
      }

      if (this.activeId === 'workshop') {
        const sum = this.getWorkshopSum();
        const allFilled = this.state.slots.every((s) => s.gearIndex >= 0);
        this.clueEl.textContent = t('puz.workshop.clue');
        if (this.timeoutFlashTimer <= 0) {
          if (rules.workshopOrdered && allFilled && sum === 24 && !this.isWorkshopOrdered()) {
            this.statusEl.style.color = '#ffd659';
            this.statusEl.textContent = t('puz.workshop.hardOrder');
          } else if (rules.workshopTolerance > 0) {
            this.statusEl.textContent = t('puz.workshop.easyTolerance', { n: sum });
          } else {
            this.statusEl.textContent = t('puz.workshop.status', { n: sum });
          }
        }
      } else if (this.activeId === 'streets') {
        if (this.state.stage === 0) {
          this.clueEl.textContent = t('puz.streets.clueSteam');
          const lit = (this.state.outA ? 1 : 0) + (this.state.outB ? 1 : 0);
          if (this.timeoutFlashTimer <= 0) {
            this.statusEl.textContent = t('puz.streets.statusSteam', { n: lit });
          }
        } else {
          this.clueEl.textContent = this.felixHintActive
            ? t('puz.streets.clueCipherFelix')
            : t('puz.streets.clueCipher');
          if (this.timeoutFlashTimer <= 0) {
            this.statusEl.textContent = t('puz.streets.statusCipher');
          }
        }
      } else if (this.activeId === 'bazaar') {
        this.clueEl.textContent = t('puz.bazaar.clue');
        if (this.timeoutFlashTimer <= 0) {
          this.statusEl.textContent = t('puz.bazaar.status');
        }
      } else if (this.activeId === 'rooftops') {
        this.clueEl.textContent = t('puz.rooftops.clue');
        if (this.timeoutFlashTimer <= 0) {
          this.statusEl.textContent = t('puz.rooftops.status', { n: this.getRooftopsSum() });
        }
      } else if (this.activeId === 'clocktower') {
        const hasStatusFlash = this.timeoutFlashTimer > 0 || this.softCalibrateTimer > 0;
        if (this.state.stage === 0) {
          const lit = (this.state.outA ? 1 : 0) + (this.state.outB ? 1 : 0);
          this.clueEl.textContent = this.felixHintActive
            ? t('puz.clocktower.felixSteamStep', { n: lit })
            : t('puz.clocktower.clueSteam');
          if (!hasStatusFlash) {
            this.statusEl.textContent = t('puz.clocktower.statusSteam', { n: lit });
          }
        } else if (this.state.stage === 1) {
          const { mid, out } = this.getClocktowerRPM();
          if (this.felixHintActive) {
            const s0 = this.state.ratioSlots[0];
            const s1 = this.state.ratioSlots[1];
            const g0Teeth = s0.gearIndex >= 0 ? this.state.ratioGears[s0.gearIndex].teeth : null;
            const g1Teeth = s1.gearIndex >= 0 ? this.state.ratioGears[s1.gearIndex].teeth : null;
            if (g0Teeth !== null && g0Teeth !== 12) {
              this.clueEl.textContent = t('puz.clocktower.felixRatioSwap', { slot: 1, teeth: g0Teeth });
            } else if (s0.gearIndex < 0) {
              this.clueEl.textContent = t('puz.clocktower.felixRatio1');
            } else if (g1Teeth !== null && g1Teeth !== 18) {
              this.clueEl.textContent = t('puz.clocktower.felixRatioSwap', { slot: 2, teeth: g1Teeth });
            } else if (s1.gearIndex < 0) {
              this.clueEl.textContent = t('puz.clocktower.felixRatio2');
            } else {
              this.clueEl.textContent = t('puz.clocktower.clueRatioFelix');
            }
          } else {
            this.clueEl.textContent = t('puz.clocktower.clueRatio');
          }
          const rpmLabel = out === null ? '--' : (Number.isInteger(out) ? String(out) : out.toFixed(1));
          if (!hasStatusFlash) {
            this.statusEl.textContent = t('puz.clocktower.statusRatio', { n: rpmLabel });
          }
        } else {
          const rings = this.state.rings || [0, 0, 0];
          if (this.felixHintActive) {
            if (rings[0] !== 0) {
              this.clueEl.textContent = t('puz.clocktower.felixHeartOuter', { n: (4 - rings[0]) % 4 });
            } else if (rings[1] !== 0) {
              this.clueEl.textContent = t('puz.clocktower.felixHeartMid', { n: (4 - rings[1]) % 4 });
            } else if (rings[2] !== 0) {
              this.clueEl.textContent = t('puz.clocktower.felixHeartInner', { n: (4 - rings[2]) % 4 });
            } else {
              this.clueEl.textContent = t('puz.clocktower.clueHeartFelix');
            }
          } else {
            this.clueEl.textContent = t('puz.clocktower.clueHeart');
          }
          if (!hasStatusFlash) {
            this.statusEl.textContent = t('puz.clocktower.statusHeart');
          }
        }
      }
    }

    isWorkshopOrdered() {
      if (!this.state || !this.state.slots) return false;
      if (!this.state.slots.every((s) => s.gearIndex >= 0)) return false;
      const t0 = this.state.gears[this.state.slots[0].gearIndex].teeth;
      const t1 = this.state.gears[this.state.slots[1].gearIndex].teeth;
      const t2 = this.state.gears[this.state.slots[2].gearIndex].teeth;
      return t0 < t1 && t1 < t2;
    }

    advanceStage(nextStage) {
      this.stageTransition = 1;
      this.undoStack = [];
      this.syncUndoUI();
      global.CW.audio.playStageClear();
      if (this.state.stage === 0) global.CW.audio.playSteamHiss();
      this.statusEl.style.color = '#ffd659';
      this.statusEl.textContent = global.CW.i18n.t('puz.stageComplete');

      this.stageTimer = setTimeout(() => {
        this.stageTimer = null;
        this.stageTransition = 0;
        this.state.stage = nextStage;
        this.timerRemaining = this.getActiveTimerLimit();
        this.syncDifficultyUI();
        this.syncUndoUI();
        this.updateText();
      }, 850);
    }

    handleClick(e) {
      if (this.solved || this.stageTransition > 0 || !this.activeId) return;
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;
      const hitScale = this.getDiffRules().hitScale;

      if (this.activeId === 'workshop') {
        for (let i = 0; i < this.state.slots.length; i++) {
          const s = this.state.slots[i];
          if (Math.hypot(mx - s.x, my - s.y) < 28 * hitScale && s.gearIndex >= 0) {
            this.pushUndoSnapshot();
            this.state.gears[s.gearIndex].placedSlot = -1;
            s.gearIndex = -1;
            global.CW.audio.playClick();
            this.updateText();
            return;
          }
        }
        for (let i = 0; i < this.state.gears.length; i++) {
          const g = this.state.gears[i];
          if (g.placedSlot === -1 && Math.hypot(mx - g.x, my - g.y) < 24 * hitScale) {
            const freeSlot = this.state.slots.findIndex((s) => s.gearIndex === -1);
            if (freeSlot >= 0) {
              this.pushUndoSnapshot();
              this.state.slots[freeSlot].gearIndex = i;
              g.placedSlot = freeSlot;
              global.CW.audio.playClick();
              this.checkSolve();
              this.updateText();
            }
            return;
          }
        }
      } else if (this.activeId === 'streets') {
        if (this.state.stage === 0) {
          this.handleSteamGridClick(mx, my);
        } else {
          // Coupled 3-Dial Cipher: Dial 0 moves 0+1, Dial 1 moves 1, Dial 2 moves 2+1
          const centers = [100, 190, 280];
          for (let i = 0; i < 3; i++) {
            if (Math.hypot(mx - centers[i], my - 114) < 38 * hitScale) {
              this.pushUndoSnapshot();
              this.state.tumblers[i] = (this.state.tumblers[i] + 1) % 4;
              if (i === 0 || i === 2) {
                this.state.tumblers[1] = (this.state.tumblers[1] + 1) % 4;
              }
              global.CW.audio.playClick();
              this.checkSolve();
              this.updateText();
              return;
            }
          }
        }
      } else if (this.activeId === 'bazaar') {
        const centers = [72, 150, 228, 306];
        for (let i = 0; i < 4; i++) {
          if (Math.hypot(mx - centers[i], my - 108) < 33 * hitScale) {
            this.pushUndoSnapshot();
            this.state.dials[i] = (this.state.dials[i] + 1) % 4;
            global.CW.audio.playClick();
            this.checkSolve();
            this.updateText();
            return;
          }
        }
      } else if (this.activeId === 'rooftops') {
        for (const w of this.state.weights) {
          if (Math.hypot(mx - w.x, my - w.y) < 23 * hitScale) {
            this.pushUndoSnapshot();
            w.active = !w.active;
            global.CW.audio.playClick();
            this.checkSolve();
            this.updateText();
            return;
          }
        }
      } else if (this.activeId === 'clocktower') {
        if (this.state.stage === 0) {
          this.handleSteamGridClick(mx, my);
        } else if (this.state.stage === 1) {
          // Compound Gear Ratio Clicks
          const prevMid = this.getClocktowerRPM().mid;
          for (let i = 0; i < this.state.ratioSlots.length; i++) {
            const s = this.state.ratioSlots[i];
            if (Math.hypot(mx - s.x, my - s.y) < 28 * hitScale && s.gearIndex >= 0) {
              this.pushUndoSnapshot();
              this.state.ratioGears[s.gearIndex].placedSlot = -1;
              s.gearIndex = -1;
              global.CW.audio.playStepUndo();
              this.updateText();
              return;
            }
          }
          for (let i = 0; i < this.state.ratioGears.length; i++) {
            const g = this.state.ratioGears[i];
            if (g.placedSlot === -1 && Math.hypot(mx - g.x, my - g.y) < 23 * hitScale) {
              const freeSlot = this.state.ratioSlots.findIndex((s) => s.gearIndex === -1);
              if (freeSlot >= 0) {
                this.pushUndoSnapshot();
                this.state.ratioSlots[freeSlot].gearIndex = i;
                g.placedSlot = freeSlot;
                const { mid: newMid, out: newOut } = this.getClocktowerRPM();
                const solvedOut = newOut !== null && Math.abs(newOut - 10) <= this.getDiffRules().clocktowerRpmTolerance;
                if (!solvedOut && newMid !== null && Math.abs(newMid - 30) < 0.01 && (prevMid === null || Math.abs(prevMid - 30) >= 0.01)) {
                  this.lockFlashTimer = 0.55;
                  global.CW.audio.playStepLock();
                } else {
                  global.CW.audio.playClick();
                }
                this.checkSolve();
                this.updateText();
              }
              return;
            }
          }
        } else {
          // Coupled 3-Ring Escapement: Outer -> Outer+Mid, Mid -> Mid+Inner, Inner -> Inner
          const cx = 205;
          const cy = 112;
          const dist = Math.hypot(mx - cx, my - cy);
          if (dist > 80) return;
          this.pushUndoSnapshot();
          const prev0 = this.state.rings[0];
          const prev1 = this.state.rings[1];
          if (dist <= 37) {
            this.state.rings[2] = (this.state.rings[2] + 1) % 4;
          } else if (dist <= 57) {
            this.state.rings[1] = (this.state.rings[1] + 1) % 4;
            this.state.rings[2] = (this.state.rings[2] + 1) % 4;
          } else {
            this.state.rings[0] = (this.state.rings[0] + 1) % 4;
            this.state.rings[1] = (this.state.rings[1] + 1) % 4;
          }
          const newlyLockedOuter = prev0 !== 0 && this.state.rings[0] === 0;
          const newlyLockedMid = this.state.rings[0] === 0 && prev1 !== 0 && this.state.rings[1] === 0;
          const allZero = this.state.rings.every((v) => v === 0);
          if (!allZero && (newlyLockedOuter || newlyLockedMid)) {
            this.lockFlashTimer = 0.55;
            global.CW.audio.playStepLock();
          } else {
            global.CW.audio.playClick();
          }
          this.checkSolve();
          this.updateText();
        }
      }
    }

    handleSteamGridClick(mx, my) {
      const cell = 38;
      const ox = 95;
      const oy = 52;
      const col = Math.floor((mx - ox) / cell);
      const row = Math.floor((my - oy) / cell);
      if (row < 0 || row >= this.state.gridRows || col < 0 || col >= this.state.gridCols) return;
      const tile = this.state.pipes[row][col];
      if (tile.kind === 'X') {
        global.CW.audio.playIceCrack();
        return;
      }
      this.pushUndoSnapshot();
      const prevA = Boolean(this.state.outA);
      const prevB = Boolean(this.state.outB);
      tile.rot = (tile.rot + 1) % 4;
      this.computeSteamFlow();
      const newlyValve = (!prevA && this.state.outA) || (!prevB && this.state.outB);
      if (newlyValve && !(this.state.outA && this.state.outB)) {
        this.lockFlashTimer = 0.55;
        global.CW.audio.playStepLock();
      } else {
        global.CW.audio.playClick();
      }
      this.checkSolve();
      this.updateText();
    }

    checkSolve() {
      const rules = this.getDiffRules();
      if (this.activeId === 'streets' && this.state.stage === 0) {
        if (this.state.outA && this.state.outB) {
          this.advanceStage(1);
        }
        return;
      }
      if (this.activeId === 'clocktower' && this.state.stage === 0) {
        if (this.state.outA && this.state.outB) {
          this.advanceStage(1);
        }
        return;
      }
      if (this.activeId === 'clocktower' && this.state.stage === 1) {
        const { out } = this.getClocktowerRPM();
        if (out !== null && Math.abs(out - 10) <= rules.clocktowerRpmTolerance) {
          this.advanceStage(2);
        }
        return;
      }

      let ok = false;
      if (this.activeId === 'workshop') {
        const allFilled = this.state.slots.every((s) => s.gearIndex >= 0);
        const sum = this.getWorkshopSum();
        if (rules.workshopOrdered) {
          ok = allFilled && sum === 24 && this.isWorkshopOrdered();
        } else {
          ok = allFilled && Math.abs(sum - 24) <= rules.workshopTolerance;
        }
      } else if (this.activeId === 'streets' && this.state.stage === 1) {
        ok = this.state.tumblers.every((v, idx) => v === this.state.targets[idx]);
      } else if (this.activeId === 'bazaar') {
        ok = this.state.dials.every((v, idx) => v === this.state.targets[idx]);
      } else if (this.activeId === 'rooftops') {
        ok = Math.abs(this.getRooftopsSum() - 12) <= rules.rooftopsTolerance;
      } else if (this.activeId === 'clocktower' && this.state.stage === 2) {
        ok = this.state.rings.every((v) => v === 0);
      }

      if (ok && !this.solved) {
        this.solved = true;
        global.CW.audio.playPuzzleSolve();
        if (this.activeId === 'clocktower') {
          global.CW.audio.playClockToll();
        }
        this.updateText();
        this.solveTimer = setTimeout(() => {
          this.solveTimer = null;
          const solveCb = this.onSolveCallback;
          this.onSolveCallback = null;
          if (solveCb) solveCb();
          this.close();
        }, rules.solveDelay);
      }
    }

    startLoop() {
      this.lastLoopTime = performance.now();
      const step = (now) => {
        const dt = Math.min(0.05, Math.max(0.001, ((now || performance.now()) - this.lastLoopTime) / 1000));
        this.lastLoopTime = now || performance.now();
        this.t += dt;

        const rules = this.getDiffRules();
        if (this.hintCooldownRemaining > 0) {
          this.hintCooldownRemaining = Math.max(0, this.hintCooldownRemaining - dt);
        }
        if (this.timeoutFlashTimer > 0) {
          this.timeoutFlashTimer = Math.max(0, this.timeoutFlashTimer - dt);
          if (this.timeoutFlashTimer <= 0) this.updateText();
        }

        const limit = this.getActiveTimerLimit();
        if (this.softCalibrateTimer > 0) {
          this.softCalibrateTimer = Math.max(0, this.softCalibrateTimer - dt);
          if (this.softCalibrateTimer <= 0) this.updateText();
        }
        if (this.lockFlashTimer > 0) {
          this.lockFlashTimer = Math.max(0, this.lockFlashTimer - dt);
        }

        if (!this.solved && this.stageTransition === 0 && limit > 0) {
          this.timerRemaining = Math.max(0, this.timerRemaining - dt);
          this.syncDifficultyUI();
          if (this.timerRemaining <= 0) {
            if (this.activeId === 'clocktower') {
              // Finale never hard-wipes earlier stages or locked progress on a single timer lapse
              global.CW.audio.playStepUndo();
              this.timerRemaining = limit;
              this.softCalibrateTimer = 2.6;
              if (this.difficulty === 'hard' && this.undoStack.length) {
                this.stepBack(true);
              }
              this.syncDifficultyUI();
              this.updateText();
            } else {
              global.CW.audio.playIceCrack();
              this.timerRemaining = limit;
              this.timeoutFlashTimer = 2.6;
              this.reset();
              this.syncDifficultyUI();
              this.updateText();
            }
          }
        }

        this.render();
        if (!this.overlay.classList.contains('hidden')) {
          this.animFrame = requestAnimationFrame(step);
        }
      };
      if (this.animFrame) cancelAnimationFrame(this.animFrame);
      this.animFrame = requestAnimationFrame(step);
    }

    // =========================================================================
    // CRISP 16-BIT PIXEL ART PRIMITIVES
    // =========================================================================
    drawPixelText(ctx, text, cx, cy, scale, color, shadowColor) {
      const str = String(text).toUpperCase();
      let totalW = 0;
      for (let i = 0; i < str.length; i++) {
        const glyph = PIX_FONT[str[i]] || PIX_FONT[' '];
        totalW += glyph[0].length * scale + (i < str.length - 1 ? scale : 0);
      }
      const totalH = 5 * scale;
      let ox = Math.round(cx - totalW / 2);
      const oy = Math.round(cy - totalH / 2);

      for (let i = 0; i < str.length; i++) {
        const glyph = PIX_FONT[str[i]] || PIX_FONT[' '];
        for (let r = 0; r < glyph.length; r++) {
          for (let c = 0; c < glyph[r].length; c++) {
            if (glyph[r][c] === '1') {
              if (shadowColor) {
                ctx.fillStyle = shadowColor;
                ctx.fillRect(ox + c * scale + 1, oy + r * scale + 1, scale, scale);
              }
              ctx.fillStyle = color;
              ctx.fillRect(ox + c * scale, oy + r * scale, scale, scale);
            }
          }
        }
        ox += (glyph[0].length + 1) * scale;
      }
    }

    drawPixelCircle(ctx, cx, cy, r, fill) {
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      const ir = Math.round(r);
      ctx.fillStyle = fill;
      for (let dy = -ir; dy <= ir; dy++) {
        const span = Math.floor(Math.sqrt(Math.max(0, ir * ir - dy * dy)));
        ctx.fillRect(ix - span, iy + dy, span * 2 + 1, 1);
      }
    }

    drawPixelRing(ctx, cx, cy, rOuter, rInner, fill, dashed) {
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      const ro = Math.round(rOuter);
      const ri = Math.round(rInner);
      ctx.fillStyle = fill;
      for (let dy = -ro; dy <= ro; dy++) {
        for (let dx = -ro; dx <= ro; dx++) {
          const d2 = dx * dx + dy * dy;
          if (d2 <= ro * ro && d2 >= ri * ri) {
            if (dashed && (((Math.floor(Math.atan2(dy, dx) * 4) % 2) + 2) % 2 === 0)) continue;
            ctx.fillRect(ix + dx, iy + dy, 1, 1);
          }
        }
      }
    }

    drawPixelLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      const off = Math.floor(thickness / 2);

      ctx.fillStyle = color;
      while (true) {
        ctx.fillRect(ix0 - off, iy0 - off, thickness, thickness);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    }

    drawPixelGear(ctx, x, y, radius, teeth, angle, color, label) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      const outer = Math.round(radius + 4);
      const inner = Math.round(radius - 1);
      const hole = Math.max(6, Math.round(radius * 0.44));

      for (let dy = -outer - 1; dy <= outer + 1; dy++) {
        for (let dx = -outer - 1; dx <= outer + 1; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist > outer + 1 || dist < hole - 1) continue;
          const ang = (Math.atan2(dy, dx) - angle + Math.PI * 8) % (Math.PI * 2);
          const toothPhase = ((ang / (Math.PI * 2)) * teeth) % 1;
          const rimR = Math.abs(toothPhase - 0.5) < 0.24 ? outer : inner;
          if (dist <= rimR + 0.8 && dist >= hole - 0.8) {
            const isOutline = dist > rimR - 0.2 || dist < hole + 0.4;
            if (isOutline) {
              ctx.fillStyle = '#090d1e';
            } else {
              const isEdge = dist > rimR - 1.8 || dist < hole + 1.8;
              ctx.fillStyle = isEdge && -dx - dy > 0 ? '#fff4b8' : -dx - dy < -radius * 0.45 ? '#7a460b' : color;
            }
            ctx.fillRect(ix + dx, iy + dy, 1, 1);
          }
        }
      }

      if (label !== undefined) {
        this.drawPixelCircle(ctx, ix, iy, hole - 1, '#0d1530');
        this.drawPixelRing(ctx, ix, iy, hole, hole - 1, '#ffd659');
        this.drawPixelText(ctx, String(label), ix, iy, 1, '#fff6dc', '#090d1e');
      }
    }

    drawStageBanner(ctx, labels, activeStage) {
      const count = labels.length;
      const bw = 96;
      const gap = 14;
      const totalW = count * bw + (count - 1) * gap;
      const sx = Math.round((this.canvas.width - totalW) / 2);
      const sy = 10;

      for (let i = 0; i < count; i++) {
        const bx = sx + i * (bw + gap);
        const done = i < activeStage || this.solved;
        const cur = i === activeStage && !this.solved;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 1, sy - 1, bw + 2, 16);
        ctx.fillStyle = done ? '#784c14' : cur ? '#1f3366' : '#0d1530';
        ctx.fillRect(bx, sy, bw, 14);
        ctx.fillStyle = done || cur ? '#ffd659' : '#475569';
        ctx.fillRect(bx, sy, bw, 1);
        ctx.fillRect(bx, sy + 13, bw, 1);
        ctx.fillRect(bx, sy, 1, 14);
        ctx.fillRect(bx + bw - 1, sy, 1, 14);

        this.drawPixelText(
          ctx,
          labels[i],
          bx + bw / 2,
          sy + 7,
          1,
          done ? '#fff5bf' : cur ? '#ffd659' : '#64748b'
        );

        if (i < count - 1) {
          ctx.fillStyle = i < activeStage ? '#ffd659' : '#475569';
          ctx.fillRect(bx + bw + 2, sy + 6, 10, 2);
        }
      }
    }

    // Shared 16-bit Pixel Steam Conduit Rerouting Renderer (Streets Stage 0 & Clocktower Stage 0)
    renderSteamGrid(ctx, stageLabels) {
      this.drawStageBanner(ctx, stageLabels, 0);

      const st = this.state;
      const cell = 38;
      const ox = 95;
      const oy = 52;
      const gridW = st.gridCols * cell;
      const gridH = st.gridRows * cell;

      // Boiler Valve Housing (Left Inlet into Row 1, Col 0)
      const inY = oy + cell + Math.floor(cell / 2);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(22, inY - 20, 56, 40);
      ctx.fillStyle = '#5c341a';
      ctx.fillRect(24, inY - 18, 52, 36);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(24, inY - 18, 52, 3);
      ctx.fillRect(24, inY + 15, 52, 3);
      // Glowing boiler flame window
      ctx.fillStyle = Math.floor(this.t * 8) % 2 === 0 ? '#ffd659' : '#f59e0b';
      ctx.fillRect(32, inY - 8, 36, 16);
      this.drawPixelText(ctx, 'STEAM', 50, inY, 1, '#090d1e');
      // Inlet nozzle pipe entering grid
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(78, inY - 5, 17, 10);
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(78, inY - 2, 17, 4);

      // Twin Output Pressure Gauges (Right of Row 0 & Row 2)
      [
        { row: 0, lit: st.outA, label: 'VALVE A' },
        { row: 2, lit: st.outB, label: 'VALVE B' }
      ].forEach((out) => {
        const py = oy + out.row * cell + Math.floor(cell / 2);
        const gx = ox + gridW + 14;
        // Connector stub
        ctx.fillStyle = out.lit ? '#ffd659' : '#475569';
        ctx.fillRect(ox + gridW, py - 5, 14, 10);
        if (out.lit) {
          ctx.fillStyle = '#fff5bf';
          ctx.fillRect(ox + gridW, py - 2, 14, 4);
        }
        // Gauge casing
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(gx, py - 15, 62, 30);
        ctx.fillStyle = out.lit ? '#784c14' : '#18244a';
        ctx.fillRect(gx + 2, py - 13, 58, 26);
        ctx.fillStyle = out.lit ? '#ffd659' : '#4f669e';
        ctx.fillRect(gx + 2, py - 13, 58, 2);
        this.drawPixelText(ctx, out.label, gx + 31, py - 4, 1, out.lit ? '#fff5bf' : '#94a3b8');
        this.drawPixelText(ctx, out.lit ? 'OK' : 'COLD', gx + 31, py + 6, 1, out.lit ? '#5eead4' : '#38bdf8');
      });

      // Outer Frame around 5x3 Conduit Grid
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(ox - 3, oy - 3, gridW + 6, gridH + 6);
      ctx.fillStyle = '#0c132b';
      ctx.fillRect(ox, oy, gridW, gridH);

      // Render Each Pipe / Frozen Ice Tile
      for (let r = 0; r < st.gridRows; r++) {
        for (let c = 0; c < st.gridCols; c++) {
          const tile = st.pipes[r][c];
          const tx = ox + c * cell;
          const ty = oy + r * cell;
          const cx = tx + Math.floor(cell / 2);
          const cy = ty + Math.floor(cell / 2);
          const isLit = st.pressurized[r] && st.pressurized[r][c];

          // Tile recess
          ctx.fillStyle = '#121c3d';
          ctx.fillRect(tx + 1, ty + 1, cell - 2, cell - 2);
          ctx.fillStyle = '#090f24';
          ctx.fillRect(tx + 2, ty + 2, cell - 4, cell - 4);

          if (tile.kind === 'X') {
            // Solid Frozen Glacier Ice Block!
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(tx + 3, ty + 3, cell - 6, cell - 6);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(tx + 4, ty + 4, cell - 8, cell - 10);
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(tx + 5, ty + 5, 10, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(tx + 6, ty + 6, 4, 2);
            this.drawPixelText(ctx, 'ICE', cx, cy + 3, 1, '#0c1938');
            continue;
          }

          // Subtle brass target alignment mark + Felix active step highlight on unaligned tiles
          const matchesSolve =
            tile.kind === 'S' ? tile.rot % 2 === tile.solveRot % 2 : tile.rot % 4 === tile.solveRot % 4;
          if (!matchesSolve && this.activeId === 'clocktower') {
            // Crisp alignment notch indicating target valve flow direction
            const tMask = getPipeMask(tile.kind, tile.solveRot);
            ctx.fillStyle = this.felixHintActive ? '#5eead4' : 'rgba(255, 214, 89, 0.45)';
            if (tMask & DIR_N) ctx.fillRect(cx - 2, ty + 2, 4, 2);
            if (tMask & DIR_S) ctx.fillRect(cx - 2, ty + cell - 4, 4, 2);
            if (tMask & DIR_W) ctx.fillRect(tx + 2, cy - 2, 2, 4);
            if (tMask & DIR_E) ctx.fillRect(tx + cell - 4, cy - 2, 2, 4);
          }
          if (this.felixHintActive && !matchesSolve) {
            const pulseOn = Math.floor(this.t * 6) % 2 === 0;
            ctx.fillStyle = pulseOn ? '#ffd659' : '#f59e0b';
            ctx.fillRect(tx + 3, ty + 3, 4, 4);
          }

          const mask = getPipeMask(tile.kind, tile.rot);
          const rimCol = isLit ? '#ffd659' : '#8c5d22';
          const bodyCol = isLit ? '#f59e0b' : '#5c3c16';
          const coreCol = isLit ? '#fff5bf' : '#24304d';
          const half = Math.floor(cell / 2);

          // Draw brass pipe arms for each open cardinal port
          const drawArm = (x, y, w, h) => {
            ctx.fillStyle = '#090d1e';
            ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
            ctx.fillStyle = rimCol;
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = bodyCol;
            ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
          };
          if (mask & DIR_N) drawArm(cx - 6, ty + 1, 12, half);
          if (mask & DIR_S) drawArm(cx - 6, cy, 12, half - 1);
          if (mask & DIR_W) drawArm(tx + 1, cy - 6, half, 12);
          if (mask & DIR_E) drawArm(cx, cy - 6, half - 1, 12);

          // Center flange hub
          ctx.fillStyle = '#090d1e';
          ctx.fillRect(cx - 7, cy - 7, 14, 14);
          ctx.fillStyle = rimCol;
          ctx.fillRect(cx - 6, cy - 6, 12, 12);
          ctx.fillStyle = bodyCol;
          ctx.fillRect(cx - 4, cy - 4, 8, 8);

          // Pressurized glowing steam flow core!
          ctx.fillStyle = coreCol;
          if (mask & DIR_N) ctx.fillRect(cx - 2, ty + 1, 4, half);
          if (mask & DIR_S) ctx.fillRect(cx - 2, cy, 4, half - 1);
          if (mask & DIR_W) ctx.fillRect(tx + 1, cy - 2, half, 4);
          if (mask & DIR_E) ctx.fillRect(cx, cy - 2, half - 1, 4);
          ctx.fillRect(cx - 2, cy - 2, 4, 4);

          // Animated moving steam pulse bead inside pressurized pipes
          if (isLit) {
            const pulse = Math.floor(this.t * 14 + r + c) % 4;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(cx - 1 + (pulse % 2), cy - 1, 2, 2);
          }
        }
      }
    }

    render() {
      const ctx = this.ctx;
      this.enforceCrisp(ctx);
      const w = this.canvas.width;
      const h = this.canvas.height;

      // 16-bit Stepped Clockmaker Blueprint Backdrop
      const bgBands = ['#080d22', '#0c1430', '#111c40', '#16234d'];
      const bh = Math.ceil(h / bgBands.length);
      bgBands.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, i * bh, w, bh);
      });

      // Crisp 16px Pixel Blueprint Grid + Brass Corner Studs
      ctx.fillStyle = 'rgba(255, 214, 89, 0.08)';
      for (let gx = 0; gx < w; gx += 16) ctx.fillRect(gx, 0, 1, h);
      for (let gy = 0; gy < h; gy += 16) ctx.fillRect(0, gy, w, 1);
      ctx.fillStyle = '#ffd659';
      [[4, 4], [w - 8, 4], [4, h - 8], [w - 8, h - 8]].forEach(([bx, by]) => {
        ctx.fillRect(bx, by, 4, 4);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx + 1, by + 1, 2, 2);
        ctx.fillStyle = '#ffd659';
      });

      if (this.activeId === 'workshop') this.renderWorkshop(ctx);
      else if (this.activeId === 'streets') this.renderStreets(ctx);
      else if (this.activeId === 'bazaar') this.renderBazaar(ctx);
      else if (this.activeId === 'rooftops') this.renderRooftops(ctx);
      else if (this.activeId === 'clocktower') this.renderClocktower(ctx);
    }

    renderWorkshop(ctx) {
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(28, 34, 324, 78);
      ctx.fillStyle = '#4c2b15';
      ctx.fillRect(30, 36, 320, 74);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(30, 36, 320, 3);
      ctx.fillStyle = '#2d170c';
      for (let py = 48; py < 108; py += 12) ctx.fillRect(30, py, 320, 1);

      ctx.fillStyle = '#090d1e';
      ctx.fillRect(96, 68, 188, 8);
      ctx.fillStyle = this.solved ? '#ffd659' : '#8c6e46';
      ctx.fillRect(98, 70, 184, 4);
      ctx.fillStyle = this.solved ? '#fff5bf' : '#b89463';
      ctx.fillRect(98, 70, 184, 1);

      this.state.slots.forEach((s, idx) => {
        this.drawPixelCircle(ctx, s.x, s.y, 23, '#0b1128');
        this.drawPixelRing(ctx, s.x, s.y, 24, 23, '#ffd659', true);

        if (s.gearIndex >= 0) {
          const g = this.state.gears[s.gearIndex];
          const dir = idx % 2 === 0 ? 1 : -1;
          const speed = this.solved ? 2.2 : 0.35;
          this.drawPixelGear(ctx, s.x, s.y, 12 + g.teeth * 0.72, g.teeth, this.t * speed * dir, '#d99b26', g.teeth);
        } else {
          this.drawPixelText(ctx, 'SLOT ' + (idx + 1), s.x, s.y, 1, '#94a3b8');
        }
      });

      ctx.fillStyle = '#090d1e';
      ctx.fillRect(28, 124, 324, 66);
      ctx.fillStyle = '#141e3d';
      ctx.fillRect(30, 126, 320, 62);

      this.state.gears.forEach((g) => {
        if (g.placedSlot === -1) {
          this.drawPixelGear(ctx, g.x, g.y, 11 + g.teeth * 0.58, g.teeth, Math.sin(this.t) * 0.08, '#c48324', g.teeth);
        } else {
          this.drawPixelRing(ctx, g.x, g.y, 13, 12, '#334155', true);
        }
      });
    }

    renderStreets(ctx) {
      if (this.state.stage === 0) {
        this.renderSteamGrid(ctx, ['1. STEAM', '2. CIPHER']);
        return;
      }

      // Stage 1: Coupled 3-Dial Brass Cipher Lock (III - IX - VI)
      this.drawStageBanner(ctx, ['1. STEAM', '2. CIPHER'], 1);

      const centers = [100, 190, 280];
      const cy = 114;

      // Brass Mechanical Linkage Bars showing Dial 1 & Dial 3 couple into Dial 2!
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(100, cy - 5, 180, 10);
      ctx.fillStyle = '#b5630a';
      ctx.fillRect(100, cy - 3, 180, 6);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(100, cy - 2, 180, 2);
      // Small coupling label underneath
      this.drawPixelText(ctx, 'LINKED +1 ->', 145, cy + 48, 1, '#f59e0b');
      this.drawPixelText(ctx, '<- LINKED +1', 235, cy + 48, 1, '#f59e0b');
      this.drawPixelText(ctx, 'SOLO', 190, cy + 60, 1, '#5eead4');

      centers.forEach((cx, i) => {
        const val = this.state.tumblers[i];
        const target = this.state.targets[i];
        const aligned = val === target;

        // Dial Index & Felix Revealed Target Crest
        const headerTxt = this.felixHintActive ? this.state.targetLabels[i] : 'DIAL ' + (i + 1);
        this.drawPixelText(ctx, headerTxt, cx, 46, 2, aligned ? '#ffd659' : this.felixHintActive ? '#5eead4' : '#cbd5e1', '#090d1e');

        // Dial Housing
        this.drawPixelCircle(ctx, cx, cy, 35, '#090d1e');
        this.drawPixelCircle(ctx, cx, cy, 33, aligned ? '#4a3210' : '#121b38');
        this.drawPixelRing(ctx, cx, cy, 33, 30, aligned ? '#ffd659' : '#64748b');

        // Cardinal Roman Numerals around dial face
        const rLabels = [
          { txt: 'XII', dx: 0, dy: -22, idx: 0 },
          { txt: 'III', dx: 22, dy: 0, idx: 1 },
          { txt: 'VI', dx: 0, dy: 22, idx: 2 },
          { txt: 'IX', dx: -22, dy: 0, idx: 3 }
        ];
        rLabels.forEach((rl) => {
          const isTarget = rl.idx === target;
          const col = this.felixHintActive && isTarget ? '#ffd659' : '#94a3b8';
          this.drawPixelText(ctx, rl.txt, cx + rl.dx, cy + rl.dy, 1, col);
          if (this.felixHintActive && isTarget) {
            // Felix glowing golden paw-beacon right on target hour!
            ctx.fillStyle = Math.floor(this.t * 6) % 2 === 0 ? '#fff5bf' : '#ffd659';
            ctx.fillRect(cx + Math.round(rl.dx * 1.38) - 2, cy + Math.round(rl.dy * 1.38) - 2, 4, 4);
          }
        });

        // Crisp Crimson Brass Pointer
        const ang = val * (Math.PI / 2);
        const tx = cx + Math.sin(ang) * 16;
        const ty = cy - Math.cos(ang) * 16;
        const bx = cx - Math.sin(ang) * 7;
        const by = cy + Math.cos(ang) * 7;
        this.drawPixelLine(ctx, bx, by, tx, ty, '#d63644', 4);
        this.drawPixelLine(ctx, cx, cy, tx, ty, '#ff7482', 2);
        this.drawPixelCircle(ctx, cx, cy, 5, '#090d1e');
        this.drawPixelCircle(ctx, cx, cy, 4, '#ffd659');
      });
    }

    renderBazaar(ctx) {
      const centers = [72, 150, 228, 306];
      const colors = ['#ffd659', '#f59e0b', '#d63644', '#38bdf8'];
      const cy = 108;

      centers.forEach((cx, i) => {
        const cur = this.state.dials[i];
        const target = this.state.targets[i];
        const ok = cur === target;

        this.drawPixelText(ctx, this.state.labels[i], cx, 42, 2, ok ? '#ffd659' : '#cbd5e1', '#090d1e');
        this.drawPixelCircle(ctx, cx, cy, 32, '#090d1e');
        this.drawPixelCircle(ctx, cx, cy, 30, ok ? '#4a3210' : '#101936');
        this.drawPixelRing(ctx, cx, cy, 30, 27, ok ? '#ffd659' : colors[i]);

        this.drawPixelText(ctx, 'XII', cx, cy - 19, 1, '#e2e8f0');
        this.drawPixelText(ctx, 'III', cx + 19, cy, 1, '#e2e8f0');
        this.drawPixelText(ctx, 'VI', cx, cy + 19, 1, '#e2e8f0');
        this.drawPixelText(ctx, 'IX', cx - 19, cy, 1, '#e2e8f0');

        const ang = cur * (Math.PI / 2);
        this.drawPixelLine(ctx, cx, cy, cx + Math.sin(ang) * 14, cy - Math.cos(ang) * 14, '#ffd659', 3);
        this.drawPixelCircle(ctx, cx, cy, 4, '#090d1e');
        this.drawPixelCircle(ctx, cx, cy, 3, colors[i]);
      });
    }

    renderRooftops(ctx) {
      const rightSum = this.getRooftopsSum();
      const targetTilt = Math.max(-0.26, Math.min(0.26, (rightSum - 12) * 0.03));
      this.state.tilt += (targetTilt - this.state.tilt) * 0.14;

      const fx = 190;
      const fy = 60;

      for (let row = 0; row < 58; row++) {
        const hw = 4 + Math.floor((row / 58) * 14);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(fx - hw - 1, fy + row, hw * 2 + 2, 1);
        ctx.fillStyle = row % 6 === 0 ? '#7a4726' : '#59331a';
        ctx.fillRect(fx - hw, fy + row, hw * 2, 1);
      }
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(fx - 22, fy + 58, 44, 4);

      const cos = Math.cos(this.state.tilt);
      const sin = Math.sin(this.state.tilt);
      const lx = Math.round(fx - 88 * cos);
      const ly = Math.round(fy - 88 * sin);
      const rx = Math.round(fx + 88 * cos);
      const ry = Math.round(fy + 88 * sin);

      this.drawPixelLine(ctx, lx, ly, rx, ry, '#090d1e', 6);
      this.drawPixelLine(ctx, lx, ly, rx, ry, this.solved ? '#ffd659' : '#cbd5e1', 4);
      this.drawPixelCircle(ctx, fx, fy, 5, '#090d1e');
      this.drawPixelCircle(ctx, fx, fy, 4, '#ffd659');

      // Left Pan (12)
      this.drawPixelLine(ctx, lx, ly, lx - 12, ly + 36, '#94a3b8', 1);
      this.drawPixelLine(ctx, lx, ly, lx + 12, ly + 36, '#94a3b8', 1);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(lx - 21, ly + 35, 42, 9);
      ctx.fillStyle = '#475569';
      ctx.fillRect(lx - 20, ly + 36, 40, 7);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(lx - 13, ly + 17, 26, 19);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(lx - 12, ly + 18, 24, 17);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(lx - 12, ly + 18, 24, 2);
      this.drawPixelText(ctx, '12', lx, ly + 27, 2, '#090d1e');

      // Right Pan (Player Sum)
      this.drawPixelLine(ctx, rx, ry, rx - 12, ry + 36, '#94a3b8', 1);
      this.drawPixelLine(ctx, rx, ry, rx + 12, ry + 36, '#94a3b8', 1);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(rx - 21, ry + 35, 42, 9);
      ctx.fillStyle = '#475569';
      ctx.fillRect(rx - 20, ry + 36, 40, 7);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(rx - 14, ry + 17, 28, 19);
      ctx.fillStyle = rightSum === 12 ? '#ffd659' : '#d63644';
      ctx.fillRect(rx - 13, ry + 18, 26, 17);
      ctx.fillStyle = rightSum === 12 ? '#fff5bf' : '#ff7482';
      ctx.fillRect(rx - 13, ry + 18, 26, 2);
      this.drawPixelText(ctx, String(rightSum), rx, ry + 27, 2, rightSum === 12 ? '#090d1e' : '#ffffff');

      this.state.weights.forEach((w) => {
        const bx = w.x - 19;
        const by = w.y - 16;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 1, by - 1, 40, 34);
        ctx.fillStyle = w.active ? '#f59e0b' : '#1b284d';
        ctx.fillRect(bx, by, 38, 32);
        ctx.fillStyle = w.active ? '#fff5bf' : '#4f6499';
        ctx.fillRect(bx, by, 38, 2);
        ctx.fillRect(bx, by, 2, 32);
        ctx.fillStyle = w.active ? '#b5630a' : '#0f1730';
        ctx.fillRect(bx, by + 30, 38, 2);
        ctx.fillRect(bx + 36, by, 2, 32);
        ctx.fillStyle = w.active ? '#ffd659' : '#64748b';
        ctx.fillRect(w.x - 6, by - 4, 12, 3);
        ctx.fillRect(w.x - 3, by - 3, 6, 2);
        this.drawPixelText(ctx, '+' + w.val, w.x, w.y, 2, w.active ? '#090d1e' : '#eef4ff');
      });
    }

    renderClocktower(ctx) {
      const labels = ['1. STEAM', '2. RATIO', '3. HEART'];

      if (this.state.stage === 0) {
        this.renderSteamGrid(ctx, labels);
        return;
      }

      if (this.state.stage === 1) {
        // STAGE 2: COMPOUND GEAR RATIO TRAIN (60 RPM -> 10 RPM)
        this.drawStageBanner(ctx, labels, 1);

        const { mid, out } = this.getClocktowerRPM();
        const rules = this.getDiffRules();
        const exact = out !== null && Math.abs(out - 10) <= rules.clocktowerRpmTolerance;
        const slot0 = this.state.ratioSlots[0];
        const slot1 = this.state.ratioSlots[1];
        const midOk = mid !== null && Math.abs(mid - 30) < 0.01;
        const nextSlotIdx = slot0.gearIndex < 0 ? 0 : (slot1.gearIndex < 0 ? 1 : -1);

        // Brass Mechanism Frame
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(20, 36, 340, 88);
        ctx.fillStyle = '#291a12';
        ctx.fillRect(22, 38, 336, 84);
        ctx.fillStyle = '#5c371d';
        ctx.fillRect(22, 38, 336, 3);

        // Connecting Brass Axle Rods
        ctx.fillStyle = exact ? '#ffd659' : '#8c6e46';
        ctx.fillRect(66, 82, 236, 4);

        // Fixed Drive Pinion (6T @ 60 RPM)
        this.drawPixelGear(ctx, 64, 84, 14, 6, this.t * 3.0, '#d63644', '6T');
        this.drawPixelText(ctx, 'DRIVE', 64, 48, 1, '#ff7482');
        this.drawPixelText(ctx, '60 RPM', 64, 114, 1, '#ffd659');

        // Compound Slot 1 & Slot 2 with Clear Brass Notches & Active Pulse
        this.state.ratioSlots.forEach((s, idx) => {
          const isNext = idx === nextSlotIdx && !exact;
          const lockedOk = idx === 0 ? midOk : exact;
          this.drawPixelCircle(ctx, s.x, s.y, 23, '#0b1128');
          const ringCol = lockedOk
            ? '#5eead4'
            : (isNext && Math.floor(this.t * 5) % 2 === 0 ? '#fff5bf' : '#ffd659');
          this.drawPixelRing(ctx, s.x, s.y, isNext ? 26 : 24, 23, ringCol, !lockedOk);

          // Brass alignment notch marker at top & bottom of socket
          ctx.fillStyle = lockedOk ? '#5eead4' : '#ffd659';
          ctx.fillRect(s.x - 3, s.y - 26, 6, 3);
          ctx.fillRect(s.x - 3, s.y + 24, 6, 3);

          if (s.gearIndex >= 0) {
            const g = this.state.ratioGears[s.gearIndex];
            const rpm = idx === 0 ? mid : out;
            const speed = rpm ? (rpm / 60) * 3.0 : 0.2;
            const dir = idx === 0 ? -1 : 1;
            this.drawPixelGear(ctx, s.x, s.y, 12 + g.teeth * 0.45, Math.min(14, g.teeth), this.t * speed * dir, '#d99b26', g.teeth + 'T');
            if (idx === 0) {
              this.drawPixelText(ctx, 'X 6T', s.x + 48, 72, 1, '#ffd659');
              this.drawPixelText(
                ctx,
                (Number.isInteger(mid) ? mid : mid.toFixed(1)) + ' RPM',
                s.x,
                114,
                1,
                midOk ? '#5eead4' : '#e2e8f0'
              );
            } else {
              this.drawPixelText(
                ctx,
                (Number.isInteger(out) ? out : out.toFixed(1)) + ' RPM',
                s.x,
                114,
                1,
                exact ? '#5eead4' : '#ff7482'
              );
            }
          } else {
            this.drawPixelText(ctx, 'GEAR ' + (idx + 1), s.x, s.y - 4, 1, isNext ? '#fff5bf' : '#94a3b8');
            this.drawPixelText(ctx, idx === 0 ? '30 RPM' : '10 RPM', s.x, s.y + 6, 1, isNext ? '#5eead4' : '#64748b');
          }
        });

        // Target Output Tachometer Readout on Right
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(292, 48, 60, 64);
        ctx.fillStyle = exact ? '#164e3b' : '#101a38';
        ctx.fillRect(294, 50, 56, 60);
        ctx.fillStyle = exact ? '#5eead4' : '#ffd659';
        ctx.fillRect(294, 50, 56, 2);
        this.drawPixelText(ctx, 'TARGET', 322, 60, 1, '#cbd5e1');
        this.drawPixelText(ctx, '10', 322, 76, 2, exact ? '#5eead4' : '#ffd659');
        this.drawPixelText(ctx, 'RPM', 322, 91, 1, '#cbd5e1');
        this.drawPixelText(ctx, exact ? 'SYNCED' : '6:1', 322, 102, 1, exact ? '#fff5bf' : '#f59e0b');

        // Gear Tray below (pulse recommended gear step when Felix Peek is active)
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(20, 132, 340, 60);
        ctx.fillStyle = '#141e3d';
        ctx.fillRect(22, 134, 336, 56);

        const nextTargetTeeth = nextSlotIdx === 0 ? 12 : (nextSlotIdx === 1 ? 18 : -1);
        this.state.ratioGears.forEach((g) => {
          const isNextHint = this.felixHintActive && g.teeth === nextTargetTeeth;
          const isSetHint = this.felixHintActive && (g.teeth === 12 || g.teeth === 18);
          if (g.placedSlot === -1) {
            if (isNextHint || isSetHint) {
              const col = isNextHint && Math.floor(this.t * 6) % 2 === 0 ? '#ffd659' : '#5eead4';
              this.drawPixelRing(ctx, g.x, g.y, isNextHint ? 24 : 22, 21, col, true);
            }
            this.drawPixelGear(ctx, g.x, g.y, 11 + g.teeth * 0.38, Math.min(12, g.teeth), Math.sin(this.t) * 0.08, '#c48324', g.teeth);
          } else {
            this.drawPixelRing(ctx, g.x, g.y, 13, 12, '#334155', true);
          }
        });
        return;
      }

      // STAGE 3: COUPLED 3-RING ROMAN NUMERAL ESCAPEMENT (XII - XII - XII)
      this.drawStageBanner(ctx, labels, 2);

      const cx = 205;
      const cy = 114;
      const rings = this.state.rings;
      const nextRing = rings[0] !== 0 ? 0 : (rings[1] !== 0 ? 1 : (rings[2] !== 0 ? 2 : -1));
      const outerLocked = rings[0] === 0;
      const midLocked = rings[0] === 0 && rings[1] === 0;

      // Left Coupling Legend Card & Progress Checkmarks
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(14, 52, 94, 118);
      ctx.fillStyle = '#101a38';
      ctx.fillRect(16, 54, 90, 114);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(16, 54, 90, 2);
      this.drawPixelText(ctx, 'COUPLED', 61, 66, 1, '#ffd659');
      this.drawPixelText(ctx, 'RINGS', 61, 76, 1, '#ffd659');
      this.drawPixelText(ctx, outerLocked ? 'OUT: OK' : 'OUT: O+M', 61, 96, 1, outerLocked ? '#5eead4' : '#ff7482');
      this.drawPixelText(ctx, midLocked ? 'MID: OK' : 'MID: M+I', 61, 112, 1, midLocked ? '#5eead4' : '#f59e0b');
      this.drawPixelText(ctx, rings[2] === 0 && midLocked ? 'IN: OK' : 'IN:  I', 61, 128, 1, rings[2] === 0 && midLocked ? '#5eead4' : '#ffd659');
      if (this.felixHintActive) {
        const nextName = nextRing === 0 ? 'OUTER RED' : nextRing === 1 ? 'MID AMBER' : nextRing === 2 ? 'INNER GOLD' : 'SYNCED!';
        this.drawPixelText(ctx, 'NEXT:', 61, 146, 1, '#5eead4');
        this.drawPixelText(ctx, nextName, 61, 158, 1, '#fff5bf');
      }

      // Golden Midnight Alignment Beacon + Vertical Axis Sightline Notches at 12 O'clock!
      ctx.fillStyle = this.solved ? '#fff5bf' : '#ffd659';
      ctx.fillRect(cx - 7, 32, 15, 2);
      ctx.fillRect(cx - 5, 34, 11, 2);
      ctx.fillRect(cx - 3, 36, 7, 3);
      ctx.fillRect(cx - 1, 39, 3, 3);
      ctx.fillStyle = this.solved ? 'rgba(94, 234, 212, 0.5)' : 'rgba(255, 214, 89, 0.25)';
      ctx.fillRect(cx, 41, 1, cy - 41);

      const ringColors = ['#d63644', '#d97706', '#eab308'];
      const numerals = ['XII', 'III', 'VI', 'IX'];
      const pulsePhase = Math.floor(this.t * 6) % 2 === 0;

      rings.forEach((rotIdx, i) => {
        const r = this.state.radii[i];
        const aligned = rotIdx === 0;
        const innerR = r - 14;
        const isNext = i === nextRing && !this.solved;

        this.drawPixelRing(ctx, cx, cy, r + 1, r, '#090d1e');
        this.drawPixelRing(ctx, cx, cy, r, innerR, aligned ? '#4a3210' : '#111a38');
        this.drawPixelRing(ctx, cx, cy, r, r - 4, aligned ? '#ffd659' : ringColors[i]);
        this.drawPixelRing(ctx, cx, cy, innerR + 1, innerR, aligned ? '#fff5bf' : '#4f6499');

        if (isNext) {
          this.drawPixelRing(ctx, cx, cy, r + 2, r + 1, pulsePhase ? '#5eead4' : '#fff5bf', true);
        }

        // Brass Alignment Target Notch at Top 12 o'clock on every ring!
        ctx.fillStyle = aligned ? '#5eead4' : '#ffd659';
        ctx.fillRect(cx - 3, cy - r, 6, 3);

        const midR = r - 9;
        numerals.forEach((num, nIdx) => {
          const a = -Math.PI / 2 + ((nIdx + rotIdx) % 4) * (Math.PI / 2);
          const nx = Math.round(cx + Math.cos(a) * midR);
          const ny = Math.round(cy + Math.sin(a) * midR);
          const numCol = nIdx === 0 ? (aligned ? '#5eead4' : '#ffd659') : '#e2e8f0';
          this.drawPixelText(ctx, num, nx, ny, 1, numCol, '#090d1e');
        });
      });

      // Center Golden Clock Heart Pivot & Hands
      this.drawPixelCircle(ctx, cx, cy, 15, '#090d1e');
      this.drawPixelCircle(ctx, cx, cy, 13, this.solved ? '#4a3210' : '#0f1730');
      this.drawPixelRing(ctx, cx, cy, 14, 12, '#ffd659');

      const handAngle = this.solved ? 0 : Math.sin(this.t * 2.2) * 0.25 - 0.75;
      this.drawPixelLine(ctx, cx, cy, cx + Math.sin(handAngle) * 10, cy - Math.cos(handAngle) * 10, '#ffd659', 2);
      this.drawPixelCircle(ctx, cx, cy, 3, '#fff5bf');
    }
  }

  global.CW = global.CW || {};
  global.CW.puzzles = new PuzzleManager();
})(window);

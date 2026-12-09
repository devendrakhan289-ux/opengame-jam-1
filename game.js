// game.js — Foldlight: Chromatic Symmetry & Color Fusion Puzzle
// Pure HTML5 Canvas + Vanilla JS, 0 external dependencies.

(() => {
  'use strict';

  const GRID = 6;
  const LOGICAL_SIZE = 580;
  const BOARD_ORIGIN = 64;
  const CELL_SIZE = 72;
  const CELL_GAP = 4;
  const STEP = CELL_SIZE + CELL_GAP; // 76 -> 6*72 + 5*4 = 452; 64 + 452 + 64 = 580

  // Bitmask color system: 1=Cyan, 2=Magenta, 4=Amber
  const COLORS = {
    1: { mask: 1, name: 'Cyan',    hex: '#00f0ff', glow: 'rgba(0, 240, 255, 0.55)', dark: '#042026', glyph: 'C', tier: 1 },
    2: { mask: 2, name: 'Magenta', hex: '#ff2a85', glow: 'rgba(255, 42, 133, 0.55)', dark: '#2b0516', glyph: 'M', tier: 1 },
    4: { mask: 4, name: 'Amber',   hex: '#ffb800', glow: 'rgba(255, 184, 0, 0.55)',  dark: '#261900', glyph: 'A', tier: 1 },
    3: { mask: 3, name: 'Violet',  hex: '#b15cff', glow: 'rgba(177, 92, 255, 0.65)', dark: '#1c0933', glyph: '★', tier: 2 },
    5: { mask: 5, name: 'Emerald', hex: '#00f59b', glow: 'rgba(0, 245, 155, 0.65)',  dark: '#032617', glyph: '⬡', tier: 2 },
    6: { mask: 6, name: 'Coral',   hex: '#ff5d2a', glow: 'rgba(255, 93, 42, 0.65)',  dark: '#2b0c03', glyph: '✦', tier: 2 },
    7: { mask: 7, name: 'Prism Nova', hex: '#ffffff', glow: 'rgba(255, 255, 255, 0.85)', dark: '#11162b', glyph: '☀', tier: 3 }
  };

  const STAGE_TITLES = [
    'ACT 1 — FIRST CREASE',
    'ACT 2 — CHROMATIC SYMMETRY',
    'ACT 3 — RESONANCE LINES',
    'ACT 4 — TRI-LIGHT MATRIX',
    'ACT 5 — GRAND CONVERGENCE'
  ];

  // Complete 20-fold bidirectional symmetry group on a 6x6 sheet!
  // Across any crease k in {1..5}, span w = min(k, 6 - k) mirrors [k-w .. k-1] <-> [k .. k+w-1].
  // Mirror formula: destIdx = 2 * k - 1 - srcIdx (stays 100% in-bounds & strongly connected!)
  function buildFolds() {
    const list = [];
    for (let k = 1; k <= 5; k++) {
      const w = Math.min(k, GRID - k);
      const leftSide = Array.from({ length: w }, (_, i) => k - w + i);
      const rightSide = Array.from({ length: w }, (_, i) => k + i);
      const lRange = w === 1 ? `${leftSide[0] + 1}` : `${leftSide[0] + 1}–${leftSide[w - 1] + 1}`;
      const rRange = w === 1 ? `${rightSide[0] + 1}` : `${rightSide[0] + 1}–${rightSide[w - 1] + 1}`;

      list.push({
        id: `V${k}_R`, axis: 'V', k, dir: 1, arrow: '⇥',
        label: `Fold Col${w > 1 ? 's' : ''} ${lRange} → Right`,
        srcIndices: leftSide
      });
      list.push({
        id: `V${k}_L`, axis: 'V', k, dir: -1, arrow: '⇤',
        label: `Fold Col${w > 1 ? 's' : ''} ${rRange} → Left`,
        srcIndices: rightSide
      });
    }
    for (let k = 1; k <= 5; k++) {
      const w = Math.min(k, GRID - k);
      const topSide = Array.from({ length: w }, (_, i) => k - w + i);
      const botSide = Array.from({ length: w }, (_, i) => k + i);
      const tRange = w === 1 ? `${topSide[0] + 1}` : `${topSide[0] + 1}–${topSide[w - 1] + 1}`;
      const bRange = w === 1 ? `${botSide[0] + 1}` : `${botSide[0] + 1}–${botSide[w - 1] + 1}`;

      list.push({
        id: `H${k}_D`, axis: 'H', k, dir: 1, arrow: '⇣',
        label: `Fold Row${w > 1 ? 's' : ''} ${tRange} ↓ Down`,
        srcIndices: topSide
      });
      list.push({
        id: `H${k}_U`, axis: 'H', k, dir: -1, arrow: '⇡',
        label: `Fold Row${w > 1 ? 's' : ''} ${bRange} ↑ Up`,
        srcIndices: botSide
      });
    }
    return list;
  }

  const FOLDS = buildFolds();

  // Geometry helpers
  function cellLeft(c) { return BOARD_ORIGIN + c * STEP; }
  function cellTop(r)  { return BOARD_ORIGIN + r * STEP; }
  function cellCenter(r, c) {
    return {
      x: cellLeft(c) + CELL_SIZE / 2,
      y: cellTop(r) + CELL_SIZE / 2
    };
  }
  function creaseCoord(k) {
    return BOARD_ORIGIN + k * STEP - CELL_GAP / 2;
  }

  // Clean spacious margin tabs:
  // Top rail: 5 tabs folding Right (⇥) | Bottom rail: 5 tabs folding Left (⇤)
  // Left rail: 5 tabs folding Down (⇣) | Right rail: 5 tabs folding Up (⇡)
  function buildFoldTabs() {
    const tabs = [];
    for (const fold of FOLDS) {
      if (fold.axis === 'V') {
        const cx = creaseCoord(fold.k);
        const cy = fold.dir > 0 ? 31 : LOGICAL_SIZE - 31;
        tabs.push({ fold, x: cx, y: cy, w: 42, h: 28 });
      } else {
        const cy = creaseCoord(fold.k);
        const cx = fold.dir > 0 ? 31 : LOGICAL_SIZE - 31;
        tabs.push({ fold, x: cx, y: cy, w: 28, h: 42 });
      }
    }
    return tabs;
  }

  const FOLD_TABS = buildFoldTabs();

  // Deep clone board state
  function cloneGrid(grid) {
    return grid.map(row => row.map(cell => (cell ? { ...cell } : null)));
  }

  // Pure deterministic simulation of a fold (shared by Preview, Hint Solver, and Execution!)
  function simulateFold(orbs, seals, fold) {
    const nextOrbs = cloneGrid(orbs);
    const nextSeals = cloneGrid(seals);

    const movedPairs = [];
    const fusions = [];
    const lasers = [];
    const novas = [];
    const shatteredSeals = [];

    // 1. Collect source orbs
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const inFlap = fold.axis === 'V'
          ? fold.srcIndices.includes(c)
          : fold.srcIndices.includes(r);
        if (!inFlap) continue;

        const srcOrb = nextOrbs[r][c];
        if (!srcOrb) continue;

        nextOrbs[r][c] = null;
        const destR = fold.axis === 'H' ? (2 * fold.k - 1 - r) : r;
        const destC = fold.axis === 'V' ? (2 * fold.k - 1 - c) : c;
        const dstOrb = nextOrbs[destR][destC];

        movedPairs.push({
          fromR: r,
          fromC: c,
          toR: destR,
          toC: destC,
          srcOrb: { ...srcOrb },
          hadTarget: !!dstOrb
        });

        if (!dstOrb) {
          nextOrbs[destR][destC] = { ...srcOrb };
        } else {
          const combined = srcOrb.mask | dstOrb.mask;
          const isSameBits = (combined === srcOrb.mask || combined === dstOrb.mask);

          if (isSameBits) {
            // Resonance Laser Pulse!
            const overdrive = !!(srcOrb.charged || dstOrb.charged);
            nextOrbs[destR][destC] = { mask: combined, charged: true };
            lasers.push({ r: destR, c: destC, mask: combined, overdrive });
          } else if (combined === 7) {
            // Prism Nova! (All 3 primary light components combined)
            nextOrbs[destR][destC] = { mask: 7, charged: true };
            novas.push({ r: destR, c: destC });
            fusions.push({ r: destR, c: destC, fromA: srcOrb.mask, fromB: dstOrb.mask, result: 7 });
          } else {
            // Harmonic Color Fusion (Violet 3, Emerald 5, Coral 6)
            nextOrbs[destR][destC] = {
              mask: combined,
              charged: !!(srcOrb.charged || dstOrb.charged)
            };
            fusions.push({ r: destR, c: destC, fromA: srcOrb.mask, fromB: dstOrb.mask, result: combined });
          }
        }
      }
    }

    const markSealShattered = (r, c, reason) => {
      const seal = nextSeals[r][c];
      if (!seal) return;
      nextSeals[r][c] = null;
      shatteredSeals.push({ r, c, mask: seal.mask, reason });
    };

    // 2. Resolve Direct Seal Matches where orbs sit on matching floor seals
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const seal = nextSeals[r][c];
        const orb = nextOrbs[r][c];
        if (!seal || !orb) continue;
        if (orb.mask === seal.mask || orb.mask === 7) {
          markSealShattered(r, c, 'direct');
          // Consume matched orb in a crystal burst (unless it's a Nova about to detonate)
          if (orb.mask !== 7) {
            nextOrbs[r][c] = null;
          }
        }
      }
    }

    // 3. Resolve Cross Lasers (full row & full column)
    for (const lz of lasers) {
      for (let i = 0; i < GRID; i++) {
        // Row sweep
        const rowSeal = nextSeals[lz.r][i];
        if (rowSeal && (rowSeal.mask === lz.mask || (lz.overdrive && (rowSeal.mask & lz.mask) === rowSeal.mask))) {
          markSealShattered(lz.r, i, 'laser');
        }
        // Col sweep
        const colSeal = nextSeals[i][lz.c];
        if (colSeal && (colSeal.mask === lz.mask || (lz.overdrive && (colSeal.mask & lz.mask) === colSeal.mask))) {
          markSealShattered(i, lz.c, 'laser');
        }
      }
    }

    // 4. Resolve Prism Novas (3x3 shockwave + full cross!)
    for (const nv of novas) {
      nextOrbs[nv.r][nv.c] = null; // Nova detonates completely
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const in3x3 = Math.abs(r - nv.r) <= 1 && Math.abs(c - nv.c) <= 1;
          const inCross = (r === nv.r || c === nv.c);
          if (in3x3 || inCross) {
            markSealShattered(r, c, 'nova');
          }
        }
      }
    }

    // Compute bonus folds earned
    let bonusFolds = 0;
    if (novas.length > 0) bonusFolds += 2 * novas.length;
    if (shatteredSeals.length >= 2) bonusFolds += (shatteredSeals.length - 1);

    // Compute base score delta
    let scoreGain = 0;
    scoreGain += fusions.length * 80;
    scoreGain += lasers.length * 90;
    scoreGain += novas.length * 300;
    scoreGain += shatteredSeals.length * 250 * Math.max(1, shatteredSeals.length);

    return {
      valid: movedPairs.length > 0,
      nextOrbs,
      nextSeals,
      movedPairs,
      fusions,
      lasers,
      novas,
      shatteredSeals,
      bonusFolds,
      scoreGain
    };
  }

  // Main Game Controller
  class FoldlightGame {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      // Persistent High Score
      this.bestScore = parseInt(localStorage.getItem('foldlight_best') || '0', 10) || 0;

      // Run state
      this.stage = 1;
      this.endlessMode = false;
      this.foldsLeft = 16;
      this.score = 0;
      this.combo = 1;
      this.maxCombo = 1;
      this.totalSealsCleared = 0;
      this.undoCharges = 1;
      this.shiftCharges = 1;
      this.historySnapshot = null;

      this.orbs = this.emptyGrid();
      this.seals = this.emptyGrid();

      // Interaction & Animation state
      this.hoverFold = null;
      this.previewResult = null;
      this.hintFold = null;
      this.hintTimer = 0;
      this.dragState = null;

      this.foldAnim = null; // { fold, sim, progress, duration }
      this.particles = [];
      this.floatingTexts = [];
      this.laserBeams = [];
      this.novaRings = [];
      this.shakeTime = 0;
      this.time = 0;
      this.gameEnded = false;

      this.bindUI();
      this.setupCanvasDPI();
      window.addEventListener('resize', () => this.setupCanvasDPI());

      this.startNewRun(true);
      this.lastFrame = performance.now();
      requestAnimationFrame((ts) => this.loop(ts));
    }

    emptyGrid() {
      return Array.from({ length: GRID }, () => Array(GRID).fill(null));
    }

    setupCanvasDPI() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = LOGICAL_SIZE * dpr;
      this.canvas.height = LOGICAL_SIZE * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindUI() {
      // Sound button
      const btnSound = document.getElementById('btn-sound');
      this.syncSoundButton();
      btnSound.addEventListener('click', () => {
        window.soundEngine.toggle();
        this.syncSoundButton();
      });

      // Help modal
      const helpModal = document.getElementById('help-modal');
      document.getElementById('btn-help').addEventListener('click', () => {
        helpModal.classList.remove('hidden');
      });
      document.getElementById('btn-close-help').addEventListener('click', () => {
        window.soundEngine.init();
        helpModal.classList.add('hidden');
      });
      helpModal.addEventListener('click', (e) => {
        if (e.target === helpModal) helpModal.classList.add('hidden');
      });

      // Restart & End Modal buttons
      document.getElementById('btn-restart').addEventListener('click', () => {
        window.soundEngine.init();
        this.startNewRun(false);
      });
      document.getElementById('btn-play-again').addEventListener('click', () => {
        document.getElementById('end-modal').classList.add('hidden');
        this.startNewRun(false);
      });
      document.getElementById('btn-endless').addEventListener('click', () => {
        document.getElementById('end-modal').classList.add('hidden');
        this.continueEndless();
      });

      // Tactical buttons
      document.getElementById('btn-undo').addEventListener('click', () => this.useUndo());
      document.getElementById('btn-shift').addEventListener('click', () => this.usePrismShift());
      document.getElementById('btn-hint').addEventListener('click', () => this.showHint());

      // Pointer events on Canvas (Mouse + Touch unified)
      this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
      this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
      window.addEventListener('pointerup', (e) => this.onPointerUp(e));
      this.canvas.addEventListener('pointerleave', () => {
        if (!this.dragState) {
          this.setHoverFold(null);
        }
      });

      // Keyboard controls
      window.addEventListener('keydown', (e) => this.onKeyDown(e));
    }

    syncSoundButton() {
      const on = window.soundEngine.enabled;
      document.getElementById('sound-icon').textContent = on ? '🔊' : '🔇';
      document.getElementById('sound-label').textContent = on ? 'SFX ON' : 'MUTED';
    }

    startNewRun(firstBoot = false) {
      this.stage = 1;
      this.endlessMode = false;
      this.foldsLeft = 16;
      this.score = 0;
      this.combo = 1;
      this.maxCombo = 1;
      this.totalSealsCleared = 0;
      this.gameEnded = false;
      this.foldAnim = null;
      this.particles = [];
      this.floatingTexts = [];
      this.laserBeams = [];
      this.novaRings = [];
      document.getElementById('end-modal').classList.add('hidden');

      this.setupStage(1, !firstBoot);
      if (firstBoot) {
        // Highlight initial recommended fold gently in Stage 1
        this.showHint(true);
      }
    }

    continueEndless() {
      this.endlessMode = true;
      this.gameEnded = false;
      this.stage = 6;
      this.foldsLeft += 4;
      this.setupStage(this.stage, true);
    }

    // Constructive Backwards Origami Stage Generator:
    // Guarantees rich symmetry puzzles with immediate combos and 0 softlocks!
    setupStage(stageNum, showBanner = true) {
      this.orbs = this.emptyGrid();
      this.seals = this.emptyGrid();
      this.historySnapshot = null;
      this.undoCharges = 1;
      this.shiftCharges = Math.max(1, this.shiftCharges);
      this.hoverFold = null;
      this.previewResult = null;
      this.hintFold = null;

      // Determine seal colors for this Act
      let sealMasks = [];
      if (stageNum === 1) {
        sealMasks = [3, 5]; // Violet, Emerald
      } else if (stageNum === 2) {
        sealMasks = [3, 5, 6]; // Violet, Emerald, Coral
      } else if (stageNum === 3) {
        sealMasks = [3, 5, 6, 3]; // 4 Harmonic seals
      } else if (stageNum === 4) {
        sealMasks = [3, 5, 6, 7, 5]; // Includes a Prism Nova (7) seal!
      } else if (stageNum === 5) {
        sealMasks = [3, 5, 6, 3, 6, 7]; // 6 Seals climax
      } else {
        // Endless Act 6+
        const pool = [3, 5, 6, 3, 5, 6, 7];
        const count = Math.min(7, 5 + Math.floor((stageNum - 5) / 2));
        for (let i = 0; i < count; i++) {
          sealMasks.push(pool[(stageNum + i * 2) % pool.length]);
        }
      }

      // Pick well-distributed cells for Seals
      const candidateCells = [];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          // Stage 1 keeps seals in central 4x4 for effortless first discovery
          if (stageNum === 1 && (r === 0 || r === 5 || c === 0 || c === 5)) continue;
          candidateCells.push({ r, c });
        }
      }
      this.shuffle(candidateCells);

      const placedSeals = [];
      for (const mask of sealMasks) {
        // Prefer non-adjacent seal spacing when possible
        let idx = candidateCells.findIndex(pt =>
          placedSeals.every(s => Math.abs(s.r - pt.r) + Math.abs(s.c - pt.c) >= 2)
        );
        if (idx === -1) idx = 0;
        const cell = candidateCells.splice(idx, 1)[0];
        this.seals[cell.r][cell.c] = { mask };
        placedSeals.push({ r: cell.r, c: cell.c, mask });
      }

      // Plant constructive mirror-fusion setups for at least 2 seals so Turn 1 always feels brilliant!
      const plantedFolds = [...FOLDS];
      this.shuffle(plantedFolds);

      let plantedCount = 0;
      for (const seal of placedSeals) {
        if (plantedCount >= Math.min(3, placedSeals.length)) break;
        const components = this.decomposeMask(seal.mask);
        if (components.length < 2) continue;

        // Find a fold where destination lands on (seal.r, seal.c)
        for (const fold of plantedFolds) {
          const srcPos = this.findSourceForDest(fold, seal.r, seal.c);
          if (!srcPos) continue;
          if (!this.orbs[seal.r][seal.c] && !this.orbs[srcPos.r][srcPos.c]) {
            this.orbs[seal.r][seal.c] = { mask: components[0], charged: false };
            this.orbs[srcPos.r][srcPos.c] = { mask: components[1], charged: false };
            // If Nova seal (3 components), try placing 3rd primary nearby
            if (components.length === 3) {
              this.placeExtraPrimary(components[2]);
            }
            plantedCount++;
            break;
          }
        }
      }

      // Fill remaining starter primary orbs up to 8-9 orbs with balanced Cyan/Magenta/Amber
      const targetOrbs = Math.min(10, 7 + Math.floor(stageNum / 2));
      const primaries = [1, 2, 4];
      let guard = 0;
      while (this.countOrbs() < targetOrbs && guard++ < 60) {
        const r = Math.floor(Math.random() * GRID);
        const c = Math.floor(Math.random() * GRID);
        // Avoid placing primary directly matching a seal (seals are tier 2/3 so safe anyway)
        if (!this.orbs[r][c]) {
          const p = primaries[this.countOrbs() % 3];
          this.orbs[r][c] = { mask: p, charged: false };
        }
      }

      this.updateHUD();

      if (showBanner) {
        const title = STAGE_TITLES[stageNum - 1] || `ENDLESS ACT ${stageNum}`;
        const sub = stageNum === 1
          ? 'Fold along glowing creases to fuse colors & shatter seals'
          : '+4 Bonus Folds Restored!';
        this.triggerStageToast(stageNum === 1 ? 'NEW RUN' : 'STAGE CLEAR', title, sub);
      }
    }

    decomposeMask(mask) {
      const parts = [];
      if (mask & 1) parts.push(1);
      if (mask & 2) parts.push(2);
      if (mask & 4) parts.push(4);
      this.shuffle(parts);
      return parts;
    }

    findSourceForDest(fold, destR, destC) {
      if (fold.axis === 'V') {
        if (fold.srcIndices.includes(destC)) return null; // dest must be on stationary side
        const srcC = 2 * fold.k - 1 - destC;
        if (srcC >= 0 && srcC < GRID && fold.srcIndices.includes(srcC)) {
          return { r: destR, c: srcC };
        }
      } else {
        if (fold.srcIndices.includes(destR)) return null;
        const srcR = 2 * fold.k - 1 - destR;
        if (srcR >= 0 && srcR < GRID && fold.srcIndices.includes(srcR)) {
          return { r: srcR, c: destC };
        }
      }
      return null;
    }

    placeExtraPrimary(mask) {
      const empties = [];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (!this.orbs[r][c]) empties.push({ r, c });
        }
      }
      if (empties.length > 0) {
        const pick = empties[Math.floor(Math.random() * empties.length)];
        this.orbs[pick.r][pick.c] = { mask, charged: false };
      }
    }

    countOrbs(grid = this.orbs) {
      let n = 0;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (grid[r][c]) n++;
        }
      }
      return n;
    }

    countSeals(grid = this.seals) {
      let n = 0;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (grid[r][c]) n++;
        }
      }
      return n;
    }

    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }

    // Pointer coordinate conversion
    getLogicalPointer(e) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = LOGICAL_SIZE / rect.width;
      const scaleY = LOGICAL_SIZE / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    detectFoldAtPoint(px, py) {
      // 1. Check margin tabs first
      for (const tab of FOLD_TABS) {
        if (
          Math.abs(px - tab.x) <= tab.w / 2 + 4 &&
          Math.abs(py - tab.y) <= tab.h / 2 + 4
        ) {
          return tab.fold;
        }
      }

      // 2. Check grid interior crease gutters
      const boardMin = BOARD_ORIGIN - 8;
      const boardMax = BOARD_ORIGIN + GRID * STEP - CELL_GAP + 8;
      if (px >= boardMin && px <= boardMax && py >= boardMin && py <= boardMax) {
        let bestV = null;
        let distV = 999;
        for (let k = 1; k <= 5; k++) {
          const cx = creaseCoord(k);
          const d = Math.abs(px - cx);
          if (d < distV) {
            distV = d;
            const dir = px <= cx ? 1 : -1;
            bestV = FOLDS.find(f => f.axis === 'V' && f.k === k && f.dir === dir);
          }
        }

        let bestH = null;
        let distH = 999;
        for (let k = 1; k <= 5; k++) {
          const cy = creaseCoord(k);
          const d = Math.abs(py - cy);
          if (d < distH) {
            distH = d;
            const dir = py <= cy ? 1 : -1;
            bestH = FOLDS.find(f => f.axis === 'H' && f.k === k && f.dir === dir);
          }
        }

        const GUTTER_RADIUS = 13;
        if (Math.min(distV, distH) <= GUTTER_RADIUS) {
          return distV <= distH ? bestV : bestH;
        }
      }

      return null;
    }

    getCellAtPoint(px, py) {
      const c = Math.floor((px - BOARD_ORIGIN) / STEP);
      const r = Math.floor((py - BOARD_ORIGIN) / STEP);
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) {
        return { r, c };
      }
      return null;
    }

    onPointerDown(e) {
      if (this.gameEnded || this.foldAnim) return;
      window.soundEngine.init();
      const pt = this.getLogicalPointer(e);

      // Direct click on a tab or crease gutter?
      const directFold = this.detectFoldAtPoint(pt.x, pt.y);
      if (directFold) {
        this.setHoverFold(directFold);
        this.dragState = { mode: 'click_crease', fold: directFold, startX: pt.x, startY: pt.y };
        return;
      }

      // Otherwise begin drag-to-fold from the pressed cell!
      const cell = this.getCellAtPoint(pt.x, pt.y);
      if (cell) {
        this.dragState = {
          mode: 'drag_tile',
          startR: cell.r,
          startC: cell.c,
          startX: pt.x,
          startY: pt.y,
          activeFold: null
        };
      }
    }

    onPointerMove(e) {
      if (this.gameEnded || this.foldAnim) return;
      const pt = this.getLogicalPointer(e);

      if (this.dragState && this.dragState.mode === 'drag_tile') {
        const dx = pt.x - this.dragState.startX;
        const dy = pt.y - this.dragState.startY;
        const dist = Math.hypot(dx, dy);

        if (dist < 16) {
          this.dragState.activeFold = null;
          this.setHoverFold(null);
          return;
        }

        // Smart mirror-target crease inference across all 20 bidirectional folds!
        let chosen = null;
        if (Math.abs(dx) >= Math.abs(dy)) {
          const dir = dx > 0 ? 1 : -1;
          const hoverC = Math.max(0, Math.min(GRID - 1, Math.floor((pt.x - BOARD_ORIGIN) / STEP)));
          const candidates = FOLDS.filter(
            f => f.axis === 'V' && f.dir === dir && f.srcIndices.includes(this.dragState.startC)
          );
          if (candidates.length > 0) {
            chosen = candidates.reduce((best, f) => {
              const destBest = 2 * best.k - 1 - this.dragState.startC;
              const destCur = 2 * f.k - 1 - this.dragState.startC;
              return Math.abs(destCur - hoverC) < Math.abs(destBest - hoverC) ? f : best;
            });
          } else {
            chosen = FOLDS.find(f => f.axis === 'V' && f.k === 3 && f.dir === dir);
          }
        } else {
          const dir = dy > 0 ? 1 : -1;
          const hoverR = Math.max(0, Math.min(GRID - 1, Math.floor((pt.y - BOARD_ORIGIN) / STEP)));
          const candidates = FOLDS.filter(
            f => f.axis === 'H' && f.dir === dir && f.srcIndices.includes(this.dragState.startR)
          );
          if (candidates.length > 0) {
            chosen = candidates.reduce((best, f) => {
              const destBest = 2 * best.k - 1 - this.dragState.startR;
              const destCur = 2 * f.k - 1 - this.dragState.startR;
              return Math.abs(destCur - hoverR) < Math.abs(destBest - hoverR) ? f : best;
            });
          } else {
            chosen = FOLDS.find(f => f.axis === 'H' && f.k === 3 && f.dir === dir);
          }
        }

        this.dragState.activeFold = chosen;
        this.setHoverFold(chosen);
        return;
      }

      if (!this.dragState) {
        const hovered = this.detectFoldAtPoint(pt.x, pt.y);
        this.setHoverFold(hovered);
      }
    }

    onPointerUp(e) {
      if (!this.dragState) return;
      const state = this.dragState;
      this.dragState = null;

      if (this.gameEnded || this.foldAnim) return;

      if (state.mode === 'click_crease' && state.fold) {
        const pt = this.getLogicalPointer(e);
        if (Math.hypot(pt.x - state.startX, pt.y - state.startY) < 28) {
          this.executeFold(state.fold);
        }
      } else if (state.mode === 'drag_tile' && state.activeFold) {
        this.executeFold(state.activeFold);
      }
    }

    onKeyDown(e) {
      const helpOpen = !document.getElementById('help-modal').classList.contains('hidden');
      if (helpOpen) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          document.getElementById('help-modal').classList.add('hidden');
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        window.soundEngine.toggle();
        this.syncSoundButton();
        return;
      }
      if (e.key === '') return;

      if (e.key === '?') {
        document.getElementById('help-modal').classList.remove('hidden');
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        this.startNewRun(false);
        return;
      }
      if (this.gameEnded || this.foldAnim) return;

      if (e.key === 'z' || e.key === 'Z') {
        this.useUndo();
      } else if (e.key === 'x' || e.key === 'X') {
        this.usePrismShift();
      } else if (e.key === 'h' || e.key === 'H') {
        this.showHint();
      } else if (e.key === 'Tab' || e.key === ']' || e.key === '[') {
        e.preventDefault();
        const dir = e.key === '[' || e.shiftKey ? -1 : 1;
        const curIdx = this.hoverFold ? FOLDS.indexOf(this.hoverFold) : -1;
        const nextIdx = (curIdx + dir + FOLDS.length) % FOLDS.length;
        this.setHoverFold(FOLDS[nextIdx]);
      } else if ((e.key === 'Enter' || e.key === ' ') && this.hoverFold) {
        e.preventDefault();
        this.executeFold(this.hoverFold);
      }
    }

    setHoverFold(fold) {
      if (this.hoverFold === fold) return;
      this.hoverFold = fold;
      if (fold) {
        window.soundEngine.playHover();
        this.previewResult = simulateFold(this.orbs, this.seals, fold);
      } else {
        this.previewResult = null;
      }
      this.updatePreviewBanner();
    }

    updatePreviewBanner() {
      const bar = document.getElementById('preview-bar');
      const text = document.getElementById('preview-text');
      const dot = document.getElementById('preview-dot');

      bar.classList.remove('active-preview', 'seal-preview');

      if (!this.hoverFold || !this.previewResult) {
        dot.style.background = '#00f0ff';
        text.textContent = 'Hover a glowing crease tab (or drag any tile inward) to preview the mirror fold.';
        return;
      }

      const sim = this.previewResult;
      if (!sim.valid) {
        dot.style.background = '#ff5d2a';
        text.textContent = `${this.hoverFold.label}: Flap is empty — no orbs to fold.`;
        return;
      }

      const parts = [];
      if (sim.fusions.length > 0) {
        const names = [...new Set(sim.fusions.map(f => COLORS[f.result].name))];
        parts.push(`Fuses ${names.join(' & ')}`);
      }
      if (sim.lasers.length > 0) {
        parts.push(`${sim.lasers.length}× Cross Laser`);
      }
      if (sim.novas.length > 0) {
        parts.push(`☀ PRISM NOVA (+${sim.novas.length * 2} Folds!)`);
      }
      if (sim.shatteredSeals.length > 0) {
        parts.push(`★ Shatters ${sim.shatteredSeals.length} Seal${sim.shatteredSeals.length > 1 ? 's' : ''}!`);
        bar.classList.add('seal-preview');
        dot.style.background = '#00f59b';
      } else {
        bar.classList.add('active-preview');
        dot.style.background = '#00f0ff';
      }

      if (parts.length === 0) {
        parts.push(`Reflects ${sim.movedPairs.length} orb${sim.movedPairs.length > 1 ? 's' : ''} across crease`);
      }

      text.textContent = `${this.hoverFold.label}  ·  ${parts.join('  |  ')}`;
    }

    executeFold(fold) {
      if (this.foldAnim || this.gameEnded) return;
      const sim = simulateFold(this.orbs, this.seals, fold);

      if (!sim.valid) {
        window.soundEngine.playInvalid();
        this.shakeTime = 0.16;
        this.addFloatingText(LOGICAL_SIZE / 2, BOARD_ORIGIN + 220, 'EMPTY FLAP!', '#ff5d2a');
        return;
      }

      // Save undo snapshot before applying fold
      this.historySnapshot = {
        orbs: cloneGrid(this.orbs),
        seals: cloneGrid(this.seals),
        foldsLeft: this.foldsLeft,
        score: this.score,
        combo: this.combo,
        totalSealsCleared: this.totalSealsCleared
      };

      this.hintFold = null;
      window.soundEngine.playFold();

      // Start 3D perspective flap flip animation (260ms crisp tactile fold!)
      this.foldAnim = {
        fold,
        sim,
        progress: 0,
        duration: 0.27
      };
    }

    completeFoldAnimation() {
      const { fold, sim } = this.foldAnim;
      this.foldAnim = null;

      this.orbs = sim.nextOrbs;
      this.seals = sim.nextSeals;
      this.foldsLeft = Math.max(0, this.foldsLeft - 1);

      // Trigger VFX & Audio for fusions, lasers, novas, and shattered seals
      if (sim.novas.length > 0) {
        window.soundEngine.playNova();
        this.shakeTime = 0.35;
        this.shiftCharges = Math.min(3, this.shiftCharges + 1);
        for (const nv of sim.novas) {
          const pt = cellCenter(nv.r, nv.c);
          this.novaRings.push({ x: pt.x, y: pt.y, progress: 0 });
          this.spawnBurst(pt.x, pt.y, '#ffffff', 36, 220);
          this.addFloatingText(pt.x, pt.y - 14, '☀ PRISM NOVA! +2 FOLDS', '#ffffff', 1.15);
        }
      } else if (sim.shatteredSeals.length > 0) {
        window.soundEngine.playSealShatter(this.combo);
        this.shakeTime = 0.2;
      } else if (sim.lasers.length > 0) {
        window.soundEngine.playLaser();
      } else if (sim.fusions.length > 0) {
        window.soundEngine.playFusion(sim.fusions.length);
      }

      for (const fz of sim.fusions) {
        const pt = cellCenter(fz.r, fz.c);
        this.spawnBurst(pt.x, pt.y, COLORS[fz.result].hex, 16, 120);
      }

      for (const lz of sim.lasers) {
        const pt = cellCenter(lz.r, lz.c);
        this.laserBeams.push({
          r: lz.r,
          c: lz.c,
          x: pt.x,
          y: pt.y,
          color: COLORS[lz.mask].hex,
          life: 0.42,
          maxLife: 0.42
        });
        this.addFloatingText(pt.x, pt.y - 10, 'CROSS LASER!', COLORS[lz.mask].hex, 0.92);
      }

      // Combo & Score handling
      if (sim.shatteredSeals.length > 0) {
        this.totalSealsCleared += sim.shatteredSeals.length;
        const totalGain = Math.round(sim.scoreGain * (1 + (this.combo - 1) * 0.35));
        this.score += totalGain;

        for (const sh of sim.shatteredSeals) {
          const pt = cellCenter(sh.r, sh.c);
          this.spawnBurst(pt.x, pt.y, COLORS[sh.mask].hex, 26, 175);
          this.addFloatingText(pt.x, pt.y, `SEAL SHATTERED!`, COLORS[sh.mask].hex, 1.02);
        }

        if (sim.shatteredSeals.length >= 2) {
          this.addFloatingText(
            LOGICAL_SIZE / 2,
            BOARD_ORIGIN + 40,
            `MULTI-SEAL ×${sim.shatteredSeals.length}  (+${sim.shatteredSeals.length - 1} FOLD!)`,
            '#ffb800',
            1.1
          );
        }

        this.combo += sim.shatteredSeals.length;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
      } else {
        this.score += sim.scoreGain;
        if (sim.fusions.length === 0 && sim.lasers.length === 0 && sim.novas.length === 0) {
          this.combo = 1;
        }
      }

      if (sim.bonusFolds > 0) {
        this.foldsLeft += sim.bonusFolds;
        this.pulseStatCard('stat-folds-card');
      }

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        localStorage.setItem('foldlight_best', String(this.bestScore));
      }

      // Check Stage Clear!
      const remainingSeals = this.countSeals();
      if (remainingSeals === 0) {
        this.handleStageClear();
        return;
      }

      // Replenish fresh primary orbs onto vacated flap so the board never runs dry or softlocks
      this.replenishOrbs(fold);

      // Re-evaluate hover preview on updated board
      if (this.hoverFold) {
        this.previewResult = simulateFold(this.orbs, this.seals, this.hoverFold);
      }
      this.updatePreviewBanner();
      this.updateHUD();

      // Check Out of Folds!
      if (this.foldsLeft <= 0) {
        this.finishRun(false);
      }
    }

    // Smart Primary Replenishment: spawns needed primary colors on vacated cells
    replenishOrbs(fold) {
      const currentCount = this.countOrbs();
      const minDesired = 7;
      const maxDesired = 10;
      const toSpawn = currentCount < minDesired
        ? (minDesired - currentCount)
        : (currentCount < maxDesired ? 1 : 0);

      if (toSpawn <= 0) return;

      // Determine which primary bits (1, 2, 4) are needed by remaining active seals
      let neededMask = 0;
      let presentMask = 0;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (this.seals[r][c]) neededMask |= this.seals[r][c].mask;
          if (this.orbs[r][c]) presentMask |= this.orbs[r][c].mask;
        }
      }

      const flapEmpties = [];
      const otherEmpties = [];
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          if (this.orbs[r][c]) continue;
          const inFlap = fold.axis === 'V'
            ? fold.srcIndices.includes(c)
            : fold.srcIndices.includes(r);
          if (inFlap) flapEmpties.push({ r, c });
          else otherEmpties.push({ r, c });
        }
      }

      this.shuffle(flapEmpties);
      this.shuffle(otherEmpties);
      const spawnPool = [...flapEmpties, ...otherEmpties];

      const primaries = [1, 2, 4];
      for (let i = 0; i < Math.min(toSpawn, spawnPool.length); i++) {
        // Prioritize any primary bit required by a seal that isn't currently on the board!
        const missingPrimaries = primaries.filter(p => (neededMask & p) && !(presentMask & p));
        const neededPrimaries = primaries.filter(p => (neededMask & p));
        let chosenMask;
        if (missingPrimaries.length > 0) {
          chosenMask = missingPrimaries[0];
        } else if (neededPrimaries.length > 0) {
          chosenMask = neededPrimaries[Math.floor(Math.random() * neededPrimaries.length)];
        } else {
          chosenMask = primaries[Math.floor(Math.random() * 3)];
        }

        const spot = spawnPool[i];
        this.orbs[spot.r][spot.c] = { mask: chosenMask, charged: false, spawnScale: 0.1 };
        presentMask |= chosenMask;
      }
    }

    handleStageClear() {
      window.soundEngine.playStageClear();
      const efficiencyBonus = this.foldsLeft * 40;
      this.score += 500 + efficiencyBonus;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        localStorage.setItem('foldlight_best', String(this.bestScore));
      }

      // Standard Run Victory at Act 5!
      if (!this.endlessMode && this.stage >= 5) {
        this.updateHUD();
        setTimeout(() => this.finishRun(true), 420);
        return;
      }

      this.stage += 1;
      this.foldsLeft += 4;
      this.pulseStatCard('stat-folds-card');
      this.setupStage(this.stage, true);
    }

    finishRun(victory) {
      this.gameEnded = true;
      if (!victory) {
        window.soundEngine.playGameOver();
      }

      const modal = document.getElementById('end-modal');
      const kicker = document.getElementById('end-kicker');
      const title = document.getElementById('end-title');
      const subtitle = document.getElementById('end-subtitle');
      const rankEl = document.getElementById('end-rank');
      const endlessBtn = document.getElementById('btn-endless');

      if (victory) {
        kicker.textContent = 'VICTORY · ALL 5 ACTS CLEARED';
        title.textContent = 'GRAND CONVERGENCE!';
        subtitle.textContent = 'Brilliant spatial reasoning! Every crystal seal shattered.';
        endlessBtn.classList.remove('hidden');
      } else {
        kicker.textContent = this.endlessMode ? 'ENDLESS RUN COMPLETE' : 'OUT OF FOLD ENERGY';
        title.textContent = this.endlessMode ? `ENDLESS ACT ${this.stage} REACHED` : 'FOLD ENERGY DEPLETED';
        subtitle.textContent = this.endlessMode
          ? 'An impressive deep run into the endless prism!'
          : 'Tip: Trigger Prism Novas (+2 Folds) or shatter 2+ seals in a single fold (+1 Fold)!';
        endlessBtn.classList.add('hidden');
      }

      // Calculate Rank
      let rank = 'B';
      if (victory && this.score >= 8500) rank = 'S+';
      else if (victory && this.score >= 6000) rank = 'S';
      else if (victory || this.stage >= 4) rank = 'A';
      else if (this.stage >= 3) rank = 'B';
      else rank = 'C';

      rankEl.textContent = rank;
      document.getElementById('end-score').textContent = this.score.toLocaleString();
      document.getElementById('end-new-best').style.display =
        (this.score >= this.bestScore && this.score > 0) ? 'block' : 'none';
      document.getElementById('end-stage').textContent =
        this.endlessMode ? `ACT ${this.stage}` : `ACT ${this.stage} / 5`;
      document.getElementById('end-seals').textContent = String(this.totalSealsCleared);
      document.getElementById('end-combo').textContent = `×${this.maxCombo}`;
      document.getElementById('end-folds').textContent = String(this.foldsLeft);

      modal.classList.remove('hidden');
    }

    useUndo() {
      if (this.gameEnded || this.foldAnim || this.undoCharges <= 0 || !this.historySnapshot) return;
      window.soundEngine.init();
      window.soundEngine.playHover();

      const snap = this.historySnapshot;
      this.orbs = snap.orbs;
      this.seals = snap.seals;
      this.foldsLeft = snap.foldsLeft;
      this.score = snap.score;
      this.combo = snap.combo;
      this.totalSealsCleared = snap.totalSealsCleared;
      this.historySnapshot = null;
      this.undoCharges -= 1;

      this.setHoverFold(null);
      this.updateHUD();
      this.addFloatingText(LOGICAL_SIZE / 2, BOARD_ORIGIN + 220, '↩ FOLD UNDONE', '#00f0ff');
    }

    // Prism Shift: cycles all tier-1 primary orbs (Cyan -> Magenta -> Amber -> Cyan)
    usePrismShift() {
      if (this.gameEnded || this.foldAnim || this.shiftCharges <= 0) return;
      window.soundEngine.init();
      let shifted = 0;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const orb = this.orbs[r][c];
          if (!orb) continue;
          if (orb.mask === 1) { orb.mask = 2; shifted++; }
          else if (orb.mask === 2) { orb.mask = 4; shifted++; }
          else if (orb.mask === 4) { orb.mask = 1; shifted++; }
          if (COLORS[orb.mask].tier === 1) {
            const pt = cellCenter(r, c);
            this.spawnBurst(pt.x, pt.y, COLORS[orb.mask].hex, 8, 70);
          }
        }
      }
      if (shifted === 0) return;

      this.shiftCharges -= 1;
      window.soundEngine.playFusion(2);
      if (this.hoverFold) {
        this.previewResult = simulateFold(this.orbs, this.seals, this.hoverFold);
        this.updatePreviewBanner();
      }
      this.updateHUD();
      this.addFloatingText(LOGICAL_SIZE / 2, BOARD_ORIGIN + 220, '✦ PRISM SHIFTED!', '#b15cff');
    }

    // 1-ply + 2-ply Lookahead Hint Solver
    showHint(silent = false) {
      if (this.gameEnded || this.foldAnim) return;
      if (!silent) window.soundEngine.init();

      let bestFold = null;
      let bestVal = -1;

      for (const fold of FOLDS) {
        const sim = simulateFold(this.orbs, this.seals, fold);
        if (!sim.valid) continue;

        let val = sim.shatteredSeals.length * 1000 + sim.novas.length * 700 +
                  sim.fusions.length * 160 + sim.lasers.length * 140;

        // 2-ply lookahead bonus so Hint spots 2-step seal setups too!
        let bestNext = 0;
        for (const f2 of FOLDS) {
          const sim2 = simulateFold(sim.nextOrbs, sim.nextSeals, f2);
          if (!sim2.valid) continue;
          const v2 = sim2.shatteredSeals.length * 420 + sim2.novas.length * 250 + sim2.fusions.length * 50;
          if (v2 > bestNext) bestNext = v2;
        }
        val += bestNext;

        if (val > bestVal) {
          bestVal = val;
          bestFold = fold;
        }
      }

      if (bestFold) {
        this.hintFold = bestFold;
        this.hintTimer = 4.5;
        if (!silent) {
          this.setHoverFold(bestFold);
        }
      }
    }

    triggerStageToast(kicker, title, sub) {
      const toast = document.getElementById('stage-toast');
      document.getElementById('toast-kicker').textContent = kicker;
      document.getElementById('toast-title').textContent = title;
      document.getElementById('toast-sub').textContent = sub;
      toast.classList.remove('hidden');
      clearTimeout(this._toastTimer);
      this._toastTimer = setTimeout(() => {
        toast.classList.add('hidden');
      }, 1900);
    }

    pulseStatCard(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('pop');
      setTimeout(() => el.classList.remove('pop'), 220);
    }

    updateHUD() {
      document.getElementById('hud-stage').textContent =
        this.endlessMode ? `ACT ${this.stage}` : `ACT ${this.stage} / 5`;
      document.getElementById('hud-seals').textContent = String(this.countSeals());
      document.getElementById('hud-folds').textContent = String(this.foldsLeft);
      document.getElementById('hud-score').textContent = this.score.toLocaleString();
      document.getElementById('hud-best').textContent = this.bestScore.toLocaleString();

      const foldsCard = document.getElementById('stat-folds-card');
      foldsCard.classList.toggle('low-energy', this.foldsLeft <= 3);

      const comboPill = document.getElementById('combo-pill');
      comboPill.textContent = `COMBO ×${this.combo}`;
      comboPill.classList.toggle('hot', this.combo >= 2);

      // Undo & Shift buttons
      const btnUndo = document.getElementById('btn-undo');
      btnUndo.disabled = (this.undoCharges <= 0 || !this.historySnapshot);
      document.getElementById('undo-count').textContent = String(this.undoCharges);

      const btnShift = document.getElementById('btn-shift');
      btnShift.disabled = (this.shiftCharges <= 0);
      document.getElementById('shift-count').textContent = String(this.shiftCharges);

      // Active Crystal Seals checklist
      const counts = {};
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const s = this.seals[r][c];
          if (s) counts[s.mask] = (counts[s.mask] || 0) + 1;
        }
      }

      const listEl = document.getElementById('seal-checklist');
      listEl.innerHTML = '';
      const masks = Object.keys(counts).map(Number);
      if (masks.length === 0) {
        listEl.innerHTML = '<span class="seal-pill">All Seals Shattered!</span>';
      } else {
        for (const m of masks) {
          const info = COLORS[m];
          const pill = document.createElement('div');
          pill.className = 'seal-pill';
          pill.style.borderColor = info.glow;
          const dotStyle = m === 7
            ? 'background: conic-gradient(#00f0ff, #b15cff, #ff2a85, #ffb800, #00f59b, #00f0ff); border: 1px solid #fff;'
            : `background: ${info.hex}; box-shadow: 0 0 8px ${info.hex};`;
          pill.innerHTML = `<span class="seal-dot" style="${dotStyle}"></span><span>${info.name} ×${counts[m]}</span>`;
          listEl.appendChild(pill);
        }
      }
    }

    // Particle & Popup Helpers
    spawnBurst(x, y, color, count = 18, speed = 140) {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const vel = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel,
          size: 2.5 + Math.random() * 3.8,
          color,
          life: 0.48 + Math.random() * 0.25,
          maxLife: 0.73
        });
      }
    }

    addFloatingText(x, y, text, color = '#ffffff', scale = 1) {
      this.floatingTexts.push({
        x: Math.max(105, Math.min(LOGICAL_SIZE - 105, x)),
        y,
        text,
        color,
        scale,
        life: 1.05,
        maxLife: 1.05
      });
    }

    // Main 60fps Update + Render Loop
    loop(ts) {
      const dt = Math.min(0.05, (ts - this.lastFrame) / 1000);
      this.lastFrame = ts;
      this.update(dt);
      this.render();
      requestAnimationFrame((nextTs) => this.loop(nextTs));
    }

    update(dt) {
      this.time += dt;
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.hintTimer > 0) {
        this.hintTimer = Math.max(0, this.hintTimer - dt);
        if (this.hintTimer === 0) this.hintFold = null;
      }

      // Spawn scale tween for new orbs
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const orb = this.orbs[r][c];
          if (orb && orb.spawnScale !== undefined && orb.spawnScale < 1) {
            orb.spawnScale = Math.min(1, orb.spawnScale + dt * 5.2);
          }
        }
      }

      // Fold 3D animation progress
      if (this.foldAnim) {
        this.foldAnim.progress += dt / this.foldAnim.duration;
        if (this.foldAnim.progress >= 1) {
          this.completeFoldAnimation();
        }
      }

      // Lasers
      for (let i = this.laserBeams.length - 1; i >= 0; i--) {
        this.laserBeams[i].life -= dt;
        if (this.laserBeams[i].life <= 0) this.laserBeams.splice(i, 1);
      }

      // Nova Shockwave Rings
      for (let i = this.novaRings.length - 1; i >= 0; i--) {
        this.novaRings[i].progress += dt * 1.9;
        if (this.novaRings[i].progress >= 1) this.novaRings.splice(i, 1);
      }

      // Particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.93;
        p.vy *= 0.93;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      // Floating texts
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    // ==================== RENDERING ====================
    render() {
      const ctx = this.ctx;
      ctx.save();
      ctx.clearRect(0, 0, LOGICAL_SIZE, LOGICAL_SIZE);

      // Subtle camera shake on big impacts
      if (this.shakeTime > 0) {
        const mag = this.shakeTime * 16;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      this.drawBoardBacking(ctx);
      this.drawMarginTabs(ctx);
      this.drawCellsAndSeals(ctx);
      this.drawStationaryOrbs(ctx);

      if (this.foldAnim) {
        this.drawFoldingFlap3D(ctx);
      } else if (this.hoverFold && this.previewResult) {
        this.drawHolographicPreview(ctx);
      } else if (this.hintFold) {
        this.drawCreaseBeam(ctx, this.hintFold, 'rgba(255, 184, 0, 0.85)', true);
      }

      this.drawLasersAndNovas(ctx);
      this.drawParticles(ctx);
      this.drawFloatingTexts(ctx);

      ctx.restore();
    }

    drawBoardBacking(ctx) {
      const boardSpan = GRID * STEP - CELL_GAP;
      ctx.save();
      ctx.fillStyle = 'rgba(8, 12, 26, 0.72)';
      ctx.strokeStyle = 'rgba(120, 160, 255, 0.18)';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, BOARD_ORIGIN - 8, BOARD_ORIGIN - 8, boardSpan + 16, boardSpan + 16, 16);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    drawMarginTabs(ctx) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);

      for (const tab of FOLD_TABS) {
        const isHovered = this.hoverFold === tab.fold;
        const isHinted = this.hintFold === tab.fold;

        ctx.save();
        this.roundRect(ctx, tab.x - tab.w / 2, tab.y - tab.h / 2, tab.w, tab.h, 8);

        if (isHovered) {
          ctx.fillStyle = 'rgba(0, 240, 255, 0.26)';
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 1.8;
          ctx.shadowColor = '#00f0ff';
          ctx.shadowBlur = 12;
        } else if (isHinted) {
          ctx.fillStyle = `rgba(255, 184, 0, ${0.18 + 0.18 * pulse})`;
          ctx.strokeStyle = '#ffb800';
          ctx.lineWidth = 1.8;
          ctx.shadowColor = '#ffb800';
          ctx.shadowBlur = 10;
        } else {
          ctx.fillStyle = 'rgba(20, 29, 58, 0.78)';
          ctx.strokeStyle = 'rgba(135, 170, 255, 0.25)';
          ctx.lineWidth = 1.1;
        }

        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = isHovered ? '#ffffff' : (isHinted ? '#ffd466' : '#9fb3e0');
        ctx.font = '700 14px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tab.fold.arrow, tab.x, tab.y + 0.5);
        ctx.restore();
      }
    }

    drawCellsAndSeals(ctx) {
      const activeFold = this.foldAnim ? this.foldAnim.fold : this.hoverFold;
      const previewShattered = (!this.foldAnim && this.previewResult)
        ? new Set(this.previewResult.shatteredSeals.map(s => `${s.r},${s.c}`))
        : new Set();

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const x = cellLeft(c);
          const y = cellTop(r);

          const inSourceFlap = activeFold && (
            activeFold.axis === 'V'
              ? activeFold.srcIndices.includes(c)
              : activeFold.srcIndices.includes(r)
          );

          ctx.save();
          this.roundRect(ctx, x, y, CELL_SIZE, CELL_SIZE, 11);

          if (inSourceFlap && !this.foldAnim) {
            ctx.fillStyle = 'rgba(0, 240, 255, 0.09)';
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.36)';
            ctx.lineWidth = 1.3;
          } else {
            ctx.fillStyle = 'rgba(17, 24, 48, 0.85)';
            ctx.strokeStyle = 'rgba(110, 145, 230, 0.16)';
            ctx.lineWidth = 1;
          }
          ctx.fill();
          ctx.stroke();

          // Draw etched Crystal Seal on floor if present
          const seal = this.seals[r][c];
          if (seal) {
            const willBreak = previewShattered.has(`${r},${c}`);
            this.drawCrystalSeal(ctx, x + CELL_SIZE / 2, y + CELL_SIZE / 2, seal.mask, willBreak);
          }

          ctx.restore();
        }
      }
    }

    drawCrystalSeal(ctx, cx, cy, mask, willBreak) {
      const info = COLORS[mask];
      const pulse = 0.5 + 0.5 * Math.sin(this.time * (willBreak ? 11 : 3.2));
      const radius = willBreak ? 26 + pulse * 2.5 : 25;

      ctx.save();
      ctx.translate(cx, cy);

      // Outer rotated diamond frame
      ctx.save();
      ctx.rotate(Math.PI / 4);
      const box = radius * 1.28;
      this.roundRect(ctx, -box / 2, -box / 2, box, box, 5);
      ctx.fillStyle = mask === 7
        ? 'rgba(255, 255, 255, 0.1)'
        : info.glow.replace(/0\.\d+\)/, willBreak ? '0.24)' : '0.13)');
      ctx.strokeStyle = mask === 7 ? '#ffffff' : info.hex;
      ctx.lineWidth = willBreak ? 2.6 : 1.8;
      if (willBreak) {
        ctx.shadowColor = info.hex;
        ctx.shadowBlur = 16;
      } else {
        ctx.setLineDash([5, 3]);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Seal subtle corner label so players recognize needed color even underneath an orb!
      ctx.fillStyle = info.hex;
      ctx.font = '800 10px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.globalAlpha = 0.9;
      ctx.fillText(info.glyph, CELL_SIZE / 2 - 6, CELL_SIZE / 2 - 5);

      ctx.restore();
    }

    drawStationaryOrbs(ctx) {
      const animFold = this.foldAnim ? this.foldAnim.fold : null;

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const orb = this.orbs[r][c];
          if (!orb) continue;

          // Skip orbs currently lifting in 3D flap animation
          if (animFold) {
            const inFlap = animFold.axis === 'V'
              ? animFold.srcIndices.includes(c)
              : animFold.srcIndices.includes(r);
            if (inFlap) continue;
          }

          const pt = cellCenter(r, c);
          const scale = orb.spawnScale !== undefined ? orb.spawnScale : 1;
          this.drawOrb(ctx, pt.x, pt.y, orb.mask, orb.charged, scale, 1);
        }
      }
    }

    drawOrb(ctx, x, y, mask, charged = false, scale = 1, alpha = 1) {
      const info = COLORS[mask];
      const r = 20 * scale;
      if (r <= 0.5) return;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);

      // Charged halo ring
      if (charged) {
        ctx.beginPath();
        ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
        ctx.strokeStyle = info.hex;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Main glowing crystal sphere
      ctx.shadowColor = info.hex;
      ctx.shadowBlur = 15;

      if (mask === 7) {
        // Rainbow Prism Nova sphere
        const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.55, '#ffe8ff');
        grad.addColorStop(1, '#00f0ff');
        ctx.fillStyle = grad;
      } else {
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.32, info.hex);
        grad.addColorStop(1, info.hex);
        ctx.fillStyle = grad;
      }

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp inner border & distinct colorblind-accessible glyph
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.stroke();

      ctx.fillStyle = info.dark;
      ctx.font = `800 ${Math.round(13 * scale)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.glyph, 0, 0.5);

      ctx.restore();
    }

    // 3D Origami Flap Flip Animation across the Crease Axis!
    drawFoldingFlap3D(ctx) {
      const { fold, sim, progress } = this.foldAnim;
      // Smooth easeInOutCubic
      const t = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      const angle = t * Math.PI; // 0 -> PI (flips over crease!)
      const cosA = Math.cos(angle); // +1 -> 0 -> -1
      const lift = Math.sin(angle); // 0 -> 1 -> 0

      this.drawCreaseBeam(ctx, fold, '#00f0ff', false);

      ctx.save();
      if (fold.axis === 'V') {
        const hingeX = creaseCoord(fold.k);
        ctx.translate(hingeX, 0);
        // Flip across hingeX with slight vertical perspective lift
        ctx.scale(-cosA * -1, 1 + lift * 0.03);
        ctx.translate(-hingeX, -lift * 10);
      } else {
        const hingeY = creaseCoord(fold.k);
        ctx.translate(0, hingeY);
        ctx.scale(1 + lift * 0.03, cosA);
        ctx.translate(0, -hingeY - lift * 10);
      }

      // Draw lifted glass flap cells & orbs moving through 3D space
      for (const mp of sim.movedPairs) {
        const x = cellLeft(mp.fromC);
        const y = cellTop(mp.fromR);
        ctx.save();
        this.roundRect(ctx, x, y, CELL_SIZE, CELL_SIZE, 11);
        ctx.fillStyle = `rgba(0, 240, 255, ${0.14 + 0.16 * lift})`;
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        const pt = cellCenter(mp.fromR, mp.fromC);
        this.drawOrb(ctx, pt.x, pt.y, mp.srcOrb.mask, mp.srcOrb.charged, 1 + lift * 0.12, 0.96);
      }

      ctx.restore();
    }

    // Live Holographic Preview when hovering/dragging any crease!
    drawHolographicPreview(ctx) {
      const fold = this.hoverFold;
      const sim = this.previewResult;

      this.drawCreaseBeam(ctx, fold, sim.shatteredSeals.length > 0 ? '#00f59b' : '#00f0ff', true);

      if (!sim.valid) return;

      // Draw curved mirror-reflection arcs & ghost landing previews
      for (const mp of sim.movedPairs) {
        const from = cellCenter(mp.fromR, mp.fromC);
        const to = cellCenter(mp.toR, mp.toC);

        ctx.save();
        ctx.beginPath();
        const midX = (from.x + to.x) / 2;
        const midY = (from.y + to.y) / 2;
        const ctrlX = fold.axis === 'V' ? midX : midX - 22;
        const ctrlY = fold.axis === 'V' ? midY - 22 : midY;
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, to.x, to.y);
        ctx.strokeStyle = COLORS[mp.srcOrb.mask].hex;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.restore();

        // Result orb preview on destination cell
        const previewOrb = sim.nextOrbs[mp.toR][mp.toC];
        const madeNova = sim.novas.some(n => n.r === mp.toR && n.c === mp.toC);
        const brokeDirect = sim.shatteredSeals.some(s => s.r === mp.toR && s.c === mp.toC && s.reason === 'direct');

        if (madeNova) {
          this.drawOrb(ctx, to.x, to.y, 7, true, 0.92, 0.85);
          this.drawPreviewBadge(ctx, to.x, to.y - 25, 'NOVA!', '#ffffff');
        } else if (brokeDirect) {
          const sealMask = this.seals[mp.toR][mp.toC].mask;
          this.drawOrb(ctx, to.x, to.y, sealMask, false, 0.88, 0.8);
          this.drawPreviewBadge(ctx, to.x, to.y - 25, 'BREAK!', '#00f59b');
        } else if (previewOrb) {
          const isLaser = sim.lasers.some(l => l.r === mp.toR && l.c === mp.toC);
          this.drawOrb(ctx, to.x, to.y, previewOrb.mask, previewOrb.charged, 0.84, 0.72);
          if (isLaser) {
            this.drawPreviewBadge(ctx, to.x, to.y - 25, 'LASER', COLORS[previewOrb.mask].hex);
          } else if (mp.hadTarget) {
            this.drawPreviewBadge(ctx, to.x, to.y - 25, COLORS[previewOrb.mask].name.toUpperCase(), COLORS[previewOrb.mask].hex);
          }
        }
      }

      // Preview Laser Lines subtly so player sees remote seal hits!
      for (const lz of sim.lasers) {
        const pt = cellCenter(lz.r, lz.c);
        const bMin = BOARD_ORIGIN;
        const bMax = BOARD_ORIGIN + GRID * STEP - CELL_GAP;
        ctx.save();
        ctx.strokeStyle = COLORS[lz.mask].hex;
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(bMin, pt.y);
        ctx.lineTo(bMax, pt.y);
        ctx.moveTo(pt.x, bMin);
        ctx.lineTo(pt.x, bMax);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPreviewBadge(ctx, x, y, label, color) {
      ctx.save();
      ctx.font = '800 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
      const w = ctx.measureText(label).width + 10;
      this.roundRect(ctx, x - w / 2, y - 8, w, 16, 5);
      ctx.fillStyle = 'rgba(7, 10, 22, 0.92)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y);
      ctx.restore();
    }

    drawCreaseBeam(ctx, fold, color, animated) {
      const bMin = BOARD_ORIGIN - 12;
      const bMax = BOARD_ORIGIN + GRID * STEP - CELL_GAP + 12;

      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      if (animated) {
        ctx.setLineDash([10, 6]);
        ctx.lineDashOffset = -this.time * 36;
      }

      ctx.beginPath();
      if (fold.axis === 'V') {
        const cx = creaseCoord(fold.k);
        ctx.moveTo(cx, bMin);
        ctx.lineTo(cx, bMax);
      } else {
        const cy = creaseCoord(fold.k);
        ctx.moveTo(bMin, cy);
        ctx.lineTo(bMax, cy);
      }
      ctx.stroke();
      ctx.restore();
    }

    drawLasersAndNovas(ctx) {
      const bMin = BOARD_ORIGIN - 6;
      const bMax = BOARD_ORIGIN + GRID * STEP - CELL_GAP + 6;

      for (const lz of this.laserBeams) {
        const alpha = lz.life / lz.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = lz.color;
        ctx.shadowColor = lz.color;
        ctx.shadowBlur = 20;
        ctx.lineWidth = 12 * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bMin, lz.y);
        ctx.lineTo(bMax, lz.y);
        ctx.moveTo(lz.x, bMin);
        ctx.lineTo(lz.x, bMax);
        ctx.stroke();

        // Bright white core beam
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4 * alpha;
        ctx.stroke();
        ctx.restore();
      }

      for (const nr of this.novaRings) {
        const alpha = 1 - nr.progress;
        const radius = 18 + nr.progress * 230;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(nr.x, nr.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.shadowColor = '#00f0ff';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 7 * alpha;
        ctx.stroke();
        ctx.restore();
      }
    }

    drawParticles(ctx) {
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 6);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }
    }

    drawFloatingTexts(ctx) {
      for (const ft of this.floatingTexts) {
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `800 ${Math.round(14 * ft.scale)}px -apple-system, BlinkMacSystemFont, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(5, 8, 20, 0.9)';
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.foldlightGame = new FoldlightGame();
  });
})();

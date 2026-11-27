// DANYGLOCK - 2D Retro Side-Scroller Platformer (Vanilla ES6 + Canvas Procedural Pixel Art)

(() => {
  'use strict';

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // DOM UI references
  const hudEl = document.getElementById('hud');
  const hudLivesEl = document.getElementById('hud-lives');
  const hudScoreEl = document.getElementById('hud-score');
  const muteBtn = document.getElementById('mute-btn');

  const menuScreen = document.getElementById('menu-screen');
  const gameoverScreen = document.getElementById('gameover-screen');
  const victoryScreen = document.getElementById('victory-screen');

  const playBtn = document.getElementById('play-btn');
  const retryBtn = document.getElementById('retry-btn');
  const playAgainBtn = document.getElementById('play-again-btn');

  const gameoverScoreEl = document.getElementById('gameover-score');
  const victoryBaseScoreEl = document.getElementById('victory-base-score');
  const victoryLivesBonusEl = document.getElementById('victory-lives-bonus');
  const victoryTotalScoreEl = document.getElementById('victory-total-score');

  // Game Constants
  const VIEW_W = 960;
  const VIEW_H = 540;
  const TILE = 32;
  const LEVEL_COLS = 152;
  const LEVEL_W = LEVEL_COLS * TILE; // 4864 px
  const LEVEL_H = VIEW_H;

  const FIXED_DT = 1 / 60;
  const GRAVITY = 1550;
  const MAX_FALL_SPEED = 780;
  const PLAYER_SPEED = 265;
  const JUMP_VELOCITY = -590;
  const STOMP_BOUNCE_LOW = -420;
  const STOMP_BOUNCE_HIGH = -530;

  const STATES = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    GAMEOVER: 'GAMEOVER',
    VICTORY: 'VICTORY'
  };

  // =========================================================
  // PROCEDURAL PIXEL ART SPRITE GENERATOR
  // =========================================================
  function createPixelSprite(matrix, palette, scale = 2) {
    const rows = matrix.length;
    const cols = matrix[0].length;
    const off = document.createElement('canvas');
    off.width = cols * scale;
    off.height = rows * scale;
    const octx = off.getContext('2d');
    octx.imageSmoothingEnabled = false;

    for (let r = 0; r < rows; r++) {
      const row = matrix[r];
      for (let c = 0; c < cols; c++) {
        const ch = row[c];
        if (ch === '.' || !palette[ch]) continue;
        octx.fillStyle = palette[ch];
        octx.fillRect(c * scale, r * scale, scale, scale);
      }
    }
    return off;
  }

  function buildSprites() {
    // DANYGLOCK palette: vibrant urban retro (backwards red cap, cyan/gold jacket)
    const heroPalette = {
      R: '#ff2e63', // Backwards cap red
      D: '#b81d45', // Cap shadow / brim
      S: '#ffcca0', // Skin
      E: '#111827', // Eyes / dark outline
      W: '#ffffff', // Highlights / sneakers
      C: '#00f5d4', // Neon cyan jacket
      B: '#0096c7', // Jacket shade
      Y: '#fee440', // Gold stripe
      P: '#2b2d42', // Dark urban jeans
      K: '#1e1b2e'  // Sole
    };

    // 16x20 -> 32x40 px
    const heroIdle = [
      '....RRRRRRRR....',
      '...RRRRRRRRRR...',
      '.DDDRRRRRRRRR...',
      '....SSSSSSSSS...',
      '....SSSSESWSS...',
      '....SSSSSSSSS...',
      '.....SSSSSSS....',
      '...CCCCCCCCCC...',
      '..CCYYYYYYYYCC..',
      '..CCBBBBBBBBCC..',
      '..SSCCCCCCCCSS..',
      '..SSBBBBBBBBSS..',
      '....PPPPPPPP....',
      '....PPPPPPPP....',
      '....PPP..PPP....',
      '....PPP..PPP....',
      '....PPP..PPP....',
      '...WWWW..WWWW...',
      '...RRRR..RRRR...',
      '...KKKK..KKKK...'
    ];

    const heroRun1 = [
      '....RRRRRRRR....',
      '...RRRRRRRRRR...',
      '.DDDRRRRRRRRR...',
      '....SSSSSSSSS...',
      '....SSSSESWSS...',
      '....SSSSSSSSS...',
      '.....SSSSSSS....',
      '...CCCCCCCCCC...',
      '..CCYYYYYYYYCC..',
      '.SS.BBBBBBBB.SS.',
      '.SS.CCCCCCCC.SS.',
      '....BBBBBBBB....',
      '....PPPPPPPP....',
      '...PPPP..PPPP...',
      '..PPPP....PPPP..',
      '..PPP......PPP..',
      '.WWWW......WWWW.',
      '.RRRR......RRRR.',
      '.KKKK......KKKK.',
      '................'
    ];

    const heroRun2 = [
      '....RRRRRRRR....',
      '...RRRRRRRRRR...',
      '.DDDRRRRRRRRR...',
      '....SSSSSSSSS...',
      '....SSSSESWSS...',
      '....SSSSSSSSS...',
      '.....SSSSSSS....',
      '...CCCCCCCCCC...',
      '..CCYYYYYYYYCC..',
      '....BBBBBBBB....',
      '...SSCCCCCCSS...',
      '...SSBBBBBBSS...',
      '....PPPPPPPP....',
      '....PPPPPPPP....',
      '.....PP..PP.....',
      '....PPP..PPP....',
      '....WWWW.WWWW...',
      '....RRRR.RRRR...',
      '....KKKK.KKKK...',
      '................'
    ];

    const heroJump = [
      '....RRRRRRRR....',
      '...RRRRRRRRRR...',
      '.DDDRRRRRRRRR...',
      '....SSSSSSSSS...',
      '....SSSSESWSS...',
      '....SSSSSSSSS...',
      '.SS..SSSSSSS.SS.',
      '.SSCCCCCCCCCCSS.',
      '..CCYYYYYYYYCC..',
      '..CCBBBBBBBBCC..',
      '....CCCCCCCC....',
      '....BBBBBBBB....',
      '....PPPPPPPP....',
      '...PPPP..PPPP...',
      '...PPP....PPP...',
      '..WWWW....WWWW..',
      '..RRRR....RRRR..',
      '..KKKK....KKKK..',
      '................',
      '................'
    ];

    // ENANO CON GAFAS palette: short, stocky, big dark sunglasses with bright cyan glint!
    const dwarfPalette = {
      H: '#f97316', // Orange beanie / hair
      O: '#c2410c', // Hat shadow
      S: '#f1b58d', // Face skin
      G: '#09090b', // Dark sunglasses frame
      L: '#38bdf8', // Sunglasses cyan reflection
      W: '#ffffff', // Bright glint pixel
      V: '#7e22ce', // Purple jacket
      P: '#581c87', // Jacket shadow
      B: '#334155', // Pants
      K: '#0f172a'  // Heavy boots
    };

    // 18x16 -> 36x32 px (short & wide!)
    const dwarfWalk1 = [
      '....OOOOOOOOOO....',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '..SSSSSSSSSSSSSS..',
      '.GGGGGGGGGGGGGGGG.',
      '.GLLWGGGGGLLWGGGG.',
      '.GGGGGGGGGGGGGGGG.',
      '..SSSSSSOOSSSSSS..',
      '.VVVVVVVVVVVVVVVV.',
      '.VVVVVPPPPPPVVVVV.',
      '.SSVVVPPPPPPVVVSS.',
      '..BBBBBBBBBBBBBB..',
      '..BBBBB....BBBBB..',
      '.KKKKK......KKKKK.',
      '.KKKKK......KKKKK.',
      '..................'
    ];

    const dwarfWalk2 = [
      '....OOOOOOOOOO....',
      '..HHHHHHHHHHHHHH..',
      '..HHHHHHHHHHHHHH..',
      '..SSSSSSSSSSSSSS..',
      '.GGGGGGGGGGGGGGGG.',
      '.GLLWGGGGGLLWGGGG.',
      '.GGGGGGGGGGGGGGGG.',
      '..SSSSSSOOSSSSSS..',
      '.VVVVVVVVVVVVVVVV.',
      '.VVVVVPPPPPPVVVVV.',
      '..SSVVPPPPPPVVSS..',
      '..BBBBBBBBBBBBBB..',
      '...BBBB....BBBB...',
      '...KKKK....KKKK...',
      '...KKKK....KKKK...',
      '..................'
    ];

    const dwarfSquashed = [
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '..................',
      '.HHHHHHHHHHHHHHHH.',
      'GGGGGGGGGGGGGGGGGG',
      'GLLWGGGGGGLLWGGGGG',
      'VVVVVVPPPPPPVVVVVV',
      'KKKKKKKKKKKKKKKKKK',
      '..................',
      '..................'
    ];

    // Collectible Golden Star (12x12 -> 24x24 px)
    const starPalette = {
      Y: '#fee440',
      G: '#f59e0b',
      W: '#ffffff',
      O: '#78350f'
    };

    const starFrame1 = [
      '.....OO.....',
      '....OYYO....',
      '....OWYO....',
      '.OOOOYYOOOO.',
      'OYYWWYYYYYYO',
      '.OYYYYYYYYO.',
      '..OYYYYYYO..',
      '..OYYGGYYO..',
      '.OYYO..OYYO.',
      '.OYO....OYO.',
      '.OO......OO.',
      '............'
    ];

    const starFrame2 = [
      '.....OO.....',
      '....OYYO....',
      '....OYYO....',
      '..OOOYYOOO..',
      '..OYYWWYYO..',
      '..OYYYYYYO..',
      '..OYYYYYYO..',
      '..OYYGGYYO..',
      '..OYO..OYO..',
      '..OO....OO..',
      '............',
      '............'
    ];

    const starFrame3 = [
      '.....OO.....',
      '....OYYO....',
      '....OYYO....',
      '....OYYO....',
      '....OWYO....',
      '....OYYO....',
      '....OYYO....',
      '....OGYO....',
      '....OYYO....',
      '....OYYO....',
      '.....OO.....',
      '............'
    ];

    return {
      hero: {
        idle: createPixelSprite(heroIdle, heroPalette, 2),
        run1: createPixelSprite(heroRun1, heroPalette, 2),
        run2: createPixelSprite(heroRun2, heroPalette, 2),
        jump: createPixelSprite(heroJump, heroPalette, 2)
      },
      dwarf: {
        walk1: createPixelSprite(dwarfWalk1, dwarfPalette, 2),
        walk2: createPixelSprite(dwarfWalk2, dwarfPalette, 2),
        squashed: createPixelSprite(dwarfSquashed, dwarfPalette, 2)
      },
      star: [
        createPixelSprite(starFrame1, starPalette, 2),
        createPixelSprite(starFrame2, starPalette, 2),
        createPixelSprite(starFrame3, starPalette, 2),
        createPixelSprite(starFrame2, starPalette, 2)
      ]
    };
  }

  const sprites = buildSprites();

  // =========================================================
  // INPUT HANDLING
  // =========================================================
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressedBuffer: 0
  };

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = true;

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!keys.jumpHeld) {
        keys.jumpPressedBuffer = 0.11;
      }
      keys.jumpHeld = true;

      // Allow starting/retrying with Space/Enter on overlays if convenient
      if (gameState === STATES.MENU && code === 'Space') {
        startNewGame();
      }
    }

    if (code === 'KeyM') {
      toggleAudioMute();
    }

    if (code === 'KeyR' && (gameState === STATES.GAMEOVER || gameState === STATES.VICTORY)) {
      startNewGame();
    }
  });

  window.addEventListener('keyup', (e) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') keys.left = false;
    if (code === 'ArrowRight' || code === 'KeyD') keys.right = false;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      keys.jumpHeld = false;
    }
  });

  // =========================================================
  // LEVEL DEFINITION (SOLID TILES, PLATFORMS, ENEMIES, STARS)
  // =========================================================
  // Tile types: 0 = empty, 1 = ground top, 2 = ground dirt/brick, 3 = floating neon platform, 4 = solid block
  function createLevelData() {
    const grid = Array.from({ length: 17 }, () => new Uint8Array(LEVEL_COLS)); // 17 rows * 32 = 544px

    const fillGround = (startCol, endCol, topRow = 14) => {
      for (let c = startCol; c <= endCol; c++) {
        if (c < 0 || c >= LEVEL_COLS) continue;
        grid[topRow][c] = 1;
        for (let r = topRow + 1; r < 17; r++) {
          grid[r][c] = 2;
        }
      }
    };

    const addPlatform = (startCol, endCol, row, tileType = 3) => {
      for (let c = startCol; c <= endCol; c++) {
        if (c >= 0 && c < LEVEL_COLS && row >= 0 && row < 17) {
          grid[row][c] = tileType;
        }
      }
    };

    const addBlockColumn = (col, topRow, bottomRow, tileType = 4) => {
      for (let r = topRow; r <= bottomRow; r++) {
        if (col >= 0 && col < LEVEL_COLS && r >= 0 && r < 17) {
          grid[r][col] = tileType;
        }
      }
    };

    // Ground segments with strategic pits (gaps of 2-3 tiles = 64-96px)
    fillGround(0, 26, 14);      // Safe starting boulevard
    // Pit 1: cols 27..28 (64px)
    fillGround(29, 52, 14);
    // Pit 2: cols 53..55 (96px)
    fillGround(56, 79, 14);
    // Pit 3: cols 80..82 (96px)
    fillGround(83, 108, 14);
    // Pit 4: cols 109..111 (96px)
    fillGround(112, 128, 14);
    // Pit 5: cols 129..131 (96px)
    fillGround(132, 151, 14);   // Final goal plaza

    // Zone 1: Introductory platforms & obstacle blocks
    addPlatform(10, 14, 11, 3);
    addPlatform(17, 20, 9, 3);
    addBlockColumn(23, 12, 13, 4);

    // Zone 2: Multi-level platforms & staircase
    addPlatform(31, 35, 11, 3);
    addPlatform(37, 41, 8, 3);
    addBlockColumn(44, 12, 13, 4);
    addBlockColumn(45, 11, 13, 4);
    addBlockColumn(46, 10, 13, 4);
    addPlatform(51, 57, 11, 3); // Bridge helper over Pit 2

    // Zone 3: Checkpoint & urban rooftops
    addPlatform(60, 65, 11, 3);
    addPlatform(67, 71, 8, 3);
    addBlockColumn(75, 12, 13, 4);
    addPlatform(78, 84, 11, 3); // Over Pit 3

    // Zone 4: Stepping platforms & raised arena
    addPlatform(87, 92, 10, 3);
    addPlatform(95, 100, 8, 3);
    addBlockColumn(102, 12, 13, 4);
    addBlockColumn(103, 11, 13, 4);
    addPlatform(107, 113, 11, 3); // Over Pit 4

    // Zone 5: Final climb & victory approach
    addPlatform(116, 121, 10, 3);
    addPlatform(123, 126, 8, 3);
    addPlatform(128, 132, 11, 3); // Over Pit 5
    addBlockColumn(135, 13, 13, 4);
    addBlockColumn(136, 12, 13, 4);
    addBlockColumn(137, 11, 13, 4);

    // Enanos con Gafas (patrolBounds ensure they don't fall into pits and cleanly turn at walls/edges)
    const enemies = [
      // Zone 1
      { col: 16, row: 14, minCol: 11, maxCol: 22, speed: 68, dir: 1 },
      { col: 18, row: 9,  minCol: 17, maxCol: 20, speed: 55, dir: -1 },
      // Zone 2
      { col: 33, row: 11, minCol: 31, maxCol: 35, speed: 58, dir: 1 },
      { col: 38, row: 14, minCol: 30, maxCol: 43, speed: 80, dir: -1 },
      { col: 49, row: 14, minCol: 47, maxCol: 52, speed: 70, dir: 1 },
      // Zone 3
      { col: 62, row: 11, minCol: 60, maxCol: 65, speed: 65, dir: 1 },
      { col: 66, row: 14, minCol: 57, maxCol: 74, speed: 88, dir: -1 },
      { col: 69, row: 8,  minCol: 67, maxCol: 71, speed: 60, dir: 1 },
      // Zone 4
      { col: 89, row: 10, minCol: 87, maxCol: 92, speed: 72, dir: 1 },
      { col: 94, row: 14, minCol: 84, maxCol: 101, speed: 92, dir: -1 },
      { col: 98, row: 8,  minCol: 95, maxCol: 100, speed: 70, dir: -1 },
      { col: 106, row: 14, minCol: 104, maxCol: 108, speed: 75, dir: 1 },
      // Zone 5
      { col: 118, row: 10, minCol: 116, maxCol: 121, speed: 82, dir: 1 },
      { col: 122, row: 14, minCol: 113, maxCol: 128, speed: 96, dir: -1 },
      { col: 140, row: 14, minCol: 138, maxCol: 143, speed: 85, dir: 1 }
    ].map((e, idx) => ({
      id: idx,
      x: e.col * TILE,
      y: e.row * TILE - 32,
      w: 36,
      h: 32,
      vx: e.speed * e.dir,
      speed: e.speed,
      minX: e.minCol * TILE,
      maxX: (e.maxCol + 1) * TILE - 36,
      alive: true,
      squashedTimer: 0,
      animTimer: Math.random() * 0.5
    }));

    // Collectible Stars
    const starPositions = [
      [11, 9.5], [12, 9.5], [13, 9.5],
      [18, 7.5], [19, 7.5],
      [27.5, 11.5],
      [32, 9.5], [34, 9.5],
      [38, 6.5], [39, 6.5], [40, 6.5],
      [45, 9.5], [46, 8.5],
      [53, 9.5], [54, 9.5], [55, 9.5],
      [61, 9.5], [63, 9.5],
      [68, 6.5], [69, 6.5], [70, 6.5],
      [80, 9.5], [81, 9.5],
      [88, 8.5], [90, 8.5],
      [96, 6.5], [98, 6.5],
      [109, 9.5], [110, 9.5],
      [117, 8.5], [119, 8.5],
      [124, 6.5], [125, 6.5],
      [129.5, 9.5], [130.5, 9.5],
      [136, 10.5], [137, 9.5]
    ];

    const stars = starPositions.map(([col, row], idx) => ({
      id: idx,
      x: col * TILE + 4,
      y: row * TILE + 4,
      w: 24,
      h: 24,
      collected: false,
      animOffset: idx * 0.4
    }));

    const checkpoints = [
      { x: 58 * TILE, y: 14 * TILE - 64, w: 32, h: 64, active: false },
      { x: 113 * TILE, y: 14 * TILE - 64, w: 32, h: 64, active: false }
    ];

    const goal = {
      x: 145 * TILE,
      y: 14 * TILE - 112,
      w: 76,
      h: 112
    };

    return { grid, enemies, stars, checkpoints, goal };
  }

  // =========================================================
  // GAME STATE
  // =========================================================
  let gameState = STATES.MENU;
  let level = createLevelData();
  let score = 0;
  let lives = 3;
  const MAX_LIVES = 3;

  let cameraX = 0;
  let shakeTimer = 0;
  let shakeIntensity = 0;
  let globalTime = 0;

  let particles = [];
  let popups = [];

  const player = {
    x: 96,
    y: 14 * TILE - 40,
    prevY: 14 * TILE - 40,
    w: 32,
    h: 40,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    coyoteTimer: 0,
    invulnTimer: 0,
    animTimer: 0,
    respawnX: 96,
    respawnY: 14 * TILE - 40
  };

  // =========================================================
  // UI & STATE TRANSITIONS
  // =========================================================
  function updateHud() {
    hudScoreEl.textContent = String(score).padStart(5, '0');
    hudLivesEl.innerHTML = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      const heart = document.createElement('span');
      heart.className = 'heart-icon' + (i < lives ? '' : ' lost');
      hudLivesEl.appendChild(heart);
    }
  }

  function setScreenState(nextState) {
    gameState = nextState;
    menuScreen.classList.toggle('active', nextState === STATES.MENU);
    gameoverScreen.classList.toggle('active', nextState === STATES.GAMEOVER);
    victoryScreen.classList.toggle('active', nextState === STATES.VICTORY);
    hudEl.classList.toggle('hidden', nextState === STATES.MENU);
  }

  function startNewGame() {
    window.DanyAudio.init();
    window.DanyAudio.startMusic();

    level = createLevelData();
    score = 0;
    lives = MAX_LIVES;
    cameraX = 0;
    shakeTimer = 0;
    particles = [];
    popups = [];

    player.x = 96;
    player.y = 14 * TILE - player.h;
    player.prevY = player.y;
    player.vx = 0;
    player.vy = 0;
    player.facing = 1;
    player.onGround = false;
    player.coyoteTimer = 0;
    player.invulnTimer = 0;
    player.respawnX = 96;
    player.respawnY = 14 * TILE - player.h;

    keys.jumpPressedBuffer = 0;
    updateHud();
    setScreenState(STATES.PLAYING);
  }

  function triggerGameOver() {
    window.DanyAudio.stopMusic();
    window.DanyAudio.playGameOver();
    gameoverScoreEl.textContent = score.toLocaleString('es-ES');
    setScreenState(STATES.GAMEOVER);
  }

  function triggerVictory() {
    window.DanyAudio.stopMusic();
    window.DanyAudio.playVictory();
    const baseScore = score;
    const livesBonus = lives * 250;
    score += livesBonus;
    updateHud();

    victoryBaseScoreEl.textContent = baseScore.toLocaleString('es-ES');
    victoryLivesBonusEl.textContent = `+${livesBonus.toLocaleString('es-ES')}`;
    victoryTotalScoreEl.textContent = score.toLocaleString('es-ES');
    setScreenState(STATES.VICTORY);
  }

  function toggleAudioMute() {
    const muted = window.DanyAudio.toggleMute();
    muteBtn.textContent = muted ? '🔇' : '🔊';
    muteBtn.classList.toggle('muted', muted);
  }

  playBtn.addEventListener('click', startNewGame);
  retryBtn.addEventListener('click', startNewGame);
  playAgainBtn.addEventListener('click', startNewGame);
  muteBtn.addEventListener('click', toggleAudioMute);

  // =========================================================
  // PARTICLES & VISUAL FEEDBACK
  // =========================================================
  function spawnParticles(x, y, color, count = 12, speed = 180) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        size: 3 + Math.floor(Math.random() * 4),
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7
      });
    }
  }

  function addPopup(x, y, text, color = '#fee440') {
    popups.push({
      x,
      y,
      text,
      color,
      life: 0.75,
      vy: -48
    });
  }

  function triggerShake(duration = 0.25, intensity = 7) {
    shakeTimer = duration;
    shakeIntensity = intensity;
  }

  // =========================================================
  // COLLISION HELPERS (AABB)
  // =========================================================
  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function isSolidAt(col, row) {
    if (col < 0 || col >= LEVEL_COLS) return true;
    if (row < 0) return false;
    if (row >= 17) return false;
    return level.grid[row][col] > 0;
  }

  function moveAndCollidePlayer(dt) {
    player.prevY = player.y;

    // Horizontal movement
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    } else if (player.x + player.w > LEVEL_W) {
      player.x = LEVEL_W - player.w;
      player.vx = 0;
    }

    // Horizontal tile collisions (inset vertical slightly to avoid snagging)
    const topRow = Math.floor((player.y + 3) / TILE);
    const bottomRow = Math.floor((player.y + player.h - 3) / TILE);

    if (player.vx > 0) {
      const rightCol = Math.floor((player.x + player.w) / TILE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidAt(rightCol, r)) {
          player.x = rightCol * TILE - player.w;
          player.vx = 0;
          break;
        }
      }
    } else if (player.vx < 0) {
      const leftCol = Math.floor(player.x / TILE);
      for (let r = topRow; r <= bottomRow; r++) {
        if (isSolidAt(leftCol, r)) {
          player.x = (leftCol + 1) * TILE;
          player.vx = 0;
          break;
        }
      }
    }

    // Vertical movement
    player.vy = Math.min(player.vy + GRAVITY * dt, MAX_FALL_SPEED);
    player.y += player.vy * dt;
    player.onGround = false;

    const leftCol = Math.floor((player.x + 4) / TILE);
    const rightCol = Math.floor((player.x + player.w - 4) / TILE);

    if (player.vy > 0) {
      const footRow = Math.floor((player.y + player.h) / TILE);
      for (let c = leftCol; c <= rightCol; c++) {
        if (isSolidAt(c, footRow)) {
          player.y = footRow * TILE - player.h;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
    } else if (player.vy < 0) {
      const headRow = Math.floor(player.y / TILE);
      for (let c = leftCol; c <= rightCol; c++) {
        if (isSolidAt(c, headRow)) {
          player.y = (headRow + 1) * TILE;
          player.vy = 0;
          break;
        }
      }
    }
  }

  function damagePlayer(knockDir = -1) {
    if (player.invulnTimer > 0) return;

    lives -= 1;
    updateHud();
    window.DanyAudio.playHurt();
    triggerShake(0.28, 8);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#ff2e63', 14, 210);

    if (lives <= 0) {
      triggerGameOver();
      return;
    }

    player.invulnTimer = 1.5;
    player.vx = knockDir * 240;
    player.vy = -310;
  }

  function handlePitFall() {
    lives -= 1;
    updateHud();
    window.DanyAudio.playHurt();
    triggerShake(0.3, 9);

    if (lives <= 0) {
      triggerGameOver();
      return;
    }

    // Respawn at last safe checkpoint
    player.x = player.respawnX;
    player.y = player.respawnY - 24;
    player.prevY = player.y;
    player.vx = 0;
    player.vy = 0;
    player.invulnTimer = 1.5;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#00f5d4', 12, 160);
  }

  // =========================================================
  // UPDATE STEP
  // =========================================================
  function update(dt) {
    globalTime += dt;

    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - dt);
    }

    // Update particles & popups even on Victory screen for celebratory polish
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += 500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y += pop.vy * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (gameState !== STATES.PLAYING) return;

    // Input & movement
    let targetVx = 0;
    if (keys.left) {
      targetVx -= PLAYER_SPEED;
      player.facing = -1;
    }
    if (keys.right) {
      targetVx += PLAYER_SPEED;
      player.facing = 1;
    }

    // Smooth acceleration unless knocked back briefly
    const accel = player.invulnTimer > 1.25 ? 6 : 22;
    player.vx += (targetVx - player.vx) * Math.min(1, accel * dt);
    if (Math.abs(player.vx) < 4 && targetVx === 0) player.vx = 0;

    // Coyote time & jump buffer
    if (player.onGround) {
      player.coyoteTimer = 0.09;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (keys.jumpPressedBuffer > 0) {
      keys.jumpPressedBuffer = Math.max(0, keys.jumpPressedBuffer - dt);
    }

    if (keys.jumpPressedBuffer > 0 && player.coyoteTimer > 0) {
      player.vy = JUMP_VELOCITY;
      player.onGround = false;
      player.coyoteTimer = 0;
      keys.jumpPressedBuffer = 0;
      window.DanyAudio.playJump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#94a3b8', 5, 90);
    }

    // Variable jump height when releasing jump key early
    if (!keys.jumpHeld && player.vy < -220) {
      player.vy *= 0.90;
    }

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    }

    moveAndCollidePlayer(dt);

    // Animation timer
    if (Math.abs(player.vx) > 20 && player.onGround) {
      player.animTimer += dt * 10;
    } else {
      player.animTimer = 0;
    }

    // Pit fall check
    if (player.y > LEVEL_H + 40) {
      handlePitFall();
      return;
    }

    // Checkpoints
    const playerBox = { x: player.x + 4, y: player.y + 2, w: player.w - 8, h: player.h - 2 };
    for (const cp of level.checkpoints) {
      if (!cp.active && aabbOverlap(playerBox, cp)) {
        cp.active = true;
        player.respawnX = cp.x;
        player.respawnY = cp.y + cp.h - player.h;
        window.DanyAudio.playCheckpoint();
        addPopup(cp.x + 16, cp.y - 10, 'CHECKPOINT!', '#00f5d4');
        spawnParticles(cp.x + 16, cp.y + 16, '#00f5d4', 14, 150);
      }
    }

    // Collectibles
    for (const star of level.stars) {
      if (!star.collected && aabbOverlap(playerBox, star)) {
        star.collected = true;
        score += 50;
        updateHud();
        window.DanyAudio.playCoin();
        addPopup(star.x + 12, star.y - 6, '+50', '#fee440');
        spawnParticles(star.x + 12, star.y + 12, '#fee440', 8, 120);
      }
    }

    // Enemies ("Enanos con Gafas") update & collision
    for (const enemy of level.enemies) {
      if (!enemy.alive) {
        if (enemy.squashedTimer > 0) {
          enemy.squashedTimer -= dt;
        }
        continue;
      }

      enemy.x += enemy.vx * dt;
      enemy.animTimer += dt * 7;

      // Patrol bounds check
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.vx = Math.abs(enemy.speed);
      } else if (enemy.x >= enemy.maxX) {
        enemy.x = enemy.maxX;
        enemy.vx = -Math.abs(enemy.speed);
      }

      // Wall bounce check just in case
      const checkCol = enemy.vx > 0
        ? Math.floor((enemy.x + enemy.w) / TILE)
        : Math.floor(enemy.x / TILE);
      const midRow = Math.floor((enemy.y + enemy.h / 2) / TILE);
      if (isSolidAt(checkCol, midRow)) {
        enemy.vx = -enemy.vx;
      }

      // Fair hitbox (slightly inset for responsive feel)
      const enemyBox = {
        x: enemy.x + 3,
        y: enemy.y + 3,
        w: enemy.w - 6,
        h: enemy.h - 3
      };

      if (aabbOverlap(playerBox, enemyBox)) {
        const playerPrevBottom = player.prevY + player.h;
        const playerBottom = player.y + player.h;
        const stompZoneBottom = enemy.y + enemy.h * 0.58;

        // Stomp from above: player is falling AND feet came from above or hit top half
        if (player.vy > 0 && (playerPrevBottom <= stompZoneBottom || playerBottom <= enemy.y + enemy.h * 0.45)) {
          enemy.alive = false;
          enemy.squashedTimer = 0.35;

          player.y = enemy.y - player.h;
          player.vy = keys.jumpHeld ? STOMP_BOUNCE_HIGH : STOMP_BOUNCE_LOW;
          player.onGround = false;

          score += 100;
          updateHud();
          window.DanyAudio.playStomp();
          addPopup(enemy.x + enemy.w / 2, enemy.y - 8, '+100', '#00f5d4');
          spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#f97316', 14, 190);
          spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#38bdf8', 6, 150);
        } else {
          const knockDir = player.x + player.w / 2 < enemy.x + enemy.w / 2 ? -1 : 1;
          damagePlayer(knockDir);
        }
      }
    }

    // Goal Portal / Flag check
    if (aabbOverlap(playerBox, level.goal)) {
      spawnParticles(level.goal.x + 38, level.goal.y + 40, '#fee440', 28, 260);
      spawnParticles(level.goal.x + 38, level.goal.y + 40, '#00f5d4', 20, 220);
      triggerVictory();
      return;
    }

    // Smooth camera follow
    const targetCamX = Math.max(0, Math.min(LEVEL_W - VIEW_W, player.x - VIEW_W * 0.38));
    cameraX += (targetCamX - cameraX) * Math.min(1, 10 * dt);
  }

  // =========================================================
  // RENDERING (100% PROCEDURAL CANVAS)
  // =========================================================
  function drawParallaxBackground() {
    // Deep twilight arcade sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    skyGrad.addColorStop(0, '#090d1f');
    skyGrad.addColorStop(0.65, '#151c3b');
    skyGrad.addColorStop(1, '#222146');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Twinkling pixel stars (parallax 0.08)
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 197) - cameraX * 0.08) % VIEW_W;
      const drawX = sx < 0 ? sx + VIEW_W : sx;
      const drawY = (i * 73) % 240 + 18;
      const twinkle = Math.sin(globalTime * 3 + i) > 0.3 ? 2 : 1;
      ctx.fillRect(Math.floor(drawX), drawY, twinkle, twinkle);
    }

    // Retro Neon Moon / Sun
    const moonX = Math.floor(760 - cameraX * 0.04);
    ctx.fillStyle = 'rgba(254, 228, 64, 0.12)';
    ctx.beginPath();
    ctx.arc(moonX, 95, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fee440';
    ctx.beginPath();
    ctx.arc(moonX, 95, 36, 0, Math.PI * 2);
    ctx.fill();

    // Distant skyline silhouettes (parallax 0.22)
    const farOffset = -(cameraX * 0.22) % 160;
    for (let x = farOffset - 160; x < VIEW_W + 160; x += 80) {
      const idx = Math.abs(Math.floor((x - farOffset) / 80));
      const bHeight = 110 + ((idx * 53) % 110);
      ctx.fillStyle = '#111630';
      ctx.fillRect(Math.floor(x), VIEW_H - 96 - bHeight, 72, bHeight + 96);

      // Little lit windows
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(0, 245, 212, 0.22)' : 'rgba(255, 46, 99, 0.2)';
      for (let wy = VIEW_H - 96 - bHeight + 14; wy < VIEW_H - 110; wy += 20) {
        ctx.fillRect(Math.floor(x + 12), wy, 10, 10);
        ctx.fillRect(Math.floor(x + 42), wy, 10, 10);
      }
    }

    // Midground skyline (parallax 0.45)
    const midOffset = -(cameraX * 0.45) % 220;
    for (let x = midOffset - 220; x < VIEW_W + 220; x += 110) {
      const idx = Math.abs(Math.floor((x - midOffset) / 110));
      const bHeight = 70 + ((idx * 37) % 85);
      ctx.fillStyle = '#192042';
      ctx.fillRect(Math.floor(x), VIEW_H - 96 - bHeight, 96, bHeight + 96);
      ctx.fillStyle = '#242d5a';
      ctx.fillRect(Math.floor(x), VIEW_H - 96 - bHeight, 96, 4);
    }
  }

  function drawTiles() {
    const startCol = Math.max(0, Math.floor(cameraX / TILE) - 1);
    const endCol = Math.min(LEVEL_COLS - 1, Math.ceil((cameraX + VIEW_W) / TILE) + 1);

    for (let r = 0; r < 17; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const t = level.grid[r][c];
        if (t === 0) continue;

        const tx = Math.floor(c * TILE - cameraX);
        const ty = r * TILE;

        if (t === 1) {
          // Ground top (urban sidewalk / neon trim)
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(tx, ty, TILE, TILE);
          ctx.fillStyle = '#00f5d4';
          ctx.fillRect(tx, ty, TILE, 5);
          ctx.fillStyle = '#00bbf9';
          ctx.fillRect(tx, ty + 5, TILE, 3);
          ctx.fillStyle = '#334155';
          ctx.fillRect(tx + 2, ty + 14, 12, 6);
          ctx.fillRect(tx + 18, ty + 20, 10, 6);
        } else if (t === 2) {
          // Deep earth/brick
          ctx.fillStyle = '#131a2b';
          ctx.fillRect(tx, ty, TILE, TILE);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(tx + 2, ty + 2, 12, 12);
          ctx.fillRect(tx + 18, ty + 18, 12, 12);
        } else if (t === 3) {
          // Floating platform
          ctx.fillStyle = '#2b3252';
          ctx.fillRect(tx, ty, TILE, TILE - 6);
          ctx.fillStyle = '#ff2e63';
          ctx.fillRect(tx, ty, TILE, 5);
          ctx.fillStyle = '#475569';
          ctx.fillRect(tx + 4, ty + 10, 8, 8);
          ctx.fillRect(tx + 20, ty + 10, 8, 8);
        } else if (t === 4) {
          // Solid urban crate / brick block
          ctx.fillStyle = '#b45309';
          ctx.fillRect(tx, ty, TILE, TILE);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(tx + 2, ty + 2, TILE - 4, 4);
          ctx.fillRect(tx + 2, ty + 2, 4, TILE - 4);
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx + 2, ty + TILE - 4, TILE - 2, 4);
          ctx.fillRect(tx + 8, ty + 10, 16, 12);
        }
      }
    }
  }

  function drawCheckpoints() {
    for (const cp of level.checkpoints) {
      const cx = Math.floor(cp.x - cameraX);
      if (cx < -40 || cx > VIEW_W + 40) continue;

      // Pole
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx + 12, cp.y, 6, cp.h);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(cx + 10, cp.y - 4, 10, 6);

      // Flag
      ctx.fillStyle = cp.active ? '#00f5d4' : '#475569';
      ctx.fillRect(cx + 18, cp.y + 4, 24, 16);
      if (cp.active) {
        ctx.fillStyle = '#fee440';
        ctx.fillRect(cx + 24, cp.y + 8, 8, 8);
      }
    }
  }

  function drawGoal() {
    const g = level.goal;
    const gx = Math.floor(g.x - cameraX);
    if (gx < -140 || gx > VIEW_W + 140) return;

    // Glowing portal pillars
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gx, g.y, 12, g.h);
    ctx.fillRect(gx + g.w - 12, g.y, 12, g.h);
    ctx.fillRect(gx - 6, g.y - 10, g.w + 12, 16);

    // Animated portal energy inside arch
    const pulse = 0.65 + 0.35 * Math.sin(globalTime * 5);
    ctx.fillStyle = `rgba(0, 245, 212, ${0.28 * pulse})`;
    ctx.fillRect(gx + 12, g.y + 6, g.w - 24, g.h - 6);

    ctx.fillStyle = `rgba(254, 228, 64, ${0.45 * pulse})`;
    const beamOffset = Math.floor((globalTime * 40) % 24);
    for (let y = g.y + 12 + beamOffset; y < g.y + g.h - 10; y += 24) {
      ctx.fillRect(gx + 18, y, g.w - 36, 6);
    }

    // Banner sign with "DANYGLOCK WINS"
    const signW = 148;
    const signH = 28;
    const signX = gx + g.w / 2 - signW / 2;
    const signY = g.y - 44;

    ctx.fillStyle = '#090b14';
    ctx.fillRect(signX, signY, signW, signH);
    ctx.strokeStyle = '#fee440';
    ctx.lineWidth = 3;
    ctx.strokeRect(signX, signY, signW, signH);

    ctx.fillStyle = '#fee440';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DANYGLOCK WINS', signX + signW / 2, signY + signH / 2 + 1);
  }

  function drawStars() {
    for (const star of level.stars) {
      if (star.collected) continue;
      const sx = Math.floor(star.x - cameraX);
      if (sx < -32 || sx > VIEW_W + 32) continue;

      const frameIdx = Math.floor((globalTime * 7 + star.animOffset) % sprites.star.length);
      const bobY = Math.sin(globalTime * 4 + star.animOffset) * 3;
      ctx.drawImage(sprites.star[frameIdx], sx, Math.floor(star.y + bobY));
    }
  }

  function drawEnemies() {
    for (const enemy of level.enemies) {
      if (!enemy.alive && enemy.squashedTimer <= 0) continue;

      const ex = Math.floor(enemy.x - cameraX);
      if (ex < -48 || ex > VIEW_W + 48) continue;

      let sprite;
      if (!enemy.alive) {
        sprite = sprites.dwarf.squashed;
      } else {
        sprite = Math.floor(enemy.animTimer) % 2 === 0
          ? sprites.dwarf.walk1
          : sprites.dwarf.walk2;
      }

      ctx.save();
      if (enemy.vx < 0 && enemy.alive) {
        ctx.translate(ex + enemy.w, Math.floor(enemy.y));
        ctx.scale(-1, 1);
        ctx.drawImage(sprite, 0, 0);
      } else {
        ctx.drawImage(sprite, ex, Math.floor(enemy.y));
      }
      ctx.restore();
    }
  }

  function drawPlayer() {
    // Blink when invulnerable
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0) {
      return;
    }

    let sprite = sprites.hero.idle;
    if (!player.onGround) {
      sprite = sprites.hero.jump;
    } else if (Math.abs(player.vx) > 20) {
      sprite = Math.floor(player.animTimer) % 2 === 0 ? sprites.hero.run1 : sprites.hero.run2;
    }

    const px = Math.floor(player.x - cameraX);
    const py = Math.floor(player.y);

    ctx.save();
    if (player.facing < 0) {
      ctx.translate(px + player.w, py);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0);
    } else {
      ctx.drawImage(sprite, px, py);
    }
    ctx.restore();
  }

  function drawParticlesAndPopups() {
    for (const p of particles) {
      const px = Math.floor(p.x - cameraX);
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(px, Math.floor(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const px = Math.floor(pop.x - cameraX);
      ctx.globalAlpha = Math.min(1, pop.life * 1.6);
      ctx.fillStyle = '#000';
      ctx.fillText(pop.text, px + 2, Math.floor(pop.y) + 2);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, Math.floor(pop.y));
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    ctx.save();

    if (shakeTimer > 0) {
      const mag = shakeIntensity * (shakeTimer / 0.28);
      const ox = Math.round((Math.random() - 0.5) * 2 * mag);
      const oy = Math.round((Math.random() - 0.5) * 2 * mag);
      ctx.translate(ox, oy);
    }

    drawParallaxBackground();
    drawTiles();
    drawCheckpoints();
    drawGoal();
    drawStars();
    drawEnemies();
    drawPlayer();
    drawParticlesAndPopups();

    ctx.restore();
  }

  // =========================================================
  // FIXED-TIMESTEP GAME LOOP
  // =========================================================
  let lastTimestamp = performance.now();
  let accumulator = 0;

  function gameLoop(now) {
    const frameDt = Math.min(0.05, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    accumulator += frameDt;

    while (accumulator >= FIXED_DT) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    render();
    requestAnimationFrame(gameLoop);
  }

  // Expose minimal read-only debug/test state for verification
  window.DANYGLOCK_DEBUG = {
    getState: () => ({
      gameState,
      score,
      lives,
      cameraX,
      player: { ...player },
      enemiesAlive: level.enemies.filter((e) => e.alive).length,
      totalEnemies: level.enemies.length,
      starsCollected: level.stars.filter((s) => s.collected).length
    }),
    getLevelEntities: () => ({
      enemies: level.enemies,
      stars: level.stars,
      goal: level.goal
    })
  };

  // Start rendering menu backdrop immediately
  updateHud();
  requestAnimationFrame(gameLoop);
})();

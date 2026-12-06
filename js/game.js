// TortuNauta & Schnauzer: Odisea Estelar - Main Game Engine
(function (global) {
  'use strict';

  const CANVAS_W = 640;
  const CANVAS_H = 360;
  const TILE = global.GameLevels.TILE_SIZE; // 30
  const PLANETS = global.GameLevels.PLANETS;
  const Sprites = global.GameSprites;
  const Audio = global.RetroAudio;

  // DOM Elements
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const hudScore = document.getElementById('hud-score');
  const hudStars = document.getElementById('hud-stars');
  const hudPlanet = document.getElementById('hud-planet');
  const hudLives = document.getElementById('hud-lives');
  const hudPower = document.getElementById('hud-power');

  const screenStart = document.getElementById('screen-start');
  const screenTransition = document.getElementById('screen-transition');
  const screenPause = document.getElementById('screen-pause');
  const screenGameover = document.getElementById('screen-gameover');
  const screenVictory = document.getElementById('screen-victory');

  const btnStart = document.getElementById('btn-start');
  const btnNextPlanet = document.getElementById('btn-next-planet');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnRetry = document.getElementById('btn-retry');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const btnSound = document.getElementById('btn-sound');
  const btnPause = document.getElementById('btn-pause');

  // Input State
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false
  };
  let jumpPressedJustNow = false;
  let jumpBufferTimer = 0;

  const mouse = {
    x: CANVAS_W * 0.65,
    y: CANVAS_H * 0.5,
    down: false,
    clicked: false
  };

  // Game State
  let gameState = 'start'; // start | playing | paused | transition | gameover | victory
  let currentPlanetIdx = 0;
  let score = 0;
  let starsCount = 0;
  let lives = 3;
  let maxLives = 5;
  let weaponLevel = 1; // 1 = MK-I, 2 = DOBLE, 3 = TRIPLE PLASMA
  let hasShield = false;
  let superBarkTimer = 0;
  let enemiesDefeated = 0;
  let hazardsDestroyed = 0;

  let levelGrid = [];
  let levelCols = 0;
  let levelRows = 0;
  let levelWidth = 0;
  let planet = null;

  let cameraX = 0;
  let screenShake = 0;
  let bgStars = [];
  let meteorTimer = 2.0;
  let cometTimer = 3.5;

  // Entities
  let player = null;
  let dog = null;
  let goal = null;
  let stars = [];
  let enemies = [];
  let hazards = []; // meteors, comets, boss shots
  let projectiles = []; // player lasers & dog sonic barks
  let powerups = [];
  let particles = [];
  let popups = [];
  let bumpedBlocks = []; // visual bounce for ? and B tiles
  let portalLockedMsgTimer = 0;

  function initBgStars() {
    bgStars = [];
    for (let i = 0; i < 85; i++) {
      bgStars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * (CANVAS_H - 90),
        size: Math.random() < 0.25 ? 2 : 1,
        speed: 0.1 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function setOverlay(activeEl) {
    [screenStart, screenTransition, screenPause, screenGameover, screenVictory].forEach((el) => {
      el.classList.remove('visible');
    });
    if (activeEl) activeEl.classList.add('visible');
  }

  function updateHUD() {
    hudScore.textContent = String(score).padStart(6, '0');
    hudStars.textContent = `★ ${String(starsCount).padStart(2, '0')}`;
    hudPlanet.textContent = planet ? planet.name : '1-1 LUNA';
    const filled = '♥'.repeat(Math.max(0, lives));
    const empty = '♡'.repeat(Math.max(0, 3 - lives));
    hudLives.textContent = filled + empty + (hasShield ? ' 🛡️' : '');

    const weaponNames = ['', 'LÁSER MK-I', 'LÁSER DOBLE', 'TRIPLE PLASMA'];
    const dogTag = superBarkTimer > 0 ? ' + GUAU!' : '';
    hudPower.textContent = `${weaponNames[weaponLevel]}${dogTag}`;
  }

  function isSolidChar(ch) {
    return ch === '#' || ch === 'B' || ch === '?' || ch === 'U' || ch === '=' || ch === '^';
  }

  function loadPlanet(idx) {
    currentPlanetIdx = idx;
    planet = PLANETS[idx];
    const map = planet.map;
    levelRows = map.length;
    levelCols = map[0].length;
    levelWidth = levelCols * TILE;
    levelGrid = [];

    stars = [];
    enemies = [];
    hazards = [];
    projectiles = [];
    powerups = [];
    particles = [];
    popups = [];
    bumpedBlocks = [];
    goal = { x: levelWidth - TILE * 3, y: TILE * 8, w: 32, h: 48 };

    for (let r = 0; r < levelRows; r++) {
      const rowArr = [];
      const rowStr = map[r];
      for (let c = 0; c < levelCols; c++) {
        const ch = rowStr[c] || '.';
        const wx = c * TILE;
        const wy = r * TILE;

        if (ch === 'S') {
          stars.push({
            x: wx + 3,
            y: wy + 3,
            w: 24,
            h: 24,
            bobPhase: c * 0.4 + r,
            collected: false
          });
          rowArr.push('.');
        } else if (ch === 'E') {
          enemies.push(createEnemy('slime', wx, wy + 6));
          rowArr.push('.');
        } else if (ch === 'C') {
          enemies.push(createEnemy('crab', wx, wy + 2));
          rowArr.push('.');
        } else if (ch === 'F') {
          enemies.push(createEnemy('bat', wx, wy));
          rowArr.push('.');
        } else if (ch === 'X') {
          enemies.push(createEnemy('boss', wx - 12, wy - 18));
          rowArr.push('.');
        } else if (ch === 'G') {
          goal = { x: wx - 4, y: wy - 18, w: 36, h: 48 };
          rowArr.push('.');
        } else {
          rowArr.push(ch);
        }
      }
      levelGrid.push(rowArr);
    }

    player = {
      x: 56,
      y: 230,
      w: 24,
      h: 30,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      shootCooldown: 0,
      invulnTimer: 1.0,
      animTimer: 0,
      ducking: false,
      muzzleFlash: 0
    };

    dog = {
      x: 24,
      y: 240,
      w: 24,
      h: 22,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      animTimer: 0,
      barkCooldown: 2.5,
      barkAnim: 0
    };

    cameraX = 0;
    meteorTimer = 2.5;
    cometTimer = 4.0;
    portalLockedMsgTimer = 0;
    updateHUD();
  }

  function createEnemy(type, x, y) {
    if (type === 'slime') {
      return {
        type, x, y, w: 26, h: 22,
        vx: -55, vy: 0, hp: 1, maxHp: 1,
        points: 100, animTimer: Math.random() * 2,
        hitFlash: 0, jumpTimer: 0, shootTimer: 0, baseY: y
      };
    }
    if (type === 'crab') {
      return {
        type, x, y, w: 28, h: 26,
        vx: -78, vy: 0, hp: 2, maxHp: 2,
        points: 180, animTimer: Math.random() * 2,
        hitFlash: 0, jumpTimer: 1.5 + Math.random(), shootTimer: 0, baseY: y
      };
    }
    if (type === 'bat') {
      return {
        type, x, y, w: 28, h: 22,
        vx: -65, vy: 0, hp: 2, maxHp: 2,
        points: 200, animTimer: Math.random() * 2,
        hitFlash: 0, jumpTimer: 0, shootTimer: 0, baseY: y,
        phase: Math.random() * Math.PI * 2
      };
    }
    // Boss: Rey Cometa-X
    return {
      type: 'boss', x, y, w: 46, h: 46,
      vx: -65, vy: 0, hp: 18, maxHp: 18,
      points: 1500, animTimer: 0,
      hitFlash: 0, jumpTimer: 2.0, shootTimer: 1.8, baseY: y,
      phase: 0
    };
  }

  function startNewGame() {
    Audio.init();
    score = 0;
    starsCount = 0;
    lives = 3;
    weaponLevel = 1;
    hasShield = false;
    superBarkTimer = 0;
    enemiesDefeated = 0;
    hazardsDestroyed = 0;

    loadPlanet(0);
    gameState = 'playing';
    setOverlay(null);
    Audio.startMusic(0);
  }

  function togglePause() {
    if (gameState === 'playing') {
      gameState = 'paused';
      setOverlay(screenPause);
      Audio.stopMusic();
    } else if (gameState === 'paused') {
      gameState = 'playing';
      setOverlay(null);
      Audio.startMusic(currentPlanetIdx);
    }
  }

  function spawnParticles(x, y, color, count = 10, speed = 130) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        size: Math.random() < 0.4 ? 4 : 3,
        color,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65
      });
    }
  }

  function addPopup(x, y, text, color = '#ffd43b') {
    popups.push({ x, y, text, color, life: 0.85 });
  }

  function addScore(pts, x, y, label = null) {
    score += pts;
    if (x !== undefined && y !== undefined) {
      addPopup(x, y, label || `+${pts}`);
    }
    updateHUD();
  }

  // Tile collision helpers
  function getTile(c, r) {
    if (r < 0 || r >= levelRows || c < 0 || c >= levelCols) return '.';
    return levelGrid[r][c];
  }

  function setTile(c, r, ch) {
    if (r >= 0 && r < levelRows && c >= 0 && c < levelCols) {
      levelGrid[r][c] = ch;
    }
  }

  function rectOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function moveAndCollide(entity, dt, isPlayer = false) {
    // Horizontal
    entity.x += entity.vx * dt;
    if (entity.x < 0) {
      entity.x = 0;
      entity.vx = 0;
    }
    if (entity.x + entity.w > levelWidth) {
      entity.x = levelWidth - entity.w;
      entity.vx = 0;
    }

    let leftCol = Math.floor(entity.x / TILE);
    let rightCol = Math.floor((entity.x + entity.w - 0.01) / TILE);
    let topRow = Math.floor(entity.y / TILE);
    let botRow = Math.floor((entity.y + entity.h - 0.01) / TILE);

    for (let r = topRow; r <= botRow; r++) {
      for (let c = leftCol; c <= rightCol; c++) {
        if (isSolidChar(getTile(c, r))) {
          if (entity.vx > 0) {
            entity.x = c * TILE - entity.w;
            entity.vx = 0;
          } else if (entity.vx < 0) {
            entity.x = (c + 1) * TILE;
            entity.vx = 0;
          }
          if (!isPlayer && entity.type) {
            entity.vx = -entity.vx;
          }
        }
      }
    }

    // Vertical
    entity.y += entity.vy * dt;
    entity.onGround = false;

    leftCol = Math.floor((entity.x + 1) / TILE);
    rightCol = Math.floor((entity.x + entity.w - 1.01) / TILE);
    topRow = Math.floor(entity.y / TILE);
    botRow = Math.floor((entity.y + entity.h - 0.01) / TILE);

    for (let r = topRow; r <= botRow; r++) {
      for (let c = leftCol; c <= rightCol; c++) {
        const tileCh = getTile(c, r);
        if (isSolidChar(tileCh)) {
          if (entity.vy > 0) {
            entity.y = r * TILE - entity.h;
            entity.vy = 0;
            entity.onGround = true;

            if (isPlayer && tileCh === '^') {
              entity.vy = -610;
              entity.onGround = false;
              Audio.bounce();
              spawnParticles(c * TILE + TILE / 2, r * TILE, '#38e8ff', 10, 140);
            }
          } else if (entity.vy < 0) {
            entity.y = (r + 1) * TILE;
            entity.vy = 0;
            if (isPlayer) {
              hitBlockFromBelow(c, r, tileCh);
            }
          }
        }
      }
    }
  }

  function hitBlockFromBelow(c, r, ch) {
    const bx = c * TILE;
    const by = r * TILE;

    if (ch === '?') {
      setTile(c, r, 'U'); // Used steel block
      bumpedBlocks.push({ c, r, offset: -7 });
      Audio.powerup();

      // Determine reward
      let kind = 'laser';
      if (weaponLevel >= 3) {
        const pool = ['shield', 'heart', 'bark'];
        kind = pool[Math.floor(Math.random() * pool.length)];
      } else if ((c + r) % 3 === 1) {
        kind = 'shield';
      } else if ((c + r) % 4 === 0 && lives < 3) {
        kind = 'heart';
      } else if ((c + r) % 5 === 2) {
        kind = 'bark';
      }

      powerups.push({
        kind,
        x: bx + 3,
        y: by - 24,
        w: 24,
        h: 24,
        vx: 45,
        vy: -140,
        bobPhase: 0
      });
      spawnParticles(bx + 15, by, '#ffd43b', 10, 110);
    } else if (ch === 'B') {
      setTile(c, r, '.');
      Audio.blockBump();
      addScore(50, bx + 12, by - 4);
      spawnParticles(bx + 15, by + 15, planet.brickAccent, 12, 160);
    } else if (ch === '=' || ch === 'U') {
      bumpedBlocks.push({ c, r, offset: -4 });
      Audio.blockBump();
    }
  }

  function shootSpacePistol() {
    if (gameState !== 'playing' || !player) return;
    if (player.shootCooldown > 0) return;

    const worldMouseX = mouse.x + cameraX;
    const worldMouseY = mouse.y;

    const originX = player.x + player.w / 2 + player.facing * 10;
    const originY = player.y + (player.ducking ? 16 : 14);

    let dx = worldMouseX - originX;
    let dy = worldMouseY - originY;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    // Face towards shot
    if (Math.abs(worldMouseX - (player.x + player.w / 2)) > 4) {
      player.facing = worldMouseX >= player.x + player.w / 2 ? 1 : -1;
    }

    const baseAngle = Math.atan2(dy, dx);
    const speed = 460;

    const angles = weaponLevel === 1
      ? [baseAngle]
      : weaponLevel === 2
        ? [baseAngle - 0.06, baseAngle + 0.06]
        : [baseAngle - 0.14, baseAngle, baseAngle + 0.14];

    angles.forEach((ang) => {
      projectiles.push({
        kind: 'laser',
        x: originX - 4,
        y: originY - 3,
        w: 10,
        h: 6,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        angle: ang,
        damage: 1,
        life: 1.35,
        color: weaponLevel >= 3 ? '#f472b6' : '#38e8ff'
      });
    });

    player.shootCooldown = weaponLevel >= 2 ? 0.16 : 0.22;
    player.muzzleFlash = 0.09;
    Audio.laser(weaponLevel >= 2);
    spawnParticles(originX, originY, '#38e8ff', 4, 80);
  }

  function damagePlayer(reason = 'Un enemigo golpeó a TortuNauta.') {
    if (player.invulnTimer > 0 || gameState !== 'playing') return;

    if (hasShield) {
      hasShield = false;
      player.invulnTimer = 1.3;
      Audio.hurt();
      screenShake = 0.22;
      spawnParticles(player.x + 12, player.y + 15, '#4ade80', 18, 170);
      addPopup(player.x, player.y - 10, 'ESCUDO ROTO', '#4ade80');
      updateHUD();
      return;
    }

    lives -= 1;
    if (weaponLevel > 1) weaponLevel -= 1;
    player.invulnTimer = 1.6;
    player.vy = -260;
    screenShake = 0.3;
    Audio.hurt();
    spawnParticles(player.x + 12, player.y + 15, '#ff4d6d', 16, 160);
    updateHUD();

    if (lives <= 0) {
      triggerGameOver(reason);
    }
  }

  function triggerGameOver(reason) {
    gameState = 'gameover';
    Audio.stopMusic();
    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('gameover-stats').innerHTML =
      `<span>PUNTOS: ${score}</span><span>ESTRELLAS: ★ ${starsCount}</span><span>PLANETA: ${planet.code}</span>`;
    setOverlay(screenGameover);
  }

  function triggerPlanetClear() {
    Audio.stopMusic();
    if (currentPlanetIdx < PLANETS.length - 1) {
      Audio.planetClear();
      gameState = 'transition';
      const next = PLANETS[currentPlanetIdx + 1];
      document.getElementById('transition-subtitle').textContent = `${planet.title} COMPLETADO`;
      document.getElementById('transition-title').textContent = `RUMBO A ${next.title}`;
      document.getElementById('transition-desc').textContent = next.description;
      document.getElementById('transition-stats').innerHTML =
        `<span>PUNTOS: ${score}</span><span>ESTRELLAS: ★ ${starsCount}</span><span>VIDAS: ${lives}</span>`;
      setOverlay(screenTransition);
    } else {
      Audio.victory();
      gameState = 'victory';
      document.getElementById('victory-stats').innerHTML =
        `<span>PUNTOS TOTALES: ${score}</span><span>ESTRELLAS: ★ ${starsCount}</span><span>MONSTRUOS: ${enemiesDefeated}</span><span>METEOROS/COMETAS: ${hazardsDestroyed}</span>`;
      setOverlay(screenVictory);
    }
  }

  function spawnMeteor() {
    const spawnX = cameraX + CANVAS_W * (0.45 + Math.random() * 0.75);
    hazards.push({
      kind: 'meteor',
      x: Math.min(levelWidth - 40, spawnX),
      y: -28,
      w: 24,
      h: 24,
      vx: -(75 + Math.random() * 75),
      vy: 145 + Math.random() * 65,
      hp: 2,
      rot: 0,
      trailTimer: 0
    });
  }

  function spawnComet() {
    const fromRight = true;
    const startY = 48 + Math.random() * 195;
    const spawnX = cameraX + CANVAS_W + 24;
    if (spawnX > levelWidth - 40) return;

    hazards.push({
      kind: 'comet',
      x: spawnX,
      y: startY,
      w: 24,
      h: 22,
      vx: -(205 + currentPlanetIdx * 32 + Math.random() * 45),
      vy: (Math.random() - 0.5) * 28,
      hp: 1,
      fromRight,
      warnTimer: 0.45,
      trailTimer: 0
    });
  }

  function updatePlayer(dt) {
    if (player.invulnTimer > 0) player.invulnTimer -= dt;
    if (player.shootCooldown > 0) player.shootCooldown -= dt;
    if (player.muzzleFlash > 0) player.muzzleFlash -= dt;

    player.ducking = keys.down && player.onGround;

    const maxSpeed = player.ducking ? 95 : 225;
    const accel = player.onGround ? 1550 : 1050;
    const friction = player.onGround ? 1400 : 280;

    if (keys.left && !keys.right) {
      player.vx = Math.max(-maxSpeed, player.vx - accel * dt);
      player.facing = -1;
    } else if (keys.right && !keys.left) {
      player.vx = Math.min(maxSpeed, player.vx + accel * dt);
      player.facing = 1;
    } else {
      if (player.vx > 0) player.vx = Math.max(0, player.vx - friction * dt);
      else if (player.vx < 0) player.vx = Math.min(0, player.vx + friction * dt);
    }

    // Coyote time & jump buffer
    if (player.onGround) {
      player.coyoteTimer = 0.1;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (jumpPressedJustNow) {
      jumpBufferTimer = 0.12;
      jumpPressedJustNow = false;
    } else {
      jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
    }

    if (jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = -465;
      player.onGround = false;
      player.coyoteTimer = 0;
      jumpBufferTimer = 0;
      Audio.jump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, '#cbd5e1', 5, 70);
    }

    // Variable jump height (Mario-style short hop when releasing ArrowUp)
    if (!keys.up && player.vy < -170) {
      player.vy += 1200 * dt;
    }

    player.vy = Math.min(680, player.vy + planet.gravity * dt);
    moveAndCollide(player, dt, true);

    if (mouse.down || mouse.clicked) {
      shootSpacePistol();
      mouse.clicked = false;
    }

    // Animation timer
    if (Math.abs(player.vx) > 20 && player.onGround) {
      player.animTimer += dt * 10;
    } else {
      player.animTimer = 0;
    }

    // Pit fall
    if (player.y > CANVAS_H + 30) {
      lives -= 1;
      Audio.hurt();
      updateHUD();
      if (lives <= 0) {
        triggerGameOver('TortuNauta cayó en un abismo espacial.');
      } else {
        // Respawn safely on last solid ground near current X
        const safeX = Math.max(48, findNearestGroundX(player.x));
        player.x = safeX;
        player.y = 140;
        player.vx = 0;
        player.vy = 0;
        player.invulnTimer = 1.6;
        dog.x = Math.max(16, safeX - 30);
        dog.y = 140;
        dog.vx = 0;
        dog.vy = 0;
      }
    }
  }

  function findNearestGroundX(targetX) {
    const startCol = Math.min(levelCols - 2, Math.max(1, Math.floor(targetX / TILE)));
    for (let offset = 0; offset < 20; offset++) {
      for (const dir of [-1, 1]) {
        const c = startCol + offset * dir;
        if (c > 0 && c < levelCols - 1 && isSolidChar(getTile(c, 10))) {
          return c * TILE;
        }
      }
    }
    return 48;
  }

  function updateSchnauzer(dt) {
    if (superBarkTimer > 0) superBarkTimer = Math.max(0, superBarkTimer - dt);
    if (dog.barkAnim > 0) dog.barkAnim -= dt;
    dog.barkCooldown -= dt;

    // Look for nearby uncollected star within 68px to help fetch!
    let targetX = player.x - player.facing * 36;
    let targetY = player.y;
    let fetchingStar = false;

    for (const s of stars) {
      if (!s.collected && Math.hypot(s.x - player.x, s.y - player.y) < 82) {
        targetX = s.x;
        targetY = s.y;
        fetchingStar = true;
        break;
      }
    }

    const dx = targetX - dog.x;
    if (Math.abs(dx) > (fetchingStar ? 6 : 16)) {
      const spd = Math.abs(dx) > 120 ? 255 : 195;
      dog.vx = Math.sign(dx) * spd;
      dog.facing = Math.sign(dx);
    } else {
      dog.vx *= 0.78;
      if (!fetchingStar) dog.facing = player.facing;
    }

    // Jump if obstacle ahead, gap ahead, or target is higher
    const aheadCol = Math.floor((dog.x + (dog.facing > 0 ? dog.w + 8 : -8)) / TILE);
    const footRow = Math.floor((dog.y + dog.h + 4) / TILE);
    const bodyRow = Math.floor((dog.y + dog.h - 8) / TILE);

    const wallAhead = isSolidChar(getTile(aheadCol, bodyRow));
    const pitAhead = !isSolidChar(getTile(aheadCol, footRow)) && !isSolidChar(getTile(aheadCol, footRow + 1));

    if (dog.onGround && (wallAhead || pitAhead || targetY < dog.y - 26)) {
      dog.vy = -435;
      dog.onGround = false;
    }

    dog.vy = Math.min(650, dog.vy + planet.gravity * dt);
    moveAndCollide(dog, dt, false);

    // Teleport gently back to TortuNauta if separated too far or fell in pit
    if (dog.y > CANVAS_H + 20 || Math.hypot(dog.x - player.x, dog.y - player.y) > 290) {
      dog.x = player.x - player.facing * 28;
      dog.y = player.y - 10;
      dog.vx = 0;
      dog.vy = 0;
      spawnParticles(dog.x + 12, dog.y + 12, '#38e8ff', 6, 80);
    }

    if (Math.abs(dog.vx) > 20 && dog.onGround) {
      dog.animTimer += dt * 11;
    } else {
      dog.animTimer = 0;
    }

    // Sonic Bark attack when enemies or low meteors are close
    if (dog.barkCooldown <= 0) {
      let threat = null;
      for (const e of enemies) {
        if (Math.hypot(e.x - dog.x, e.y - dog.y) < 135) {
          threat = e;
          break;
        }
      }
      if (!threat) {
        for (const h of hazards) {
          if (Math.hypot(h.x - dog.x, h.y - dog.y) < 135) {
            threat = h;
            break;
          }
        }
      }

      if (threat) {
        const bdx = threat.x - dog.x;
        const bdy = threat.y - dog.y;
        const blen = Math.hypot(bdx, bdy) || 1;
        projectiles.push({
          kind: 'bark',
          x: dog.x + 10,
          y: dog.y + 6,
          w: 16,
          h: 16,
          vx: (bdx / blen) * 280,
          vy: (bdy / blen) * 280,
          angle: Math.atan2(bdy, bdx),
          damage: superBarkTimer > 0 ? 2 : 1,
          life: 0.65,
          color: '#ffd43b'
        });
        dog.facing = bdx >= 0 ? 1 : -1;
        dog.barkAnim = 0.25;
        dog.barkCooldown = superBarkTimer > 0 ? 1.5 : 3.4;
        Audio.bark();
        addPopup(dog.x, dog.y - 8, '¡GUAU!', '#ffd43b');
      }
    }
  }

  function updateStarsAndPowerups(dt) {
    for (const s of stars) {
      if (s.collected) continue;
      s.bobPhase += dt * 4;
      const box = { x: s.x, y: s.y + Math.sin(s.bobPhase) * 3, w: s.w, h: s.h };
      if (rectOverlap(player, box) || rectOverlap(dog, box)) {
        s.collected = true;
        starsCount += 1;
        addScore(100, s.x, s.y - 6, '+100 ★');
        Audio.star();
        spawnParticles(s.x + 12, s.y + 12, '#ffd43b', 8, 110);
        if (starsCount % 25 === 0 && lives < maxLives) {
          lives += 1;
          addPopup(player.x, player.y - 18, '+1 VIDA!', '#ff4d6d');
          Audio.powerup();
          updateHUD();
        }
      }
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.vy = Math.min(400, p.vy + 750 * dt);
      moveAndCollide(p, dt, false);

      if (rectOverlap(player, p)) {
        Audio.powerup();
        if (p.kind === 'laser') {
          weaponLevel = Math.min(3, weaponLevel + 1);
          addScore(250, p.x, p.y - 8, weaponLevel === 3 ? 'TRIPLE PLASMA!' : 'LÁSER DOBLE!');
        } else if (p.kind === 'shield') {
          hasShield = true;
          addScore(200, p.x, p.y - 8, 'ESCUDO CÓSMICO!');
        } else if (p.kind === 'heart') {
          lives = Math.min(maxLives, lives + 1);
          addScore(200, p.x, p.y - 8, '+1 CORAZÓN!');
        } else if (p.kind === 'bark') {
          superBarkTimer = 18;
          addScore(200, p.x, p.y - 8, 'SÚPER SCHNAUZER!');
        }
        updateHUD();
        spawnParticles(p.x + 12, p.y + 12, '#4ade80', 14, 140);
        powerups.splice(i, 1);
      }
    }
  }

  function updateEnemies(dt) {
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.animTimer += dt * 6;

      // Only activate enemies reasonably close to camera
      if (e.x > cameraX + CANVAS_W + 180 || e.x + e.w < cameraX - 240) continue;

      if (e.type === 'slime') {
        e.vy = Math.min(550, e.vy + planet.gravity * dt);
        checkEdgeTurn(e);
        moveAndCollide(e, dt, false);
      } else if (e.type === 'crab') {
        e.jumpTimer -= dt;
        if (e.onGround && e.jumpTimer <= 0) {
          e.vy = -310;
          e.jumpTimer = 1.6 + Math.random() * 1.2;
        }
        e.vy = Math.min(550, e.vy + planet.gravity * dt);
        checkEdgeTurn(e);
        moveAndCollide(e, dt, false);
      } else if (e.type === 'bat') {
        e.phase += dt * 3.5;
        const distToPlayer = player.x - e.x;
        if (Math.abs(distToPlayer) < 280) {
          e.vx = Math.sign(distToPlayer) * 72;
        }
        e.x += e.vx * dt;
        e.y = e.baseY + Math.sin(e.phase) * 26;
      } else if (e.type === 'boss') {
        e.phase += dt * 2.2;
        const arenaMin = levelWidth - TILE * 27;
        const arenaMax = levelWidth - TILE * 5;
        e.x += e.vx * dt;
        if (e.x < arenaMin) { e.x = arenaMin; e.vx = Math.abs(e.vx); }
        if (e.x + e.w > arenaMax) { e.x = arenaMax - e.w; e.vx = -Math.abs(e.vx); }
        e.y = 195 + Math.sin(e.phase) * 48;

        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = 1.55;
          const bdx = player.x - e.x;
          const bdy = player.y - e.y;
          const baseAng = Math.atan2(bdy, bdx);
          [-0.22, 0, 0.22].forEach((off) => {
            hazards.push({
              kind: 'bossOrb',
              x: e.x + e.w / 2,
              y: e.y + e.h / 2,
              w: 14,
              h: 14,
              vx: Math.cos(baseAng + off) * 185,
              vy: Math.sin(baseAng + off) * 185,
              hp: 1,
              trailTimer: 0
            });
          });
          Audio.laser(true);
        }
      }

      // Collision with player (Mario stomp or hurt)
      if (rectOverlap(player, e)) {
        const playerFalling = player.vy > 40;
        const playerAbove = player.y + player.h - player.vy * dt <= e.y + 14;

        if (playerFalling && playerAbove && e.type !== 'boss') {
          player.vy = -370;
          e.hp -= 1;
          e.hitFlash = 0.18;
          Audio.stomp();
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#ffd43b', 10, 120);
          if (e.hp <= 0) {
            defeatEnemy(i);
          }
        } else if (playerFalling && playerAbove && e.type === 'boss') {
          player.vy = -400;
          damageEnemy(i, 2);
        } else {
          damagePlayer('¡Un monstruo espacial detuvo a TortuNauta!');
        }
      }
    }
  }

  function checkEdgeTurn(e) {
    if (!e.onGround) return;
    const probeX = e.vx > 0 ? e.x + e.w + 4 : e.x - 4;
    const col = Math.floor(probeX / TILE);
    const footRow = Math.floor((e.y + e.h + 4) / TILE);
    if (!isSolidChar(getTile(col, footRow))) {
      e.vx = -e.vx;
    }
  }

  function damageEnemy(idx, dmg) {
    const e = enemies[idx];
    if (!e) return;
    e.hp -= dmg;
    e.hitFlash = 0.16;
    Audio.hitEnemy();
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#38e8ff', 7, 110);
    if (e.hp <= 0) {
      defeatEnemy(idx);
    }
  }

  function defeatEnemy(idx) {
    const e = enemies[idx];
    enemiesDefeated += 1;
    addScore(e.points, e.x, e.y - 6);
    Audio.explosion();
    spawnParticles(e.x + e.w / 2, e.y + e.h / 2, e.type === 'boss' ? '#ffd43b' : '#b5179e', e.type === 'boss' ? 36 : 16, 180);

    if (e.type === 'boss') {
      screenShake = 0.4;
      // Drop celebration stars!
      for (let k = -2; k <= 2; k++) {
        stars.push({
          x: e.x + 12 + k * 24,
          y: 250,
          w: 24,
          h: 24,
          bobPhase: k,
          collected: false
        });
      }
      addPopup(e.x, e.y - 20, '¡JEFE DERROTADO!', '#ffd43b');
    }
    enemies.splice(idx, 1);
  }

  function updateHazards(dt) {
    meteorTimer -= dt;
    if (meteorTimer <= 0) {
      meteorTimer = planet.meteorInterval * (0.75 + Math.random() * 0.5);
      spawnMeteor();
    }

    cometTimer -= dt;
    if (cometTimer <= 0) {
      cometTimer = planet.cometInterval * (0.75 + Math.random() * 0.5);
      spawnComet();
    }

    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      if (h.warnTimer && h.warnTimer > 0) {
        h.warnTimer -= dt;
        continue;
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;
      if (h.kind === 'meteor') h.rot += dt * 4.5;

      h.trailTimer -= dt;
      if (h.trailTimer <= 0) {
        h.trailTimer = 0.04;
        particles.push({
          x: h.x + h.w / 2,
          y: h.y + h.h / 2,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          size: 3,
          color: h.kind === 'comet' ? '#38e8ff' : h.kind === 'bossOrb' ? '#c084fc' : '#ff7b00',
          life: 0.25,
          maxLife: 0.25
        });
      }

      // Check collision with player
      if (rectOverlap(player, h)) {
        const msg = h.kind === 'comet'
          ? '¡Un cometa veloz impactó a TortuNauta!'
          : '¡Un meteoro impactó a TortuNauta!';
        damagePlayer(msg);
        hazards.splice(i, 1);
        continue;
      }

      // Meteor crashes on solid tile
      if (h.kind === 'meteor') {
        const c = Math.floor((h.x + h.w / 2) / TILE);
        const r = Math.floor((h.y + h.h) / TILE);
        if (isSolidChar(getTile(c, r))) {
          spawnParticles(h.x + 12, h.y + 12, '#ff7b00', 10, 120);
          hazards.splice(i, 1);
          continue;
        }
      }

      // Out of bounds cleanup
      if (h.x < cameraX - 180 || h.x > cameraX + CANVAS_W + 220 || h.y > CANVAS_H + 60 || h.y < -80) {
        hazards.splice(i, 1);
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const pr = projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.life -= dt;

      if (pr.life <= 0 || pr.x < cameraX - 80 || pr.x > cameraX + CANVAS_W + 80 || pr.y < -40 || pr.y > CANVAS_H + 40) {
        projectiles.splice(i, 1);
        continue;
      }

      // Laser hits solid wall (sonic bark passes through walls!)
      if (pr.kind === 'laser') {
        const c = Math.floor((pr.x + pr.w / 2) / TILE);
        const r = Math.floor((pr.y + pr.h / 2) / TILE);
        if (isSolidChar(getTile(c, r))) {
          spawnParticles(pr.x, pr.y, pr.color, 4, 70);
          projectiles.splice(i, 1);
          continue;
        }
      }

      // Hit enemies
      let consumed = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        if (rectOverlap(pr, enemies[j])) {
          damageEnemy(j, pr.damage);
          consumed = true;
          break;
        }
      }
      if (consumed) {
        projectiles.splice(i, 1);
        continue;
      }

      // Hit meteors & comets!
      for (let k = hazards.length - 1; k >= 0; k--) {
        const hz = hazards[k];
        if (hz.warnTimer && hz.warnTimer > 0) continue;
        if (rectOverlap(pr, hz)) {
          hz.hp -= pr.damage;
          spawnParticles(hz.x + hz.w / 2, hz.y + hz.h / 2, hz.kind === 'comet' ? '#38e8ff' : '#ff7b00', 7, 120);
          if (hz.hp <= 0) {
            hazardsDestroyed += 1;
            const pts = hz.kind === 'comet' ? 150 : 120;
            addScore(pts, hz.x, hz.y);
            Audio.explosion();
            if (hz.kind === 'comet') {
              stars.push({
                x: hz.x,
                y: Math.min(265, Math.max(60, hz.y)),
                w: 24,
                h: 24,
                bobPhase: 0,
                collected: false
              });
            }
            hazards.splice(k, 1);
          } else {
            Audio.hitEnemy();
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        projectiles.splice(i, 1);
      }
    }
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 240 * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 28 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    for (let i = bumpedBlocks.length - 1; i >= 0; i--) {
      bumpedBlocks[i].offset += 42 * dt;
      if (bumpedBlocks[i].offset >= 0) bumpedBlocks.splice(i, 1);
    }

    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
    if (portalLockedMsgTimer > 0) portalLockedMsgTimer = Math.max(0, portalLockedMsgTimer - dt);
  }

  function checkGoal() {
    if (rectOverlap(player, goal)) {
      const bossAlive = enemies.some((e) => e.type === 'boss');
      if (bossAlive) {
        if (portalLockedMsgTimer <= 0) {
          portalLockedMsgTimer = 1.6;
          addPopup(goal.x - 40, goal.y - 12, '¡DERROTA AL REY COMETA-X!', '#ff4d6d');
          Audio.blockBump();
        }
        return;
      }
      triggerPlanetClear();
    }
  }

  function update(dt) {
    if (gameState !== 'playing') return;

    updatePlayer(dt);
    updateSchnauzer(dt);
    updateStarsAndPowerups(dt);
    updateEnemies(dt);
    updateHazards(dt);
    updateProjectiles(dt);
    updateEffects(dt);
    checkGoal();

    // Smooth camera follow
    const targetCam = Math.max(0, Math.min(levelWidth - CANVAS_W, player.x - CANVAS_W * 0.36));
    cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);
  }

  // ==================== RENDERING ====================

  function drawSprite(sprite, x, y, w, h, facing = 1) {
    ctx.save();
    const dx = Math.round(x);
    const dy = Math.round(y);
    if (facing < 0) {
      ctx.translate(dx + w, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(sprite, 0, 0, w, h);
    } else {
      ctx.drawImage(sprite, dx, dy, w, h);
    }
    ctx.restore();
  }

  function renderBackground(time) {
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, planet.skyTop);
    grad.addColorStop(1, planet.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Twinkling pixel stars with parallax
    for (const s of bgStars) {
      const sx = ((s.x - cameraX * s.speed * 0.3) % CANVAS_W + CANVAS_W) % CANVAS_W;
      const alpha = 0.45 + 0.55 * Math.sin(time * 2.5 + s.phase);
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(sx), Math.round(s.y), s.size, s.size);
    }

    // Distant ringed planet (parallax)
    const px = Math.round(480 - cameraX * 0.08);
    const py = 74;
    ctx.fillStyle = planet.bgPlanetColor;
    ctx.beginPath();
    ctx.arc(px, py, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = planet.bgRingColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py + 2, 46, 10, -0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Distant horizon silhouette mountains
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 9; i++) {
      const mx = ((i * 120 - cameraX * 0.2) % (CANVAS_W + 160) + (CANVAS_W + 160)) % (CANVAS_W + 160) - 80;
      ctx.beginPath();
      ctx.moveTo(mx, CANVAS_H - 60);
      ctx.lineTo(mx + 45, CANVAS_H - 125 - (i % 2) * 20);
      ctx.lineTo(mx + 95, CANVAS_H - 60);
      ctx.closePath();
      ctx.fill();
    }
  }

  function renderTiles(time) {
    const startCol = Math.max(0, Math.floor(cameraX / TILE));
    const endCol = Math.min(levelCols - 1, Math.ceil((cameraX + CANVAS_W) / TILE));

    const bumpMap = {};
    for (const b of bumpedBlocks) {
      bumpMap[`${b.c},${b.r}`] = b.offset;
    }

    for (let r = 0; r < levelRows; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const ch = levelGrid[r][c];
        if (ch === '.') continue;

        const x = c * TILE;
        const bumpOffset = bumpMap[`${c},${r}`] || 0;
        const y = r * TILE + Math.round(bumpOffset);

        if (ch === '#') {
          const isTop = r === 0 || getTile(c, r - 1) !== '#';
          ctx.fillStyle = planet.groundBody;
          ctx.fillRect(x, y, TILE, TILE);
          if (isTop) {
            ctx.fillStyle = planet.groundTop;
            ctx.fillRect(x, y, TILE, 7);
          }
          ctx.fillStyle = planet.groundSpot;
          ctx.fillRect(x + 6, y + 12, 6, 5);
          ctx.fillRect(x + 18, y + 19, 7, 5);
        } else if (ch === 'B') {
          ctx.fillStyle = planet.brickColor;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = planet.brickAccent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          ctx.fillStyle = planet.brickAccent;
          ctx.fillRect(x + 4, y + 14, TILE - 8, 2);
          ctx.fillRect(x + 14, y + 4, 2, 10);
        } else if (ch === '?') {
          const pulse = Math.sin(time * 6) > 0 ? '#ffd43b' : '#f59f00';
          ctx.fillStyle = pulse;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = '#7c2d12';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
          ctx.fillStyle = '#0f172a';
          ctx.font = 'bold 16px monospace';
          ctx.fillText('?', x + 10, y + 21);
        } else if (ch === 'U') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
        } else if (ch === '=') {
          ctx.fillStyle = planet.platformColor;
          ctx.fillRect(x, y, TILE, 12);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(x + 4, y + 4, 4, 4);
          ctx.fillRect(x + 22, y + 4, 4, 4);
        } else if (ch === '^') {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x + 3, y + 16, TILE - 6, 14);
          ctx.fillStyle = '#38e8ff';
          ctx.fillRect(x + 2, y + 8, TILE - 4, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + 11, y + 2, 8, 5);
        }
      }
    }
  }

  function renderGoal(time) {
    const bossAlive = enemies.some((e) => e.type === 'boss');
    const gx = Math.round(goal.x);
    const gy = Math.round(goal.y);

    // Space Rocket / Cosmic Portal
    ctx.fillStyle = bossAlive ? '#475569' : '#e2e8f0';
    ctx.fillRect(gx + 8, gy + 10, 20, 32);
    // Nose cone
    ctx.fillStyle = bossAlive ? '#64748b' : '#ef233c';
    ctx.beginPath();
    ctx.moveTo(gx + 18, gy);
    ctx.lineTo(gx + 6, gy + 14);
    ctx.lineTo(gx + 30, gy + 14);
    ctx.closePath();
    ctx.fill();
    // Porthole window
    ctx.fillStyle = bossAlive ? '#94a3b8' : '#38e8ff';
    ctx.fillRect(gx + 14, gy + 18, 8, 8);
    // Thruster flame
    if (!bossAlive) {
      const fH = 6 + Math.sin(time * 24) * 4;
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(gx + 12, gy + 42, 12, fH);
    } else {
      // Lock shield
      ctx.strokeStyle = '#ff4d6d';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx + 2, gy - 4, 32, 52);
    }
  }

  function renderEntities(time) {
    // Stars
    const starFrame = Math.floor(time * 5) % 2;
    for (const s of stars) {
      if (s.collected) continue;
      const sy = s.y + Math.sin(s.bobPhase) * 3;
      ctx.drawImage(Sprites.star[starFrame], Math.round(s.x), Math.round(sy), s.w, s.h);
    }

    // Powerups
    for (const p of powerups) {
      const spr = Sprites.powerups[p.kind];
      if (spr) ctx.drawImage(spr, Math.round(p.x), Math.round(p.y), p.w, p.h);
    }

    // Schnauzer Dog Companion
    let dogSpr = Sprites.dog.idle;
    if (dog.barkAnim > 0) dogSpr = Sprites.dog.bark;
    else if (Math.abs(dog.vx) > 20) dogSpr = Math.floor(dog.animTimer) % 2 === 0 ? Sprites.dog.run1 : Sprites.dog.run2;
    drawSprite(dogSpr, dog.x - 2, dog.y - 2, 28, 24, dog.facing);

    // Player (TortuNauta)
    const blinkHide = player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
    if (!blinkHide) {
      let pSpr = Sprites.turtle.idle;
      if (player.ducking) pSpr = Sprites.turtle.duck;
      else if (!player.onGround) pSpr = Sprites.turtle.jump;
      else if (Math.abs(player.vx) > 20) pSpr = Math.floor(player.animTimer) % 2 === 0 ? Sprites.turtle.run1 : Sprites.turtle.run2;

      drawSprite(pSpr, player.x - 4, player.y - 2, 32, 32, player.facing);

      if (hasShield) {
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x + player.w / 2, player.y + player.h / 2, 21, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Enemies
    for (const e of enemies) {
      const frames = Sprites.enemies[e.type];
      const spr = frames[Math.floor(e.animTimer) % frames.length];
      const facing = e.vx > 0 ? -1 : 1;
      if (e.hitFlash > 0) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        drawSprite(spr, e.x, e.y, e.w, e.h, facing);
        ctx.restore();
      } else {
        drawSprite(spr, e.x, e.y, e.w, e.h, facing);
      }

      if (e.type === 'boss') {
        // Boss health bar above head
        const bw = 54;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(e.x - 4, e.y - 12, bw, 6);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(e.x - 3, e.y - 11, Math.max(0, (bw - 2) * (e.hp / e.maxHp)), 4);
      }
    }

    // Hazards (Meteors, Comets, Boss Orbs)
    for (const h of hazards) {
      if (h.warnTimer && h.warnTimer > 0) continue;
      if (h.kind === 'meteor') {
        ctx.save();
        ctx.translate(h.x + h.w / 2, h.y + h.h / 2);
        ctx.rotate(h.rot);
        ctx.drawImage(Sprites.meteor, -h.w / 2, -h.h / 2, h.w, h.h);
        ctx.restore();
      } else if (h.kind === 'comet') {
        // Icy glowing comet tail
        ctx.fillStyle = 'rgba(56, 232, 255, 0.45)';
        ctx.fillRect(Math.round(h.x + h.w - 2), Math.round(h.y + 4), 26, 12);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(Math.round(h.x + h.w - 2), Math.round(h.y + 7), 14, 6);
        ctx.drawImage(Sprites.comet, Math.round(h.x), Math.round(h.y), h.w, h.h);
      } else {
        ctx.fillStyle = '#e879f9';
        ctx.beginPath();
        ctx.arc(h.x + 7, h.y + 7, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(h.x + 5, h.y + 5, 4, 4);
      }
    }

    // Projectiles (Space Blaster Lasers & Schnauzer Sonic Barks)
    for (const pr of projectiles) {
      if (pr.kind === 'laser') {
        ctx.save();
        ctx.translate(pr.x + 5, pr.y + 3);
        ctx.rotate(pr.angle);
        ctx.fillStyle = pr.color;
        ctx.fillRect(-7, -2, 14, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-4, -1, 8, 2);
        ctx.restore();
      } else {
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pr.x + 8, pr.y + 8, 8, pr.angle - 0.8, pr.angle + 0.8);
        ctx.stroke();
      }
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;

    // Popups
    ctx.font = 'bold 10px "Press Start 2P", monospace';
    for (const pop of popups) {
      ctx.globalAlpha = Math.min(1, pop.life * 1.5);
      ctx.fillStyle = '#000';
      ctx.fillText(pop.text, Math.round(pop.x) + 1, Math.round(pop.y) + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, Math.round(pop.x), Math.round(pop.y));
    }
    ctx.globalAlpha = 1;
  }

  function renderScreenOverlays() {
    // Incoming Comet edge warnings
    for (const h of hazards) {
      if (h.kind === 'comet' && h.warnTimer > 0) {
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(CANVAS_W - 22, Math.round(h.y), 16, 16);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('!', CANVAS_W - 17, Math.round(h.y) + 12);
      }
    }

    // Boss HUD bar when Boss is alive & close
    const boss = enemies.find((e) => e.type === 'boss');
    if (boss && Math.abs(boss.x - player.x) < 580) {
      ctx.fillStyle = 'rgba(8, 12, 28, 0.85)';
      ctx.fillRect(CANVAS_W / 2 - 140, 12, 280, 22);
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 2;
      ctx.strokeRect(CANVAS_W / 2 - 140, 12, 280, 22);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(CANVAS_W / 2 - 134, 22, 268 * Math.max(0, boss.hp / boss.maxHp), 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px monospace';
      ctx.fillText('REY COMETA-X', CANVAS_W / 2 - 36, 20);
    }

    // Aiming laser reticle at mouse cursor while playing
    if (gameState === 'playing') {
      const mx = Math.round(mouse.x);
      const my = Math.round(mouse.y);
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(mx - 6, my - 6, 12, 12);
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(mx - 1, my - 1, 2, 2);
    }
  }

  function render(time) {
    renderBackground(time);

    ctx.save();
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * 8 : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * 8 : 0;
    ctx.translate(-Math.round(cameraX) + shakeX, shakeY);

    if (planet) {
      renderTiles(time);
      renderGoal(time);
      renderEntities(time);
    }

    ctx.restore();
    renderScreenOverlays();
  }

  // ==================== INPUT LISTENERS ====================

  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
      e.preventDefault();
    }

    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === 'ArrowUp') {
      if (!keys.up) jumpPressedJustNow = true;
      keys.up = true;
    }
    if (e.key === 'ArrowDown') keys.down = true;

    if (e.key === 'p' || e.key === 'P') {
      if (gameState === 'playing' || gameState === 'paused') togglePause();
    }
    if (e.key === 'm' || e.key === 'M') {
      handleToggleSound();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
    if (e.key === 'ArrowUp') keys.up = false;
    if (e.key === 'ArrowDown') keys.down = false;
  });

  function updateMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    mouse.y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
  }

  canvas.addEventListener('mousemove', updateMousePos);

  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // Left mouse click only
    updateMousePos(e);
    mouse.down = true;
    mouse.clicked = true;
    if (gameState === 'playing') {
      shootSpacePistol();
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function handleToggleSound() {
    const on = Audio.toggle();
    btnSound.textContent = on ? '🔊 MÚSICA: ON' : '🔇 MÚSICA: OFF';
    if (on && gameState === 'playing') {
      Audio.startMusic(currentPlanetIdx);
    }
  }

  btnStart.addEventListener('click', startNewGame);
  btnNextPlanet.addEventListener('click', () => {
    loadPlanet(currentPlanetIdx + 1);
    gameState = 'playing';
    setOverlay(null);
    Audio.startMusic(currentPlanetIdx);
  });
  btnResume.addEventListener('click', togglePause);
  btnRestartPause.addEventListener('click', startNewGame);
  btnRetry.addEventListener('click', startNewGame);
  btnPlayAgain.addEventListener('click', startNewGame);
  btnSound.addEventListener('click', handleToggleSound);
  btnPause.addEventListener('click', togglePause);

  // ==================== MAIN FIXED-TIMESTEP LOOP ====================

  initBgStars();
  loadPlanet(0);

  let lastTime = performance.now();
  let accumulator = 0;
  const FIXED_DT = 1 / 60;

  function gameLoop(now) {
    const frameTime = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    accumulator += frameTime;
    while (accumulator >= FIXED_DT) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
    }

    render(now / 1000);
    requestAnimationFrame(gameLoop);
  }

  requestAnimationFrame(gameLoop);
})(window);

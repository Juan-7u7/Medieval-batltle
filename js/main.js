// Entry point: UI, Responsive Canvas, Desktop & Mobile Dual-Joystick Controls
(function () {
  const CFG = window.GAME_CONFIG;

  const canvas = document.getElementById('game-canvas');
  const minimapCanvas = document.getElementById('minimap-canvas');

  // Screens & HUD elements
  const hud = document.getElementById('hud');
  const vignetteOverlay = document.getElementById('vignette-overlay');
  const screenStart = document.getElementById('screen-start');
  const screenEnd = document.getElementById('screen-end');
  const hudAlive = document.getElementById('hud-alive');
  const hudKills = document.getElementById('hud-kills');
  const hudStormTimer = document.getElementById('hud-storm-timer');
  const hudStormBox = document.getElementById('hud-storm-box');
  const stormBanner = document.getElementById('storm-banner');
  const countdownOverlay = document.getElementById('countdown-overlay');
  const countdownLabel = document.getElementById('countdown-label');
  const countdownNumber = document.getElementById('countdown-number');
  const killFeed = document.getElementById('kill-feed');

  const barHp = document.getElementById('bar-hp');
  const textHp = document.getElementById('text-hp');
  const barShield = document.getElementById('bar-shield');
  const textShield = document.getElementById('text-shield');
  const iconWeapon = document.getElementById('icon-weapon');
  const labelWeapon = document.getElementById('label-weapon');
  const slotWeapon = document.getElementById('slot-weapon');
  const countPotion = document.getElementById('count-potion');
  const touchPotionCount = document.getElementById('touch-potion-count');
  const labelDash = document.getElementById('label-dash');
  const pickupPrompt = document.getElementById('pickup-prompt');
  const pickupText = document.getElementById('pickup-text');

  const touchControls = document.getElementById('touch-controls');
  const btnSound = document.getElementById('btn-sound');
  const btnTouchToggle = document.getElementById('btn-touch-toggle');

  let selectedHero = 'ranger';
  let touchMode = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  let lastWeaponId = null;

  const HERO_PROFILES = {
    ranger: {
      desc: 'Cazador ágil del bosque con ataques precisos a larga distancia.',
      glow: 'rgba(72, 224, 120, 0.45)',
      dmg: 62, rng: 86, spd: 72
    },
    knight: {
      desc: 'Guerrero de acero letal en combate cuerpo a cuerpo y emboscadas.',
      glow: 'rgba(235, 76, 92, 0.45)',
      dmg: 84, rng: 38, spd: 78
    },
    mage: {
      desc: 'Hechicero arcano de rápida cadencia mágica para presionar rivales.',
      glow: 'rgba(138, 102, 255, 0.5)',
      dmg: 58, rng: 78, spd: 92
    },
    rogue: {
      desc: 'Asesino sigiloso de los arbustos con ataques veloces con espada.',
      glow: 'rgba(205, 84, 224, 0.45)',
      dmg: 80, rng: 42, spd: 82
    }
  };

  function loadRecords() {
    try {
      const raw = localStorage.getItem('realm_royale_records');
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { wins: 0, totalKills: 0, bestRank: null };
  }

  function saveRecords(rec) {
    try {
      localStorage.setItem('realm_royale_records', JSON.stringify(rec));
    } catch (_) {}
  }

  function renderRecordsUI() {
    const rec = loadRecords();
    const elWins = document.getElementById('rec-wins');
    const elKills = document.getElementById('rec-kills');
    const elBest = document.getElementById('rec-best');
    if (elWins) elWins.textContent = rec.wins;
    if (elKills) elKills.textContent = rec.totalKills;
    if (elBest) elBest.textContent = rec.bestRank ? '#' + rec.bestRank : '—';
  }

  // Initialize pixel sprites
  window.PixelSprites.init();

  // Render hero previews on start screen
  document.querySelectorAll('canvas[data-preview]').forEach((cv) => {
    const heroKey = cv.getAttribute('data-preview');
    const cctx = cv.getContext('2d');
    cctx.imageSmoothingEnabled = false;
    const spr = window.PixelSprites.get('hero_' + heroKey + '_0');
    if (spr) cctx.drawImage(spr, 0, 0, cv.width, cv.height);
  });

  const heroStageCanvas = document.getElementById('hero-stage-canvas');
  const heroStageCtx = heroStageCanvas ? heroStageCanvas.getContext('2d') : null;
  const heroWeaponPreview = document.getElementById('hero-weapon-preview');
  const pedestalGlow = document.getElementById('pedestal-glow');

  function updateHeroShowcase(heroKey) {
    const hero = CFG.HEROES[heroKey];
    const prof = HERO_PROFILES[heroKey] || HERO_PROFILES.ranger;
    const weapon = CFG.WEAPONS[hero.startWeapon];

    document.getElementById('hero-bio-name').textContent = hero.name.toUpperCase();
    document.getElementById('hero-bio-desc').textContent = prof.desc;
    document.getElementById('hero-weapon-name').textContent = weapon.name;
    document.getElementById('stat-dmg').style.width = prof.dmg + '%';
    document.getElementById('stat-rng').style.width = prof.rng + '%';
    document.getElementById('stat-spd').style.width = prof.spd + '%';

    if (pedestalGlow) {
      pedestalGlow.style.background = `radial-gradient(circle, ${prof.glow}, transparent 70%)`;
    }

    if (heroWeaponPreview) {
      const wctx = heroWeaponPreview.getContext('2d');
      wctx.clearRect(0, 0, heroWeaponPreview.width, heroWeaponPreview.height);
      wctx.imageSmoothingEnabled = false;
      const wSpr = window.PixelSprites.get(weapon.sprite);
      if (wSpr) wctx.drawImage(wSpr, 0, 0, heroWeaponPreview.width, heroWeaponPreview.height);
    }
  }

  function renderPedestalHero(nowMs) {
    if (!heroStageCtx) return;
    const t = nowMs / 1000;
    const frame = Math.floor(t * 3.5) % 2;
    const bob = Math.sin(t * 4) * 3;
    const hero = CFG.HEROES[selectedHero];
    const w = CFG.WEAPONS[hero.startWeapon];
    const hSpr = window.PixelSprites.get('hero_' + selectedHero + '_' + frame);
    const wSpr = window.PixelSprites.get(w.sprite);

    heroStageCtx.clearRect(0, 0, 96, 96);
    heroStageCtx.imageSmoothingEnabled = false;
    if (hSpr) heroStageCtx.drawImage(hSpr, 16, Math.round(14 + bob), 64, 64);
    if (wSpr) heroStageCtx.drawImage(wSpr, 58, Math.round(30 + bob * 0.8), 30, 30);
  }

  updateHeroShowcase(selectedHero);
  renderRecordsUI();

  // Hero selector
  document.querySelectorAll('.hero-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hero-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      selectedHero = btn.getAttribute('data-hero');
      updateHeroShowcase(selectedHero);
      window.RetroAudio.pickup();
    });
  });

  function formatTime(secs) {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function addKillFeedItem(ev) {
    const el = document.createElement('div');
    el.className = 'kill-item' + (ev.involvesPlayer ? ' player-kill' : '');
    el.textContent = `${ev.killer} ⚔ ${ev.victim}`;
    killFeed.prepend(el);
    while (killFeed.children.length > 4) {
      killFeed.removeChild(killFeed.lastChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 5200);
  }

  function updateHud(state) {
    hudAlive.textContent = state.alive;
    hudKills.textContent = state.kills;
    hudStormTimer.textContent = formatTime(state.stormTimer);

    const shrinking = state.stormState === 'shrinking';
    hudStormBox.classList.toggle('shrinking', shrinking);
    stormBanner.classList.toggle('hidden', !shrinking);

    // Hunger Games 5s countdown overlay
    if (state.graceTimer > 0) {
      countdownOverlay.classList.remove('hidden', 'fight-go');
      countdownLabel.textContent = 'TREGUA — COMBATE EN';
      countdownNumber.textContent = Math.ceil(state.graceTimer);
    } else if (state.battleStartedBanner > 0) {
      countdownOverlay.classList.remove('hidden');
      countdownOverlay.classList.add('fight-go');
      countdownLabel.textContent = '⚔️ ¡QUE COMIENCEN LOS JUEGOS! ⚔️';
      countdownNumber.textContent = '¡A LUCHAR!';
    } else {
      countdownOverlay.classList.add('hidden');
    }

    const hpPct = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100));
    barHp.style.width = hpPct + '%';
    textHp.textContent = `❤️ ${state.hp} / ${state.maxHp}`;

    // Screen-edge vignette feedback (storm or low HP)
    vignetteOverlay.classList.toggle('in-storm', !!state.inStorm);
    vignetteOverlay.classList.toggle('low-hp', !state.inStorm && state.hp > 0 && hpPct <= 30);

    const shPct = Math.max(0, Math.min(100, (state.shield / state.maxShield) * 100));
    barShield.style.width = shPct + '%';
    textShield.textContent = `🛡️ ${state.shield}`;

    countPotion.textContent = state.potions;
    touchPotionCount.textContent = state.potions;
    labelDash.textContent = state.dashReady ? 'Listo' : state.dashCd + 's';

    if (state.weapon && state.weapon.id !== lastWeaponId) {
      lastWeaponId = state.weapon.id;
      const wCtx = iconWeapon.getContext('2d');
      wCtx.clearRect(0, 0, iconWeapon.width, iconWeapon.height);
      wCtx.imageSmoothingEnabled = false;
      const wSpr = window.PixelSprites.get(state.weapon.sprite);
      if (wSpr) wCtx.drawImage(wSpr, 0, 0, iconWeapon.width, iconWeapon.height);
      labelWeapon.textContent = state.weapon.short;
      const rarColor = CFG.RARITIES[state.weapon.rarity].color;
      slotWeapon.style.borderColor = rarColor;
      labelWeapon.style.color = rarColor;
    }

    if (state.nearbyWeapon) {
      const rar = CFG.RARITIES[state.nearbyWeapon.rarity];
      pickupText.textContent = (touchMode ? 'Toca: ' : '[E] ') + state.nearbyWeapon.name;
      pickupPrompt.style.borderColor = rar.color;
      pickupPrompt.style.color = rar.color;
      pickupPrompt.classList.remove('hidden');
    } else {
      pickupPrompt.classList.add('hidden');
    }
  }

  function showGameOver(stats) {
    hud.classList.add('hidden');
    screenEnd.classList.remove('hidden');
    screenEnd.classList.toggle('victory-theme', !!stats.victory);

    // Update persistent records
    const rec = loadRecords();
    let isNewRecord = false;
    rec.totalKills += stats.kills;
    if (stats.victory) {
      rec.wins += 1;
      isNewRecord = true;
    }
    if (rec.bestRank === null || stats.rank < rec.bestRank) {
      rec.bestRank = stats.rank;
      isNewRecord = true;
    }
    saveRecords(rec);
    renderRecordsUI();

    const endIcon = document.getElementById('end-icon');
    const endTitle = document.getElementById('end-title');
    const endSub = document.getElementById('end-subtitle');
    const endRankPill = document.getElementById('end-rank-pill');
    const endMedal = document.getElementById('end-medal-title');
    const endRecordBadge = document.getElementById('end-record-badge');

    endRankPill.textContent = `PUESTO #${stats.rank} DE ${stats.total}`;
    endRecordBadge.classList.toggle('hidden', !isNewRecord);

    if (stats.victory) {
      endIcon.textContent = '👑';
      endTitle.textContent = '¡VICTORIA REAL!';
      endTitle.classList.add('victory');
      endSub.textContent = '¡Eres el último superviviente del Bosque Arcano!';
      endMedal.textContent = '👑 CAMPEÓN SUPREMO';
    } else {
      endIcon.textContent = stats.rank <= 3 ? '🥈' : '💀';
      endTitle.textContent = stats.rank <= 3 ? '¡CASI LO LOGRAS!' : 'HAS CAÍDO';
      endTitle.classList.remove('victory');
      endSub.textContent = 'Eliminado por ' + (stats.killedBy || 'un enemigo');
      if (stats.rank <= 3) endMedal.textContent = '🥇 FINALISTA DE LA ARENA';
      else if (stats.kills >= 4) endMedal.textContent = '⚔️ CAZADOR LETAL';
      else if (stats.rank <= 10) endMedal.textContent = '🛡️ SUPERVIVIENTE';
      else endMedal.textContent = '🌱 EXPLORADOR';
    }

    // Draw hero & final weapon on end screen
    const endHeroCanvas = document.getElementById('end-hero-canvas');
    if (endHeroCanvas) {
      const hctx = endHeroCanvas.getContext('2d');
      hctx.clearRect(0, 0, endHeroCanvas.width, endHeroCanvas.height);
      hctx.imageSmoothingEnabled = false;
      const hSpr = window.PixelSprites.get('hero_' + (stats.heroKey || selectedHero) + '_0');
      if (hSpr) hctx.drawImage(hSpr, 10, 10, 64, 64);
    }

    const finalWeapon = CFG.WEAPONS[stats.finalWeaponId] || CFG.WEAPONS.wood_bow;
    const endWeaponCanvas = document.getElementById('end-weapon-canvas');
    const endWeaponName = document.getElementById('end-weapon-name');
    if (endWeaponCanvas && finalWeapon) {
      const wctx = endWeaponCanvas.getContext('2d');
      wctx.clearRect(0, 0, endWeaponCanvas.width, endWeaponCanvas.height);
      wctx.imageSmoothingEnabled = false;
      const wSpr = window.PixelSprites.get(finalWeapon.sprite);
      if (wSpr) wctx.drawImage(wSpr, 0, 0, endWeaponCanvas.width, endWeaponCanvas.height);
    }
    if (endWeaponName && finalWeapon) {
      endWeaponName.textContent = finalWeapon.name;
      endWeaponName.style.color = CFG.RARITIES[finalWeapon.rarity].color;
    }

    document.getElementById('end-rank').textContent = `#${stats.rank} / ${stats.total}`;
    document.getElementById('end-kills').textContent = stats.kills;
    document.getElementById('end-damage').textContent = stats.damage;
    document.getElementById('end-time').textContent = formatTime(stats.time);
  }

  const game = new window.BattleRoyaleGame(canvas, minimapCanvas, {
    onHudUpdate: updateHud,
    onKillFeed: addKillFeedItem,
    onGameOver: showGameOver
  });

  // Responsive canvas sizing (virtual resolution scaled cleanly for crisp pixel art)
  function resizeCanvas() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Slight zoom on small mobile screens so characters remain big and readable
    const scale = w < 640 ? 1.15 : 1.0;
    canvas.width = Math.round(w / scale);
    canvas.height = Math.round(h / scale);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function syncTouchUI() {
    touchControls.classList.toggle('hidden', !touchMode);
  }
  syncTouchUI();

  btnTouchToggle.addEventListener('click', () => {
    touchMode = !touchMode;
    syncTouchUI();
  });

  btnSound.addEventListener('click', () => {
    const next = !window.RetroAudio.isEnabled();
    window.RetroAudio.setEnabled(next);
    btnSound.textContent = next ? '🔊' : '🔇';
  });

  function startMatch() {
    window.RetroAudio.init();
    killFeed.innerHTML = '';
    lastWeaponId = null;
    screenStart.classList.add('hidden');
    screenEnd.classList.add('hidden');
    hud.classList.remove('hidden');
    game.start(selectedHero);
  }

  document.getElementById('btn-play').addEventListener('click', startMatch);
  document.getElementById('btn-restart').addEventListener('click', startMatch);
  document.getElementById('btn-menu').addEventListener('click', () => {
    screenEnd.classList.add('hidden');
    screenStart.classList.remove('hidden');
  });

  // Action buttons (work on both click & touch)
  document.getElementById('slot-potion').addEventListener('click', () => game.triggerPotion());
  document.getElementById('slot-dash').addEventListener('click', () => game.triggerDash());
  pickupPrompt.addEventListener('click', () => game.triggerPickup());
  const touchBtnDash = document.getElementById('touch-btn-dash');
  const touchBtnPotion = document.getElementById('touch-btn-potion');
  touchBtnDash.addEventListener('touchstart', (e) => {
    e.preventDefault();
    game.triggerDash();
  }, { passive: false });
  touchBtnDash.addEventListener('click', () => game.triggerDash());

  touchBtnPotion.addEventListener('touchstart', (e) => {
    e.preventDefault();
    game.triggerPotion();
  }, { passive: false });
  touchBtnPotion.addEventListener('click', () => game.triggerPotion());

  /* ================= DESKTOP INPUT ================= */
  const keys = {};
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === 'q') game.triggerPotion();
    if (k === 'e') game.triggerPickup();
    if (k === ' ' || k === 'shift') {
      if (game.running) e.preventDefault();
      game.triggerDash();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  function updateMouseCoords(e) {
    const rect = canvas.getBoundingClientRect();
    game.input.mouseScreenX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    game.input.mouseScreenY = ((e.clientY - rect.top) / rect.height) * canvas.height;
    game.input.mouseActive = true;
  }

  canvas.addEventListener('mousemove', updateMouseCoords);
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      updateMouseCoords(e);
      game.input.firing = true;
    }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) game.input.firing = false;
  });

  /* ================= MOBILE DUAL VIRTUAL JOYSTICKS ================= */
  function bindJoystick(zoneId, knobId, onVector, onRelease) {
    const zone = document.getElementById(zoneId);
    const knob = document.getElementById(knobId);
    const maxR = 40;
    let activeTouchId = null;
    let centerX = 0;
    let centerY = 0;

    function handleMove(clientX, clientY) {
      let dx = clientX - centerX;
      let dy = clientY - centerY;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      onVector(dx / maxR, dy / maxR, Math.min(1, d / maxR));
    }

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (activeTouchId !== null) return;
      const t = e.changedTouches[0];
      activeTouchId = t.identifier;
      const rect = zone.getBoundingClientRect();
      centerX = rect.left + rect.width / 2;
      centerY = rect.top + rect.height / 2;
      handleMove(t.clientX, t.clientY);
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          handleMove(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    function endHandler(e) {
      for (const t of e.changedTouches) {
        if (t.identifier === activeTouchId) {
          activeTouchId = null;
          knob.style.transform = 'translate(0px, 0px)';
          onRelease();
          break;
        }
      }
    }
    zone.addEventListener('touchend', endHandler);
    zone.addEventListener('touchcancel', endHandler);
  }

  let joyMoveX = 0;
  let joyMoveY = 0;

  bindJoystick(
    'joy-move-zone',
    'joy-move-knob',
    (nx, ny) => {
      joyMoveX = nx;
      joyMoveY = ny;
    },
    () => {
      joyMoveX = 0;
      joyMoveY = 0;
    }
  );

  bindJoystick(
    'joy-aim-zone',
    'joy-aim-knob',
    (nx, ny, mag) => {
      if (mag > 0.12) {
        game.input.mouseActive = false;
        game.input.aimAngle = Math.atan2(ny, nx);
      }
      game.input.firing = mag > 0.3;
    },
    () => {
      game.input.firing = false;
    }
  );

  /* ================= MAIN LOOP ================= */
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    // Combine keyboard & touch joystick movement
    let kx = 0;
    let ky = 0;
    if (keys['w'] || keys['arrowup']) ky -= 1;
    if (keys['s'] || keys['arrowdown']) ky += 1;
    if (keys['a'] || keys['arrowleft']) kx -= 1;
    if (keys['d'] || keys['arrowright']) kx += 1;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      game.input.moveX = kx / len;
      game.input.moveY = ky / len;
    } else {
      game.input.moveX = joyMoveX;
      game.input.moveY = joyMoveY;
    }

    if (game.running) {
      game.update(dt);
      game.render();
    } else if (!screenStart.classList.contains('hidden')) {
      renderPedestalHero(now);
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

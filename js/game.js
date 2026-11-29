// Core 2D Pixel Art Medieval Battle Royale Engine
window.BattleRoyaleGame = (function () {
  const CFG = window.GAME_CONFIG;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }
  function randInt(min, max) {
    return Math.floor(rand(min, max + 1));
  }
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  function dist(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  class Game {
    constructor(canvas, minimapCanvas, callbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.miniCanvas = minimapCanvas;
      this.miniCtx = minimapCanvas.getContext('2d');
      this.callbacks = callbacks || {};

      this.running = false;
      this.ended = false;
      this.elapsed = 0;
      this.playerHero = 'ranger';

      this.worldSize = CFG.WORLD_SIZE;
      this.camera = { x: 1200, y: 1200, shake: 0 };

      // Input state (updated by main.js)
      this.input = {
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        firing: false,
        mouseActive: false,
        mouseScreenX: 0,
        mouseScreenY: 0
      };

      this.entities = [];
      this.player = null;
      this.obstacles = [];
      this.bushes = [];
      this.ruins = [];
      this.chests = [];
      this.loot = [];
      this.projectiles = [];
      this.slashes = [];
      this.particles = [];
      this.rings = [];
      this.afterimages = [];
      this.fireflies = [];
      this.spirits = [];
      this.floatingTexts = [];
      this.combatPings = [];
      this.groundDetails = [];

      this.storm = null;
      this.nearbyLoot = null;
      this.playerDamageDealt = 0;
      this.nextId = 1;
      this.graceTimer = 0;
      this.battleStartedBanner = 0;
      this._lastCountdownSec = 0;
    }

    start(heroKey) {
      this.playerHero = heroKey || 'ranger';
      this.running = true;
      this.ended = false;
      this.elapsed = 0;
      this.playerDamageDealt = 0;
      this.nextId = 1;
      this.graceTimer = 5.0;
      this.battleStartedBanner = 0;
      this._lastCountdownSec = 6;

      this.entities = [];
      this.obstacles = [];
      this.bushes = [];
      this.ruins = [];
      this.chests = [];
      this.loot = [];
      this.projectiles = [];
      this.slashes = [];
      this.particles = [];
      this.rings = [];
      this.afterimages = [];
      this.fireflies = [];
      this.spirits = [];
      this.floatingTexts = [];
      this.combatPings = [];
      this.groundDetails = [];

      this._generateWorld();
      this._initStorm();
      this._spawnCombatants();

      this.camera.x = this.player.x;
      this.camera.y = this.player.y;
      this.camera.shake = 0;

      if (this.callbacks.onHudUpdate) this.callbacks.onHudUpdate(this.getHudState());
    }

    _generateWorld() {
      const S = this.worldSize;
      const center = S / 2;

      // Ground decorations (flowers, pebbles, grass tufts)
      for (let i = 0; i < 420; i++) {
        this.groundDetails.push({
          x: rand(60, S - 60),
          y: rand(60, S - 60),
          kind: Math.random() < 0.35 ? 'flower' : (Math.random() < 0.5 ? 'tuft' : 'pebble'),
          color: pick(['#f5e050', '#ff6e8a', '#8ce0ff', '#fff7d6'])
        });
      }

      // Ambient glowing forest fireflies / arcane motes
      for (let i = 0; i < 75; i++) {
        this.fireflies.push({
          x: rand(80, S - 80),
          y: rand(80, S - 80),
          phase: rand(0, Math.PI * 2),
          speed: rand(10, 24),
          angle: rand(0, Math.PI * 2),
          color: Math.random() < 0.65 ? '#ffe97d' : '#7df2ff'
        });
      }

      // 4 Medieval Ruin Plazas (center + 3 outer)
      this.ruins = [
        { x: center, y: center, r: 170 },
        { x: center - 580, y: center - 480, r: 130 },
        { x: center + 600, y: center - 420, r: 130 },
        { x: center + 40, y: center + 600, r: 135 }
      ];

      // Place pillars around ruins & golden chests inside
      for (const ruin of this.ruins) {
        const count = ruin.r > 150 ? 6 : 4;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2 + 0.4;
          const px = ruin.x + Math.cos(ang) * (ruin.r - 22);
          const py = ruin.y + Math.sin(ang) * (ruin.r - 22);
          this.obstacles.push({ x: px, y: py, r: 16, kind: 'pillar', sprite: 'pillar' });
        }
        // Cornucopia (center ruin) has extra golden & wooden chests; outer ruins have 1 golden chest
        if (ruin.r > 150) {
          for (let k = 0; k < 5; k++) {
            const cAng = (k / 5) * Math.PI * 2;
            const cDist = k === 0 ? 0 : 54;
            this.chests.push({
              id: this.nextId++,
              x: ruin.x + Math.cos(cAng) * cDist,
              y: ruin.y + Math.sin(cAng) * cDist,
              r: 16,
              hp: k < 3 ? 55 : 35,
              maxHp: k < 3 ? 55 : 35,
              golden: k < 3
            });
          }
          this._spawnLoot(ruin.x - 38, ruin.y + 38, 'potion_hp');
          this._spawnLoot(ruin.x + 38, ruin.y - 38, 'potion_shield');
        } else {
          this.chests.push({
            id: this.nextId++,
            x: ruin.x + rand(-24, 24),
            y: ruin.y + rand(-24, 24),
            r: 16,
            hp: 55,
            maxHp: 55,
            golden: true
          });
        }
      }

      // Trees & rocks across forest
      const tryPlaceObstacle = (kind, r, minClearance) => {
        for (let tries = 0; tries < 25; tries++) {
          const x = rand(90, S - 90);
          const y = rand(90, S - 90);
          let ok = true;
          for (const ruin of this.ruins) {
            if (dist(x, y, ruin.x, ruin.y) < ruin.r + 35) { ok = false; break; }
          }
          if (!ok) continue;
          for (const ob of this.obstacles) {
            if (dist(x, y, ob.x, ob.y) < ob.r + r + minClearance) { ok = false; break; }
          }
          if (ok) {
            const sprite = kind === 'tree' ? (Math.random() < 0.5 ? 'tree_0' : 'tree_1') : 'rock';
            this.obstacles.push({ x, y, r, kind, sprite });
            return true;
          }
        }
        return false;
      };

      for (let i = 0; i < 115; i++) tryPlaceObstacle('tree', 18, 44);
      for (let i = 0; i < 42; i++) tryPlaceObstacle('rock', 17, 36);

      // Bushes (non-solid stealth cover)
      for (let i = 0; i < 65; i++) {
        const x = rand(100, S - 100);
        const y = rand(100, S - 100);
        if (!this._collidesObstacle(x, y, 22)) {
          this.bushes.push({ x, y, r: 22 });
        }
      }

      // Wooden chests scattered across the map
      for (let i = 0; i < 28; i++) {
        const p = this._findClearPoint(140, S - 140, 26);
        this.chests.push({
          id: this.nextId++,
          x: p.x,
          y: p.y,
          r: 15,
          hp: 35,
          maxHp: 35,
          golden: Math.random() < 0.18
        });
      }

      // Floor loot (potions & weapons)
      for (let i = 0; i < 26; i++) {
        const p = this._findClearPoint(140, S - 140, 20);
        const roll = Math.random();
        if (roll < 0.45) {
          this._spawnLoot(p.x, p.y, 'potion_hp');
        } else if (roll < 0.72) {
          this._spawnLoot(p.x, p.y, 'potion_shield');
        } else {
          this._spawnLoot(p.x, p.y, 'weapon', this._rollWeaponId(false));
        }
      }
    }

    _initStorm() {
      const c = this.worldSize / 2;
      const startR = this.worldSize * 0.68;
      const phase0 = CFG.STORM_PHASES[0];
      const nextR = this.worldSize * 0.5 * phase0.targetRatio;
      const offsetAng = rand(0, Math.PI * 2);
      const offsetDist = rand(0, (startR - nextR) * 0.35);

      this.storm = {
        x: c,
        y: c,
        r: startR,
        startX: c,
        startY: c,
        startR: startR,
        nextX: clamp(c + Math.cos(offsetAng) * offsetDist, 320, this.worldSize - 320),
        nextY: clamp(c + Math.sin(offsetAng) * offsetDist, 320, this.worldSize - 320),
        nextR: nextR,
        phaseIndex: 0,
        state: 'waiting', // 'waiting' | 'shrinking'
        timer: phase0.wait,
        dps: phase0.dps
      };
    }

    _spawnCombatants() {
      const names = CFG.BOT_NAMES.slice().sort(() => Math.random() - 0.5);
      const heroKeys = Object.keys(CFG.HEROES);
      const center = this.worldSize / 2;
      const total = Math.min(20, CFG.TOTAL_PLAYERS);

      const findSpawnPoint = (isPlayer, playerPos) => {
        const minFromPlayer = 480;
        const minFromOthers = 200;

        for (let attempt = 0; attempt < 80; attempt++) {
          let sx, sy;
          if (isPlayer) {
            const ang = rand(0, Math.PI * 2);
            const r = rand(this.worldSize * 0.28, this.worldSize * 0.39);
            sx = clamp(center + Math.cos(ang) * r, 180, this.worldSize - 180);
            sy = clamp(center + Math.sin(ang) * r, 180, this.worldSize - 180);
          } else {
            sx = rand(150, this.worldSize - 150);
            sy = rand(150, this.worldSize - 150);
          }

          if (this._collidesObstacle(sx, sy, 28)) continue;

          if (!isPlayer && playerPos) {
            const reqPlayerDist = attempt < 55 ? minFromPlayer : 360;
            if (dist(sx, sy, playerPos.x, playerPos.y) < reqPlayerDist) continue;
          }

          let tooClose = false;
          const reqOtherDist = attempt < 50 ? minFromOthers : 110;
          for (const existing of this.entities) {
            if (dist(sx, sy, existing.x, existing.y) < reqOtherDist) {
              tooClose = true;
              break;
            }
          }
          if (tooClose) continue;

          return { x: sx, y: sy };
        }
        return this._findClearPoint(200, this.worldSize - 200, 26);
      };

      let playerPos = null;
      for (let i = 0; i < total; i++) {
        const isPlayer = i === 0;
        const pt = findSpawnPoint(isPlayer, playerPos);
        if (isPlayer) playerPos = pt;
        const sx = pt.x;
        const sy = pt.y;

        const heroKey = isPlayer ? this.playerHero : pick(heroKeys);
        const heroDef = CFG.HEROES[heroKey];

        const ent = {
          id: this.nextId++,
          name: isPlayer ? 'Tú' : names[i % names.length],
          isPlayer,
          heroKey,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          r: CFG.PLAYER_RADIUS,
          aimAngle: rand(0, Math.PI * 2),
          facing: 1,
          hp: CFG.MAX_HP,
          maxHp: CFG.MAX_HP,
          shield: isPlayer ? 15 : 0,
          maxShield: CFG.MAX_SHIELD,
          weaponId: heroDef.startWeapon,
          potions: 1,
          kills: 0,
          alive: true,
          attackCooldown: 0,
          dashTimer: 0,
          dashCooldown: 0,
          dashDirX: 0,
          dashDirY: 0,
          slowTimer: 0,
          hitFlash: 0,
          attackAnim: 0,
          swingDir: 1,
          squashTimer: 0,
          dustTimer: 0,
          walkTimer: 0,
          inBush: false,
          stormTick: 0,
          // AI state
          ai: {
            state: 'roam',
            targetX: sx,
            targetY: sy,
            rethinkTimer: rand(0.1, 0.6),
            strafeDir: Math.random() < 0.5 ? 1 : -1,
            strafeTimer: rand(0.8, 2.0),
            skill: rand(0.65, 1.0)
          }
        };

        this.entities.push(ent);
        if (isPlayer) this.player = ent;
      }
    }

    _findClearPoint(min, max, clearance) {
      for (let i = 0; i < 40; i++) {
        const x = rand(min, max);
        const y = rand(min, max);
        if (!this._collidesObstacle(x, y, clearance)) return { x, y };
      }
      return { x: this.worldSize / 2, y: this.worldSize / 2 };
    }

    _collidesObstacle(x, y, r) {
      for (const ob of this.obstacles) {
        if (dist(x, y, ob.x, ob.y) < ob.r + r) return true;
      }
      return false;
    }

    _rollWeaponId(golden) {
      const r = Math.random();
      if (golden) {
        if (r < 0.25) return pick(['runeblade', 'dragon_staff']);
        if (r < 0.72) return pick(['fire_staff', 'heavy_crossbow']);
        return pick(['elven_bow', 'ice_wand']);
      }
      if (r < 0.08) return pick(['runeblade', 'dragon_staff']);
      if (r < 0.32) return pick(['fire_staff', 'heavy_crossbow']);
      if (r < 0.72) return pick(['elven_bow', 'ice_wand']);
      return pick(['wood_bow', 'iron_sword', 'spark_wand']);
    }

    _spawnLoot(x, y, kind, weaponId) {
      this.loot.push({
        id: this.nextId++,
        x,
        y,
        kind, // 'weapon' | 'potion_hp' | 'potion_shield'
        weaponId: weaponId || null,
        bob: rand(0, Math.PI * 2)
      });
    }

    triggerDash() {
      if (!this.running || !this.player || !this.player.alive) return;
      const p = this.player;
      if (p.dashCooldown > 0 || p.dashTimer > 0) return;

      let dx = this.input.moveX;
      let dy = this.input.moveY;
      const len = Math.hypot(dx, dy);
      if (len < 0.1) {
        dx = Math.cos(p.aimAngle);
        dy = Math.sin(p.aimAngle);
      } else {
        dx /= len;
        dy /= len;
      }
      p.dashDirX = dx;
      p.dashDirY = dy;
      p.dashTimer = CFG.DASH_DURATION;
      p.dashCooldown = CFG.DASH_COOLDOWN;
      p.squashTimer = 0.16;
      window.RetroAudio.dash();
      this._spawnParticles(p.x, p.y, '#e8f4ff', 10, 95);
      this._spawnRing(p.x, p.y, 10, 32, '#cfe8ff', 0.22);
    }

    triggerPotion() {
      if (!this.running || !this.player || !this.player.alive) return;
      this._usePotion(this.player);
    }

    triggerPickup() {
      if (!this.running || !this.player || !this.player.alive || !this.nearbyLoot) return;
      this._pickupItem(this.player, this.nearbyLoot);
    }

    _usePotion(ent) {
      if (ent.potions <= 0) {
        if (ent.isPlayer) this._addFloatingText(ent.x, ent.y - 18, 'Sin pociones', '#ff8c9b');
        return false;
      }
      if (ent.hp >= ent.maxHp) {
        if (ent.isPlayer) this._addFloatingText(ent.x, ent.y - 18, 'Vida llena', '#ffe8a3');
        return false;
      }
      ent.potions--;
      const healed = Math.min(CFG.POTION_HEAL, ent.maxHp - ent.hp);
      ent.hp += healed;
      if (ent.isPlayer) window.RetroAudio.potion();
      this._spawnParticles(ent.x, ent.y, '#52ff88', 14, 75);
      this._spawnRing(ent.x, ent.y, 8, 36, '#5eff96', 0.35);
      this._addFloatingText(ent.x, ent.y - 18, '+' + Math.round(healed) + ' HP', '#5eff96');
      return true;
    }

    _pickupItem(ent, item) {
      const idx = this.loot.indexOf(item);
      if (idx === -1) return;

      if (item.kind === 'potion_hp') {
        if (ent.hp < ent.maxHp) {
          // Drink immediately if hurt
          const healed = Math.min(CFG.POTION_HEAL, ent.maxHp - ent.hp);
          ent.hp += healed;
          this.loot.splice(idx, 1);
          if (ent.isPlayer) {
            window.RetroAudio.potion();
            this._addFloatingText(ent.x, ent.y - 18, '+' + Math.round(healed) + ' HP', '#5eff96');
          }
          this._spawnParticles(ent.x, ent.y, '#52ff88', 14, 75);
          this._spawnRing(ent.x, ent.y, 8, 36, '#5eff96', 0.35);
        } else {
          // Full HP: store in inventory (up to 4) for later use with Q / button
          if (ent.potions >= 4) return;
          ent.potions++;
          this.loot.splice(idx, 1);
          if (ent.isPlayer) {
            window.RetroAudio.pickup();
            this._addFloatingText(ent.x, ent.y - 18, '+1 Poción (Q)', '#ff758a');
          }
        }
      } else if (item.kind === 'potion_shield') {
        if (ent.shield >= ent.maxShield) return;
        ent.shield = Math.min(ent.maxShield, ent.shield + CFG.SHIELD_AMOUNT);
        this.loot.splice(idx, 1);
        if (ent.isPlayer) {
          window.RetroAudio.potion();
          this._addFloatingText(ent.x, ent.y - 18, '+' + CFG.SHIELD_AMOUNT + ' Escudo', '#6cd4ff');
        }
        this._spawnParticles(ent.x, ent.y, '#6cd4ff', 12, 70);
        this._spawnRing(ent.x, ent.y, 8, 34, '#6cd4ff', 0.32);
      } else if (item.kind === 'weapon') {
        const oldWeapon = ent.weaponId;
        ent.weaponId = item.weaponId;
        // Drop previous weapon on the ground
        item.weaponId = oldWeapon;
        item.x = ent.x + rand(-14, 14);
        item.y = ent.y + rand(-14, 14);
        if (ent.isPlayer) {
          window.RetroAudio.pickup();
          const w = CFG.WEAPONS[ent.weaponId];
          this._addFloatingText(ent.x, ent.y - 20, w.name, CFG.RARITIES[w.rarity].color);
        }
      }
    }

    update(dt) {
      if (!this.running) return;
      this.elapsed += dt;

      if (this.graceTimer > 0) {
        this.graceTimer = Math.max(0, this.graceTimer - dt);
        const sec = Math.ceil(this.graceTimer);
        if (sec > 0 && sec < this._lastCountdownSec) {
          this._lastCountdownSec = sec;
          window.RetroAudio.countdownTick();
        }
        if (this.graceTimer <= 0) {
          this.battleStartedBanner = 1.8;
          window.RetroAudio.battleStart();
        }
      } else {
        if (this.battleStartedBanner > 0) {
          this.battleStartedBanner = Math.max(0, this.battleStartedBanner - dt);
        }
        this._updateStorm(dt);
      }

      this._updatePlayerInput(dt);

      for (const ent of this.entities) {
        if (!ent.alive) continue;
        if (!ent.isPlayer) this._updateBotAI(ent, dt);
        this._updateEntityPhysics(ent, dt);
      }

      this._updateProjectiles(dt);
      this._updateSlashes(dt);
      this._updateParticles(dt);
      this._updateEffects(dt);
      this._updateFloatingTexts(dt);
      this._updateCombatPings(dt);
      this._updateNearbyLoot();
      this._updateCamera(dt);
      this._checkWinCondition();

      if (this.callbacks.onHudUpdate) {
        this.callbacks.onHudUpdate(this.getHudState());
      }
    }

    _updateStorm(dt) {
      const s = this.storm;
      const phase = CFG.STORM_PHASES[s.phaseIndex];
      if (!phase) return;

      s.timer -= dt;
      if (s.state === 'waiting') {
        if (s.timer <= 0) {
          s.state = 'shrinking';
          s.timer = phase.shrink;
          s.startX = s.x;
          s.startY = s.y;
          s.startR = s.r;
        }
      } else {
        const t = clamp(1 - s.timer / phase.shrink, 0, 1);
        s.x = lerp(s.startX, s.nextX, t);
        s.y = lerp(s.startY, s.nextY, t);
        s.r = lerp(s.startR, s.nextR, t);

        if (s.timer <= 0) {
          s.x = s.nextX;
          s.y = s.nextY;
          s.r = s.nextR;
          s.phaseIndex++;
          const nextPhase = CFG.STORM_PHASES[s.phaseIndex];
          if (nextPhase) {
            s.state = 'waiting';
            s.timer = nextPhase.wait;
            s.dps = nextPhase.dps;
            const newR = this.worldSize * 0.5 * nextPhase.targetRatio;
            const ang = rand(0, Math.PI * 2);
            const maxOff = Math.max(0, (s.r - newR) * 0.55);
            const off = rand(0, maxOff);
            s.nextX = clamp(s.x + Math.cos(ang) * off, 200, this.worldSize - 200);
            s.nextY = clamp(s.y + Math.sin(ang) * off, 200, this.worldSize - 200);
            s.nextR = newR;
          } else {
            s.timer = 0;
          }
        }
      }
    }

    _updatePlayerInput(dt) {
      const p = this.player;
      if (!p || !p.alive) return;

      if (this.input.mouseActive) {
        const worldMouseX = this.camera.x - this.canvas.width / 2 + this.input.mouseScreenX;
        const worldMouseY = this.camera.y - this.canvas.height / 2 + this.input.mouseScreenY;
        p.aimAngle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
      } else {
        p.aimAngle = this.input.aimAngle;
      }

      if (p.dashTimer <= 0) {
        const speed = CFG.BASE_SPEED * (p.slowTimer > 0 ? 0.6 : 1);
        p.vx = this.input.moveX * speed;
        p.vy = this.input.moveY * speed;
      }

      if (this.input.firing && p.attackCooldown <= 0) {
        this._performAttack(p);
      }
    }

    _updateBotAI(bot, dt) {
      const ai = bot.ai;
      const weapon = CFG.WEAPONS[bot.weaponId];
      ai.rethinkTimer -= dt;
      ai.strafeTimer -= dt;
      if (ai.strafeTimer <= 0) {
        ai.strafeDir *= -1;
        ai.strafeTimer = rand(0.7, 1.8);
      }

      // Heal if low HP
      if (bot.hp < 48 && bot.potions > 0) {
        this._usePotion(bot);
      }

      // Check storm danger
      const distToSafe = dist(bot.x, bot.y, this.storm.nextX, this.storm.nextY);
      const distToCurr = dist(bot.x, bot.y, this.storm.x, this.storm.y);
      const outsideStorm = distToCurr > this.storm.r - 40;
      const needMoveIn = outsideStorm || (this.storm.state === 'shrinking' && distToSafe > this.storm.nextR - 30);

      // Find nearest visible enemy (disabled during 5s Hunger Games grace period)
      let nearestEnemy = null;
      let nearestEnemyDist = 380;
      if (this.graceTimer <= 0) {
        for (const other of this.entities) {
          if (!other.alive || other === bot) continue;
          const d = dist(bot.x, bot.y, other.x, other.y);
          const detectRange = other.inBush ? 115 : 370;
          if (d < detectRange && d < nearestEnemyDist) {
            nearestEnemyDist = d;
            nearestEnemy = other;
          }
        }
      }

      // Find nearest desirable loot or chest
      let nearestChest = null;
      let nearestChestDist = 230;
      if (!nearestEnemy && CFG.RARITIES[weapon.rarity].tier <= 2) {
        for (const ch of this.chests) {
          const d = dist(bot.x, bot.y, ch.x, ch.y);
          if (d < nearestChestDist) {
            nearestChestDist = d;
            nearestChest = ch;
          }
        }
      }

      let desiredLoot = null;
      let desiredLootDist = 170;
      for (const item of this.loot) {
        const d = dist(bot.x, bot.y, item.x, item.y);
        if (d > desiredLootDist) continue;
        const wants =
          (item.kind === 'potion_hp' && bot.potions < 3) ||
          (item.kind === 'potion_shield' && bot.shield < bot.maxShield) ||
          (item.kind === 'weapon' && CFG.RARITIES[CFG.WEAPONS[item.weaponId].rarity].tier > CFG.RARITIES[weapon.rarity].tier);
        if (wants) {
          desiredLootDist = d;
          desiredLoot = item;
        }
      }

      let moveX = 0;
      let moveY = 0;

      if (needMoveIn) {
        const ang = Math.atan2(this.storm.nextY - bot.y, this.storm.nextX - bot.x);
        moveX = Math.cos(ang);
        moveY = Math.sin(ang);
        bot.aimAngle = ang;
      } else if (desiredLoot && (!nearestEnemy || nearestEnemyDist > 160)) {
        const ang = Math.atan2(desiredLoot.y - bot.y, desiredLoot.x - bot.x);
        moveX = Math.cos(ang);
        moveY = Math.sin(ang);
        bot.aimAngle = ang;
        if (desiredLootDist < 28) {
          this._pickupItem(bot, desiredLoot);
        }
      } else if (nearestEnemy) {
        const ang = Math.atan2(nearestEnemy.y - bot.y, nearestEnemy.x - bot.x);
        const inaccuracy = (1 - ai.skill) * 0.24;
        bot.aimAngle = ang + rand(-inaccuracy, inaccuracy);

        const idealDist = weapon.type === 'melee' ? 38 : Math.min(240, weapon.range * 0.62);
        if (nearestEnemyDist > idealDist + 28) {
          moveX = Math.cos(ang);
          moveY = Math.sin(ang);
        } else if (nearestEnemyDist < idealDist - 32 && weapon.type !== 'melee') {
          moveX = -Math.cos(ang);
          moveY = -Math.sin(ang);
        } else {
          // Strafe
          moveX = Math.cos(ang + (Math.PI / 2) * ai.strafeDir);
          moveY = Math.sin(ang + (Math.PI / 2) * ai.strafeDir);
        }

        if (bot.attackCooldown <= 0 && nearestEnemyDist <= (weapon.type === 'melee' ? weapon.range + 14 : weapon.range * 0.95)) {
          this._performAttack(bot);
        }
      } else if (nearestChest) {
        const ang = Math.atan2(nearestChest.y - bot.y, nearestChest.x - bot.x);
        bot.aimAngle = ang;
        if (nearestChestDist > 42) {
          moveX = Math.cos(ang);
          moveY = Math.sin(ang);
        }
        if (bot.attackCooldown <= 0 && nearestChestDist < 120) {
          this._performAttack(bot);
        }
      } else {
        // Roam toward safe zone
        if (ai.rethinkTimer <= 0 || dist(bot.x, bot.y, ai.targetX, ai.targetY) < 40) {
          const r = rand(0, Math.max(80, this.storm.nextR * 0.75));
          const a = rand(0, Math.PI * 2);
          ai.targetX = clamp(this.storm.nextX + Math.cos(a) * r, 100, this.worldSize - 100);
          ai.targetY = clamp(this.storm.nextY + Math.sin(a) * r, 100, this.worldSize - 100);
          ai.rethinkTimer = rand(2.2, 4.5);
        }
        const ang = Math.atan2(ai.targetY - bot.y, ai.targetX - bot.x);
        moveX = Math.cos(ang) * 0.78;
        moveY = Math.sin(ang) * 0.78;
        bot.aimAngle = ang;
      }

      const speed = CFG.BASE_SPEED * 0.92 * (bot.slowTimer > 0 ? 0.6 : 1);
      bot.vx = moveX * speed;
      bot.vy = moveY * speed;
    }

    _updateEntityPhysics(ent, dt) {
      if (ent.attackCooldown > 0) ent.attackCooldown -= dt;
      if (ent.dashCooldown > 0) ent.dashCooldown -= dt;
      if (ent.slowTimer > 0) ent.slowTimer -= dt;
      if (ent.hitFlash > 0) ent.hitFlash -= dt;
      if (ent.attackAnim > 0) ent.attackAnim = Math.max(0, ent.attackAnim - dt);
      if (ent.squashTimer > 0) ent.squashTimer = Math.max(0, ent.squashTimer - dt);

      if (ent.dashTimer > 0) {
        ent.dashTimer -= dt;
        ent.vx = ent.dashDirX * CFG.DASH_SPEED;
        ent.vy = ent.dashDirY * CFG.DASH_SPEED;
        this.afterimages.push({
          x: ent.x,
          y: ent.y,
          heroKey: ent.heroKey,
          facing: ent.facing,
          life: 0.2,
          maxLife: 0.2
        });
        if (Math.random() < 0.65) {
          this._spawnParticles(ent.x, ent.y, '#cfe8ff', 1, 28);
        }
      }

      ent.x = clamp(ent.x + ent.vx * dt, 30, this.worldSize - 30);
      ent.y = clamp(ent.y + ent.vy * dt, 30, this.worldSize - 30);

      // Resolve circle vs obstacle collisions
      for (const ob of this.obstacles) {
        const dx = ent.x - ob.x;
        const dy = ent.y - ob.y;
        const d = Math.hypot(dx, dy);
        const minDist = ent.r + ob.r;
        if (d < minDist && d > 0.001) {
          const push = minDist - d;
          ent.x += (dx / d) * push;
          ent.y += (dy / d) * push;
        }
      }

      // Resolve vs chests
      for (const ch of this.chests) {
        const dx = ent.x - ch.x;
        const dy = ent.y - ch.y;
        const d = Math.hypot(dx, dy);
        const minDist = ent.r + ch.r;
        if (d < minDist && d > 0.001) {
          const push = minDist - d;
          ent.x += (dx / d) * push;
          ent.y += (dy / d) * push;
        }
      }

      // Facing & walk animation
      if (Math.cos(ent.aimAngle) < -0.15) ent.facing = -1;
      else if (Math.cos(ent.aimAngle) > 0.15) ent.facing = 1;

      const moving = Math.hypot(ent.vx, ent.vy) > 15;
      if (moving) {
        ent.walkTimer += dt * 8;
        ent.dustTimer -= dt;
        if (ent.dustTimer <= 0 && ent.dashTimer <= 0) {
          ent.dustTimer = 0.22;
          this.particles.push({
            x: ent.x + rand(-4, 4),
            y: ent.y + 11,
            vx: -ent.vx * 0.12 + rand(-10, 10),
            vy: -ent.vy * 0.12 + rand(-8, 4),
            color: '#c7c1a5',
            size: 3,
            life: 0.24,
            maxLife: 0.24
          });
        }
      }

      // Bush stealth check
      ent.inBush = false;
      for (const b of this.bushes) {
        if (dist(ent.x, ent.y, b.x, b.y) < b.r + 4) {
          ent.inBush = true;
          break;
        }
      }

      // Auto-pickup potions/shield for player when walking over them
      if (ent.isPlayer) {
        for (let i = this.loot.length - 1; i >= 0; i--) {
          const item = this.loot[i];
          if (item.kind !== 'weapon' && dist(ent.x, ent.y, item.x, item.y) < ent.r + 16) {
            this._pickupItem(ent, item);
          }
        }
      }

      // Storm damage
      if (dist(ent.x, ent.y, this.storm.x, this.storm.y) > this.storm.r) {
        ent.stormTick += dt;
        if (ent.stormTick >= 0.5) {
          ent.stormTick = 0;
          this._damageEntity(ent, this.storm.dps * 0.5, null, 'La Tormenta Arcana', true);
        }
      } else {
        ent.stormTick = 0;
      }
    }

    _performAttack(ent) {
      const w = CFG.WEAPONS[ent.weaponId];
      ent.attackCooldown = w.cooldown;
      ent.attackAnim = 0.18;
      if (w.type === 'melee') ent.swingDir *= -1;

      const nearPlayer = this.player && dist(ent.x, ent.y, this.player.x, this.player.y) < 460;

      if (w.type === 'melee') {
        if (nearPlayer) window.RetroAudio.sword();
        this.slashes.push({
          x: ent.x,
          y: ent.y,
          angle: ent.aimAngle,
          arc: w.arc,
          range: w.range,
          color: w.color,
          life: 0.16,
          maxLife: 0.16
        });

        // Hit enemies in arc (only after 5s grace period ends)
        if (this.graceTimer <= 0) {
          for (const target of this.entities) {
            if (!target.alive || target === ent) continue;
            const d = dist(ent.x, ent.y, target.x, target.y);
            if (d <= w.range + target.r) {
              const ang = Math.atan2(target.y - ent.y, target.x - ent.x);
              let diff = ang - ent.aimAngle;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              if (Math.abs(diff) <= w.arc * 0.58) {
                this._damageEntity(target, w.damage, ent, w.name, false);
                // Knockback
                target.x += Math.cos(ang) * 10;
                target.y += Math.sin(ang) * 10;
              }
            }
          }
        }

        // Hit chests in arc
        for (let i = this.chests.length - 1; i >= 0; i--) {
          const ch = this.chests[i];
          if (dist(ent.x, ent.y, ch.x, ch.y) <= w.range + ch.r) {
            this._damageChest(ch, w.damage, ent);
          }
        }

        // Runeblade fires an energy wave too!
        if (w.waveProj) {
          this.projectiles.push({
            x: ent.x + Math.cos(ent.aimAngle) * 18,
            y: ent.y + Math.sin(ent.aimAngle) * 18,
            vx: Math.cos(ent.aimAngle) * 380,
            vy: Math.sin(ent.aimAngle) * 380,
            owner: ent,
            damage: 24,
            traveled: 0,
            maxRange: 250,
            r: 9,
            projType: 'wave',
            color: '#5ef2ff',
            weaponName: w.name
          });
        }
      } else {
        // Projectile weapon
        if (nearPlayer) {
          if (w.projType === 'fireball') window.RetroAudio.fireball();
          else if (w.projType === 'ice' || w.projType === 'arcane') window.RetroAudio.magic();
          else window.RetroAudio.bow();
        }

        // Muzzle / arcane cast flash
        this._spawnParticles(
          ent.x + Math.cos(ent.aimAngle) * 16,
          ent.y + Math.sin(ent.aimAngle) * 16,
          w.color,
          4,
          65
        );

        const count = w.count || 1;
        for (let i = 0; i < count; i++) {
          const offset = count > 1
            ? ((i / (count - 1)) - 0.5) * w.spread
            : rand(-w.spread, w.spread);
          const ang = ent.aimAngle + offset;
          this.projectiles.push({
            x: ent.x + Math.cos(ang) * 16,
            y: ent.y + Math.sin(ang) * 16,
            vx: Math.cos(ang) * w.speed,
            vy: Math.sin(ang) * w.speed,
            owner: ent,
            damage: w.damage,
            traveled: 0,
            maxRange: w.range,
            r: w.projType === 'fireball' ? 7 : 5,
            projType: w.projType,
            color: w.color,
            splashRadius: w.splashRadius || 0,
            slowDuration: w.slowDuration || 0,
            weaponName: w.name
          });
        }
      }
    }

    _updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        const stepX = pr.vx * dt;
        const stepY = pr.vy * dt;
        pr.x += stepX;
        pr.y += stepY;
        pr.traveled += Math.hypot(stepX, stepY);

        if (pr.projType === 'fireball' && Math.random() < 0.7) {
          this._spawnParticles(pr.x, pr.y, pick(['#ffae33', '#ff5722']), 1, 35);
        } else if (pr.projType === 'ice' && Math.random() < 0.5) {
          this._spawnParticles(pr.x, pr.y, '#99f0ff', 1, 25);
        }

        let hit = false;

        // Out of range or world
        if (pr.traveled >= pr.maxRange || pr.x < 0 || pr.y < 0 || pr.x > this.worldSize || pr.y > this.worldSize) {
          hit = true;
        }

        // Obstacle collision
        if (!hit) {
          for (const ob of this.obstacles) {
            if (dist(pr.x, pr.y, ob.x, ob.y) < ob.r + pr.r - 2) {
              hit = true;
              this._spawnParticles(pr.x, pr.y, '#cfd8e6', 5, 65);
              break;
            }
          }
        }

        // Chest collision
        if (!hit) {
          for (let j = this.chests.length - 1; j >= 0; j--) {
            const ch = this.chests[j];
            if (dist(pr.x, pr.y, ch.x, ch.y) < ch.r + pr.r) {
              this._damageChest(ch, pr.damage, pr.owner);
              hit = true;
              break;
            }
          }
        }

        // Entity collision (disabled during 5s grace period)
        if (!hit && this.graceTimer <= 0) {
          for (const ent of this.entities) {
            if (!ent.alive || ent === pr.owner) continue;
            if (dist(pr.x, pr.y, ent.x, ent.y) < ent.r + pr.r) {
              if (!pr.splashRadius) {
                this._damageEntity(ent, pr.damage, pr.owner, pr.weaponName, false);
                if (pr.slowDuration > 0) ent.slowTimer = Math.max(ent.slowTimer, pr.slowDuration);
              }
              hit = true;
              break;
            }
          }
        }

        if (hit) {
          if (pr.splashRadius > 0) {
            this._triggerExplosion(pr.x, pr.y, pr.splashRadius, pr.damage, pr.owner, pr.weaponName);
          }
          this.projectiles.splice(i, 1);
        }
      }
    }

    _triggerExplosion(x, y, radius, damage, owner, weaponName) {
      this._spawnParticles(x, y, '#ff6e30', 18, 130);
      this._spawnParticles(x, y, '#ffdd55', 10, 90);
      this._spawnRing(x, y, 8, radius, '#ff8833', 0.28);
      if (this.player && dist(x, y, this.player.x, this.player.y) < 420) {
        window.RetroAudio.explosion();
        this.camera.shake = Math.max(this.camera.shake, 5);
      }
      if (this.graceTimer > 0) return;
      for (const ent of this.entities) {
        if (!ent.alive || ent === owner) continue;
        const d = dist(x, y, ent.x, ent.y);
        if (d <= radius + ent.r) {
          const mult = clamp(1 - d / (radius + ent.r + 20), 0.45, 1);
          this._damageEntity(ent, Math.round(damage * mult), owner, weaponName, false);
        }
      }
    }

    _damageChest(ch, dmg, attacker) {
      ch.hp -= dmg;
      ch.shakeTimer = 0.16;
      this._spawnParticles(ch.x, ch.y, ch.golden ? '#ffdd55' : '#b37942', 6, 70);
      if (ch.hp <= 0) {
        const idx = this.chests.indexOf(ch);
        if (idx !== -1) this.chests.splice(idx, 1);
        if (this.player && dist(ch.x, ch.y, this.player.x, this.player.y) < 420) {
          window.RetroAudio.chest();
        }
        this._spawnParticles(ch.x, ch.y, '#ffe478', 18, 120);
        this._spawnRing(ch.x, ch.y, 6, 38, ch.golden ? '#ffe478' : '#e0a96d', 0.3);
        // Drop weapon + potion
        this._spawnLoot(ch.x - 10, ch.y + 4, 'weapon', this._rollWeaponId(ch.golden));
        this._spawnLoot(ch.x + 12, ch.y - 4, Math.random() < 0.6 ? 'potion_hp' : 'potion_shield');
        if (ch.golden) {
          this._spawnLoot(ch.x, ch.y + 14, 'potion_shield');
        }
      }
    }

    _damageEntity(target, amount, attacker, sourceName, bypassShield) {
      if (!target.alive) return;
      let dmg = Math.round(amount);
      if (dmg <= 0) return;

      target.hitFlash = 0.14;
      target.squashTimer = 0.14;

      if (!bypassShield && target.shield > 0) {
        const absorbed = Math.min(target.shield, dmg);
        target.shield -= absorbed;
        dmg -= absorbed;
      }
      target.hp -= dmg;

      if (attacker && attacker.isPlayer) {
        this.playerDamageDealt += Math.round(amount);
        window.RetroAudio.hit();
        this._addFloatingText(target.x, target.y - 16, '-' + Math.round(amount), '#ffe866');
      } else if (target.isPlayer) {
        this.camera.shake = Math.max(this.camera.shake, bypassShield ? 2 : 5);
        if (!bypassShield) window.RetroAudio.hit();
        this._addFloatingText(target.x, target.y - 16, '-' + Math.round(amount), bypassShield ? '#c77dff' : '#ff5266');
      }

      this._spawnParticles(target.x, target.y, bypassShield ? '#b96eff' : '#ff4d5e', 6, 80);

      // Combat ping on minimap
      if (attacker) {
        this.combatPings.push({ x: target.x, y: target.y, life: 1.6 });
      }

      if (target.hp <= 0) {
        target.hp = 0;
        target.alive = false;
        this._handleElimination(target, attacker, sourceName);
      }
    }

    _handleElimination(victim, attacker, sourceName) {
      this._spawnParticles(victim.x, victim.y, '#ffdd66', 20, 130);
      this._spawnRing(victim.x, victim.y, 10, 46, '#ff6677', 0.38);
      this.spirits.push({
        x: victim.x,
        y: victim.y - 6,
        life: 1.15,
        maxLife: 1.15
      });

      // Drop loot
      this._spawnLoot(victim.x, victim.y, 'weapon', victim.weaponId);
      if (victim.potions > 0 || Math.random() < 0.65) {
        this._spawnLoot(victim.x + 14, victim.y + 8, 'potion_hp');
      }

      const killerName = attacker ? attacker.name : sourceName;
      if (attacker && attacker !== victim) {
        attacker.kills++;
        if (attacker.isPlayer) {
          window.RetroAudio.kill();
          this._addFloatingText(victim.x, victim.y - 26, '¡BAJA!', '#5eff96');
        }
      }

      if (this.callbacks.onKillFeed) {
        this.callbacks.onKillFeed({
          killer: killerName,
          victim: victim.name,
          weapon: sourceName,
          involvesPlayer: !!(victim.isPlayer || (attacker && attacker.isPlayer))
        });
      }

      if (victim.isPlayer) {
        const aliveCount = this.entities.filter(e => e.alive).length;
        this._finishGame(false, aliveCount + 1, killerName);
      }
    }

    _checkWinCondition() {
      if (this.ended) return;
      const alive = this.entities.filter(e => e.alive);
      if (alive.length === 1 && alive[0].isPlayer) {
        this._finishGame(true, 1, null);
      }
    }

    _finishGame(victory, rank, killedBy) {
      this.ended = true;
      this.running = false;
      if (victory) window.RetroAudio.victory();
      else window.RetroAudio.defeat();

      if (this.callbacks.onGameOver) {
        this.callbacks.onGameOver({
          victory,
          rank,
          total: CFG.TOTAL_PLAYERS,
          kills: this.player ? this.player.kills : 0,
          damage: this.playerDamageDealt,
          time: this.elapsed,
          killedBy,
          heroKey: this.player ? this.player.heroKey : this.playerHero,
          finalWeaponId: this.player ? this.player.weaponId : 'wood_bow'
        });
      }
    }

    _updateNearbyLoot() {
      this.nearbyLoot = null;
      if (!this.player || !this.player.alive) return;
      let bestDist = 42;
      for (const item of this.loot) {
        if (item.kind !== 'weapon') continue;
        const d = dist(this.player.x, this.player.y, item.x, item.y);
        if (d < bestDist) {
          bestDist = d;
          this.nearbyLoot = item;
        }
      }
    }

    _updateSlashes(dt) {
      for (let i = this.slashes.length - 1; i >= 0; i--) {
        this.slashes[i].life -= dt;
        if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
      }
    }

    _updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
    }

    _updateEffects(dt) {
      // Shockwave / aura rings
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const rg = this.rings[i];
        rg.life -= dt;
        if (rg.life <= 0) this.rings.splice(i, 1);
      }
      // Dash afterimages
      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        const ai = this.afterimages[i];
        ai.life -= dt;
        if (ai.life <= 0) this.afterimages.splice(i, 1);
      }
      // Rising death spirits
      for (let i = this.spirits.length - 1; i >= 0; i--) {
        const sp = this.spirits[i];
        sp.y -= 26 * dt;
        sp.life -= dt;
        if (sp.life <= 0) this.spirits.splice(i, 1);
      }
      // Chest hit wobble
      for (const ch of this.chests) {
        if (ch.shakeTimer > 0) ch.shakeTimer = Math.max(0, ch.shakeTimer - dt);
      }
      // Forest fireflies drift
      for (const ff of this.fireflies) {
        ff.angle += rand(-1.2, 1.2) * dt;
        ff.x = clamp(ff.x + Math.cos(ff.angle) * ff.speed * dt, 40, this.worldSize - 40);
        ff.y = clamp(ff.y + Math.sin(ff.angle) * ff.speed * dt, 40, this.worldSize - 40);
      }
      // Periodic glints on rare/epic/legendary weapons
      for (const item of this.loot) {
        if (item.kind === 'weapon') {
          const w = CFG.WEAPONS[item.weaponId];
          if (w && CFG.RARITIES[w.rarity].tier >= 2 && Math.random() < dt * 2.2) {
            this.particles.push({
              x: item.x + rand(-10, 10),
              y: item.y + rand(-6, 6),
              vx: rand(-6, 6),
              vy: rand(-26, -14),
              color: CFG.RARITIES[w.rarity].color,
              size: 2,
              life: 0.45,
              maxLife: 0.45
            });
          }
        }
      }
    }

    _spawnRing(x, y, startR, endR, color, duration) {
      this.rings.push({ x, y, startR, endR, color, life: duration, maxLife: duration });
    }

    _updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    _updateCombatPings(dt) {
      for (let i = this.combatPings.length - 1; i >= 0; i--) {
        this.combatPings[i].life -= dt;
        if (this.combatPings[i].life <= 0) this.combatPings.splice(i, 1);
      }
    }

    _updateCamera(dt) {
      if (!this.player) return;
      this.camera.x = lerp(this.camera.x, this.player.x, clamp(dt * 8, 0, 1));
      this.camera.y = lerp(this.camera.y, this.player.y, clamp(dt * 8, 0, 1));
      if (this.camera.shake > 0) {
        this.camera.shake = Math.max(0, this.camera.shake - dt * 22);
      }
    }

    _spawnParticles(x, y, color, count, speed) {
      for (let i = 0; i < count; i++) {
        const a = rand(0, Math.PI * 2);
        const sp = rand(speed * 0.3, speed);
        this.particles.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          color,
          size: randInt(2, 4),
          life: rand(0.18, 0.42),
          maxLife: 0.42
        });
      }
    }

    _addFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 0.85 });
    }

    getHudState() {
      const alive = this.entities.filter(e => e.alive).length;
      const p = this.player;
      return {
        alive,
        kills: p ? p.kills : 0,
        hp: p ? Math.ceil(p.hp) : 0,
        maxHp: p ? p.maxHp : 100,
        shield: p ? Math.ceil(p.shield) : 0,
        maxShield: p ? p.maxShield : 50,
        weapon: p ? CFG.WEAPONS[p.weaponId] : null,
        potions: p ? p.potions : 0,
        dashReady: p ? p.dashCooldown <= 0 : true,
        dashCd: p ? Math.ceil(p.dashCooldown) : 0,
        stormState: this.storm ? this.storm.state : 'waiting',
        stormTimer: this.storm ? Math.max(0, Math.ceil(this.storm.timer)) : 0,
        nearbyWeapon: this.nearbyLoot ? CFG.WEAPONS[this.nearbyLoot.weaponId] : null,
        graceTimer: this.graceTimer,
        battleStartedBanner: this.battleStartedBanner,
        inStorm: !!(p && p.alive && this.storm && dist(p.x, p.y, this.storm.x, this.storm.y) > this.storm.r)
      };
    }

    /* ================= RENDERING ================= */
    render() {
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      ctx.imageSmoothingEnabled = false;

      const shakeX = this.camera.shake > 0 ? rand(-this.camera.shake, this.camera.shake) : 0;
      const shakeY = this.camera.shake > 0 ? rand(-this.camera.shake, this.camera.shake) : 0;
      const camX = Math.round(this.camera.x - cw / 2 + shakeX);
      const camY = Math.round(this.camera.y - ch / 2 + shakeY);

      // Forest background
      ctx.fillStyle = '#1f4226';
      ctx.fillRect(0, 0, cw, ch);

      ctx.save();
      ctx.translate(-camX, -camY);

      this._renderTerrain(ctx, camX, camY, cw, ch);
      this._renderLoot(ctx, camX, camY, cw, ch);
      this._renderChests(ctx, camX, camY, cw, ch);
      this._renderAfterimages(ctx);
      this._renderEntities(ctx, camX, camY, cw, ch);
      this._renderObstaclesAndBushes(ctx, camX, camY, cw, ch);
      this._renderSlashes(ctx);
      this._renderProjectiles(ctx);
      this._renderRings(ctx);
      this._renderParticles(ctx);
      this._renderFirefliesAndSpirits(ctx, camX, camY, cw, ch);
      this._renderStorm(ctx);
      this._renderFloatingTexts(ctx);

      ctx.restore();

      this._renderMinimap();
    }

    _renderTerrain(ctx, camX, camY, cw, ch) {
      const ts = CFG.TILE_SIZE;
      const startCol = Math.max(0, Math.floor(camX / ts));
      const endCol = Math.min(Math.ceil(this.worldSize / ts), Math.ceil((camX + cw) / ts));
      const startRow = Math.max(0, Math.floor(camY / ts));
      const endRow = Math.min(Math.ceil(this.worldSize / ts), Math.ceil((camY + ch) / ts));

      // Subtle checkerboard pixel grass
      for (let r = startRow; r < endRow; r++) {
        for (let c = startCol; c < endCol; c++) {
          const hash = ((c * 73856093) ^ (r * 19349663)) & 7;
          ctx.fillStyle = hash < 3 ? '#2c5c34' : (hash < 6 ? '#316639' : '#28542f');
          ctx.fillRect(c * ts, r * ts, ts, ts);
        }
      }

      // Dirt crossroads
      const mid = this.worldSize / 2;
      ctx.fillStyle = '#5e4b35';
      ctx.fillRect(mid - 26, 80, 52, this.worldSize - 160);
      ctx.fillRect(80, mid - 26, this.worldSize - 160, 52);
      ctx.fillStyle = '#705a40';
      ctx.fillRect(mid - 18, 80, 36, this.worldSize - 160);
      ctx.fillRect(80, mid - 18, this.worldSize - 160, 36);

      // Ancient stone ruin plazas
      for (const ruin of this.ruins) {
        if (ruin.x + ruin.r < camX || ruin.x - ruin.r > camX + cw || ruin.y + ruin.r < camY || ruin.y - ruin.r > camY + ch) continue;
        ctx.fillStyle = '#4e5563';
        ctx.beginPath();
        ctx.arc(ruin.x, ruin.y, ruin.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#7c8596';
        ctx.lineWidth = 4;
        ctx.stroke();

        // Inner spinning arcane rune circle
        ctx.save();
        ctx.translate(ruin.x, ruin.y);
        ctx.rotate(this.elapsed * 0.45);
        ctx.strokeStyle = 'rgba(94, 212, 255, 0.42)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, ruin.r * 0.45, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Ground details
      for (const gd of this.groundDetails) {
        if (gd.x < camX - 10 || gd.x > camX + cw + 10 || gd.y < camY - 10 || gd.y > camY + ch + 10) continue;
        if (gd.kind === 'flower') {
          ctx.fillStyle = '#204a26';
          ctx.fillRect(gd.x, gd.y + 2, 2, 3);
          ctx.fillStyle = gd.color;
          ctx.fillRect(gd.x - 1, gd.y, 4, 3);
        } else if (gd.kind === 'tuft') {
          ctx.fillStyle = '#3f7d45';
          ctx.fillRect(gd.x, gd.y, 2, 4);
          ctx.fillRect(gd.x + 3, gd.y + 1, 2, 3);
        } else {
          ctx.fillStyle = '#5c6675';
          ctx.fillRect(gd.x, gd.y, 4, 3);
        }
      }

      // World border
      ctx.strokeStyle = '#121820';
      ctx.lineWidth = 12;
      ctx.strokeRect(0, 0, this.worldSize, this.worldSize);
    }

    _renderLoot(ctx, camX, camY, cw, ch) {
      const t = this.elapsed * 4;
      for (const item of this.loot) {
        if (item.x < camX - 30 || item.x > camX + cw + 30 || item.y < camY - 30 || item.y > camY + ch + 30) continue;
        const bobY = Math.sin(t + item.bob) * 2.5;
        let spr = null;
        let glow = '#6eff9f';

        if (item.kind === 'potion_hp') {
          spr = window.PixelSprites.get('potion_hp');
          glow = '#ff596a';
        } else if (item.kind === 'potion_shield') {
          spr = window.PixelSprites.get('potion_shield');
          glow = '#52c8ff';
        } else {
          const w = CFG.WEAPONS[item.weaponId];
          spr = window.PixelSprites.get(w.sprite);
          glow = CFG.RARITIES[w.rarity].color;
        }

        // Glow ring on ground
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(item.x, item.y + 4, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        if (spr) {
          ctx.drawImage(spr, Math.round(item.x - 12), Math.round(item.y - 12 + bobY), 24, 24);
        }
      }
    }

    _renderChests(ctx, camX, camY, cw, ch) {
      for (const ch of this.chests) {
        if (ch.x < camX - 30 || ch.x > camX + cw + 30 || ch.y < camY - 30 || ch.y > camY + ch + 30) continue;
        const spr = window.PixelSprites.get(ch.golden ? 'chest_gold' : 'chest_wood');
        const wobbleX = ch.shakeTimer > 0 ? Math.sin(this.elapsed * 70) * 3 : 0;
        const wobbleY = ch.shakeTimer > 0 ? -2 : 0;
        ctx.drawImage(spr, Math.round(ch.x - 16 + wobbleX), Math.round(ch.y - 16 + wobbleY), 32, 32);

        if (ch.hp < ch.maxHp) {
          ctx.fillStyle = '#000';
          ctx.fillRect(ch.x - 14, ch.y - 22, 28, 4);
          ctx.fillStyle = ch.golden ? '#ffdd55' : '#e6a84c';
          ctx.fillRect(ch.x - 13, ch.y - 21, Math.round(26 * (ch.hp / ch.maxHp)), 2);
        }
      }
    }

    _renderAfterimages(ctx) {
      for (const ai of this.afterimages) {
        const spr = window.PixelSprites.get('hero_' + ai.heroKey + '_0');
        if (!spr) continue;
        ctx.save();
        ctx.globalAlpha = (ai.life / ai.maxLife) * 0.42;
        ctx.translate(Math.round(ai.x), Math.round(ai.y));
        if (ai.facing < 0) ctx.scale(-1, 1);
        ctx.drawImage(spr, -16, -18, 32, 32);
        ctx.restore();
      }
    }

    _renderEntities(ctx, camX, camY, cw, ch) {
      for (const ent of this.entities) {
        if (!ent.alive) continue;
        if (ent.x < camX - 50 || ent.x > camX + cw + 50 || ent.y < camY - 50 || ent.y > camY + ch + 50) continue;

        ctx.save();
        if (ent.inBush) ctx.globalAlpha = ent.isPlayer ? 0.65 : 0.45;

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(ent.x, ent.y + 12, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Slowed frost ring
        if (ent.slowTimer > 0) {
          ctx.strokeStyle = '#6ce2ff';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(ent.x, ent.y + 8, 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Hero pixel sprite with idle breathing, walk bounce & hit squash
        const moving = Math.hypot(ent.vx, ent.vy) > 15;
        const frame = moving ? (Math.floor(ent.walkTimer) % 2) : 0;
        const bounceY = moving
          ? -Math.abs(Math.sin(ent.walkTimer * Math.PI * 0.5)) * 3
          : Math.sin(this.elapsed * 3.5 + ent.id) * 0.9;
        const squash = ent.squashTimer > 0 ? 1 + (ent.squashTimer / 0.16) * 0.16 : 1;

        const spr = window.PixelSprites.get('hero_' + ent.heroKey + '_' + frame);
        ctx.save();
        ctx.translate(Math.round(ent.x), Math.round(ent.y + bounceY));
        ctx.scale(ent.facing * squash, 2 - squash);
        ctx.drawImage(spr, -16, -18, 32, 32);
        ctx.restore();

        // Hit flash overlay
        if (ent.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.arc(ent.x, ent.y - 2, 13, 0, Math.PI * 2);
          ctx.fill();
        }

        // Equipped weapon held at aimAngle with melee swing / ranged recoil animation
        const w = CFG.WEAPONS[ent.weaponId];
        const wSpr = window.PixelSprites.get(w.sprite);
        if (wSpr) {
          const animT = ent.attackAnim > 0 ? ent.attackAnim / 0.18 : 0;
          const swingOffset = w.type === 'melee'
            ? (animT > 0 ? Math.sin(animT * Math.PI) * 1.35 * ent.swingDir : -0.3 * ent.swingDir)
            : 0;
          const recoilDist = w.type === 'melee'
            ? (animT > 0 ? 12 + Math.sin(animT * Math.PI) * 7 : 12)
            : (12 - animT * 5);

          ctx.save();
          ctx.translate(
            ent.x + Math.cos(ent.aimAngle + swingOffset * 0.5) * recoilDist,
            ent.y + bounceY * 0.6 + Math.sin(ent.aimAngle + swingOffset * 0.5) * recoilDist
          );
          ctx.rotate(ent.aimAngle + Math.PI / 4 + swingOffset);
          ctx.drawImage(wSpr, -11, -11, 22, 22);
          ctx.restore();
        }

        // Overhead name & HP bar for bots (or indicator for player)
        if (!ent.isPlayer) {
          const bw = 30;
          ctx.fillStyle = 'rgba(0,0,0,0.75)';
          ctx.fillRect(ent.x - bw / 2 - 1, ent.y - 27, bw + 2, 5);
          ctx.fillStyle = '#e8384f';
          ctx.fillRect(ent.x - bw / 2, ent.y - 26, Math.round(bw * (ent.hp / ent.maxHp)), 3);
          if (ent.shield > 0) {
            ctx.fillStyle = '#4dc8ff';
            ctx.fillRect(ent.x - bw / 2, ent.y - 29, Math.round(bw * (ent.shield / ent.maxShield)), 2);
          }
          ctx.font = '7px "Press Start 2P", monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f2efe6';
          ctx.fillText(ent.name, ent.x, ent.y - 32);
        } else {
          // Subtle golden arrow above player
          ctx.fillStyle = '#ffdd55';
          ctx.fillRect(ent.x - 3, ent.y - 26, 6, 3);
          ctx.fillRect(ent.x - 1, ent.y - 23, 2, 2);
        }

        ctx.restore();
      }
    }

    _renderObstaclesAndBushes(ctx, camX, camY, cw, ch) {
      for (const ob of this.obstacles) {
        if (ob.x < camX - 60 || ob.x > camX + cw + 60 || ob.y < camY - 70 || ob.y > camY + ch + 70) continue;
        const spr = window.PixelSprites.get(ob.sprite);
        if (ob.kind === 'tree') {
          const sway = Math.sin(this.elapsed * 2.1 + ob.x * 0.02 + ob.y * 0.01) * 1.4;
          ctx.drawImage(spr, Math.round(ob.x - 28 + sway), Math.round(ob.y - 46), 56, 64);
        } else if (ob.kind === 'pillar') {
          ctx.drawImage(spr, Math.round(ob.x - 20), Math.round(ob.y - 34), 40, 52);
        } else {
          ctx.drawImage(spr, Math.round(ob.x - 20), Math.round(ob.y - 18), 40, 36);
        }
      }

      for (const b of this.bushes) {
        if (b.x < camX - 30 || b.x > camX + cw + 30 || b.y < camY - 30 || b.y > camY + ch + 30) continue;
        const spr = window.PixelSprites.get('bush');
        const sway = Math.sin(this.elapsed * 2.6 + b.x * 0.03) * 1.0;
        ctx.drawImage(spr, Math.round(b.x - 22 + sway), Math.round(b.y - 18), 44, 34);
      }
    }

    _renderRings(ctx) {
      for (const rg of this.rings) {
        const t = 1 - rg.life / rg.maxLife;
        const r = lerp(rg.startR, rg.endR, t);
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.85;
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = Math.max(1.5, 4 * (1 - t));
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _renderFirefliesAndSpirits(ctx, camX, camY, cw, ch) {
      // Glowing forest fireflies
      for (const ff of this.fireflies) {
        if (ff.x < camX - 20 || ff.x > camX + cw + 20 || ff.y < camY - 20 || ff.y > camY + ch + 20) continue;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(this.elapsed * 2.8 + ff.phase));
        ctx.fillStyle = ff.color;
        ctx.globalAlpha = pulse * 0.85;
        ctx.fillRect(Math.round(ff.x), Math.round(ff.y), 3, 3);
      }
      // Rising death spirits (pixel skull / soul)
      for (const sp of this.spirits) {
        const a = clamp(sp.life / sp.maxLife, 0, 1);
        const swayX = Math.sin(this.elapsed * 10 + sp.y * 0.1) * 4;
        const sx = Math.round(sp.x + swayX);
        const sy = Math.round(sp.y);
        ctx.save();
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = '#f2f5ff';
        ctx.fillRect(sx - 5, sy - 6, 10, 8);
        ctx.fillRect(sx - 3, sy + 2, 6, 3);
        ctx.fillStyle = '#141720';
        ctx.fillRect(sx - 3, sy - 3, 2, 2);
        ctx.fillRect(sx + 1, sy - 3, 2, 2);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    _renderSlashes(ctx) {
      for (const sl of this.slashes) {
        const alpha = sl.life / sl.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(sl.x, sl.y, sl.range - 6, sl.angle - sl.arc / 2, sl.angle + sl.arc / 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    _renderProjectiles(ctx) {
      for (const pr of this.projectiles) {
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.save();
        ctx.translate(pr.x, pr.y);
        ctx.rotate(ang);

        if (pr.projType === 'fireball') {
          ctx.fillStyle = '#ff5722';
          ctx.fillRect(-6, -6, 12, 12);
          ctx.fillStyle = '#ffeb55';
          ctx.fillRect(-3, -3, 6, 6);
        } else if (pr.projType === 'ice') {
          ctx.fillStyle = '#38b6ff';
          ctx.fillRect(-6, -3, 12, 6);
          ctx.fillStyle = '#d9fbff';
          ctx.fillRect(-3, -2, 7, 4);
        } else if (pr.projType === 'arcane') {
          ctx.fillStyle = '#9b4dff';
          ctx.fillRect(-5, -5, 10, 10);
          ctx.fillStyle = '#e5ccff';
          ctx.fillRect(-2, -2, 4, 4);
        } else if (pr.projType === 'wave') {
          ctx.strokeStyle = '#5ef2ff';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, 14, -0.9, 0.9);
          ctx.stroke();
        } else {
          // Arrow / bolt
          ctx.fillStyle = '#4a321e';
          ctx.fillRect(-9, -1, 14, 2);
          ctx.fillStyle = pr.color;
          ctx.fillRect(3, -3, 5, 6);
          ctx.fillStyle = '#f2efe6';
          ctx.fillRect(-10, -2, 3, 4);
        }
        ctx.restore();
      }
    }

    _renderParticles(ctx) {
      for (const pt of this.particles) {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
    }

    _renderStorm(ctx) {
      const s = this.storm;
      // Purple arcane storm outside safe circle using evenodd path
      ctx.save();
      ctx.fillStyle = 'rgba(116, 36, 196, 0.38)';
      ctx.beginPath();
      ctx.rect(-800, -800, this.worldSize + 1600, this.worldSize + 1600);
      ctx.arc(s.x, s.y, Math.max(0, s.r), 0, Math.PI * 2, true);
      ctx.fill('evenodd');

      // Glowing animated storm edge
      const pulseW = 4.5 + Math.sin(this.elapsed * 5) * 1.5;
      ctx.strokeStyle = '#d28aff';
      ctx.lineWidth = pulseW;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(0, s.r), 0, Math.PI * 2);
      ctx.stroke();

      // Rotating arcane dashes along storm wall
      if (s.r > 20) {
        ctx.strokeStyle = 'rgba(240, 200, 255, 0.7)';
        ctx.lineWidth = 2;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -this.elapsed * 40;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0, s.r + 3), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Next safe circle dashed preview
      if (s.nextR > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.arc(s.nextX, s.nextY, s.nextR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    _renderFloatingTexts(ctx) {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      for (const ft of this.floatingTexts) {
        ctx.globalAlpha = clamp(ft.life / 0.85, 0, 1);
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    _renderMinimap() {
      const ctx = this.miniCtx;
      const W = this.miniCanvas.width;
      const H = this.miniCanvas.height;
      const scale = W / this.worldSize;

      ctx.fillStyle = '#204227';
      ctx.fillRect(0, 0, W, H);

      // Ruins on minimap
      ctx.fillStyle = '#687182';
      for (const r of this.ruins) {
        ctx.beginPath();
        ctx.arc(r.x * scale, r.y * scale, Math.max(3, r.r * scale), 0, Math.PI * 2);
        ctx.fill();
      }

      // Storm overlay
      const s = this.storm;
      ctx.save();
      ctx.fillStyle = 'rgba(130, 40, 210, 0.45)';
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(s.x * scale, s.y * scale, Math.max(0, s.r * scale), 0, Math.PI * 2, true);
      ctx.fill('evenodd');

      ctx.strokeStyle = '#d896ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.x * scale, s.y * scale, Math.max(0, s.r * scale), 0, Math.PI * 2);
      ctx.stroke();

      if (s.nextR > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(s.nextX * scale, s.nextY * scale, s.nextR * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Combat pings
      for (const ping of this.combatPings) {
        ctx.fillStyle = 'rgba(255, 80, 90, ' + clamp(ping.life / 1.6, 0, 1) + ')';
        ctx.fillRect(ping.x * scale - 2, ping.y * scale - 2, 4, 4);
      }

      // Player dot
      if (this.player && this.player.alive) {
        ctx.fillStyle = '#ffdd55';
        ctx.fillRect(this.player.x * scale - 2.5, this.player.y * scale - 2.5, 5, 5);
      }
    }
  }

  return Game;
})();

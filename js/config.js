// Game configuration & Medieval Fantasy balancing
window.GAME_CONFIG = {
  WORLD_SIZE: 2400,
  TILE_SIZE: 32,
  TOTAL_PLAYERS: 20,
  PLAYER_RADIUS: 13,
  BASE_SPEED: 148,
  DASH_SPEED: 390,
  DASH_DURATION: 0.16,
  DASH_COOLDOWN: 2.6,
  MAX_HP: 100,
  MAX_SHIELD: 50,
  POTION_HEAL: 45,
  SHIELD_AMOUNT: 30,

  HEROES: {
    ranger: {
      name: 'Arquero',
      cloak: '#2f8a4e',
      tunic: '#1e5735',
      trim: '#d9a441',
      skin: '#f2c39b',
      hair: '#6b4226',
      startWeapon: 'wood_bow'
    },
    knight: {
      name: 'Caballero',
      cloak: '#b8323c',
      tunic: '#8a95a5',
      trim: '#e6c35c',
      skin: '#f0c097',
      hair: '#3a2c24',
      startWeapon: 'iron_sword'
    },
    mage: {
      name: 'Mago',
      cloak: '#4e42b8',
      tunic: '#2e2675',
      trim: '#6cd4ff',
      skin: '#f5ccb0',
      hair: '#d8dce6',
      startWeapon: 'spark_wand'
    },
    rogue: {
      name: 'Pícaro',
      cloak: '#3c3e4f',
      tunic: '#252633',
      trim: '#c951d6',
      skin: '#e0ad82',
      hair: '#1a181f',
      startWeapon: 'iron_sword'
    }
  },

  RARITIES: {
    common: { name: 'Común', color: '#c4cdd9', tier: 1 },
    rare: { name: 'Raro', color: '#4da6ff', tier: 2 },
    epic: { name: 'Épico', color: '#c466ff', tier: 3 },
    legendary: { name: 'Legendario', color: '#ffb833', tier: 4 }
  },

  WEAPONS: {
    iron_sword: {
      id: 'iron_sword',
      name: 'Espada Hierro',
      short: 'Espada',
      type: 'melee',
      rarity: 'common',
      damage: 24,
      cooldown: 0.42,
      range: 54,
      arc: 1.5,
      color: '#d8e0eb',
      sprite: 'weapon_sword'
    },
    wood_bow: {
      id: 'wood_bow',
      name: 'Arco del Bosque',
      short: 'Arco',
      type: 'projectile',
      rarity: 'common',
      damage: 19,
      cooldown: 0.52,
      speed: 440,
      range: 380,
      spread: 0.05,
      projType: 'arrow',
      color: '#c88c4b',
      sprite: 'weapon_bow'
    },
    spark_wand: {
      id: 'spark_wand',
      name: 'Varita Arcana',
      short: 'Varita',
      type: 'projectile',
      rarity: 'common',
      damage: 16,
      cooldown: 0.36,
      speed: 400,
      range: 340,
      spread: 0.08,
      projType: 'arcane',
      color: '#a36bff',
      sprite: 'weapon_wand'
    },
    elven_bow: {
      id: 'elven_bow',
      name: 'Arco Élfico',
      short: 'A. Élfico',
      type: 'projectile',
      rarity: 'rare',
      damage: 26,
      cooldown: 0.42,
      speed: 520,
      range: 460,
      spread: 0.03,
      projType: 'arrow_green',
      color: '#4de382',
      sprite: 'weapon_elven_bow'
    },
    ice_wand: {
      id: 'ice_wand',
      name: 'Cetro de Hielo',
      short: 'Hielo',
      type: 'projectile',
      rarity: 'rare',
      damage: 21,
      cooldown: 0.44,
      speed: 430,
      range: 390,
      spread: 0.04,
      slowDuration: 1.8,
      projType: 'ice',
      color: '#6ce2ff',
      sprite: 'weapon_ice'
    },
    heavy_crossbow: {
      id: 'heavy_crossbow',
      name: 'Ballesta Real',
      short: 'Ballesta',
      type: 'projectile',
      rarity: 'epic',
      damage: 42,
      cooldown: 0.85,
      speed: 620,
      range: 520,
      spread: 0.015,
      projType: 'bolt',
      color: '#e0b85c',
      sprite: 'weapon_crossbow'
    },
    fire_staff: {
      id: 'fire_staff',
      name: 'Bastón de Fuego',
      short: 'Fuego',
      type: 'projectile',
      rarity: 'epic',
      damage: 32,
      splashRadius: 56,
      cooldown: 0.68,
      speed: 370,
      range: 410,
      spread: 0.04,
      projType: 'fireball',
      color: '#ff6e30',
      sprite: 'weapon_fire'
    },
    runeblade: {
      id: 'runeblade',
      name: 'Hoja Rúnica',
      short: 'H. Rúnica',
      type: 'melee',
      rarity: 'legendary',
      damage: 44,
      cooldown: 0.34,
      range: 66,
      arc: 1.85,
      waveProj: true,
      color: '#5ef2ff',
      sprite: 'weapon_runeblade'
    },
    dragon_staff: {
      id: 'dragon_staff',
      name: 'Bastón Dragón',
      short: 'Dragón',
      type: 'projectile',
      rarity: 'legendary',
      damage: 25,
      count: 3,
      splashRadius: 36,
      cooldown: 0.62,
      speed: 420,
      range: 430,
      spread: 0.24,
      projType: 'fireball',
      color: '#ffb833',
      sprite: 'weapon_dragon'
    }
  },

  STORM_PHASES: [
    { wait: 18, shrink: 22, targetRatio: 0.66, dps: 3 },
    { wait: 14, shrink: 20, targetRatio: 0.40, dps: 6 },
    { wait: 12, shrink: 18, targetRatio: 0.20, dps: 10 },
    { wait: 10, shrink: 16, targetRatio: 0.07, dps: 16 },
    { wait: 6,  shrink: 14, targetRatio: 0.0,  dps: 24 }
  ],

  BOT_NAMES: [
    'Sir Aldric', 'Lyra', 'Morgath', 'Kaelen', 'Vespera',
    'Thorn', 'Isolde', 'Garrick', 'Elowen', 'Draven',
    'Sylvi', 'Bram', 'Rowan', 'Freya', 'Cedric',
    'Nyx', 'Orin', 'Talia', 'Fenris', 'Aurelia',
    'Ronan', 'Maeve', 'Soren', 'Kira'
  ]
};

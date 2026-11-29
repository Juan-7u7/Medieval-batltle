// Procedural Crisp Pixel-Art Sprite Atlas (baked into offscreen canvases)
window.PixelSprites = (function () {
  const sprites = {};

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function drawGrid(ctx, grid, palette, ox = 0, oy = 0) {
    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = palette[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  function buildHeroSprite(heroKey, frame) {
    const h = window.GAME_CONFIG.HEROES[heroKey];
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');

    const pal = {
      O: '#141720', // dark outline
      C: h.cloak,
      T: h.tunic,
      G: h.trim,
      S: h.skin,
      H: h.hair,
      E: '#11131a', // eyes
      B: '#4a3222', // boots
      W: '#e8eef5'  // steel highlight
    };

    const legs0 = [
      '....O.B..B.O....',
      '....OO....OO....'
    ];
    const legs1 = [
      '...O.B....B.O...',
      '...OO......OO...'
    ];
    const legs = frame === 0 ? legs0 : legs1;

    let head;
    if (heroKey === 'mage') {
      head = [
        '......OOOO......',
        '.....OCCGCO.....',
        '....OCCCCCC0....'.replace('0', 'O'),
        '...OCCCCCCCCO...',
        '..OOGGGGGGGGOO..',
        '....OSSSSSSO....',
        '....OSESSEEO....'.replace('EE', 'ES'),
        '....OSSSSSSO....'
      ];
    } else if (heroKey === 'knight') {
      head = [
        '.....OOGGOO.....',
        '....OOWWWWOO....',
        '...OWWWWWWWWO...',
        '...OWOEEEEOWO...',
        '...OWWSSSSWWO...',
        '....OWWWWWWO....',
        '....OOGGGGOO....',
        '....OTTTTTTO....'
      ];
    } else if (heroKey === 'rogue') {
      head = [
        '....OOOOOOOO....',
        '...OCCCCCCCCO...',
        '...OCCHHHHCCO...',
        '...OCSSSSSSCO...',
        '...OCSESSESCO...',
        '...OCGGGGGGCO...',
        '....OCCCCCC0....'.replace('0', 'O'),
        '....OTTTTTTO....'
      ];
    } else {
      // ranger
      head = [
        '.....OOOOOO.....',
        '....OCCCCCCO....',
        '...OCCCHHHCCO...',
        '...OCHSSSSHCO...',
        '...OCSESSESCO...',
        '....OSSSSSSO....',
        '...OOCGGGGCOO...',
        '....OTTTTTTO....'
      ];
    }

    const body = [
      '...OCTTTTTTCO...',
      '..OCCTTTTTTCCO..',
      '..OCCTGGGGTTCO..',
      '...OOTTTTTTOO...',
      '....OOTTTTOO....',
      '.....O.OO.O.....'
    ];

    drawGrid(ctx, head.concat(body, legs), pal);
    return c;
  }

  function buildTree(variant) {
    const c = makeCanvas(28, 32);
    const ctx = c.getContext('2d');
    const leafDark = variant === 0 ? '#1b4a2b' : '#244d26';
    const leafMid = variant === 0 ? '#2b6e3c' : '#357834';
    const leafLit = variant === 0 ? '#479c52' : '#58a848';

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(6, 26, 16, 5);

    // Trunk
    ctx.fillStyle = '#1a120d';
    ctx.fillRect(11, 20, 6, 9);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(12, 20, 4, 8);
    ctx.fillStyle = '#7a4f2d';
    ctx.fillRect(12, 20, 2, 8);

    // Canopy pixel clusters
    const circles = [
      { x: 14, y: 12, r: 10, col: '#122619' },
      { x: 14, y: 12, r: 9, col: leafDark },
      { x: 10, y: 14, r: 6, col: leafDark },
      { x: 18, y: 14, r: 6, col: leafDark },
      { x: 14, y: 10, r: 7, col: leafMid },
      { x: 11, y: 12, r: 5, col: leafMid },
      { x: 17, y: 11, r: 4, col: leafMid },
      { x: 12, y: 7, r: 4, col: leafLit },
      { x: 16, y: 8, r: 3, col: leafLit }
    ];

    for (const ci of circles) {
      ctx.fillStyle = ci.col;
      for (let py = -ci.r; py <= ci.r; py++) {
        for (let px = -ci.r; px <= ci.r; px++) {
          if (px * px + py * py <= ci.r * ci.r) {
            ctx.fillRect(Math.round(ci.x + px), Math.round(ci.y + py), 1, 1);
          }
        }
      }
    }
    return c;
  }

  function buildRock() {
    const c = makeCanvas(20, 18);
    const ctx = c.getContext('2d');
    const grid = [
      '......OOOOOO........',
      '....OOLLLLLLOO......',
      '...OLLLMMMMMMLO.....',
      '..OLMMGGGGMMMMMO....',
      '.OLMMGGGGMMDDDDMO...',
      '.OLMMMMMMMMDDDDDMO..',
      'OLMMMDDDDDDDDDDDDMO.',
      'OMMMDDDDDDDDDDDDDDMO',
      'OMMDDDDDDDDDDDDDDDMO',
      'OODDDDDDDDDDDDDDDDOO',
      '.OODDDDDDDDDDDDDDOO.',
      '..OOOOOOOOOOOOOOOO..'
    ];
    drawGrid(ctx, grid, {
      O: '#161a24',
      L: '#98a3b5',
      M: '#6e788a',
      D: '#4a5263',
      G: '#478f4e' // moss
    }, 0, 3);
    return c;
  }

  function buildPillar() {
    const c = makeCanvas(20, 26);
    const ctx = c.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(3, 21, 14, 4);
    const grid = [
      '..OOOOOOOOOOOOOO..',
      '.OLLLLLLLLLLLLLLO.',
      '.OLMMMMMMMMMMMMDO.',
      '..OOOOOOOOOOOOOO..',
      '...OLLMMMMMMMDDO..',
      '...OLLMMGMMMDDDO..',
      '...OLLMMGGMMDDDO..',
      '...OLLMMMMMMMDDO..',
      '...OLLMMMMMMMDDO..',
      '...OLLMMCCMMMDDO..',
      '...OLLMMMMMMMDDO..',
      '...OLLMMMMMMMDDO..',
      '...OLLMMMMMMMDDO..',
      '..OOLLMMMMMMMDDOO.',
      '.OLLLLLLLLLLLLLLO.',
      '.ODDDDDDDDDDDDDDO.',
      '..OOOOOOOOOOOOOO..'
    ];
    drawGrid(ctx, grid, {
      O: '#161a24',
      L: '#b4bcc9',
      M: '#828b9c',
      D: '#555d6e',
      G: '#4b9452',
      C: '#49c8ff' // glowing rune
    }, 1, 5);
    return c;
  }

  function buildBush() {
    const c = makeCanvas(20, 16);
    const ctx = c.getContext('2d');
    const grid = [
      '.....OOOOOOOOO......',
      '...OOMMMMMMMMOO.....',
      '..OMMLLMMMMMLLMO....',
      '.OMMLLLMMMMMLLLMO...',
      'OMMLLMMBMMMMMLLMMO..',
      'OMMMMMMMMMBMMMMMMMO.',
      'OMDDDDMMMMMMMDDDDMO.',
      'ODDDDDDDMMMDDDDDDDO.',
      '.OODDDDDDDDDDDDDOO..',
      '...OOOOOOOOOOOOO....'
    ];
    drawGrid(ctx, grid, {
      O: '#132619',
      L: '#56ab54',
      M: '#32783d',
      D: '#1e522b',
      B: '#e3425d' // forest berries
    }, 0, 3);
    return c;
  }

  function buildChest(golden) {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');
    const grid = [
      '................',
      '..OOOOOOOOOOOO..',
      '.OLLLLLLLLLLLL0.'.replace('0', 'O'),
      '.OLGGGGGGGGGGDO.',
      '.OGWWWWWWWWWWGO.',
      '.OGWWWWKKWWWWGO.',
      '.OOOOOOOOOOOOOO.',
      '.OGWWWWKKWWWWGO.',
      '.OGWWWWWWWWWWGO.',
      '.ODDDDDDDDDDDDO.',
      '.OOGGGGGGGGGGOO.',
      '..OOOOOOOOOOOO..',
      '................'
    ];
    drawGrid(ctx, grid, golden ? {
      O: '#1a140a',
      L: '#ffe785',
      G: '#f2b830',
      W: '#c97e1c',
      D: '#8a4c0f',
      K: '#5ef2ff'
    } : {
      O: '#17110b',
      L: '#b37942',
      G: '#d9a441',
      W: '#8a562b',
      D: '#5c3618',
      K: '#ffe169'
    }, 0, 2);
    return c;
  }

  function buildPotion(type) {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');
    const grid = [
      '......OOOO......',
      '......OSSO......',
      '.....OOGGOO.....',
      '......OGGO......',
      '.....OGLLGO.....',
      '....OGLLLLGO....',
      '...OGLLLLLLGO...',
      '...OGLLHHLLGO...',
      '...OGLLLLLLGO...',
      '...OGDDDDDDGO...',
      '....OGDDDDGO....',
      '.....OOOOOO.....'
    ];
    const pal = type === 'hp' ? {
      O: '#151822', S: '#a67542', G: '#cfe4f2', L: '#e8384f', H: '#ff8c9b', D: '#a81d32'
    } : {
      O: '#151822', S: '#a67542', G: '#cfe4f2', L: '#38a8e8', H: '#9ee6ff', D: '#1d6fa8'
    };
    drawGrid(ctx, grid, pal, 0, 2);
    return c;
  }

  function buildWeaponSprite(id) {
    const c = makeCanvas(16, 16);
    const ctx = c.getContext('2d');

    if (id === 'weapon_sword' || id === 'weapon_runeblade') {
      const rune = id === 'weapon_runeblade';
      const grid = [
        '............OO..',
        '...........OLLO.',
        '..........OLLLO.',
        '.........OLLMO..',
        '........OLLMO...',
        '.......OLLMO....',
        '......OLLMO.....',
        '.....OLLMO......',
        '....OGGMO.......',
        '...OGGGO........',
        '..OOGGO.........',
        '..OWGOO.........',
        '.OWWO...........',
        '.OOG............',
        '................'
      ];
      drawGrid(ctx, grid, {
        O: '#12151f',
        L: rune ? '#75f7ff' : '#eef4fa',
        M: rune ? '#2ab3e8' : '#9aa8bd',
        G: rune ? '#ffb833' : '#d9a441',
        W: '#6e4526'
      }, 0, 1);
    } else if (id === 'weapon_bow' || id === 'weapon_elven_bow') {
      const elven = id === 'weapon_elven_bow';
      const grid = [
        '......OOOO......',
        '....OOWWWWO.....',
        '...OWWO..OSO....',
        '..OWWO....OSO...',
        '..OWO......OSO..',
        '.OWO........OSO.',
        '.OWO...AA...OSO.',
        '.OWO..AAAA..OSO.',
        '.OWO...AA...OSO.',
        '.OWO........OSO.',
        '..OWO......OSO..',
        '..OWWO....OSO...',
        '...OWWO..OSO....',
        '....OOWWWWO.....',
        '......OOOO......'
      ];
      drawGrid(ctx, grid, {
        O: '#141720',
        W: elven ? '#52e084' : '#a86b38',
        S: '#e0e6f0',
        A: elven ? '#ffdd55' : '#c9d4e3'
      }, 0, 0);
    } else if (id === 'weapon_crossbow') {
      const grid = [
        '......OOOO......',
        '.....OSSSSO.....',
        '....OS....SO....',
        '...OS..AA..SO...',
        '..OOWWWAAWWWOO..',
        '..OOWWWAAWWWOO..',
        '....OOOWWOOO....',
        '......OWWO......',
        '......OWWO......',
        '......OGGO......',
        '......OWWO......',
        '.....OOWWOO.....',
        '......OOOO......'
      ];
      drawGrid(ctx, grid, {
        O: '#141720', W: '#8a552b', S: '#b8c4d4', G: '#e6b84c', A: '#ffdd66'
      }, 0, 1);
    } else {
      // Staves & wands
      const orbMap = {
        weapon_wand: ['#c88cff', '#7e3be8'],
        weapon_ice: ['#b8f5ff', '#38b6ff'],
        weapon_fire: ['#ffd24c', '#ff4d24'],
        weapon_dragon: ['#fff078', '#ff2a55']
      };
      const [hCol, dCol] = orbMap[id] || ['#c88cff', '#7e3be8'];
      const grid = [
        '..........OOOO..',
        '.........OHHHDO.',
        '........OHHDDD0.'.replace('0', 'O'),
        '........OHDDDDO.',
        '.........ODDDGO.',
        '........OOGGGO..',
        '.......OWWOO....',
        '......OWWO......',
        '.....OWWO.......',
        '....OWWO........',
        '...OWWO.........',
        '..OWWO..........',
        '.OWWO...........',
        '.OOO............'
      ];
      drawGrid(ctx, grid, {
        O: '#141720', H: hCol, D: dCol, G: '#e6b84c', W: '#7d4d27'
      }, 0, 1);
    }
    return c;
  }

  function init() {
    for (const heroKey of Object.keys(window.GAME_CONFIG.HEROES)) {
      sprites['hero_' + heroKey + '_0'] = buildHeroSprite(heroKey, 0);
      sprites['hero_' + heroKey + '_1'] = buildHeroSprite(heroKey, 1);
    }
    sprites.tree_0 = buildTree(0);
    sprites.tree_1 = buildTree(1);
    sprites.rock = buildRock();
    sprites.pillar = buildPillar();
    sprites.bush = buildBush();
    sprites.chest_wood = buildChest(false);
    sprites.chest_gold = buildChest(true);
    sprites.potion_hp = buildPotion('hp');
    sprites.potion_shield = buildPotion('shield');

    const weaponSpriteIds = [
      'weapon_sword', 'weapon_bow', 'weapon_wand',
      'weapon_elven_bow', 'weapon_ice', 'weapon_crossbow',
      'weapon_fire', 'weapon_runeblade', 'weapon_dragon'
    ];
    for (const wid of weaponSpriteIds) {
      sprites[wid] = buildWeaponSprite(wid);
    }
  }

  function get(name) {
    return sprites[name];
  }

  return { init, get };
})();

// Pixel-Art Sprite Generator (Offscreen Canvas Caching)
(function (global) {
  'use strict';

  const PALETTE = {
    '.': null,
    // Turtle & Astronaut
    'g': '#3ec74b', // turtle green
    'G': '#248f30', // turtle dark green
    'r': '#ef233c', // ninja bandana red
    'R': '#a41326', // dark red
    'w': '#f8fafc', // astronaut white
    's': '#cbd5e1', // suit shadow
    'c': '#38e8ff', // visor/cyan accent
    'C': '#0284c7', // deep cyan
    'b': '#94f2ff', // helmet glass rim
    'h': '#ffffff', // pure white shine
    'k': '#1e293b', // dark outline / eyes
    '0': '#0b1020', // black
    'm': '#7c4d25', // shell brown
    'M': '#523015', // shell dark
    'y': '#ffd43b', // gold / star / blaster
    'Y': '#f59f00', // deep gold
    'o': '#ff7b00', // orange / fire
    // Schnauzer
    'd': '#6c757d', // schnauzer grey
    'D': '#495057', // schnauzer dark grey
    'l': '#e9ecef', // schnauzer beard/brows light
    'n': '#ff6b6b', // dog collar / tongue
    // Monsters
    'p': '#b5179e', // alien magenta
    'P': '#7209b7', // alien purple
    'v': '#80ed99', // slime neon green
    'V': '#38b000', // slime dark green
    'a': '#ff4d6d', // crab red
    'A': '#b5173d', // crab dark red
    't': '#8d6e63', // meteor brown
    'T': '#4e342e'  // meteor dark
  };

  function buildSprite(rows, scale = 2) {
    const height = rows.length;
    const width = rows[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < height; y++) {
      const row = rows[y];
      for (let x = 0; x < width; x++) {
        const ch = row[x];
        const color = PALETTE[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return canvas;
  }

  // 16x18 Ninja Turtle Astronaut (facing right)
  const TURTLE_IDLE = [
    '....bbbbbbbb....',
    '..bbhhhhhhhhbb..',
    '.bh..GGGGGG..bh.',
    '.b..GggggggG..b.',
    'rr..rrrrrrrr..b.',
    'R..Gggkgggkgg.b.',
    '.b..gggggggg..b.',
    '..bbbbbbbbbbbb..',
    '..mMwwwwwwwwCC..',
    '.mMMwccccccwyyc.',
    '.mMMwwwwwwww00..',
    '.mM.wwwwwwww....',
    '..M.ssssssss....',
    '....www..www....',
    '....CC....CC....',
    '....kk....kk....'
  ];

  const TURTLE_RUN1 = [
    '....bbbbbbbb....',
    '..bbhhhhhhhhbb..',
    '.bh..GGGGGG..bh.',
    '.b..GggggggG..b.',
    'rr..rrrrrrrr..b.',
    'R..Gggkgggkgg.b.',
    '.b..gggggggg..b.',
    '..bbbbbbbbbbbb..',
    '.mM.wwwwwwwwCC..',
    'mMM.wccccccwyyc.',
    'mMM.wwwwwwww00..',
    '.mM.wwwwwwww....',
    '..M.ssssssss....',
    '...www....www...',
    '..CC........CC..',
    '..kk........kk..'
  ];

  const TURTLE_RUN2 = [
    '....bbbbbbbb....',
    '..bbhhhhhhhhbb..',
    '.bh..GGGGGG..bh.',
    '.b..GggggggG..b.',
    'rr..rrrrrrrr..b.',
    'R..Gggkgggkgg.b.',
    '.b..gggggggg..b.',
    '..bbbbbbbbbbbb..',
    '..mMwwwwwwwwCC..',
    '.mMMwccccccwyyc.',
    '.mMMwwwwwwww00..',
    '..mMwwwwwwww....',
    '....ssssssss....',
    '.....ww..ww.....',
    '....CC....CC....',
    '...kk......kk...'
  ];

  const TURTLE_JUMP = [
    '....bbbbbbbb....',
    '..bbhhhhhhhhbb..',
    '.bh..GGGGGG..bh.',
    '.b..GggggggG..b.',
    'rrr.rrrrrrrr..b.',
    'R..Gggkgggkgg.b.',
    '.b..gggggggg..b.',
    '..bbbbbbbbbbbb..',
    '.mMwwwwwwwwCCC..',
    'mMMwccccccwyyc..',
    'mMMwwwwwwww00...',
    '.mM.ssssssss....',
    '..www......www..',
    '..CC........CC..',
    '..kk........kk..',
    '................'
  ];

  const TURTLE_DUCK = [
    '................',
    '................',
    '....bbbbbbbb....',
    '..bbhhhhhhhhbb..',
    '.bh..GGGGGG..bh.',
    'rr..rrrrrrrr..b.',
    'R..Gggkgggkgg.b.',
    '..bbbbbbbbbbbb..',
    '.mMMwwwwwwwwCC..',
    'mMMMwccccccwyyc.',
    'mMMMwwwwwwww00..',
    '.mMMssssssss....',
    '...CCww..wwCC...',
    '...kk......kk...',
    '................',
    '................'
  ];

  // 14x12 Space Schnauzer (facing right)
  const DOG_IDLE = [
    '...bbbbbbbb...',
    '..bhDDDDDDhb..',
    '.b.ddllkllkdb.',
    '.b.ddddlllllb.',
    '.b..ddllllll..',
    '..bbbbbbbbbb..',
    '..occcccccn...',
    '.dDdddddddd...',
    '.d.dddddddd...',
    '...dd....dd...',
    '...CC....CC...',
    '...kk....kk...'
  ];

  const DOG_RUN1 = [
    '...bbbbbbbb...',
    '..bhDDDDDDhb..',
    '.b.ddllkllkdb.',
    '.b.ddddlllllb.',
    '.b..ddllllll..',
    '..bbbbbbbbbb..',
    '..occcccccn...',
    '.dDdddddddd...',
    '...dddddddd...',
    '..dd......dd..',
    '.CC........CC.',
    '.kk........kk.'
  ];

  const DOG_RUN2 = [
    '...bbbbbbbb...',
    '..bhDDDDDDhb..',
    '.b.ddllkllkdb.',
    '.b.ddddlllllb.',
    '.b..ddllllll..',
    '..bbbbbbbbbb..',
    '..occcccccn...',
    'dD.dddddddd...',
    '...dddddddd...',
    '....dd..dd....',
    '...CC....CC...',
    '...kk....kk...'
  ];

  const DOG_BARK = [
    '...bbbbbbbb...',
    '..bhDDDDDDhb..',
    '.b.ddllkllkdb.',
    '.b.ddddllnllb.',
    '.b..ddllrrrl..',
    '..bbbbbbbbbb..',
    '..occcccccn...',
    '.dDdddddddd...',
    '...dddddddd...',
    '..dd......dd..',
    '..CC......CC..',
    '..kk......kk..'
  ];

  // Crater Slime (14x12)
  const SLIME_1 = [
    '....VVVVVV....',
    '..VVvvvvvvVV..',
    '.VvvvvvvvvvvV.',
    '.VvvkkvvkkvvV.',
    'VvvvwhvvwhvvvV',
    'VvvvvvvvvvvvvV',
    'VvvvPvvvvPvvvV',
    'VvvvvPPPPvvvvV',
    'VVvvvvvvvvvvVV',
    '.VVVVVVVVVVVV.',
    '..VV..VV..VV..',
    '..............'
  ];

  const SLIME_2 = [
    '..............',
    '....VVVVVV....',
    '..VVvvvvvvVV..',
    '.VvvkkvvkkvvV.',
    'VvvvwhvvwhvvvV',
    'VvvvvvvvvvvvvV',
    'VvvvPvvvvPvvvV',
    'VvvvvPPPPvvvvV',
    'VVvvvvvvvvvvVV',
    'VVVVVVVVVVVVVV',
    '.VV...VV...VV.',
    '..............'
  ];

  // Martian Crab (16x14)
  const CRAB_1 = [
    '..aa........aa..',
    '.aAAa......aAAa.',
    '.aAA..aaaa..AAa.',
    '..a..aAAAAa..a..',
    '....aAAaaAAa....',
    '...aAwhAAwhAa...',
    '..aAAkkAAkkAAa..',
    '..aAAAAAAAAAAa..',
    '..aAAaaaaaaAAa..',
    '...aAAAAAAAAa...',
    '..aa..a..a..aa..',
    '.aA...a..a...Aa.',
    '.A............A.',
    '................'
  ];

  const CRAB_2 = [
    '...aa......aa...',
    '..aAAa....aAAa..',
    '..aAA.aaaa.AAa..',
    '...a.aAAAAa.a...',
    '....aAAaaAAa....',
    '...aAwhAAwhAa...',
    '..aAAkkAAkkAAa..',
    '..aAAAAAAAAAAa..',
    '..aAAaaaaaaAAa..',
    '...aAAAAAAAAa...',
    '...aa.a..a.aa...',
    '..aA..a..a..Aa..',
    '..A..........A..',
    '................'
  ];

  // Cosmic Bat / Alien Drone (16x12)
  const BAT_1 = [
    'pp............pp',
    'pPp...PPPP...pPp',
    'pPPp.PppppP.pPPp',
    '.pPPPpwhwhpPPPp.',
    '..pPPpkkkkpPPp..',
    '...pPppppppPp...',
    '....PppyyppP....',
    '....PppppppP....',
    '.....PP..PP.....',
    '....pp....pp....',
    '................',
    '................'
  ];

  const BAT_2 = [
    '................',
    '......PPPP......',
    '..pp.PppppP.pp..',
    '.pPPpPwhwhPpPPp.',
    'pPPPppkkkkppPPPp',
    'pPp..pppppp..pPp',
    '.p...ppyypp...p.',
    '....PppppppP....',
    '.....PP..PP.....',
    '.....p....p.....',
    '................',
    '................'
  ];

  // Boss: Rey Cometa-X (24x24)
  const BOSS_1 = [
    '......yy....yy....yy....',
    '......yY....yY....yY....',
    '.....yyyyyyyyyyyyyyyy...',
    '....yYYYYYYYYYYYYYYYYy..',
    '...PPPPPPPPPPPPPPPPPPPP.',
    '..PPppppppppppppppppppPP',
    '..PppcccccccccccccccppPP',
    '.PppcckkccccccckkcccppP.',
    '.PppcwhkccccccwhkcccppP.',
    '.PppccccccccccccccccppP.',
    '.PpppPPppppppppppPPpppP.',
    '..PppPPyyyyyyyyyyPPppP..',
    '..PPPPpooooooooopPPPP...',
    '.PPPppoooooooooooppPPP..',
    'PPpppooooyyyyyyoooopppPP',
    'PpppooooyYYYYYYyoooopppP',
    'Ppp.oooooyyyyyyoooo.pppP',
    'PP..PPPPooooooooPPPP..PP',
    '....PPPppppppppppPPP....',
    '....PPpPP......PPpPP....',
    '...PPPP..........PPPP...',
    '...CCC............CCC...',
    '..CCCC............CCCC..',
    '........................'
  ];

  // Meteor (14x14)
  const METEOR = [
    '....TTTTTT....',
    '..TTttttttTT..',
    '.TttTTTTttttT.',
    'TttTTtttttTTtT',
    'TttttttTttttTT',
    'TttTttttttTttT',
    'TttttTTttttttT',
    'TtttttTTtttttT',
    '.TtttTtttttTT.',
    '.TTttttTtttTT.',
    '..TTttttttTT..',
    '...TTTTTTTT...',
    '....oo..oo....',
    '..............'
  ];

  // Comet Head (14x14)
  const COMET = [
    '....bbbbbb....',
    '..bbccccccbb..',
    '.bcccCChhcccb.',
    'bccCChhhhhcccb',
    'bcCChhhwwwhccb',
    'bcChhhwwwwhccb',
    'bcChhwwCCwwccb',
    'bccChhCCCCcccb',
    '.bccCCCCCCccb.',
    '.bbCCCCCCCCbb.',
    '..bbccccccbb..',
    '...bbbbbbbb...',
    '..............',
    '..............'
  ];

  // Star Collectible (12x12)
  const STAR_1 = [
    '.....yy.....',
    '.....yy.....',
    '....yYYy....',
    'yyyyyYYyyyyy',
    '.yYYyYYyYYy.',
    '..yYYkYkYy..',
    '..yYYYYYYy..',
    '..yYYyyYYy..',
    '.yYYy..yYYy.',
    '.yYy....yYy.',
    '.yy......yy.',
    '............'
  ];

  const STAR_2 = [
    '.....hh.....',
    '.....yy.....',
    '....yyyy....',
    '.yyyyyyyyyy.',
    '..yYYyYYYy..',
    '...yYkYkY...',
    '...yYYYYy...',
    '...yYyyYy...',
    '..yYy..yYy..',
    '..yy....yy..',
    '............',
    '............'
  ];

  // Power-ups (12x12)
  const PWR_LASER = [
    '..cccccccc..',
    '.cCCCCCCCCc.',
    'cCCyyyyyyCCc',
    'cCyYYYYYYyCc',
    'cCCyyccyyCCc',
    'cCCCCccCCCCc',
    'cCCccccccCCc',
    'cCCcwwwwcCCc',
    '.cCCCCCCCCc.',
    '..cccccccc..',
    '............',
    '............'
  ];

  const PWR_SHIELD = [
    '...bbbbbb...',
    '..bvvvvvvb..',
    '.bvvhhhvvvb.',
    'bvvhvvvvvvvb',
    'bvvhvvVVvvvb',
    'bvvvVVVVvvvb',
    'bvvvvVVvvvvb',
    '.bvvvvvvvvb.',
    '..bvvvvvvb..',
    '...bbbbbb...',
    '............',
    '............'
  ];

  const PWR_HEART = [
    '.aaa....aaa.',
    'aAAaa..aaAAa',
    'aAhhAaaAAAAa',
    'aAhAAAAAAAAa',
    'aAAAAAAAAAAa',
    '.aAAAAAAAAa.',
    '..aAAAAAAa..',
    '...aAAAAa...',
    '....aAAa....',
    '.....aa.....',
    '............',
    '............'
  ];

  const PWR_BONE = [
    '.ww......ww.',
    'wllw....wllw',
    '.wllwwwwllw.',
    '..wllllllw..',
    '.wllwwwwllw.',
    'wllw....wllw',
    '.ww......ww.',
    '............',
    '............',
    '............',
    '............',
    '............'
  ];

  const Sprites = {
    turtle: {
      idle: buildSprite(TURTLE_IDLE, 2),
      run1: buildSprite(TURTLE_RUN1, 2),
      run2: buildSprite(TURTLE_RUN2, 2),
      jump: buildSprite(TURTLE_JUMP, 2),
      duck: buildSprite(TURTLE_DUCK, 2)
    },
    dog: {
      idle: buildSprite(DOG_IDLE, 2),
      run1: buildSprite(DOG_RUN1, 2),
      run2: buildSprite(DOG_RUN2, 2),
      bark: buildSprite(DOG_BARK, 2)
    },
    enemies: {
      slime: [buildSprite(SLIME_1, 2), buildSprite(SLIME_2, 2)],
      crab: [buildSprite(CRAB_1, 2), buildSprite(CRAB_2, 2)],
      bat: [buildSprite(BAT_1, 2), buildSprite(BAT_2, 2)],
      boss: [buildSprite(BOSS_1, 2), buildSprite(BOSS_1, 2)]
    },
    meteor: buildSprite(METEOR, 2),
    comet: buildSprite(COMET, 2),
    star: [buildSprite(STAR_1, 2), buildSprite(STAR_2, 2)],
    powerups: {
      laser: buildSprite(PWR_LASER, 2),
      shield: buildSprite(PWR_SHIELD, 2),
      heart: buildSprite(PWR_HEART, 2),
      bark: buildSprite(PWR_BONE, 2)
    }
  };

  global.GameSprites = Sprites;
})(window);

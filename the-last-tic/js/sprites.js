(function (global) {
  'use strict';

  // Rich 16-bit Cozy Winter Storybook Palette (harmonized multi-tone ramps)
  const PAL = {
    '.': null,
    // Deep twilight outlines & dark tones
    'K': '#090d1e',
    'k': '#17203d',
    // Warm skin & expressive face
    'S': '#fde4c8',
    's': '#e6b78e',
    'u': '#c48a62',
    'P': '#f47b9f', // rosy winter cheek / cat ear pink
    'E': '#12182b', // eye iris/pupil
    'e': '#ffffff', // crisp specular eye catchlight / pure glint
    // Chestnut hair (Mila & Kevin)
    'H': '#844b2b',
    'h': '#59301a',
    'q': '#381c0f',
    // Silver hair & snow white
    'W': '#eef4ff',
    'w': '#b8cae6',
    'a': '#778db3',
    // Festive crimson (beret, scarf, Clara dress, quilt, collar)
    'L': '#ff7482',
    'R': '#d63644',
    'r': '#941c2c',
    'z': '#5c0f1d',
    // Winter navy coat (Mila)
    'U': '#3d66cc',
    'B': '#224296',
    'b': '#152a63',
    'N': '#0f1b42',
    // Teal parka (Kevin)
    'C': '#5eead4',
    'T': '#139487',
    't': '#0b5e59',
    'y': '#073c3b',
    // Brass, gold, amber, flame
    'Y': '#fff5bf',
    'G': '#ffd659',
    'O': '#f59e0b',
    'g': '#b5630a',
    // Ice, goggle glass, frost glow
    'I': '#bae6fd',
    'i': '#38bdf8',
    'j': '#0284c7',
    // Oak wood & leather boots
    'X': '#ab6f40',
    'D': '#7a4726',
    'd': '#4c2a15',
    'x': '#2d170c',
    // Warm cream fur, apron, pillows, cookie frosting
    'M': '#fff6dc',
    'm': '#e3cfa5',
    // Felix midnight-black cat fur
    'F': '#2f3b61',
    'f': '#18203a',
    'c': '#0d1226',
    // Shadow of Time cloak
    'V': '#31427a',
    'v': '#1a244a',
    'n': '#0d132c',
    // Cozy portrait backdrops
    '1': '#1a274f',
    '2': '#121b3b',
    '3': '#2c1c18',
    '4': '#1f1312',
    '5': '#3b241c',
    '6': '#261816',
    '7': '#162847',
    '8': '#0f1c36'
  };

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.mozImageSmoothingEnabled = false;
    ctx.webkitImageSmoothingEnabled = false;
    ctx.msImageSmoothingEnabled = false;
    return { c, ctx };
  }

  function buildFromGrid(rows, extraPal) {
    const h = rows.length;
    const w = rows[0].length;
    const { c, ctx } = makeCanvas(w, h);
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[x];
        const col = (extraPal && extraPal[ch]) || PAL[ch];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    return c;
  }

  function flipHorizontal(canvas) {
    const { c, ctx } = makeCanvas(canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(canvas, 0, 0);
    return c;
  }

  // =========================================================================
  // MILA (24x32) — 14-year-old Clockmaker with Red Beret, Brass Goggles,
  // Flowing Crimson Scarf, Fur-Trimmed Navy Coat & Winter Boots
  // =========================================================================
  const MILA_HEAD_OPEN = [
    '..........KK............',
    '.......KKKRRKKK.........',
    '.....KKRLLRRRRRKK.......',
    '....KRLLRRRRRRRRRK......',
    '...KRRRRRRRRRRRRrrK.....',
    '...KGGGGGGKGGGGGGGK.....',
    '..KGgIIeIGKGgIIeIGK.....',
    '..KGgiijIGKGgiijIGK.....',
    '...KHHHhhhHSSShhhK......',
    '...KHHhhSSSSSSSHhK......',
    '...KHHhSSeESSeESSK......',
    '...KHHhSSEESSEESSK......',
    '...KhhSSPSSSSSPSSK......',
    '....KhqSSsSSSSSSK.......',
    '.....KKssssssssKK.......'
  ];

  const MILA_HEAD_BLINK = [
    '..........KK............',
    '.......KKKRRKKK.........',
    '.....KKRLLRRRRRKK.......',
    '....KRLLRRRRRRRRRK......',
    '...KRRRRRRRRRRRRrrK.....',
    '...KGGGGGGKGGGGGGGK.....',
    '..KGgIIeIGKGgIIeIGK.....',
    '..KGgiijIGKGgiijIGK.....',
    '...KHHHhhhHSSShhhK......',
    '...KHHhhSSSSSSSHhK......',
    '...KHHhSSSSSSSSSSK......',
    '...KHHhSSKKSSKKSSK......',
    '...KhhSSPSSSSSPSSK......',
    '....KhqSSsSSSSSSK.......',
    '.....KKssssssssKK.......'
  ];

  const MILA_FRAMES = {
    idle0: [
      '........................',
      ...MILA_HEAD_OPEN,
      '....KKRLLRRRRRRKK.......',
      '..KKRRLLRRRRRRRRrK......',
      '.KRrrKUBBBBBBBBBUK......',
      '.KrrKUBBGBBBBBGBBK......',
      '..KKKUBBBBBBBBBBBK......',
      '....KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBbK......',
      '....KRrKBBBBBBBBbK......',
      '....KrrKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle1: [
      '........................',
      '........................',
      ...MILA_HEAD_OPEN.slice(0, 14),
      '...KKRLLRRRRRRRKK.......',
      '.KKRRRLLRRRRRRRRrK......',
      'KRrrKUBBBBBBBBBBUK......',
      '.KK.KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBBK......',
      '....KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBbK......',
      '....KRrKBBBBBBBBbK......',
      '....KrrKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle2: [
      '........................',
      ...MILA_HEAD_OPEN,
      '....KKRLLRRRRRRKK.......',
      '...KRRLLRRRRRRRRrK......',
      '..KRrKUBBBBBBBBBUK......',
      '..KrrKUBBGBBBBBGBK......',
      '...KKKUBBBBBBBBBBK......',
      '....KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBbK......',
      '....KRrKBBBBBBBBbK......',
      '....KrrKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle3: [
      '........................',
      '........................',
      ...MILA_HEAD_BLINK.slice(0, 14),
      '....KKRLLRRRRRRKK.......',
      '..KKRRLLRRRRRRRRrK......',
      '.KRrrKUBBBBBBBBBUK......',
      '.KrrKUBBGBBBBBGBBK......',
      '..KKKUBBBBBBBBBBBK......',
      '....KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBbK......',
      '....KRrKBBBBBBBBbK......',
      '....KrrKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    run0: [
      ...MILA_HEAD_OPEN,
      '.KKKKRLLRRRRRRRKK.......',
      'KRLLRRRRRRRRRRRRrK......',
      'KrrrKKUBBBBBBBBBUK......',
      '.KKK.KUBBGBBBBBGRK......',
      '.....KUBBBBBBBBRrK......',
      '....KUBBGBBBBBbKK.......',
      '....KUBBBBBBBBbK........',
      '....KMMMMMMMMMMK........',
      '....KmmmmmmmmmmK........',
      '....KNNNK..KNNNK........',
      '...KNNNK....KNNNK.......',
      '..KMMMK......KMMMK......',
      '..KDDDK......KDDDK......',
      '..KdddK......KdddK......',
      '..KKKKK......KKKKK......',
      '........................'
    ],
    run1: [
      '........................',
      ...MILA_HEAD_OPEN,
      'KKK.KKRLLRRRRRRKK.......',
      'KRLRRRRRRRRRRRRRrK......',
      '.KrrrKUBBBBBBBBBUK......',
      '..KK.KUBBGBBBBBGBK......',
      '.....KUBBBBRRBBBBK......',
      '.....KUBBBRrrBBBBK......',
      '.....KUBBBBBBBBBbK......',
      '.....KMMMMMMMMMMMK......',
      '.....KmmmmmmmmmmmK......',
      '......KNNNK.KNNNK.......',
      '......KMMMK.KNNNK.......',
      '......KDDDK.KMMMK.......',
      '......KdddK.KDDDK.......',
      '......KKKKK.KdddK.......',
      '............KKKKK.......'
    ],
    run2: [
      '........................',
      '........................',
      ...MILA_HEAD_OPEN.slice(0, 14),
      '.KK.KKRLLRRRRRRKK.......',
      'KRRKRRRRRRRRRRRRrK......',
      'KrrKKUBBBBBBBBBBUK......',
      '.KK.KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBBK......',
      '....KRRKBBBBBBBBbK......',
      '....KrrKBBBBBBBBbK......',
      '.....KKKMMMMMMMMMK......',
      '.......KmmmmmmmmmK......',
      '......KNNNK.KNNNK.......',
      '.....KMMMK..KNNNK.......',
      '.....KDDDK..KMMMK.......',
      '.....KdddK..KDDDK.......',
      '.....KKKKK..KdddK.......',
      '............KKKKK.......'
    ],
    run3: [
      ...MILA_HEAD_OPEN,
      '.KKKKRLLRRRRRRRKK.......',
      'KRLLRRRRRRRRRRRRrK......',
      'KrrrKKUBBBBBBBBBUK......',
      '.KKK.KUBBGBBBBBGBK......',
      '....KRrKBBBBBBBBBK......',
      '....KrrKBBBBBBBBbK......',
      '.....KKKBBBBBBBBbK......',
      '.......KMMMMMMMMMK......',
      '.......KmmmmmmmmmK......',
      '.....KNNNK..KNNNK.......',
      '....KNNNK....KNNNK......',
      '...KMMMK......KMMMK.....',
      '...KDDDK......KDDDK.....',
      '...KdddK......KdddK.....',
      '...KKKKK......KKKKK.....',
      '........................'
    ],
    run4: [
      '........................',
      ...MILA_HEAD_OPEN,
      'KKK.KKRLLRRRRRRKK.......',
      'KRLRRRRRRRRRRRRRrK......',
      '.KrrrKUBBBBBBBBBUK......',
      '..KK.KUBBGBBBBBGBK......',
      '.....KUBBBBRRBBBBK......',
      '.....KUBBBRrrBBBBK......',
      '.....KUBBBBBBBBBbK......',
      '.....KMMMMMMMMMMMK......',
      '.....KmmmmmmmmmmmK......',
      '......KNNNK.KNNNK.......',
      '......KNNNK.KMMMK.......',
      '......KMMMK.KDDDK.......',
      '......KDDDK.KdddK.......',
      '......KdddK.KKKKK.......',
      '......KKKKK.............'
    ],
    run5: [
      '........................',
      '........................',
      ...MILA_HEAD_OPEN.slice(0, 14),
      '.KK.KKRLLRRRRRRKK.......',
      'KRRKRRRRRRRRRRRRrK......',
      'KrrKKUBBBBBBBBBBUK......',
      '.KK.KUBBGBBBBBGBBK......',
      '....KUBBBBBBBBBBRK......',
      '....KUBBBBBBBBBRrK......',
      '....KUBBBBBBBBBKK.......',
      '....KMMMMMMMMMMK........',
      '....KmmmmmmmmmmK........',
      '......KNNNK.KNNNK.......',
      '......KNNNK..KMMMK......',
      '......KMMMK..KDDDK......',
      '......KDDDK..KdddK......',
      '......KdddK..KKKKK......',
      '......KKKKK.............'
    ],
    jump_up: [
      ...MILA_HEAD_OPEN,
      '....KKRLLRRRRRRKK.KK....',
      '..KKRRLLRRRRRRRRRKRRK...',
      '.KRrrKUBBBBBBBBBBKrrK...',
      '.KrrKUBBGBBBBBGBBKKK....',
      '..KKKUBBBBBBBBBBBK......',
      '....KUBBGBBBBBGBbK......',
      '...KUBBBBBBBBBBBbK......',
      '...KMMMMMMMMMMMMMK......',
      '...KmmmmmmmmmmmmmK......',
      '....KNNNK...KNNNK.......',
      '...KMMMK.....KMMMK......',
      '...KDDDK.....KDDDK......',
      '...KdddK.....KdddK......',
      '...KKKKK.....KKKKK......',
      '........................',
      '........................'
    ],
    jump_fall: [
      '.KKK....................',
      'KRLLKK.KKKRRKKK.........',
      'KrrrKKRLLRRRRRRKK.......',
      '.KKKRLLRRRRRRRRRRK......',
      '...KRRRRRRRRRRRRrrK.....',
      '...KGGGGGGKGGGGGGGK.....',
      '..KGgIIeIGKGgIIeIGK.....',
      '..KGgiijIGKGgiijIGK.....',
      '...KHHHhhhHSSShhhK......',
      '...KHHhhSSSSSSSHhK......',
      '...KHHhSSeESSeESSK......',
      '...KHHhSSEESSEESSK......',
      '...KhhSSPSSSSSPSSK......',
      '....KhqSSsSSSSSSK.......',
      '....KKRLLRRRRRRKK.......',
      '..KKKUBBBBBBBBBBUKKK....',
      '.KRRKUBBGBBBBBGBBKRRK...',
      '.KrrKUBBBBBBBBBBBKrrK...',
      '..KKKUBBGBBBBBGBbKKK....',
      '...KUBBBBBBBBBBBBbK.....',
      '...KMMMMMMMMMMMMMMK.....',
      '...KmmmmmmmmmmmmmmK.....',
      '.....KNNNK..KNNNK.......',
      '.....KNNNK..KNNNK.......',
      '.....KMMMK..KMMMK.......',
      '.....KDDDK..KDDDK.......',
      '.....KdddK..KdddK.......',
      '.....KKKKK..KKKKK.......',
      '........................',
      '........................',
      '........................',
      '........................'
    ],
    crouch: [
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '..........KK............',
      '.......KKKRRKKK.........',
      '.....KKRLLRRRRRKK.......',
      '....KRLLRRRRRRRRRK......',
      '...KRRRRRRRRRRRRrrK.....',
      '...KGGGGGGKGGGGGGGK.....',
      '..KGgIIeIGKGgIIeIGK.....',
      '..KGgiijIGKGgiijIGK.....',
      '...KHHHhhhHSSShhhK......',
      '...KHHhhSSSSSSSHhK......',
      '...KHHhSSeESSeESSK......',
      '...KHHhSSEESSEESSK......',
      '...KhhSSPSSSSSPSSK......',
      '..KKRLLRRRRRRRRRRKK.....',
      '.KRrrUBBBBBBBBBBUrrK....',
      '.KrrKUBBGBBBBBGBBKK.....',
      '..KKKUBBBBBBBBBBBbK.....',
      '....KMMMMMMMMMMMMMK.....',
      '....KmmmmmmmmmmmmmK.....',
      '....KDDDK....KDDDK......',
      '....KdddK....KdddK......',
      '....KKKKK....KKKKK......',
      '........................'
    ]
  };

  // =========================================================================
  // FELIX THE MAGICAL CAT (20x16) — Fluffy Black Tuxedo Cat with Red Collar,
  // Gold Bell, Expressive Golden Eyes, Swishing Tail, Run & Jump Cycles
  // =========================================================================
  const FELIX_FRAMES = {
    idle0: [
      '...........KK...KK..',
      '..........KFPK.KPFK.',
      '..KK......KFFPKPFFK.',
      '.KFFK....KFFFFFFFFFK',
      'KFFfK....KFFGeFFGeFK',
      'KFFfK....KFFGOFFGOFK',
      '.KFFK...KFFFFFPFFFFK',
      '..KFFKK.KFFFffffFFFK',
      '...KFFFKKKRRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFFFFFFFFFFffK.',
      '....KFFFfffffffFFfK.',
      '....KFFfK.KFFfK.KfK.',
      '....KWWWK.KWWWK.KWK.',
      '....KKKKK.KKKKK.KKK.'
    ],
    idle1: [
      '....................',
      '...KK......KK...KK..',
      '..KFFK....KFPK.KPFK.',
      '.KFFfK....KFFPKPFFK.',
      '.KFFfK...KFFFFFFFFFK',
      '..KFFK...KFFGeFFGeFK',
      '..KFFK...KFFGOFFGOFK',
      '...KFFKKKFFFFFPFFFFK',
      '....KFFFFFFFffffFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFFfffffffFFfK.',
      '....KFFfK.KFFfK.KfK.',
      '....KWWWK.KWWWK.KWK.',
      '....KKKKK.KKKKK.KKK.'
    ],
    idle2: [
      '...........KK...KK..',
      '.KK.......KFPK.KPFK.',
      'KFFK......KFFPKPFFK.',
      'KFFfK....KFFFFFFFFFK',
      '.KFFK....KFFGeFFGeFK',
      '..KFFK...KFFGOFFGOFK',
      '..KFFK..KFFFFFPFFFFK',
      '...KFFKKKFFFffffFFFK',
      '...KFFFFFFRRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFFFFFFFFFFffK.',
      '....KFFFfffffffFFfK.',
      '....KFFfK.KFFfK.KfK.',
      '....KWWWK.KWWWK.KWK.',
      '....KKKKK.KKKKK.KKK.'
    ],
    idle3: [
      '....................',
      '..KK.......KK...KK..',
      '.KFFK.....KFPK.KPFK.',
      'KFFfK.....KFFPKPFFK.',
      'KFFfK....KFFFFFFFFFK',
      '.KFFK....KFFFFFFFFFK',
      '..KFFK...KFFOOFFOOFK',
      '...KFFKKKFFFFFPFFFFK',
      '....KFFFFFFFffffFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFFfffffffFFfK.',
      '....KFFfK.KFFfK.KfK.',
      '....KWWWK.KWWWK.KWK.',
      '....KKKKK.KKKKK.KKK.'
    ],
    run0: [
      '....................',
      '...........KK...KK..',
      '..........KFPK.KPFK.',
      '..........KFFPKPFFK.',
      'KKKK.....KFFFFFFFFFK',
      'KFFFKK...KFFGeFFGeFK',
      '.KKFFFKK.KFFGOFFGOFK',
      '...KFFFFKKFFFFPFFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '...KFFFFFFFFWWWFFFK.',
      '..KFFffFFFFFFFFFffK.',
      '.KFFfK..KKKKKK..KFFK',
      '.KWWK............KWK',
      '.KKK..............KK',
      '....................'
    ],
    run1: [
      '...........KK...KK..',
      '..........KFPK.KPFK.',
      '..........KFFPKPFFK.',
      '.KKKK....KFFFFFFFFFK',
      'KFFFFKK..KFFGeFFGeFK',
      '.KKFFFFKKKFFGOFFGOFK',
      '...KFFFFFFFFFFPFFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFFfffffffFFfK.',
      '.....KFFfK...KFFfK..',
      '......KWWK...KWWK...',
      '......KKKK...KKKK...',
      '....................',
      '....................'
    ],
    run2: [
      '....................',
      '....................',
      '...........KK...KK..',
      '..........KFPK.KPFK.',
      'KKK.......KFFPKPFFK.',
      'KFFKK....KFFFFFFFFFK',
      '.KFFFKK..KFFGeFFGeFK',
      '..KFFFFKKKFFGOFFGOFK',
      '...KFFFFFFFFFFPFFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '...KFFFFFFFFWWWFFFK.',
      '..KFFfK.KKKKKK.KFFfK',
      '..KWWK..........KWWK',
      '..KKKK..........KKKK',
      '....................'
    ],
    run3: [
      '....................',
      '...........KK...KK..',
      '..........KFPK.KPFK.',
      '.KKK......KFFPKPFFK.',
      'KFFFKK...KFFFFFFFFFK',
      '.KFFFFKK.KFFGeFFGeFK',
      '..KFFFFFKKFFGOFFGOFK',
      '...KFFFFFFFFFFPFFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '....KFFfKK...KKFFfK.',
      '.....KWWK.....KWWK..',
      '.....KKKK.....KKKK..',
      '....................',
      '....................'
    ],
    jump_up: [
      '............KK...KK.',
      '...........KFPK.KPFK',
      '...........KFFPKPFFK',
      '..........KFFFFFFFFK',
      '..........KFFGeFFGeK',
      '.........KFFFGOFFGOK',
      '.KK......KFFFFPFFFFK',
      'KFFK....KFFFFRRRRRK.',
      'KFFfK..KFFFFFWWGWWK.',
      '.KFFfKKFFFFFFFWWWK..',
      '..KFFFFFFFFFFFffK...',
      '..KFFfK..KKKKKK.....',
      '.KFFfK..............',
      '.KWWK...............',
      '.KKKK...............',
      '....................'
    ],
    jump_fall: [
      '.KK.................',
      'KFFK.......KK...KK..',
      'KFFfK.....KFPK.KPFK.',
      '.KFFfK....KFFPKPFFK.',
      '..KFFfK..KFFFFFFFFFK',
      '...KFFFKKKFFGeFFGeFK',
      '....KFFFFKFFGOFFGOFK',
      '....KFFFFFFFFFPFFFFK',
      '....KFFFFFFRRRRRRRK.',
      '....KFFFFFFWWGWWFFK.',
      '....KFFFFFFFWWWFFFK.',
      '...KFFfK....KK.KFFfK',
      '..KFFfK........KFFfK',
      '..KWWK..........KWWK',
      '..KKKK..........KKKK',
      '....................'
    ]
  };

  // =========================================================================
  // KEVIN (24x32) — Home-Alone Kid Left Behind on Family Trip, Teal Parka
  // & Bright Golden Scarf
  // =========================================================================
  const KEVIN_HEAD_OPEN = [
    '.........KKKK...........',
    '........KWWWWK..........',
    '.......KWWwwWWK.........',
    '......KCCCCCCCCK........',
    '.....KCCttttttCCK.......',
    '....KTTTTTTTTTTTTK......',
    '....KCCCTTTTTTCCCK......',
    '...KHHHHSSSSSSHHHHK.....',
    '...KHHhhSSSSSSShHHK.....',
    '...KHHhSSeESSeESSHK.....',
    '...KHHhSSEESSEESSHK.....',
    '...KhhSSPSSSSSPSSHk.....',
    '....KhqSSsSSSSSShK......',
    '.....KKssssssssKK.......'
  ];

  const KEVIN_HEAD_BLINK = [
    '.........KKKK...........',
    '........KWWWWK..........',
    '.......KWWwwWWK.........',
    '......KCCCCCCCCK........',
    '.....KCCttttttCCK.......',
    '....KTTTTTTTTTTTTK......',
    '....KCCCTTTTTTCCCK......',
    '...KHHHHSSSSSSHHHHK.....',
    '...KHHhhSSSSSSShHHK.....',
    '...KHHhSSSSSSSSSSHK.....',
    '...KHHhSSKKSSKKSSHK.....',
    '...KhhSSPSSSSSPSSHk.....',
    '....KhqSSsSSSSSShK......',
    '.....KKssssssssKK.......'
  ];

  const KEVIN_FRAMES = {
    idle0: [
      '........................',
      '........................',
      ...KEVIN_HEAD_OPEN,
      '....KKYGGGGGGGYKK.......',
      '...KGGYGGGGGGGGOGK......',
      '..KGOOKTTTTTTTTTTK......',
      '..KggKTTCMMMMMCTTK......',
      '...KKKTTTTTTTTTTtK......',
      '....KTTTTGTTTTTTtK......',
      '....KOGKTTTTTTTTtK......',
      '....KggKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle1: [
      '........................',
      '........................',
      '........................',
      ...KEVIN_HEAD_OPEN.slice(0, 13),
      '...KKYGGGGGGGGYKK.......',
      '..KGGYGGGGGGGGGOGK......',
      '.KGOOKTTTTTTTTTTTK......',
      '..KK.KTTCMMMMMCTTK......',
      '.....KTTTTTTTTTTtK......',
      '....KTTTTGTTTTTTtK......',
      '....KOGKTTTTTTTTtK......',
      '....KggKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle2: [
      '........................',
      '........................',
      ...KEVIN_HEAD_OPEN,
      '....KKYGGGGGGGYKK.......',
      '...KGGYGGGGGGGGOGK......',
      '...KGOKTTTTTTTTTTK......',
      '...KggKTTCMMMMMCTK......',
      '....KKKTTTTTTTTTTK......',
      '....KTTTTGTTTTTTtK......',
      '....KOGKTTTTTTTTtK......',
      '....KggKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    idle3: [
      '........................',
      '........................',
      '........................',
      ...KEVIN_HEAD_BLINK.slice(0, 13),
      '....KKYGGGGGGGYKK.......',
      '...KGGYGGGGGGGGOGK......',
      '..KGOOKTTTTTTTTTTK......',
      '..KggKTTCMMMMMCTTK......',
      '...KKKTTTTTTTTTTtK......',
      '....KTTTTGTTTTTTtK......',
      '....KOGKTTTTTTTTtK......',
      '....KggKMMMMMMMMMK......',
      '.....KKKmmmmmmmmmK......',
      '......KNNNKKNNNK........',
      '......KNNNKKNNNK........',
      '......KMMMK.KMMMK.......',
      '......KDDDK.KDDDK.......',
      '......KdddK.KdddK.......',
      '......KKKKKKKKKKK.......'
    ],
    run0: [
      '........................',
      ...KEVIN_HEAD_OPEN,
      '.KKKKYGGGGGGGGYKK.......',
      'KGYGGGGGGGGGGGGOGK......',
      'KgggKKTTTTTTTTTTTK......',
      '.KKK.KTTCMMMMMCTOK......',
      '.....KTTTTTTTTTggK......',
      '....KTTTTGTTTTtKK.......',
      '....KTTTTTTTTTtK........',
      '....KMMMMMMMMMMK........',
      '....KmmmmmmmmmmK........',
      '....KNNNK..KNNNK........',
      '...KNNNK....KNNNK.......',
      '..KMMMK......KMMMK......',
      '..KDDDK......KDDDK......',
      '..KdddK......KdddK......',
      '..KKKKK......KKKKK......',
      '........................'
    ],
    run1: [
      '........................',
      '........................',
      ...KEVIN_HEAD_OPEN,
      'KKK.KKYGGGGGGGYKK.......',
      'KGYGGGGGGGGGGGGOGK......',
      '.KgggKTTTTTTTTTTTK......',
      '..KK.KTTCMMMMMCTTK......',
      '.....KTTTTOOGTTTTK......',
      '.....KTTTTgggTTTTK......',
      '.....KTTTTTTTTTTtK......',
      '.....KMMMMMMMMMMMK......',
      '.....KmmmmmmmmmmmK......',
      '......KNNNK.KNNNK.......',
      '......KMMMK.KNNNK.......',
      '......KDDDK.KMMMK.......',
      '......KdddK.KDDDK.......',
      '......KKKKK.KdddK.......',
      '............KKKKK.......'
    ],
    run2: [
      '........................',
      ...KEVIN_HEAD_OPEN,
      '.KKKKYGGGGGGGGYKK.......',
      'KGYGGGGGGGGGGGGOGK......',
      'KgggKKTTTTTTTTTTTK......',
      '.KKK.KTTCMMMMMCTTK......',
      '....KOGKTTTTTTTTTK......',
      '....KggKTTTTTTTTtK......',
      '.....KKKTTTTTTTTtK......',
      '.......KMMMMMMMMMK......',
      '.......KmmmmmmmmmK......',
      '.....KNNNK..KNNNK.......',
      '....KNNNK....KNNNK......',
      '...KMMMK......KMMMK.....',
      '...KDDDK......KDDDK.....',
      '...KdddK......KdddK.....',
      '...KKKKK......KKKKK.....',
      '........................'
    ],
    run3: [
      '........................',
      '........................',
      ...KEVIN_HEAD_OPEN,
      'KKK.KKYGGGGGGGYKK.......',
      'KGYGGGGGGGGGGGGOGK......',
      '.KgggKTTTTTTTTTTTK......',
      '..KK.KTTCMMMMMCTTK......',
      '.....KTTTTOOGTTTTK......',
      '.....KTTTTgggTTTTK......',
      '.....KTTTTTTTTTTtK......',
      '.....KMMMMMMMMMMMK......',
      '.....KmmmmmmmmmmmK......',
      '......KNNNK.KNNNK.......',
      '......KNNNK.KMMMK.......',
      '......KMMMK.KDDDK.......',
      '......KDDDK.KdddK.......',
      '......KdddK.KKKKK.......',
      '......KKKKK.............'
    ],
    jump_up: [
      '........................',
      ...KEVIN_HEAD_OPEN,
      '....KKYGGGGGGGYKK.KK....',
      '..KKGGYGGGGGGGGOGKOGK...',
      '.KGOOKTTTTTTTTTTTKggK...',
      '.KggKTTCMMMMMCTTKKK.....',
      '..KKKTTTTTTTTTTtK.......',
      '....KTTTTGTTTTTtK.......',
      '...KTTTTTTTTTTTTtK......',
      '...KMMMMMMMMMMMMMK......',
      '...KmmmmmmmmmmmmmK......',
      '....KNNNK...KNNNK.......',
      '...KMMMK.....KMMMK......',
      '...KDDDK.....KDDDK......',
      '...KdddK.....KdddK......',
      '...KKKKK.....KKKKK......',
      '........................',
      '........................'
    ],
    jump_fall: [
      '..KKK...KKKK............',
      '.KGYGKKKWWWWK...........',
      '.KgggKKWWwwWWK..........',
      '..KKKKCCCCCCCCK.........',
      '.....KCCttttttCCK.......',
      '....KTTTTTTTTTTTTK......',
      '....KCCCTTTTTTCCCK......',
      '...KHHHHSSSSSSHHHHK.....',
      '...KHHhhSSSSSSShHHK.....',
      '...KHHhSSeESSeESSHK.....',
      '...KHHhSSEESSEESSHK.....',
      '...KhhSSPSSSSSPSSHk.....',
      '....KhqSSsSSSSSShK......',
      '....KKYGGGGGGGYKK.......',
      '..KKKTTTTTTTTTTTTKKK....',
      '.KOGKTTCMMMMMCTTKOGK....',
      '.KggKTTTTTTTTTTTKggK....',
      '..KKKTTTTGTTTTTtKKK.....',
      '...KTTTTTTTTTTTTtK......',
      '...KMMMMMMMMMMMMMK......',
      '...KmmmmmmmmmmmmmK......',
      '.....KNNNK..KNNNK.......',
      '.....KNNNK..KNNNK.......',
      '.....KMMMK..KMMMK.......',
      '.....KDDDK..KDDDK.......',
      '.....KdddK..KdddK.......',
      '.....KKKKK..KKKKK.......',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................'
    ],
    boost: [
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '........................',
      '.........KKKK...........',
      '........KWWWWK..........',
      '.......KWWwwWWK.........',
      '......KCCCCCCCCK........',
      '.....KCCttttttCCK.......',
      '....KTTTTTTTTTTTTK......',
      '....KCCCTTTTTTCCCK......',
      '...KHHHHSSSSSSHHHHK.....',
      '...KHHhhSSSSSSShHHK.....',
      '...KHHhSSeESSeESSHK.....',
      '...KHHhSSEESSEESSHK.....',
      '...KhhSSPSSSSSPSSHk.....',
      '...KKYGGGGGGGGYKK.......',
      '..KGGYGGGGGGGGGOGK......',
      '..KggKTTTTTTTTTTTK.KK...',
      '...KKKTTCMMMMMCTTKOGOK..',
      '....KTTTTTTTTTTTTKggGK..',
      '....KTTTTGTTTTTTtKKKK...',
      '....KMMMMMMMMMMMMK......',
      '....KmmmmmmmmmmmmK......',
      '....KNNNK....KNNNK......',
      '....KMMMK....KMMMK......',
      '....KDDDK....KDDDK......',
      '....KdddK....KdddK......',
      '....KKKKK....KKKKK......',
      '........................'
    ]
  };

  // =========================================================================
  // MRS. CLARA THE BAKER (24x32) — Silver Bun, Round Spectacles, Crimson
  // Winter Dress, Lacy Cream Apron & Steaming Tray of Gingerbread Cookies
  // =========================================================================
  const CLARA_HEAD_OPEN = [
    '........KKKKKK..........',
    '.......KWWwwWWK.........',
    '......KWWWRRWWWK........',
    '.....KWWWWwwWWWWK.......',
    '....KWWwwWWWWwwWWK......',
    '....KWWSSSSSSSSWWK......',
    '....KWSGGeKKGGeSWK......',
    '....KWSGGEKKGGESWK......',
    '....KWWGssKKssGWWK......',
    '....KWWPSSSSSSPWWK......',
    '.....KWSssSSssSWK.......',
    '......KSSSSSSSSK........',
    '.......KKssssKK.........'
  ];

  const CLARA_HEAD_BLINK = [
    '........KKKKKK..........',
    '.......KWWwwWWK.........',
    '......KWWWRRWWWK........',
    '.....KWWWWwwWWWWK.......',
    '....KWWwwWWWWwwWWK......',
    '....KWWSSSSSSSSWWK......',
    '....KWSGGGKKGGGSWK......',
    '....KWSGKKGKGKGSWK......',
    '....KWWGssKKssGWWK......',
    '....KWWPSSSSSSPWWK......',
    '.....KWSssSSssSWK.......',
    '......KSSSSSSSSK........',
    '.......KKssssKK.........'
  ];

  const CLARA_FRAMES = {
    idle0: [
      '........................',
      '........................',
      ...CLARA_HEAD_OPEN,
      '.....KKMMMMMMMMKK.......',
      '....KRRMMMMMMMMRRK......',
      '...KRRLMMMMMMMMRLRK.....',
      '...KRRRMMMMMMMMRRRK.....',
      '..KRRrKMMMMMMMMKRRrK....',
      '..KrrKKMMMMMMMMKKSSK....',
      '...KKKRRMMMMMMRRKKK.....',
      '...KRRRRMMMMMMRRRRK.....',
      '...KRRRRMMMMMMRRKGGKK...',
      '...KRRRMMMMMMMMKGOOGMK..',
      '...KRRRmmmmmmmmKDDDDDK..',
      '...KRRRRRRRRRRRRKKKKK...',
      '...KrrrrrrrrrrrrK.......',
      '....KDDDK..KDDDK........',
      '....KdddK..KdddK........',
      '....KKKKK..KKKKK........',
      '........................'
    ],
    idle1: [
      '........................',
      '........................',
      '........................',
      ...CLARA_HEAD_OPEN.slice(0, 12),
      '.....KKMMMMMMMMKK.......',
      '....KRRMMMMMMMMRRK......',
      '...KRRLMMMMMMMMRLRK.....',
      '...KRRRMMMMMMMMRRRK.....',
      '..KRRrKMMMMMMMMKRRrK....',
      '..KrrKKMMMMMMMMKKSSK....',
      '...KKKRRMMMMMMRRKKK.....',
      '...KRRRRMMMMMMRRKGGKK...',
      '...KRRRRMMMMMMRKGOOGMK..',
      '...KRRRMMMMMMMMKDDDDDK..',
      '...KRRRmmmmmmmmRKKKKK...',
      '...KRRRRRRRRRRRRK.......',
      '...KrrrrrrrrrrrrK.......',
      '....KDDDK..KDDDK........',
      '....KdddK..KdddK........',
      '....KKKKK..KKKKK........',
      '........................'
    ],
    idle2: [
      '........................',
      '........................',
      ...CLARA_HEAD_OPEN,
      '.....KKMMMMMMMMKK.......',
      '....KRRMMMMMMMMRRK......',
      '...KRRLMMMMMMMMRLRK.....',
      '...KRRRMMMMMMMMRRRK.....',
      '..KRRrKMMMMMMMMKRRrK....',
      '..KrrKKMMMMMMMMKKSSK....',
      '...KKKRRMMMMMMRRKKK.....',
      '...KRRRRMMMMMMRRKGGKK...',
      '...KRRRRMMMMMMRKGOOGMK..',
      '...KRRRMMMMMMMMKDDDDDK..',
      '...KRRRmmmmmmmmRKKKKK...',
      '...KRRRRRRRRRRRRK.......',
      '...KrrrrrrrrrrrrK.......',
      '....KDDDK..KDDDK........',
      '....KdddK..KdddK........',
      '....KKKKK..KKKKK........',
      '........................'
    ],
    idle3: [
      '........................',
      '........................',
      '........................',
      ...CLARA_HEAD_BLINK.slice(0, 12),
      '.....KKMMMMMMMMKK.......',
      '....KRRMMMMMMMMRRK......',
      '...KRRLMMMMMMMMRLRK.....',
      '...KRRRMMMMMMMMRRRK.....',
      '..KRRrKMMMMMMMMKRRrK....',
      '..KrrKKMMMMMMMMKKSSK....',
      '...KKKRRMMMMMMRRKKK.....',
      '...KRRRRMMMMMMRRRRK.....',
      '...KRRRRMMMMMMRRKGGKK...',
      '...KRRRMMMMMMMMKGOOGMK..',
      '...KRRRmmmmmmmmKDDDDDK..',
      '...KRRRRRRRRRRRRKKKKK...',
      '...KrrrrrrrrrrrrK.......',
      '....KDDDK..KDDDK........',
      '....KdddK..KdddK........',
      '....KKKKK..KKKKK........',
      '........................'
    ]
  };

  // =========================================================================
  // MASTER ALISTAIR IN COZY CLOCKMAKER'S BED (56x34)
  // Carved Oak Headboard, Brass Finial, Feather Pillows, Festive Quilted
  // Blanket, Silver Beard & Brass Spectacles + Bedside Candle Nightstand!
  // =========================================================================
  function buildAlistairBedFrame(frameIdx, emptyBed = false) {
    const w = 56;
    const h = 34;
    const { c, ctx } = makeCanvas(w, h);
    const px = (x, y, rw, rh, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, rw, rh);
    };

    const breathe = emptyBed ? 0 : frameIdx === 1 || frameIdx === 2 ? -1 : 0;
    const blink = frameIdx === 3;

    // 1. Tall Carved Oak Headboard (left) with Brass Finial
    px(1, 3, 5, 29, 'K');
    px(2, 4, 3, 27, 'D');
    px(2, 4, 1, 27, 'X');
    px(4, 4, 1, 27, 'd');
    // Brass finial on headboard post
    px(1, 0, 5, 4, 'K');
    px(2, 1, 3, 2, 'G');
    px(2, 1, 1, 1, 'Y');
    // Headboard back panel
    px(5, 8, 8, 12, 'K');
    px(6, 9, 6, 10, 'd');
    px(7, 10, 4, 8, 'D');
    px(8, 11, 2, 2, 'G'); // tiny carved brass clock emblem

    // 2. Plump Feather Pillows
    px(6, 11, 12, 9, 'K');
    px(7, 12, 10, 7, 'M');
    px(7, 17, 10, 2, 'm');
    px(8, 13, 6, 2, 'W');

    // 3. Master Alistair Resting Cozy on Pillow (omitted when he gets up!)
    if (!emptyBed) {
      const ay = 4 + (breathe < 0 ? 0 : 0);
    // Silver hair & crown
    px(9, ay + 1, 10, 12, 'K');
    px(10, ay + 2, 8, 3, 'W');
    px(11, ay + 2, 5, 1, 'e');
    px(10, ay + 4, 8, 1, 'w');
    // Warm face
    px(11, ay + 5, 7, 5, 'S');
    px(11, ay + 8, 7, 1, 's');
    // Brass Spectacles & Expressive Kind Eyes
    px(12, ay + 5, 3, 3, 'G');
    px(16, ay + 5, 3, 3, 'G');
    px(15, ay + 6, 1, 1, 'g');
    if (blink) {
      px(13, ay + 6, 1, 1, 'E');
      px(17, ay + 6, 1, 1, 'E');
    } else {
      px(13, ay + 6, 1, 1, 'I');
      px(17, ay + 6, 1, 1, 'I');
      px(13, ay + 7, 1, 1, 'E');
      px(17, ay + 7, 1, 1, 'E');
    }
    // Rosy nose/cheeks & Full Silver Beard
    px(12, ay + 8, 1, 1, 'P');
    px(17, ay + 8, 1, 1, 'P');
    px(10, ay + 9, 9, 4, 'W');
    px(11, ay + 10, 7, 3, 'W');
    px(12, ay + 11, 5, 2, 'w');
    px(14, ay + 10, 2, 1, 's'); // gentle warm smile peek
    }

    // 4. Folded Cream Sheet Trim & Festive Quilted Blanket (gentle breathing!)
    const qy = 16 + breathe;
    // Blanket outline
    px(14, qy - 1, 29, 12 - breathe, 'K');
    // Cream top fold
    px(15, qy, 4, 10 - breathe, 'M');
    px(18, qy, 1, 10 - breathe, 'm');
    // Crimson patchwork quilt body
    px(19, qy, 23, 10 - breathe, 'R');
    px(19, qy, 23, 2, 'L');
    px(19, qy + 8 - breathe, 23, 2, 'r');
    // Quilted gold diamond pattern across blanket
    [22, 30, 38].forEach((dx) => {
      px(dx, qy + 2, 2, 1, 'G');
      px(dx - 1, qy + 3, 4, 2, 'O');
      px(dx, qy + 3, 2, 2, 'Y');
      px(dx, qy + 5, 2, 1, 'G');
    });

    // 5. Oak Bedframe Side Rail & Footboard Post
    px(2, 25, 42, 5, 'K');
    px(3, 26, 40, 3, 'D');
    px(3, 26, 40, 1, 'X');
    px(3, 28, 40, 1, 'd');
    // Footboard post + brass knob
    px(40, 13, 5, 19, 'K');
    px(41, 14, 3, 17, 'D');
    px(41, 14, 1, 17, 'X');
    px(41, 12, 3, 2, 'G');
    px(41, 12, 1, 1, 'Y');
    // Bed legs
    px(2, 30, 4, 4, 'K');
    px(3, 30, 2, 3, 'd');
    px(40, 30, 4, 4, 'K');
    px(41, 30, 2, 3, 'd');

    // 6. Cozy Bedside Nightstand with Flickering Candle & Warm Tea Mug
    px(46, 20, 9, 14, 'K');
    px(47, 21, 7, 2, 'X');
    px(47, 23, 7, 7, 'D');
    px(48, 25, 5, 3, 'd');
    px(50, 26, 1, 1, 'G'); // brass drawer pull
    px(47, 30, 2, 3, 'd');
    px(52, 30, 2, 3, 'd');
    // Candle stick & animated 4-frame flame
    px(48, 16, 3, 4, 'M');
    px(49, 17, 1, 3, 'm');
    const fShift = frameIdx % 2 === 0 ? 0 : 1;
    const fH = frameIdx === 2 ? 4 : 3;
    px(48 + fShift, 16 - fH, 2, fH, 'O');
    px(49, 16 - fH + 1, 1, Math.max(1, fH - 1), 'Y');
    if (frameIdx % 2 === 0) px(49, 16 - fH - 1, 1, 1, 'G');
    // Tiny teacup next to candle
    px(52, 18, 3, 2, 'W');
    px(53, 17 - (frameIdx % 2), 1, 1, 'w'); // tea wisp

    return c;
  }

  // =========================================================================
  // SHADOW OF TIME (26x36) — Atmospheric 16-bit Frost Phantom with Tattered
  // Indigo Cloak, Piercing Ice Eyes & Cracked Frozen Clockface Core
  // =========================================================================
  function buildShadowFrame(frameIdx) {
    const w = 26;
    const h = 36;
    const { c, ctx } = makeCanvas(w, h);
    const px = (x, y, rw, rh, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, rw, rh);
    };
    const bob = frameIdx === 1 || frameIdx === 2 ? 1 : 0;
    const sway = frameIdx === 1 ? 1 : frameIdx === 3 ? -1 : 0;

    // Pointed spectral hood
    px(10, 1 + bob, 6, 2, 'K');
    px(8, 3 + bob, 10, 3, 'K');
    px(9, 2 + bob, 7, 3, 'v');
    px(10, 3 + bob, 5, 2, 'V');
    px(6, 6 + bob, 14, 7, 'K');
    px(7, 6 + bob, 12, 6, 'v');
    px(8, 6 + bob, 4, 5, 'V');
    // Deep shadowed hood hollow
    px(10, 7 + bob, 8, 5, 'n');
    // Piercing ice-blue glowing eyes (looking right)
    px(12, 9 + bob, 2, 2, 'i');
    px(12, 9 + bob, 1, 1, 'e');
    px(16, 9 + bob, 2, 2, 'i');
    px(16, 9 + bob, 1, 1, 'e');

    // Draping frost-cloak shoulders & torso
    px(4, 13 + bob, 18, 13, 'K');
    px(5, 13 + bob, 16, 12, 'v');
    px(6, 13 + bob, 3, 11, 'V');
    px(17, 13 + bob, 3, 11, 'n');

    // Cracked Frozen Clockface Emblem inside chest
    const pulse = frameIdx % 2 === 0;
    px(9, 15 + bob, 8, 8, 'n');
    px(10, 15 + bob, 6, 1, pulse ? 'I' : 'i');
    px(10, 22 + bob, 6, 1, pulse ? 'I' : 'i');
    px(9, 16 + bob, 1, 6, 'i');
    px(16, 16 + bob, 1, 6, 'i');
    // Tiny frozen golden clock hands pointing near XII
    px(12, 17 + bob, 1, 3, 'G');
    px(13, 18 + bob, 2, 1, 'I');
    px(12, 19 + bob, 2, 1, 'Y');

    // Tattered floating cloak wisps at bottom
    const tails = [
      { x: 5 + sway, len: 6 },
      { x: 9 - sway, len: 8 },
      { x: 13 + sway, len: 7 },
      { x: 17 - sway, len: 6 }
    ];
    tails.forEach((t) => {
      px(t.x, 25 + bob, 3, t.len, 'K');
      px(t.x + 1, 25 + bob, 1, t.len - 1, 'v');
      if (t.len > 6) px(t.x + 1, 25 + bob + t.len - 2, 1, 1, 'i');
    });

    // Trailing frost sparkle motes
    px(3, 21 + ((frameIdx * 2) % 4), 1, 1, 'I');
    px(22, 15 + (((frameIdx + 1) * 2) % 4), 1, 1, 'i');

    return c;
  }

  // =========================================================================
  // ANIMATED COLLECTIBLES (16x16 Gear, 16x12 Clock Key) & PIXEL BADGES
  // =========================================================================
  function buildGearCollectible(frameIdx) {
    const { c, ctx } = makeCanvas(16, 16);
    const px = (x, y, col) => {
      ctx.fillStyle = PAL[col];
      ctx.fillRect(x, y, 1, 1);
    };
    const angOffset = frameIdx * (Math.PI / 8);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const dx = x - 7.5;
        const dy = y - 7.5;
        const dist = Math.hypot(dx, dy);
        const ang = (Math.atan2(dy, dx) + angOffset + Math.PI * 4) % (Math.PI * 2);
        const tooth = ((ang / (Math.PI * 2)) * 8) % 1;
        const outer = tooth < 0.45 ? 7.2 : 5.4;
        if (dist <= outer + 0.9 && dist >= 1.9) {
          if (dist > outer || dist < 2.6) {
            px(x, y, 'K');
          } else {
            const gleam = (x + y + frameIdx * 3) % 9 === 0;
            const col = gleam ? 'Y' : dist > outer - 1.2 ? 'G' : dy < 0 ? 'G' : 'O';
            px(x, y, col);
          }
        }
      }
    }
    // Crisp sparkle pixel rotating around edge
    const sp = [
      [2, 2],
      [13, 2],
      [13, 13],
      [2, 13]
    ][frameIdx];
    px(sp[0], sp[1], 'e');
    return c;
  }

  function buildKeyCollectible(frameIdx) {
    const rows = [
      '..KKKK..........',
      '.KGYGGK.........',
      'KGYKKGGKKKKKKKK.',
      'KGGKKGGGYGGGGGGK',
      'KGOOKGGGGgKgKggK',
      '.KGggGK..K.K..K.',
      '..KKKK..........'
    ];
    const canvas = buildFromGrid(rows);
    const ctx = canvas.getContext('2d');
    const glintX = 3 + frameIdx * 3;
    ctx.fillStyle = PAL['e'];
    ctx.fillRect(glintX, 2, 1, 1);
    ctx.fillRect(glintX, 3, 1, 1);
    return canvas;
  }

  // Crisp pixel-art "SAFE" badge (26x11) — zero blurry system text on canvas!
  function buildSafeBadge() {
    const rows = [
      '.KKKKKKKKKKKKKKKKKKKKKKKK.',
      'KGGGGGGGGGGGGGGGGGGGGGGGGK',
      'KGYKKKKKKKKKKKKKKKKKKKKGGK',
      'KGK.GGG.K.GGG.KGGG.KGGGKOK',
      'KGK.G...KG..G.KG...KG..KOK',
      'KGK.GGG.KGGGG.KGG..KGG.KOK',
      'KGK...G.KG..G.KG...KG..KOK',
      'KGK.GGG.KG..G.KG...KGGGKOK',
      'KGGKKKKKKKKKKKKKKKKKKKKOGK',
      'KOOOOOOOOOOOOOOOOOOOOOOOOK',
      '.KKKKKKKKKKKKKKKKKKKKKKKK.'
    ];
    return buildFromGrid(rows);
  }

  // =========================================================================
  // FINALE CELEBRATION SPRITES (Mila Happy, Kevin Cheering, Alistair Standing,
  // & 5 Cozy Winter Townspeople!) + Hidden Brass Clue Plaques
  // =========================================================================
  function buildMilaHappy(frameIdx) {
    const base = buildFromGrid(frameIdx === 0 ? MILA_FRAMES.idle0 : MILA_FRAMES.idle2);
    const ctx = base.getContext('2d');
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    // Joyful warm arched smiling eyes & bright rosy grin!
    px(8, 11, 8, 4, 'S');
    px(9, 11, 2, 1, 'E');
    px(13, 11, 2, 1, 'E');
    px(8, 13, 2, 1, 'P');
    px(14, 13, 2, 1, 'P');
    px(10, 13, 4, 1, 'e'); // bright beaming smile!
    px(11, 14, 2, 1, 'P');
    // Waving crimson-mittened hand held cheerfully up!
    const wy = frameIdx === 0 ? 15 : 13;
    px(18, wy, 4, 4, 'K');
    px(19, wy + 1, 2, 2, 'R');
    px(19, wy + 1, 1, 1, 'L');
    px(17, wy + 3, 3, 3, 'B');
    return base;
  }

  function buildKevinHappy(frameIdx) {
    const base = buildFromGrid(frameIdx === 0 ? KEVIN_FRAMES.idle0 : KEVIN_FRAMES.idle2);
    const ctx = base.getContext('2d');
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    // Big cheering smile
    px(8, 13, 8, 2, 'S');
    px(8, 13, 2, 1, 'P');
    px(14, 13, 2, 1, 'P');
    px(10, 13, 4, 1, 'e');
    // Both arms raised cheering!
    const wy = frameIdx === 0 ? 15 : 13;
    px(2, wy, 4, 4, 'K');
    px(3, wy + 1, 2, 2, 'O');
    px(18, wy, 4, 4, 'K');
    px(19, wy + 1, 2, 2, 'O');
    return base;
  }

  function buildAlistairStanding(frameIdx) {
    const { c, ctx } = makeCanvas(24, 32);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    const bob = frameIdx === 1 ? 1 : 0;
    // Silver hair & winter cap trim
    px(7, 2 + bob, 10, 12, 'K');
    px(8, 3 + bob, 8, 3, 'W');
    px(9, 3 + bob, 5, 1, 'e');
    px(8, 5 + bob, 8, 1, 'w');
    // Face + golden brass spectacles + warm eyes
    px(8, 6 + bob, 8, 5, 'S');
    px(8, 7 + bob, 3, 2, 'G');
    px(13, 7 + bob, 3, 2, 'G');
    px(11, 7 + bob, 2, 1, 'g');
    px(9, 7 + bob, 1, 1, 'I');
    px(14, 7 + bob, 1, 1, 'I');
    px(9, 8 + bob, 1, 1, 'E');
    px(14, 8 + bob, 1, 1, 'E');
    px(8, 9 + bob, 1, 1, 'P');
    px(15, 9 + bob, 1, 1, 'P');
    // Full noble silver beard
    px(7, 10 + bob, 10, 5, 'W');
    px(8, 12 + bob, 8, 3, 'w');
    px(11, 11 + bob, 2, 1, 'P');
    // Festive crimson fur-trimmed overcoat
    px(5, 15 + bob, 14, 12 - bob, 'K');
    px(6, 16 + bob, 12, 10 - bob, 'R');
    px(7, 16 + bob, 3, 9 - bob, 'L');
    px(15, 16 + bob, 3, 9 - bob, 'r');
    px(11, 16 + bob, 2, 9 - bob, 'G'); // gold trim down center
    px(6, 24, 12, 2, 'M'); // cream fur coat hem
    // Boots
    px(7, 27, 4, 4, 'K');
    px(8, 28, 2, 2, 'D');
    px(13, 27, 4, 4, 'K');
    px(14, 28, 2, 2, 'D');
    // Handheld warm brass pocket lantern on right!
    px(19, 17 + bob, 4, 6, 'K');
    px(20, 18 + bob, 2, 4, frameIdx === 0 ? 'G' : 'Y');
    px(19, 16 + bob, 4, 1, 'g');
    return c;
  }

  function buildAlistairWalk(stepIdx) {
    const { c, ctx } = makeCanvas(24, 32);
    ctx.imageSmoothingEnabled = false;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    const bob = stepIdx % 2 === 1 ? -1 : 0;
    const base = buildAlistairStanding(stepIdx % 2);
    ctx.drawImage(base, 0, 0, 24, 27, 0, bob, 24, 27);
    const leftX = stepIdx === 0 ? 5 : stepIdx === 2 ? 9 : 7;
    const rightX = stepIdx === 0 ? 15 : stepIdx === 2 ? 11 : 13;
    const leftLift = stepIdx === 1 ? -1 : 0;
    const rightLift = stepIdx === 3 ? -1 : 0;
    px(leftX, 27 + leftLift, 4, 4, 'K');
    px(leftX + 1, 28 + leftLift, 2, 2, 'D');
    px(rightX, 27 + rightLift, 4, 4, 'K');
    px(rightX + 1, 28 + rightLift, 2, 2, 'D');
    return c;
  }

  function buildClaraWalk(stepIdx) {
    const { c, ctx } = makeCanvas(24, 32);
    ctx.imageSmoothingEnabled = false;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    const bob = stepIdx % 2 === 1 ? -1 : 0;
    const base = buildFromGrid(stepIdx % 2 === 0 ? CLARA_FRAMES.idle0 : CLARA_FRAMES.idle2);
    ctx.drawImage(base, 0, 0, 24, 27, 0, bob, 24, 27);
    const lx = stepIdx === 0 ? 4 : stepIdx === 2 ? 8 : 6;
    const rx = stepIdx === 0 ? 14 : stepIdx === 2 ? 10 : 12;
    const ly = stepIdx === 1 ? -1 : 0;
    const ry = stepIdx === 3 ? -1 : 0;
    px(lx, 27 + ly, 5, 4, 'K');
    px(lx + 1, 28 + ly, 3, 2, 'D');
    px(rx, 27 + ry, 5, 4, 'K');
    px(rx + 1, 28 + ry, 3, 2, 'D');
    return c;
  }

  function buildClaraHappy(frameIdx) {
    const base = buildFromGrid(frameIdx === 0 ? CLARA_FRAMES.idle0 : CLARA_FRAMES.idle2);
    const ctx = base.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    const wy = frameIdx === 0 ? 15 : 13;
    px(1, wy, 4, 4, 'K');
    px(2, wy + 1, 2, 2, 'S');
    px(16, wy - 1, 4, 4, 'K');
    px(17, wy, 2, 2, 'G');
    return base;
  }

  function buildVillager(styleIdx, frameIdx) {
    const { c, ctx } = makeCanvas(20, 28);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    const coats = [
      ['#6d28d9', '#8b5cf6', '#ffd659'], // plum coat + gold scarf
      ['#15803d', '#22c55e', '#d63644'], // pine green coat + red scarf
      ['#b45309', '#f59e0b', '#e2e8f0'], // ochre coat + snow scarf
      ['#be123c', '#f43f5e', '#5eead4'], // berry coat + teal scarf
      ['#1d4ed8', '#60a5fa', '#ffd659']  // winter blue coat + gold scarf
    ];
    const [cDark, cHi, scarf] = coats[styleIdx % coats.length];
    const hop = frameIdx === 1 ? -1 : 0;

    // Cozy knit winter cap
    px(6, 2 + hop, 8, 5, '#090d1e');
    px(7, 3 + hop, 6, 3, cHi);
    px(8, 1 + hop, 4, 2, '#eef4ff'); // pom-pom
    // Face
    px(6, 7 + hop, 8, 6, '#090d1e');
    px(7, 7 + hop, 6, 5, '#fde4c8');
    px(8, 9 + hop, 1, 1, '#12182b');
    px(11, 9 + hop, 1, 1, '#12182b');
    px(7, 10 + hop, 1, 1, '#f47b9f');
    px(12, 10 + hop, 1, 1, '#f47b9f');
    px(9, 11 + hop, 2, 1, '#ffffff'); // joyful smile
    // Scarf & bundled winter coat
    px(5, 13 + hop, 10, 3, '#090d1e');
    px(6, 13 + hop, 8, 2, scarf);
    px(4, 16 + hop, 12, 8, '#090d1e');
    px(5, 16 + hop, 10, 7, cDark);
    px(6, 16 + hop, 3, 6, cHi);
    px(5, 22 + hop, 10, 1, '#fff6dc'); // fur hem
    // Cheering raised arm on frame 1
    if (frameIdx === 1) {
      px(15, 12 + hop, 3, 5, '#090d1e');
      px(16, 13 + hop, 1, 3, scarf);
    }
    // Boots
    px(6, 24, 3, 4, '#090d1e');
    px(7, 25, 1, 2, '#7a4726');
    px(11, 24, 3, 4, '#090d1e');
    px(12, 25, 1, 2, '#7a4726');
    return c;
  }

  function buildLetterSprite(kind, glintFrame) {
    const { c, ctx } = makeCanvas(16, 13);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };

    // Dark pixel ink border around envelope / postcard
    px(1, 2, 14, 10, '#090d1e');

    if (kind === 'postcard') {
      // Frosted holiday postcard with pine skyline vignette & festive crimson stamp
      px(2, 3, 12, 8, '#eef4ff');
      px(2, 3, 12, 1, '#ffffff');
      px(2, 10, 12, 1, '#c8d6ea');
      // Scalloped winter stamp art panel on left
      px(3, 4, 5, 6, '#132459');
      px(4, 5, 1, 1, '#ffd659');
      px(5, 6, 1, 2, '#22c55e');
      px(4, 7, 3, 2, '#15803d');
      px(3, 9, 5, 1, '#bae6fd');
      // Vertical divider & handwritten ink lines + red postage stamp on right
      px(8, 4, 1, 6, '#c29b61');
      px(10, 4, 3, 2, '#d63644');
      px(10, 4, 1, 1, '#ff7482');
      px(9, 7, 4, 1, '#7a4726');
      px(9, 9, 3, 1, '#925210');
    } else {
      // Warm brass-trimmed parchment envelope with crimson wax seal
      px(2, 3, 12, 8, '#f5e6c8');
      px(2, 3, 12, 2, '#fff5bf');
      px(2, 10, 12, 1, '#b89463');
      // Envelope diagonal crease in warm ink
      px(2, 3, 2, 1, '#925210');
      px(12, 3, 2, 1, '#925210');
      px(3, 4, 2, 1, '#925210');
      px(11, 4, 2, 1, '#925210');
      px(5, 5, 2, 1, '#925210');
      px(9, 5, 2, 1, '#925210');
      // Crimson wax seal center
      px(6, 5, 4, 4, '#090d1e');
      px(7, 6, 2, 2, '#d63644');
      px(6, 6, 1, 2, '#941c2c');
      px(7, 6, 1, 1, '#ff7482');
    }

    if (glintFrame === 1) {
      px(13, 1, 1, 3, '#ffffff');
      px(12, 2, 3, 1, '#ffd659');
      px(13, 2, 1, 1, '#ffffff');
    }

    return c;
  }

  function buildBrassLever(tiltedRight, clutchStyle) {
    const { c, ctx } = makeCanvas(20, 24);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    // Cast iron & oak base pedestal
    px(2, 19, 16, 5, '#090d1e');
    px(3, 20, 14, 3, '#7a4726');
    px(4, 18, 12, 2, clutchStyle ? '#5eead4' : '#d99b26');
    px(7, 16, 6, 3, '#090d1e');
    px(8, 17, 4, 2, '#925210');
    // Brass shaft & grip knob
    if (tiltedRight) {
      for (let i = 0; i < 8; i++) {
        px(10 + Math.floor(i * 0.6), 16 - i, 2, 2, '#ffd659');
      }
      px(13, 4, 5, 5, '#090d1e');
      px(14, 5, 3, 3, clutchStyle ? '#5eead4' : '#d63644');
      px(14, 5, 1, 1, '#ffffff');
    } else {
      for (let i = 0; i < 8; i++) {
        px(8 - Math.floor(i * 0.6), 16 - i, 2, 2, '#ffd659');
      }
      px(2, 4, 5, 5, '#090d1e');
      px(3, 5, 3, 3, clutchStyle ? '#5eead4' : '#f59e0b');
      px(3, 5, 1, 1, '#fff5bf');
    }
    return c;
  }

  function buildResetCrank(pulled) {
    const { c, ctx } = makeCanvas(20, 26);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    px(4, 18, 12, 8, '#090d1e');
    px(5, 19, 10, 6, '#7a4726');
    px(6, 11, 8, 8, '#090d1e');
    px(7, 12, 6, 6, '#132459');
    px(8, 13, 4, 4, pulled ? '#5eead4' : '#38bdf8');
    // Circular reset arrow emblem + side crank handle
    px(13, pulled ? 14 : 7, 5, 3, '#090d1e');
    px(14, pulled ? 15 : 8, 3, 1, '#ffd659');
    px(15, 10, 2, pulled ? 5 : 5, '#b89463');
    return c;
  }

  function buildWingKeySprite(variant) {
    const { c, ctx } = makeCanvas(16, 16);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    // Crisp silhouette border
    px(1, 4, 6, 7, '#090d1e');
    px(6, 6, 9, 4, '#090d1e');
    px(9, 9, 5, 4, '#090d1e');

    if (variant === 'tarnished') {
      // Olive-bronze oxidized look-alike decoy with blunt coarse block teeth & patina spots
      px(2, 5, 4, 5, '#7c6533');
      px(3, 6, 2, 3, '#090d1e');
      px(5, 6, 1, 2, '#5c6b2d'); // verdigris smudge
      px(7, 7, 7, 2, '#94783b');
      px(10, 9, 3, 2, '#6e5726');
      px(12, 11, 1, 1, '#5c6b2d');
    } else if (variant === 'frosted') {
      // Frosted silver-cyan Crescent Key encased in rime
      px(2, 5, 4, 5, '#bae6fd');
      px(3, 6, 2, 3, '#090d1e');
      px(7, 7, 7, 2, '#e2e8f0');
      px(8, 7, 4, 1, '#ffffff');
      px(10, 9, 1, 3, '#7dd3fc');
      px(12, 9, 2, 2, '#38bdf8');
      px(1, 3, 2, 2, '#7dd3fc'); // frost ice crystal spur
      px(13, 5, 2, 2, '#bae6fd');
    } else if (variant === 'frosted_warm') {
      // Thawed beaming Crescent Key!
      px(2, 5, 4, 5, '#ffd659');
      px(3, 6, 2, 3, '#090d1e');
      px(3, 5, 2, 1, '#5eead4');
      px(7, 7, 7, 2, '#ffd659');
      px(8, 7, 4, 1, '#fff5bf');
      px(10, 9, 1, 3, '#5eead4');
      px(12, 9, 2, 2, '#f59e0b');
    } else {
      // True Masterwork Crown Key (gleaming gold bow + crimson gem + triple notch bit)
      px(2, 4, 4, 6, '#ffd659');
      px(3, 3, 2, 1, '#fff5bf'); // Crown spike
      px(3, 6, 2, 2, '#d63644'); // Crimson masterwork gem
      px(7, 7, 7, 2, '#ffd659');
      px(8, 7, 5, 1, '#fff5bf');
      px(9, 9, 1, 3, '#ffd659');
      px(11, 9, 1, 2, '#f59e0b');
      px(13, 9, 1, 3, '#ffd659');
    }
    return c;
  }

  function buildWingLockSprite(variant, unlocked) {
    const { c, ctx } = makeCanvas(18, 22);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    px(2, 2, 14, 18, '#090d1e');
    if (variant === 'aux') {
      // Crescent-stamped Frosted Cylinder Plinth
      px(3, 3, 12, 16, '#1e3a8a');
      px(4, 4, 10, 14, unlocked ? '#065f46' : '#334673');
      px(6, 6, 6, 1, unlocked ? '#5eead4' : '#7dd3fc');
      px(7, 8, 4, 6, '#090d1e');
      px(8, 9, 2, 4, unlocked ? '#10b981' : '#bae6fd');
    } else {
      // Ornate Crimson-and-Gold Masterwork Lock Cylinder
      px(3, 3, 12, 16, '#925210');
      px(4, 4, 10, 14, '#d99b26');
      px(6, 5, 6, 2, unlocked ? '#10b981' : '#d63644');
      px(7, 8, 4, 7, '#090d1e');
      px(8, 9, 2, 5, unlocked ? '#a7f3d0' : '#fff5bf');
    }
    return c;
  }

  function buildTurnstilePedestal(rotated, accentCol) {
    const { c, ctx } = makeCanvas(22, 26);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    // Walnut base post
    px(6, 15, 10, 11, '#090d1e');
    px(7, 16, 8, 9, '#7a4726');
    px(9, 17, 4, 3, accentCol || '#ffd659');
    // Turning brass star-vane atop post
    if (rotated) {
      px(5, 4, 12, 12, '#090d1e');
      px(6, 5, 3, 3, '#ffd659');
      px(13, 5, 3, 3, '#ffd659');
      px(6, 12, 3, 3, '#d99b26');
      px(13, 12, 3, 3, '#d99b26');
      px(9, 8, 4, 4, '#fff5bf');
      px(10, 9, 2, 2, accentCol || '#5eead4');
    } else {
      px(3, 8, 16, 4, '#090d1e');
      px(9, 2, 4, 16, '#090d1e');
      px(4, 9, 14, 2, '#ffd659');
      px(10, 3, 2, 14, '#ffd659');
      px(9, 8, 4, 4, '#f59e0b');
      px(10, 9, 2, 2, accentCol || '#5eead4');
    }
    return c;
  }

  function buildPressurePlate(pressed) {
    const { c, ctx } = makeCanvas(28, 10);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    px(1, 6, 26, 4, '#090d1e');
    px(2, 7, 24, 2, '#7a4726');
    const padY = pressed ? 4 : 1;
    const padH = pressed ? 3 : 6;
    px(3, padY, 22, padH, '#090d1e');
    px(4, padY + 1, 20, padH - 2, pressed ? '#5eead4' : '#d99b26');
    px(6, padY + 1, 16, 1, pressed ? '#ecfdf5' : '#fff5bf');
    return c;
  }

  function buildShadowRuneSprite(lit) {
    const { c, ctx } = makeCanvas(28, 32);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    px(3, 3, 22, 26, '#090d1e');
    px(4, 4, 20, 24, lit ? '#925210' : '#1b284d');
    px(6, 6, 16, 20, lit ? '#593410' : '#111936');
    // Outer ring dots
    [[5, 5], [21, 5], [5, 25], [21, 25]].forEach(([rx, ry]) =>
      px(rx, ry, 2, 2, lit ? '#fff5bf' : '#4f669e')
    );
    // Sun-Moon Crest & Center Keyhole
    px(10, 9, 8, 8, '#090d1e');
    px(11, 10, 6, 6, lit ? '#ffd659' : '#334673');
    px(12, 12, 4, 9, '#090d1e');
    px(13, 13, 2, 7, lit ? '#5eead4' : '#1b284d');
    if (lit) {
      px(13, 13, 2, 2, '#ffffff');
    }
    return c;
  }

  function buildCluePlaque(lit) {
    const { c, ctx } = makeCanvas(18, 18);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };
    px(1, 1, 16, 16, 'K');
    px(2, 2, 14, 14, lit ? '#593410' : '#1b284d');
    px(2, 2, 14, 2, lit ? 'G' : '#4f669e');
    px(2, 14, 14, 2, lit ? 'g' : '#111936');
    // Corner studs
    [[3, 3], [14, 3], [3, 14], [14, 14]].forEach(([rx, ry]) => px(rx, ry, 1, 1, lit ? 'Y' : 'I'));
    if (lit) {
      // Glowing golden engraved Roman/paw rune sigil!
      px(5, 5, 8, 1, 'Y');
      px(6, 7, 2, 5, 'G');
      px(10, 7, 2, 5, 'G');
      px(5, 12, 8, 1, 'Y');
    } else {
      // Mysterious frosted "?" rune waiting for Felix's Starlight Sense
      px(7, 5, 4, 1, 'I');
      px(10, 6, 1, 2, 'I');
      px(8, 8, 2, 1, 'i');
      px(8, 9, 1, 1, 'i');
      px(8, 11, 1, 1, 'I');
    }
    return c;
  }

  // =========================================================================
  // POLAR EXPRESS EASTER EGG: SNOWDRIFT, SILVER SLEIGH BELL & GOLDEN TICKET
  // =========================================================================
  function buildPolarSnowdrift(withBell) {
    const { c, ctx } = makeCanvas(32, 20);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, w, h);
    };

    if (withBell) {
      // Punched Golden "BELIEVE" Train Ticket protruding right from snowdrift
      px(17, 7, 13, 9, '#090d1e');
      px(18, 8, 11, 7, '#f59e0b');
      px(18, 8, 11, 4, '#ffd659');
      px(19, 9, 4, 1, '#fff5bf');
      // Ticket punch notches along left & right edges
      px(17, 11, 2, 1, '#090d1e');
      px(29, 11, 2, 1, '#090d1e');
      // Crisp micro-ink "BELIEVE" lettering stamp + hole punches
      px(20, 11, 7, 1, '#7a4726');
      px(20, 12, 1, 1, '#941c2c');
      px(22, 12, 2, 1, '#941c2c');
      px(25, 12, 2, 1, '#941c2c');

      // Shimmering Silver Sleigh Bell nestled on left of snowdrift
      px(7, 3, 4, 2, '#090d1e');
      px(8, 4, 2, 1, '#ffd659'); // brass loop ring
      px(5, 5, 8, 9, '#090d1e');
      px(4, 7, 10, 5, '#090d1e');
      px(6, 6, 6, 7, '#b8cae6');
      px(5, 7, 8, 5, '#eef4ff');
      px(6, 7, 3, 2, '#ffffff'); // glossy specular gleam
      px(5, 10, 8, 2, '#778db3'); // cool silver lower shade
      // Bell jingle slot + slit
      px(7, 10, 4, 1, '#090d1e');
      px(8, 9, 2, 3, '#090d1e');
      px(9, 10, 1, 1, '#ffd659');
    }

    // Cozy Sculpted Snowdrift mound tucked over brass ledge bottom
    px(1, 14, 30, 6, '#090d1e');
    px(3, 12, 10, 3, '#090d1e');
    px(12, 13, 17, 3, '#090d1e');
    px(2, 15, 28, 4, '#b8cae6');
    px(4, 13, 8, 4, '#eef4ff');
    px(11, 14, 17, 3, '#eef4ff');
    px(5, 13, 5, 1, '#ffffff');
    px(14, 14, 6, 1, '#ffffff');
    px(21, 16, 7, 2, '#778db3');
    px(3, 17, 26, 2, '#778db3');

    return c;
  }

  // =========================================================================
  // MAIN MENU EASTER EGG: SHINY CHRISTMAS ORNAMENT & FURRY GREEN GRINCH HAND!
  // =========================================================================
  function buildChristmasOrnament(glintFrame) {
    const { c, ctx } = makeCanvas(12, 15);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };
    // Gold hanging loop & crown cap
    px(5, 0, 2, 2, '#ffd659');
    px(3, 2, 6, 3, '#090d1e');
    px(4, 2, 4, 2, '#ffd659');
    px(4, 2, 2, 1, '#fff5bf');
    // Glossy round crimson bauble outline & body
    px(2, 4, 8, 10, '#090d1e');
    px(1, 6, 10, 6, '#090d1e');
    px(3, 5, 6, 8, '#d63644');
    px(2, 6, 8, 6, '#d63644');
    // Festive shading & decorative gold zigzag band
    px(2, 10, 8, 2, '#941c2c');
    px(3, 12, 6, 1, '#941c2c');
    px(3, 6, 3, 2, '#ff7482');
    // Golden ribbon stripe across middle
    px(2, 9, 8, 1, '#ffd659');
    px(4, 8, 2, 1, '#fff5bf');
    px(7, 10, 2, 1, '#f59e0b');
    // Twinkling specular highlight
    px(3, 6, 2, 2, '#ffffff');
    if (glintFrame === 1) {
      px(2, 5, 1, 1, '#fff5bf');
      px(4, 5, 1, 1, '#fff5bf');
      px(9, 4, 1, 1, '#ffffff');
    }
    return c;
  }

  function buildGrinchHand(grabbing) {
    // 44x22 sprite reaching LEFT (fingertips on left, red Santa sleeve on right)
    const { c, ctx } = makeCanvas(44, 22);
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
    };

    const gHi = '#bef264';
    const gMid = '#84cc16';
    const gSh = '#4d7c0f';
    const gDk = '#365314';

    // 1. Festive Red Santa Sleeve (right side x=24..43)
    px(24, 5, 20, 12, '#090d1e');
    px(25, 6, 19, 10, '#d63644');
    px(25, 6, 19, 3, '#ff7482');
    px(25, 13, 19, 3, '#941c2c');
    px(30, 8, 2, 6, '#941c2c'); // fabric fold crease
    px(37, 7, 2, 7, '#941c2c');

    // 2. Plush Fluffy White Fur Santa Cuff (x=19..26)
    px(19, 3, 8, 16, '#090d1e');
    px(20, 4, 6, 14, '#eef4ff');
    px(20, 4, 3, 12, '#ffffff');
    px(24, 5, 2, 12, '#b8cae6');
    // Fluffy fur puffs along cuff edge
    px(18, 5, 2, 3, '#090d1e');
    px(19, 6, 2, 2, '#ffffff');
    px(18, 14, 2, 3, '#090d1e');
    px(19, 14, 2, 2, '#dce8fb');

    // 3. Furry Green Grinch Wrist & Palm (x=10..19)
    px(10, 6, 10, 10, '#090d1e');
    px(11, 7, 9, 8, gMid);
    px(12, 7, 7, 2, gHi);
    px(11, 13, 9, 2, gSh);
    // Shaggy green fur tufts sticking out on top & bottom of wrist
    px(15, 4, 3, 3, '#090d1e');
    px(16, 5, 2, 2, gHi);
    px(13, 15, 4, 3, '#090d1e');
    px(14, 15, 2, 2, gSh);

    if (!grabbing) {
      // Mischievous Long Crooked Grasping Grinch Fingers (reaching left!)
      // Upper finger (arched creepily)
      px(3, 3, 9, 4, '#090d1e');
      px(1, 5, 5, 3, '#090d1e');
      px(4, 4, 7, 2, gHi);
      px(2, 6, 4, 1, gMid);
      // Middle long finger
      px(0, 8, 12, 4, '#090d1e');
      px(1, 9, 10, 2, gMid);
      px(2, 9, 5, 1, gHi);
      // Lower finger
      px(2, 12, 10, 4, '#090d1e');
      px(3, 13, 8, 2, gSh);
      px(4, 13, 4, 1, gMid);
      // Crooked thumb below
      px(6, 16, 6, 4, '#090d1e');
      px(7, 17, 4, 2, gDk);
      px(8, 17, 2, 1, gMid);
    } else {
      // Clenched Furry Green Fist SNATCHING the Shiny Crimson Ornament!
      // Stolen ornament tucked inside his grabbing paw (x=1..11, y=7..18)
      px(2, 8, 9, 10, '#090d1e');
      px(1, 10, 11, 6, '#090d1e');
      px(3, 9, 7, 8, '#d63644');
      px(2, 10, 9, 6, '#d63644');
      px(3, 10, 3, 2, '#ff7482');
      px(3, 10, 2, 1, '#ffffff'); // shiny glint still visible!
      px(2, 13, 9, 1, '#ffd659'); // gold stripe
      px(4, 6, 4, 3, '#ffd659'); // gold cap
      // Curled shaggy green fingers wrapped snugly over the ornament!
      px(4, 6, 9, 5, '#090d1e');
      px(5, 7, 7, 3, gMid);
      px(6, 7, 5, 1, gHi);
      px(3, 10, 5, 4, '#090d1e');
      px(4, 11, 3, 2, gMid);
      px(9, 12, 6, 5, '#090d1e');
      px(10, 13, 4, 3, gSh);
      px(10, 13, 2, 1, gHi);
    }

    return c;
  }

  // =========================================================================
  // 32x32 EXPRESSIVE 16-BIT RPG DIALOGUE PORTRAITS (DIRECTIONAL + EXPRESSIONS)
  // =========================================================================
  const PORTRAIT_EXPRS = ['neutral', 'worried', 'determined', 'smiling', 'surprised'];
  const PORTRAIT_MOUTHS = [0, 1, 2]; // 0 = closed/resting, 1 = half-open, 2 = open

  function buildPortrait(speakerId, expr = 'neutral', mouthState = 0) {
    const { c, ctx } = makeCanvas(32, 32);
    const px = (x, y, rw, rh, col) => {
      ctx.fillStyle = PAL[col] || col;
      ctx.fillRect(x, y, rw, rh);
    };

    // Thematic 16-bit dithered portrait backdrop
    const bgMap = {
      mila: ['1', '2', 'G'],
      felix: ['7', '8', 'Y'],
      alistair: ['3', '4', 'O'],
      kevin: ['7', '8', 'C'],
      clara: ['5', '6', 'G']
    };
    const [bTop, bBot, bStar] = bgMap[speakerId] || bgMap.mila;
    px(0, 0, 32, 18, bTop);
    px(0, 18, 32, 14, bBot);
    // Ordered pixel dither transition band
    for (let x = 0; x < 32; x += 2) {
      px(x, 16, 1, 1, bBot);
      px(x + 1, 17, 1, 1, bBot);
      px(x, 18, 1, 1, bTop);
    }
    // Tiny cozy sparkles/stars in portrait corners
    px(4, 4, 1, 1, bStar);
    px(27, 6, 1, 1, bStar);
    px(26, 3, 1, 1, 'W');

    if (speakerId === 'mila') {
      // Hair back volume
      px(7, 11, 18, 12, 'K');
      px(8, 12, 16, 10, 'h');
      px(9, 12, 3, 9, 'H');
      px(20, 12, 3, 9, 'q');
      // Red Beret
      px(14, 1, 4, 2, 'K');
      px(15, 2, 2, 1, 'r');
      px(7, 3, 18, 7, 'K');
      px(8, 4, 16, 5, 'R');
      px(9, 4, 8, 2, 'L');
      px(19, 6, 5, 3, 'r');
      // Brass Goggles on beret (shifted +1px for right-facing 3/4 gaze)
      px(8, 7, 17, 5, 'K');
      px(9, 8, 7, 4, 'G');
      px(18, 8, 6, 4, 'G');
      px(16, 9, 2, 2, 'g');
      px(10, 9, 5, 2, 'i');
      px(19, 9, 4, 2, 'i');
      px(10, 9, 2, 1, 'I');
      px(19, 9, 2, 1, 'I');
      px(11, 9, 1, 1, 'e');
      px(20, 9, 1, 1, 'e');
      // Face
      px(10, 12, 12, 10, 'S');
      px(10, 20, 12, 2, 's');
      // Chestnut Bangs
      px(8, 12, 5, 3, 'H');
      px(19, 12, 5, 3, 'h');
      px(12, 12, 8, 2, 'H');
      px(14, 13, 3, 1, 'h');

      // Expressions & right-oriented 3/4 gaze (facing right toward partner)
      if (expr === 'surprised') {
        px(12, 13, 2, 1, 'h');
        px(19, 13, 2, 1, 'h');
        px(12, 14, 3, 4, 'e');
        px(19, 14, 3, 4, 'e');
        px(13, 15, 2, 2, 'E');
        px(20, 15, 2, 2, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(16, 19, 2, 2, 'r');
        px(16, 19, 1, 1, 'L');
        px(27, 9, 1, 3, 'Y');
        px(27, 13, 1, 1, 'Y');
      } else if (expr === 'worried') {
        px(12, 14, 2, 1, 'h');
        px(14, 13, 1, 1, 'h');
        px(18, 13, 1, 1, 'h');
        px(19, 14, 2, 1, 'h');
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(12, 17, 1, 1, 'I');
        px(19, 17, 1, 1, 'I');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(15, 20, 3, 1, 'u');
        px(14, 20, 1, 1, 's');
        px(10, 14, 1, 2, 'i');
        px(10, 14, 1, 1, 'e');
      } else if (expr === 'determined') {
        px(12, 13, 2, 1, 'q');
        px(14, 14, 1, 1, 'q');
        px(18, 14, 1, 1, 'q');
        px(19, 13, 2, 1, 'q');
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(13, 17, 1, 1, 'U');
        px(20, 17, 1, 1, 'U');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(15, 19, 4, 1, 'u');
        px(18, 18, 1, 1, 'u');
        px(27, 11, 1, 3, 'Y');
        px(26, 12, 3, 1, 'Y');
      } else if (expr === 'smiling') {
        px(12, 13, 3, 1, 'h');
        px(19, 13, 3, 1, 'h');
        px(12, 15, 3, 2, 'E');
        px(19, 15, 3, 2, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(12, 17, 3, 1, 's');
        px(19, 17, 3, 1, 's');
        px(11, 18, 2, 2, 'P');
        px(20, 18, 2, 1, 'P');
        px(14, 19, 5, 1, 'r');
        px(15, 19, 3, 1, 'e');
        px(15, 20, 3, 1, 'P');
        px(26, 12, 1, 3, 'G');
        px(25, 13, 3, 1, 'G');
      } else {
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(13, 17, 1, 1, 'U');
        px(20, 17, 1, 1, 'U');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(15, 19, 4, 1, 'u');
        px(16, 20, 2, 1, 'P');
      }

      // Dynamic lip-sync mouth frames for Mila (when actively talking)
      if (mouthState > 0) {
        px(14, 18, 6, 2, 'S');
        px(14, 20, 6, 2, 's');
        if (mouthState === 1) {
          px(15, 19, 3, 1, 'r');
          px(16, 20, 2, 1, 'P');
        } else {
          px(15, 19, 4, 2, 'z');
          px(15, 19, 3, 1, 'e');
          px(16, 20, 2, 1, 'P');
        }
      }

      // Flowing Red Scarf & Fur-trimmed Navy Coat shoulders
      px(7, 22, 18, 5, 'K');
      px(8, 23, 16, 3, 'R');
      px(9, 23, 8, 1, 'L');
      px(8, 25, 16, 1, 'r');
      px(5, 26, 22, 6, 'K');
      px(6, 27, 20, 5, 'B');
      px(7, 27, 4, 5, 'U');
      px(12, 28, 2, 2, 'G');
      px(18, 28, 2, 2, 'G');
      px(14, 27, 4, 5, 'b');
    } else if (speakerId === 'felix') {
      // Pointed ears with pink insides
      px(5, 3, 6, 8, 'K');
      px(21, 3, 6, 8, 'K');
      px(6, 4, 4, 6, 'f');
      px(22, 4, 4, 6, 'f');
      px(7, 5, 2, 4, 'P');
      px(23, 5, 2, 4, 'P');
      // Fluffy round cat head
      px(5, 8, 22, 16, 'K');
      px(6, 9, 20, 14, 'f');
      px(7, 9, 10, 3, 'F');
      px(6, 18, 20, 5, 'c');

      if (expr === 'surprised') {
        px(8, 12, 6, 5, 'K');
        px(19, 12, 6, 5, 'K');
        px(9, 12, 5, 5, 'Y');
        px(19, 12, 5, 5, 'Y');
        px(10, 12, 3, 4, 'G');
        px(20, 12, 3, 4, 'G');
        px(12, 13, 1, 3, 'K');
        px(22, 13, 1, 3, 'K');
        px(10, 12, 1, 1, 'e');
        px(20, 12, 1, 1, 'e');
        px(16, 18, 2, 1, 'P');
        px(16, 20, 2, 2, 'P');
        px(27, 8, 1, 3, 'Y');
        px(27, 12, 1, 1, 'Y');
      } else if (expr === 'worried') {
        px(9, 14, 4, 3, 'G');
        px(20, 14, 4, 3, 'G');
        px(10, 14, 2, 2, 'Y');
        px(21, 14, 2, 2, 'Y');
        px(12, 14, 1, 3, 'K');
        px(22, 14, 1, 3, 'K');
        px(10, 13, 3, 1, 'F');
        px(20, 13, 3, 1, 'F');
        px(16, 18, 2, 1, 'P');
        px(15, 20, 3, 1, 'w');
        px(9, 11, 1, 2, 'i');
      } else if (expr === 'determined') {
        px(9, 13, 4, 4, 'Y');
        px(20, 13, 4, 4, 'Y');
        px(10, 13, 2, 2, 'e');
        px(21, 13, 2, 2, 'e');
        px(12, 14, 1, 3, 'K');
        px(22, 14, 1, 3, 'K');
        px(9, 12, 3, 1, 'F');
        px(21, 12, 3, 1, 'F');
        px(16, 18, 2, 1, 'P');
        px(15, 19, 1, 1, 'W');
        px(18, 19, 1, 1, 'W');
        px(16, 20, 2, 1, 'W');
        px(27, 10, 1, 3, 'Y');
        px(26, 11, 3, 1, 'Y');
      } else if (expr === 'smiling') {
        px(9, 15, 4, 1, 'G');
        px(10, 14, 2, 1, 'Y');
        px(20, 15, 4, 1, 'G');
        px(21, 14, 2, 1, 'Y');
        px(10, 16, 2, 1, 'P');
        px(21, 16, 2, 1, 'P');
        px(16, 18, 2, 1, 'P');
        px(15, 19, 1, 1, 'W');
        px(18, 19, 1, 1, 'W');
        px(16, 20, 2, 1, 'P');
        px(25, 5, 1, 2, 'Y');
        px(26, 4, 2, 1, 'Y');
      } else {
        // Radiant golden-amber magical eyes!
        px(8, 13, 5, 4, 'K');
        px(19, 13, 5, 4, 'K');
        px(9, 13, 4, 4, 'G');
        px(20, 13, 4, 4, 'G');
        px(9, 13, 2, 2, 'Y');
        px(20, 13, 2, 2, 'Y');
        px(12, 14, 1, 3, 'K');
        px(22, 14, 1, 3, 'K');
        px(10, 13, 1, 1, 'e');
        px(21, 13, 1, 1, 'e');
        // Cute pink nose, whiskers & smile
        px(16, 18, 2, 1, 'P');
        px(15, 19, 1, 1, 'W');
        px(18, 19, 1, 1, 'W');
        px(16, 20, 2, 1, 'w');
      }

      // Dynamic meowing mouth frames for Felix
      if (mouthState > 0) {
        px(14, 19, 5, 3, 'c');
        px(16, 18, 2, 1, 'P');
        if (mouthState === 1) {
          px(15, 19, 1, 1, 'W');
          px(18, 19, 1, 1, 'W');
          px(16, 19, 2, 1, 'r');
          px(16, 20, 2, 1, 'P');
        } else {
          px(15, 19, 4, 1, 'W');
          px(16, 19, 2, 1, 'z');
          px(16, 20, 2, 2, 'P');
          px(16, 20, 1, 1, 'L');
        }
      }

      // Whiskers (animated twitch while Felix meows!)
      if (mouthState === 1) {
        px(3, 16, 4, 1, 'W');
        px(4, 18, 3, 1, 'w');
        px(25, 16, 4, 1, 'W');
        px(25, 18, 3, 1, 'w');
      } else if (mouthState === 2) {
        px(5, 17, 2, 1, 'W');
        px(2, 18, 3, 1, 'W');
        px(5, 19, 2, 1, 'w');
        px(3, 20, 2, 1, 'w');
        px(25, 17, 2, 1, 'W');
        px(27, 18, 3, 1, 'W');
        px(25, 19, 2, 1, 'w');
        px(27, 20, 2, 1, 'w');
      } else {
        px(3, 17, 4, 1, 'W');
        px(4, 19, 3, 1, 'w');
        px(25, 17, 4, 1, 'W');
        px(25, 19, 3, 1, 'w');
      }
      // Red collar, golden bell & snowy chest tuft
      px(8, 23, 16, 4, 'K');
      px(9, 24, 14, 2, 'R');
      px(14, 24, 4, 3, 'G');
      px(15, 24, 1, 1, 'Y');
      px(10, 27, 12, 5, 'f');
      px(12, 27, 8, 5, 'W');
      px(13, 29, 6, 3, 'w');
    } else if (speakerId === 'alistair') {
      // Cozy Clockmaker Grandfather
      px(6, 3, 20, 22, 'K');
      // Full wavy silver hair
      px(7, 4, 18, 6, 'W');
      px(9, 4, 10, 2, 'e');
      px(7, 8, 18, 2, 'w');
      px(6, 9, 4, 8, 'W');
      px(22, 9, 4, 8, 'w');
      // Warm kindly face
      px(10, 9, 12, 8, 'S');
      px(10, 15, 12, 2, 's');
      // Golden brass spectacles (shifted +1px for directional gaze)
      px(10, 11, 6, 5, 'G');
      px(18, 11, 5, 5, 'G');
      px(16, 13, 2, 1, 'g');
      px(11, 12, 4, 3, 'I');
      px(19, 12, 3, 3, 'I');

      if (expr === 'worried') {
        px(10, 10, 3, 1, 'a');
        px(19, 10, 3, 1, 'a');
        px(11, 11, 2, 1, 'W');
        px(19, 11, 2, 1, 'W');
        px(12, 13, 2, 2, 'E');
        px(20, 13, 2, 2, 'E');
        px(12, 13, 1, 1, 'e');
        px(20, 13, 1, 1, 'e');
        px(11, 15, 3, 1, 's');
        px(19, 15, 3, 1, 's');
        px(9, 10, 1, 2, 'i');
      } else if (expr === 'smiling') {
        px(11, 13, 3, 1, 'E');
        px(12, 12, 1, 1, 'E');
        px(19, 13, 3, 1, 'E');
        px(20, 12, 1, 1, 'E');
        px(11, 10, 3, 1, 'W');
        px(19, 10, 3, 1, 'W');
        px(26, 11, 1, 3, 'Y');
        px(25, 12, 3, 1, 'Y');
      } else if (expr === 'surprised') {
        px(11, 10, 3, 1, 'W');
        px(19, 10, 3, 1, 'W');
        px(11, 12, 3, 3, 'e');
        px(19, 12, 3, 3, 'e');
        px(12, 13, 2, 2, 'E');
        px(20, 13, 2, 2, 'E');
        px(26, 8, 1, 3, 'Y');
      } else {
        if (expr === 'determined') {
          px(10, 11, 4, 1, 'a');
          px(19, 11, 3, 1, 'a');
        }
        px(12, 13, 2, 2, 'E');
        px(20, 13, 2, 2, 'E');
        px(12, 12, 1, 1, 'e');
        px(20, 12, 1, 1, 'e');
      }

      // Rosy cheeks & noble fluffy silver beard/mustache
      px(10, 16, 2, 1, 'P');
      px(21, 16, 2, 1, 'P');
      px(8, 17, 16, 8, 'W');
      px(10, 22, 12, 3, 'w');
      px(13, 18, 7, 2, 'e');
      if (expr === 'worried') {
        px(15, 21, 4, 1, 'u');
      } else if (expr === 'smiling') {
        px(14, 20, 5, 1, 'P');
        px(15, 21, 3, 1, 'L');
      } else if (expr === 'surprised') {
        px(16, 20, 2, 2, 'u');
      } else {
        px(15, 20, 4, 1, 'u');
      }

      // Dynamic talking mouth frames inside Alistair's silver beard
      if (mouthState > 0) {
        px(14, 20, 5, 2, 'W');
        if (mouthState === 1) {
          px(15, 20, 3, 1, 'r');
          px(16, 21, 2, 1, 'P');
        } else {
          px(14, 18, 5, 1, 'e');
          px(15, 20, 4, 1, 'z');
          px(15, 21, 4, 1, 'r');
          px(16, 21, 2, 1, 'P');
        }
      }

      // Cozy crimson quilted vest & brass buttons
      px(4, 25, 24, 7, 'K');
      px(5, 26, 22, 6, 'R');
      px(6, 26, 5, 6, 'L');
      px(21, 26, 5, 6, 'r');
      px(12, 26, 8, 6, 'M');
      px(15, 27, 2, 2, 'G');
    } else if (speakerId === 'kevin') {
      // Fluffy white pom-pom
      px(12, 1, 8, 5, 'K');
      px(13, 2, 6, 3, 'W');
      px(14, 2, 3, 1, 'e');
      px(13, 4, 6, 1, 'w');
      // Striped mint & teal knit beanie
      px(7, 5, 18, 7, 'K');
      px(8, 6, 16, 2, 'C');
      px(8, 8, 16, 2, 'T');
      px(8, 10, 16, 2, 't');
      for (let rx = 8; rx < 24; rx += 3) px(rx, 10, 1, 2, 'C');
      // Tousled chestnut hair & cheerful face
      px(8, 12, 16, 10, 'K');
      px(9, 12, 14, 9, 'S');
      px(8, 12, 4, 4, 'H');
      px(20, 12, 4, 4, 'h');
      px(11, 12, 9, 2, 'H');

      if (expr === 'surprised') {
        px(12, 13, 3, 1, 'h');
        px(19, 13, 3, 1, 'h');
        px(12, 14, 3, 4, 'e');
        px(19, 14, 3, 4, 'e');
        px(13, 15, 2, 2, 'E');
        px(20, 15, 2, 2, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(15, 19, 3, 2, 'r');
        px(16, 19, 2, 1, 'P');
        px(26, 9, 1, 3, 'Y');
        px(26, 13, 1, 1, 'Y');
      } else if (expr === 'worried') {
        px(12, 14, 2, 1, 'h');
        px(14, 13, 1, 1, 'h');
        px(18, 13, 1, 1, 'h');
        px(19, 14, 2, 1, 'h');
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(12, 17, 1, 1, 'I');
        px(19, 17, 1, 1, 'I');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(15, 20, 4, 1, 'u');
        px(10, 14, 1, 2, 'i');
      } else if (expr === 'determined') {
        px(12, 13, 2, 1, 'q');
        px(14, 14, 1, 1, 'q');
        px(18, 14, 1, 1, 'q');
        px(19, 13, 2, 1, 'q');
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(14, 19, 5, 1, 'u');
        px(15, 20, 3, 1, 'P');
        px(26, 11, 1, 3, 'C');
        px(25, 12, 3, 1, 'C');
      } else if (expr === 'smiling') {
        px(12, 15, 3, 2, 'E');
        px(19, 15, 3, 2, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(12, 17, 3, 1, 's');
        px(19, 17, 3, 1, 's');
        px(11, 18, 2, 2, 'P');
        px(20, 18, 2, 1, 'P');
        px(14, 19, 6, 1, 'e');
        px(15, 20, 4, 1, 'P');
        px(26, 11, 1, 3, 'Y');
        px(25, 12, 3, 1, 'Y');
      } else {
        px(12, 15, 3, 3, 'E');
        px(19, 15, 3, 3, 'E');
        px(13, 15, 1, 1, 'e');
        px(20, 15, 1, 1, 'e');
        px(11, 18, 2, 1, 'P');
        px(20, 18, 2, 1, 'P');
        px(14, 19, 5, 1, 'e');
        px(15, 20, 3, 1, 'P');
      }

      // Dynamic talking mouth frames for Kevin
      if (mouthState > 0) {
        px(14, 19, 6, 2, 'S');
        if (mouthState === 1) {
          px(15, 19, 4, 1, 'r');
          px(16, 20, 2, 1, 'P');
        } else {
          px(14, 19, 5, 2, 'z');
          px(15, 19, 3, 1, 'e');
          px(15, 20, 3, 1, 'P');
        }
      }

      // Warm Golden Scarf & Fur-lined Teal Parka
      px(7, 22, 18, 5, 'K');
      px(8, 23, 16, 3, 'G');
      px(9, 23, 8, 1, 'Y');
      px(8, 25, 16, 1, 'O');
      px(5, 26, 22, 6, 'K');
      px(6, 27, 20, 5, 'T');
      px(7, 27, 5, 5, 'C');
      px(12, 27, 8, 5, 'M');
      px(15, 27, 2, 5, 'm');
    } else if (speakerId === 'clara') {
      // Cozy silver hair bun + festive red ribbon
      px(11, 1, 10, 5, 'K');
      px(12, 2, 8, 3, 'W');
      px(13, 2, 4, 1, 'e');
      px(10, 4, 12, 2, 'R');
      // Soft silver waves framing face
      px(6, 5, 20, 16, 'K');
      px(7, 6, 18, 5, 'W');
      px(7, 9, 18, 2, 'w');
      px(7, 10, 3, 8, 'W');
      px(22, 10, 3, 8, 'w');
      // Warm rosy face
      px(10, 10, 12, 11, 'S');
      px(10, 19, 12, 2, 's');
      // Dainty round golden spectacles & warm eyes (shifted +1px for gaze)
      px(11, 13, 5, 4, 'G');
      px(18, 13, 4, 4, 'G');
      px(16, 14, 2, 1, 'g');
      px(12, 14, 3, 2, 'S');
      px(19, 14, 2, 2, 'S');

      if (expr === 'surprised') {
        px(12, 12, 3, 1, 'a');
        px(18, 12, 3, 1, 'a');
        px(12, 14, 3, 2, 'e');
        px(19, 14, 2, 2, 'e');
        px(13, 14, 2, 2, 'E');
        px(20, 14, 2, 2, 'E');
        px(11, 17, 2, 2, 'P');
        px(20, 17, 2, 2, 'P');
        px(15, 18, 3, 2, 'P');
        px(16, 18, 1, 1, 'L');
        px(26, 9, 1, 3, 'Y');
      } else if (expr === 'worried') {
        px(12, 12, 2, 1, 'a');
        px(19, 12, 2, 1, 'a');
        px(13, 14, 2, 2, 'E');
        px(20, 14, 2, 2, 'E');
        px(13, 14, 1, 1, 'e');
        px(20, 14, 1, 1, 'e');
        px(11, 17, 2, 1, 'P');
        px(20, 17, 2, 1, 'P');
        px(15, 19, 4, 1, 'u');
      } else if (expr === 'smiling') {
        px(12, 15, 3, 1, 'E');
        px(13, 14, 1, 1, 'E');
        px(19, 15, 2, 1, 'E');
        px(20, 14, 1, 1, 'E');
        px(11, 17, 2, 2, 'P');
        px(20, 17, 2, 2, 'P');
        px(14, 18, 5, 1, 'r');
        px(15, 19, 3, 1, 'L');
        px(26, 11, 1, 3, 'G');
        px(25, 12, 3, 1, 'G');
      } else {
        px(13, 14, 2, 2, 'E');
        px(20, 14, 2, 2, 'E');
        px(13, 14, 1, 1, 'e');
        px(20, 14, 1, 1, 'e');
        px(11, 17, 2, 2, 'P');
        px(20, 17, 2, 2, 'P');
        px(14, 18, 5, 1, 'u');
        px(15, 19, 3, 1, 'P');
      }

      // Dynamic talking mouth frames for Mrs. Clara
      if (mouthState > 0) {
        px(14, 18, 5, 1, 'S');
        px(14, 19, 5, 1, 's');
        if (mouthState === 1) {
          px(15, 18, 4, 1, 'r');
          px(16, 19, 2, 1, 'P');
        } else {
          px(14, 18, 5, 2, 'z');
          px(15, 18, 3, 1, 'e');
          px(15, 19, 3, 1, 'P');
        }
      }

      // Crimson baker dress + lacy cream apron
      px(5, 22, 22, 10, 'K');
      px(6, 23, 20, 9, 'R');
      px(7, 23, 4, 9, 'L');
      px(11, 23, 10, 9, 'M');
      px(12, 24, 8, 1, 'm');
      px(10, 22, 12, 2, 'W');
    }

    return c;
  }

  // Generate glowing Starlight Sense version of any Felix frame
  function buildFelixGlowFrame(baseRows) {
    const glowRows = baseRows.map((row) =>
      row
        .replace(/Ge/g, 'Ye')
        .replace(/GO/g, 'GY')
        .replace(/OO/g, 'YY')
    );
    const canvas = buildFromGrid(glowRows);
    const ctx = canvas.getContext('2d');
    // Subtle radiant golden pixel twinkle near Felix's eyes
    ctx.fillStyle = PAL['Y'];
    ctx.fillRect(14, 2, 1, 1);
    ctx.fillRect(19, 4, 1, 1);
    return canvas;
  }

  class PixelSpriteSheet {
    constructor() {
      this.PAL = PAL;
      this.sprites = {};
      this.flipped = {};
      this.portraits = {};
      this.portraitsFlipped = {};

      // Mila
      Object.keys(MILA_FRAMES).forEach((k) => {
        const key = 'mila_' + k;
        this.sprites[key] = buildFromGrid(MILA_FRAMES[k]);
        this.flipped[key] = flipHorizontal(this.sprites[key]);
      });

      // Felix (normal + radiant Starlight Sense glow variants for EVERY state!)
      Object.keys(FELIX_FRAMES).forEach((k) => {
        const key = 'felix_' + k;
        this.sprites[key] = buildFromGrid(FELIX_FRAMES[k]);
        this.flipped[key] = flipHorizontal(this.sprites[key]);

        const gKey = 'felix_glow_' + k;
        this.sprites[gKey] = buildFelixGlowFrame(FELIX_FRAMES[k]);
        this.flipped[gKey] = flipHorizontal(this.sprites[gKey]);
      });

      // Kevin
      Object.keys(KEVIN_FRAMES).forEach((k) => {
        const key = 'kevin_' + k;
        this.sprites[key] = buildFromGrid(KEVIN_FRAMES[k]);
        this.flipped[key] = flipHorizontal(this.sprites[key]);
      });

      // Mrs. Clara (idle, walk & happy celebration frames!)
      Object.keys(CLARA_FRAMES).forEach((k) => {
        const key = 'clara_' + k;
        this.sprites[key] = buildFromGrid(CLARA_FRAMES[k]);
        this.flipped[key] = flipHorizontal(this.sprites[key]);
      });
      for (let i = 0; i < 4; i++) {
        const wk = 'clara_walk' + i;
        this.sprites[wk] = buildClaraWalk(i);
        this.flipped[wk] = flipHorizontal(this.sprites[wk]);
      }
      for (let i = 0; i < 2; i++) {
        const hk = 'clara_happy' + i;
        this.sprites[hk] = buildClaraHappy(i);
        this.flipped[hk] = flipHorizontal(this.sprites[hk]);
      }

      // Master Alistair in Cozy Bed + Empty Bed when he walks!
      for (let i = 0; i < 4; i++) {
        this.sprites['alistair_bed' + i] = buildAlistairBedFrame(i, false);
        this.sprites['alistair_bed_empty' + i] = buildAlistairBedFrame(i, true);
        const aw = 'alistair_walk' + i;
        this.sprites[aw] = buildAlistairWalk(i);
        this.flipped[aw] = flipHorizontal(this.sprites[aw]);
      }

      // Shadow of Time (4-frame animated!)
      for (let i = 0; i < 4; i++) {
        const key = 'shadow_float' + i;
        this.sprites[key] = buildShadowFrame(i);
        this.flipped[key] = flipHorizontal(this.sprites[key]);
      }

      // Animated collectibles
      for (let i = 0; i < 4; i++) {
        this.sprites['gear' + i] = buildGearCollectible(i);
        this.sprites['key' + i] = buildKeyCollectible(i);
      }

      // Pixel UI badge & hidden clue plaques
      this.sprites.safe_badge = buildSafeBadge();
      this.sprites.clue_plaque_hidden = buildCluePlaque(false);
      this.sprites.clue_plaque_lit = buildCluePlaque(true);

      // Collectible Winter Letters & Holiday Postcards
      this.sprites.letter_env0 = buildLetterSprite('letter', 0);
      this.sprites.letter_env1 = buildLetterSprite('letter', 1);
      this.sprites.postcard_card0 = buildLetterSprite('postcard', 0);
      this.sprites.postcard_card1 = buildLetterSprite('postcard', 1);

      // Clockwork Chambers: Levers, Reset Crank, Keys, Locks, Turnstiles, Plates & Shadow Rune
      this.sprites.lever_left = buildBrassLever(false, false);
      this.sprites.lever_right = buildBrassLever(true, false);
      this.sprites.clutch_open = buildBrassLever(false, true);
      this.sprites.clutch_locked = buildBrassLever(true, true);
      this.sprites.reset_crank0 = buildResetCrank(false);
      this.sprites.reset_crank1 = buildResetCrank(true);
      this.sprites.wing_key_tarnished = buildWingKeySprite('tarnished');
      this.sprites.wing_key_frosted = buildWingKeySprite('frosted');
      this.sprites.wing_key_frosted_warm = buildWingKeySprite('frosted_warm');
      this.sprites.wing_key_masterwork = buildWingKeySprite('masterwork');
      this.sprites.wing_lock_aux_closed = buildWingLockSprite('aux', false);
      this.sprites.wing_lock_aux_open = buildWingLockSprite('aux', true);
      this.sprites.wing_lock_main_closed = buildWingLockSprite('main', false);
      this.sprites.wing_lock_main_open = buildWingLockSprite('main', true);
      this.sprites.turnstile_amber0 = buildTurnstilePedestal(false, '#f59e0b');
      this.sprites.turnstile_amber1 = buildTurnstilePedestal(true, '#f59e0b');
      this.sprites.turnstile_teal0 = buildTurnstilePedestal(false, '#5eead4');
      this.sprites.turnstile_teal1 = buildTurnstilePedestal(true, '#5eead4');
      this.sprites.plate_up = buildPressurePlate(false);
      this.sprites.plate_down = buildPressurePlate(true);
      this.sprites.shadow_rune_dim = buildShadowRuneSprite(false);
      this.sprites.shadow_rune_lit = buildShadowRuneSprite(true);

      // Main Menu Grinch Easter Egg sprites
      this.sprites.ornament0 = buildChristmasOrnament(0);
      this.sprites.ornament1 = buildChristmasOrnament(1);
      this.sprites.grinch_hand_open = buildGrinchHand(false);
      this.sprites.grinch_hand_grab = buildGrinchHand(true);

      // Clocktower Polar Express Easter Egg sprites
      this.sprites.polar_drift_egg = buildPolarSnowdrift(true);
      this.sprites.polar_drift_empty = buildPolarSnowdrift(false);

      // Finale Celebration Sprites (Mila, Kevin, Alistair Standing & 5 Townspeople)
      for (let f = 0; f < 2; f++) {
        this.sprites['mila_happy' + f] = buildMilaHappy(f);
        this.flipped['mila_happy' + f] = flipHorizontal(this.sprites['mila_happy' + f]);

        this.sprites['kevin_happy' + f] = buildKevinHappy(f);
        this.flipped['kevin_happy' + f] = flipHorizontal(this.sprites['kevin_happy' + f]);

        this.sprites['alistair_stand' + f] = buildAlistairStanding(f);
        this.flipped['alistair_stand' + f] = flipHorizontal(this.sprites['alistair_stand' + f]);

        for (let v = 0; v < 5; v++) {
          const vk = 'villager' + v + '_' + f;
          this.sprites[vk] = buildVillager(v, f);
          this.flipped[vk] = flipHorizontal(this.sprites[vk]);
        }
      }

      // Expressive 32x32 16-bit RPG Portraits (all expressions + lip-sync mouth frames + facing)
      ['mila', 'felix', 'alistair', 'kevin', 'clara'].forEach((id) => {
        PORTRAIT_EXPRS.forEach((expr) => {
          PORTRAIT_MOUTHS.forEach((mouth) => {
            const key = `${id}_${expr}_m${mouth}`;
            const canvas = buildPortrait(id, expr, mouth);
            this.portraits[key] = canvas;
            this.portraitsFlipped[key] = flipHorizontal(canvas);
          });
          this.portraits[`${id}_${expr}`] = this.portraits[`${id}_${expr}_m0`];
          this.portraitsFlipped[`${id}_${expr}`] = this.portraitsFlipped[`${id}_${expr}_m0`];
        });
        this.portraits[id] = this.portraits[`${id}_neutral_m0`];
        this.portraitsFlipped[id] = this.portraitsFlipped[`${id}_neutral_m0`];
      });
    }

    get(name, facing) {
      if (facing < 0 && this.flipped[name]) return this.flipped[name];
      return this.sprites[name];
    }

    getPortrait(id, expr = 'neutral', facing = 1, mouth = 0) {
      const safeExpr = PORTRAIT_EXPRS.includes(expr) ? expr : 'neutral';
      const safeMouth = (mouth === 1 || mouth === 2) ? mouth : 0;
      const key = `${id}_${safeExpr}_m${safeMouth}`;
      if (facing < 0) {
        return this.portraitsFlipped[key] || this.portraitsFlipped.mila_neutral_m0;
      }
      return this.portraits[key] || this.portraits.mila_neutral_m0;
    }
  }

  global.CW = global.CW || {};
  global.CW.PixelSpriteSheet = PixelSpriteSheet;
})(window);

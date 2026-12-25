(function (global) {
  'use strict';

  const LEVELS = {
    workshop: {
      id: 'workshop',
      nameKey: 'lvl.workshop.name',
      objKey: 'lvl.workshop.obj',
      clueKey: 'lvl.workshop.clue',
      mood: 'workshop',
      theme: 'workshop',
      width: 1280,
      height: 720,
      spawn: { x: 145, y: 550 },
      wind: 0,
      storm: false,
      startsWithKevin: false,
      introDialogue: 'dlg.workshop.intro',
      platforms: [
        { x: 0, y: 610, w: 1280, h: 110, type: 'wood', solid: true },
        { x: 420, y: 525, w: 220, h: 18, type: 'shelf', oneWay: true },
        { x: 680, y: 455, w: 200, h: 18, type: 'shelf', oneWay: true }
      ],
      covers: [],
      shadows: [],
      windZones: [],
      fallingIce: [],
      steamVents: [],
      hiddenClues: [],
      lanterns: [
        { id: 'ws_l1', x: 192, y: 610, lit: true, label: 'Hearth' }
      ],
      collectibles: [
        { id: 'ws_g1', kind: 'gear', x: 520, y: 492, hidden: false },
        { id: 'ws_g2', kind: 'gear', x: 750, y: 422, hidden: false },
        { id: 'ws_k1', kind: 'key', x: 825, y: 422, hidden: true }
      ],
      letters: [
        { id: 'note_workshop_alistair', kind: 'letter', x: 455, y: 525, noteKey: 'workshop_alistair', collected: false }
      ],
      npcs: [
        { id: 'alistair', kind: 'alistair', x: 255, y: 610, dialogue: 'dlg.workshop.alistairHint' }
      ],
      boostSpots: [],
      puzzleTerminal: { id: 'workshop', x: 960, y: 610 },
      exitDoor: { x: 1175, y: 610, nextLevel: 'streets', requiresPuzzle: true, requiresKey: false }
    },

    streets: {
      id: 'streets',
      nameKey: 'lvl.streets.name',
      objKey: 'lvl.streets.obj',
      clueKey: 'lvl.streets.clue',
      mood: 'streets',
      theme: 'streets',
      width: 3180,
      height: 720,
      spawn: { x: 95, y: 560 },
      wind: -28,
      storm: true,
      startsWithKevin: false,
      introDialogue: null,
      platforms: [
        { x: 0, y: 620, w: 3180, h: 100, type: 'snow', solid: true },
        { x: 380, y: 535, w: 170, h: 18, type: 'awning', oneWay: true },
        { x: 780, y: 550, w: 200, h: 18, type: 'stone', oneWay: true },
        { x: 1470, y: 470, w: 300, h: 20, type: 'snow_ledge', oneWay: true },
        { x: 1840, y: 470, w: 210, h: 20, type: 'awning', oneWay: true },
        { x: 2130, y: 530, w: 210, h: 18, type: 'awning', oneWay: true }
      ],
      covers: [
        { x: 1030, y: 620, w: 56, h: 52, kind: 'crate' },
        { x: 1150, y: 620, w: 56, h: 52, kind: 'crate' }
      ],
      shadows: [
        { x: 1090, y: 570, minX: 980, maxX: 1215, speed: 68, gazeRange: 135 }
      ],
      windZones: [
        { x: 560, w: 220, force: -115, cycle: 5.2, warnDur: 1.0, activeDur: 2.2, phase: 0.5 },
        { x: 1520, w: 280, force: -125, cycle: 5.0, warnDur: 1.0, activeDur: 2.2, phase: 2.0 }
      ],
      fallingIce: [
        { id: 'st_ice1', x: 685, topY: 350, groundY: 620, cycle: 4.2, phase: 0.4 },
        { id: 'st_ice2', x: 1945, topY: 335, groundY: 620, cycle: 4.6, phase: 1.9 }
      ],
      steamVents: [],
      hiddenClues: [
        { id: 'st_clue1', x: 840, y: 550, glyph: 'III / IX', toastKey: 'toast.clueStreets1', puzzleId: 'streets' },
        { id: 'st_clue2', x: 1945, y: 470, glyph: 'VI', toastKey: 'toast.clueStreets2', puzzleId: 'streets' }
      ],
      lanterns: [
        { id: 'st_l1', x: 280, y: 620, lit: false },
        { id: 'st_l2', x: 880, y: 550, lit: false },
        { id: 'st_l3', x: 1620, y: 470, lit: false },
        { id: 'st_l4', x: 2220, y: 620, lit: false }
      ],
      collectibles: [
        { id: 'st_g1', kind: 'gear', x: 465, y: 502, hidden: false },
        { id: 'st_g2', kind: 'gear', x: 640, y: 586, hidden: true },
        { id: 'st_g3', kind: 'gear', x: 1680, y: 438, hidden: false },
        { id: 'st_g4', kind: 'gear', x: 1945, y: 438, hidden: false },
        { id: 'st_k1', kind: 'key', x: 2235, y: 496, hidden: true }
      ],
      letters: [
        { id: 'postcard_streets_alley', kind: 'postcard', x: 960, y: 550, noteKey: 'streets_alley', collected: false }
      ],
      npcs: [
        { id: 'kevin_meet', kind: 'kevin', x: 1295, y: 620, dialogue: 'dlg.streets.kevinMeet', recruitsKevin: true }
      ],
      tipTriggers: [
        { id: 'st_shadow_tip', x: 760, w: 90, dialogue: 'dlg.streets.shadowTip' }
      ],
      boostSpots: [
        { x: 1410, y: 620, targetY: 470, requiresKevin: true }
      ],
      clockworkRoom: {
        kind: 'mirrorGear',
        id: 'mirrorGear',
        titleKey: 'room.mirrorGear.title',
        clueKey: 'room.mirrorGear.clue',
        xMin: 2340,
        xMax: 2880,
        y: 620,
        clueX: 2385,
        resetX: 2430,
        driveLeverX: 2535,
        clutchLeverX: 2650,
        gearsCenterX: 2592,
        gearsY: 500,
        gateX: 2855,
        gateTopY: 400,
        gateBottomY: 620,
        steps: 8,
        initLeft: 5,
        initRight: 5,
        hintX: 2535,
        hintY: 620
      },
      puzzleTerminal: { id: 'streets', x: 2995, y: 620 },
      exitDoor: { x: 3100, y: 620, nextLevel: 'bazaar', requiresPuzzle: true, requiresKey: false }
    },

    bazaar: {
      id: 'bazaar',
      nameKey: 'lvl.bazaar.name',
      objKey: 'lvl.bazaar.obj',
      clueKey: 'lvl.bazaar.clue',
      mood: 'bazaar',
      theme: 'bazaar',
      width: 3340,
      height: 720,
      spawn: { x: 95, y: 560 },
      wind: -38,
      storm: true,
      startsWithKevin: true,
      introDialogue: null,
      platforms: [
        { x: 0, y: 620, w: 3340, h: 100, type: 'cobble', solid: true },
        { x: 340, y: 535, w: 190, h: 18, type: 'awning', oneWay: true },
        { x: 590, y: 465, w: 210, h: 18, type: 'awning', oneWay: true },
        { x: 1040, y: 525, w: 260, h: 18, type: 'awning', oneWay: true },
        { x: 1500, y: 540, w: 120, h: 18, type: 'shelf', oneWay: true },
        { x: 1680, y: 465, w: 260, h: 18, type: 'awning', oneWay: true },
        { x: 2140, y: 525, w: 270, h: 18, type: 'awning', oneWay: true },
        { x: 2665, y: 525, w: 350, h: 18, type: 'awning', oneWay: true }
      ],
      covers: [
        { x: 1445, y: 620, w: 58, h: 52, kind: 'barrel' },
        { x: 1585, y: 620, w: 58, h: 52, kind: 'crate' },
        { x: 2025, y: 620, w: 58, h: 52, kind: 'barrel' },
        { x: 2170, y: 620, w: 58, h: 52, kind: 'crate' }
      ],
      shadows: [
        { x: 1510, y: 570, minX: 1380, maxX: 1650, speed: 74, gazeRange: 135 },
        { x: 2090, y: 570, minX: 1950, maxX: 2240, speed: 78, gazeRange: 135 }
      ],
      windZones: [
        { x: 820, w: 200, force: -115, cycle: 5.0, warnDur: 0.9, activeDur: 2.0, phase: 0.3 },
        { x: 1920, w: 210, force: -125, cycle: 4.8, warnDur: 0.9, activeDur: 2.1, phase: 2.2 }
      ],
      fallingIce: [
        { id: 'bz_ice1', x: 1810, topY: 315, groundY: 620, cycle: 4.4, phase: 1.1 }
      ],
      steamVents: [],
      hiddenClues: [],
      lanterns: [
        { id: 'bz_l1', x: 230, y: 620, lit: false },
        { id: 'bz_l2', x: 695, y: 465, lit: false },
        { id: 'bz_l3', x: 1255, y: 620, lit: true },
        { id: 'bz_l4', x: 1810, y: 465, lit: false },
        { id: 'bz_l5', x: 2450, y: 620, lit: false }
      ],
      collectibles: [
        { id: 'bz_g1', kind: 'gear', x: 435, y: 502, hidden: false },
        { id: 'bz_g2', kind: 'gear', x: 705, y: 432, hidden: false },
        { id: 'bz_g3', kind: 'gear', x: 1170, y: 492, hidden: false },
        { id: 'bz_g4', kind: 'gear', x: 1810, y: 432, hidden: false },
        { id: 'bz_g5', kind: 'gear', x: 2275, y: 492, hidden: false },
        { id: 'bz_k1', kind: 'key', x: 1550, y: 586, hidden: true }
      ],
      letters: [
        { id: 'postcard_bazaar_hearth', kind: 'postcard', x: 1095, y: 525, noteKey: 'bazaar_hearth', collected: false }
      ],
      npcs: [
        { id: 'clara', kind: 'clara', x: 1145, y: 620, dialogue: 'dlg.bazaar.clara', givesCookies: true }
      ],
      boostSpots: [
        { x: 1625, y: 620, targetY: 465, requiresKevin: true }
      ],
      clockworkRoom: {
        kind: 'keyWing',
        id: 'keyWing',
        titleKey: 'room.keyWing.title',
        clueKey: 'room.keyWing.clue',
        xMin: 2510,
        xMax: 3155,
        y: 620,
        clueX: 2535,
        heatVentX: 2815,
        auxLockX: 3045,
        mainLockX: 3100,
        gateX: 3130,
        gateTopY: 340,
        gateBottomY: 620,
        keys: [
          { id: 'tarnished', kind: 'tarnished', x: 2690, y: 620 },
          { id: 'frosted', kind: 'frosted', x: 2730, y: 525 },
          { id: 'masterwork', kind: 'masterwork', x: 2945, y: 525 }
        ],
        hintX: 2730,
        hintY: 525
      },
      puzzleTerminal: { id: 'bazaar', x: 3200, y: 620 },
      exitDoor: { x: 3285, y: 620, nextLevel: 'rooftops', requiresPuzzle: true, requiresKey: false }
    },

    rooftops: {
      id: 'rooftops',
      nameKey: 'lvl.rooftops.name',
      objKey: 'lvl.rooftops.obj',
      clueKey: 'lvl.rooftops.clue',
      mood: 'rooftops',
      theme: 'rooftops',
      width: 3660,
      height: 720,
      spawn: { x: 90, y: 500 },
      wind: -62,
      storm: true,
      startsWithKevin: true,
      introDialogue: 'dlg.rooftops.intro',
      platforms: [
        { x: 0, y: 560, w: 430, h: 160, type: 'roof_snow', solid: true },
        { x: 525, y: 540, w: 405, h: 180, type: 'roof_ice', surface: 'ice', solid: true },
        { x: 1020, y: 485, w: 450, h: 235, type: 'roof_snow', solid: true },
        { x: 1475, y: 496, w: 84, h: 18, type: 'fragile_ice', surface: 'ice', oneWay: true },
        { x: 1565, y: 510, w: 430, h: 210, type: 'roof_ice', surface: 'ice', solid: true },
        { x: 1995, y: 445, w: 95, h: 18, type: 'awning', oneWay: true },
        { x: 2080, y: 365, w: 400, h: 355, type: 'roof_snow', solid: true },
        { x: 2484, y: 392, w: 78, h: 18, type: 'fragile_ice', surface: 'ice', oneWay: true },
        { x: 2565, y: 420, w: 1095, h: 300, type: 'roof_snow', solid: true },
        { x: 2740, y: 365, w: 55, h: 16, type: 'brass_beam', oneWay: true },
        { x: 2785, y: 315, w: 55, h: 16, type: 'brass_beam', oneWay: true },
        { x: 2820, y: 265, w: 345, h: 18, type: 'brass_beam', oneWay: true },
        { x: 3010, y: 222, w: 50, h: 14, type: 'brass_beam', oneWay: true },
        { x: 3055, y: 195, w: 285, h: 18, type: 'brass_beam', oneWay: true }
      ],
      covers: [
        { x: 1190, y: 485, w: 62, h: 58, kind: 'chimney' },
        { x: 1755, y: 510, w: 62, h: 58, kind: 'chimney' }
      ],
      shadows: [
        { x: 1240, y: 435, minX: 1090, maxX: 1390, speed: 75, gazeRange: 135 },
        { x: 1790, y: 460, minX: 1630, maxX: 1920, speed: 72, gazeRange: 135 }
      ],
      windZones: [
        { x: 560, w: 320, force: -130, cycle: 4.8, warnDur: 1.0, activeDur: 2.1, phase: 0.4 },
        { x: 1610, w: 320, force: -140, cycle: 4.6, warnDur: 1.0, activeDur: 2.1, phase: 1.7 }
      ],
      fallingIce: [
        { id: 'rf_ice1', x: 745, topY: 280, groundY: 540, cycle: 4.0, phase: 0.5 },
        { id: 'rf_ice2', x: 1690, topY: 265, groundY: 510, cycle: 4.2, phase: 2.1 }
      ],
      steamVents: [],
      hiddenClues: [],
      lanterns: [
        { id: 'rf_l1', x: 345, y: 560, lit: true },
        { id: 'rf_l2', x: 1070, y: 485, lit: false },
        { id: 'rf_l3', x: 1840, y: 510, lit: false },
        { id: 'rf_l4', x: 2610, y: 420, lit: false }
      ],
      collectibles: [
        { id: 'rf_g1', kind: 'gear', x: 725, y: 505, hidden: false },
        { id: 'rf_g2', kind: 'gear', x: 1295, y: 452, hidden: false },
        { id: 'rf_g3', kind: 'gear', x: 1775, y: 476, hidden: true },
        { id: 'rf_g4', kind: 'gear', x: 2245, y: 332, hidden: false },
        { id: 'rf_g5', kind: 'gear', x: 3215, y: 375, hidden: false },
        { id: 'rf_k1', kind: 'key', x: 2410, y: 332, hidden: false }
      ],
      letters: [
        { id: 'postcard_rooftops_skyline', kind: 'postcard', x: 2150, y: 365, noteKey: 'rooftops_skyline', collected: false }
      ],
      npcs: [],
      boostSpots: [
        { x: 1945, y: 510, targetY: 365, requiresKevin: true }
      ],
      clockworkRoom: {
        kind: 'gateMaze',
        id: 'gateMaze',
        titleKey: 'room.gateMaze.title',
        clueKey: 'room.gateMaze.clue',
        xMin: 2650,
        xMax: 3360,
        y: 420,
        clueX: 2645,
        resetX: 2685,
        resetY: 420,
        plateP1: { x: 2915, y: 265 },
        turnstileLow: { x: 3115, y: 265 },
        turnstileHigh: { x: 3135, y: 195 },
        gates: {
          g1: { x: 2875, topY: 10, bottomY: 265 },
          g2: { x: 2995, topY: 10, bottomY: 265 },
          g_up: { x: 3065, topY: 10, bottomY: 225 },
          g_dead: { x: 3165, topY: 197, bottomY: 265 },
          g3: { x: 3285, topY: 10, bottomY: 265 },
          g_floor: { x: 3350, topY: 265, bottomY: 420 }
        },
        hintX: 3135,
        hintY: 195
      },
      puzzleTerminal: { id: 'rooftops', x: 3445, y: 420 },
      exitDoor: { x: 3560, y: 420, nextLevel: 'clocktower', requiresPuzzle: true, requiresKey: false }
    },

    clocktower: {
      id: 'clocktower',
      nameKey: 'lvl.clocktower.name',
      objKey: 'lvl.clocktower.obj',
      clueKey: 'lvl.clocktower.clue',
      mood: 'clocktower',
      theme: 'clocktower',
      width: 2400,
      height: 720,
      spawn: { x: 100, y: 565 },
      wind: 0,
      storm: false,
      startsWithKevin: true,
      introDialogue: 'dlg.clocktower.intro',
      platforms: [
        { x: 0, y: 630, w: 2400, h: 90, type: 'tower_stone', solid: true },
        { x: 370, y: 545, w: 340, h: 20, type: 'brass_beam', oneWay: true },
        { x: 775, y: 505, w: 150, h: 20, type: 'gear_plat', oneWay: true, moveY: 26, speed: 1.5 },
        { x: 990, y: 465, w: 370, h: 20, type: 'brass_beam', oneWay: true },
        { x: 1368, y: 428, w: 66, h: 18, type: 'fragile_ice', surface: 'ice', oneWay: true },
        { x: 1435, y: 390, w: 380, h: 20, type: 'brass_beam', oneWay: true },
        { x: 1825, y: 335, w: 110, h: 18, type: 'gear_plat', oneWay: true },
        { x: 1920, y: 275, w: 430, h: 22, type: 'brass_beam', oneWay: true }
      ],
      covers: [
        { x: 1185, y: 465, w: 58, h: 52, kind: 'crate' },
        { x: 1500, y: 630, w: 60, h: 54, kind: 'crate' }
      ],
      shadows: [
        { x: 1170, y: 415, minX: 1030, maxX: 1320, speed: 75, gazeRange: 130 },
        { x: 1520, y: 580, minX: 1360, maxX: 1680, speed: 80, gazeRange: 140 }
      ],
      windZones: [],
      fallingIce: [
        { id: 'ct_ice1', x: 610, topY: 270, groundY: 545, cycle: 4.2, phase: 0.7 },
        { id: 'ct_ice2', x: 1625, topY: 160, groundY: 390, cycle: 4.4, phase: 2.0 }
      ],
      steamVents: [
        { id: 'ct_sv1', x: 510, y: 545, cycle: 3.8, warnDur: 0.8, activeDur: 1.2, phase: 0.2 },
        { id: 'ct_sv2', x: 1555, y: 390, cycle: 4.0, warnDur: 0.8, activeDur: 1.2, phase: 1.5 }
      ],
      hiddenClues: [
        { id: 'ct_clue1', x: 1090, y: 465, glyph: '12T + 18T', toastKey: 'toast.clueTower1', puzzleId: 'clocktower' },
        { id: 'ct_clue2', x: 2045, y: 275, glyph: 'XII-XII-XII', toastKey: 'toast.clueTower2', puzzleId: 'clocktower' }
      ],
      lanterns: [
        { id: 'ct_l1', x: 255, y: 630, lit: true },
        { id: 'ct_l2', x: 1020, y: 465, lit: false },
        { id: 'ct_l3', x: 1988, y: 275, lit: false }
      ],
      collectibles: [
        { id: 'ct_g1', kind: 'gear', x: 540, y: 512, hidden: false },
        { id: 'ct_g2', kind: 'gear', x: 1210, y: 432, hidden: false },
        { id: 'ct_g3', kind: 'gear', x: 1625, y: 356, hidden: false },
        { id: 'ct_g4', kind: 'gear', x: 2070, y: 242, hidden: true },
        { id: 'ct_k1', kind: 'key', x: 1735, y: 356, hidden: false }
      ],
      letters: [
        { id: 'letter_clocktower_gears', kind: 'letter', x: 425, y: 545, noteKey: 'clocktower_gears', collected: false }
      ],
      npcs: [
        { id: 'clara_tower', kind: 'clara', x: 295, y: 630, hidden: true, dialogue: 'dlg.bazaar.clara', givesCookies: true },
        { id: 'alistair_tower', kind: 'alistair', x: 1995, y: 275, hidden: true, dialogue: 'dlg.workshop.alistairHint' },
        { id: 'kevin_tower', kind: 'kevin', x: 2150, y: 275, hidden: true, dialogue: 'dlg.clocktower.intro' }
      ],
      boostSpots: [
        { x: 1765, y: 390, targetY: 275, requiresKevin: true }
      ],
      clockworkRoom: {
        kind: 'shadowLock',
        id: 'shadowLock',
        titleKey: 'room.shadowLock.title',
        clueKey: 'room.shadowLock.clue',
        xMin: 560,
        xMax: 960,
        y: 630,
        clueX: 615,
        lanternX: 690,
        lanternY: 475,
        pendulumX: 830,
        pendulumY: 465,
        runeX: 760,
        runeY: 630,
        periodA: 6,
        periodB: 4,
        alignStepA: 3,
        alignStepB: 3,
        gateX: 2180,
        gateTopY: 90,
        gateBottomY: 275,
        hintX: 760,
        hintY: 630
      },
      puzzleTerminal: { id: 'clocktower', x: 2225, y: 275, isFinalHeart: true },
      polarEasterEgg: { id: 'polar_bell', x: 1936, y: 275, collected: false },
      exitDoor: null
    }
  };

  global.CW = global.CW || {};
  global.CW.LEVELS = LEVELS;
  global.CW.LEVEL_ORDER = ['workshop', 'streets', 'bazaar', 'rooftops', 'clocktower'];
})(window);
